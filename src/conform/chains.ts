/*
  chains.ts — open-chain molecules whose C–C bond can be turned, and their energy curves.

  The energy at each staggered and eclipsed angle is ADDED UP from the verified textbook
  strain increments (energy.ts): every pair of front/back groups that eclipse costs
  H↔H 4.0, H↔CH₃ 6.0 or CH₃↔CH₃ 11 kJ/mol, and every CH₃↔CH₃ pair 60° apart (gauche)
  costs 3.8 kJ/mol. ("CH₃" here means any carbon group, as in textbook exercises.)
  So propane's barrier comes out 14 kJ/mol and butane's 3.8 / 16 / 19 kJ/mol, as in textbooks.
  Between the six key angles the curve is a smooth Fourier series through them (schematic).
*/
import { neighborsOf } from '../stereo/cip'
import { fromSmiles, type SMolecule, type Vec3 } from '../stereo/smiles'
import { v3 } from './chair'
import { INCREMENTS } from './energy'

export type Chain = 'ethane' | 'propane' | 'butane' | 'mebutane' | 'dmb23' | 'dmb22'

export interface ChainSpec {
  id: Chain
  name: string
  /** Which bond we look down, e.g. "C2–C3". */
  bond: string
  smiles: string
  front: number
  back: number
}

export const CHAINS: Record<Chain, ChainSpec> = {
  ethane: { id: 'ethane', name: 'Ethane', bond: 'C1–C2', smiles: 'CC', front: 0, back: 1 },
  propane: { id: 'propane', name: 'Propane', bond: 'C1–C2', smiles: 'CCC', front: 1, back: 0 },
  butane: { id: 'butane', name: 'Butane', bond: 'C2–C3', smiles: 'CCCC', front: 1, back: 2 },
  mebutane: { id: 'mebutane', name: '2-Methylbutane', bond: 'C2–C3', smiles: 'CC(C)CC', front: 1, back: 3 },
  dmb23: { id: 'dmb23', name: '2,3-Dimethylbutane', bond: 'C2–C3', smiles: 'CC(C)C(C)C', front: 1, back: 3 },
  dmb22: { id: 'dmb22', name: '2,2-Dimethylbutane', bond: 'C2–C3', smiles: 'CC(C)(C)CC', front: 1, back: 4 },
}

const models = new Map<Chain, SMolecule>()
export function chainModel(chain: Chain) {
  let m = models.get(chain)
  if (!m) models.set(chain, (m = fromSmiles(CHAINS[chain].smiles)))
  return m
}

/** Groups on a carbon other than its partner: carbons first (so a CH₃ is the reference). */
const groups = (m: SMolecule, atom: number, other: number) =>
  neighborsOf(m, atom)
    .filter((k) => k !== other)
    .sort((a, b) => Number(m.atoms[a].el === 'H') - Number(m.atoms[b].el === 'H'))

/** The dihedral that φ measures: front reference group – front C – back C – back reference group. */
export function chainRef(chain: Chain): [number, number, number, number] {
  const c = CHAINS[chain]
  const m = chainModel(chain)
  return [groups(m, c.front, c.back)[0], c.front, c.back, groups(m, c.back, c.front)[0]]
}

export function dihedralDeg(p: Vec3[], a: number, b: number, c: number, d: number) {
  const b1 = v3.sub(p[b], p[a])
  const b2 = v3.sub(p[c], p[b])
  const b3 = v3.sub(p[d], p[c])
  const n1 = v3.cross(b1, b2)
  const n2 = v3.cross(b2, b3)
  const m1 = v3.cross(n1, v3.norm(b2))
  return (Math.atan2(v3.dot(m1, n2), v3.dot(n1, n2)) * 180) / Math.PI
}

function rotateAbout(p: Vec3, origin: Vec3, axis: Vec3, ang: number): Vec3 {
  const v = v3.sub(p, origin)
  const c = Math.cos(ang)
  const s = Math.sin(ang)
  return v3.add(origin, v3.add(v3.add(v3.mul(v, c), v3.mul(v3.cross(axis, v), s)), v3.mul(axis, v3.dot(axis, v) * (1 - c))))
}

/** The chain's atoms with the bond turned so the reference dihedral is φ (degrees). */
export function chainPositions(chain: Chain, phi: number): Vec3[] {
  const c = CHAINS[chain]
  const m = chainModel(chain)
  const pos = m.atoms.map((a) => a.pos)
  const now = dihedralDeg(pos, ...chainRef(chain))
  const axis = v3.norm(v3.sub(pos[c.back], pos[c.front]))
  const side = new Set([c.back])
  const stack = [c.back]
  while (stack.length) {
    const i = stack.pop()!
    for (const k of neighborsOf(m, i)) {
      if (k === c.front || side.has(k)) continue
      side.add(k)
      stack.push(k)
    }
  }
  // Turning the back carbon's groups by +θ about front→back lowers the dihedral by θ.
  const ang = (-(phi - now) * Math.PI) / 180
  return pos.map((p, i) => (side.has(i) && i !== c.back ? rotateAbout(p, pos[c.back], axis, ang) : p))
}

