import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { Maximize, Minimize, Check, Crosshair } from 'lucide-react'
import { IconButton } from './Controls.tsx'
import { clamp, draw, HEIGHT, layout, WIDTH, type Composition } from './composition.ts'

type Props = {
  art: HTMLImageElement
  settings: Composition
  rpm: number
  time: number
  change: (patch: Partial<Composition>) => void
  resetPlayback: () => void
  pivot: boolean
  finish: () => void
  children: ReactNode
}
export function Stage({ art, settings, rpm, time, change, resetPlayback, pivot, finish, children }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [large, expand] = useState(false)
  const drag = useRef<{ dx: number; dy: number; id: number } | null>(null)
  const box = layout(art.naturalWidth, art.naturalHeight, settings)
  useLayoutEffect(() => {
    const ctx = canvas.current!.getContext('2d', { alpha: false })!
    draw(ctx, art, settings, rpm, pivot ? 0 : time)
  }, [art, settings, rpm, time, pivot])
  useEffect(() => {
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') expand(false)
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [])
  function pointer(e: PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100,
      y = ((e.clientY - rect.top) / rect.height) * 100
    if (e.type === 'pointerdown') {
      if (!e.isPrimary || e.button !== 0) return
      e.currentTarget.setPointerCapture(e.pointerId)
      drag.current = { dx: settings.x - x, dy: settings.y - y, id: e.pointerId }
      if (pivot) resetPlayback()
    }
    if (drag.current?.id !== e.pointerId) return
    const pct = (n: number) => +clamp(n, 0, 100).toFixed(2)
    if (pivot)
      change({
        pivotX: pct((((x * WIDTH) / 100 - box.left) * 100) / box.width),
        pivotY: pct((((y * HEIGHT) / 100 - box.top) * 100) / box.height),
      })
    else if (e.type === 'pointermove') change({ x: pct(x + drag.current.dx), y: pct(y + drag.current.dy) })
  }
  return (
    <section className={'monitor' + (large ? ' expanded' : '')}>
      <div className="stage">
        <div className="format">
          <b>4:5</b>
          <span>1080 × 1350</span>
        </div>
        <IconButton label={large ? 'Exit full preview' : 'Expand preview'} onClick={() => expand(!large)}>
          {large ? <Minimize /> : <Maximize />}
        </IconButton>
        <div className="frame">
          <canvas
            width={WIDTH}
            height={HEIGHT}
            ref={canvas}
            aria-label="Video preview"
            className={pivot ? 'target' : ''}
            onPointerDown={pointer}
            onPointerMove={pointer}
            onLostPointerCapture={() => {
              drag.current = null
            }}
          />
          {pivot && (
            <Crosshair
              className="cross"
              size={40}
              style={{ left: (box.cx / WIDTH) * 100 + '%', top: (box.cy / HEIGHT) * 100 + '%' }}
            />
          )}
        </div>
        {pivot && (
          <button className="done" onClick={finish}>
            Tap the spindle hole <Check /> Done
          </button>
        )}
      </div>
      {children}
    </section>
  )
}
