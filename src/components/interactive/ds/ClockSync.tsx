import { useState } from 'react'
import { Slider } from '../Slider'
import { ButtonRow, Controls, Readout, Widget } from '../Widget'
import s from './ds.module.css'
import { MarkerDefs, trim, useMarkers } from './svgParts'

/** seconds of the day → "HH:MM:SS" (with one decimal when needed) */
function clock(sec: number) {
  const neg = sec < 0
  let t = Math.abs(sec)
  const h = Math.floor(t / 3600)
  t -= h * 3600
  const m = Math.floor(t / 60)
  t -= m * 60
  const ss = Math.abs(t - Math.round(t)) < 1e-9 ? String(Math.round(t)).padStart(2, '0') : t.toFixed(1).padStart(4, '0')
  return `${neg ? '-' : ''}${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${ss}`
}
const num = (v: number) => (Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : v.toFixed(2).replace(/0$/, ''))
const signed = (v: number) => (v > 0 ? `+${num(v)}` : num(v))

const PRESETS = [
  { name: 'สไลด์: B เร็วกว่า A 10 วิ', theta: 10, dReq: 1, dRes: 1, p: 1, base: 12 * 3600 },
  { name: 'Try it: B ช้ากว่า A 10 วิ', theta: -10, dReq: 1, dRes: 1, p: 1, base: 12 * 3600 },
  { name: 'ข้อสอบตัวอย่าง ข้อ 1', theta: -9, dReq: 1, dRes: 1, p: 1, base: 10 * 3600 + 10 },
  { name: 'ขาไปช้ากว่าขากลับ', theta: 10, dReq: 3, dRes: 1, p: 1, base: 12 * 3600 },
]

/**
 * Cristian / NTP style synchronisation of A against reference clock B.
 * The reader sets the TRUE offset θ (B − A) and the network delays; the widget derives the four
 * timestamps exactly as each machine would read them and then estimates offset and delay.
 */
