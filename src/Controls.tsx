import { useState, type ReactNode } from 'react'
import { clamp } from './composition.ts'

type NumberProps = {
  label: string
  value: number
  min: number
  max: number
  precision?: number
  unit?: string
  change: (n: number) => void
}
export function NumberField({ label, value, min, max, precision = 2, unit, change }: NumberProps) {
  const [draft, setDraft] = useState<string>()
  const format = (v: number) => (precision === 3 ? v.toFixed(3) : String(+v.toFixed(precision)))
  function update(raw: string, blur = false) {
    const v = Number(raw.replace(',', '.'))
    if (raw.trim() && Number.isFinite(v) && (blur || (v >= min && v <= max))) {
      change(+clamp(v, min, max).toFixed(precision))
    }
    setDraft(blur ? undefined : raw)
  }
  return (
    <label className="number">
      <input
        type="text"
        inputMode="decimal"
        aria-label={label}
        value={draft ?? format(value)}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => update(e.target.value)}
        onBlur={(e) => update(e.target.value, true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
          if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            e.preventDefault()
            update(String(value + (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 0.01 : 1)), true)
          }
        }}
      />
      {unit && <span>{unit}</span>}
    </label>
  )
}

export function Slider(props: NumberProps) {
  const { label, value, min, max, change } = props
  return (
    <div className="slider">
      <div>
        <span>{label}</span>
        <NumberField {...props} />
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step="0.1"
        value={value}
        aria-label={label + ' slider'}
        onChange={(e) => change(Number(e.target.value))}
        style={{ '--progress': ((value - min) / (max - min)) * 100 + '%' } as React.CSSProperties}
      />
    </div>
  )
}

export function IconButton({
  label,
  children,
  onClick,
  active,
  disabled,
}: {
  label: string
  children: ReactNode
  onClick: () => void
  active?: boolean
  disabled?: boolean
}) {
  return (
    <button
      aria-label={label}
      title={label}
      className="icon"
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  )
}
