import { useState } from 'react'
import { ButtonRow, Readout, Widget } from '../Widget'
import s from './ds.module.css'

interface St {
  data: string
  version: number
  /** version each client last read (null = not read yet) */
  seen: [number | null, number | null]
  log: { text: string; ok: boolean | null }[]
}
const START: St = { data: 'old', version: 5, seen: [null, null], log: [] }

/** Conditional update with znode versions (compare-and-set), as in the sample exam question. */
export function ZkVersionSim() {
  const [st, setSt] = useState<St>(START)
  const [useVersion, setUseVersion] = useState(true)

  const get = (c: 0 | 1) =>
    setSt((x) => {
      const seen = [...x.seen] as St['seen']
      seen[c] = x.version
      return { ...x, seen, log: [...x.log, { text: `C${c + 1}: get(/config) → data = "${x.data}", version = ${x.version}`, ok: null }] }
    })
  const set = (c: 0 | 1) =>
    setSt((x) => {
      const val = c === 0 ? 'from-C1' : 'from-C2'
      const exp = x.seen[c]
      if (!useVersion) {
        return {
          ...x,
          data: val,
          version: x.version + 1,
          log: [...x.log, { text: `C${c + 1}: set(/config, "${val}") ไม่ระบุ version → เขียนทับได้เสมอ, version → ${x.version + 1}`, ok: true }],
        }
      }
      if (exp === null) return { ...x, log: [...x.log, { text: `C${c + 1}: ต้อง get ก่อนจึงจะรู้ version ที่จะส่ง`, ok: false }] }
      if (exp !== x.version)
        return {
          ...x,
          log: [
            ...x.log,
            { text: `C${c + 1}: set(/config, "${val}", version = ${exp}) → ล้มเหลว (BadVersion): version ปัจจุบันคือ ${x.version} ไม่ตรงกับ ${exp}`, ok: false },
          ],
        }
      return {
        ...x,
        data: val,
        version: x.version + 1,
        log: [...x.log, { text: `C${c + 1}: set(/config, "${val}", version = ${exp}) → สำเร็จ, version → ${x.version + 1}`, ok: true }],
      }
    })

  const samplePlay = () => {
    setUseVersion(true)
    setSt({
      data: 'from-C1',
      version: 6,
      seen: [5, 5],
      log: [
        { text: 'C1: get(/config) → version = 5', ok: null },
        { text: 'C2: get(/config) → version = 5', ok: null },
        { text: 'C1: set(/config, "from-C1", version = 5) → สำเร็จ, version → 6 (leader ประมวลผลของ C1 ก่อน)', ok: true },
        { text: 'C2: set(/config, "from-C2", version = 5) → ล้มเหลว (BadVersion): version ปัจจุบันคือ 6', ok: false },
      ],
    })
  }

  return (
    <Widget
      title="อัปเดตพร้อมกันอย่างปลอดภัยด้วย version (compare-and-set)"
      hint="znode /config เริ่มที่ version 5 ลองกด get / set ของ C1 และ C2 สลับลำดับกันเอง หรือกดดูลำดับตามข้อสอบตัวอย่าง"
    >
      <ButtonRow>
        <button onClick={samplePlay}>ลำดับในข้อสอบตัวอย่าง ข้อ 3</button>
        <button onClick={() => setSt(START)}>เริ่มใหม่</button>
        <label>
          <input type="checkbox" checked={useVersion} onChange={(e) => setUseVersion(e.target.checked)} /> ส่ง expected version ไปด้วย
        </label>
      </ButtonRow>
      <div className={s.grid2}>
        {([0, 1] as const).map((c) => (
          <div key={c} className={s.box}>
            <div className={s.boxTitle}>Client C{c + 1}</div>
            <div style={{ marginBottom: 6 }}>
              version ที่อ่านได้: <b>{st.seen[c] ?? '–'}</b>
            </div>
            <ButtonRow>
              <button onClick={() => get(c)}>get(/config)</button>
              <button onClick={() => set(c)}>set(/config, ค่าใหม่{useVersion ? `, version=${st.seen[c] ?? '?'}` : ''})</button>
            </ButtonRow>
          </div>
        ))}
      </div>
      <div className={s.box} style={{ marginTop: 10 }}>
        <div className={s.boxTitle}>znode /config บน ZooKeeper</div>
        data = <b className={s.mono}>"{st.data}"</b> · version = <b>{st.version}</b>
      </div>
      <ol className={s.log}>
        {st.log.length === 0 && <li className={s.note}>ยังไม่มีคำสั่ง</li>}
        {st.log.map((l, i) => (
          <li key={i} className={i === st.log.length - 1 ? s.now : undefined}>
            <span className={s.stepNo}>{i + 1}</span>
            <span className={l.ok === true ? s.good : l.ok === false ? s.bad : undefined}>{l.text}</span>
          </li>
        ))}
      </ol>
      <Readout>
        {useVersion
          ? 'มี version → การ set ที่อ้าง version เก่าจะล้มเหลว ไม่มีใครเขียนทับคนอื่นโดยไม่รู้ตัว (ตัวที่แพ้ต้อง get ใหม่แล้วลองอีกครั้ง)'
          : 'ไม่ส่ง version → ทั้งสองสำเร็จหมด ค่าของคนที่มาทีหลังทับค่าของคนแรกไปเงียบๆ = lost update'}
      </Readout>
    </Widget>
  )
}
