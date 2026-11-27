import { useMemo, useState } from 'react'
import { ButtonRow, Readout, Widget } from '../Widget'
import s from './ds.module.css'
import { MarkerDefs, Seg, trim, useMarkers } from './svgParts'

/* ───────────── model ───────────── */

const NP = 3
type Kind = 'local' | 'send' | 'recv'
interface Ev {
  p: number // process index 0..NP-1
  kind: Kind
  /** send: destination process; recv: index of the send event */
  to?: number
  from?: number
  label: string
}

interface Stamped extends Ev {
  L: number
  V: number[]
}

/** Run the Lamport (LC1, LC2) and vector clock rules over the events in creation order. */
function stamp(evs: Ev[]): Stamped[] {
  const L = Array(NP).fill(0)
  const V = Array.from({ length: NP }, () => Array(NP).fill(0))
  const out: Stamped[] = []
  for (const e of evs) {
    if (e.kind === 'recv' && e.from !== undefined) {
      const m = out[e.from]
      L[e.p] = Math.max(L[e.p], m.L) // LC2b step 1
      V[e.p] = V[e.p].map((v, i) => Math.max(v, m.V[i])) // element-wise max
    }
    L[e.p] += 1 // LC1
    V[e.p] = V[e.p].map((v, i) => (i === e.p ? v + 1 : v))
    out.push({ ...e, L: L[e.p], V: [...V[e.p]] })
  }
  return out
}

/** -1: a → b, 1: b → a, 0: concurrent (decided by vector clocks) */
function relation(a: number[], b: number[]) {
  const le = a.every((v, i) => v <= b[i])
  const ge = a.every((v, i) => v >= b[i])
  if (le && !ge) return -1
  if (ge && !le) return 1
  return 0
}

const PNAME = ['P1', 'P2', 'P3']
const vec = (v: number[]) => `(${v.join(',')})`

/* the example used in the slides: a, b on P1 · c, d on P2 · e, f on P3 */
const SLIDE: Ev[] = [
  { p: 0, kind: 'local', label: 'a' },
  { p: 2, kind: 'local', label: 'e' },
  { p: 0, kind: 'send', to: 1, label: 'b' },
  { p: 1, kind: 'recv', from: 2, label: 'c' },
  { p: 1, kind: 'send', to: 2, label: 'd' },
  { p: 2, kind: 'recv', from: 4, label: 'f' },
]
/* two concurrent sends that cross */
const CROSS: Ev[] = [
  { p: 0, kind: 'send', to: 1, label: 'a' },
  { p: 1, kind: 'send', to: 0, label: 'b' },
  { p: 1, kind: 'recv', from: 0, label: 'c' },
  { p: 0, kind: 'recv', from: 1, label: 'd' },
  { p: 2, kind: 'local', label: 'e' },
  { p: 2, kind: 'local', label: 'f' },
  { p: 2, kind: 'send', to: 0, label: 'g' },
  { p: 0, kind: 'recv', from: 6, label: 'h' },
]

const nextLabel = (evs: Ev[]) => {
  const used = new Set(evs.map((e) => e.label))
  for (let i = 0; i < 26; i++) {
    const c = String.fromCharCode(97 + i)
    if (!used.has(c)) return c
  }
  return 'e' + evs.length
}

/**
 * Build a space-time diagram for three processes: local events, sends and receives.
 * Every event gets its Lamport timestamp and vector timestamp; pick two events to compare.
 */
