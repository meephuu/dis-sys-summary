import { useState } from 'react'
import { Slider } from '../Slider'
import { ButtonRow, Controls, Readout, Widget } from '../Widget'
import s from './ds.module.css'
import { MarkerDefs, Seg, trim, useMarkers } from './svgParts'

type Mode = 'v1' | 'v2'
interface State {
  mode: Mode
  n: number
  /** v2: znodes in sequence order; v1: holder first, then waiters (order not meaningful) */
  queue: { client: number; seq: number }[]
  nextSeq: number
  alive: boolean[]
  /** clients notified by the last event */
  notified: number[]
  wakeups: number
  acquisitions: number
  failedCreates: number
  text: string
}

function init(mode: Mode, n: number): State {
  return {
    mode,
    n,
    queue: Array.from({ length: n }, (_, i) => ({ client: i, seq: i + 3 })),
    nextSeq: n + 3,
    alive: Array(n).fill(true),
    notified: [],
    wakeups: 0,
    acquisitions: 1,
    failedCreates: mode === 'v1' ? n - 1 : 0,
    text:
      mode === 'v1'
        ? `C1 สร้าง /lock สำเร็จ → ถือ lock · อีก ${n - 1} ตัว create ไม่ผ่าน (NodeExists) จึงตั้ง watch บน /lock ตัวเดียวกันหมด`
        : `ทุกตัวสร้าง /lock/lock- แบบ EPHEMERAL + SEQUENCE · ตัวเลขน้อยสุด (C1) ถือ lock · ตัวอื่น watch เฉพาะ znode ก่อนหน้าตัวเอง`,
  }
}

const seqName = (k: number) => `lock-${String(k).padStart(10, '0')}`

/** remove queue[idx] (released or crashed) and apply the v1 / v2 recipe */
function removeAt(st: State, idx: number, why: 'release' | 'crash'): State {
  const gone = st.queue[idx]
  const queue = st.queue.filter((_, i) => i !== idx)
  const who = `C${gone.client + 1}`
  const wasHolder = idx === 0
  if (st.mode === 'v1') {
    if (!wasHolder) {
      // a waiter dies: it has no znode, its watch just disappears
      return { ...st, queue, text: `${who} crash ขณะรอ: ไม่มี znode ของตัวเอง จึงไม่มีใครได้รับแจ้ง` }
    }
    const waiters = queue.map((q) => q.client)
    if (!waiters.length) return { ...st, queue, notified: [], text: `${who} ${why === 'release' ? 'ลบ /lock' : 'crash → session หมดอายุ → /lock หายไป'} · ไม่มีใครรออยู่แล้ว` }
    // everyone is woken up, everyone races to create /lock, one wins
    const winner = waiters[Math.floor(Math.random() * waiters.length)]
    const rest = queue.filter((q) => q.client !== winner)
    return {
      ...st,
      queue: [{ client: winner, seq: 0 }, ...rest],
      notified: waiters,
      wakeups: st.wakeups + waiters.length,
      acquisitions: st.acquisitions + 1,
      failedCreates: st.failedCreates + waiters.length - 1,
      text: `${who} ${why === 'release' ? 'ลบ /lock (release)' : 'crash → session หมดอายุ → ZooKeeper ลบ /lock'} → แจ้งเตือน ${waiters.length} ตัวพร้อมกัน (herd effect) · ทุกตัวแย่งกัน create /lock มีแค่ C${winner + 1} สำเร็จ อีก ${waiters.length - 1} ตัว create ไม่ผ่าน ต้องตั้ง watch ใหม่`,
    }
  }
  // v2: only the successor of the removed node is notified
  const succ = st.queue[idx + 1]
  if (!succ) return { ...st, queue, notified: [], text: `${who} ${why === 'release' ? 'ลบ znode ของตัวเอง' : 'crash → znode หายไป'} · ไม่มีใครต่อคิว` }
  const nowHead = queue[0]?.client === succ.client
  return {
    ...st,
    queue,
    notified: [succ.client],
    wakeups: st.wakeups + 1,
    acquisitions: st.acquisitions + (nowHead ? 1 : 0),
    text: nowHead
      ? `${who} ${why === 'release' ? 'ลบ znode ของตัวเอง (release)' : 'crash → session หมดอายุ → znode ถูกลบ'} → แจ้งเฉพาะ C${succ.client + 1} (ตัวถัดไป) · C${succ.client + 1} list children ใหม่ เห็นว่าตัวเองเลขน้อยสุด → ได้ lock`
      : `${who} (ยังไม่ได้ถือ lock) crash → znode ${seqName(gone.seq)} หาย → แจ้ง C${succ.client + 1} · C${succ.client + 1} list children ใหม่ แต่ยังไม่ใช่เลขน้อยสุด จึงเปลี่ยนไป watch C${queue[idx - 1].client + 1} แทน (notification แปลว่า "ไปดูใหม่" ไม่ใช่ "ชนะแล้ว")`,
  }
}

