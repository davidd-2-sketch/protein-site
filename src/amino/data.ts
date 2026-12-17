/*
  data.ts — the 20 amino acids: names, codes, side-chain family, pKa values, and the
  charge math (Henderson–Hasselbalch).

  pKa values: Voet & Voet, Biochemistry, Table 4-1, which takes them from Dawson, Elliott,
  Elliott & Jones, "Data for Biochemical Research", 3rd ed. (Oxford, 1986). Other textbooks
  (Lehninger, McMurry) list values that differ by up to a few tenths; we use this one set
  throughout and say so on the page. Every pI on the site is CALCULATED from these pKa
  values (tests/amino.test.ts checks the textbook shortcut agrees), not copied from a table.

  Side-chain families follow Lehninger, like the rest of the site (src/protein/aminoAcids.ts).
*/
import { BY_THREE, SIDE_CHAIN_LABEL, type SideChainClass } from '../protein/aminoAcids'
import { MODELS } from './structures'
import type { AminoModel } from './types'

export interface IonGroup {
  /** What the group is called, e.g. "α-carboxyl" or "side chain (imidazole)". */
  name: string
  pKa: number
  /** 'acid': neutral when protonated, −1 when not (–COOH, –SH, –OH). 'base': +1 when protonated, neutral when not (–NH₃⁺). */
  kind: 'acid' | 'base'
  where: 'alpha-carboxyl' | 'alpha-amino' | 'side'
}

export interface AminoAcid {
  three: string
  one: string
  name: string
  family: SideChainClass
  /** pK₁ (α-COOH), pK₂ (α-NH₃⁺), pK_R (side chain) — Dawson et al. 1986 via Voet & Voet. */
  pK1: number
  pK2: number
  pKR?: number
  /** What the side chain's ionizable group is called. */
  rGroup?: string
  model: AminoModel
}

const T: [string, number, number, number?, string?][] = [
  ['GLY', 2.35, 9.78],
  ['ALA', 2.35, 9.87],
  ['VAL', 2.29, 9.74],
  ['LEU', 2.33, 9.74],
  ['ILE', 2.32, 9.76],
  ['MET', 2.13, 9.28],
  ['PRO', 1.95, 10.64],
  ['PHE', 2.2, 9.31],
  ['TRP', 2.46, 9.41],
  ['SER', 2.19, 9.21],
  ['THR', 2.09, 9.1],
  ['ASN', 2.14, 8.72],
  ['GLN', 2.17, 9.13],
  ['TYR', 2.2, 9.21, 10.46, 'phenol –OH'],
  ['CYS', 1.92, 10.7, 8.37, 'thiol –SH'],
  ['LYS', 2.16, 9.06, 10.54, 'ε-amino –NH₃⁺'],
  ['ARG', 1.82, 8.99, 12.48, 'guanidino'],
  ['HIS', 1.8, 9.33, 6.04, 'imidazole'],
  ['ASP', 1.99, 9.9, 3.9, 'β-carboxyl –COOH'],
  ['GLU', 2.1, 9.47, 4.07, 'γ-carboxyl –COOH'],
]

/** The 20 amino acids, in the order the page lists them (by family). */
const ORDER: SideChainClass[] = ['nonpolar', 'aromatic', 'polar', 'acidic', 'basic']
export const AMINO: AminoAcid[] = T.map(([three, pK1, pK2, pKR, rGroup]) => {
  const info = BY_THREE.get(three)!
  return {
    three,
    one: info.one,
    name: info.name,
    family: info.sideChain,
    pK1,
    pK2,
    pKR,
    rGroup,
    model: MODELS.find((m) => m.three === three)!,
  }
}).sort((a, b) => ORDER.indexOf(a.family) - ORDER.indexOf(b.family))

export const aminoByThree = (three: string) => AMINO.find((a) => a.three === three)!
export const FAMILY_ORDER = ORDER
export const FAMILY_LABEL = SIDE_CHAIN_LABEL
/** The short three-letter code as students write it, e.g. "Ala". */
export const short = (a: AminoAcid) => a.three[0] + a.three.slice(1).toLowerCase()

/** Which side chains ionize like an acid (lose H⁺ → −) or a base (gain H⁺ → +). */
const SIDE_KIND: Record<string, 'acid' | 'base'> = { ASP: 'acid', GLU: 'acid', CYS: 'acid', TYR: 'acid', LYS: 'base', ARG: 'base', HIS: 'base' }

/** Every ionizable group of an amino acid, lowest pKa first. */
export function groups(a: AminoAcid): IonGroup[] {
  const list: IonGroup[] = [
    { name: 'α-carboxyl (–COOH)', pKa: a.pK1, kind: 'acid', where: 'alpha-carboxyl' },
    { name: 'α-amino (–NH₃⁺)', pKa: a.pK2, kind: 'base', where: 'alpha-amino' },
  ]
  if (a.pKR !== undefined) list.push({ name: `side chain (${a.rGroup})`, pKa: a.pKR, kind: SIDE_KIND[a.three], where: 'side' })
  return list.sort((x, y) => x.pKa - y.pKa)
}