export function ClockSync() {
  const [theta, setTheta] = useState(10)
  const [dReq, setDReq] = useState(1)
  const [dRes, setDRes] = useState(1)
  const [p, setP] = useState(1)
  const [base, setBase] = useState(12 * 3600)
  const m = useMarkers()

  // clock readings (A reads its own clock, B reads B's clock = A + θ)
  const T1 = base
  const T2 = base + dReq + theta
  const T3 = T2 + p
  const T4 = base + dReq + p + dRes
  const offset = (T2 - T1 + (T3 - T4)) / 2
  const delay = (T4 - T1 - (T3 - T2)) / 2
  const err = offset - theta

  // drawing: x by real time since A sent the request
  const total = dReq + p + dRes
  const X = (t: number) => 90 + (t / total) * 560
  const yB = 52
  const yA = 168
  const pts = { t1: X(0), t2: X(dReq), t3: X(dReq + p), t4: X(total) }
  const a1 = trim(pts.t1, yA, pts.t2, yB, 4, 4)
  const a2 = trim(pts.t3, yB, pts.t4, yA, 4, 4)

  const advice =
    Math.abs(offset) < 1e-9
      ? 'offset = 0 → นาฬิกา A ตรงกับ B แล้ว ไม่ต้องทำอะไร'
      : offset > 0
        ? `offset > 0 → A ช้ากว่า B อยู่ ${num(offset)} วิ ต้องเลื่อนนาฬิกา A ไปข้างหน้า (advance; จะค่อยๆ เร่งก็ได้)`
        : `offset < 0 → A เร็วกว่า B อยู่ ${num(-offset)} วิ ต้องค่อยๆ ชะลอนาฬิกา A (slow down) ห้ามหมุนย้อนเวลา`

  return (
    <Widget
      title="ซิงก์นาฬิกา A กับ reference clock B (แบบ NTP / Cristian)"
      hint="ตั้งค่า offset จริงของ B เทียบกับ A และเวลาเดินทางของข้อความ แล้วดูว่า A อ่าน T1–T4 ได้เท่าไร สูตรประมาณ offset ได้ใกล้ค่าจริงแค่ไหน"
    >
      <ButtonRow>
        {PRESETS.map((pr) => (
          <button
            key={pr.name}
            onClick={() => {
              setTheta(pr.theta)
              setDReq(pr.dReq)
              setDRes(pr.dRes)
              setP(pr.p)
              setBase(pr.base)
            }}
          >
            {pr.name}
          </button>
        ))}
      </ButtonRow>
      <Controls>
        <Slider label="offset จริง θ = B − A (วิ)" value={theta} min={-15} max={15} step={1} onChange={setTheta} />
        <Slider label="ขาไป δT_req (วิ)" value={dReq} min={0.5} max={5} step={0.5} onChange={setDReq} />
        <Slider label="ขากลับ δT_res (วิ)" value={dRes} min={0.5} max={5} step={0.5} onChange={setDRes} />
        <Slider label="B ประมวลผล T3 − T2 (วิ)" value={p} min={0} max={4} step={0.5} onChange={setP} />
      </Controls>

      <svg className={s.svg} viewBox="0 0 720 220" role="img" aria-label="แผนภาพการส่งข้อความระหว่าง A และ B">
        <MarkerDefs m={m} />
        <line className={s.axis} x1={60} y1={yB} x2={690} y2={yB} />
        <line className={s.axis} x1={60} y1={yA} x2={690} y2={yA} />
        <text className={s.axisLabel} x={20} y={yB + 5}>
          B
        </text>
        <text className={s.axisLabel} x={20} y={yA + 5}>
          A
        </text>
        <text className={s.small} x={20} y={yB + 22}>
          (อ้างอิง)
        </text>
        {/* vertical guides */}
        {[pts.t2, pts.t3].map((x, i) => (
          <line key={'g' + i} className={s.dash} x1={x} y1={yB} x2={x} y2={yA} />
        ))}
        <line className={s.arrow} {...a1} markerEnd={`url(#${m.accent})`} />
        <line className={s.arrow} {...a2} markerEnd={`url(#${m.accent})`} />
        {[
          [pts.t1, yA],
          [pts.t2, yB],
          [pts.t3, yB],
          [pts.t4, yA],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={4.5} className={s.event} />
        ))}
        <text className={s.accentText} x={pts.t1} y={yA + 22} textAnchor="middle">
          T1 = {clock(T1)}
        </text>
        <text className={s.accentText} x={pts.t4} y={yA + 22} textAnchor="middle">
          T4 = {clock(T4)}
        </text>
        <text className={s.accentText} x={pts.t2} y={yB - 12} textAnchor={p < 1.5 ? 'end' : 'middle'}>
          T2 = {clock(T2)}
        </text>
        <text className={s.accentText} x={pts.t3} y={yB - 12} textAnchor={p < 1.5 ? 'start' : 'middle'} dx={p < 1.5 ? 6 : 0}>
          T3 = {clock(T3)}
        </text>
        <text className={s.small} x={(pts.t1 + pts.t2) / 2 - 8} y={(yA + yB) / 2} textAnchor="end">
          request
        </text>
        <text className={s.small} x={(pts.t3 + pts.t4) / 2 + 8} y={(yA + yB) / 2}>
          reply (ส่ง T3 กลับไป)
        </text>
        <text className={s.small} x={(pts.t1 + pts.t2) / 2} y={yA + 42} textAnchor="middle">
          δT_req = {num(dReq)} s
        </text>
        <text className={s.small} x={(pts.t3 + pts.t4) / 2} y={yA + 42} textAnchor="middle">
          δT_res = {num(dRes)} s
        </text>
      </svg>

      <Readout>
        offset = ((T2 − T1) + (T3 − T4)) / 2 = (({signed(T2 - T1)}) + ({signed(T3 - T4)})) / 2 = <b>{signed(offset)} วิ</b>
        <br />
        delay = ((T4 − T1) − (T3 − T2)) / 2 = ({num(T4 - T1)} − {num(T3 - T2)}) / 2 = <b>{num(delay)} วิ</b>
        <br />
        {advice}
        <br />
        {Math.abs(err) < 1e-9 ? (
          <span>ขาไปเท่ากับขากลับ → ค่าที่ประมาณได้ตรงกับ offset จริงพอดี</span>
        ) : (
          <span>
            ขาไป ≠ ขากลับ → ประมาณคลาดจากค่าจริง {signed(err)} วิ (= (δT_req − δT_res) / 2) นี่คือเหตุผลที่ NTP วัดหลายรอบแล้วเลือกรอบที่ delay น้อยสุด
          </span>
        )}
      </Readout>
    </Widget>
  )
}
