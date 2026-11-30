import { describe, expect, it } from 'vitest'
import { E2, e2Configuration } from '../src/reactions/e2Geometry'
import { E1 } from '../src/reactions/e1Geometry'
import { REACTIONS } from '../src/reactions/reactions'
import type { Mechanism } from '../src/reactions/mechanism'

type V = [number, number, number]
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const len = (a: V) => Math.hypot(...a)
const at = (m: Mechanism, s: number) => Object.fromEntries(m.atoms(s).map((a) => [a.id, a.position as V]))
function dihedral(p: Record<string, V>, a: string, b: string, c: string, d: string) {
  const b1 = sub(p[b], p[a])
  const b2 = sub(p[c], p[b])
  const b3 = sub(p[d], p[c])
  const n1 = cross(b1, b2)
  const n2 = cross(b2, b3)
  const m1 = cross(n1, b2.map((x) => x / len(b2)) as V)
  return (Math.atan2(dot(m1, n2), dot(n1, n2)) * 180) / Math.PI
}

function noClashes(m: Mechanism) {
  for (let i = 0; i <= 40; i++) {
    const s = i / 40
    const atoms = m.atoms(s)
    const bonded = new Set(m.bonds(s).filter((b) => b.order > 0.05).flatMap((b) => [`${b.a}|${b.b}`, `${b.b}|${b.a}`]))
    // Atoms sharing a bonded neighbor (1,3 pairs) can be closer; keep a sensible floor for all pairs.
    for (let x = 0; x < atoms.length; x++)
      for (let y = x + 1; y < atoms.length; y++) {
        if (bonded.has(`${atoms[x].id}|${atoms[y].id}`)) continue
        expect(len(sub(atoms[x].position as V, atoms[y].position as V)), `${atoms[x].id}–${atoms[y].id} at s=${s}`).toBeGreaterThan(0.95)
      }
  }
}

describe('E2 animation', () => {
  it('starts with the β-H and Br anti-periplanar (180°)', () => {
    expect(Math.abs(dihedral(at(E2, 0), 'Br', 'C2', 'C3', 'Ha'))).toBeCloseTo(180, 3)
  })
  it('starts from (S)-2-bromobutane and loses the stereocenter once Br leaves', () => {
    expect(e2Configuration(E2.atoms(0), 0)).toBe('S')
    expect(e2Configuration(E2.atoms(1), 1)).toBeNull()
  })
  it('ends as flat trans-2-butene (CH₃ groups on opposite sides, C=C 1.34 Å)', () => {
    const p = at(E2, 1)
    expect(Math.abs(dihedral(p, 'C1', 'C2', 'C3', 'C4'))).toBeCloseTo(180, 3)
    expect(Math.abs(dihedral(p, 'H2', 'C2', 'C3', 'Hb'))).toBeCloseTo(180, 3)
    expect(len(sub(p.C3, p.C2))).toBeCloseTo(1.34, 2)
    const bond = E2.bonds(1).find((b) => b.a === 'C2' && b.b === 'C3')!
    expect(bond.pi).toBeCloseTo(1, 6)
  })
  it('no atoms crash into each other along the whole path', () => noClashes(E2))
})

describe('E1 animation', () => {
  it('the carbocation is flat, and the H that leaves lines up with the empty p orbital', () => {
    const p = at(E1, 0.45)
    // carbon groups in the y–z plane (x ≈ 0)
    for (const id of ['C1', 'C3', 'C4']) expect(Math.abs(p[id][0])).toBeLessThan(0.05)
    // the C1–Ha bond is mostly along x (the p orbital's axis)
    const ch = sub(p.Ha, p.C1)
    expect(Math.abs(ch[0]) / len(ch)).toBeGreaterThan(0.9)
  })
  it('ends as flat 2-methylpropene (=CH₂ hydrogens in the plane, C=C 1.34 Å)', () => {
    const p = at(E1, 1)
    for (const id of ['C1', 'C3', 'C4', 'Hc', 'Hd']) expect(Math.abs(p[id][0])).toBeLessThan(0.05)
    expect(len(sub(p.C1, p.C2))).toBeCloseTo(1.34, 2)
  })
  it('no atoms crash into each other along the whole path', () => noClashes(E1))
})

describe('reaction definitions', () => {
  it('every reaction has matching steps, stops and in-range checkpoints', () => {
    for (const d of Object.values(REACTIONS)) {
      expect(d.stepStops.length).toBe(d.steps.length)
      for (const c of d.checkpoints) {
        expect(c.at).toBeGreaterThan(0)
        expect(c.at).toBeLessThan(1)
        expect(c.quiz.answer).toBeLessThan(c.quiz.choices.length)
      }
    }
  })
})
