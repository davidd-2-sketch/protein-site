/*
  e2Geometry.ts — atom positions for the E2 reaction of (S)-2-bromobutane with ethoxide (heat):

      CH₃CH₂O⁻ + CH₃–CHBr–CH₂–CH₃ → CH₃–CH=CH–CH₃ (trans-2-butene) + CH₃CH₂OH + Br⁻

  One step (concerted): the base pulls off a β-hydrogen while the C=C π bond forms and
  bromide leaves. The β-hydrogen and bromine start ANTI-PERIPLANAR: on opposite sides of the
  C2–C3 bond, in one plane (dihedral 180°). The conformation shown puts the two CH₃ groups so
  they end up on opposite sides of the double bond: trans-2-butene, the main product
  (with ethoxide, mostly 2-butene over 1-butene, and trans over cis; MSU Virtual Textbook).

  FRAME: C2 (the carbon holding Br) at the origin, C3 along +x. Br points down (−y), the
  β-hydrogen up (+y): anti. The alkene ends flat in the x–z plane.
  HONESTY: start and end shapes use standard bond lengths and angles; the path between is a
  teaching model. Distances in ångströms.
*/
import { BULGE, energyCurve, pos, v, type ArrowSpec, type Mechanism } from './mechanism'
import { smoothstep, type ReactionAtom, type ReactionBond, type Vec } from './sn2Geometry'

const L = { CC: 1.53, CCd: 1.34, CH: 1.09, CBr: 1.97, CO: 1.43, OH: 0.97 }
const T = 1 / 3
const S = Math.sqrt(8) / 3 // 0.943
const Q = Math.sqrt(2 / 3) // 0.816

/** The three tetrahedral directions around bond direction b (each 109.47° from −b). */
export function tetra(b: Vec, ref: Vec, turnDeg = 0): Vec[] {
  const e1 = v.norm(v.cross(b, ref))
  const e2 = v.cross(b, e1)
  return [0, 120, 240].map((a) => {
    const t = ((a + turnDeg) * Math.PI) / 180
    return v.norm(v.add(v.scale(b, T), v.add(v.scale(e1, S * Math.cos(t)), v.scale(e2, S * Math.sin(t)))))
  })
}

const mix = (a: Vec, b: Vec, t: number) => v.norm(v.lerp(a, b, t))

/* Directions at the start (tetrahedral, anti-periplanar H and Br) and end (flat alkene). */
const DIR = {
  // on C2
  Br: [-T, -S, 0] as Vec,
  C1: { from: [-T, S / 2, Q] as Vec, to: [-0.5, 0, Math.sqrt(3) / 2] as Vec },
  H2: { from: [-T, S / 2, -Q] as Vec, to: [-0.5, 0, -Math.sqrt(3) / 2] as Vec },
  // on C3
  Ha: [T, S, 0] as Vec, // the β-hydrogen the base removes (anti to Br)
  C4: { from: [T, -S / 2, -Q] as Vec, to: [0.5, 0, -Math.sqrt(3) / 2] as Vec },
  Hb: { from: [T, -S / 2, Q] as Vec, to: [0.5, 0, Math.sqrt(3) / 2] as Vec },
}

/** How far the concerted step has gone (bonds change, groups flatten). */
const flat = (s: number) => smoothstep(0.3, 0.62, s)
const transfer = (s: number) => smoothstep(0.32, 0.56, s)

export function e2Atoms(s: number): ReactionAtom[] {
  const atoms: ReactionAtom[] = []
  const put = (id: string, element: ReactionAtom['element'], position: Vec) => atoms.push({ id, element, position })
  const f = flat(s)
  const C2: Vec = [0, 0, 0]
  const C3: Vec = [L.CC + (L.CCd - L.CC) * f, 0, 0]
  put('C2', 'C', C2)
  put('C3', 'C', C3)

  // Methyl groups and the H atoms that stay: they swing from tetrahedral to flat.
  const methyl = (id: string, from: Vec, dir: Vec, back: Vec) => {
    const c = v.add(from, v.scale(dir, L.CC))
    put(id, 'C', c)
    tetra(dir, back, 60).forEach((d, i) => put(`${id}h${i}`, 'H', v.add(c, v.scale(d, L.CH))))
  }
  methyl('C1', C2, mix(DIR.C1.from, DIR.C1.to, f), [1, 0, 0])
  put('H2', 'H', v.add(C2, v.scale(mix(DIR.H2.from, DIR.H2.to, f), L.CH)))
  methyl('C4', C3, mix(DIR.C4.from, DIR.C4.to, f), [1, 0, 0])
  put('Hb', 'H', v.add(C3, v.scale(mix(DIR.Hb.from, DIR.Hb.to, f), L.CH)))

  // Bromine leaves straight down, then drifts away.
  put('Br', 'Br', v.scale(DIR.Br, L.CBr + 2.0 * smoothstep(0.34, 0.66, s) + 0.7 * smoothstep(0.66, 1, s)))

  // Ethoxide's oxygen comes in along the β-hydrogen's direction, takes it, and leaves as ethanol.
  const tr = transfer(s)
  const dO = 4.4 + (L.CH + L.OH + 0.05 - 4.4) * smoothstep(0.1, 0.5, s) + 0.8 * smoothstep(0.66, 1, s)
  const O = v.add(C3, v.scale(DIR.Ha, dO))
  put('O', 'O', O)
  const haOnC = v.add(C3, v.scale(DIR.Ha, L.CH))
  const haOnO = v.add(O, v.scale(DIR.Ha, -L.OH))
  put('Ha', 'H', v.lerp(haOnC, haOnO, tr))
  // Ethoxide's ethyl group trails behind the oxygen (C–O–H angle ≈ 110°).
  const oe = v.norm(v.add(v.scale(DIR.Ha, 0.34), [0, 0, 0.94]))
  const Ce = v.add(O, v.scale(oe, L.CO))
  put('Ce', 'C', Ce)
  const ce = tetra(oe, [1, 0, 0], 0)
  const Cm = v.add(Ce, v.scale(ce[0], L.CC))
  put('Cm', 'C', Cm)
  put('Ceh0', 'H', v.add(Ce, v.scale(ce[1], L.CH)))
  put('Ceh1', 'H', v.add(Ce, v.scale(ce[2], L.CH)))
  tetra(ce[0], oe, 60).forEach((d, i) => put(`Cmh${i}`, 'H', v.add(Cm, v.scale(d, L.CH))))
  return atoms
}

