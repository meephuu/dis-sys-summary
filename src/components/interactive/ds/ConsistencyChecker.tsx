import { useMemo, useState } from 'react'
import { ButtonRow, Widget } from '../Widget'
import s from './ds.module.css'

/* ───────────── model ───────────── */

interface OpDef {
  p: number
  kind: 'W' | 'R'
  v: 'x' | 'y'
  /** written value, or default read value */
  val: string
  /** read options */
  opts?: string[]
  /** real-time interval (only used by linearizability) */
  s: number
  e: number
}
interface Op extends OpDef {
  i: number
}
interface Scenario {
  name: string
  desc: string
  procs: number
  ops: OpDef[]
  /** the slide's Lin-vs-Seq table only lists orderings where both reads come after all writes */
  readsLast?: boolean
}

const SCENARIOS: Scenario[] = [
  {
    name: 'ข้อสอบตัวอย่าง ข้อ 4',
    desc: 'x, y เริ่มที่ 0 · P2 อ่านได้ x = a ก่อนเขียน y = b · P3 อ่าน y แล้วอ่าน x (คลิกที่กล่อง R ของ P3 เพื่อเปลี่ยนค่าที่อ่านได้)',
    procs: 3,
    ops: [
      { p: 0, kind: 'W', v: 'x', val: 'a', s: 0, e: 2 },
      { p: 1, kind: 'R', v: 'x', val: 'a', s: 3, e: 4.2 },
      { p: 1, kind: 'W', v: 'y', val: 'b', s: 4.8, e: 6.4 },
      { p: 2, kind: 'R', v: 'y', val: 'b', opts: ['0', 'b'], s: 7, e: 8.2 },
      { p: 2, kind: 'R', v: 'x', val: '0', opts: ['0', 'a'], s: 8.6, e: 9.8 },
    ],
  },
  {
    name: 'Read ระหว่าง write (Kleppmann 9-2/9-3)',
    desc: 'P1 = client A, P2 = client B, P3 = client C ที่กำลัง write(x, 1) · read ที่ทับเวลากับ write ได้ 0 หรือ 1 ก็ได้ แต่เมื่อมีคนอ่านได้ 1 แล้ว read ที่เริ่มหลังจากนั้นต้องได้ 1 · ลองเปลี่ยน read ที่สองของ B เป็น 0',
    procs: 3,
    ops: [
      { p: 0, kind: 'R', v: 'x', val: '0', opts: ['0', '1'], s: 0, e: 1.4 },
      { p: 0, kind: 'R', v: 'x', val: '1', opts: ['0', '1'], s: 3.4, e: 4.9 },
      { p: 0, kind: 'R', v: 'x', val: '1', opts: ['0', '1'], s: 8.6, e: 10 },
      { p: 1, kind: 'R', v: 'x', val: '0', opts: ['0', '1'], s: 1.8, e: 3.2 },
      { p: 1, kind: 'R', v: 'x', val: '1', opts: ['0', '1'], s: 5.4, e: 6.9 },
      { p: 2, kind: 'W', v: 'x', val: '1', s: 2.6, e: 8 },
    ],
  },
  {
    name: 'Linearizability vs Sequential (สไลด์)',
    desc: 'W(x)a ทับเวลากับ W(y)b และ W(y)a ทับเวลากับ W(x)b · ตามตารางในสไลด์ ทุก ordering ให้ read อยู่ท้ายสุด (หลัง write ทั้ง 4)',
    procs: 2,
    readsLast: true,
    ops: [
      { p: 0, kind: 'W', v: 'x', val: 'a', s: 0, e: 2.2 },
      { p: 0, kind: 'W', v: 'y', val: 'a', s: 4.4, e: 6.6 },
      { p: 0, kind: 'R', v: 'x', val: 'b', opts: ['a', 'b'], s: 8, e: 9.6 },
      { p: 1, kind: 'W', v: 'y', val: 'b', s: 1, e: 3.2 },
      { p: 1, kind: 'W', v: 'x', val: 'b', s: 5.2, e: 7.4 },
      { p: 1, kind: 'R', v: 'y', val: 'a', opts: ['a', 'b'], s: 8, e: 9.6 },
    ],
  },
  {
    name: 'Causal: รูป 7.9 (a)',
    desc: 'P2 อ่าน a แล้วค่อยเขียน b → W(x)a กับ W(x)b เกี่ยวกันเชิง causal ทุก process ต้องเห็น a ก่อน b',
    procs: 4,
    ops: [
      { p: 0, kind: 'W', v: 'x', val: 'a', s: 0, e: 1.4 },
      { p: 1, kind: 'R', v: 'x', val: 'a', s: 2, e: 3.2 },
      { p: 1, kind: 'W', v: 'x', val: 'b', s: 3.8, e: 5 },
      { p: 2, kind: 'R', v: 'x', val: 'b', opts: ['0', 'a', 'b'], s: 6, e: 7.4 },
      { p: 2, kind: 'R', v: 'x', val: 'a', opts: ['0', 'a', 'b'], s: 8, e: 9.4 },
      { p: 3, kind: 'R', v: 'x', val: 'a', opts: ['0', 'a', 'b'], s: 6, e: 7.4 },
      { p: 3, kind: 'R', v: 'x', val: 'b', opts: ['0', 'a', 'b'], s: 8, e: 9.4 },
    ],
  },
  {
    name: 'Causal: รูป 7.9 (b)',
    desc: 'W(x)a กับ W(x)b เป็น concurrent writes (ไม่มีใครอ่านค่าของอีกฝั่งก่อนเขียน) → แต่ละ process เห็นคนละลำดับได้',
    procs: 4,
    ops: [
      { p: 0, kind: 'W', v: 'x', val: 'a', s: 0, e: 2 },
      { p: 1, kind: 'W', v: 'x', val: 'b', s: 1.5, e: 3.5 },
      { p: 2, kind: 'R', v: 'x', val: 'b', opts: ['0', 'a', 'b'], s: 6, e: 7.4 },
      { p: 2, kind: 'R', v: 'x', val: 'a', opts: ['0', 'a', 'b'], s: 8, e: 9.4 },
      { p: 3, kind: 'R', v: 'x', val: 'a', opts: ['0', 'a', 'b'], s: 6, e: 7.4 },
      { p: 3, kind: 'R', v: 'x', val: 'b', opts: ['0', 'a', 'b'], s: 8, e: 9.4 },
    ],
  },
]

