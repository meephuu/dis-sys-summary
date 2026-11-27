import { useState } from 'react'
import { useCanvas } from '../../../lib/hooks'
import { cssVar, drawFrame, withAlpha } from '../../../lib/plot'
import { Slider } from '../Slider'
import { ButtonRow, Controls, PlotCanvas, Readout, Widget } from '../Widget'

const fmtMs = (ms: number) => (ms >= 1000 ? `${(ms / 1000).toFixed(ms >= 10000 ? 1 : 2)} s` : `${ms.toFixed(ms < 10 ? 2 : 1)} ms`)

/**
 * Clock drift: a clock that gains ρ µs every second accumulates error linearly.
 * Re-synchronising every Δ seconds resets the error, so it never exceeds ρ·Δ (a sawtooth).
 */
export function DriftSim() {
  const [rho, setRho] = useState(200) // µs per second
  const [interval, setIntervalS] = useState(30) // s
  const [sync, setSync] = useState(true)
  const WINDOW = 180 // seconds shown

  const maxErrMs = (rho * interval) / 1000
  const perDayS = (rho * 86400) / 1e6
  const endNoSyncMs = (rho * WINDOW) / 1000
  const ymax = sync ? Math.max(maxErrMs * 1.25, 1) : Math.max(endNoSyncMs * 1.1, 1)

  const ref = useCanvas((g, w, h) => {
    const acc = cssVar('--accent')
    const f = drawFrame(g, w, h, { xlo: 0, xhi: WINDOW, ymax })
    // no-sync line (always shown faintly for comparison)
    g.strokeStyle = withAlpha(cssVar('--muted'), sync ? 0.55 : 1)
    g.setLineDash(sync ? [5, 4] : [])
    g.lineWidth = 1.6
    g.beginPath()
    g.moveTo(f.X(0), f.Y(0))
    const tEnd = Math.min(WINDOW, (ymax * 1000) / rho)
    g.lineTo(f.X(tEnd), f.Y((rho * tEnd) / 1000))
    g.stroke()
    g.setLineDash([])
    if (sync) {
      g.strokeStyle = acc
      g.lineWidth = 2.4
      g.beginPath()
      for (let t0 = 0; t0 < WINDOW; t0 += interval) {
        const t1 = Math.min(t0 + interval, WINDOW)
        g.moveTo(f.X(t0), f.Y(0))
        g.lineTo(f.X(t1), f.Y((rho * (t1 - t0)) / 1000))
        if (t1 < WINDOW) g.lineTo(f.X(t1), f.Y(0))
      }
      g.stroke()
      // max error guide
      g.strokeStyle = withAlpha(acc, 0.5)
      g.setLineDash([3, 3])
      g.beginPath()
      g.moveTo(f.left, f.Y(maxErrMs))
      g.lineTo(f.right, f.Y(maxErrMs))
      g.stroke()
      g.setLineDash([])
      g.fillStyle = acc
      g.textAlign = 'right'
      g.textBaseline = 'bottom'
      g.font = '12px system-ui, sans-serif'
      g.fillText(`error สูงสุด ≈ ${fmtMs(maxErrMs)}`, f.right - 4, f.Y(maxErrMs) - 2)
    }
    g.fillStyle = cssVar('--muted')
    g.textAlign = 'left'
    g.textBaseline = 'top'
    g.font = '11px system-ui, sans-serif'
    g.fillText('error (ms)', f.left + 4, f.top)
    g.textAlign = 'right'
    g.textBaseline = 'bottom'
    g.fillText('เวลา (วินาที)', f.right, f.bottom - 4)
  })

  return (
    <Widget
      title="Clock drift สะสม vs ซิงก์เป็นระยะ"
      hint="นาฬิกาที่ drift ρ µs ต่อวินาที จะคลาดเพิ่มขึ้นเรื่อยๆ แบบเส้นตรง (เส้นประ) ถ้าซิงก์กับ reference clock ทุก Δ วินาที error จะถูกรีเซ็ตเป็นฟันเลื่อย ไม่เกิน ρ·Δ"
    >
      <Controls>
        <Slider label="drift rate ρ (µs/s)" value={rho} min={10} max={500} step={10} onChange={setRho} />
        <Slider label="ซิงก์ทุก Δ (วินาที)" value={interval} min={5} max={120} step={5} onChange={setIntervalS} />
      </Controls>
      <ButtonRow>
        <button onClick={() => setSync(!sync)}>{sync ? 'ปิดการซิงก์' : 'เปิดการซิงก์'}</button>
        <button onClick={() => (setRho(200), setIntervalS(30), setSync(true))}>ค่าในสไลด์ (200 µs/s, ทุก 30 s)</button>
      </ButtonRow>
      <PlotCanvas canvasRef={ref} label="กราฟ error ของนาฬิกาตามเวลา" height={240} />
      <Readout>
        ไม่ซิงก์เลย: คลาด {rho} µs × 86,400 s = <b>{perDayS.toFixed(2)} วินาทีต่อวัน</b>
        <br />
        ซิงก์ทุก {interval} s: error ไม่เกิน {rho} µs × {interval} = <b>{fmtMs(maxErrMs)}</b>
        {rho === 200 && interval === 30 && <> (สไลด์บอกว่า "under 7 ms")</>}
      </Readout>
    </Widget>
  )
}
