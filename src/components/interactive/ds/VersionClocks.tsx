import { useState, type ReactNode } from 'react'
import { ButtonRow, Readout, Widget } from '../Widget'
import s from './ds.module.css'

type Clock = Record<string, number>
interface Version {
  id: number
  clock: Clock
  items: string[]
  from: number[]
  via: string
}
const SERVERS = ['Sx', 'Sy', 'Sz']
const ITEMS = ['eggs', 'ham', 'bread', 'juice', 'cheese', 'rice']

const show = (c: Clock) =>
  Object.entries(c)
    .filter(([, v]) => v > 0)
    .map(([k, v]) => `[${k},${v}]`)
    .join(', ')
/** a ≤ b in every entry */
const leq = (a: Clock, b: Clock) => Object.keys({ ...a, ...b }).every((k) => (a[k] ?? 0) <= (b[k] ?? 0))

const SLIDE: Version[] = [
  { id: 1, clock: { Sx: 1 }, items: ['milk'], from: [], via: 'Sx' },
  { id: 2, clock: { Sx: 2 }, items: ['milk'], from: [1], via: 'Sx' },
  { id: 3, clock: { Sx: 2, Sy: 1 }, items: ['milk', 'eggs'], from: [2], via: 'Sy' },
  { id: 4, clock: { Sx: 2, Sz: 1 }, items: ['milk', 'ham'], from: [2], via: 'Sz' },
]

/** Dynamo-style versioning: every version of an object carries a vector clock [(node, counter)…]. */
export function VersionClocks() {
  const [vs, setVs] = useState<Version[]>(SLIDE)
  const [sel, setSel] = useState<number[]>([3, 4])

  const byId = (id: number) => vs.find((v) => v.id === id)!
  const nextItem = () => ITEMS[(vs.length + 1) % ITEMS.length]
  const writeFrom = (base: Version, via: string) => {
    const id = Math.max(...vs.map((v) => v.id)) + 1
    const clock = { ...base.clock, [via]: (base.clock[via] ?? 0) + 1 }
    const it = nextItem()
    setVs([...vs, { id, clock, items: base.items.includes(it) ? base.items : [...base.items, it], from: [base.id], via }])
    setSel([])
  }
  const reconcile = (via: string) => {
    const [a, b] = sel.map(byId)
    const id = Math.max(...vs.map((v) => v.id)) + 1
    const merged: Clock = {}
    for (const k of new Set([...Object.keys(a.clock), ...Object.keys(b.clock)])) merged[k] = Math.max(a.clock[k] ?? 0, b.clock[k] ?? 0)
    merged[via] = (merged[via] ?? 0) + 1
    setVs([...vs, { id, clock: merged, items: [...new Set([...a.items, ...b.items])], from: [a.id, b.id], via }])
    setSel([id])
  }
  const pick = (id: number) => setSel((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length >= 2 ? [c[1], id] : [...c, id]))

  let verdict: ReactNode = 'เลือก 2 version เพื่อเทียบ vector clock'
  let conflict = false
  if (sel.length === 2) {
    const [a, b] = sel.map(byId)
    const ab = leq(a.clock, b.clock)
    const ba = leq(b.clock, a.clock)
    if (ab && ba) verdict = <>clock เท่ากันทุกช่อง → เป็น version เดียวกัน</>
    else if (ab)
      verdict = (
        <>
          D{a.id} ≤ D{b.id} ทุกช่อง → <b>D{b.id} ใหม่กว่า</b> (สืบทอดมาจาก D{a.id}) ทิ้ง D{a.id} ได้เลย
        </>
      )
    else if (ba)
      verdict = (
        <>
          D{b.id} ≤ D{a.id} ทุกช่อง → <b>D{a.id} ใหม่กว่า</b> (สืบทอดมาจาก D{b.id}) ทิ้ง D{b.id} ได้เลย
        </>
      )
    else {
      conflict = true
      verdict = (
        <>
          ไม่มีฝั่งไหน ≥ อีกฝั่งทุกช่อง → <b>conflict</b> (concurrent) · read ครั้งถัดไปจะได้ทั้งคู่ ให้ client รวมค่าแล้วเขียนกลับ
        </>
      )
    }
  }

  return (
    <Widget
      title="Vector clock ของ Dynamo: version ไหนใหม่กว่า ไหน conflict?"
      hint="แต่ละการ์ดคือ version ของตะกร้าสินค้า กดปุ่ม Sx/Sy/Sz เพื่อเขียนต่อจาก version นั้นผ่าน server นั้น คลิกการ์ด 2 ใบเพื่อเทียบ"
    >
      <ButtonRow>
        <button onClick={() => (setVs(SLIDE), setSel([3, 4]))}>ตัวอย่างในสไลด์ (D1–D4)</button>
        <button onClick={() => (setVs(SLIDE.slice(0, 1)), setSel([]))}>เริ่มจาก D1</button>
      </ButtonRow>
      <div className={s.grid2} style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))' }}>
        {vs.map((v) => (
          <div
            key={v.id}
            className={s.box}
            onClick={() => pick(v.id)}
            style={{ cursor: 'pointer', borderColor: sel.includes(v.id) ? 'var(--accent)' : undefined, background: sel.includes(v.id) ? 'var(--accent-soft)' : undefined }}
          >
            <div className={s.boxTitle}>
              D{v.id} {v.from.length ? `· จาก ${v.from.map((f) => 'D' + f).join(' + ')} ผ่าน ${v.via}` : `· เขียนผ่าน ${v.via}`}
            </div>
            <div className={s.mono} style={{ color: 'var(--accent)', fontWeight: 700 }}>
              ({show(v.clock)})
            </div>
            <div style={{ fontSize: 13.5, margin: '2px 0 6px' }}>{'{' + v.items.join(', ') + '}'}</div>
            <ButtonRow>
              {SERVERS.map((sv) => (
                <button
                  key={sv}
                  onClick={(e) => {
                    e.stopPropagation()
                    writeFrom(v, sv)
                  }}
                >
                  เขียนผ่าน {sv}
                </button>
              ))}
            </ButtonRow>
          </div>
        ))}
      </div>
      <Readout>
        {verdict}
        {conflict && (
          <ButtonRow>
            {SERVERS.map((sv) => (
              <button key={sv} onClick={() => reconcile(sv)}>
                รวม (union) แล้วเขียนกลับผ่าน {sv}
              </button>
            ))}
          </ButtonRow>
        )}
      </Readout>
    </Widget>
  )
}
