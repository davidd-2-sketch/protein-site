/* proteinPractice.test.ts — Proteins practice cards: every card builds, and every residue fact
   matches the real 4HHB structure file. */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { fromId, SKILLS } from '../src/practice/questions'
import { KEY_JOBS, PROTEIN_FACTS } from '../src/practice/protein'
import { BY_THREE, SIDE_CHAIN_LABEL } from '../src/protein/aminoAcids'
import { CHAINS } from '../src/protein/hemoglobin'

const cif = readFileSync(new URL('../reference/4hhb.cif', import.meta.url), 'utf8')
const residues = new Map<string, string>() // "A:87" -> "HIS"
for (const line of cif.split('\n')) {
  if (!line.startsWith('ATOM')) continue
  const f = line.split(/\s+/)
  if (f[3] === 'CA') residues.set(`${f[18]}:${f[16]}`, f[5])
}

const allIds = () => [
  ...KEY_JOBS.map((_, i) => `prores:${i}`),
  ...(['A', 'B'] as const).flatMap((c) => Array.from({ length: CHAINS[c].length }, (_, i) => `proclass:${c}:${i + 1}`)),
  ...['primary', 'secondary', 'tertiary', 'quaternary'].map((k) => `prolevel:${k}`),
  ...PROTEIN_FACTS.map((_, i) => `profact:${i}`),
]
const ans = (id: string) => {
  const q = fromId(id)!
  return q.choices[q.answer]
}

describe('Proteins practice cards', () => {
  it('every card builds, with a valid answer and distinct choices', () => {
    for (const id of allIds()) {
      const q = fromId(id)
      expect(q, id).not.toBeNull()
      expect(q!.topic).toBe('protein')
      expect(q!.choices.length, id).toBeGreaterThanOrEqual(3)
      expect(new Set(q!.choices).size, id).toBe(q!.choices.length)
      expect(q!.answer, id).toBeGreaterThanOrEqual(0)
      expect(q!.answer, id).toBeLessThan(q!.choices.length)
    }
  })
  it('random IDs from every skill rebuild', () => {
    const keys = Object.keys(SKILLS).filter((k) => SKILLS[k].topic === 'protein')
    expect(keys.sort()).toEqual(['proclass', 'profact', 'prolevel', 'prores'])
    for (const k of keys) for (let i = 0; i < 60; i++) expect(fromId(SKILLS[k].random()), k).not.toBeNull()
  })
  it('malformed IDs are rejected', () => {
    for (const id of ['prores:99', 'proclass:A:0', 'proclass:A:142', 'proclass:B:147', 'proclass:C:5', 'prolevel:fifth', 'profact:999'])
      expect(fromId(id), id).toBeNull()
  })
  it('every key residue is really that amino acid in 4HHB', () => {
    for (const k of KEY_JOBS) expect(residues.get(`${k.chain}:${k.seq}`), `${k.chain}${k.seq}`).toBe(k.three)
  })
  it('side-chain cards name the amino acid actually at that position in 4HHB', () => {
    for (const c of ['A', 'B'] as const)
      for (let seq = 1; seq <= CHAINS[c].length; seq++) {
        const q = fromId(`proclass:${c}:${seq}`)!
        const aa = BY_THREE.get(residues.get(`${c}:${seq}`)!)!
        expect(q.question, `${c}${seq}`).toContain(aa.name.toLowerCase())
        expect(q.choices[q.answer]).toBe(SIDE_CHAIN_LABEL[aa.sideChain])
      }
  })
  it('key answers match the sources', () => {
    expect(ans('prores:0')).toMatch(/heme iron/) // α His87: proximal
    expect(ans('prores:4')).toMatch(/valine/) // β Glu6
    expect(ans('prolevel:secondary')).toBe('Secondary structure')
    expect(ans('prolevel:quaternary')).toBe('Quaternary structure')
    expect(ans('proclass:B:6')).toBe('Acidic, negatively charged') // Glu6
    const fact = (start: string) => ans(`profact:${PROTEIN_FACTS.findIndex((f) => f.q.startsWith(start))}`)
    expect(fact('Which chain is longer')).toContain(`${CHAINS.B.length} amino acids vs ${CHAINS.A.length}`)
    expect(fact('In an α-helix')).toBe('i + 4')
    expect(fact('What shape')).toMatch(/sigmoidal/)
  })
})
