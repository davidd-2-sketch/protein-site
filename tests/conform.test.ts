import { describe, expect, it } from 'vitest'
import { axialPenalty, fractionLower } from '../src/conform/energy'
import { barrier, conformationName, keyPoints, torsionEnergy } from '../src/conform/chains'
import { isAxial, ringCarbons, slots, v3 } from '../src/conform/chair'

describe('torsional energy', () => {
  it('passes through the textbook values', () => {
    for (const c of ['ethane', 'butane', 'propane', 'mebutane', 'dmb23', 'dmb22'] as const) {
      const base = Math.min(...keyPoints(c).map((k) => k.e))
      for (const k of keyPoints(c)) expect(torsionEnergy(c, k.phi), `${c} ${k.phi}`).toBeCloseTo(k.e - base, 6)
    }
    expect(torsionEnergy('ethane', 0)).toBeCloseTo(12, 6)
    expect(torsionEnergy('butane', 0)).toBeCloseTo(19, 6)
    expect(torsionEnergy('butane', 120)).toBeCloseTo(16, 6)
    expect(torsionEnergy('butane', 60)).toBeCloseTo(3.8, 6)
  })
  it('anti is the global minimum and fully eclipsed the maximum', () => {
    let min = Infinity
    let max = -Infinity
    for (let p = 0; p < 360; p++) {
      const e = torsionEnergy('butane', p)
      min = Math.min(min, e)
      max = Math.max(max, e)
    }
    expect(min).toBeCloseTo(0, 3)
    expect(max).toBeCloseTo(19, 3)
    // a local minimum near gauche
    expect(torsionEnergy('butane', 60)).toBeLessThan(torsionEnergy('butane', 40))
    expect(torsionEnergy('butane', 60)).toBeLessThan(torsionEnergy('butane', 90))
  })
  it('other chains: textbook barriers from the same increments', () => {
    expect(barrier('propane')).toBeCloseTo(14, 6) // 2 × H↔H + H↔CH₃ (OpenStax §3.7)
    expect(barrier('ethane')).toBeCloseTo(12, 6)
    // 2,2-dimethylbutane: every staggered form has two CH₃↔CH₃ gauche; eclipsed adds 2 × 11 + 6.0 − …
    const k = keyPoints('dmb22')
    expect(new Set(k.filter((x) => x.phi % 120 !== 0).map((x) => x.e)).size).toBe(1) // all staggered equal
  })

  it('names conformations', () => {
    expect(conformationName('butane', 180)).toBe('Anti')
    expect(conformationName('butane', 300)).toBe('Gauche')
    expect(conformationName('ethane', 180)).toBe('Staggered')
    expect(conformationName('ethane', 240)).toBe('Eclipsed')
  })
})

describe('cyclohexane chair', () => {
  const chair = ringCarbons(0)
  it('has C–C ≈ 1.53 Å and C–C–C ≈ 111° (no angle strain)', () => {
    for (let j = 0; j < 6; j++) {
      const a = chair[j]
      const b = chair[(j + 1) % 6]
      const c = chair[(j + 2) % 6]
      expect(Math.hypot(...v3.sub(a, b))).toBeCloseTo(1.53, 2)
      const ang = (Math.acos(v3.dot(v3.norm(v3.sub(a, b)), v3.norm(v3.sub(c, b)))) * 180) / Math.PI
      expect(ang).toBeGreaterThan(109)
      expect(ang).toBeLessThan(113)
    }
  })
  it('axial bonds are parallel to the ring axis and alternate up, down', () => {
    for (let j = 0; j < 6; j++) {
      const face = j % 2 ? 'down' : 'up'
      expect(isAxial(chair, j, face)).toBe(true)
      const [up, down] = slots(chair, j)
      const ax = face === 'up' ? up : down
      expect(Math.abs(ax[2])).toBeGreaterThan(0.99)
    }
  })
  it('a ring flip swaps axial and equatorial but keeps up as up', () => {
    const flipped = ringCarbons(180)
    for (let j = 0; j < 6; j++) {
      expect(isAxial(flipped, j, 'up')).toBe(!isAxial(chair, j, 'up'))
      expect(slots(flipped, j)[0][2]).toBeGreaterThan(0) // the up bond still points up
    }
  })
})

describe('substituents', () => {
  it('axial methyl costs 7.6 kJ/mol: about 95% equatorial at 25 °C', () => {
    expect(axialPenalty('CH3')).toBeCloseTo(7.6, 6)
    expect(fractionLower(7.6)).toBeGreaterThan(0.94)
    expect(fractionLower(7.6)).toBeLessThan(0.97)
  })
  it('tert-butyl (22.8 kJ/mol) is >99.9% equatorial', () => {
    expect(axialPenalty('tBu')).toBeCloseTo(22.8, 6)
    expect(fractionLower(22.8)).toBeGreaterThan(0.999)
  })
})

