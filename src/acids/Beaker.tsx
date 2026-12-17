/*
  Beaker.tsx — a simple picture of 100 acid molecules in water: how many have given up their H⁺,
  and where the solution sits on the pH scale. The share and the pH are calculated from the pKa
  (src/acids/data.ts); the drawing itself is a cartoon, so it is labeled Illustrative.
*/
import { useMemo } from 'react'
import { type Acid, shareText, solution, splitOf100 } from './data'

const W = 230
const H = 150
/** A fixed shuffled order, so raising the share adds split molecules without moving the others. */
const ORDER = (() => {
  const idx = Array.from({ length: 100 }, (_, i) => i)
  let seed = 7
  for (let i = idx.length - 1; i > 0; i--) {
    seed = (seed * 16807) % 2147483647
    const j = seed % (i + 1)
    ;[idx[i], idx[j]] = [idx[j], idx[i]]
  }
  return idx
})()
const SPOTS = Array.from({ length: 100 }, (_, i) => {
  const r = Math.floor(i / 10)
  const c = i % 10
  // A little wobble so it looks like a liquid, not a grid.
  const jx = Math.sin(i * 12.9898) * 3
  const jy = Math.cos(i * 78.233) * 3
  return { x: 28 + c * 19.5 + jx + (r % 2) * 4, y: 34 + r * 10.6 + jy }
})

export const CONCENTRATIONS = [0.1, 0.01, 0.001]

export default function Beaker({ acid, conc, compact = false }: { acid: Acid; conc: number; compact?: boolean }) {
  const s = useMemo(() => solution(acid, conc), [acid, conc])
  const n = splitOf100(s.split)
  const split = new Set(ORDER.slice(0, n))
  const pHpos = Math.min(14, Math.max(0, s.pH)) / 14
  return (
    <figure className={`ab-beaker ${compact ? 'is-compact' : ''}`}>
      <figcaption className="ab-beaker-head">
        <span>
          {conc} M {acid.formula} in water
        </span>
        <span className="tag tag-illustrative">Illustrative</span>
      </figcaption>
      <div className="ab-beaker-body">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`A beaker of ${acid.name}: ${shareText(s.split)} molecules have given up their H⁺. pH ${s.pH.toFixed(1)}.`}>
          <path d={`M14 14 L18 ${H - 8} Q18 ${H - 2} 26 ${H - 2} L${W - 26} ${H - 2} Q${W - 18} ${H - 2} ${W - 18} ${H - 8} L${W - 14} 14`} className="ab-glass" />
          <path d={`M17 26 L${W - 17} 26 L${W - 19} ${H - 8} Q${W - 19} ${H - 4} ${W - 26} ${H - 4} L26 ${H - 4} Q19 ${H - 4} 19 ${H - 8} Z`} className="ab-water" />
          {SPOTS.map((p, i) =>
            split.has(i) ? (
              <g key={i}>
                <circle cx={p.x - 3} cy={p.y} r={3.8} className="ab-minus" />
                <circle cx={p.x + 4.5} cy={p.y - 1} r={3.2} className="ab-hydronium" />
              </g>
            ) : (
              <g key={i}>
                <circle cx={p.x} cy={p.y} r={3.3} className="ab-whole" />
                <circle cx={p.x + 3} cy={p.y - 2.4} r={1.5} className="ab-h" />
              </g>
            ),
          )}
        </svg>
        <div className="ab-readout">
          <p className="ab-share">
            <strong>{n === 0 ? 'None' : n === 100 ? 'All 100' : `${n} of 100`}</strong> gave up H⁺
          </p>
          {/* Only when the drawing has to round (e.g. ethanol: 0 drawn, but a few in a million). */}
          {shareText(s.split) !== (n === 100 ? 'all of them' : `about ${n} in 100`) && <p className="ab-share-sub">Real solution: {shareText(s.split)}</p>}
          <div className="ab-scale" aria-hidden="true">
            <div className="ab-scale-bar" />
            <div className="ab-scale-mark" style={{ left: `${pHpos * 100}%` }} />
            <div className="ab-scale-ends">
              <span>0</span>
              <span>7</span>
              <span>14</span>
            </div>
          </div>
          <p className="ab-ph">
            pH <strong className="mono">{s.pH.toFixed(1)}</strong>
          </p>
        </div>
      </div>
      {!compact && (
        <ul className="ab-key" aria-label="Key">
          <li>
            <span className="ab-dot is-whole" /> still whole
          </li>
          <li>
            <span className="ab-dot is-minus" /> lost its H⁺ (−)
          </li>
          <li>
            <span className="ab-dot is-hydronium" /> H₃O⁺ (+)
          </li>
        </ul>
      )}
    </figure>
  )
}
