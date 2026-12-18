import { sampleRate } from './capabilities.ts'

export type Artwork = { image: HTMLImageElement; name: string; demo?: boolean }
export type AudioTrack = { buffer: AudioBuffer; name: string; demo?: boolean }

export async function readArt(file?: File): Promise<Artwork> {
  const image = new Image()
  if (file && !/\.(png|jpe?g)$/i.test(file.name)) throw Error('Choose a PNG or JPEG artwork.')
  image.src = file ? URL.createObjectURL(file) : import.meta.env.BASE_URL + 'Strata.png'
  try {
    await image.decode()
    if (!image.naturalWidth) throw Error()
    return { image, name: file?.name ?? 'Strata.png', demo: !file }
  } catch {
    if (file) URL.revokeObjectURL(image.src)
    throw Error('Cannot read this image. Try another PNG or JPEG.')
  }
}

export async function readAudio(file: File): Promise<AudioTrack> {
  if (!/\.wav$/i.test(file.name)) throw Error('Choose a WAV audio file.')
  const bytes = await file.arrayBuffer()
  const tag = (i: number) => String.fromCharCode(...new Uint8Array(bytes, i, 4))
  if (bytes.byteLength < 44 || tag(0) !== 'RIFF' || tag(8) !== 'WAVE')
    throw Error('Invalid WAV header. Try a PCM WAV.')
  const decoder = new OfflineAudioContext(2, 1, sampleRate)
  const buffer = await decoder.decodeAudioData(bytes).catch(() => {
    throw Error('Cannot decode this WAV. Try 16-bit or 24-bit PCM.')
  })
  if (buffer.numberOfChannels > 2 || buffer.duration < 0.1)
    throw Error('Use a mono or stereo WAV of at least 0.1 seconds.')
  return { buffer, name: file.name }
}

// A short original synthesizer pattern for trying the editor without personal media.
export function demoAudio(): AudioTrack {
  const buffer = new AudioBuffer({ numberOfChannels: 2, sampleRate, length: 45 * sampleRate })
  const left = buffer.getChannelData(0),
    right = buffer.getChannelData(1)
  const beat = 60 / 128
  const wave = (cycles: number) => Math.sin(2 * Math.PI * cycles)
  const levels = [0.64, 0.44, 0.52, 0.49, 0.61, 0.35, 0.53, 0.28]
  const delay = Math.round(sampleRate * beat * 0.75)
  let seed = 42,
    previous = 0
  for (let i = 0; i < left.length; i++) {
    const t = i / sampleRate,
      b = Math.floor(t / beat),
      u = t % beat
    const noise = (seed = (seed * 16807) % 2147483647) / 1073741824 - 1
    const kick = wave(49 * u + 2.2 * (1 - Math.exp(-u * 60))) * Math.exp(-u * 13)
    const hat = (noise - previous) * Math.exp(-(u % (beat / 2)) * 36) * (u > beat / 2 ? 0.11 : 0.02)
    previous = noise
    const v = (t + beat / 2) % (beat * 2)
    const chord =
      (wave(196 * v) + wave(233.08 * v) + wave(293.66 * v) + wave(440 * v)) *
      Math.min(1, v * 120) *
      Math.exp(-v * 5) *
      (0.04 + 0.023 * wave(t / 15))
    const bass = wave(49 * t) * (1 - Math.exp(-u * 6)) * (0.16 + 0.07 * wave(t / 7.5))
    const beatLevel = levels[b % 8]
    const breakdown = b % 32 >= 28
    const dry = kick * (breakdown ? 0.07 : beatLevel) + bass + hat
    left[i] = dry + chord + (i >= delay ? right[i - delay] * 0.12 : 0)
    right[i] = dry + chord * 0.76 + (i >= delay ? left[i - delay] * 0.19 : 0)
  }
  return { name: 'Strata.wav', buffer, demo: true }
}
