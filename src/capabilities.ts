import { FPS, heights, WIDTH, type Format } from './composition.ts'

export const videoBitrate = 14_000_000
export const sampleRate = 48000
let registered = false

export async function detect(channels: number, format: Format) {
  const height = heights[format]
  if (!window.isSecureContext) throw Error('Export needs HTTPS or localhost. Editing is still available.')
  if (!window.VideoEncoder || !window.VideoFrame)
    throw Error('WebCodecs video encoding is unavailable. Try a current Safari or Chrome on HTTPS.')
  let avc = ''
  for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.420028']) {
    const support = await VideoEncoder.isConfigSupported({
      codec,
      width: WIDTH,
      height,
      bitrate: videoBitrate,
      framerate: FPS,
      latencyMode: 'quality',
      avc: { format: 'avc' },
    }).catch(() => null)
    if (support?.supported) {
      avc = codec
      break
    }
  }
  if (!avc)
    throw Error(`No H.264 encoder supports ${WIDTH} × ${height} at ${FPS} fps here. Try another device or browser.`)
  const rates = channels === 1 ? [160000, 128000] : [320000, 256000, 192000, 128000]
  if (!registered && window.AudioEncoder && window.AudioData) {
    for (const bitrate of rates) {
      const support = await AudioEncoder.isConfigSupported({
        codec: 'mp4a.40.2',
        sampleRate,
        numberOfChannels: channels,
        bitrate,
      }).catch(() => null)
      if (support?.supported) return { avc, bitrate, native: true }
    }
  }
  if (!window.WebAssembly || !window.Worker)
    throw Error('No local AAC encoder is available. Try a current Safari or Chrome.')
  const { registerAacEncoder } = await import('@mediabunny/aac-encoder')
  registerAacEncoder()
  registered = true
  return { avc, bitrate: rates[0], native: false }
}
export type Capabilities = Awaited<ReturnType<typeof detect>>
