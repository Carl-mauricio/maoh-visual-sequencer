export const WIDTH = 1080,
  FPS = 30
export const heights = { '1:1': 1080, '4:5': 1350, '9:16': 1920 }
export type Format = keyof typeof heights
export const defaults = {
  format: '4:5' as Format,
  rpm: 10,
  loop: true,
  clockwise: true,
  size: 90,
  x: 50,
  y: 50,
  pivotX: 50,
  pivotY: 50,
}
export type Composition = typeof defaults
export type Selection = { start: number; duration: number }

export function timing(seconds: number, settings: Composition, fps = FPS) {
  // Always cover the entire audio selection, even for sub-frame edits.
  const frames = Math.max(1, Math.ceil(seconds * fps - 1e-9))
  const duration = frames / fps
  const desired = (settings.rpm * duration) / 60
  const turns = settings.loop ? Math.max(1, Math.round(desired)) : desired
  const rpm = settings.loop ? (turns * 60) / duration : settings.rpm
  return { frames, duration, turns, rpm }
}

export function angle(seconds: number, rpm: number, clockwise: boolean) {
  return ((seconds * rpm * Math.PI) / 30) * (clockwise ? 1 : -1)
}

export function layout(w: number, h: number, s: Composition) {
  const canvasHeight = heights[s.format]
  const scale = (Math.min(WIDTH, canvasHeight) * s.size) / (100 * Math.max(w, h))
  const width = w * scale,
    height = h * scale
  const left = (WIDTH * s.x) / 100 - width / 2
  const top = (canvasHeight * s.y) / 100 - height / 2
  return {
    width,
    height,
    left,
    top,
    cx: left + (width * s.pivotX) / 100,
    cy: top + (height * s.pivotY) / 100,
  }
}

export function draw(
  ctx: CanvasRenderingContext2D,
  art: HTMLImageElement,
  settings: Composition,
  rpm: number,
  seconds: number,
) {
  const box = layout(art.naturalWidth, art.naturalHeight, settings)
  const height = heights[settings.format]
  ctx.save()
  ctx.scale(ctx.canvas.width / WIDTH, ctx.canvas.height / height)
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, WIDTH, height)
  ctx.translate(box.cx, box.cy)
  ctx.rotate(angle(seconds, rpm, settings.clockwise))
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(art, box.left - box.cx, box.top - box.cy, box.width, box.height)
  ctx.restore()
}

export const clamp = (n: number, min: number, max: number) => Math.min(Math.max(min, n), max)

export function selectionError({ start, duration }: Selection, length: number) {
  if (!Number.isFinite(duration) || duration < 0.1) return 'Enter a duration of at least 0.1 seconds.'
  if (!Number.isFinite(start) || start < 0) return 'Enter a start time of zero or later.'
  if (start + duration > length + 1e-8)
    return 'Selection exceeds the WAV. Move the start earlier or shorten the duration.'
  return ''
}

export function clock(seconds: number, precision = 3) {
  const units = 10 ** precision
  const ticks = Math.round(seconds * units)
  const minutes = Math.floor(ticks / (60 * units))
  return (
    String(minutes).padStart(2, '0') +
    ':' +
    ((ticks % (60 * units)) / units).toFixed(precision).padStart(precision ? 3 + precision : 2, '0')
  )
}
