import { useState } from 'react'
import type { PanelTab } from './FloatingPanel'
import { Calc, Grid, Note, NumInput } from './PanelParts'

const n2 = (v: number) => (Number.isFinite(v) ? String(Math.round(v * 1000) / 1000) : '–')

const FORMULAS: PanelTab = {
  id: 'formulas',
  label: 'สูตรหลัก',
  render: () => (
    <>
      <Note>สูตรและตัวเลขที่ใช้คำนวณในข้อสอบบ่อยที่สุด (ชี้ที่ช่องเพื่อไฮไลต์แถว/คอลัมน์)</Note>
      <Grid
        corner="เรื่อง"
        cols={['สูตร / กฎ', 'จำไว้ว่า']}
        rows={[
          { label: 'NTP offset', cells: ['((T2−T1) + (T3−T4)) / 2', '> 0 เดินหน้า · < 0 ค่อยๆ ชะลอ ห้ามถอยหลัง'], strong: true },
          { label: 'NTP delay', cells: ['((T4−T1) − (T3−T2)) / 2', 'เลือกรอบที่ delay น้อยสุด'] },
          { label: 'Drift', cells: ['error = ρ × เวลา', '200 µs/s → 17.28 s/วัน'] },
          { label: 'Lamport LC1', cells: ['ก่อนทุก event: L += 1', ''] },
          { label: 'Lamport LC2', cells: ['ส่ง: แนบ t = L · รับ: L = max(L, t) แล้ว +1', 'a→b ⇒ L(a) < L(b) (กลับกันไม่จริง)'], strong: true },
          { label: 'Vector', cells: ['V[i] += 1 · รับ: max ทีละช่อง แล้ว +1', 'a→b ⇔ V(a) ≤ V(b) และ ≠'] },
          { label: 'Centralized ME', cells: ['3 ข้อความ · delay 2', 'ไม่เรียงตาม happened-before'] },
          { label: 'Lamport ME', cells: ['3(N−1) · delay 2(N−1)', 'เรียงตาม (ts, id)'] },
          { label: 'Ricart–Agrawala', cells: ['2(N−1) · delay 2(N−1) หรือ 2', 'ต้องได้ OK ครบ N−1'] },
          { label: 'Token ring', cells: ['1…∞ · delay 0…N−1', 'token หายตรวจยาก'] },
          { label: 'Bully', cells: ['ดีสุด N−2 · แย่สุด O(N²)', 'ID สูงสุดที่ยังอยู่ชนะ'] },
          { label: 'Ring election', cells: ['≈ 2N ข้อความ', 'ELECTION 1 รอบ + COORDINATOR 1 รอบ'] },
          { label: 'Quorum', cells: ['w + r > n', 'r ต่ำสุด = n − w + 1'], strong: true },
          { label: 'Majority', cells: ['⌊n/2⌋ + 1', 'n = 2f + 1 ทน f ตัว'], strong: true },
          { label: 'ZK ensemble', cells: ['3 ทน 1 · 5 ทน 2', 'write ผ่าน leader + majority'] },
          { label: 'Raft vote', cells: ['last term สูงกว่า หรือเท่ากันแต่ log ยาวกว่า/เท่า', '1 เสียงต่อ term'] },
        ]}
      />
    </>
  ),
}

function NtpCalc() {
  const [t1, setT1] = useState(10)
  const [t2, setT2] = useState(2)
  const [t3, setT3] = useState(3)
  const [t4, setT4] = useState(13)
  const off = (t2 - t1 + (t3 - t4)) / 2
  const del = (t4 - t1 - (t3 - t2)) / 2
  return (
    <>
      <Note>
        ใส่เวลาเป็นวินาที (เช่น 10:00:10 → 10) · T1, T4 อ่านจากนาฬิกา A · T2, T3 อ่านจากนาฬิกา B (reference) · ค่าเริ่มต้น = ข้อสอบตัวอย่างข้อ 1
      </Note>
      <Calc>
        <NumInput label="T1" value={t1} onChange={setT1} step={1} />
        <NumInput label="T2" value={t2} onChange={setT2} step={1} />
        <NumInput label="T3" value={t3} onChange={setT3} step={1} />
        <NumInput label="T4" value={t4} onChange={setT4} step={1} />
      </Calc>
      <Note>
        offset = <b>{n2(off)}</b> s · delay = <b>{n2(del)}</b> s ·{' '}
        {off > 0 ? 'A ช้ากว่า B → เลื่อนนาฬิกา A ไปข้างหน้า' : off < 0 ? 'A เร็วกว่า B → ค่อยๆ ชะลอนาฬิกา A (ห้ามถอยหลัง)' : 'ตรงกันแล้ว'}
      </Note>
    </>
  )
}