const name = (o: Op) => (o.kind === 'W' ? `W${o.p + 1}(${o.v})${o.val}` : `R${o.p + 1}(${o.v})${o.val}`)

/** Find a total order of `ops` (respecting `before`) in which every read returns the latest write. */
function search(ops: Op[], before: (a: Op, b: Op) => boolean, readsLast = false): Op[] | null {
  const n = ops.length
  const used = Array(n).fill(false)
  const order: Op[] = []
  const nWrites = ops.filter((o) => o.kind === 'W').length
  const dfs = (mem: Record<string, string>, writes: number): boolean => {
    if (order.length === n) return true
    for (let k = 0; k < n; k++) {
      if (used[k]) continue
      const o = ops[k]
      // every op that must come before o is already placed
      if (ops.some((q, j) => !used[j] && j !== k && before(q, o))) continue
      if (o.kind === 'R') {
        if (readsLast && writes < nWrites) continue
        if ((mem[o.v] ?? '0') !== o.val) continue
        used[k] = true
        order.push(o)
        if (dfs(mem, writes)) return true
      } else {
        used[k] = true
        order.push(o)
        if (dfs({ ...mem, [o.v]: o.val }, writes + 1)) return true
      }
      used[k] = false
      order.pop()
    }
    return false
  }
  return dfs({}, 0) ? [...order] : null
}