/** Newman angles (degrees, clockwise from the front reference group) of front and back groups. */
export function newmanAngles(chain: Chain, phi: number) {
  const c = CHAINS[chain]
  const m = chainModel(chain)
  const pos = chainPositions(chain, phi)
  const axis = v3.norm(v3.sub(pos[c.back], pos[c.front]))
  const refAtom = groups(m, c.front, c.back)[0]
  let up = v3.sub(pos[refAtom], pos[c.front])
  up = v3.norm(v3.sub(up, v3.mul(axis, v3.dot(up, axis))))
  const right = v3.cross(axis, up)
  const ang = (from: number, to: number) => {
    const d = v3.sub(pos[to], pos[from])
    return ((Math.atan2(v3.dot(d, right), v3.dot(d, up)) * 180) / Math.PI + 360) % 360
  }
  const list = (atom: number, other: number) => groups(m, atom, other).map((k) => ({ atom: k, angle: ang(atom, k), carbon: m.atoms[k].el !== 'H' }))
  return { front: list(c.front, c.back), back: list(c.back, c.front) }
}

const sep = (a: number, b: number) => {
  const d = Math.abs(a - b) % 360
  return d > 180 ? 360 - d : d
}

/** Strain at one of the six key angles, added up from textbook increments. */
export function keyEnergy(chain: Chain, phi: number) {
  const { front, back } = newmanAngles(chain, phi)
  let e = 0
  for (const f of front)
    for (const b of back) {
      const d = sep(f.angle, b.angle)
      if (d < 10) e += f.carbon && b.carbon ? INCREMENTS.meMeEclipsed : f.carbon || b.carbon ? INCREMENTS.hMeEclipsed : INCREMENTS.hhEclipsed
      else if (Math.abs(d - 60) < 10 && f.carbon && b.carbon) e += INCREMENTS.meMeGauche
    }
  return e
}

/** The six key angles (0°, 60°, … 300°) with energies and names. */
export function keyPoints(chain: Chain) {
  // "Anti" and "gauche" describe two groups, one on each carbon, as in butane. With more carbon
  // groups (e.g. 2,3-dimethylbutane) textbooks just say staggered or eclipsed.
  const refsCarbon = (() => {
    const { front, back } = newmanAngles(chain, 0)
    return front.filter((g) => g.carbon).length === 1 && back.filter((g) => g.carbon).length === 1
  })()
  return [0, 60, 120, 180, 240, 300].map((phi) => {
    const e = keyEnergy(chain, phi)
    const eclipsed = phi % 120 === 0
    const name = eclipsed ? (refsCarbon && phi === 0 ? 'Fully eclipsed' : 'Eclipsed') : refsCarbon ? (phi === 180 ? 'Anti' : 'Gauche') : 'Staggered'
    return { phi, e, name }
  })
}

/** Fourier series through the six key energies (cos 1–3, sin 1–2). */
const coeffs = new Map<Chain, number[]>()
function coefficients(chain: Chain) {
  let c = coeffs.get(chain)
  if (c) return c
  const pts = keyPoints(chain)
  const N = 6
  const a = (k: number) => (2 / N) * pts.reduce((s, p) => s + p.e * Math.cos((k * p.phi * Math.PI) / 180), 0)
  const b = (k: number) => (2 / N) * pts.reduce((s, p) => s + p.e * Math.sin((k * p.phi * Math.PI) / 180), 0)
  c = [a(0) / 2, a(1), b(1), a(2), b(2), a(3) / 2]
  coeffs.set(chain, c)
  return c
}

/** Energy (kJ/mol) at dihedral φ (degrees), relative to the most stable conformation. */
export function torsionEnergy(chain: Chain, phiDeg: number) {
  const [a0, a1, b1, a2, b2, a3] = coefficients(chain)
  const p = (phiDeg * Math.PI) / 180
  const raw = a0 + a1 * Math.cos(p) + b1 * Math.sin(p) + a2 * Math.cos(2 * p) + b2 * Math.sin(2 * p) + a3 * Math.cos(3 * p)
  return raw - Math.min(...keyPoints(chain).map((k) => k.e))
}

/** The name of the conformation nearest φ (within 20°), or null between named ones. */
export function conformationName(chain: Chain, phiDeg: number): string | null {
  const phi = ((phiDeg % 360) + 360) % 360
  const hit = keyPoints(chain).find((k) => sep(k.phi, phi) < 20)
  return hit?.name ?? null
}

/** Highest minus lowest key energy: the barrier to full rotation. */
export const barrier = (chain: Chain) => {
  const es = keyPoints(chain).map((k) => k.e)
  return Math.max(...es) - Math.min(...es)
}
