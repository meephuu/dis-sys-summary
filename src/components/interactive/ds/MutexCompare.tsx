import { useState } from 'react'
import { Slider } from '../Slider'
import { Controls, Readout, Widget } from '../Widget'
import s from './ds.module.css'
import { Seg } from './svgParts'

type Crash = 'none' | 'coord' | 'proc' | 'holder'

/** Mutual exclusion algorithms side by side: messages per entry/exit, delay, ordering, crash behaviour for N processes. */
export function MutexCompare() {
  const [n, setN] = useState(5)
  const [crash, setCrash] = useState<Crash>('none')

  const rows = [
    {
      name: 'Centralized',
      family: 'permission',
      msgs: '3',
      msgN: 3,
      delay: '2',
      hb: false,
      crash: {
        coord: 'ทุกตัวหยุด (coordinator ตาย)',
        proc: 'ไม่กระทบคนอื่น (ถ้าไม่ได้ถือ lock อยู่)',
        holder: 'resource ค้าง ไม่มีใคร RELEASE',
      },
    },
    {
      name: 'Lamport',
      family: 'permission',
      msgs: '3(N−1)',
      msgN: 3 * (n - 1),
      delay: '2(N−1)',
      hb: true,
      crash: {
        coord: 'ไม่มี coordinator',
        proc: 'ทุกตัวหยุด (รอ REPLY ไม่ครบ)',
        holder: 'ทุกตัวหยุด (ไม่มี RELEASE)',
      },
    },
    {
      name: 'Ricart–Agrawala',
      family: 'permission',
      msgs: '2(N−1)',
      msgN: 2 * (n - 1),
      delay: '2(N−1) หรือ 2 ถ้าส่งขนาน',
      hb: true,
      crash: {
        coord: 'ไม่มี coordinator',
        proc: 'ทุกตัวหยุด (รอ OK ไม่ครบ ดูเหมือน "รอ")',
        holder: 'ทุกตัวหยุด (ไม่มี OK ตามมา)',
      },
    },
    {
      name: 'Token ring',
      family: 'token',
      msgs: '1 … ∞',
      msgN: 1,
      delay: '0 … N−1',
      hb: false,
      crash: {
        coord: 'ไม่มี coordinator',
        proc: 'ต้องข้ามตัวที่ตาย (ต้องมี token ack)',
        holder: 'token หาย ตรวจยาก (อาจแค่ใช้อยู่)',
      },
    },
  ]
  const fill = (x: string) => x.replace(/N−1/g, String(n - 1)).replace(/\bN\b/g, String(n))

  return (
    <Widget
      title="เทียบอัลกอริทึม mutual exclusion"
      hint="เลื่อน N (จำนวน process) แล้วดูว่าแต่ละวิธีใช้ข้อความกี่ข้อความต่อการเข้า-ออก critical section หนึ่งครั้ง เลือกเหตุการณ์ crash เพื่อดูผลกระทบ"
    >
      <Controls>
        <Slider label="N (จำนวน process)" value={n} min={2} max={12} step={1} onChange={setN} />
      </Controls>
      <div style={{ margin: '4px 0 6px' }}>
        <Seg
          className={s.seg}
          value={crash}
          onChange={setCrash}
          options={[
            { id: 'none', label: 'ไม่มี crash' },
            { id: 'coord', label: 'coordinator crash' },
            { id: 'proc', label: 'process ธรรมดา crash' },
            { id: 'holder', label: 'ตัวที่อยู่ใน CS crash' },
          ]}
        />
      </div>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead>
            <tr>
              <th className={s.left}>อัลกอริทึม</th>
              <th>family</th>
              <th>ข้อความ / entry+exit</th>
              <th>เมื่อ N = {n}</th>
              <th>delay ก่อนเข้า</th>
              <th>happened-before?</th>
              {crash !== 'none' && <th className={s.left}>ผลเมื่อ crash</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name}>
                <th className={s.left}>{r.name}</th>
                <td>{r.family}</td>
                <td>{r.msgs}</td>
                <td className={s.hit}>{r.name === 'Token ring' ? '1 … ∞' : r.msgN}</td>
                <td>{fill(r.delay)}</td>
                <td className={r.hb ? s.good : s.bad}>{r.hb ? 'Yes' : 'No'}</td>
                {crash !== 'none' && (
                  <td className={s.left}>
                    <span className={r.crash[crash].startsWith('ทุกตัวหยุด') ? s.bad : undefined}>{r.crash[crash]}</span>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Readout>
        ที่ N = {n}: Lamport ใช้ <b>{3 * (n - 1)}</b> ข้อความ, Ricart–Agrawala <b>{2 * (n - 1)}</b>, centralized แค่ <b>3</b> · ตัวกระจาย (Lamport / R–A) มี
        N จุดที่พังได้ จึง<b>อ่อนไหวต่อ crash มากกว่า</b> centralized → ในทางปฏิบัติมักใช้แบบ centralized
      </Readout>
    </Widget>
  )
}
