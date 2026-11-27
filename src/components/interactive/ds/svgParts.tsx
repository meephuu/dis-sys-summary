import { useId } from 'react'

/** Arrow-head markers in the theme colours. Returns ids to use as markerEnd={`url(#${m.accent})`}. */
export function useMarkers() {
  const base = useId().replace(/:/g, '')
  return {
    accent: `${base}-acc`,
    muted: `${base}-mut`,
    ok: `${base}-ok`,
    warn: `${base}-warn`,
    text: `${base}-txt`,
  }
}

export function MarkerDefs({ m }: { m: ReturnType<typeof useMarkers> }) {
  const one = (id: string, color: string) => (
    <marker key={id} id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 0 L 10 5 L 0 10 z" style={{ fill: color }} />
    </marker>
  )
  return (
    <defs>
      {one(m.accent, 'var(--accent)')}
      {one(m.muted, 'var(--muted)')}
      {one(m.ok, 'var(--ex)')}
      {one(m.warn, 'var(--warn)')}
      {one(m.text, 'var(--text)')}
    </defs>
  )
}

/** Segmented button group (single choice). */
export function Seg<T extends string | number>({
  options,
  value,
  onChange,
  className,
}: {
  options: { id: T; label: string }[]
  value: T
  onChange: (v: T) => void
  className?: string
}) {
  return (
    <span className={className} role="group">
      {options.map((o) => (
        <button key={String(o.id)} aria-pressed={o.id === value} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </span>
  )
}

/** Shorten a line from (x1,y1) to (x2,y2) by `a` px at the start and `b` px at the end (so arrows don't overlap dots). */
export function trim(x1: number, y1: number, x2: number, y2: number, a: number, b: number) {
  const dx = x2 - x1
  const dy = y2 - y1
  const len = Math.hypot(dx, dy) || 1
  return {
    x1: x1 + (dx * a) / len,
    y1: y1 + (dy * a) / len,
    x2: x2 - (dx * b) / len,
    y2: y2 - (dy * b) / len,
  }
}
