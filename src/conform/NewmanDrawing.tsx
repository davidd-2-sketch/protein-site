/*
  NewmanDrawing.tsx — a Newman projection: looking straight down a C–C bond.
  The front carbon is the point where its three bonds meet; the back carbon is the circle,
  with its bonds starting at the circle's edge. Angles are measured clockwise from straight up.
  (Exactly eclipsed bonds would hide each other, so, as in textbooks, back bonds within a few
  degrees of a front bond are drawn nudged slightly aside.)
*/
import './ConformDrawings.css'

export interface NewmanGroup {
  angle: number
  label: string
}

const S = 200
const C = S / 2
const R = 34
const L = 66

function Bond({ angle, from, to, cls }: { angle: number; from: number; to: number; cls: string }) {
  const a = (angle * Math.PI) / 180
  return <line className={cls} x1={C + from * Math.sin(a)} y1={C - from * Math.cos(a)} x2={C + to * Math.sin(a)} y2={C - to * Math.cos(a)} />
}

function Label({ angle, text, cls, far }: { angle: number; text: string; cls: string; far?: boolean }) {
  const a = (angle * Math.PI) / 180
  const d = L + (far ? 30 : 14)
  return (
    <text className={cls} x={C + d * Math.sin(a)} y={C - d * Math.cos(a)} textAnchor="middle" dominantBaseline="central">
      {text}
    </text>
  )
}

export default function NewmanDrawing({ front, back, title }: { front: NewmanGroup[]; back: NewmanGroup[]; title: string }) {
  const nudge = (a: number) => (front.some((f) => Math.abs(((f.angle - a + 540) % 360) - 180) < 7) ? a + 13 : a)
  return (
    <figure className="newman">
      <figcaption className="conf-card-title">{title}</figcaption>
      <svg viewBox={`0 0 ${S} ${S}`} role="img" aria-label={`Newman projection. Front carbon: ${front.map((g) => g.label).join(', ')}. Back carbon: ${back.map((g) => g.label).join(', ')}.`}>
        {back.map((g, i) => (
          <g key={`b${i}`}>
            <Bond angle={nudge(g.angle)} from={R} to={L} cls="nm-bond is-back" />
            <Label angle={nudge(g.angle)} far={nudge(g.angle) !== g.angle} text={g.label} cls={`nm-label is-back ${g.label === 'H' ? 'is-h' : ''}`} />
          </g>
        ))}
        <circle className="nm-circle" cx={C} cy={C} r={R} />
        {front.map((g, i) => (
          <g key={`f${i}`}>
            <Bond angle={g.angle} from={0} to={L} cls="nm-bond is-front" />
            <Label angle={g.angle} text={g.label} cls={`nm-label is-front ${g.label === 'H' ? 'is-h' : ''}`} />
          </g>
        ))}
        <circle className="nm-dot" cx={C} cy={C} r={3} />
      </svg>
      <p className="conf-key">
        <span className="nm-key is-front" /> front carbon <span className="nm-key is-back" /> back carbon
      </p>
    </figure>
  )
}