interface Verdict {
  ok: boolean
  why: string
}

function check(sc: Scenario, vals: string[]) {
  const ops: Op[] = sc.ops.map((o, i) => ({ ...o, i, val: o.kind === 'R' ? vals[i] : o.val }))
  const prog = (a: Op, b: Op) => a.p === b.p && a.i < b.i

  // sequential: one total order, program order kept
  const seq = search(ops, prog, sc.readsLast)
  // linearizable: + real time (a finished before b started → a first)
  const lin = search(ops, (a, b) => prog(a, b) || a.e < b.s)

  // causal: program order + "read returns value written by w" → closure
  const n = ops.length
  const hb: boolean[][] = Array.from({ length: n }, () => Array(n).fill(false))
  for (const a of ops) for (const b of ops) if (prog(a, b)) hb[a.i][b.i] = true
  for (const r of ops)
    if (r.kind === 'R' && r.val !== '0') {
      const w = ops.find((o) => o.kind === 'W' && o.v === r.v && o.val === r.val)
      if (w) hb[w.i][r.i] = true
    }
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (hb[i][k] && hb[k][j]) hb[i][j] = true
  let causalFail: number | null = null
  for (let p = 0; p < sc.procs && causalFail === null; p++) {
    const view = ops.filter((o) => o.kind === 'W' || o.p === p)
    if (!view.some((o) => o.p === p && o.kind === 'R')) continue
    if (!search(view, (a, b) => hb[a.i][b.i])) causalFail = p
  }
  const writes = ops.filter((o) => o.kind === 'W')
  const causalPairs: string[] = []
  for (const a of writes) for (const b of writes) if (a !== b && hb[a.i][b.i]) causalPairs.push(`${name(a)} → ${name(b)}`)

  const show = (o: Op[] | null) => (o ? o.map(name).join(' ; ') : '')
  const res: Record<'lin' | 'seq' | 'causal' | 'eventual', Verdict> = {
    lin: lin
      ? { ok: true, why: `เรียงตามเวลาจริงได้: ${show(lin)}` }
      : { ok: false, why: 'ไม่มีลำดับไหนที่ทั้งเคารพเวลาจริง (op ที่จบก่อนอีก op เริ่ม ต้องมาก่อน) และให้ค่าที่อ่านตรงนี้' },
    seq: seq
      ? { ok: true, why: `มีลำดับเดียวที่ทุก process เห็นตรงกัน: ${show(seq)}` }
      : { ok: false, why: 'ไม่มีลำดับรวม (total order) ที่คง program order ของทุก process แล้วให้ค่าที่อ่านแบบนี้ได้' },
    causal:
      causalFail === null
        ? { ok: true, why: causalPairs.length ? `ทุก process เห็น ${causalPairs.join(', ')} ตามลำดับ causal` : 'ไม่มี write คู่ไหนเกี่ยวกันเชิง causal จึงเห็นลำดับต่างกันได้' }
        : { ok: false, why: `มุมมองของ P${causalFail + 1} ขัดกับลำดับ causal ${causalPairs.length ? `(${causalPairs.join(', ')})` : ''}` },
    eventual: { ok: true, why: 'ไม่สัญญาเรื่องลำดับ ขอแค่ค่าที่อ่านเป็นค่าที่เคยเขียน (หรือค่าเริ่มต้น) และสุดท้ายจะลู่เข้าค่าเดียวกัน' },
  }
  return res
}

/* ───────────── widget ───────────── */

