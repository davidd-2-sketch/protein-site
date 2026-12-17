/*
  Acids and bases (src/acids/): the 3D models match PubChem, the leaving H is the right one, and
  the calculated pH values match textbook results.
*/
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ACIDS, acidById, EXTRAS, formulaOf, modelById, shareText, solution, splitOf100 } from '../src/acids/data'
import { ACID_LESSONS } from '../src/acids/lessons'
import { ACID_SKILLS, acidsFromId, PAIRS } from '../src/practice/acids'
import { MODELS } from '../src/acids/structures'

const dist = (id: string, a: number, b: number) => {
  const m = modelById(id)
  return Math.hypot(...m.atoms[a].pos.map((v, k) => v - m.atoms[b].pos[k]))
}

describe('acid models', () => {
  it('every acid and lesson molecule has a 3D model', () => {
    for (const a of ACIDS) expect(() => modelById(a.id)).not.toThrow()
    for (const id of Object.keys(EXTRAS)) expect(() => modelById(id)).not.toThrow()
  })

  it('PubChem names match ours', () => {
    const csv = readFileSync('reference/acids/pubchem-names.csv', 'utf8')
    const title = (cid: number) => csv.match(new RegExp(`^${cid},"([^"]*)"`, 'm'))?.[1]
    for (const a of ACIDS) {
      const t = title(modelById(a.id).cid)!.toLowerCase()
      const ours = a.name.toLowerCase()
      // PubChem calls HBr and HI "hydrogen bromide/iodide" and NH4+ just "ammonium".
      const alias: Record<string, string> = { hbr: 'hydrogen bromide', hi: 'hydrogen iodide', ammonium: 'ammonium' }
      expect(t, a.id).toBe(alias[a.id] ?? ours)
    }
  })

  it('the leaving H is bonded to the site atom, and carboxylates share the charge over two O', () => {
    for (const m of MODELS) {
      expect(m.atoms[m.h].el).toBe('H')
      expect(m.bonds.some(([a, b]) => (a === m.h && b === m.site) || (b === m.h && a === m.site)), m.id).toBe(true)
      expect(dist(m.id, m.h, m.site)).toBeLessThan(1.7)
    }
    const expected: Record<string, string> = { hcl: 'Cl', hbr: 'Br', hi: 'I', hf: 'F', hcn: 'C', ammonium: 'N', ethanol: 'O', acetic: 'O' }
    for (const [id, el] of Object.entries(expected)) expect(modelById(id).atoms[modelById(id).site].el, id).toBe(el)
    for (const id of ['acetic', 'formic', 'chloroacetic', 'dichloroacetic', 'trichloroacetic']) {
      const m = modelById(id)
      expect(m.share.length, id).toBe(2)
      expect(m.share.every((i) => m.atoms[i].el === 'O')).toBe(true)
    }
  })

  it('H–X bonds get longer down the group: HF < HCl < HBr < HI', () => {
    const len = (id: string) => dist(id, modelById(id).h, modelById(id).site)
    expect(len('hf')).toBeLessThan(len('hcl'))
    expect(len('hcl')).toBeLessThan(len('hbr'))
    expect(len('hbr')).toBeLessThan(len('hi'))
  })
})

describe('acid strengths and pH', () => {
  it('pKa values match the published table (Martell & Smith via Harvey 16.11)', () => {
    const table: Record<string, number> = { hf: 3.17, acetic: 4.757, formic: 3.745, chloroacetic: 2.865, dichloroacetic: 1.3, trichloroacetic: 0.66, hcn: 9.21, ammonium: 9.244 }
    for (const [id, pKa] of Object.entries(table)) expect(Math.abs(acidById(id).pKa! - pKa), id).toBeLessThan(0.006)
    for (const id of ['hcl', 'hbr', 'hi']) expect(acidById(id).pKa).toBeUndefined()
  })

  it('more chlorines, stronger acid: acetic < chloro < dichloro < trichloro', () => {
    const p = (id: string) => acidById(id).pKa!
    expect(p('acetic')).toBeGreaterThan(p('chloroacetic'))
    expect(p('chloroacetic')).toBeGreaterThan(p('dichloroacetic'))
    expect(p('dichloroacetic')).toBeGreaterThan(p('trichloroacetic'))
  })

  it('strong acids: pH = −log c, all split apart', () => {
    for (const c of [0.1, 0.01, 0.001]) {
      const s = solution(acidById('hcl'), c)
      expect(s.pH).toBeCloseTo(-Math.log10(c), 2)
      expect(s.split).toBe(1)
    }
  })

  it('0.10 M acetic acid: pH about 2.88, about 1 in 100 split (textbook result)', () => {
    const s = solution(acidById('acetic'), 0.1)
    expect(s.pH).toBeGreaterThan(2.85)
    expect(s.pH).toBeLessThan(2.9)
    expect(s.split).toBeGreaterThan(0.012)
    expect(s.split).toBeLessThan(0.014)
    expect(shareText(s.split)).toBe('about 1 in 100')
    expect(splitOf100(s.split)).toBe(1)
  })

  it('diluting a weak acid raises the share that splits apart (OpenStax 14.3)', () => {
    for (const a of ACIDS.filter((x) => x.strength === 'weak')) {
      const f = [0.1, 0.01, 0.001].map((c) => solution(a, c).split)
      expect(f[1], a.id).toBeGreaterThan(f[0])
      expect(f[2], a.id).toBeGreaterThan(f[1])
    }
  })

  it('stronger acid (lower pKa) gives a lower pH at the same concentration', () => {
    const weak = ACIDS.filter((a) => a.pKa !== undefined).sort((x, y) => x.pKa! - y.pKa!)
    for (let i = 1; i < weak.length; i++) expect(solution(weak[i], 0.1).pH).toBeGreaterThan(solution(weak[i - 1], 0.1).pH)
  })

  it('ethanol barely splits: its solution stays at about pH 7', () => {
    const s = solution(acidById('ethanol'), 0.1)
    expect(s.pH).toBeGreaterThan(6.9)
    expect(s.pH).toBeLessThan(7.01)
    expect(shareText(s.split)).toBe('fewer than 1 in a million')
  })
})

