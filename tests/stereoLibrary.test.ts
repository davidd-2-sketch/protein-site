import { describe, expect, it } from 'vitest'
import { descriptor, isChiral, neighborsOf, relationship, stereocenters } from '../src/stereo/cip'
import { chiralMarks, configLabel, dOrL, fischerOf, flipSmiles, isomer, isomerName, LIBRARY, libById, namedConfig } from '../src/stereo/library'
import { vec } from '../src/stereo/smiles'

describe('stereochemistry practice library', () => {
  for (const e of LIBRARY) {
    it(`${e.name}: every R/S (with its locant) matches PubChem's name ${e.iupac}`, () => {
      const named = namedConfig(e.iupac)
      const cs = stereocenters(e.model)
      expect(cs.length, 'number of stereocenters').toBe(named.length)
      for (const n of named) {
        const atom = n.loc ? e.numbering[n.loc - 1] : cs[0]
        expect(cs, `C${n.loc} is a stereocenter`).toContain(atom)
        expect(descriptor(e.model, atom), `C${n.loc}`).toBe(n.d)
      }
    })
    it(`${e.name}: sensible 3D geometry (no clashes)`, () => {
      const a = e.model.atoms
      for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) expect(Math.hypot(...vec.sub(a[i].pos, a[j].pos))).toBeGreaterThan(0.8)
      a.forEach((_, i) => {
        const nb = neighborsOf(e.model, i)
        for (let x = 0; x < nb.length; x++)
          for (let y = x + 1; y < nb.length; y++) {
            const u = vec.norm(vec.sub(a[nb[x]].pos, a[i].pos))
            const v = vec.norm(vec.sub(a[nb[y]].pos, a[i].pos))
            const ang = (Math.acos(vec.dot(u, v)) * 180) / Math.PI
            expect(ang).toBeGreaterThan(105)
            expect(ang).toBeLessThan(125)
          }
      })
    })
    if (chiralMarks(e.smiles))
      it(`${e.name}: flipping one @/@@ mark inverts exactly that stereocenter`, () => {
        const cs = stereocenters(e.model)
        for (let k = 0; k < chiralMarks(e.smiles); k++) {
          const m = isomer(e, 1 << k)
          const changed = cs.filter((c) => descriptor(m, c) !== descriptor(e.model, c))
          expect(changed.length).toBe(1)
        }
        expect(flipSmiles(e.smiles, 0)).toBe(e.smiles)
      })
  }

  it('the amino acids in proteins are L; all are S except cysteine (R)', () => {
    for (const e of LIBRARY.filter((x) => x.group === 'amino' && x.id !== 'gly')) {
      expect(dOrL(e, e.model), e.name).toBe('L')
      const ca = e.numbering[1]
      expect(descriptor(e.model, ca), e.name).toBe(e.id === 'cys' ? 'R' : 'S')
    }
    expect(isChiral(libById('gly')!.model)).toBe(false)
  })

  it('the D sugars are D, L-glyceraldehyde is L, and the enantiomer of a D sugar is L', () => {
    for (const e of LIBRARY.filter((x) => x.group === 'sugar')) {
      expect(dOrL(e, e.model), e.name).toBe(e.name.startsWith('L-') ? 'L' : 'D')
      const all = (1 << chiralMarks(e.smiles)) - 1
      expect(dOrL(e, isomer(e, all)), `${e.name} flipped`).toBe(e.name.startsWith('L-') ? 'D' : 'L')
    }
  })

  it('D-glucose Fischer: OH right, left, right, right (C2–C5)', () => {
    const g = libById('dglc')!
    const f = fischerOf(g, g.model)!
    expect(f.top).toBe('CHO')
    expect(f.rows.map((r) => (r.right === 'OH' ? 'R' : 'L')).join('')).toBe('RLRR')
  })

  it('sugar relationships: glucose/mannose C2 epimers, glucose/galactose C4 epimers', () => {
    const g = libById('dglc')!
    // Flipping C2 of D-glucose gives D-mannose; flipping C4 gives D-galactose.
    const flipAt = (loc: number) => {
      const atom = g.numbering[loc - 1]
      for (let k = 0; k < chiralMarks(g.smiles); k++) {
        const m = isomer(g, 1 << k)
        if (descriptor(m, atom) !== descriptor(g.model, atom)) return 1 << k
      }
      return -1
    }
    expect(isomerName(g, flipAt(2))).toBe('D-mannose')
    expect(isomerName(g, flipAt(4))).toBe('D-galactose')
    expect(isomerName(g, 15)).toBe('L-glucose')
    expect(relationship(g.model, isomer(g, 15))).toBe('enantiomers')
    expect(relationship(g.model, isomer(g, flipAt(2)))).toBe('diastereomers')
  })

  it('meso forms: 2,3-dibromobutane and 2,3-butanediol', () => {
    const d = libById('dibr')!
    expect(isChiral(d.model)).toBe(false)
    expect(relationship(d.model, isomer(d, 3))).toBe('identical') // meso is its own mirror image
    const rr = isomer(d, 1)
    expect(isChiral(rr)).toBe(true)
    expect(relationship(rr, isomer(d, 2))).toBe('enantiomers')
    expect(relationship(libById('diol')!.model, libById('mdiol')!.model)).toBe('diastereomers')
    expect(isomerName(libById('diol')!, 1)).toBe('meso-2,3-butanediol')
  })

  it('names isomers with IUPAC locants', () => {
    const t = libById('thr')!
    expect(configLabel(t, t.model)).toBe('(2S,3R)')
    expect(isomerName(libById('ala')!, 1)).toBe('D-alanine')
    expect(isomerName(libById('but2ol')!, 1)).toBe('(S)-2-butanol')
  })
})
