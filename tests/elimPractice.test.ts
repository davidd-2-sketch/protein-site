import { describe, expect, it } from 'vitest'
import { elimIds, _test } from '../src/practice/elim'
import { fromId, SKILLS } from '../src/practice/questions'
import { chairReport } from '../src/conform/ringEnergy'
import { fromSmiles } from '../src/stereo/smiles'
import { neighborsOf } from '../src/stereo/cip'

describe('E1/E2 practice cards', () => {
  const ids = elimIds()
  it('every card builds, with a valid answer and distinct choices', () => {
    for (const id of ids) {
      const q = fromId(id)
      expect(q, id).not.toBeNull()
      expect(q!.choices.length, id).toBeGreaterThanOrEqual(2)
      expect(new Set(q!.choices).size, id).toBe(q!.choices.length)
      expect(q!.answer, id).toBeGreaterThanOrEqual(0)
      expect(q!.answer, id).toBeLessThan(q!.choices.length)
      expect(q!.topic).toBe('reactions')
    }
    expect(ids.length).toBeGreaterThan(400)
  })
  it('random IDs from every skill rebuild', () => {
    for (const k of Object.keys(SKILLS).filter((k) => k.startsWith('el')))
      for (let i = 0; i < 40; i++) {
        const id = SKILLS[k].random()
        expect(fromId(id), id).not.toBeNull()
      }
  })
  it('malformed IDs are rejected', () => {
    for (const id of ['elwhich:methyl:water:0:1', 'elwhich:secondary:water:1:1', 'elzaitsev:bb:tbuo:1', 'elstage:e2:0.5', 'elaxial:I:0:up:0', 'eltbu:2:0', 'elfact:999'])
      expect(fromId(id), id).toBeNull()
  })
  it('key answers match the textbook', () => {
    const ans = (id: string) => {
      const q = fromId(id)!
      return q.choices[q.answer]
    }
    expect(ans('elwhich:tertiary:ethoxide:0:1')).toBe('E2')
    expect(ans('elwhich:tertiary:water:0:1')).toBe('SN1')
    expect(ans('elwhich:tertiary:ethanol:1:1')).toBe('E1')
    expect(ans('elwhich:primary:iodide:0:1')).toBe('SN2')
    expect(ans('elwhich:primary:tbutoxide:0:1')).toBe('E2')
    expect(ans('elwhich:secondary:ethoxide:1:1')).toBe('E2')
    expect(ans('elzaitsev:bmb:eto:1')).toBe('2-methyl-2-butene')
    expect(ans('elzaitsev:bmb:tbuo:1')).toBe('2-methyl-1-butene')
    expect(ans('eltbu:1:0')).toMatch(/^Fast/)
    expect(ans('eltbu:0:0')).toMatch(/^Very slow/)
  })
  it('tert-butyl is drawn equatorial in every locked-chair card', () => {
    for (const cis of [true, false])
      for (let at = 0; at < 6; at++) {
        const { subs, flipped } = _test.tbuSubs(cis, at)
        const pos = chairReport(subs, flipped).positions
        expect(pos[1]).toBe('equatorial')
        expect(pos[0]).toBe(cis ? 'axial' : 'equatorial')
      }
  })
  it('Zaitsev substrates: the glowing atom is the carbon holding Br', () => {
    for (const z of Object.values(_test.ZCASES)) {
      const m = fromSmiles(z.smiles)
      expect(m.atoms[z.center].el).toBe('C')
      expect(neighborsOf(m, z.center).some((n) => m.atoms[n].el === 'Br')).toBe(true)
      expect(z.zaitsev[1]).toBeGreaterThan(z.hofmann[1])
    }
  })
})
