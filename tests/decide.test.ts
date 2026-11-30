import { describe, expect, it } from 'vitest'
import { predict, REAGENTS, SUBSTRATES, type Substrate } from '../src/reactions/decide'
import { fromSmiles } from '../src/stereo/smiles'
import { neighborsOf } from '../src/stereo/cip'

const R = (id: string) => REAGENTS.find((r) => r.id === id)!
const main = (s: Substrate, r: string, heat = false) => predict(s, R(r), heat).main

describe('Which mechanism? (OpenStax §11.12 rules)', () => {
  it('methyl: only SN2, never elimination', () => {
    for (const r of REAGENTS) {
      expect(main('methyl', r.id)).toBe('SN2')
      expect(predict('methyl', r, true).minor).toBeNull()
    }
  })
  it('primary: SN2, except a bulky base gives E2', () => {
    expect(main('primary', 'iodide')).toBe('SN2')
    expect(main('primary', 'ethoxide')).toBe('SN2')
    expect(predict('primary', R('ethoxide'), false).minor).toBe('E2')
    expect(main('primary', 'tbutoxide')).toBe('E2')
  })
  it('secondary: good nucleophile → SN2; strong base → E2; weak → SN1/E1 (heat → E1)', () => {
    expect(main('secondary', 'iodide')).toBe('SN2')
    expect(main('secondary', 'thiolate')).toBe('SN2')
    expect(main('secondary', 'hydroxide')).toBe('E2')
    expect(predict('secondary', R('hydroxide'), false).minor).toBe('SN2')
    expect(main('secondary', 'tbutoxide')).toBe('E2')
    expect(main('secondary', 'water')).toBe('SN1')
    expect(main('secondary', 'water', true)).toBe('E1')
  })
  it('tertiary: never SN2; strong bases → E2; otherwise SN1 with E1', () => {
    for (const r of REAGENTS) for (const h of [false, true]) {
      const p = predict('tertiary', r, h)
      expect(p.main).not.toBe('SN2')
      expect(p.minor).not.toBe('SN2')
    }
    expect(main('tertiary', 'ethoxide')).toBe('E2')
    expect(main('tertiary', 'iodide')).toBe('SN1')
    // "nucleophile only" reagents substitute: SN1, even with heat
    expect(main('tertiary', 'azide', true)).toBe('SN1')
    expect(predict('tertiary', R('thiolate'), true).minor).toBeNull()
    expect(main('tertiary', 'water')).toBe('SN1')
    expect(main('tertiary', 'ethanol', true)).toBe('E1')
  })
  it('the example molecules really are methyl, 1°, 2° and 3°', () => {
    const want: Record<Substrate, number> = { methyl: 0, primary: 1, secondary: 2, tertiary: 3 }
    for (const [k, s] of Object.entries(SUBSTRATES)) {
      const m = fromSmiles(s.smiles)
      expect(m.atoms[s.center].el).toBe('C')
      expect(neighborsOf(m, s.center).some((n) => m.atoms[n].el === 'Br')).toBe(true)
      expect(neighborsOf(m, s.center).filter((n) => m.atoms[n].el === 'C').length, k).toBe(want[k as Substrate])
    }
  })
})
