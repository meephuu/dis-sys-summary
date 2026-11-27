import { useState } from 'react'
import { ButtonRow, Readout, Widget } from '../Widget'
import s from './ds.module.css'

type W = 'A' | 'B'
interface St {
  counter: number
  local: Record<W, number | null>
  holder: W | null
  puts: number
  log: string[]
}
const START: St = { counter: 10, local: { A: null, B: null }, holder: null, puts: 0, log: [] }

/** Two workers doing read-modify-write (GET → +1 → PUT) on a shared counter, with or without a lock. */
export function LostUpdateSim() {
  const [st, setSt] = useState<St>(START)
  const [useLock, setUseLock] = useState(false)

  const can = (w: W) => !useLock || st.holder === w
  const act = (w: W, op: 'acq' | 'get' | 'put' | 'rel') =>
    setSt((x) => {
      const o: W = w === 'A' ? 'B' : 'A'
      if (op === 'acq') {
        if (x.holder) return { ...x, log: [...x.log, `${w}: acquire → ต้องรอ (${x.holder} ถือ lock อยู่)`] }
        return { ...x, holder: w, log: [...x.log, `${w}: acquire lock สำเร็จ`] }
      }
      if (op === 'rel') return { ...x, holder: null, log: [...x.log, `${w}: release lock`] }
      if (op === 'get') return { ...x, local: { ...x.local, [w]: x.counter }, log: [...x.log, `${w}: GET → ได้ ${x.counter}`] }
      const v = (x.local[w] ?? x.counter) + 1
      // someone changed the counter after w read it → w overwrites that update
      const lost = x.local[w] !== null && x.counter !== x.local[w]
      return {
        ...x,
        counter: v,
        puts: x.puts + 1,
        local: { ...x.local, [w]: null },
        log: [...x.log, `${w}: PUT ${v}${lost ? ` (counter เป็น ${x.counter} ไปแล้ว แต่ ${w} ยังใช้ค่าเก่า ${x.local[w]} → เขียนทับ update ของ ${o})` : ''}`],
      }
    })

  const bad = () => {
    setUseLock(false)
    setSt({
      counter: 11,
      local: { A: null, B: null },
      holder: null,
      puts: 2,
      log: ['A: GET → ได้ 10', 'B: GET → ได้ 10', 'A: PUT 11', 'B: PUT 11 (counter เป็น 11 ไปแล้ว แต่ B ยังใช้ค่าเก่า 10 → เขียนทับ update ของ A)'],
    })
  }

  const expected = START.counter + st.puts
  const lost = expected - st.counter

  return (
    <Widget
      title="Lost update: ทำไม counter ถึงขาด"
      hint="แต่ละ worker บวก counter ด้วยการ GET → +1 → PUT ลองกดสลับลำดับระหว่าง A กับ B เอง หรือดูลำดับที่ทำให้หาย แล้วเปิด lock เพื่อเทียบ"
    >
      <ButtonRow>
        <button onClick={bad}>ลำดับที่ทำให้ update หาย</button>
        <button onClick={() => setSt(START)}>เริ่มใหม่ (counter = 10)</button>
        <label>
          <input
            type="checkbox"
            checked={useLock}
            onChange={(e) => {
              setUseLock(e.target.checked)
              setSt(START)
            }}
          />{' '}
          ใช้ lock (ต้อง acquire ก่อน GET/PUT)
        </label>
      </ButtonRow>
      <div className={s.grid2}>
        {(['A', 'B'] as W[]).map((w) => (
          <div key={w} className={s.box}>
            <div className={s.boxTitle}>
              Worker {w} {useLock && st.holder === w && '· ถือ lock'}
            </div>
            ค่าที่อ่านไว้ในเครื่อง: <b>{st.local[w] ?? '–'}</b>
            <ButtonRow>
              {useLock && (
                <button onClick={() => act(w, 'acq')} disabled={st.holder === w}>
                  acquire
                </button>
              )}
              <button onClick={() => act(w, 'get')} disabled={!can(w)}>
                GET
              </button>
              <button onClick={() => act(w, 'put')} disabled={!can(w) || st.local[w] === null}>
                PUT (+1)
              </button>
              {useLock && (
                <button onClick={() => act(w, 'rel')} disabled={st.holder !== w}>
                  release
                </button>
              )}
            </ButtonRow>
          </div>
        ))}
      </div>
      <div className={s.box} style={{ marginTop: 10 }}>
        <div className={s.boxTitle}>storage service</div>
        counter = <b style={{ fontSize: 18 }}>{st.counter}</b>
      </div>
      <ol className={s.log}>
        {st.log.length === 0 && <li className={s.note}>ยังไม่มีคำสั่ง</li>}
        {st.log.map((l, i) => (
          <li key={i} className={i === st.log.length - 1 ? s.now : undefined}>
            <span className={s.stepNo}>{i + 1}</span>
            {l}
          </li>
        ))}
      </ol>
      <Readout>
        PUT ไปแล้ว {st.puts} ครั้ง → ควรได้ {expected} · ได้จริง <b>{st.counter}</b> ·{' '}
        {lost > 0 ? <b style={{ color: 'var(--warn)' }}>lost update {lost} ครั้ง</b> : <b>ไม่มี update หาย</b>}
      </Readout>
    </Widget>
  )
}
