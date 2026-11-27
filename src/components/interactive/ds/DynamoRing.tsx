import { useState } from 'react'
import { ButtonRow, Readout, Widget } from '../Widget'
import s from './ds.module.css'
import { MarkerDefs, useMarkers } from './svgParts'

const NODES = ['A', 'B', 'C', 'D', 'E', 'F', 'G']
const NREP = 3
/** home replicas of key K (it hashes between A and B): the next 3 nodes clockwise */
const HOME = [1, 2, 3]

interface Copy {
  version: number
  /** set when a stand-in keeps the write on behalf of a home replica */
  hintFor?: number
}
interface St {
  down: boolean[]
  copies: (Copy | null)[]
  version: number
  log: string[]
}
const START: St = {
  down: Array(NODES.length).fill(false),
  copies: NODES.map((_, i) => (HOME.includes(i) ? { version: 1 } : null)),
  version: 1,
  log: ['เริ่มต้น: key K อยู่บน home replicas B, C, D (version 1)'],
}

/** Consistent hashing ring with N = 3 replicas, a sloppy quorum and hinted handoff (Dynamo). */
export function DynamoRing() {
  const [st, setSt] = useState<St>(START)
  const m = useMarkers()

  const write = () =>
    setSt((x) => {
      const v = x.version + 1
      const copies = x.copies.map((c) => (c ? { ...c } : null))
      const used: string[] = []
      const missingHomes = HOME.filter((h) => x.down[h])
      // walk clockwise from the key: healthy nodes take the write; stand-ins beyond the home set carry a hint
      let k = HOME[0]
      let got = 0
      let hintIdx = 0
      for (let step = 0; step < NODES.length && got < NREP; step++, k = (k + 1) % NODES.length) {
        if (x.down[k]) continue
        const isHome = HOME.includes(k)
        if (isHome) copies[k] = { version: v }
        else {
          const hf = missingHomes[hintIdx++]
          copies[k] = { version: v, hintFor: hf }
        }
        used.push(isHome ? NODES[k] : `${NODES[k]} (แทน ${NODES[missingHomes[hintIdx - 1]]})`)
        got++
      }
      return {
        ...x,
        copies,
        version: v,
        log: [
          ...x.log,
          missingHomes.length
            ? `เขียน version ${v}: home replica ${missingHomes.map((h) => NODES[h]).join(', ')} ติดต่อไม่ได้ → sloppy quorum เขียนไปที่ ${used.join(', ')}`
            : `เขียน version ${v} ไปที่ home replicas ${used.join(', ')}`,
        ],
      }
    })

  const toggle = (i: number) =>
    setSt((x) => {
      const down = x.down.map((d, j) => (j === i ? !d : d))
      const msg = down[i]
        ? `${NODES[i]} ล่ม / ติดต่อไม่ได้`
        : `${NODES[i]} กลับมาแล้ว${x.copies.some((c) => c?.hintFor === i) ? ' (ยังเก็บ version เก่าอยู่ ต้องรอ hinted handoff)' : ''}`
      return { ...x, down, log: [...x.log, msg] }
    })

  const handoff = () =>
    setSt((x) => {
      const copies = x.copies.map((c) => (c ? { ...c } : null))
      const done: string[] = []
      x.copies.forEach((c, i) => {
        if (c?.hintFor !== undefined && !x.down[c.hintFor] && !x.down[i]) {
          const home = copies[c.hintFor]
          if (!home || home.version < c.version) copies[c.hintFor] = { version: c.version }
          copies[i] = null
          done.push(`${NODES[i]} → ${NODES[c.hintFor]}`)
        }
      })
      return { ...x, copies, log: [...x.log, done.length ? `hinted handoff: ${done.join(', ')} แล้วลบสำเนาของตัวเองทิ้ง` : 'ยังไม่มี hint ที่ส่งคืนได้'] }
    })

  const cx = 230
  const cy = 165
  const R = 120
  const ang = (i: number) => -Math.PI / 2 + (2 * Math.PI * i) / NODES.length
  const pos = (i: number) => ({ x: cx + R * Math.cos(ang(i)), y: cy + R * Math.sin(ang(i)) })
  const keyA = (ang(0) + ang(1)) / 2
  const stale = HOME.filter((h) => !st.down[h] && st.copies[h] && st.copies[h]!.version < st.version)

  return (
    <Widget
      title="Dynamo ring: sloppy quorum + hinted handoff"
      hint="key K ถูก hash ลงระหว่าง A กับ B จึงเก็บบน B, C, D (N = 3) คลิกที่โหนดเพื่อทำให้ล่ม/ฟื้น แล้วกด เขียน ดูว่าใครรับ write แทน"
    >
      <ButtonRow>
        <button onClick={write}>เขียน key K (version ใหม่)</button>
        <button onClick={handoff}>ทำ hinted handoff</button>
        <button onClick={() => setSt(START)}>เริ่มใหม่</button>
      </ButtonRow>
      <svg className={s.svg} viewBox="0 0 470 330" style={{ maxWidth: 520, marginInline: 'auto' }} role="img" aria-label="hash ring ของ Dynamo">
        <MarkerDefs m={m} />
        <circle cx={cx} cy={cy} r={R} className={s.dash} style={{ fill: 'none' }} />
        <line
          className={s.arrow}
          x1={cx + (R + 46) * Math.cos(keyA)}
          y1={cy + (R + 46) * Math.sin(keyA)}
          x2={cx + (R + 8) * Math.cos(keyA)}
          y2={cy + (R + 8) * Math.sin(keyA)}
          markerEnd={`url(#${m.accent})`}
        />
        <text className={s.accentText} x={cx + (R + 54) * Math.cos(keyA)} y={cy + (R + 54) * Math.sin(keyA)}>
          key K
        </text>
        {NODES.map((n, i) => {
          const { x, y } = pos(i)
          const c = st.copies[i]
          const cls = st.down[i] ? s.nodeDown : c?.hintFor !== undefined ? s.nodeOn : c ? (c.version === st.version ? s.nodeLead : s.nodeOn) : s.node
          const dark = !st.down[i] && c && c.hintFor === undefined && c.version === st.version
          const out = { x: cx + (R + 40) * Math.cos(ang(i)), y: cy + (R + 40) * Math.sin(ang(i)) }
          return (
            <g key={n} onClick={() => toggle(i)} style={{ cursor: 'pointer' }}>
              <circle cx={x} cy={y} r={21} className={cls} />
              <text className={st.down[i] ? s.nodeTextDown : dark ? s.nodeTextDark : s.nodeText} x={x} y={y + 5} textAnchor="middle">
                {n}
              </text>
              {(c || st.down[i]) && (
                <text
                  className={st.down[i] ? s.small : c?.hintFor !== undefined ? s.warnText : c!.version < st.version ? s.warnText : s.accentText}
                  x={out.x}
                  y={out.y + 4}
                  textAnchor={Math.cos(ang(i)) > 0.2 ? 'start' : Math.cos(ang(i)) < -0.2 ? 'end' : 'middle'}
                >
                  {st.down[i] ? 'ล่ม' : `v${c!.version}${c!.hintFor !== undefined ? ` (hint: ของ ${NODES[c!.hintFor]})` : ''}`}
                </text>
              )}
            </g>
          )
        })}
        <text className={s.small} x={cx} y={cy - 6} textAnchor="middle">
          home replicas
        </text>
        <text className={s.label} x={cx} y={cy + 14} textAnchor="middle">
          B, C, D
        </text>
      </svg>
      <ol className={s.log}>
        {st.log.map((l, i) => (
          <li key={i} className={i === st.log.length - 1 ? s.now : undefined}>
            <span className={s.stepNo}>{i + 1}</span>
            {l}
          </li>
        ))}
      </ol>
      <Readout>
        {stale.length ? (
          <>
            ระวัง: {stale.map((h) => NODES[h]).join(', ')} กลับมาแล้วแต่ยังถือ version เก่า → ถ้า read ไปเจอตัวนี้จะได้ <b>ค่า stale</b> จนกว่าจะทำ hinted handoff
          </>
        ) : (
          <>sloppy quorum ทำให้ write สำเร็จได้แม้ home replica ล่ม (เน้น availability) แต่ระหว่างรอ handoff การอ่านอาจได้ค่าเก่า</>
        )}
      </Readout>
    </Widget>
  )
}