export function ClockLab() {
  const [evs, setEvs] = useState<Ev[]>(SLIDE)
  const [show, setShow] = useState<'both' | 'L' | 'V'>('both')
  const [sel, setSel] = useState<number[]>([])
  const m = useMarkers()

  const st = useMemo(() => stamp(evs), [evs])
  const received = new Set(evs.filter((e) => e.kind === 'recv').map((e) => e.from!))
  const inFlight = evs.map((e, i) => ({ e, i })).filter(({ e, i }) => e.kind === 'send' && !received.has(i))

  const add = (e: Omit<Ev, 'label'>) => {
    setEvs((prev) => [...prev, { ...e, label: nextLabel(prev) }])
    setSel([])
  }
  const reset = (x: Ev[]) => {
    setEvs(x)
    setSel([])
  }
  const undo = () => {
    // removing a send that was already received would orphan the receive: remove both
    setEvs((prev) => {
      if (!prev.length) return prev
      const last = prev.length - 1
      return prev.slice(0, last).filter((e) => !(e.kind === 'recv' && e.from === last))
    })
    setSel([])
  }
  const pick = (i: number) =>
    setSel((cur) => (cur.includes(i) ? cur.filter((x) => x !== i) : cur.length >= 2 ? [cur[1], i] : [...cur, i]))

  // layout
  const W = 720
  const left = 60
  const right = W - 24
  const colW = Math.min(78, (right - left - 30) / Math.max(evs.length, 1))
  const X = (i: number) => left + 30 + i * colW
  const Y = (p: number) => 46 + p * 96
  const H = Y(NP - 1) + 56

  const [a, b] = sel.map((i) => st[i])
  let verdict = null
  if (a && b) {
    const r = relation(a.V, b.V)
    const lamportSaysBefore = a.L < b.L ? `${a.label} ก่อน ${b.label}` : a.L > b.L ? `${b.label} ก่อน ${a.label}` : 'เท่ากัน'
    verdict = (
      <>
        {a.label}: L = <b>{a.L}</b>, V = <b>{vec(a.V)}</b> · {b.label}: L = <b>{b.L}</b>, V = <b>{vec(b.V)}</b>
        <br />
        {r === -1 && (
          <>
            V({a.label}) ≤ V({b.label}) ทุกช่องและน้อยกว่าอย่างน้อยหนึ่งช่อง → <b>{a.label} → {b.label}</b> (happened-before)
          </>
        )}
        {r === 1 && (
          <>
            V({b.label}) ≤ V({a.label}) ทุกช่องและน้อยกว่าอย่างน้อยหนึ่งช่อง → <b>{b.label} → {a.label}</b> (happened-before)
          </>
        )}
        {r === 0 && (
          <>
            บางช่อง {a.label} มากกว่า บางช่อง {b.label} มากกว่า → <b>{a.label} ∥ {b.label} (concurrent)</b>
            {a.L !== b.L && (
              <>
                {' '}
                · สังเกต: Lamport บอกแค่ว่า {lamportSaysBefore} แต่สรุปไม่ได้ว่าเกิด happened-before จริง
              </>
            )}
          </>
        )}
      </>
    )
  }

  // total order by (L, process id) – Lamport's tie-break
  const total = st
    .map((e, i) => ({ e, i }))
    .sort((x, y) => x.e.L - y.e.L || x.e.p - y.e.p)
    .map(({ e }) => `${e.label}(${e.L},${PNAME[e.p]})`)

  return (
    <Widget
      title="ห้องทดลอง Lamport clock & Vector clock"
      hint="กดปุ่มของแต่ละ process เพื่อเพิ่มเหตุการณ์ภายใน ส่ง หรือรับข้อความ แล้วคลิกจุด 2 จุดเพื่อเทียบว่าเกิดก่อนหลังกันหรือ concurrent"
    >
      <ButtonRow>
        <button onClick={() => reset(SLIDE)}>ตัวอย่างในสไลด์ (a–f)</button>
        <button onClick={() => reset(CROSS)}>ข้อความไขว้กัน</button>
        <button onClick={() => reset([])}>เริ่มจากว่าง</button>
        <button onClick={undo} disabled={!evs.length}>
          ย้อน 1 ขั้น
        </button>
        <Seg
          className={s.seg}
          value={show}
          onChange={setShow}
          options={[
            { id: 'both', label: 'L + V' },
            { id: 'L', label: 'Lamport' },
            { id: 'V', label: 'Vector' },
          ]}
        />
      </ButtonRow>

      <svg className={s.svg} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="แผนภาพ space-time ของ 3 process">
        <MarkerDefs m={m} />
        {PNAME.map((n, p) => (
          <g key={n}>
            <line className={s.axis} x1={left} y1={Y(p)} x2={right} y2={Y(p)} markerEnd={`url(#${m.muted})`} />
            <text className={s.axisLabel} x={14} y={Y(p) + 5}>
              {n}
            </text>
          </g>
        ))}
        {/* messages */}
        {st.map((e, i) => {
          if (e.kind !== 'recv' || e.from === undefined) return null
          const snd = st[e.from]
          const t = trim(X(e.from), Y(snd.p), X(i), Y(e.p), 7, 7)
          return <line key={'m' + i} className={s.arrow} {...t} markerEnd={`url(#${m.accent})`} />
        })}
        {inFlight.map(({ e, i }) => {
          const t = trim(X(i), Y(e.p), X(i) + 46, Y(e.p) + (Y(e.to!) - Y(e.p)) * 0.45, 7, 0)
          return (
            <g key={'f' + i}>
              <line className={s.arrowMuted} {...t} markerEnd={`url(#${m.muted})`} />
              <text className={s.small} x={t.x2 + 4} y={t.y2 + 4}>
                ถึง {PNAME[e.to!]}
              </text>
            </g>
          )
        })}
        {/* events */}
        {st.map((e, i) => {
          const on = sel.includes(i)
          const stampTxt = show === 'L' ? `${e.L}` : show === 'V' ? vec(e.V) : `${e.L} · ${vec(e.V)}`
          return (
            <g key={'e' + i} onClick={() => pick(i)} style={{ cursor: 'pointer' }}>
              <circle cx={X(i)} cy={Y(e.p)} r={on ? 8 : 6.5} className={on ? s.eventSel : s.event} />
              <text className={s.label} x={X(i)} y={Y(e.p) - 14} textAnchor="middle" style={{ fontWeight: 700 }}>
                {e.label}
              </text>
              <text className={s.accentText} x={X(i)} y={Y(e.p) + 24} textAnchor="middle" style={{ fontSize: 11.5 }}>
                {stampTxt}
              </text>
            </g>
          )
        })}
      </svg>

      <div className={s.grid2}>
        {PNAME.map((n, p) => (
          <div key={n} className={s.box}>
            <div className={s.boxTitle}>{n}</div>
            <ButtonRow>
              <button onClick={() => add({ p, kind: 'local' })}>เหตุการณ์ภายใน</button>
              {PNAME.map((t, q) =>
                q === p ? null : (
                  <button key={t} onClick={() => add({ p, kind: 'send', to: q })}>
                    ส่ง → {t}
                  </button>
                ),
              )}
              {inFlight
                .filter(({ e }) => e.to === p)
                .map(({ e, i }) => (
                  <button key={'r' + i} onClick={() => add({ p, kind: 'recv', from: i })}>
                    รับจาก {e.label} ({PNAME[e.p]})
                  </button>
                ))}
            </ButtonRow>
          </div>
        ))}
      </div>

      <Readout>
        {verdict ?? <>คลิกจุดเหตุการณ์ 2 จุดบนแผนภาพเพื่อเทียบกัน (เลือกแล้ว {sel.length}/2)</>}
        <br />
        <span style={{ color: 'var(--muted)' }}>Total order ตาม (L, process id): </span>
        {total.join(' → ') || '–'}
      </Readout>
    </Widget>
  )
}