export function e2Bonds(s: number): ReactionBond[] {
  const fixed: [string, string][] = [
    ['C2', 'C1'], ['C2', 'H2'], ['C3', 'C4'], ['C3', 'Hb'],
    ['C1', 'C1h0'], ['C1', 'C1h1'], ['C1', 'C1h2'], ['C4', 'C4h0'], ['C4', 'C4h1'], ['C4', 'C4h2'],
    ['O', 'Ce'], ['Ce', 'Cm'], ['Ce', 'Ceh0'], ['Ce', 'Ceh1'], ['Cm', 'Cmh0'], ['Cm', 'Cmh1'], ['Cm', 'Cmh2'],
  ]
  const tr = transfer(s)
  return [
    ...fixed.map(([a, b]) => ({ a, b, order: 1 })),
    { a: 'C2', b: 'C3', order: 1, pi: smoothstep(0.34, 0.6, s), piSide: [0, 1, 0] },
    { a: 'C2', b: 'Br', order: 1 - smoothstep(0.34, 0.58, s) },
    { a: 'C3', b: 'Ha', order: 1 - tr },
    { a: 'O', b: 'Ha', order: tr },
  ]
}

/** Three arrows, all in the one step: base → H, C–H bond → C=C, C–Br bond → Br. */
function e2Arrows(s: number, atoms: ReactionAtom[]): ArrowSpec[] {
  const C2 = pos(atoms, 'C2')
  const C3 = pos(atoms, 'C3')
  const Br = pos(atoms, 'Br')
  const O = pos(atoms, 'O')
  const Ha = pos(atoms, 'Ha')
  const op = smoothstep(0.14, 0.22, s) * (1 - smoothstep(0.58, 0.66, s))
  const travel = smoothstep(0.32, 0.58, s)
  return [
    { tail: v.add(O, v.scale(v.norm(v.sub(Ha, O)), 0.4)), tip: Ha, bow: 0.5, opacity: op, travel },
    { tail: v.lerp(C3, Ha, 0.45), tip: v.add(v.lerp(C2, C3, 0.5), [0, 0.05, 0]), bow: 0.5, opacity: op, travel },
    { tail: v.lerp(C2, Br, 0.5), tip: v.add(v.add(Br, v.scale(v.norm(v.sub(Br, C2)), -0.1)), v.scale(BULGE, 0.4)), bow: 0.5, opacity: op, travel },
  ]
}

export const E2: Mechanism = {
  atoms: e2Atoms,
  bonds: e2Bonds,
  arrows: e2Arrows,
  extent: { halfW: 5.4, halfH: 5.8 },
}

/** R/S at C2 while it is still a stereocenter: Br > C3 (ethyl) > C1 (methyl) > H. Null once flat. */
export function e2Configuration(atoms: ReactionAtom[], s: number): 'R' | 'S' | null {
  if (smoothstep(0.34, 0.58, s) > 0.5) return null
  const C = pos(atoms, 'C2')
  const a = v.sub(pos(atoms, 'Br'), C)
  const b = v.sub(pos(atoms, 'C3'), C)
  const c = v.sub(pos(atoms, 'C1'), C)
  return v.dot(a, v.cross(b, c)) < 0 ? 'R' : 'S'
}

/** One hump: a concerted, single-step reaction (schematic). */
export const e2Energy = energyCurve([
  [0, 0],
  [0.46, 1],
  [1, -0.3],
])
