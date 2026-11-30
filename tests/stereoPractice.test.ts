import { describe, expect, it } from 'vitest'
import { fromId, SKILLS, skillsFor } from '../src/practice/questions'
import { stereoVariety } from '../src/practice/stereo'
import { buildAdaptiveRound } from '../src/practice/adapt'

const STEREO = skillsFor('stereo')

describe('stereochemistry practice cards', () => {
  it('has many kinds of card', () => {
    expect(STEREO.length).toBeGreaterThanOrEqual(12)
  })

  for (const k of STEREO)
    it(`${k}: 60 random cards rebuild from their IDs and are well formed`, () => {
      for (let i = 0; i < 60; i++) {
        const id = SKILLS[k].random()
        const q = fromId(id)
        expect(q, id).not.toBeNull()
        expect(q!.id).toBe(id)
        expect(q!.topic).toBe('stereo')
        if (q!.interaction) {
          expect(q!.interaction.kind).toBe('click-stereo')
          continue
        }
        expect(q!.choices.length, id).toBeGreaterThanOrEqual(2)
        expect(new Set(q!.choices).size, `${id} duplicate choices`).toBe(q!.choices.length)
        expect(q!.answer, id).toBeGreaterThanOrEqual(0)
        expect(q!.answer, id).toBeLessThan(q!.choices.length)
        expect(q!.explain.length).toBeGreaterThan(10)
        // The question must not give the answer away.
        const ans = q!.choices[q!.answer]
        if (ans === 'R' || ans === 'S') expect(q!.question, id).not.toMatch(/\([^)]*[RS][^)]*\)-/)
        if (k === 'stchiral') expect(q!.question, id).not.toMatch(/meso/)
        if (k === 'stsugar') expect(q!.question).not.toContain(ans)
      }
    })

  it('offers a lot of variety (thousands of distinct cards)', () => {
    const v = stereoVariety()
    const total = Object.values(v).reduce((a, b) => a + b, 0)
    expect(total).toBeGreaterThan(5000)
    for (const [k, n] of Object.entries(v)) expect(n, k).toBeGreaterThan(10)
  })

  it('malformed IDs are rejected, not crashed on', () => {
    for (const id of ['strs:nope:0:0:0', 'strs:ala:99:1:0', 'stfis:mehex:0:3', 'stepi:ala:0:1', 'stsugar:dglc:999', 'stfact:999', 'stopt:9:0:0'])
      expect(fromId(id), id).toBeNull()
  })

  it('spot checks: L-cysteine is R; D-glucose is D; glucose vs mannose are C2 epimers', () => {
    const cysCa = fromId('stfis:cys:0:1')!
    expect(cysCa.choices[cysCa.answer]).toBe('R')
    const dl = fromId('stdl:dglc:0')!
    expect(dl.choices[dl.answer]).toBe('D')
    // D-glucose (mask 0) vs flipping its C2 mark: the C2 mark is the LAST chiral mark written in its SMILES.
    const epi = fromId('stepi:dglc:0:8')!
    expect(epi.choices[epi.answer]).toBe('Epimers at C2')
  })

  it('a Stereochemistry round mixes several kinds of card without repeats', () => {
    const round = buildAdaptiveRound(['stereo'], {}, {}, [], 10)
    expect(round.length).toBe(10)
    expect(new Set(round.map((q) => q.id)).size).toBe(10)
    expect(new Set(round.map((q) => q.id.split(':')[0])).size).toBeGreaterThanOrEqual(5)
  })
})
