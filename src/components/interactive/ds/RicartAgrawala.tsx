import { useMemo, useState } from 'react'
import { ButtonRow, Readout, Widget } from '../Widget'
import s from './ds.module.css'
import { MarkerDefs, trim, useMarkers } from './svgParts'

type Status = 'RELEASED' | 'WANTED' | 'HELD'
interface PState {
  status: Status
  oks: number
  queue: number[]
}
interface Msg {
  from: number
  to: number
  type: 'REQ' | 'OK'
  ts?: number
}
interface Step {
  text: string
  msgs: Msg[]
  ps: PState[]
}

/** Pre-compute every phase of Ricart–Agrawala for the chosen requesters. */
function simulate(n: number, ts: (number | null)[]): Step[] {
  const want = ts.map((t, i) => (t === null ? -1 : i)).filter((i) => i >= 0)
  const ps: PState[] = Array.from({ length: n }, () => ({ status: 'RELEASED', oks: 0, queue: [] }))
  const snap = () => ps.map((p) => ({ ...p, queue: [...p.queue] }))
  const lower = (a: number, b: number) => ts[a]! < ts[b]! || (ts[a] === ts[b] && a < b) // (timestamp, id)
  const steps: Step[] = [{ text: 'เริ่มต้น: ทุก process อยู่สถานะ RELEASED', msgs: [], ps: snap() }]
  if (!want.length) return steps

  // 1. broadcast REQUEST
  const reqs: Msg[] = []
  for (const q of want) {
    ps[q].status = 'WANTED'
    for (let r = 0; r < n; r++) if (r !== q) reqs.push({ from: q, to: r, type: 'REQ', ts: ts[q]! })
  }
  steps.push({
    text: `${want.map((q) => `P${q}`).join(', ')} อยากเข้า → ส่ง REQUEST(timestamp, ID) ไปหาทุกตัว (${reqs.length} ข้อความ)`,
    msgs: reqs,
    ps: snap(),
  })

  // 2. every receiver answers OK or queues
  const oks: Msg[] = []
  const notes: string[] = []
  for (const m of reqs) {
    const r = ps[m.to]
    const replyOk = r.status === 'RELEASED' || (r.status === 'WANTED' && lower(m.from, m.to))
    if (replyOk) {
      oks.push({ from: m.to, to: m.from, type: 'OK' })
      ps[m.from].oks++
    } else {
      r.queue.push(m.from)
      notes.push(`P${m.to} เก็บคำขอของ P${m.from} ไว้ในคิว เพราะ (${ts[m.to]}, ${m.to}) ของตัวเองน้อยกว่า (${ts[m.from]}, ${m.from})`)
    }
  }
  steps.push({
    text: `ตอบ REQUEST: ตัวที่ไม่อยากเข้าตอบ OK ทันที · ตัวที่อยากเข้าเหมือนกันเทียบ timestamp ใครน้อยกว่าชนะ${notes.length ? ' · ' + notes.join(' · ') : ''}`,
    msgs: oks,
    ps: snap(),
  })

  // 3. enter / exit in turn
  const done = new Set<number>()
  for (let guard = 0; guard < n; guard++) {
    const h = want.find((q) => !done.has(q) && ps[q].oks === n - 1)
    if (h === undefined) break
    ps[h].status = 'HELD'
    steps.push({ text: `P${h} ได้ OK ครบ ${n - 1} ตัว → เข้า critical section`, msgs: [], ps: snap() })
    const out: Msg[] = ps[h].queue.map((q) => ({ from: h, to: q, type: 'OK' as const }))
    for (const q of ps[h].queue) ps[q].oks++
    ps[h].queue = []
    ps[h].status = 'RELEASED'
    ps[h].oks = 0
    done.add(h)
    steps.push({
      text: out.length ? `P${h} ออกจาก CS → ส่ง OK ให้ทุกตัวในคิว (${out.map((m) => `P${m.to}`).join(', ')})` : `P${h} ออกจาก CS (คิวว่าง ไม่ต้องส่งอะไร)`,
      msgs: out,
      ps: snap(),
    })
  }
  const total = want.length * 2 * (n - 1)
  steps.push({ text: `จบ: ทุกตัวได้เข้า CS ตามลำดับ (timestamp, ID) · ใช้ข้อความรวม ${total} = ${want.length} × 2(N−1)`, msgs: [], ps: snap() })
  return steps
}

const PRESETS: { name: string; n: number; ts: (number | null)[] }[] = [
  { name: 'สไลด์: P0 (8) กับ P2 (12) ขอพร้อมกัน', n: 3, ts: [8, null, 12] },
  { name: '3 ตัวขอพร้อมกัน', n: 3, ts: [5, 3, 9] },
  { name: 'timestamp เท่ากัน (ตัดสินด้วย ID)', n: 4, ts: [null, 7, null, 7] },
]

