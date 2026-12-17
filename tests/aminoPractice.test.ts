/*
  Amino acids practice cards (src/practice/amino.ts): every card builds, has one right answer
  among distinct choices, and its answer agrees with the calculated data.
*/
import { describe, expect, it } from 'vitest'
import { AMINO, aminoByThree, fmt2, fmtCharge, isoelectric, netCharge, pIShortcut } from '../src/amino/data'
import { AMINO_FACTS, AMINO_SKILLS, CHARGE_PHS, chargePHs, SIDE_DESC } from '../src/practice/amino'
import { fromId, SKILLS } from '../src/practice/questions'

const allIds = () => {
  const ids: string[] = []
  for (const a of AMINO) {
    ids.push(`aafam:${a.three}`, `aaid:${a.three}`, `aacode:${a.three}:one`, `aacode:${a.three}:name`, `aapi:${a.three}`)
    for (const pH of chargePHs(a)) ids.push(`aacharge:${a.three}:${pH}`)
  }
  AMINO_FACTS.forEach((_, i) => ids.push(`aafact:${i}`))
  return ids
}

describe('amino acids practice cards', () => {
  it('every card builds, with distinct choices and a valid answer', () => {
    for (const id of allIds()) {
      for (let k = 0; k < 5; k++) {
        const q = fromId(id)
        expect(q, id).not.toBeNull()
        expect(q!.topic).toBe('amino')
        expect(q!.choices.length, id).toBeGreaterThanOrEqual(3)
        expect(new Set(q!.choices).size, id).toBe(q!.choices.length)
        expect(q!.answer).toBeGreaterThanOrEqual(0)
        expect(q!.answer).toBeLessThan(q!.choices.length)
      }
    }
  })

  it('rejects made-up IDs', () => {
    expect(fromId('aafam:XYZ')).toBeNull()
    expect(fromId('aacharge:ASP:4')).toBeNull() // pH 4 is too close to Asp's side-chain pKa 3.90
    expect(fromId('aafact:999')).toBeNull()
  })

  it('every skill makes valid card IDs', () => {
    for (const [key, s] of Object.entries(AMINO_SKILLS)) {
      expect(SKILLS[key]).toBe(s)
      for (let k = 0; k < 40; k++) expect(fromId(s.random()), key).not.toBeNull()
    }
  })

  it('charge answers match the calculated charge, which is clear-cut at those pHs', () => {
    for (const a of AMINO)
      for (const pH of chargePHs(a)) {
        const q = fromId(`aacharge:${a.three}:${pH}`)!
        const exact = netCharge(a, pH)
        // At least one pH unit from every pKa, the average charge is within 0.2 of a whole number.
        expect(Math.abs(exact - Math.round(exact)), `${a.three} ${pH}`).toBeLessThan(0.2)
        expect(q.choices[q.answer]).toBe(fmtCharge(Math.round(exact)))
      }
  })

  it('every amino acid has at least two clear-cut pHs for charge cards', () => {
    for (const a of AMINO) expect(chargePHs(a).length, a.three).toBeGreaterThanOrEqual(2)
    expect(CHARGE_PHS).toContain(7.4)
  })

  it('pI answers match the shortcut and the exact calculation', () => {
    for (const a of AMINO) {
      const q = fromId(`aapi:${a.three}`)!
      expect(q.choices[q.answer]).toBe(fmt2(pIShortcut(a).pI))
      expect(Math.abs(Number(q.choices[q.answer]) - isoelectric(a))).toBeLessThan(0.03)
    }
  })

  it('family cards name the Lehninger family', () => {
    const tyr = fromId('aafam:TYR')!
    expect(tyr.choices[tyr.answer]).toMatch(/^Aromatic/)
    const his = fromId('aafam:HIS')!
    expect(his.choices[his.answer]).toMatch(/^Basic/)
    const cys = fromId('aafam:CYS')!
    expect(cys.choices[cys.answer]).toMatch(/^Polar/)
  })

  it('one-letter code cards use the real codes', () => {
    for (const a of AMINO) {
      const q = fromId(`aacode:${a.three}:one`)!
      expect(q.choices[q.answer]).toBe(a.one)
      const r = fromId(`aacode:${a.three}:name`)!
      expect(r.choices[r.answer]).toBe(a.name)
    }
    // Lysine is K; the tempting wrong answer L (leucine) is always offered.
    expect(fromId('aacode:LYS:one')!.choices).toContain('L')
  })

  it('side-chain descriptions match the 3D models (heavy-atom counts)', () => {
    const expected: Record<string, string> = {
      GLY: '', ALA: 'C', VAL: 'CCC', LEU: 'CCCC', ILE: 'CCCC', MET: 'CCCS', PRO: 'CCC', PHE: 'CCCCCCC', TYR: 'CCCCCCCO', TRP: 'CCCCCCCCCN',
      SER: 'CO', THR: 'CCO', CYS: 'CS', ASN: 'CCNO', GLN: 'CCCNO', ASP: 'CCOO', GLU: 'CCCOO', LYS: 'CCCCN', ARG: 'CCCCNNN', HIS: 'CCCCNN',
    }
    for (const a of AMINO) {
      const heavy = a.model.side.map((i) => a.model.atoms[i][0]).filter((el) => el !== 'H').sort().join('')
      expect(heavy, a.three).toBe(expected[a.three])
      expect(SIDE_DESC[a.three]).toBeTruthy()
    }
  })

  it('fact cards agree with the data', () => {
    // Of the basic side chains, His has the pKa closest to 7.4 (Cys, 8.37, is closer still, so
    // the card asks about basic side chains only).
    const closest = AMINO.filter((a) => a.family === 'basic').sort((x, y) => Math.abs(x.pKR! - 7.4) - Math.abs(y.pKR! - 7.4))[0]
    expect(closest.three).toBe('HIS')
    // Asp side chain at pH 6: deprotonated about 100 : 1 (10^(6 − 3.90) ≈ 126).
    expect(10 ** (6 - aminoByThree('ASP').pKR!)).toBeGreaterThan(80)
    expect(10 ** (6 - aminoByThree('ASP').pKR!)).toBeLessThan(200)
  })
})
