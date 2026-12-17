/*
  TitrationChart.tsx — the average net charge of a free amino acid from pH 0 to 14, calculated
  from its pKa values with the Henderson–Hasselbalch equation. Marks each pKa (a group is half
  protonated there), the isoelectric point (net charge 0), and the pH the student picked.
*/
import { useMemo } from 'react'
import { fmt2, fmtCharge, fmtPH, groups, netCharge, pIShortcut, type AminoAcid } from './data'

const W = 520
const H = 230
const PAD = { l: 40, r: 14, t: 16, b: 34 }
const X = (pH: number) => PAD.l + (pH / 14) * (W - PAD.l - PAD.r)
const Y = (q: number) => PAD.t + ((2 - q) / 4) * (H - PAD.t - PAD.b)

export default function TitrationChart({ amino, pH, compact = false }: { amino: AminoAcid; pH: number; compact?: boolean }) {
  const path = useMemo(() => {
    let d = ''
    for (let i = 0; i <= 280; i++) {
      const x = (i / 280) * 14
      d += `${i ? 'L' : 'M'}${X(x).toFixed(1)},${Y(netCharge(amino, x)).toFixed(1)}`
    }
    return d
  }, [amino])
  const pI = pIShortcut(amino).pI
  const q = netCharge(amino, pH)
  return (
    <figure className={`aa-chart ${compact ? 'is-compact' : ''}`}>
      <figcaption className="aa-chart-head">
        <span>Overall charge vs pH</span>
        <span className="tag tag-illustrative">Calculated from pKa values</span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Net charge of ${amino.name} from pH 0 to 14. Isoelectric point ${fmt2(pI)}. At pH ${fmtPH(pH)} the average charge is ${fmtCharge(q, 2)}.`}>
        {[-2, -1, 0, 1, 2].map((v) => (
          <g key={v}>
            <line x1={PAD.l} x2={W - PAD.r} y1={Y(v)} y2={Y(v)} className={v === 0 ? 'aa-axis-zero' : 'aa-grid'} />
            <text x={PAD.l - 8} y={Y(v) + 4} textAnchor="end" className="aa-tick">
              {fmtCharge(v)}
            </text>
          </g>
        ))}
        {[0, 2, 4, 6, 8, 10, 12, 14].map((v) => (
          <text key={v} x={X(v)} y={H - PAD.b + 16} textAnchor="middle" className="aa-tick">
            {v}
          </text>
        ))}
        <text x={(PAD.l + W - PAD.r) / 2} y={H - 4} textAnchor="middle" className="aa-axis-label">
          pH
        </text>
        {groups(amino).map((g) => (
          <g key={g.name}>
            <line x1={X(g.pKa)} x2={X(g.pKa)} y1={PAD.t} y2={H - PAD.b} className="aa-pka" />
            <text x={X(g.pKa) + 3} y={PAD.t + 9} className="aa-pka-label">
              {g.pKa.toFixed(2)}
            </text>
          </g>
        ))}
        <path d={path} className="aa-curve" />
        <circle cx={X(pI)} cy={Y(0)} r={5} className="aa-pi" />
        <text x={X(pI)} y={Y(0) + 18} textAnchor="middle" className="aa-pi-label">
          pI {fmt2(pI)}
        </text>
        <line x1={X(pH)} x2={X(pH)} y1={PAD.t} y2={H - PAD.b} className="aa-now" />
        <circle cx={X(pH)} cy={Y(q)} r={5.5} className="aa-now-dot" />
      </svg>
    </figure>
  )
}
