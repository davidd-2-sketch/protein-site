/* amino.test.ts — the 20 amino acids: PubChem identities, handedness from the 3D models,
   pKa/pI math, and the charged forms built for each pH. */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { AMINO, aminoByThree, fmt2, fmtPH, groups, isoelectric, majorCharge, netCharge, pIShortcut, protonatedFraction } from '../src/amino/data'
import { buildForm, formAt } from '../src/amino/forms'
import { AMINO_LESSONS } from '../src/amino/lessons'
import { MODELS } from '../src/amino/structures'
import { descriptor, stereocenters } from '../src/stereo/cip'

const csv = readFileSync(new URL('../reference/amino-acids/pubchem-names.csv', import.meta.url), 'utf8')
const PUBCHEM = new Map(
  csv
    .trim()
    .split('\n')
    .slice(1)
    .map((l) => {
      const [, cid, title, iupac] = l.match(/^(\d+),"([^"]*)","([^"]*)",/)!
      return [Number(cid), { title, iupac }] as const
    }),
)

describe('amino acid models (PubChem)', () => {
  it('has all 20, each from the PubChem record of that amino acid', () => {
    expect(AMINO.length).toBe(20)
    expect(new Set(AMINO.map((a) => a.one)).size).toBe(20)
    for (const a of AMINO) {
      const p = PUBCHEM.get(a.model.cid)
      expect(p, a.three).toBeDefined()
      // Titles are e.g. "L-Alanine", "L-Aspartic Acid", "(-)-Asparagine", "L-(+)-Cysteine", "Glycine".
      const stem = a.name.replace('Aspartate', 'Aspartic').replace('Glutamate', 'Glutamic').slice(0, 6)
      expect(p!.title, a.three).toContain(stem)
    }
  })
  it('PubChem names every chiral one as the natural L form: 2S, except cysteine (2R)', () => {
    for (const a of AMINO) {
      const iupac = PUBCHEM.get(a.model.cid)!.iupac
      if (a.three === 'GLY') expect(iupac).not.toMatch(/\(2[RS]/)
      else expect(iupac, a.three).toMatch(a.three === 'CYS' ? /^\(2R\)/ : /^\(2S[,)]/)
    }
  })
  it('the 3D models have that handedness at Cα (worked out with the CIP rules)', () => {
    for (const a of AMINO) {
      const f = buildForm(a, { carboxylH: true, aminoH: false, sideH: a.pKR === undefined ? null : a.model.site?.kind === 'acid' })
      if (a.three === 'GLY') {
        expect(stereocenters(f.mol)).not.toContain(f.ca)
        continue
      }
      expect(descriptor(f.mol, f.ca), a.three).toBe(a.three === 'CYS' ? 'R' : 'S')
    }
  })
  it('threonine and isoleucine have a second stereocenter: Thr 3R, Ile 3S (PubChem names)', () => {
    for (const [three, want] of [['THR', 'R'], ['ILE', 'S']] as const) {
      const a = aminoByThree(three)
      const f = buildForm(a, { carboxylH: true, aminoH: false, sideH: null })
      const others = stereocenters(f.mol).filter((c) => c !== f.ca)
      expect(others.length, three).toBe(1)
      expect(descriptor(f.mol, others[0])).toBe(want)
    }
  })
  it('side chains contain the right atoms', () => {
    const heavy = (three: string) =>
      MODELS.find((m) => m.three === three)!
        .side.map((i) => MODELS.find((m) => m.three === three)!.atoms[i][0])
        .filter((e) => e !== 'H')
        .sort()
        .join('')
    expect(heavy('GLY')).toBe('')
    expect(heavy('ALA')).toBe('C')
    expect(heavy('SER')).toBe('CO')
    expect(heavy('CYS')).toBe('CS')
    expect(heavy('MET')).toBe('CCCS')
    expect(heavy('PRO')).toBe('CCC')
    expect(heavy('LYS')).toBe('CCCCN')
    expect(heavy('ARG')).toBe('CCCCNNN')
    expect(heavy('HIS')).toBe('CCCCNN')
    expect(heavy('TRP')).toBe('CCCCCCCCCN')
    expect(heavy('ASP')).toBe('CCOO')
  })
})

describe('pKa and pI', () => {
  it('pI from the textbook shortcut matches the exact zero-charge pH', () => {
    // Within 0.02: the shortcut ignores a third group whose pKa is close by (tyrosine's 10.46
    // next to 9.21 shifts the exact value by about 0.01).
    for (const a of AMINO) expect(Math.abs(isoelectric(a) - pIShortcut(a).pI), a.three).toBeLessThan(0.02)
  })
  it('known shortcut pairs', () => {
    expect(pIShortcut(aminoByThree('GLY')).pair).toEqual([2.35, 9.78])
    expect(pIShortcut(aminoByThree('ASP')).pair).toEqual([1.99, 3.9])
    expect(pIShortcut(aminoByThree('LYS')).pair).toEqual([9.06, 10.54])
    expect(pIShortcut(aminoByThree('HIS')).pair).toEqual([6.04, 9.33])
    expect(pIShortcut(aminoByThree('CYS')).pair).toEqual([1.92, 8.37])
    expect(pIShortcut(aminoByThree('TYR')).pair).toEqual([2.2, 9.21])
  })
  it('calculated pIs agree with a second published table to within 0.3', () => {
    // Northern Kentucky Univ. CHE 311 table (reference/README.md). Values there come from a
    // different textbook source, so a few tenths of difference is expected.
    const NKU: Record<string, number> = {
      ALA: 6.01, ASN: 5.41, CYS: 5.07, GLN: 5.65, GLY: 5.97, ILE: 6.02, LEU: 5.98, MET: 5.74, PHE: 5.48, PRO: 6.3,
      SER: 5.68, THR: 5.6, TRP: 5.89, TYR: 5.66, VAL: 5.96, ASP: 2.77, GLU: 3.22, ARG: 10.76, HIS: 7.59, LYS: 9.74,
    }
    for (const a of AMINO) expect(Math.abs(isoelectric(a) - NKU[a.three]), a.three).toBeLessThan(0.3)
  })
  it('a group is half protonated at its pKa', () => {
    expect(protonatedFraction(6.04, 6.04)).toBeCloseTo(0.5, 10)
    expect(protonatedFraction(4, 3)).toBeCloseTo(10 / 11, 10)
  })
  it('charges of the main form: pH 1, 7.4 and 13', () => {
    const q = (three: string, pH: number) => majorCharge(aminoByThree(three), pH)
    for (const a of AMINO) {
      const basic = ['LYS', 'ARG', 'HIS'].includes(a.three)
      expect(q(a.three, 1), a.three).toBe(basic ? 2 : 1)
    }
    expect(q('GLY', 7.4)).toBe(0)
    expect(q('ASP', 7.4)).toBe(-1)
    expect(q('GLU', 7.4)).toBe(-1)
    expect(q('LYS', 7.4)).toBe(1)
    expect(q('ARG', 7.4)).toBe(1)
    expect(q('HIS', 7.4)).toBe(0) // pKa 6.04: mostly neutral at body pH
    expect(q('HIS', 5)).toBe(1)
    expect(q('CYS', 13)).toBe(-2)
    expect(q('TYR', 13)).toBe(-2)
    expect(q('LYS', 13)).toBe(-1)
    expect(q('ARG', 13)).toBe(-1)
  })
  it('net charge falls steadily as pH rises', () => {
    for (const a of AMINO) for (let pH = 0; pH < 14; pH += 0.5) expect(netCharge(a, pH + 0.5)).toBeLessThan(netCharge(a, pH))
  })
  it('groups list the side chain only for the 7 ionizable side chains', () => {
    expect(AMINO.filter((a) => groups(a).length === 3).map((a) => a.three).sort()).toEqual(['ARG', 'ASP', 'CYS', 'GLU', 'HIS', 'LYS', 'TYR'])
  })
})

describe('charged forms', () => {
  const hOn = (f: ReturnType<typeof formAt>, atom: number) => f.mol.bonds.filter(([a, b]) => (a === atom || b === atom) && f.mol.atoms[a === atom ? b : a].el === 'H').length
  it('glycine at pH 7 is a zwitterion: –NH₃⁺ and –COO⁻', () => {
    const f = formAt(aminoByThree('GLY'), 7)
    expect(hOn(f, f.n)).toBe(3)
    expect(f.charge).toBe(0)
    expect(f.charges.map((c) => c.sign).sort()).toEqual([-1, 1])
  })
  it('every form has the charge the pKa math predicts', () => {
    for (const a of AMINO) for (const pH of [0, 3, 5, 7, 8, 9.5, 11, 13, 14]) expect(formAt(a, pH).charge, `${a.three} pH ${pH}`).toBe(majorCharge(a, pH))
  })
  it('added hydrogens sit 1.01 Å from their atom and clear of every other atom', () => {
    const d = (p: number[], q: number[]) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])
    for (const a of AMINO) {
      const f = formAt(a, 0) // most protons
      const neutral = a.model.atoms.length
      const removed = 0
      for (let i = neutral - removed; i < f.mol.atoms.length; i++) {
        const [x, y] = f.mol.bonds.find(([p, q]) => p === i || q === i)!
        const host = x === i ? y : x
        expect(d(f.mol.atoms[i].pos, f.mol.atoms[host].pos)).toBeCloseTo(1.01, 2)
        f.mol.atoms.forEach((o, j) => {
          if (j !== i && j !== host) expect(d(f.mol.atoms[i].pos, o.pos), `${a.three} H${i}–${o.el}${j}`).toBeGreaterThan(1.4)
        })
      }
    }
  })
})