export function RicartAgrawala() {
  const [n, setN] = useState(3)
  const [ts, setTs] = useState<(number | null)[]>([8, null, 12])
  const [step, setStep] = useState(0)
  const m = useMarkers()
  const steps = useMemo(() => simulate(n, ts), [n, ts])
  const cur = steps[Math.min(step, steps.length - 1)]

  const load = (p: (typeof PRESETS)[number]) => {
    setN(p.n)
    setTs(p.ts)
    setStep(0)
  }

  // layout: processes on a circle
  const cx = 280
  const cy = 172
  const R = 105
  const pos = (i: number) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / n
    return { x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) }
  }

  return (
    <Widget
      title="Ricart–Agrawala ทีละขั้น"
      hint="เลือกว่าใครอยากเข้า critical section และ timestamp ของคำขอ แล้วกด ถัดไป ดูว่าใครตอบ OK ใครเก็บคำขอไว้ในคิว"
    >
      <ButtonRow>
        {PRESETS.map((p) => (
          <button key={p.name} onClick={() => load(p)}>
            {p.name}
          </button>
        ))}
      </ButtonRow>
      <div className={s.inputs}>
        <label>
          N =
          <select
            value={n}
            onChange={(e) => {
              const k = +e.target.value
              setN(k)
              setTs((t) => Array.from({ length: k }, (_, i) => t[i] ?? null))
              setStep(0)
            }}
          >
            {[2, 3, 4, 5].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        {Array.from({ length: n }, (_, i) => (
          <label key={i}>
            P{i}
            <select
              value={ts[i] === null ? '' : String(ts[i])}
              onChange={(e) => {
                const v = e.target.value === '' ? null : +e.target.value
                setTs((t) => t.map((x, j) => (j === i ? v : x)))
                setStep(0)
              }}
            >
              <option value="">ไม่ขอ</option>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((k) => (
                <option key={k} value={k}>
                  ts = {k}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>

      <svg className={s.svg} viewBox="0 0 560 330" style={{ maxWidth: 600, marginInline: 'auto' }} role="img" aria-label="process และข้อความในขั้นปัจจุบัน">
        <MarkerDefs m={m} />
        {cur.msgs.map((msg, k) => {
          const a = pos(msg.from)
          const b = pos(msg.to)
          // offset REQ and OK lines a little so two directions don't overlap
          const nx = -(b.y - a.y)
          const ny = b.x - a.x
          const len = Math.hypot(nx, ny) || 1
          const off = msg.type === 'REQ' ? 7 : -7
          const t = trim(a.x + (nx / len) * off, a.y + (ny / len) * off, b.x + (nx / len) * off, b.y + (ny / len) * off, 28, 28)
          return (
            <g key={k}>
              <line className={msg.type === 'REQ' ? s.arrow : s.arrowOk} {...t} markerEnd={`url(#${msg.type === 'REQ' ? m.accent : m.ok})`} />
              <text
                className={msg.type === 'REQ' ? s.accentText : s.okText}
                x={t.x1 + (t.x2 - t.x1) * 0.35 + (nx / len) * off * 1.8}
                y={t.y1 + (t.y2 - t.y1) * 0.35 + (ny / len) * off * 1.8 + 4}
                textAnchor="middle"
                style={{ fontSize: 11.5 }}
              >
                {msg.type === 'REQ' ? msg.ts : 'OK'}
              </text>
            </g>
          )
        })}
        {cur.ps.map((p, i) => {
          const { x, y } = pos(i)
          const cls = p.status === 'HELD' ? s.nodeLead : p.status === 'WANTED' ? s.nodeOn : s.node
          const below = y > cy + 10
          return (
            <g key={i}>
              <circle cx={x} cy={y} r={24} className={cls} />
              <text className={p.status === 'HELD' ? s.nodeTextDark : s.nodeText} x={x} y={y + 5} textAnchor="middle">
                P{i}
              </text>
              <text className={s.small} x={x} y={below ? y + 42 : y - 32} textAnchor="middle">
                {p.status}
                {p.status === 'WANTED' ? ` · OK ${p.oks}/${n - 1}` : ''}
              </text>
              {p.queue.length > 0 && (
                <text className={s.warnText} x={x} y={below ? y + 57 : y - 47} textAnchor="middle">
                  คิว: [{p.queue.map((q) => 'P' + q).join(', ')}]
                </text>
              )}
              {ts[i] !== null && (
                <text className={s.accentText} x={x + (x >= cx ? 30 : -30)} y={y + 5} textAnchor={x >= cx ? 'start' : 'end'}>
                  ts={ts[i]}
                </text>
              )}
            </g>
          )
        })}
      </svg>

      <ButtonRow>
        <button onClick={() => setStep(0)} disabled={step === 0}>
          ⏮ เริ่มใหม่
        </button>
        <button onClick={() => setStep((k) => Math.max(0, k - 1))} disabled={step === 0}>
          ◀ ก่อนหน้า
        </button>
        <button onClick={() => setStep((k) => Math.min(steps.length - 1, k + 1))} disabled={step >= steps.length - 1}>
          ถัดไป ▶
        </button>
        <span className={s.note}>
          ขั้น {Math.min(step, steps.length - 1) + 1} / {steps.length}
        </span>
      </ButtonRow>
      <Readout>{cur.text}</Readout>
      <ol className={s.log}>
        {steps.slice(0, step + 1).map((st, k) => (
          <li key={k} className={k === step ? s.now : undefined}>
            <span className={s.stepNo}>{k + 1}</span>
            {st.text}
          </li>
        ))}
      </ol>
    </Widget>
  )
}