function QuorumCalc() {
  const [n, setN] = useState(6)
  const [w, setW] = useState(4)
  const [r, setR] = useState(3)
  return (
    <>
      <Note>quorum ของ leaderless store และ majority ของ consensus</Note>
      <Calc>
        <NumInput label="n" value={n} onChange={setN} step={1} min={1} />
        <NumInput label="w" value={w} onChange={setW} step={1} min={1} />
        <NumInput label="r" value={r} onChange={setR} step={1} min={1} />
      </Calc>
      <Note>
        w + r = {w + r} {w + r > n ? '>' : '≤'} n → {w + r > n ? <b>read quorum ซ้อน write quorum เสมอ (อย่างน้อย {w + r - n} ตัว)</b> : <b>อาจไม่ซ้อนกัน</b>}
      </Note>
      <Note>
        r ต่ำสุดที่ซ้อนทุกกรณี = n − w + 1 = <b>{n - w + 1}</b> · write ทน replica ล่ม {n - w} ตัว · read ทน {n - r} ตัว
      </Note>
      <Note>
        ถ้าเป็น consensus: majority ของ n = {n} คือ <b>{Math.floor(n / 2) + 1}</b> · ทน crash ได้ <b>{Math.floor((n - 1) / 2)}</b> ตัว
      </Note>
    </>
  )
}

const MODELS: PanelTab = {
  id: 'models',
  label: 'Consistency',
  render: () => (
    <>
      <Note>เรียงจากแรงสุดไปอ่อนสุด (data-centric) + client-centric</Note>
      <Grid
        corner="Model"
        cols={['สัญญาอะไร', 'ตัวอย่างใช้งาน']}
        rows={[
          { label: 'Linearizable', cells: ['เหมือนมีสำเนาเดียว op มีผล ณ จุดหนึ่งระหว่างเริ่ม–จบ เคารพเวลาจริง', 'lock, leader election, username, จองที่นั่ง'], strong: true },
          { label: 'Sequential', cells: ['ทุก process เห็นลำดับเดียวกัน + program order ไม่สนเวลาจริง', 'config ที่ push ไปหลาย server'] },
          { label: 'Causal', cells: ['write ที่เกี่ยวกันเชิง causal เห็นลำดับเดียวกัน concurrent เห็นต่างได้', 'แชต, comment thread'] },
          { label: 'Eventual', cells: ['ถ้าไม่มี update ใหม่ สุดท้ายทุกสำเนาจะเท่ากัน', 'DNS, web cache, ตะกร้า, ยอด like'] },
          { label: 'Monotonic read', cells: ['อ่านแล้วครั้งต่อไปได้ version เท่าเดิมหรือใหม่กว่า', ''] },
          { label: 'Monotonic write', cells: ['write ของ process เดียวกันถูก apply ตามลำดับทุกสำเนา', ''] },
          { label: 'Read-your-writes', cells: ['เขียนแล้วอ่านเองต้องเห็น', ''] },
          { label: 'Writes-follow-reads', cells: ['write หลังอ่าน ทำบน version ที่อ่านหรือใหม่กว่า', ''] },
          { label: 'ZooKeeper', cells: ['sequential: write linearizable, read อาจ stale (sync() ก่อน), monotonic reads', ''], strong: true },
        ]}
      />
    </>
  ),
}

export const DS_TABS: PanelTab[] = [
  FORMULAS,
  { id: 'ntp', label: 'คำนวณ NTP', render: () => <NtpCalc /> },
  { id: 'quorum', label: 'คำนวณ quorum', render: () => <QuorumCalc /> },
  MODELS,
]