describe('amino acid lessons', () => {
  it('rounds pI the way a student would (2.945 → 2.95)', () => {
    expect(fmt2(2.945)).toBe('2.95')
    expect(fmt2(pIShortcut(aminoByThree('ASP')).pI)).toBe('2.95')
    expect(fmt2(pIShortcut(aminoByThree('HIS')).pI)).toBe('7.69')
    expect(fmt2(pIShortcut(aminoByThree('LYS')).pI)).toBe('9.80')
    expect(fmtPH(7.4)).toBe('7.4')
    expect(fmtPH(2.945)).toBe('2.95')
  })
  it('every step shows a real amino acid at a sensible pH', () => {
    for (const l of AMINO_LESSONS)
      for (const s of l.steps)
        for (const v of [s.view, s.revealView].filter(Boolean)) {
          expect(() => aminoByThree(v!.amino)).not.toThrow()
          expect(v!.pH).toBeGreaterThanOrEqual(0)
          expect(v!.pH).toBeLessThanOrEqual(14)
        }
  })
  it('every quiz has distinct choices and a valid answer', () => {
    for (const l of AMINO_LESSONS)
      for (const s of l.steps) {
        if (!s.quiz) continue
        expect(new Set(s.quiz.choices).size).toBe(s.quiz.choices.length)
        expect(s.quiz.answer).toBeGreaterThanOrEqual(0)
        expect(s.quiz.answer).toBeLessThan(s.quiz.choices.length)
      }
  })
  it('steps that name a charge show the matching form', () => {
    // Lesson 4: glycine is +1 at pH 1, 0 at pH 7, −1 at pH 13; histidine +1 at pH 5.5.
    expect(formAt(aminoByThree('GLY'), 1).charge).toBe(1)
    expect(formAt(aminoByThree('GLY'), 7).charge).toBe(0)
    expect(formAt(aminoByThree('GLY'), 13).charge).toBe(-1)
    expect(formAt(aminoByThree('HIS'), 5.5).charge).toBe(1)
    expect(formAt(aminoByThree('HIS'), 7.4).charge).toBe(0)
    expect(formAt(aminoByThree('ASP'), 7.4).charge).toBe(-1)
    expect(formAt(aminoByThree('LYS'), 7.4).charge).toBe(1)
  })
})
