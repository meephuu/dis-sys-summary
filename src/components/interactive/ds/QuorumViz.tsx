import { useState } from 'react'
import { Slider } from '../Slider'
import { ButtonRow, Controls, Readout, Widget } from '../Widget'
import s from './ds.module.css'

function pickRandom(n: number, k: number) {
  const a = Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return new Set(a.slice(0, k))
}

/** Read and write quorums: with w + r > n every read set overlaps every write set. */
export function QuorumViz() {
  const [n, setN] = useState(5)
  const [w, setW] = useState(3)
  const [r, setR] = useState(3)
  const [mode, setMode] = useState<'worst' | 'random'>('worst')
  const [rand, setRand] = useState<{ W: Set<number>; R: Set<number> } | null>(null)

  const W = Math.min(w, n)
  const Rq = Math.min(r, n)
  const wSet = mode === 'random' && rand ? rand.W : new Set(Array.from({ length: W }, (_, i) => i))
  const rSet = mode === 'random' && rand ? rand.R : new Set(Array.from({ length: Rq }, (_, i) => n - 1 - i))
  const both = [...wSet].filter((i) => rSet.has(i))
  const ok = W + Rq > n
  const minR = n - W + 1

  const setNSafe = (k: number) => {
    setN(k)
    setW((x) => Math.min(x, k))
    setR((x) => Math.min(x, k))
    setRand(null)
    setMode('worst')
  }
  const reroll = () => {
    setRand({ W: pickRandom(n, W), R: pickRandom(n, Rq) })
    setMode('random')
  }

  const gap = Math.min(86, 680 / n)
  const x0 = 360 - ((n - 1) * gap) / 2

  return (
    <Widget
      title="Quorum: w + r > n แล้ว read เจอ write ล่าสุดเสมอ?"
      hint="เลื่อน n, w, r · กรอบบน = replica ที่ยืนยัน write (w ตัว), กรอบล่าง = replica ที่ read ไปถาม (r ตัว) โหมด แย่สุด จัดให้สองกลุ่มซ้อนกันน้อยที่สุด"
    >
      <Controls>
        <Slider label="n (replica)" value={n} min={1} max={9} step={1} onChange={setNSafe} />
        <Slider label="w (write quorum)" value={W} min={1} max={n} step={1} onChange={(v) => (setW(v), setMode('worst'))} />
        <Slider label="r (read quorum)" value={Rq} min={1} max={n} step={1} onChange={(v) => (setR(v), setMode('worst'))} />
      </Controls>
      <ButtonRow>
        <button onClick={() => setMode('worst')}>แย่สุด (ซ้อนกันน้อยสุด)</button>
        <button onClick={reroll}>สุ่ม quorum</button>
        <button onClick={() => (setNSafe(5), setW(3), setR(3))}>สไลด์: n=5, w=3, r=3</button>
        <button onClick={() => (setNSafe(6), setW(4), setR(3))}>ข้อสอบตัวอย่าง: n=6, w=4</button>
        <button onClick={() => (setNSafe(3), setW(2), setR(2))}>Dynamo ทั่วไป: 3/2/2</button>
      </ButtonRow>
      <svg className={s.svg} viewBox="0 0 720 170" role="img" aria-label="replica ที่อยู่ใน write quorum และ read quorum">
        {Array.from({ length: n }, (_, i) => {
          const x = x0 + i * gap
          const inW = wSet.has(i)
          const inR = rSet.has(i)
          return (
            <g key={i}>
              {inW && <rect x={x - 30} y={18} width={60} height={64} rx={8} className={s.band} />}
              {inR && (
                <rect
                  x={x - 30}
                  y={88}
                  width={60}
                  height={64}
                  rx={8}
                  style={{ fill: 'color-mix(in srgb, var(--ex) 14%, transparent)', stroke: 'color-mix(in srgb, var(--ex) 60%, transparent)' }}
                />
              )}
              <circle cx={x} cy={85} r={20} className={inW && inR ? s.nodeLead : inW ? s.nodeOn : s.node} />
              <text className={inW && inR ? s.nodeTextDark : s.nodeText} x={x} y={90} textAnchor="middle">
                R{i + 1}
              </text>
              {inW && (
                <text className={s.accentText} x={x} y={40} textAnchor="middle" style={{ fontSize: 11 }}>
                  v ใหม่
                </text>
              )}
              {inR && (
                <text className={s.okText} x={x} y={140} textAnchor="middle" style={{ fontSize: 11 }}>
                  ถูกอ่าน
                </text>
              )}
            </g>
          )
        })}
      </svg>
      <Readout>
        w + r = {W} + {Rq} = {W + Rq} {ok ? '>' : '≤'} n = {n} →{' '}
        {ok ? (
          <b>ซ้อนกันอย่างน้อย {W + Rq - n} ตัวเสมอ</b>
        ) : (
          <b style={{ color: 'var(--warn)' }}>อาจไม่ซ้อนกันเลย (read อาจได้ค่าเก่า)</b>
        )}{' '}
        · ตอนนี้ซ้อนกัน {both.length} ตัว
        <br />
        ด้วย w = {W}: r ที่น้อยที่สุดที่ทำให้ซ้อนทุกกรณีคือ n − w + 1 = <b>{Math.max(minR, 1)}</b> · write ยังสำเร็จถ้า replica ล่มไม่เกิน n − w ={' '}
        <b>{n - W}</b> ตัว · read ยังสำเร็จถ้าล่มไม่เกิน n − r = <b>{n - Rq}</b> ตัว
      </Readout>
    </Widget>
  )
}