/** ZooKeeper locks: v1 (everyone watches /lock) vs v2 (sequential ephemeral znodes, watch the predecessor). */
export function ZkLockSim({ defaultMode = 'v1' }: { defaultMode?: Mode }) {
  const [st, setSt] = useState<State>(() => init(defaultMode, 5))
  const m = useMarkers()
  const { mode, queue } = st

  const holder = queue[0]
  const release = () => holder && setSt(removeAt(st, 0, 'release'))
  const crash = (client: number) => {
    const idx = queue.findIndex((q) => q.client === client)
    if (idx < 0) return
    const next = removeAt(st, idx, 'crash')
    next.alive = st.alive.map((a, i) => (i === client ? false : a))
    setSt(next)
  }
  const runAll = () => {
    let cur = st
    while (cur.queue.length > 0) cur = removeAt(cur, 0, 'release')
    setSt({ ...cur, text: `ปล่อย lock ต่อกันจนทุกตัวได้ใช้ครบ: ได้ lock ${cur.acquisitions} ครั้ง, notification รวม ${cur.wakeups} ครั้ง` })
  }

  const W = 560
  const rowH = 38
  const H = Math.max(st.n, 1) * rowH + 40
  const nodeX = mode === 'v1' ? 120 : 250
  const clientX = mode === 'v1' ? 380 : 50

  return (
    <Widget
      title="Lock v1 vs Lock v2 บน ZooKeeper (herd effect)"
      hint="กด ปล่อย lock ให้ holder release หรือคลิกที่ client เพื่อจำลอง kill -9 ดูว่ามีกี่ตัวได้รับ notification ในแต่ละเหตุการณ์"
    >
      <ButtonRow>
        <Seg
          className={s.seg}
          value={mode}
          onChange={(v) => setSt(init(v, st.n))}
          options={[
            { id: 'v1', label: 'Lock v1: /lock ตัวเดียว' },
            { id: 'v2', label: 'Lock v2: sequential ephemeral' },
          ]}
        />
      </ButtonRow>
      <Controls>
        <Slider label="จำนวน client" value={st.n} min={2} max={10} step={1} onChange={(k) => setSt(init(mode, k))} />
      </Controls>
      <ButtonRow>
        <button onClick={release} disabled={!holder}>
          holder ปล่อย lock
        </button>
        <button onClick={runAll} disabled={!holder}>
          ปล่อยต่อกันจนครบทุกตัว
        </button>
        <button onClick={() => setSt(init(mode, st.n))}>เริ่มใหม่</button>
      </ButtonRow>

      <svg className={s.svg} viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: 620, marginInline: 'auto' }} role="img" aria-label="znode และ watch ของแต่ละ client">
        <MarkerDefs m={m} />
        {mode === 'v1' ? (
          <>
            {holder && (
              <g>
                <rect x={nodeX - 75} y={H / 2 - 24} width={150} height={48} rx={10} className={s.band} />
                <text className={s.label} x={nodeX} y={H / 2 - 3} textAnchor="middle" style={{ fontWeight: 700 }}>
                  /lock (ephemeral)
                </text>
                <text className={s.accentText} x={nodeX} y={H / 2 + 14} textAnchor="middle">
                  เจ้าของ: C{holder.client + 1}
                </text>
              </g>
            )}
            {Array.from({ length: st.n }, (_, c) => {
              const y = 26 + c * rowH
              const inQ = queue.some((q) => q.client === c)
              const isHolder = holder?.client === c
              const notified = st.notified.includes(c)
              const t = trim(clientX - 18, y, nodeX + 75, H / 2, 0, 4)
              return (
                <g key={c} onClick={() => crash(c)} style={{ cursor: inQ ? 'pointer' : 'default' }}>
                  {inQ && !isHolder && (
                    <line className={notified ? s.arrowWarn : s.arrowMuted} {...t} markerEnd={`url(#${notified ? m.warn : m.muted})`} />
                  )}
                  <circle cx={clientX} cy={y} r={16} className={!st.alive[c] ? s.nodeDown : isHolder ? s.nodeLead : inQ ? s.nodeOn : s.node} />
                  <text className={isHolder ? s.nodeTextDark : st.alive[c] ? s.nodeText : s.nodeTextDown} x={clientX} y={y + 5} textAnchor="middle" style={{ fontSize: 12.5 }}>
                    C{c + 1}
                  </text>
                  <text className={notified ? s.warnText : s.small} x={clientX + 24} y={y + 4}>
                    {!st.alive[c] ? 'crash' : isHolder ? 'ถือ lock' : inQ ? (notified ? 'ได้ notification!' : 'watch /lock') : 'ใช้ lock เสร็จแล้ว'}
                  </text>
                </g>
              )
            })}
          </>
        ) : (
          <>
            <text className={s.small} x={nodeX - 90} y={14}>
              /lock (children เรียงตามเลข)
            </text>
            {queue.map((q, i) => {
              const y = 34 + i * rowH
              const notified = st.notified.includes(q.client)
              return (
                <g key={q.client} onClick={() => crash(q.client)} style={{ cursor: 'pointer' }}>
                  {i > 0 && (
                    <path
                      d={`M ${nodeX + 95} ${y} C ${nodeX + 140} ${y}, ${nodeX + 140} ${y - rowH}, ${nodeX + 99} ${y - rowH}`}
                      className={notified ? s.arrowWarn : s.arrowMuted}
                      markerEnd={`url(#${notified ? m.warn : m.muted})`}
                    />
                  )}
                  <rect x={nodeX - 95} y={y - 13} width={190} height={26} rx={7} className={i === 0 ? s.band : s.node} />
                  <text className={s.mono} x={nodeX} y={y + 4} textAnchor="middle" style={{ fill: 'var(--text)' }}>
                    {seqName(q.seq)}
                  </text>
                  <circle cx={clientX} cy={y} r={16} className={i === 0 ? s.nodeLead : s.nodeOn} />
                  <text className={i === 0 ? s.nodeTextDark : s.nodeText} x={clientX} y={y + 4} textAnchor="middle" style={{ fontSize: 12.5 }}>
                    C{q.client + 1}
                  </text>
                  <line className={s.dash} x1={clientX + 16} y1={y} x2={nodeX - 95} y2={y} />
                  <text className={notified ? s.warnText : i === 0 ? s.accentText : s.small} x={nodeX + 145} y={y + 4}>
                    {i === 0 ? '← holder (เลขน้อยสุด)' : notified ? 'ได้ notification!' : `watch ${seqName(queue[i - 1].seq).slice(-2)}`}
                  </text>
                </g>
              )
            })}
            {queue.length === 0 && (
              <text className={s.small} x={nodeX} y={40} textAnchor="middle">
                ไม่มี znode เหลือแล้ว
              </text>
            )}
          </>
        )}
      </svg>

      <Readout>
        {st.text}
        <br />
        ได้ lock ไปแล้ว <b>{st.acquisitions}</b> ครั้ง · notification รวม <b>{st.wakeups}</b> ครั้ง
        {mode === 'v1' && (
          <>
            {' '}
            · create ที่ล้มเหลว <b>{st.failedCreates}</b> ครั้ง
          </>
        )}{' '}
        · wakeups ต่อการได้ lock ≈ <b>{(st.wakeups / Math.max(st.acquisitions, 1)).toFixed(2)}</b>
      </Readout>
    </Widget>
  )
}
