import { useEffect, useRef, type PointerEvent } from 'react'
import { Scissors } from 'lucide-react'
import { clamp, clock, type Selection } from './composition.ts'
import { NumberField } from './Controls.tsx'

// Level overview of the excerpt. Recompute only on selection changes.
function Levels({ buffer, start, duration }: Selection & { buffer: AudioBuffer }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = canvas.current!
    const ctx = el.getContext('2d')!
    const count = 1800
    const peaks = new Float32Array(count)
    const first = Math.round(start * buffer.sampleRate)
    const span = Math.round(duration * buffer.sampleRate)
    for (let c = 0; c < buffer.numberOfChannels; c++) {
      const samples = buffer.getChannelData(c)
      for (let i = 0; i < count; i++) {
        const a = first + Math.floor((span * i) / count),
          b = first + Math.floor((span * (i + 1)) / count)
        for (let j = a; j < b; j++) peaks[i] = Math.max(peaks[i], Math.abs(samples[j]))
      }
    }
    const paint = () => {
      const width = (el.width = Math.round(el.clientWidth * 2))
      const height = (el.height = el.clientHeight * 2)
      ctx.fillStyle = '#b7bd93'
      for (let x = 0; x < width; x += 6) {
        const a = Math.floor((x / width) * count),
          b = Math.ceil(((x + 6) / width) * count)
        const h = Math.max(2, Math.max(...peaks.subarray(a, b)) * height)
        ctx.fillRect(x, (height - h) / 2, 4, h)
      }
    }
    const observer = new ResizeObserver(paint)
    observer.observe(el)
    return () => observer.disconnect()
  }, [buffer, start, duration])
  return <canvas aria-label="Selected audio waveform" ref={canvas} />
}

type Props = {
  buffer: AudioBuffer
  cut: Selection
  time: number
  playing: boolean
  seek: (time: number, resume?: boolean) => void
  error: string
  update: (selection: Selection) => void
}
export function Trim({ buffer, cut, time, playing, seek, error, update }: Props) {
  const { start, duration } = cut
  const drag = useRef<{ id: number; resume: boolean; position: number } | null>(null)

  function scrub(event: PointerEvent<HTMLDivElement>) {
    const el = event.currentTarget
    if (event.type === 'pointerdown') {
      if (drag.current || !event.isPrimary || event.button !== 0) return
      el.setPointerCapture(event.pointerId)
      drag.current = { id: event.pointerId, resume: playing, position: time }
    }
    const gesture = drag.current
    if (gesture?.id !== event.pointerId) return
    if (event.type !== 'pointercancel' && event.type !== 'lostpointercapture') {
      const rect = el.getBoundingClientRect()
      gesture.position = duration * clamp((event.clientX - rect.left) / rect.width, 0, 1)
    }
    // Hold the clock during a drag. Start only one new source on release.
    const done = event.type !== 'pointerdown' && event.type !== 'pointermove'
    if (done) drag.current = null
    seek(gesture.position, done && gesture.resume)
  }

  return (
    <section className="trim">
      <div className="trim-head">
        <h2>
          <Scissors />
          Audio trim
        </h2>
        <div className="timings">
          <div>
            Start
            <NumberField
              label="Start time in seconds"
              min={0}
              max={999999}
              value={start}
              precision={3}
              unit="s"
              change={(n) => update({ start: n, duration })}
            />
          </div>
          <div>
            Duration
            <NumberField
              label="Duration in seconds"
              min={0.1}
              max={999999}
              value={duration}
              precision={3}
              unit="s"
              change={(n) => update({ start, duration: n })}
            />
          </div>
        </div>
      </div>
      {error ? (
        <div className="warning" role="alert">
          {error}
          <button onClick={() => update({ start: 0, duration: Math.floor(buffer.duration * 1000) / 1000 })}>
            Use full WAV
          </button>
        </div>
      ) : (
        <div className="overview">
          <div className="ticks">
            {Array.from({ length: 11 }, (_, i) => (
              <span key={i}>
                {clock(start + (i * duration) / 10, duration < 10 ? 2 : 1).replace(/\.0$/, '')}
              </span>
            ))}
          </div>
          <div
            className="levels"
            role="slider"
            aria-label="Excerpt playhead"
            aria-valuemin={0}
            aria-valuemax={duration}
            aria-valuenow={+time.toFixed(3)}
            aria-valuetext={clock(time) + ' of ' + clock(duration)}
            tabIndex={0}
            onPointerDown={scrub}
            onPointerMove={scrub}
            onPointerUp={scrub}
            onPointerCancel={scrub}
            onLostPointerCapture={scrub}
            onKeyDown={(e) => {
              const step = e.shiftKey ? 1 : 0.1
              const targets: Record<string, number> = {
                Home: 0, End: duration, ArrowLeft: time - step, ArrowRight: time + step,
                ArrowDown: time - step, ArrowUp: time + step,
              }
              if (Object.hasOwn(targets, e.key)) {
                e.preventDefault()
                seek(targets[e.key])
              }
            }}
          >
            <Levels buffer={buffer} {...cut} />
            <div className="cursor" style={{ left: (time / duration) * 100 + '%' }} />
          </div>
        </div>
      )}
    </section>
  )
}