/** Fraction of a group still holding its proton at this pH (Henderson–Hasselbalch). */
export const protonatedFraction = (pKa: number, pH: number) => 1 / (1 + 10 ** (pH - pKa))

/** Average charge of one group at this pH. */
export const groupCharge = (g: IonGroup, pH: number) => (g.kind === 'base' ? protonatedFraction(g.pKa, pH) : protonatedFraction(g.pKa, pH) - 1)

/** Average net charge of the free amino acid at this pH. */
export const netCharge = (a: AminoAcid, pH: number) => groups(a).reduce((s, g) => s + groupCharge(g, pH), 0)

/** The isoelectric point: the pH where the average net charge is zero (found by bisection). */
export function isoelectric(a: AminoAcid): number {
  let lo = 0
  let hi = 14
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2
    if (netCharge(a, mid) > 0) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

/**
 * The textbook shortcut: average the two pKa values on either side of the neutral form.
 * (Write the groups lowest pKa first; the neutral form exists between the pKa where the charge
 * passes +1 → 0 and the one where it passes 0 → −1.)
 */
export function pIShortcut(a: AminoAcid): { pI: number; pair: [number, number] } {
  const gs = groups(a)
  // Fully protonated charge: +1 for each base group.
  let charge = gs.filter((g) => g.kind === 'base').length
  for (let i = 0; i < gs.length; i++) {
    charge -= 1 // each pKa passed removes one proton
    if (charge === 0) {
      const pair: [number, number] = [gs[i].pKa, gs[i + 1].pKa]
      return { pI: (pair[0] + pair[1]) / 2, pair }
    }
  }
  throw new Error(`no neutral form for ${a.three}`)
}

/** The form that dominates at this pH: is each group mostly protonated? */
export function majorForm(a: AminoAcid, pH: number) {
  const prot = (pKa: number) => pH < pKa
  return {
    carboxylH: prot(a.pK1),
    aminoH: prot(a.pK2),
    sideH: a.pKR !== undefined ? prot(a.pKR) : null,
  }
}

/** Charge of the major form (a whole number), e.g. Lys at pH 7 → +1. */
export function majorCharge(a: AminoAcid, pH: number) {
  const f = majorForm(a, pH)
  let q = (f.aminoH ? 1 : 0) + (f.carboxylH ? 0 : -1)
  if (f.sideH !== null) {
    const kind = SIDE_KIND[a.three]
    q += kind === 'base' ? (f.sideH ? 1 : 0) : f.sideH ? 0 : -1
  }
  return q
}

/** A number to two decimals, rounded the way a student would (2.945 → 2.95, not 2.94). */
export const fmt2 = (x: number) => (Math.round(x * 100 + 1e-6) / 100).toFixed(2)

/** A pH for display: one decimal (7.4), or two when it isn't on a tenth (a pI like 2.95). */
export const fmtPH = (x: number) => (Math.abs(x * 10 - Math.round(x * 10)) < 1e-6 ? x.toFixed(1) : fmt2(x))

/** "+1", "0", "−1" (with a real minus sign). */
export const fmtCharge = (q: number, digits = 0) => {
  const s = Math.abs(q).toFixed(digits)
  if (Number(s) === 0) return digits ? (0).toFixed(digits) : '0'
  return (q > 0 ? '+' : '−') + s
}

/** What each side chain looks like (checked against the 3D models in tests/aminoPractice.test.ts). */
export const SIDE_DESC: Record<string, string> = {
  GLY: 'just a hydrogen',
  ALA: 'a methyl group, –CH₃',
  VAL: 'three carbons, branched right at the first one',
  LEU: 'four carbons, branched at the second one',
  ILE: 'four carbons, branched at the first one (a second stereocenter)',
  MET: 'a chain with a sulfur partway along: –CH₂CH₂–S–CH₃',
  PRO: 'a ring: the side chain bonds back to the backbone nitrogen',
  PHE: '–CH₂– and a benzene ring',
  TYR: 'a benzene ring with an –OH at the far end',
  TRP: 'two fused rings, one of them holding an N–H (indole)',
  SER: '–CH₂OH',
  THR: '–CH(OH)CH₃ (a second stereocenter)',
  CYS: '–CH₂SH, a thiol',
  ASN: 'an amide: –CH₂C(=O)NH₂',
  GLN: 'an amide one carbon longer: –CH₂CH₂C(=O)NH₂',
  ASP: 'a carboxylic acid: –CH₂COOH',
  GLU: 'a carboxylic acid one carbon longer: –CH₂CH₂COOH',
  LYS: 'four CH₂ groups ending in an amino group',
  ARG: 'three CH₂ groups and a guanidino group (three nitrogens)',
  HIS: 'an imidazole: a five-membered ring with two nitrogens',
}
