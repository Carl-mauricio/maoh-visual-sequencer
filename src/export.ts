import {
  AudioBufferSource,
  BufferTarget,
  CanvasSource,
  EncodedAudioPacketSource,
  Mp4OutputFormat,
  NullTarget,
  Output,
  type EncodedPacket,
} from 'mediabunny'
import {
  draw,
  FPS,
  heights,
  WIDTH,
  selectionError,
  timing,
  type Composition,
  type Selection,
} from './composition.ts'
import { videoBitrate, type Capabilities } from './capabilities.ts'

type Progress = (fraction: number) => void
type Packet = { packet: EncodedPacket; meta?: EncodedAudioChunkMetadata }

// Keep only compressed AAC packets. A separate encoding pass lets us bound the
// last AAC packet's presentation duration without discarding encoder preroll.
async function encodeAudio(
  buffer: AudioBuffer,
  cut: Selection,
  bitrate: number,
  signal: AbortSignal,
  progress: Progress,
) {
  const packets: Packet[] = []
  const encoder = new AudioBufferSource({
    codec: 'aac',
    bitrate,
    onEncodedPacket(packet, meta) {
      if (packet.timestamp >= cut.duration) return
      const duration = Math.min(packet.duration, cut.duration - packet.timestamp)
      packets.push({ packet: packet.clone({ duration }), meta })
    },
  })
  const pass = new Output({ format: new Mp4OutputFormat(), target: new NullTarget() })
  pass.addAudioTrack(encoder)
  const rate = buffer.sampleRate
  const offset = Math.round(cut.start * rate)
  const samples = Math.round(cut.duration * rate)
  try {
    await pass.start()
    for (let i = 0; i < samples; i += rate) {
      signal.throwIfAborted()
      const length = Math.min(rate, samples - i)
      const block = new AudioBuffer({ numberOfChannels: buffer.numberOfChannels, length, sampleRate: rate })
      for (let c = 0; c < block.numberOfChannels; c++) {
        block.copyToChannel(buffer.getChannelData(c).subarray(offset + i, offset + i + length), c)
      }
      await encoder.add(block)
      progress((0.1 * (i + length)) / samples)
    }
    await pass.finalize()
    const last = packets.at(-1)?.packet
    if (!last || last.timestamp + last.duration < cut.duration - 1 / rate)
      throw Error('AAC encoding ended early.')
    return packets
  } finally {
    if (pass.state === 'started') await pass.cancel()
  }
}

export async function render(
  art: HTMLImageElement,
  buffer: AudioBuffer,
  cut: Selection,
  settings: Composition,
  caps: Capabilities,
  signal: AbortSignal,
  progress: Progress,
) {
  const problem = selectionError(cut, buffer.duration)
  if (problem) throw Error(problem)
  const { frames, rpm } = timing(cut.duration, settings)
  const packets = await encodeAudio(buffer, cut, caps.bitrate, signal, progress)
  signal.throwIfAborted()
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = heights[settings.format]
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx) throw Error('Unable to allocate the export canvas. Close other tabs and retry.')
  const target = new BufferTarget()
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: false }), target })
  let count = 0
  const video = new CanvasSource(canvas, {
    codec: 'avc',
    fullCodecString: caps.avc,
    bitrate: videoBitrate,
    latencyMode: 'quality',
    onEncodedPacket() {
      count++
    },
  })
  const audio = new EncodedAudioPacketSource('aac')
  output.addVideoTrack(video, { frameRate: FPS })
  output.addAudioTrack(audio)
  try {
    await output.start()
    let next = 0
    for (let i = 0; i < frames; i++) {
      signal.throwIfAborted()
      const seconds = i / FPS
      while (next < packets.length && packets[next].packet.timestamp < (i + 1) / FPS) {
        const { packet, meta } = packets[next++]
        await audio.add(packet, meta)
      }
      draw(ctx, art, settings, rpm, seconds)
      await video.add(seconds, 1 / FPS)
      if (i % 5 === 0) {
        progress(0.1 + (0.88 * (i + 1)) / frames)
        await new Promise((resolve) => setTimeout(resolve, 0))
      }
    }
    await output.finalize()
    signal.throwIfAborted()
    if (count !== frames || !target.buffer || next !== packets.length)
      throw Error('Incomplete MP4. Try a shorter clip.')
    progress(1)
    return new Blob([target.buffer], { type: 'video/mp4' })
  } finally {
    if (output.state === 'started') await output.cancel()
    canvas.width = canvas.height = 0
  }
}
