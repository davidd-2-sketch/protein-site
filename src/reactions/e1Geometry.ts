/*
  e1Geometry.ts — atom positions for the E1 reaction of tert-butyl bromide (2-bromo-2-methyl-
  propane) in water, with heat:

      step 1 (slow):  (CH₃)₃C–Br → (CH₃)₃C⁺ + Br⁻          same first step as SN1
      step 2:         (CH₃)₃C⁺ + H₂O → (CH₃)₂C=CH₂ + H₃O⁺   water removes a neighboring H

  The carbocation is flat (its empty p orbital points along x). Water takes the C–H hydrogen
  that lines up with that p orbital, so the C–H electrons can slide in to make the π bond.
  In reality SN1 and E1 share this carbocation and happen together (heat shifts the balance
  toward elimination only somewhat); this animation follows the E1 path.

  FRAME: the central carbon at the origin; bromine starts along +x; the carbocation (and the
  alkene) lie in the y–z plane. HONESTY: standard bond lengths and angles at the start and end;
  the path between is a teaching model. Distances in ångströms.
*/
import { energyCurve, pos, v, type ArrowSpec, type Mechanism } from './mechanism'
import { tetra } from './e2Geometry'
import { smoothstep, type ReactionAtom, type ReactionBond, type Vec } from './sn2Geometry'

const L = { CC: 1.53, CCd: 1.34, CH: 1.09, CBr: 1.97, OH: 0.97 }
const X: Vec = [1, 0, 0]
const deg = (d: number) => (d * Math.PI) / 180
const umbrellaDir = (alphaDeg: number, phiDeg: number): Vec => [Math.cos(deg(alphaDeg)), Math.sin(deg(alphaDeg)) * Math.cos(deg(phiDeg)), Math.sin(deg(alphaDeg)) * Math.sin(deg(phiDeg))]

/** Tetrahedral → flat as bromide leaves; stays flat (sp²) in the alkene. */
const alpha = (s: number) => 109.47 + (90 - 109.47) * smoothstep(0.12, 0.38, s)
/** The second step: H removed, C=C forms, the CH₂ flattens. */
const elim = (s: number) => smoothstep(0.52, 0.7, s)
const transfer = (s: number) => smoothstep(0.52, 0.66, s)

export function e1Atoms(s: number): ReactionAtom[] {
  const atoms: ReactionAtom[] = []
  const put = (id: string, element: ReactionAtom['element'], position: Vec) => atoms.push({ id, element, position })
  const a = alpha(s)
  const e = elim(s)
  put('C2', 'C', [0, 0, 0])

  // C1: the methyl that becomes =CH₂ (pointing up, +y). Its H "Ha" lines up with the empty
  // p orbital (−x), the side away from where bromide left.
  const b1 = umbrellaDir(a, 0)
  const C1 = v.scale(b1, L.CC + (L.CCd - L.CC) * e)
  put('C1', 'C', C1)
  const h = tetra(b1, X, 90) // [Ha, Hc, Hd]
  // In the alkene, C1's two H atoms lie flat in the y–z plane, 120° from the C=C bond.
  const flatH = (sign: number): Vec => v.norm(v.add(v.scale(b1, 0.5), [0, 0, sign * 0.866]))
  put('Hc', 'H', v.add(C1, v.scale(v.norm(v.lerp(h[1], flatH(1), e)), L.CH)))
  put('Hd', 'H', v.add(C1, v.scale(v.norm(v.lerp(h[2], flatH(-1), e)), L.CH)))

  // The other two methyls.
  for (const [id, phi] of [['C3', 120], ['C4', 240]] as const) {
    const b = umbrellaDir(a, phi)
    const c = v.scale(b, L.CC)
    put(id, 'C', c)
    tetra(b, X, 60).forEach((d, i) => put(`${id}h${i}`, 'H', v.add(c, v.scale(d, L.CH))))
  }

  // Bromide leaves along +x, then drifts away.
  put('Br', 'Br', v.scale(X, L.CBr + 3.0 * smoothstep(0.12, 0.38, s) + 1.6 * smoothstep(0.5, 1, s)))

  // Water comes in along Ha's direction, takes it, and leaves as H₃O⁺.
  const dHa = h[0]
  const dO = 5.6 + (L.CH + L.OH + 0.05 - 5.6) * smoothstep(0.38, 0.6, s) + 2.8 * smoothstep(0.74, 1, s)
  const O = v.add(C1, v.scale(dHa, dO))
  put('O', 'O', O)
  const tr = transfer(s)
  put('Ha', 'H', v.lerp(v.add(C1, v.scale(dHa, L.CH)), v.add(O, v.scale(dHa, -L.OH)), tr))
  // Water's own hydrogens point away from carbon (≈104° apart).
  const w = v.norm(v.cross(dHa, [0, 0, 1]))
  for (const [id, sign] of [['Hw1', 1], ['Hw2', -1]] as const) put(id, 'H', v.add(O, v.scale(v.norm(v.add(v.scale(dHa, Math.cos(deg(52))), v.scale(w, sign * Math.sin(deg(52))))), L.OH)))
  return atoms
}

