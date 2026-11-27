import { useMemo, useState } from 'react'
import { ButtonRow, Readout, Widget } from '../Widget'
import s from './ds.module.css'
import { MarkerDefs, Seg, trim, useMarkers } from './svgParts'

const N = 8
type Algo = 'bully' | 'ring'
interface Msg {
  from: number
  to: number
  type: 'ELECTION' | 'OK' | 'COORDINATOR'
  /** ring: list of IDs carried in the message */
  ids?: number[]
  lost?: boolean
}
interface Step {
  text: string
  msgs: Msg[]
  /** processes that are currently running their own election (bully) */
  active: number[]
  winner?: number
}

function bully(up: boolean[], init: number): Step[] {
  const steps: Step[] = [{ text: `P${init} สังเกตว่า coordinator ไม่ตอบ → เริ่ม election`, msgs: [], active: [init] }]
  let wave = [init]
  const started = new Set([init])
  const count = { e: 0, ok: 0, c: 0 }
  for (let guard = 0; guard < N; guard++) {
    const elect: Msg[] = []
    const replies: Msg[] = []
    const next: number[] = []
    let winner: number | undefined
    for (const k of wave) {
      const higher = Array.from({ length: N - k - 1 }, (_, j) => k + 1 + j)
      for (const h of higher) elect.push({ from: k, to: h, type: 'ELECTION', lost: !up[h] })
      const alive = higher.filter((h) => up[h])
      for (const h of alive) {
        replies.push({ from: h, to: k, type: 'OK' })
        if (!started.has(h)) {
          started.add(h)
          next.push(h)
        }
      }
      if (!alive.length) winner = k
    }
    count.e += elect.length
    count.ok += replies.length
    steps.push({
      text: `${wave.map((k) => 'P' + k).join(', ')} ส่ง ELECTION ไปหาทุกตัวที่ ID สูงกว่า (${elect.length} ข้อความ${elect.some((m) => m.lost) ? ', ตัวที่ crash ไม่ตอบ' : ''})`,
      msgs: elect,
      active: [...wave],
    })
    if (replies.length) {
      const stopped = [...new Set(replies.map((r) => r.to))]
      steps.push({
        text: `ตัวที่ยังอยู่ตอบ OK กลับ (${replies.length} ข้อความ) → ${stopped.map((k) => 'P' + k).join(', ')} หยุด${next.length ? ` · ${next.map((h) => 'P' + h).join(', ')} เริ่ม election ของตัวเองต่อ` : ''}`,
        msgs: replies,
        active: winner !== undefined ? [winner] : next,
      })
    }
    if (winner !== undefined) {
      const others = Array.from({ length: N }, (_, i) => i).filter((i) => i !== winner && up[i])
      const coord = others.map((i) => ({ from: winner!, to: i, type: 'COORDINATOR' as const }))
      count.c += coord.length
      steps.push({ text: `ไม่มีใครที่ ID สูงกว่าตอบ P${winner} → P${winner} ชนะ`, msgs: [], active: [winner], winner })
      steps.push({
        text: `P${winner} ส่ง COORDINATOR(${winner}) ให้ทุกตัว (${coord.length} ข้อความ) · รวมทั้งหมด ELECTION ${count.e} + OK ${count.ok} + COORDINATOR ${count.c} = ${count.e + count.ok + count.c} ข้อความ`,
        msgs: coord,
        active: [],
        winner,
      })
      return steps
    }
    wave = next
  }
  return steps
}

function ring(up: boolean[], init: number): Step[] {
  const nextLive = (i: number) => {
    for (let k = 1; k <= N; k++) if (up[(i + k) % N]) return (i + k) % N
    return i
  }
  const steps: Step[] = [{ text: `P${init} สังเกตว่า coordinator ไม่ตอบ → สร้าง ELECTION [${init}] ส่งให้ตัวถัดไปที่ยังอยู่`, msgs: [], active: [init] }]
  let ids = [init]
  let at = init
  let count = 0
  for (let guard = 0; guard < N; guard++) {
    const to = nextLive(at)
    count++
    const skipped = (to - at + N) % N > 1
    steps.push({
      text:
        to === init
          ? `ELECTION [${ids.join(',')}] วนกลับถึง P${init} → ID สูงสุดคือ ${Math.max(...ids)}`
          : `P${at} ส่ง ELECTION [${ids.join(',')}] ให้ P${to}${skipped ? ' (ข้ามตัวที่ crash)' : ''} → P${to} ต่อ ID ตัวเอง`,
      msgs: [{ from: at, to, type: 'ELECTION', ids: [...ids] }],
      active: [to],
    })
    if (to === init) break
    ids = [...ids, to]
    at = to
  }
  const winner = Math.max(...ids)
  at = init
  for (let guard = 0; guard < N; guard++) {
    const to = nextLive(at)
    count++
    steps.push({
      text: to === init ? `COORDINATOR วนครบรอบกลับถึง P${init} → ลบทิ้ง · รวม ${count} ข้อความ (≈ 2N)` : `P${at} ส่ง COORDINATOR(${winner}) ต่อให้ P${to}`,
      msgs: [{ from: at, to, type: 'COORDINATOR', ids: [winner] }],
      active: [],
      winner,
    })
    if (to === init) break
    at = to
  }
  return steps
}

