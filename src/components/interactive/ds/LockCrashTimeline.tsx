import { useState } from 'react'
import { Slider } from '../Slider'
import { ButtonRow, Controls, Readout, Widget } from '../Widget'
import s from './ds.module.css'
import { Seg } from './svgParts'

type Case = 'release' | 'kill' | 'persistent'

/**
 * What happens to the waiting client when the lock holder releases normally, is killed with an
 * ephemeral lock znode, or is killed with a persistent one (A3 of the assignment).
 */
export function LockCrashTimeline() {
  const [c, setC] = useState<Case>('kill')
  const [T, setT] = useState(4)

  const span = T + 4
  const X = (t: number) => 92 + ((t + 2) / (span + 2)) * 490
  const gapLo = (2 * T) / 3
  const gapHi = T
  const yH = 34
  const yZ = 96
  const yW = 158

  const acquireAt = c === 'release' ? 0.001 : c === 'kill' ? gapHi : null
  const znodeEnd = c === 'release' ? 0 : c === 'kill' ? gapHi : null

  return (
    <Widget
      title="ผู้ถือ lock crash แล้วเกิดอะไรขึ้น (A3)"
      hint="เวลา 0 = ตอนที่ holder ปล่อย lock หรือโดน kill -9 · เลื่อน session timeout ดูว่าตัวที่รออยู่ต้องรอนานแค่ไหน (ใน HW ZooKeeper บังคับ timeout ให้อยู่ช่วง 4–40 วินาที holder.py ใช้ 4)"
    >
      <ButtonRow>
        <Seg
          className={s.seg}
          value={c}
          onChange={setC}
          options={[
            { id: 'release', label: '(ก) ปล่อยปกติ' },
            { id: 'kill', label: '(ข) kill -9 · ephemeral' },
            { id: 'persistent', label: 'ขั้นที่ 2: kill -9 · persistent' },
          ]}
        />
      </ButtonRow>
      <Controls>
        <Slider label="session timeout (วินาที)" value={T} min={4} max={12} step={1} onChange={setT} />
      </Controls>
      <svg className={s.svg} viewBox="0 0 600 230" style={{ maxWidth: 680, marginInline: 'auto' }} role="img" aria-label="timeline ของ holder, znode และ client ที่รอ">
        {Array.from({ length: span + 3 }, (_, k) => k - 2).map((t) => (
          <g key={t}>
            <line className={s.dash} x1={X(t)} y1={20} x2={X(t)} y2={200} style={{ opacity: t === 0 ? 1 : 0.3 }} />
            <text className={s.tick} x={X(t)} y={216} textAnchor="middle">
              {t}s
            </text>
          </g>
        ))}
        <text className={s.axisLabel} x={6} y={yH + 5}>
          holder
        </text>
        <text className={s.axisLabel} x={6} y={yZ + 5}>
          lock znode
        </text>
        <text className={s.axisLabel} x={6} y={yW + 5}>
          ตัวที่รอ
        </text>
        {/* holder */}
        <rect x={X(-2)} y={yH - 9} width={X(0) - X(-2)} height={18} rx={4} className={s.band} />
        <text className={c === 'release' ? s.okText : s.warnText} x={X(0) + 6} y={yH + 5}>
          {c === 'release' ? '← release() ลบ znode เอง' : '← kill -9: ไม่เรียก release() · heartbeat หยุด'}
        </text>
        {/* znode */}
        <rect
          x={X(-2)}
          y={yZ - 9}
          width={(znodeEnd === null ? X(span) : X(znodeEnd)) - X(-2)}
          height={18}
          rx={4}
          style={{ fill: 'color-mix(in srgb, var(--accent) 30%, transparent)' }}
        />
        {c === 'kill' && (
          <>
            <rect x={X(gapLo)} y={yZ - 13} width={X(gapHi) - X(gapLo)} height={26} rx={4} style={{ fill: 'none', stroke: 'var(--warn)', strokeDasharray: '3 3' }} />
            <text className={s.warnText} x={X(span)} y={yZ + 30} textAnchor="end">
              session หมดอายุ → ZooKeeper ลบ ephemeral znode
            </text>
          </>
        )}
        {c === 'release' && (
          <text className={s.okText} x={X(0) + 6} y={yZ + 30}>
            ถูกลบทันทีที่ release
          </text>
        )}
        {c === 'persistent' && (
          <text className={s.warnText} x={X(span)} y={yZ + 30} textAnchor="end">
            persistent: ไม่ผูกกับ session (ephemeralOwner = 0x0) ค้างตลอด
          </text>
        )}
        {/* waiter */}
        <rect
          x={X(-2)}
          y={yW - 9}
          width={(acquireAt === null ? X(span) : X(acquireAt)) - X(-2)}
          height={18}
          rx={4}
          style={{ fill: 'var(--surface-2)', stroke: 'var(--border)' }}
        />
        <text className={s.small} x={X(-1.9)} y={yW + 4}>
          รอ (watch znode)
        </text>
        {acquireAt !== null ? (
          <>
            <rect x={X(acquireAt)} y={yW - 9} width={X(span) - X(acquireAt)} height={18} rx={4} className={s.band} />
            <text className={s.accentText} x={X(acquireAt) + 6} y={yW + 5}>
              ACQUIRED
            </text>
          </>
        ) : (
          <text className={s.warnText} x={X(span)} y={yW + 30} textAnchor="end">
            ไม่ได้ lock เลย (deadlock) จนต้องกด Ctrl-C
          </text>
        )}
      </svg>
      <Readout>
        {c === 'release' && (
          <>
            holder ลบ znode เอง → ZooKeeper แจ้งตัวถัดไปทันที → ช่องว่างแค่ round trip เดียว (ในรายงานวัดได้ <b>1 ms</b>)
          </>
        )}
        {c === 'kill' && (
          <>
            ZooKeeper รู้ว่า client ตายจากการที่ heartbeat ขาดไปนานเกิน session timeout เท่านั้น → ตัวที่รอได้ lock หลังจาก kill ประมาณ{' '}
            <b>
              {gapLo.toFixed(1)}–{gapHi} วินาที
            </b>{' '}
            (ช่วงประ: ขึ้นกับว่า heartbeat ครั้งล่าสุดส่งก่อน kill นานแค่ไหน){T === 4 && <> · ในรายงาน timeout 4 s วัดได้ <b>3.5 s</b></>}
          </>
        )}
        {c === 'persistent' && (
          <>
            znode แบบ persistent ไม่หายตาม session → ไม่มีใครลบ ไม่มี notification → ตัวที่รอค้างตลอดไป (ในรายงานรอ ~4 นาทีก็ยังไม่ได้)
            นี่คือเหตุผลที่ recipe ของ lock ต้องใช้ <b>ephemeral</b> znode
          </>
        )}
      </Readout>
    </Widget>
  )
}
