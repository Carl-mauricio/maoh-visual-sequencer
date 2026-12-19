import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { ChevronDown, Maximize, Minimize, Check, Crosshair } from 'lucide-react'
import { IconButton } from './Controls.tsx'
import { angle, clamp, draw, heights, layout, WIDTH, type Composition, type Format } from './composition.ts'

type Props = {
  art: HTMLImageElement
  settings: Composition
  rpm: number
  time: number
  change: (patch: Partial<Composition>) => void
  pivot: boolean
  finish: () => void
  children: ReactNode
}
export function Stage({ art, settings, rpm, time, change, pivot, finish, children }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [large, expand] = useState(false)
  const drag = useRef<{
    dx: number
    dy: number
    id: number
    initial: ReturnType<typeof layout>
    theta: number
  } | null>(null)
  const height = heights[settings.format]
  const box = layout(art.naturalWidth, art.naturalHeight, settings)
  useLayoutEffect(() => {
    const ctx = canvas.current!.getContext('2d', { alpha: false })!
    draw(ctx, art, settings, rpm, time)
  }, [art, settings, rpm, time])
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
      drag.current = {
        dx: settings.x - x,
        dy: settings.y - y,
        id: e.pointerId,
        initial: box,
        theta: angle(time, rpm, settings.clockwise),
      }
    }
    if (drag.current?.id !== e.pointerId) return
    const pct = (n: number) => +clamp(n, 0, 100).toFixed(2)
    if (pivot) {
      // Invert the transform at pointer-down. Reusing the changing pivot here
      // would amplify small movements when the image is rotated half a turn.
      const { initial, theta } = drag.current
      const dx = (x * WIDTH) / 100 - initial.cx
      const dy = (y * height) / 100 - initial.cy
      const localX = initial.cx - initial.left + dx * Math.cos(theta) + dy * Math.sin(theta)
      const localY = initial.cy - initial.top + dy * Math.cos(theta) - dx * Math.sin(theta)
      change({
        pivotX: pct((100 * localX) / initial.width),
        pivotY: pct((100 * localY) / initial.height),
      })
    } else if (e.type === 'pointermove') change({ x: pct(x + drag.current.dx), y: pct(y + drag.current.dy) })
  }
  return (
    <section className={'monitor' + (large ? ' expanded' : '')}>
      <div className="stage">
        <label className="format">
          <b>{settings.format}</b>
          <ChevronDown aria-hidden="true" />
          <span>{WIDTH} × {height}</span>
          <select
            aria-label="Aspect ratio"
            value={settings.format}
            onChange={(e) => change({ format: e.target.value as Format })}
          >
            <option value="1:1">1:1 · Square</option>
            <option value="4:5">4:5 · Portrait</option>
            <option value="9:16">9:16 · Reels and Stories</option>
          </select>
        </label>
        <IconButton label={large ? 'Exit full preview' : 'Expand preview'} onClick={() => expand(!large)}>
          {large ? <Minimize /> : <Maximize />}
        </IconButton>
        <div className="frame" style={{ '--ratio': WIDTH / height } as React.CSSProperties}>
          <canvas
            width={WIDTH}
            height={height}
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
              style={{ left: (box.cx / WIDTH) * 100 + '%', top: (box.cy / height) * 100 + '%' }}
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