import { ringPositions, ringTopology } from '../src/conform/ConformScene'
import { chainModel, chainPositions, chainRef } from '../src/conform/chains'

describe('3D models', () => {
  const dihedral = (p: number[][], a: number, b: number, c: number, d: number) => {
    const s = (x: number[], y: number[]) => [x[0] - y[0], x[1] - y[1], x[2] - y[2]] as [number, number, number]
    const b1 = s(p[b], p[a])
    const b2 = s(p[c], p[b])
    const b3 = s(p[d], p[c])
    const n1 = v3.cross(b1, b2)
    const n2 = v3.cross(b2, b3)
    const m1 = v3.cross(n1, v3.norm(b2))
    return (Math.atan2(v3.dot(m1, n2), v3.dot(n1, n2)) * 180) / Math.PI
  }
  it('turning butane’s bond sets the CH₃–C–C–CH₃ dihedral and keeps bond lengths', () => {
    const m = chainModel('butane')
    for (const phi of [0, 60, 120, 180, -60]) {
      const p = chainPositions('butane', phi)
      const d = dihedral(p, ...chainRef('butane'))
      expect(Math.abs(((d - phi + 540) % 360) - 180)).toBeLessThan(0.01)
      for (const [a, b] of m.bonds) expect(Math.hypot(...v3.sub(p[a], p[b]))).toBeCloseTo(Math.hypot(...v3.sub(m.atoms[a].pos, m.atoms[b].pos)), 6)
    }
  })
  it('chairs with equatorial groups have no clashes; an axial tert-butyl crowds its 1,3 neighbors', () => {
    const top = ringTopology([{ at: 0, face: 'up', group: 'tBu' }])
    const minGap = (theta: number) => {
      const p = ringPositions(top, theta)
      let g = Infinity
      for (let i = 0; i < p.length; i++)
        for (let j = i + 1; j < p.length; j++) if (!top.bonds.some((b) => (b[0] === i && b[1] === j) || (b[0] === j && b[1] === i))) g = Math.min(g, Math.hypot(...v3.sub(p[i], p[j])))
      return g
    }
    expect(minGap(180)).toBeGreaterThan(1.5) // equatorial tBu
    expect(minGap(0)).toBeLessThan(minGap(180)) // axial is more crowded
  })
})

import { chairBalance, chairReport } from '../src/conform/ringEnergy'

describe('substituted chairs (OpenStax §4.7–4.8 values)', () => {
  const me = (at: number, face: 'up' | 'down') => ({ at, face, group: 'CH3' as const })
  it('methylcyclohexane: 7.6 kJ/mol, ~95% equatorial', () => {
    const r = chairBalance([me(0, 'up')])
    expect(r.dE).toBeCloseTo(7.6, 6)
    expect(r.fraction).toBeGreaterThan(0.94)
  })
  it('cis-1,2-dimethyl: both chairs 11.4 kJ/mol (equal)', () => {
    const subs = [me(0, 'up'), me(1, 'up')]
    expect(chairReport(subs, false).strain).toBeCloseTo(11.4, 6)
    expect(chairReport(subs, true).strain).toBeCloseTo(11.4, 6)
    expect(chairBalance(subs).better).toBe('equal')
  })
  it('trans-1,2-dimethyl: diequatorial 3.8 vs diaxial 15.2', () => {
    const subs = [me(0, 'up'), me(1, 'down')]
    const s = [chairReport(subs, false).strain, chairReport(subs, true).strain].sort((x, y) => x - y)
    expect(s[0]).toBeCloseTo(3.8, 6)
    expect(s[1]).toBeCloseTo(15.2, 6)
  })
  it('trans-1,4 and cis-1,3 can be diequatorial; cis-1,4 and trans-1,3 are always one axial', () => {
    const ee = (subs: ReturnType<typeof me>[]) => [false, true].some((f) => chairReport(subs, f).positions.every((p) => p === 'equatorial'))
    expect(ee([me(0, 'up'), me(3, 'down')])).toBe(true) // trans-1,4
    expect(ee([me(0, 'up'), me(2, 'up')])).toBe(true) // cis-1,3
    expect(ee([me(0, 'up'), me(3, 'up')])).toBe(false) // cis-1,4
    expect(ee([me(0, 'up'), me(2, 'down')])).toBe(false) // trans-1,3
  })
  it('flags what it cannot count', () => {
    expect(chairBalance([me(0, 'up'), me(2, 'up')]).approximate).toBe(true) // cis-1,3 diaxial clash
    expect(chairReport([{ at: 0, face: 'up', group: 'OH' }, me(1, 'down')], true).extra.length + chairReport([{ at: 0, face: 'up', group: 'OH' }, me(1, 'down')], false).extra.length).toBeGreaterThan(0)
  })
})
