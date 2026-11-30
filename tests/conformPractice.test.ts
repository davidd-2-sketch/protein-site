import { describe, expect, it } from 'vitest'
import { fromId, SKILLS, skillsFor } from '../src/practice/questions'
import { conformVariety } from '../src/practice/conform'
import { buildAdaptiveRound } from '../src/practice/adapt'

const KINDS = skillsFor('conform')
const ans = (id: string) => {
  const q = fromId(id)!
  return q.choices[q.answer]
}

describe('conformation practice cards', () => {
  it('has many kinds of card', () => expect(KINDS.length).toBeGreaterThanOrEqual(10))

  for (const k of KINDS)
    it(`${k}: 60 random cards are well formed`, () => {
      for (let i = 0; i < 60; i++) {
        const id = SKILLS[k].random()
        const q = fromId(id)
        expect(q, id).not.toBeNull()
        expect(q!.id).toBe(id)
        expect(q!.choices.length).toBeGreaterThanOrEqual(2)
        expect(new Set(q!.choices).size, `${id} duplicate choices`).toBe(q!.choices.length)
        expect(q!.answer).toBeGreaterThanOrEqual(0)
        expect(q!.answer).toBeLessThan(q!.choices.length)
      }
    })

  it('textbook spot checks', () => {
    expect(ans('cfname:butane:60:0')).toBe('Gauche')
    expect(ans('cfname:butane:180:90')).toBe('Anti')
    expect(ans('cfname:ethane:0:30')).toBe('Eclipsed')
    expect(ans('cfenergy:butane:0:0')).toBe('19 kJ/mol')
    expect(ans('cfenergy:butane:120:0')).toBe('16 kJ/mol')
    expect(ans('cfenergy:butane:300:0')).toBe('3.8 kJ/mol')
    expect(ans('cfbarrier:ethane')).toBe('12 kJ/mol')
    expect(ans('cfbarrier:propane')).toBe('14 kJ/mol')
    expect(ans('cfrank:butane:0:60:180:0')).toBe('C')
    expect(ans('cfdiequ:4:0:CH3')).toBe('Yes') // trans-1,4
    expect(ans('cfdiequ:4:1:CH3')).toMatch(/^No/) // cis-1,4
    expect(ans('cfdiequ:3:1:CH3')).toBe('Yes') // cis-1,3
    expect(ans('cfdiequ:2:0:CH3')).toBe('Yes') // trans-1,2
    expect(ans('cfpercent:CH3')).toBe('about 96%') // 95.6%; textbooks round to 95:5
    expect(ans('cfpercent:tBu')).toBe('> 99.9%')
    // Methylcyclohexane: C1's up bond is axial in the first chair, so the flipped chair wins.
    expect(ans('cfstable:CH3:none:2:0:0')).toBe('The flipped chair')
    expect(ans('cfstable:CH3:none:2:0:1')).toBe('This chair')
    expect(ans('cfstable:CH3:CH3:2:1:0')).toBe('Equally stable') // cis-1,2-dimethyl
    expect(ans('cfaxeq:CH3:0:up:0')).toBe('Axial')
    expect(ans('cfaxeq:CH3:0:up:1')).toBe('Equatorial')
    expect(ans('cfflip:CH3:0:up:0')).toBe('Equatorial, still up')
    expect(ans('cfcistrans:CH3:OH:3:1:1')).toBe('cis')
  })

  it('offers plenty of variety', () => {
    const v = conformVariety()
    expect(Object.values(v).reduce((a, b) => a + b, 0)).toBeGreaterThan(3000)
  })

  it('rejects malformed IDs', () => {
    for (const id of ['cfname:nope:0:0', 'cfname:butane:45:0', 'cfaxeq:XX:0:up:0', 'cfrank:butane:0:0:60:0', 'cffact:99', 'cfstable:CH3:none:5:0:0'])
      expect(fromId(id), id).toBeNull()
  })

  it('a Conformations round mixes kinds without repeats', () => {
    const r = buildAdaptiveRound(['conform'], {}, {}, [], 10)
    expect(r.length).toBe(10)
    expect(new Set(r.map((q) => q.id)).size).toBe(10)
    expect(new Set(r.map((q) => q.id.split(':')[0])).size).toBeGreaterThanOrEqual(5)
  })
})
