import { useState } from 'react'
import { ButtonRow, Readout, Widget } from '../Widget'
import s from './ds.module.css'

interface Entry {
  term: number
  cmd: string
}
type Role = 'follower' | 'candidate' | 'leader'
interface Server {
  up: boolean
  term: number
  votedFor: number | null
  log: Entry[]
  role: Role
  /** network side: servers talk only to servers on the same side */
  side: 0 | 1
}
interface Vote {
  s: number
  vote: boolean | null
  why: string
}
interface State {
  servers: Server[]
  election: { cand: number; term: number; votes: Vote[]; won: boolean } | null
  log: string[]
  nextCmd: number
}

const name = (i: number) => `S${i + 1}`
const maj = (n: number) => Math.floor(n / 2) + 1
const lastTerm = (l: Entry[]) => (l.length ? l[l.length - 1].term : 0)
const clone = (x: Server[]) => x.map((v) => ({ ...v, log: v.log.map((e) => ({ ...e })) }))
const reach = (sv: Server[], a: number, b: number) => sv[a].up && sv[b].up && sv[a].side === sv[b].side

function srv(term: number, log: [number, string][], role: Role = 'follower', up = true, side: 0 | 1 = 0): Server {
  return { up, term, votedFor: null, log: log.map(([t, c]) => ({ term: t, cmd: c })), role, side }
}

const PRESETS: { name: string; hint: string; make: () => Server[] }[] = [
  {
    name: 'สไลด์ Raft (4)–(5): 3 servers',
    hint: 'S1 (leader) ล่มหลัง commit −30 บน S1, S2 · ลองกด timeout ที่ S3 ก่อน แล้วค่อยกดที่ S2',
    make: () => [srv(1, [[1, '+100'], [1, '−30']], 'leader', false), srv(1, [[1, '+100'], [1, '−30']]), srv(1, [[1, '+100']])],
  },
  {
    name: 'ข้อสอบตัวอย่าง ข้อ 6',
    hint: 'entry index 2 ถูก commit แล้ว (อยู่บน S1, S2, S3) จากนั้น S1 crash และ S4 timeout เป็นตัวแรก · กด timeout ที่ S4',
    make: () => [
      srv(1, [[1, 'x=1'], [1, 'y=2']], 'leader', false),
      srv(1, [[1, 'x=1'], [1, 'y=2']]),
      srv(1, [[1, 'x=1'], [1, 'y=2']]),
      srv(1, [[1, 'x=1']]),
      srv(1, [[1, 'x=1']]),
    ],
  },
  {
    name: 'สไลด์ Raft (6): isolated leader',
    hint: 'S1 (leader term 3) ถูกตัดขาดอยู่กับ S2 · กด timeout ที่ S3 ให้ฝั่งขวาเลือก leader ใหม่ แล้วลองเขียนผ่าน S1 (ไม่ commit) และผ่าน S3 จากนั้นกด รวม network',
    make: () => [
      srv(3, [[1, 'a'], [3, 'b']], 'leader', true, 1),
      srv(3, [[1, 'a'], [3, 'b']], 'follower', true, 1),
      srv(3, [[1, 'a'], [3, 'b']]),
      srv(3, [[1, 'a'], [3, 'b']]),
      srv(3, [[1, 'a'], [3, 'b']]),
    ],
  },
]

/** leaders push heartbeats: reachable servers adopt the higher term and the leader's log; stale leaders step down */
function heartbeat(sv: Server[], log: string[]) {
  const n = sv.length
  const leaders = sv.map((_, i) => i).filter((i) => sv[i].up && sv[i].role === 'leader').sort((a, b) => sv[b].term - sv[a].term)
  for (const L of leaders) {
    if (sv[L].role !== 'leader') continue
    for (let i = 0; i < n; i++) {
      if (i === L || !reach(sv, L, i)) continue
      if (sv[i].term > sv[L].term) {
        log.push(`${name(L)} เห็น term ${sv[i].term} ที่สูงกว่าของตัวเอง (${sv[L].term}) → ลงจากตำแหน่งเป็น follower`)
        sv[L].role = 'follower'
        sv[L].term = sv[i].term
        sv[L].votedFor = null
        break
      }
      const changed = JSON.stringify(sv[i].log) !== JSON.stringify(sv[L].log)
      if (sv[i].role === 'leader') log.push(`${name(i)} (leader term ${sv[i].term}) เห็น term ${sv[L].term} ที่สูงกว่า → ลงเป็น follower`)
      if (sv[i].term < sv[L].term) sv[i].votedFor = null
      sv[i].term = sv[L].term
      sv[i].role = 'follower'
      if (changed) {
        sv[i].log = sv[L].log.map((e) => ({ ...e }))
        log.push(`AppendEntries จาก ${name(L)}: log ของ ${name(i)} ถูกทำให้ตรงกับ leader (entry ที่ไม่ตรงถูกเขียนทับ)`)
      }
    }
  }
}

