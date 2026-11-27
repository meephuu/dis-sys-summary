import { useState } from 'react'
import { Slider } from '../Slider'
import { ButtonRow, Controls, Readout, Widget } from '../Widget'
import s from './ds.module.css'

function randomMajority(n: number, k: number) {
  const a = Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return new Set(a.slice(0, k))
}

const LETTER = 'ABCDEFGHI'

/** Majority quorums: 2f + 1 nodes survive f crashes, and any two majorities share a node. */
export function MajorityViz() {
  const [n, setN] = useState(5)
  const [down, setDown] = useState<boolean[]>(Array(9).fill(false))
  const [pair, setPair] = useState<[Set<number>, Set<number>] | null>([new Set([0, 1, 2]), new Set([2, 3, 4])])

  const maj = Math.floor(n / 2) + 1
  const f = Math.floor((n - 1) / 2)
  const alive = Array.from({ length: n }, (_, i) => i).filter((i) => !down[i]).length
  const ok = alive >= maj
  const overlap = pair ? [...pair[0]].filter((i) => pair[1].has(i)) : []

  const setNn = (k: number) => {
    setN(k)
    setDown(Array(9).fill(false))
    setPair(null)
  }

  const gap = Math.min(90, 640 / n)
  const x0 = 360 - ((n - 1) * gap) / 2

  return (
    <Widget
      title="Majority: ทนได้กี่ตัว และทำไมสอง majority ต้องซ้อนกัน"
      hint="คลิกโหนดเพื่อทำให้ crash ดูว่ายังได้ majority ไหม กด สุ่มสอง majority เพื่อดูว่ามีโหนดร่วมเสมอ"
    >
      <Controls>
        <Slider label="จำนวนโหนด n" value={n} min={3} max={9} step={1} onChange={setNn} />
      </Controls>
      <ButtonRow>
        <button onClick={() => setPair([randomMajority(n, maj), randomMajority(n, maj)])}>สุ่มสอง majority</button>
        <button onClick={() => (setNn(5), setPair([new Set([0, 1, 2]), new Set([2, 3, 4])]))}>สไลด์: {'{A,B,C}'} กับ {'{C,D,E}'}</button>
        <button onClick={() => setDown(Array(9).fill(false))}>ฟื้นทุกตัว</button>
      </ButtonRow>
      <svg className={s.svg} viewBox="0 0 720 150" role="img" aria-label="โหนดและ majority">
        {Array.from({ length: n }, (_, i) => {
          const x = x0 + i * gap
          const inA = pair?.[0].has(i)
          const inB = pair?.[1].has(i)
          return (
            <g key={i} onClick={() => setDown((d) => d.map((v, j) => (j === i ? !v : v)))} style={{ cursor: 'pointer' }}>
              {inA && <rect x={x - gap / 2 + 3} y={22} width={gap - 6} height={48} rx={10} className={s.band} />}
              {inB && (
                <rect
                  x={x - gap / 2 + 3}
                  y={80}
                  width={gap - 6}
                  height={48}
                  rx={10}
                  style={{ fill: 'color-mix(in srgb, var(--ex) 14%, transparent)', stroke: 'color-mix(in srgb, var(--ex) 60%, transparent)' }}
                />
              )}
              <circle cx={x} cy={75} r={22} className={down[i] ? s.nodeDown : inA && inB ? s.nodeLead : s.nodeOn} />
              <text className={down[i] ? s.nodeTextDown : inA && inB ? s.nodeTextDark : s.nodeText} x={x} y={80} textAnchor="middle">
                {LETTER[i]}
              </text>
            </g>
          )
        })}
        {pair && (
          <>
            <text className={s.accentText} x={14} y={40}>
              majority 1
            </text>
            <text className={s.okText} x={14} y={122}>
              majority 2
            </text>
          </>
        )}
      </svg>
      <Readout>
        n = {n} → majority = ⌊n/2⌋ + 1 = <b>{maj}</b> · ทน crash ได้ f = <b>{f}</b> ตัว (n = 2f + 1 {n % 2 === 0 ? `ไม่พอดี: n คู่ทนได้เท่ากับ n = ${n - 1}` : 'พอดี'})
        <br />
        ตอนนี้ยังอยู่ {alive} ตัว → {ok ? <b>ได้ majority ตัดสินใจต่อได้</b> : <b style={{ color: 'var(--warn)' }}>ไม่ถึง majority หยุดทำงาน (commit / เลือก leader ไม่ได้)</b>}
        {pair && (
          <>
            <br />
            สอง majority ซ้อนกันที่ <b>{overlap.map((i) => LETTER[i]).join(', ')}</b> → โหนดนี้พกสิ่งที่ตัดสินไปแล้วข้ามไปยังการโหวตครั้งถัดไป
          </>
        )}
      </Readout>
    </Widget>
  )
}