describe('acids lessons', () => {
  it('every step shows real molecules, and every quiz has distinct choices and a valid answer', () => {
    for (const l of ACID_LESSONS)
      for (const s of l.steps) {
        for (const v of [s.view, s.revealView].filter(Boolean)) {
          for (const m of v!.molecules) expect(() => modelById(m.id), m.id).not.toThrow()
          if (v!.beaker) expect(() => acidById(v!.beaker!.id)).not.toThrow()
        }
        if (s.quiz) {
          expect(new Set(s.quiz.choices).size).toBe(s.quiz.choices.length)
          expect(s.quiz.answer).toBeLessThan(s.quiz.choices.length)
        }
      }
  })
  it('numbers quoted in the lessons agree with the math', () => {
    expect(solution(acidById('hcl'), 0.001).pH.toFixed(1)).toBe('3.0')
    expect(solution(acidById('acetic'), 0.1).pH).toBeGreaterThan(solution(acidById('hcl'), 0.1).pH)
    expect(acidById('hf').pKa!).toBeLessThan(acidById('hcn').pKa!)
    expect(shareText(solution(acidById('acetic'), 0.001).split)).toBe('about 12 in 100')
  })
})

describe('acids practice cards', () => {
  it('every skill makes valid cards that survive a round trip through their ID', () => {
    for (const [kind, s] of Object.entries(ACID_SKILLS))
      for (let i = 0; i < 40; i++) {
        const id = s.random()
        const [k, ...p] = id.split(':')
        expect(k).toBe(kind)
        const q = acidsFromId(k, p)!
        expect(q, id).not.toBeNull()
        expect(q.topic).toBe('acids')
        expect(new Set(q.choices).size, id).toBe(q.choices.length)
        expect(q.answer).toBeGreaterThanOrEqual(0)
        expect(q.answer).toBeLessThan(q.choices.length)
      }
  })
  it('answers agree with the checked data', () => {
    const ph = acidsFromId('abph', ['hcl', '0.01'])! // build once: choices are shuffled each time
    expect(ph.choices[ph.answer]).toBe('2')
    for (const a of ACIDS) {
      const q = acidsFromId('abstrong', [a.id])!
      expect(q.answer).toBe(a.strength === 'strong' ? 0 : 1)
      const c = acidsFromId('abconj', [a.id])!
      expect(c.choices[c.answer]).toBe(a.base.formula)
    }
    const pk = (id: string) => ACIDS.find((a) => a.id === id)?.pKa
    PAIRS.forEach((p, i) => {
      const q = acidsFromId('abstronger', [String(i)])!
      expect(q.choices[q.answer]).toContain(formulaOf(p.win, 'acid'))
      // Where both have a recorded pKa, the "stronger" one has the lower pKa.
      const lose = p.win === p.a ? p.b : p.a
      if (pk(p.win) !== undefined && pk(lose) !== undefined) expect(pk(p.win)!).toBeLessThan(pk(lose)!)
      if (pk(lose) !== undefined && pk(p.win) === undefined) expect(ACIDS.find((a) => a.id === p.win)?.strength).toBe('strong')
    })
    const q = acidsFromId('abpka', ['acetic', 'formic'])!
    expect(q.choices[q.answer]).toBe('Formic acid')
  })
  it('rejects bad IDs', () => {
    expect(acidsFromId('abph', ['acetic', '0.1'])).toBeNull()
    expect(acidsFromId('abstronger', ['99'])).toBeNull()
    expect(acidsFromId('abconj', ['nope'])).toBeNull()
  })
})