function committed(sv: Server[], idx: number) {
  const n = sv.length
  const counts = new Map<string, number>()
  for (const x of sv) {
    const e = x.log[idx]
    if (!e) continue
    const k = `${e.term}|${e.cmd}`
    counts.set(k, (counts.get(k) ?? 0) + 1)
  }
  return (key: string) => (counts.get(key) ?? 0) >= maj(n)
}

export function RaftSim() {
  const [preset, setPreset] = useState(1)
  const [st, setSt] = useState<State>(() => ({ servers: PRESETS[1].make(), election: null, log: [], nextCmd: 1 }))
  const [deliver, setDeliver] = useState<boolean[]>(Array(5).fill(true))
  const [writer, setWriter] = useState<number | null>(null)
  const sv = st.servers
  const n = sv.length

  const load = (k: number) => {
    setPreset(k)
    setSt({ servers: PRESETS[k].make(), election: null, log: [], nextCmd: 1 })
    setDeliver(Array(5).fill(true))
    setWriter(null)
  }

  const timeout = (c: number) => {
    const x = clone(sv)
    const log = [...st.log]
    const term = x[c].term + 1
    x[c].term = term
    x[c].role = 'candidate'
    x[c].votedFor = c
    const votes: Vote[] = [{ s: c, vote: true, why: 'โหวตให้ตัวเอง' }]
    for (let i = 0; i < n; i++) {
      if (i === c) continue
      const t = x[i]
      if (!t.up) {
        votes.push({ s: i, vote: null, why: 'ล่มอยู่ ไม่ได้รับ RequestVote' })
        continue
      }
      if (!reach(x, c, i)) {
        votes.push({ s: i, vote: null, why: 'อยู่คนละฝั่ง network ข้อความไปไม่ถึง' })
        continue
      }
      if (t.term > term) {
        votes.push({ s: i, vote: false, why: `term ของตัวเอง (${t.term}) สูงกว่า` })
        continue
      }
      if (t.term < term) {
        t.term = term
        t.votedFor = null
        if (t.role !== 'follower') {
          log.push(`${name(i)} เห็น term ${term} ที่สูงกว่า → กลายเป็น follower`)
          t.role = 'follower'
        }
      }
      const upToDate = lastTerm(x[c].log) > lastTerm(t.log) || (lastTerm(x[c].log) === lastTerm(t.log) && x[c].log.length >= t.log.length)
      if (t.votedFor !== null && t.votedFor !== c) votes.push({ s: i, vote: false, why: `โหวตให้ ${name(t.votedFor)} ไปแล้วใน term ${term}` })
      else if (!upToDate)
        votes.push({
          s: i,
          vote: false,
          why: `log ของ ${name(c)} ใหม่ไม่เท่าตัวเอง (ของ ${name(c)}: last term ${lastTerm(x[c].log)}, ยาว ${x[c].log.length} · ของตัวเอง: last term ${lastTerm(t.log)}, ยาว ${t.log.length})`,
        })
      else {
        t.votedFor = c
        votes.push({ s: i, vote: true, why: 'term ใหม่กว่า, ยังไม่ได้โหวตใคร และ log ของ candidate ใหม่อย่างน้อยเท่าตัวเอง' })
      }
    }
    const yes = votes.filter((v) => v.vote).length
    const won = yes >= maj(n)
    log.push(`${name(c)} timeout → candidate term ${term} ได้ ${yes} เสียง จาก ${n} (ต้องการ ${maj(n)}) → ${won ? 'ชนะ เป็น leader' : 'แพ้ / ยังไม่ครบ ต้องรอ timeout รอบใหม่'}`)
    if (won) {
      x[c].role = 'leader'
      heartbeat(x, log)
    }
    setSt({ ...st, servers: x, election: { cand: c, term, votes, won }, log })
  }

  const toggleUp = (i: number) => {
    const x = clone(sv)
    const log = [...st.log]
    x[i].up = !x[i].up
    log.push(`${name(i)} ${x[i].up ? 'กลับมาทำงาน' : 'crash'}`)
    if (x[i].up) heartbeat(x, log)
    setSt({ ...st, servers: x, log })
  }
  const toggleSide = (i: number) => {
    const x = clone(sv)
    x[i].side = x[i].side === 0 ? 1 : 0
    setSt({ ...st, servers: x, log: [...st.log, `${name(i)} ย้ายไปฝั่ง network ${x[i].side === 0 ? 'ซ้าย' : 'ขวา'}`] })
  }
  const heal = () => {
    const x = clone(sv)
    const log = [...st.log, 'รวม network กลับเป็นวงเดียว']
    x.forEach((v) => (v.side = 0))
    heartbeat(x, log)
    setSt({ ...st, servers: x, log })
  }

  const leaders = sv.map((_, i) => i).filter((i) => sv[i].up && sv[i].role === 'leader')
  const W = writer !== null && leaders.includes(writer) ? writer : leaders[0]
  const write = () => {
    if (W === undefined) return
    const x = clone(sv)
    const cmd = `w${st.nextCmd}`
    x[W].log.push({ term: x[W].term, cmd })
    const got = [W]
    for (let i = 0; i < n; i++) {
      if (i === W || !deliver[i] || !reach(x, W, i) || x[i].term > x[W].term) continue
      x[i].log = x[W].log.map((e) => ({ ...e }))
      got.push(i)
    }
    const ok = got.length >= maj(n)
    setSt({
      ...st,
      servers: x,
      nextCmd: st.nextCmd + 1,
      log: [
        ...st.log,
        `client เขียน ${cmd} ผ่าน ${name(W)} (term ${x[W].term}) → เก็บบน ${got.map(name).join(', ')} = ${got.length}/${n} → ${ok ? 'ถึง majority: committed ตอบ client ได้' : 'ไม่ถึง majority: ยังไม่ commit'}`,
      ],
    })
  }

  const maxLen = Math.max(...sv.map((x) => x.log.length), 1)
  const anySplit = sv.some((x) => x.side === 1)

  return (
    <Widget
      title="จำลอง Raft: เลือก leader, replicate log, network แยก"
      hint={PRESETS[preset].hint}
    >
      <ButtonRow>
        {PRESETS.map((p, k) => (
          <button key={p.name} onClick={() => load(k)} style={k === preset ? { borderColor: 'var(--accent)', color: 'var(--accent)' } : undefined}>
            {p.name}
          </button>
        ))}
      </ButtonRow>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead>
            <tr>
              <th>server</th>
              <th>สถานะ</th>
              <th>term</th>
              <th>voted</th>
              <th className={s.left}>log (index 1 → {maxLen})</th>
              <th>ทำอะไร</th>
            </tr>
          </thead>
          <tbody>
            {sv.map((x, i) => {
              return (
                <tr key={i} style={x.up ? undefined : { opacity: 0.55 }}>
                  <th>
                    {name(i)}
                    {anySplit && <div className={s.note}>{x.side === 0 ? 'ฝั่งซ้าย' : 'ฝั่งขวา'}</div>}
                  </th>
                  <td className={x.role === 'leader' && x.up ? s.hit : undefined}>{!x.up ? 'ล่ม' : x.role}</td>
                  <td>{x.term}</td>
                  <td>{x.votedFor === null ? '–' : name(x.votedFor)}</td>
                  <td className={s.left}>
                    <div style={{ display: 'flex', gap: 4 }}>
                      {Array.from({ length: maxLen }, (_, k) => {
                        const e = x.log[k]
                        if (!e)
                          return (
                            <span key={k} className={s.chipOff} style={{ minWidth: 58, textAlign: 'center', textDecoration: 'none', whiteSpace: 'nowrap' }}>
                              ว่าง
                            </span>
                          )
                        const isC = committed(sv, k)(`${e.term}|${e.cmd}`)
                        return (
                          <span
                            key={k}
                            className={isC ? s.chipOn : s.chip}
                            style={{ minWidth: 58, textAlign: 'center', whiteSpace: 'nowrap', borderColor: isC ? undefined : 'var(--warn)' }}
                            title={isC ? 'committed (อยู่บน majority)' : 'ยังไม่ committed'}
                          >
                            t{e.term} · {e.cmd}
                          </span>
                        )
                      })}
                    </div>
                  </td>
                  <td>
                    <div className={s.chips} style={{ justifyContent: 'center', margin: 0, flexWrap: 'nowrap' }}>
                      <button className={s.chip} onClick={() => toggleUp(i)}>
                        {x.up ? 'crash' : 'ฟื้น'}
                      </button>
                      <button className={s.chip} onClick={() => timeout(i)} disabled={!x.up}>
                        timeout
                      </button>
                      <button className={s.chip} onClick={() => toggleSide(i)}>
                        ย้ายฝั่ง
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className={s.note}>
        กรอบสีบท = committed (อยู่บน majority แล้ว) · กรอบส้ม = ยังไม่ committed · voted = โหวตให้ใครใน term ปัจจุบัน
      </p>

      <ButtonRow>
        <button onClick={write} disabled={W === undefined}>
          client เขียนผ่าน leader
        </button>
        {leaders.length > 1 && (
          <select value={W} onChange={(e) => setWriter(+e.target.value)}>
            {leaders.map((l) => (
              <option key={l} value={l}>
                {name(l)} (term {sv[l].term})
              </option>
            ))}
          </select>
        )}
        <span className={s.note}>ส่ง AppendEntries ถึง:</span>
        {sv.map((_, i) =>
          i === W ? null : (
            <label key={i}>
              <input type="checkbox" checked={deliver[i]} onChange={(e) => setDeliver((d) => d.map((v, j) => (j === i ? e.target.checked : v)))} />
              {name(i)}
            </label>
          ),
        )}
        {anySplit && <button onClick={heal}>รวม network</button>}
      </ButtonRow>

      {st.election && (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th colSpan={3} className={s.left}>
                  ผลเลือกตั้ง: {name(st.election.cand)} ขอเสียงใน term {st.election.term} →{' '}
                  <span className={st.election.won ? s.good : s.bad}>{st.election.won ? 'ชนะ' : 'ไม่ถึง majority'}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {st.election.votes.map((v) => (
                <tr key={v.s}>
                  <th>{name(v.s)}</th>
                  <td className={v.vote === true ? s.good : v.vote === false ? s.bad : s.mutedCell}>{v.vote === true ? 'YES' : v.vote === false ? 'NO' : '—'}</td>
                  <td className={s.left} style={{ fontSize: 13.5 }}>
                    {v.why}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Readout>
        {leaders.length ? (
          <>
            leader ตอนนี้: <b>{leaders.map((l) => `${name(l)} (term ${sv[l].term})`).join(', ')}</b>
            {leaders.length > 1 && ' · มี leader สองตัวชั่วคราวได้ แต่ตัวที่ term ต่ำกว่าจะ commit อะไรไม่ได้เลย'}
          </>
        ) : (
          <>ยังไม่มี leader ที่ทำงานอยู่ → กด timeout ที่ server ตัวหนึ่ง</>
        )}{' '}
        · majority = {maj(n)} จาก {n}
      </Readout>
      {st.log.length > 0 && (
        <ol className={s.log}>
          {st.log.map((l, i) => (
            <li key={i} className={i === st.log.length - 1 ? s.now : undefined}>
              <span className={s.stepNo}>{i + 1}</span>
              {l}
            </li>
          ))}
        </ol>
      )}
    </Widget>
  )
}
