/*
  forms.ts — build the 3D model of an amino acid in a given protonation state.

  PubChem's model is the neutral molecule (–NH₂, –COOH). For any pH we take the form that
  dominates there (each group protonated if pH < its pKa) and:
    • remove the H from an acid group that has lost its proton (–COO⁻, –S⁻, –O⁻);
    • add an H to a base group that has gained one (–NH₃⁺, Lys, Arg, His), placed straight
      away from that atom's other bonds (see scripts/make-amino-acids.mjs).
  Everything else stays exactly where PubChem put it, so switching pH never moves the molecule.

  Charges are marked on one atom per group. For carboxylates and Arg/His the charge is really
  shared (resonance); the page says so.
*/
import type { SMolecule, Vec3 } from '../stereo/smiles'
import { majorForm, type AminoAcid } from './data'

export interface ChargeMark {
  atom: number
  sign: 1 | -1
  /** Which group this is, for labels. */
  where: 'alpha-carboxyl' | 'alpha-amino' | 'side'
}

export interface AminoForm {
  mol: SMolecule
  /** Atom indices in `mol` (after any H was removed or added). */
  ca: number
  n: number
  c: number
  /** Side-chain atoms (glycine: its second H). */
  side: number[]
  charges: ChargeMark[]
  /** Net charge of this form (a whole number). */
  charge: number
}

export interface Protonation {
  carboxylH: boolean
  aminoH: boolean
  sideH: boolean | null
}

export function formAt(a: AminoAcid, pH: number): AminoForm {
  return buildForm(a, majorForm(a, pH))
}

export function buildForm(a: AminoAcid, p: Protonation): AminoForm {
  const m = a.model
  const remove = new Set<number>()
  const extra: { from: number; pos: Vec3 }[] = []
  const marks: { atom: number; sign: 1 | -1; where: ChargeMark['where'] }[] = []

  if (!p.carboxylH) {
    remove.add(m.hxt)
    marks.push({ atom: m.oxt, sign: -1, where: 'alpha-carboxyl' })
  }
  if (p.aminoH) {
    extra.push({ from: m.n, pos: m.nAddH })
    marks.push({ atom: m.n, sign: 1, where: 'alpha-amino' })
  }
  const site = m.site
  if (site && p.sideH !== null) {
    if (site.kind === 'acid' && !p.sideH) {
      remove.add(site.h)
      marks.push({ atom: site.atom, sign: -1, where: 'side' })
    }
    if (site.kind === 'base' && p.sideH) {
      extra.push({ from: site.atom, pos: site.addH })
      marks.push({ atom: site.atom, sign: 1, where: 'side' })
    }
  }

  // New index for every kept atom.
  const index = new Map<number, number>()
  const atoms: SMolecule['atoms'] = []
  m.atoms.forEach(([el, x, y, z], i) => {
    if (remove.has(i)) return
    index.set(i, atoms.length)
    atoms.push({ el, pos: [x, y, z] })
  })
  const bonds: SMolecule['bonds'] = m.bonds.filter(([x, y]) => !remove.has(x) && !remove.has(y)).map(([x, y, o]) => [index.get(x)!, index.get(y)!, o])
  const addedSide: number[] = []
  for (const e of extra) {
    if (e.from !== m.n) addedSide.push(atoms.length)
    bonds.push([index.get(e.from)!, atoms.length, 1])
    atoms.push({ el: 'H', pos: e.pos })
  }
  return {
    mol: { atoms, bonds },
    ca: index.get(m.ca)!,
    n: index.get(m.n)!,
    c: index.get(m.c)!,
    side: [...m.side.filter((i) => !remove.has(i)).map((i) => index.get(i)!), ...addedSide],
    charges: marks.map((k) => ({ ...k, atom: index.get(k.atom)! })),
    charge: marks.reduce((s, k) => s + k.sign, 0),
  }
}

/** The uncharged molecule (–NH₂, –COOH, neutral side chain), the way it is usually drawn. */
export const neutralForm = (a: AminoAcid) => buildForm(a, { carboxylH: true, aminoH: false, sideH: a.model.site ? a.model.site.kind === 'acid' : null })