export function ConsistencyChecker() {
  const [k, setK] = useState(0)
  const sc = SCENARIOS[k]
  const [vals, setVals] = useState<string[]>(() => sc.ops.map((o) => o.val))
  const res = useMemo(() => check(sc, vals), [sc, vals])

  const load = (i: number) => {
    setK(i)
    setVals(SCENARIOS[i].ops.map((o) => o.val))
  }
  const cycle = (i: number) => {
    const o = sc.ops[i]
    if (!o.opts) return
    setVals((v) => v.map((x, j) => (j === i ? o.opts![(o.opts!.indexOf(x) + 1) % o.opts!.length] : x)))
  }

  const W = 600
  const X = (t: number) => 50 + (t / 10) * 540
  const Y = (p: number) => 30 + p * 46
  const H = Y(sc.procs - 1) + 36

  const rows: { key: keyof typeof res; label: string }[] = [
    { key: 'lin', label: 'Linearizable' },
    { key: 'seq', label: 'Sequential' },
    { key: 'causal', label: 'Causal' },
    { key: 'eventual', label: 'Eventual' },
  ]

  return (
    <Widget
      title="ตรวจ consistency model: ผลการอ่านนี้ถูกต้องตามโมเดลไหนบ้าง?"
      hint="เลือกสถานการณ์ แล้วคลิกที่กล่อง R (สีบท) เพื่อเปลี่ยนค่าที่อ่านได้ widget จะลองทุกลำดับที่เป็นไปได้ให้ แล้วบอกว่าแต่ละโมเดลยอมรับหรือไม่"
    >
      <ButtonRow>
        {SCENARIOS.map((x, i) => (
          <button key={x.name} onClick={() => load(i)} style={i === k ? { borderColor: 'var(--accent)', color: 'var(--accent)' } : undefined}>
            {x.name}
          </button>
        ))}
      </ButtonRow>
      <p className={s.note}>{sc.desc}</p>
      <svg className={s.svg} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="timeline ของ read และ write">
        {Array.from({ length: sc.procs }, (_, p) => (
          <g key={p}>
            <line className={s.axis} x1={50} y1={Y(p)} x2={W - 10} y2={Y(p)} />
            <text className={s.axisLabel} x={10} y={Y(p) + 5}>
              P{p + 1}
            </text>
          </g>
        ))}
        {sc.ops.map((o, i) => {
          const isR = o.kind === 'R'
          const val = isR ? vals[i] : o.val
          const click = !!o.opts
          return (
            <g key={i} onClick={() => cycle(i)} style={{ cursor: click ? 'pointer' : 'default' }}>
              <rect
                x={X(o.s)}
                y={Y(o.p) - 13}
                width={X(o.e) - X(o.s)}
                height={26}
                rx={6}
                className={click ? s.nodeOn : s.node}
                style={click ? undefined : { cursor: 'default' }}
              />
              <text className={click ? s.accentText : s.label} x={(X(o.s) + X(o.e)) / 2} y={Y(o.p) + 4.5} textAnchor="middle">
                {o.kind}
                {o.p + 1}({o.v}){val}
                {click ? ' ⟳' : ''}
              </text>
            </g>
          )
        })}
        <text className={s.small} x={W - 10} y={H - 4} textAnchor="end">
          เวลาจริง →
        </text>
      </svg>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead>
            <tr>
              <th className={s.left}>Model</th>
              <th>ผลนี้</th>
              <th className={s.left}>เหตุผล / ลำดับที่ใช้ยืนยัน</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key}>
                <th className={s.left} style={{ whiteSpace: 'nowrap' }}>
                  {r.label}
                </th>
                <td className={res[r.key].ok ? s.good : s.bad} style={{ whiteSpace: 'nowrap' }}>{res[r.key].ok ? '✓ ได้' : '✗ ละเมิด'}</td>
                <td className={s.left} style={{ fontSize: 13.5 }}>
                  {res[r.key].why}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {sc.readsLast && (
        <p className={s.note}>
          * Sequential ในสถานการณ์นี้คิดแบบตารางในสไลด์ คือ read ทั้งสองอยู่หลัง write ทั้ง 4 ตัว (ถ้าปล่อยให้ read แทรกก่อน write ของอีก process ได้ จะมีผลลัพธ์ที่เป็นไปได้มากกว่านี้)
        </p>
      )}
    </Widget>
  )
}
