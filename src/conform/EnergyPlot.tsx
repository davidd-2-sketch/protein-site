/*
  EnergyPlot.tsx — energy vs dihedral angle for ethane or butane, with a dot at the current angle.
  The textbook values are marked; the curve between them is schematic (see energy.ts).
*/
import { KEY_POINTS, torsionEnergy, type Chain } from './energy'
import './ConformDrawings.css'

const W = 300
const H = 150
const PAD = { l: 34, r: 10, t: 14, b: 28 }
const EMAX = 22

export default function EnergyPlot({ chain, phi }: { chain: Chain; phi: number }) {
  const x = (p: number) => PAD.l + (p / 360) * (W - PAD.l - PAD.r)
  const y = (e: number) => H - PAD.b - (e / EMAX) * (H - PAD.t - PAD.b)
  const pts = Array.from({ length: 121 }, (_, i) => i * 3).map((p) => `${x(p).toFixed(1)},${y(torsionEnergy(chain, p)).toFixed(1)}`)
  const e = torsionEnergy(chain, phi)
  // Each key point, repeated around the circle (e.g. butane's gauche at 60° and 300°).
  const marks = KEY_POINTS[chain].flatMap((k) => (chain === 'ethane' ? [0, 120, 240, 360].map((s) => ({ ...k, phi: k.phi === 0 ? s : (s + 60) % 360 })) : [k, { ...k, phi: 360 - k.phi }]))
  const seen = new Set<number>()
  const uniq = marks.filter((m) => m.phi <= 360 && !seen.has(m.phi) && seen.add(m.phi))
  return (
    <figure className="energy-plot">
      <figcaption className="conf-card-title">
        Energy · <span className="conf-num">{e.toFixed(1)} kJ/mol</span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Energy versus rotation. Now at ${Math.round(phi)} degrees, ${e.toFixed(1)} kilojoules per mole.`}>
        {[0, 10, 20].map((t) => (
          <g key={t}>
            <line className="ep-grid" x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} />
            <text className="ep-tick" x={PAD.l - 6} y={y(t)} textAnchor="end" dominantBaseline="central">
              {t}
            </text>
          </g>
        ))}
        {[0, 60, 120, 180, 240, 300, 360].map((p) => (
          <text key={p} className="ep-tick" x={x(p)} y={H - PAD.b + 14} textAnchor="middle">
            {p}°
          </text>
        ))}
        <polyline className="ep-curve" points={pts.join(' ')} />
        {uniq.map((m) => (
          <circle key={m.phi} className="ep-key" cx={x(m.phi)} cy={y(m.e)} r={2.5} />
        ))}
        <line className="ep-now-line" x1={x(phi)} x2={x(phi)} y1={PAD.t} y2={H - PAD.b} />
        <circle className="ep-now" cx={x(phi)} cy={y(e)} r={5} />
      </svg>
      <p className="conf-key">Dihedral angle {chain === 'butane' ? 'CH₃–C–C–CH₃' : 'H–C–C–H'} · schematic curve through textbook values</p>
    </figure>
  )
}