export function ElectionSim() {
  const [algo, setAlgo] = useState<Algo>('bully')
  const [up, setUp] = useState<boolean[]>(() => Array.from({ length: N }, (_, i) => i !== 7))
  const [init, setInit] = useState(4)
  const [step, setStep] = useState(0)
  const m = useMarkers()

  const steps = useMemo(() => (up[init] ? (algo === 'bully' ? bully(up, init) : ring(up, init)) : []), [algo, up, init])
  const cur = steps[Math.min(step, steps.length - 1)]

  const toggle = (i: number) => {
    setUp((u) => u.map((v, j) => (j === i ? !v : v)))
    setStep(0)
  }

  const cx = 280
  const cy = 160
  const R = 125
  const pos = (i: number) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / N
    return { x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) }
  }
  const color = (t: Msg['type']) => (t === 'OK' ? s.arrowOk : t === 'COORDINATOR' ? s.arrowWarn : s.arrow)
  const marker = (t: Msg['type']) => (t === 'OK' ? m.ok : t === 'COORDINATOR' ? m.warn : m.accent)

  return (
    <Widget
      title="จำลอง election: Bully vs Ring"
      hint="คลิกที่ process เพื่อทำให้ crash / ฟื้น เลือกตัวที่เริ่ม election แล้วกด ถัดไป (ค่าเริ่มต้นตามสไลด์: P7 ซึ่งเป็น coordinator crash และ P4 เป็นคนสังเกตเห็น)"
    >
      <ButtonRow>
        <Seg
          className={s.seg}
          value={algo}
          onChange={(v) => {
            setAlgo(v)
            setStep(0)
          }}
          options={[
            { id: 'bully', label: 'Bully' },
            { id: 'ring', label: 'Ring' },
          ]}
        />
        <label>
          เริ่มโดย
          <select
            value={init}
            onChange={(e) => {
              setInit(+e.target.value)
              setStep(0)
            }}
          >
            {Array.from({ length: N }, (_, i) => (
              <option key={i} value={i} disabled={!up[i]}>
                P{i}
              </option>
            ))}
          </select>
        </label>
        <button
          onClick={() => {
            setUp(Array.from({ length: N }, (_, i) => i !== 7))
            setInit(algo === 'bully' ? 4 : 3)
            setStep(0)
          }}
        >
          ค่าตามสไลด์
        </button>
        <button
          onClick={() => {
            setUp(Array.from({ length: N }, (_, i) => i !== 7))
            setInit(0)
            setStep(0)
          }}
        >
          แย่สุด: ID ต่ำสุดเป็นคนเริ่ม
        </button>
        <button
          onClick={() => {
            setUp(Array.from({ length: N }, (_, i) => i !== 7))
            setInit(6)
            setStep(0)
          }}
        >
          ดีสุด: ID รองสูงสุดเริ่ม
        </button>
      </ButtonRow>

      <svg className={s.svg} viewBox="0 0 560 320" style={{ maxWidth: 600, marginInline: 'auto' }} role="img" aria-label="process 8 ตัววางเป็นวง">
        <MarkerDefs m={m} />
        {algo === 'ring' &&
          Array.from({ length: N }, (_, i) => {
            const a = pos(i)
            const b = pos((i + 1) % N)
            const t = trim(a.x, a.y, b.x, b.y, 22, 22)
            return <line key={'r' + i} className={s.dash} {...t} />
          })}
        {cur?.msgs.map((msg, k) => {
          const a = pos(msg.from)
          const b = pos(msg.to)
          const t = trim(a.x, a.y, b.x, b.y, 22, 24)
          return (
            <g key={k}>
              <line className={msg.lost ? s.arrowMuted : color(msg.type)} {...t} markerEnd={`url(#${msg.lost ? m.muted : marker(msg.type)})`} />
              {msg.ids && (
                <text
                  className={msg.type === 'COORDINATOR' ? s.warnText : s.accentText}
                  x={(t.x1 + t.x2) / 2 + ((t.x1 + t.x2) / 2 - cx) * 0.18}
                  y={(t.y1 + t.y2) / 2 + ((t.y1 + t.y2) / 2 - cy) * 0.18 + 4}
                  textAnchor="middle"
                >
                  [{msg.ids.join(',')}]
                </text>
              )}
            </g>
          )
        })}
        {Array.from({ length: N }, (_, i) => {
          const { x, y } = pos(i)
          const isWin = cur?.winner === i
          const isAct = cur?.active.includes(i)
          const cls = !up[i] ? s.nodeDown : isWin ? s.nodeLead : isAct ? s.nodeOn : s.node
          return (
            <g key={i} onClick={() => toggle(i)} style={{ cursor: 'pointer' }}>
              <circle cx={x} cy={y} r={22} className={cls} />
              <text className={!up[i] ? s.nodeTextDown : isWin ? s.nodeTextDark : s.nodeText} x={x} y={y + 5} textAnchor="middle">
                {i}
              </text>
              {!up[i] && (
                <text className={s.small} x={x} y={y + (y > cy ? 36 : -28)} textAnchor="middle">
                  crash
                </text>
              )}
            </g>
          )
        })}
      </svg>
      <p className={s.note} style={{ textAlign: 'center' }}>
        สีบท = ELECTION · เขียว = OK · ส้ม = COORDINATOR · เส้นประเทา = ส่งไปหาตัวที่ crash (ไม่มีคำตอบ)
      </p>

      {steps.length === 0 ? (
        <Readout>ตัวที่เริ่ม election ต้องยังไม่ crash</Readout>
      ) : (
        <>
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
            <button onClick={() => setStep(steps.length - 1)} disabled={step >= steps.length - 1}>
              ข้ามไปจบ ⏭
            </button>
            <span className={s.note}>
              ขั้น {Math.min(step, steps.length - 1) + 1} / {steps.length}
            </span>
          </ButtonRow>
          <Readout>{cur.text}</Readout>
        </>
      )}
    </Widget>
  )
}