export function e1Bonds(s: number): ReactionBond[] {
  const fixed: [string, string][] = [
    ['C2', 'C3'], ['C2', 'C4'], ['C1', 'Hc'], ['C1', 'Hd'],
    ['C3', 'C3h0'], ['C3', 'C3h1'], ['C3', 'C3h2'], ['C4', 'C4h0'], ['C4', 'C4h1'], ['C4', 'C4h2'],
    ['O', 'Hw1'], ['O', 'Hw2'],
  ]
  const tr = transfer(s)
  return [
    ...fixed.map(([a, b]) => ({ a, b, order: 1 })),
    { a: 'C2', b: 'C1', order: 1, pi: smoothstep(0.54, 0.7, s), piSide: [0, 0, 1] },
    { a: 'C2', b: 'Br', order: 1 - smoothstep(0.12, 0.36, s) },
    { a: 'C1', b: 'Ha', order: 1 - tr },
    { a: 'O', b: 'Ha', order: tr },
  ]
}

function e1Arrows(s: number, atoms: ReactionAtom[]): ArrowSpec[] {
  const C2 = pos(atoms, 'C2')
  const C1 = pos(atoms, 'C1')
  const Br = pos(atoms, 'Br')
  const O = pos(atoms, 'O')
  const Ha = pos(atoms, 'Ha')
  const window = (a: number, b: number, c: number, d: number) => smoothstep(a, b, s) * (1 - smoothstep(c, d, s))
  const step2 = window(0.44, 0.5, 0.66, 0.72)
  const travel2 = smoothstep(0.52, 0.66, s)
  return [
    // 1: the C–Br bond's electrons go to bromine (slow step).
    { tail: v.lerp(C2, Br, 0.5), tip: v.add(Br, [-0.1, 0.45, 0]), bow: 0.55, opacity: window(0.03, 0.08, 0.3, 0.38), travel: smoothstep(0.12, 0.34, s) },
    // 2: a lone pair on water takes the proton…
    { tail: v.add(O, v.scale(v.norm(v.sub(Ha, O)), 0.4)), tip: Ha, bow: 0.45, opacity: step2, travel: travel2 },
    // 3: …and the C–H bond's electrons become the π bond.
    { tail: v.lerp(C1, Ha, 0.45), tip: v.add(v.lerp(C2, C1, 0.5), [-0.12, 0, 0]), bow: 0.45, opacity: step2, travel: travel2 },
  ]
}

export const E1: Mechanism = {
  atoms: e1Atoms,
  bonds: e1Bonds,
  arrows: e1Arrows,
  extent: { halfW: 6.2, halfH: 4.4 },
  // Seen from the front-left, so the flat carbocation and the new C=C aren't edge-on.
  view: [-9, 5, 16],
}

/** Two steps: the first (carbocation formation) is the slow, rate-determining one (schematic). */
export const e1Energy = energyCurve([
  [0, 0],
  [0.24, 1],
  [0.43, 0.52],
  [0.59, 0.68],
  [1, 0.12],
])
