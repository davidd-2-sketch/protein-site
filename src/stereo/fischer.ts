/*
  fischer.ts — Fischer projections and group names, worked out from the 3D model.

  In a Fischer projection the carbon chain runs top to bottom (most oxidized carbon on top).
  At every stereocenter the vertical bonds point AWAY from you and the horizontal bonds point
  TOWARD you. So for each center we only need: which of its two side groups is on the right?
  We get that from the 3D model's handedness (a triple product), not from a rule of thumb.
*/
import { neighborsOf } from './cip'
import { triple, vec, type SMolecule } from './smiles'

const SUB = '₀₁₂₃₄₅₆₇₈₉'
const sub = (n: number) => (n <= 1 ? '' : String(n).split('').map((d) => SUB[Number(d)]).join(''))

/**
 * A short condensed formula for the group attached to `center` through atom `n`, the way
 * textbooks write substituents: OH, CH₃, CH₂CH₃, CH(CH₃)₂, COOH, CHO, CONH₂, CH(OH)COOH,
 * CH₂CH₂SCH₃… Very long chains end in "…".
 */
export function groupName(m: SMolecule, center: number, n: number, depth = 0): string {
  const el = m.atoms[n].el
  const order = (k: number) => m.bonds.find((b) => (b[0] === n && b[1] === k) || (b[1] === n && b[0] === k))![2]
  const nb = neighborsOf(m, n).filter((k) => k !== center)
  const hs = nb.filter((k) => m.atoms[k].el === 'H').length
  const H = hs ? `H${sub(hs)}` : ''
  const heavy = nb.filter((k) => m.atoms[k].el !== 'H')
  if (el === 'H') return 'H'
  if (depth > 5) return '…'
  const child = (k: number) => (order(k) === 2 ? '=' : '') + groupName(m, n, k, depth + 1)
  if (el !== 'C') {
    // O, N, S and halogens: the atom, its hydrogens, then whatever continues (e.g. SCH₃, N=C(NH₂)NH₂).
    return `${el}${H}${heavy.map(child).join('')}`
  }
  const dblO = heavy.find((k) => m.atoms[k].el === 'O' && order(k) === 2)
  const others = heavy.filter((k) => k !== dblO)
  if (dblO !== undefined) {
    // Carbonyl groups by name.
    const rest = others.map((k) => groupName(m, n, k, depth + 1))
    if (rest.length === 1 && rest[0] === 'OH') return 'COOH'
    if (rest.length === 1 && rest[0] === 'NH₂') return 'CONH₂'
    if (rest.length === 0 && hs === 1) return 'CHO'
    return `C${H}O${rest.join('')}`
  }
  // A plain or substituted carbon: its H, side groups in brackets, and the chain it continues into.
  const hetero = others.filter((k) => m.atoms[k].el !== 'C')
  const carbons = others.filter((k) => m.atoms[k].el === 'C')
  // Shorter branches go in brackets; the longest one continues the chain.
  const names = carbons.map(child).sort((a, b) => a.length - b.length)
  if (!carbons.length && hetero.length === 1) return `C${H}${child(hetero[0])}`
  let out = `C${H}${hetero.map((k) => `(${child(k)})`).join('')}`
  if (names.length >= 2 && names.every((x) => x === names[0])) return `${out}(${names[0]})${sub(names.length)}`
  names.slice(0, -1).forEach((x) => (out += `(${x})`))
  return out + (names[names.length - 1] ?? '')
}

export interface FischerRow {
  /** The stereocenter (or chain carbon) on this row. */
  atom: number
  left: string
  right: string
  /** True if this row's carbon is a stereocenter (drawn as a crossing). */
  stereo: boolean
  /** A ketone carbon in the chain, drawn as C=O. */
  carbonyl?: boolean
}

export interface Fischer {
  top: string
  rows: FischerRow[]
  bottom: string
}

/**
 * Build a Fischer projection for a chain of heavy atoms, listed TOP to BOTTOM
 * (top and bottom end groups included, e.g. [C1, C2, C3] for glyceraldehyde).
 */
export function fischer(m: SMolecule, chain: number[], isStereo: (atom: number) => boolean): Fischer {
  const rows: FischerRow[] = []
  for (let k = 1; k < chain.length - 1; k++) {
    const c = chain[k]
    const up = chain[k - 1]
    const down = chain[k + 1]
    const sides = neighborsOf(m, c).filter((n) => n !== up && n !== down)
    const rel = (i: number) => vec.sub(m.atoms[i].pos, m.atoms[c].pos)
    // With "up" and "down" going back and the sides coming forward, a side group X is on the
    // RIGHT exactly when triple(up, down, X) < 0.
    const [x, y] = sides
    if (y === undefined) {
      // A C=O in the chain (a ketose's C2): drawn as "C=O" with no cross.
      rows.push({ atom: c, left: '', right: '', stereo: false, carbonyl: true })
      continue
    }
    const xRight = triple(rel(up), rel(down), rel(x)) < 0
    rows.push({ atom: c, left: groupName(m, c, xRight ? y : x), right: groupName(m, c, xRight ? x : y), stereo: isStereo(c) })
  }
  return { top: groupName(m, chain[1], chain[0]), rows, bottom: groupName(m, chain[chain.length - 2], chain[chain.length - 1]) }
}
