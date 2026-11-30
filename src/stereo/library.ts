/*
  library.ts — the molecules used by Stereochemistry practice cards.

  Orgo 1 and biochem staples: the open-chain amino acids, open-chain sugars (tetroses,
  pentoses, hexoses, fructose), classic Orgo 1 examples (2-butanol, 2,3-dibromobutane,
  2,3-butanediol…), and a few metabolites (L-malate, isocitrate, 3-hydroxybutyrate).

  Each one is PubChem's isomeric SMILES and IUPAC name (by CID; see reference/README.md).
  Any other stereoisomer is made by flipping chosen @/@@ marks in the SMILES (flipSmiles),
  which inverts exactly those stereocenters. tests/stereoLibrary.test.ts checks every R/S,
  every locant, every D/L, and that flipping works.

  `numbering` lists heavy atoms in IUPAC order (C1, C2, …) so we can say "C3" correctly. For
  amino acids and sugars it is worked out automatically (C1 = the COOH / carbonyl end).
*/
import { constitutionClasses, configSignature, descriptor, neighborsOf, stereocenters } from './cip'
import { fischer, type Fischer } from './fischer'
import { fromSmiles, type SMolecule } from './smiles'

export type LibGroup = 'amino' | 'sugar' | 'orgo' | 'bio'

export interface LibEntry {
  id: string
  name: string
  cid: number
  smiles: string
  iupac: string
  group: LibGroup
  /** IUPAC numbering (heavy-atom indices for C1, C2, …), for molecules not numbered automatically. */
  numbering?: number[]
  /** Side chain as students write it (amino acids), for the bottom of the Fischer projection. */
  side?: string
  /** Short context shown in explanations. */
  note?: string
}

/* All SMILES and IUPAC names as given by PubChem (retrieved 2026-11-29 unless noted). */
const E: LibEntry[] = [
  // ---- amino acids (L forms; glycine is achiral)
  { id: 'ala', name: 'L-alanine', cid: 5950, smiles: 'C[C@@H](C(=O)O)N', iupac: '(2S)-2-aminopropanoic acid', group: 'amino', side: 'CH₃' },
  { id: 'ser', name: 'L-serine', cid: 5951, smiles: 'C([C@@H](C(=O)O)N)O', iupac: '(2S)-2-amino-3-hydroxypropanoic acid', group: 'amino', side: 'CH₂OH' },
  { id: 'cys', name: 'L-cysteine', cid: 5862, smiles: 'C([C@@H](C(=O)O)N)S', iupac: '(2R)-2-amino-3-sulfanylpropanoic acid', group: 'amino', side: 'CH₂SH', note: 'L-cysteine is R: sulfur (atomic number 16) outranks the COOH carbon’s oxygens.' },
  { id: 'val', name: 'L-valine', cid: 6287, smiles: 'CC(C)[C@@H](C(=O)O)N', iupac: '(2S)-2-amino-3-methylbutanoic acid', group: 'amino', side: 'CH(CH₃)₂' },
  { id: 'leu', name: 'L-leucine', cid: 6106, smiles: 'CC(C)C[C@@H](C(=O)O)N', iupac: '(2S)-2-amino-4-methylpentanoic acid', group: 'amino', side: 'CH₂CH(CH₃)₂' },
  { id: 'ile', name: 'L-isoleucine', cid: 6306, smiles: 'CC[C@H](C)[C@@H](C(=O)O)N', iupac: '(2S,3S)-2-amino-3-methylpentanoic acid', group: 'amino', side: 'CH(CH₃)CH₂CH₃' },
  { id: 'thr', name: 'L-threonine', cid: 6288, smiles: 'C[C@H]([C@@H](C(=O)O)N)O', iupac: '(2S,3R)-2-amino-3-hydroxybutanoic acid', group: 'amino', side: 'CH(OH)CH₃' },
  { id: 'met', name: 'L-methionine', cid: 6137, smiles: 'CSCC[C@@H](C(=O)O)N', iupac: '(2S)-2-amino-4-methylsulfanylbutanoic acid', group: 'amino', side: 'CH₂CH₂SCH₃' },
  { id: 'asp', name: 'L-aspartic acid', cid: 5960, smiles: 'C([C@@H](C(=O)O)N)C(=O)O', iupac: '(2S)-2-aminobutanedioic acid', group: 'amino', side: 'CH₂COOH' },
  { id: 'glu', name: 'L-glutamic acid', cid: 33032, smiles: 'C(CC(=O)O)[C@@H](C(=O)O)N', iupac: '(2S)-2-aminopentanedioic acid', group: 'amino', side: 'CH₂CH₂COOH' },
  { id: 'asn', name: 'L-asparagine', cid: 6267, smiles: 'C([C@@H](C(=O)O)N)C(=O)N', iupac: '(2S)-2,4-diamino-4-oxobutanoic acid', group: 'amino', side: 'CH₂CONH₂' },
  { id: 'gln', name: 'L-glutamine', cid: 5961, smiles: 'C(CC(=O)N)[C@@H](C(=O)O)N', iupac: '(2S)-2,5-diamino-5-oxopentanoic acid', group: 'amino', side: 'CH₂CH₂CONH₂' },
  { id: 'lys', name: 'L-lysine', cid: 5962, smiles: 'C(CCN)C[C@@H](C(=O)O)N', iupac: '(2S)-2,6-diaminohexanoic acid', group: 'amino', side: '(CH₂)₄NH₂' },
  { id: 'arg', name: 'L-arginine', cid: 6322, smiles: 'C(C[C@@H](C(=O)O)N)CN=C(N)N', iupac: '(2S)-2-amino-5-(diaminomethylideneamino)pentanoic acid', group: 'amino', side: '(CH₂)₃NHC(=NH)NH₂' },
  { id: 'gly', name: 'glycine', cid: 750, smiles: 'C(C(=O)O)N', iupac: '2-aminoacetic acid', group: 'amino', side: 'H' },

  // ---- sugars (open-chain forms)
  { id: 'dgla', name: 'D-glyceraldehyde', cid: 79014, smiles: 'C([C@H](C=O)O)O', iupac: '(2R)-2,3-dihydroxypropanal', group: 'sugar' },
  { id: 'lgla', name: 'L-glyceraldehyde', cid: 439723, smiles: 'C([C@@H](C=O)O)O', iupac: '(2S)-2,3-dihydroxypropanal', group: 'sugar' },
  { id: 'dery', name: 'D-erythrose', cid: 94176, smiles: 'C([C@H]([C@H](C=O)O)O)O', iupac: '(2R,3R)-2,3,4-trihydroxybutanal', group: 'sugar' },
  { id: 'dthr', name: 'D-threose', cid: 439665, smiles: 'C([C@H]([C@@H](C=O)O)O)O', iupac: '(2S,3R)-2,3,4-trihydroxybutanal', group: 'sugar' },
  { id: 'drib', name: 'D-ribose', cid: 5311110, smiles: 'C([C@H]([C@H]([C@H](C=O)O)O)O)O', iupac: '(2R,3R,4R)-2,3,4,5-tetrahydroxypentanal', group: 'sugar', note: 'D-ribose is the sugar in RNA.' },
  { id: 'dara', name: 'D-arabinose', cid: 66308, smiles: 'C([C@H]([C@H]([C@@H](C=O)O)O)O)O', iupac: '(2S,3R,4R)-2,3,4,5-tetrahydroxypentanal', group: 'sugar' },
  { id: 'dxyl', name: 'D-xylose', cid: 644160, smiles: 'C([C@H]([C@@H]([C@H](C=O)O)O)O)O', iupac: '(2R,3S,4R)-2,3,4,5-tetrahydroxypentanal', group: 'sugar' },
  { id: 'dlyx', name: 'D-lyxose', cid: 65550, smiles: 'C([C@H]([C@@H]([C@@H](C=O)O)O)O)O', iupac: '(2S,3S,4R)-2,3,4,5-tetrahydroxypentanal', group: 'sugar' },
  { id: 'dglc', name: 'D-glucose', cid: 107526, smiles: 'C([C@H]([C@H]([C@@H]([C@H](C=O)O)O)O)O)O', iupac: '(2R,3S,4R,5R)-2,3,4,5,6-pentahydroxyhexanal', group: 'sugar', note: 'D-glucose: blood sugar, and the building block of starch and cellulose.' },
  { id: 'dman', name: 'D-mannose', cid: 161658, smiles: 'C([C@H]([C@H]([C@@H]([C@@H](C=O)O)O)O)O)O', iupac: '(2S,3S,4R,5R)-2,3,4,5,6-pentahydroxyhexanal', group: 'sugar' },
  { id: 'dgal', name: 'D-galactose', cid: 3037556, smiles: 'C([C@H]([C@@H]([C@@H]([C@H](C=O)O)O)O)O)O', iupac: '(2R,3S,4S,5R)-2,3,4,5,6-pentahydroxyhexanal', group: 'sugar', note: 'D-galactose is half of lactose (milk sugar).' },
  { id: 'dfru', name: 'D-fructose', cid: 5984, smiles: 'C([C@H]([C@H]([C@@H](C(=O)CO)O)O)O)O', iupac: '(3S,4R,5R)-1,3,4,5,6-pentahydroxyhexan-2-one', group: 'sugar', note: 'D-fructose is a ketose: its C=O is at C2.' },
  { id: 'derl', name: 'D-erythrulose', cid: 5460177, smiles: 'C([C@H](C(=O)CO)O)O', iupac: '(3R)-1,3,4-trihydroxybutan-2-one', group: 'sugar' },

  // ---- Orgo 1 classics
  { id: 'cbrclf', name: '(R)-bromochlorofluoromethane', cid: 57518771, smiles: '[C@@H](F)(Cl)Br', iupac: '(R)-bromo-chloro-fluoromethane', group: 'orgo', numbering: [0] },
  { id: 'but2ol', name: '(R)-2-butanol', cid: 84682, smiles: 'CC[C@@H](C)O', iupac: '(2R)-butan-2-ol', group: 'orgo', numbering: [3, 2, 1, 0] },
  { id: 'clbut', name: '(R)-2-chlorobutane', cid: 23616278, smiles: 'CC[C@@H](C)Cl', iupac: '(2R)-2-chlorobutane', group: 'orgo', numbering: [3, 2, 1, 0] },
  { id: 'brbut', name: '(S)-2-bromobutane', cid: 12236140, smiles: 'CC[C@H](C)Br', iupac: '(2S)-2-bromobutane', group: 'orgo', numbering: [3, 2, 1, 0] },
  { id: 'butam', name: '(R)-2-butanamine', cid: 2724537, smiles: 'CC[C@@H](C)N', iupac: '(2R)-butan-2-amine', group: 'orgo', numbering: [3, 2, 1, 0] },
  { id: 'mehex', name: '(S)-3-methylhexane', cid: 638046, smiles: 'CCC[C@@H](C)CC', iupac: '(3S)-3-methylhexane', group: 'orgo', numbering: [6, 5, 3, 2, 1, 0], note: 'Only carbons and hydrogens, yet chiral: methyl, ethyl and propyl are all different.' },
  { id: 'mebut', name: '(S)-2-methylbutanoic acid', cid: 448893, smiles: 'CC[C@H](C)C(=O)O', iupac: '(2S)-2-methylbutanoic acid', group: 'orgo', numbering: [4, 2, 1, 0] },
  { id: 'dibr', name: 'meso-2,3-dibromobutane', cid: 98508, smiles: 'C[C@H]([C@H](C)Br)Br', iupac: '(2R,3S)-2,3-dibromobutane', group: 'orgo', numbering: [0, 1, 2, 3] },
  { id: 'diol', name: '(2R,3R)-2,3-butanediol', cid: 225936, smiles: 'C[C@H]([C@@H](C)O)O', iupac: '(2R,3R)-butane-2,3-diol', group: 'orgo', numbering: [0, 1, 2, 3] },
  { id: 'mdiol', name: 'meso-2,3-butanediol', cid: 220010, smiles: 'C[C@H]([C@H](C)O)O', iupac: '(2R,3S)-butane-2,3-diol', group: 'orgo', numbering: [0, 1, 2, 3] },
  { id: 'clbol', name: '(2R,3S)-3-chloro-2-butanol', cid: 11389370, smiles: 'C[C@H]([C@H](C)Cl)O', iupac: '(2R,3S)-3-chlorobutan-2-ol', group: 'orgo', numbering: [0, 1, 2, 3], note: 'Two different stereocenters, so no meso form: four stereoisomers.' },
  { id: 'prop2ol', name: '2-propanol', cid: 3776, smiles: 'CC(C)O', iupac: 'propan-2-ol', group: 'orgo', numbering: [0, 1, 2] },
  { id: 'tart', name: 'L-(+)-tartaric acid', cid: 444305, smiles: '[C@@H]([C@H](C(=O)O)O)(C(=O)O)O', iupac: '(2R,3R)-2,3-dihydroxybutanedioic acid', group: 'orgo', numbering: [6, 0, 1, 2] },

  // ---- metabolites (biochem)
  { id: 'lac', name: 'L-lactic acid', cid: 107689, smiles: 'C[C@@H](C(=O)O)O', iupac: '(2S)-2-hydroxypropanoic acid', group: 'bio', numbering: [2, 1, 0], note: 'Made by muscles during hard exercise.' },
  { id: 'mal', name: 'L-malic acid', cid: 222656, smiles: 'C([C@@H](C(=O)O)O)C(=O)O', iupac: '(2S)-2-hydroxybutanedioic acid', group: 'bio', numbering: [2, 1, 0, 6], note: 'L-malate is a citric acid cycle intermediate.' },
  { id: 'icit', name: 'D-threo-isocitric acid', cid: 5318532, smiles: 'C([C@@H]([C@H](C(=O)O)O)C(=O)O)C(=O)O', iupac: '(1R,2S)-1-hydroxypropane-1,2,3-tricarboxylic acid', group: 'bio', numbering: [2, 1, 0], note: 'The isomer aconitase makes from citrate in the citric acid cycle.' },
  { id: 'hbut', name: '(R)-3-hydroxybutanoic acid', cid: 92135, smiles: 'C[C@H](CC(=O)O)O', iupac: '(3R)-3-hydroxybutanoic acid', group: 'bio', numbering: [3, 2, 1, 0], note: 'A ketone body: the R form is the one your liver makes.' },
  { id: 'mev', name: '(R)-mevalonic acid', cid: 439230, smiles: 'C[C@@](CCO)(CC(=O)O)O', iupac: '(3R)-3,5-dihydroxy-3-methylpentanoic acid', group: 'bio', numbering: [6, 5, 1, 2, 3], note: 'The precursor of cholesterol; statins block the enzyme that makes it.' },
  { id: 'glyac', name: 'D-glyceric acid', cid: 439194, smiles: 'C([C@H](C(=O)O)O)O', iupac: '(2R)-2,3-dihydroxypropanoic acid', group: 'bio', numbering: [2, 1, 0] },
]

/* ---------------------------------------------------------------- numbering */
const isC = (m: SMolecule, i: number) => m.atoms[i].el === 'C'
const bondOrder = (m: SMolecule, a: number, b: number) => m.bonds.find((x) => (x[0] === a && x[1] === b) || (x[0] === b && x[1] === a))?.[2] ?? 0
const carbonyl = (m: SMolecule, c: number) => neighborsOf(m, c).some((k) => m.atoms[k].el === 'O' && bondOrder(m, c, k) === 2)

/** Amino acids: C1 = the carboxyl carbon on the α-carbon, C2 = Cα, then along the side chain. */
function aminoNumbering(m: SMolecule): number[] {
  const ca = m.atoms.findIndex(
    (_, i) => isC(m, i) && neighborsOf(m, i).some((k) => m.atoms[k].el === 'N') && neighborsOf(m, i).some((k) => isC(m, k) && carbonyl(m, k) && neighborsOf(m, k).filter((o) => m.atoms[o].el === 'O').length === 2),
  )
  const c1 = neighborsOf(m, ca).find((k) => isC(m, k) && carbonyl(m, k))!
  const out = [c1, ca]
  let prev = ca
  let cur = neighborsOf(m, ca).find((k) => isC(m, k) && k !== c1)
  while (cur !== undefined) {
    out.push(cur)
    const next = neighborsOf(m, cur).filter((k) => isC(m, k) && k !== prev)
    prev = cur
    cur = next[0]
  }
  return out
}

/** Sugars (unbranched): the carbon chain, numbered from the end nearest the C=O. */
function sugarNumbering(m: SMolecule): number[] {
  const carbons = m.atoms.map((_, i) => i).filter((i) => isC(m, i))
  const cn = (i: number) => neighborsOf(m, i).filter((k) => isC(m, k))
  const ends = carbons.filter((i) => cn(i).length === 1)
  const walk = (start: number) => {
    const path = [start]
    let prev = -1
    let cur = start
    for (;;) {
      const next = cn(cur).find((k) => k !== prev)
      if (next === undefined) break
      path.push(next)
      prev = cur
      cur = next
    }
    return path
  }
  const paths = ends.map(walk)
  const firstCarbonyl = (p: number[]) => p.findIndex((c) => carbonyl(m, c))
  return paths.sort((a, b) => firstCarbonyl(a) - firstCarbonyl(b))[0]
}

/* ---------------------------------------------------------------- stereoisomers */

/** Flip the @/@@ marks of the chiral atoms whose order-of-appearance bit is set in `mask`. */
export function flipSmiles(smiles: string, mask: number): string {
  let k = -1
  return smiles.replace(/\[([A-Z][a-z]?)(@@|@)/g, (_, el: string, mark: string) => {
    k++
    const flip = (mask >> k) & 1
    return `[${el}${flip ? (mark === '@' ? '@@' : '@') : mark}`
  })
}

/** How many chiral marks a SMILES has (so masks run 0 … 2ⁿ − 1). */
export const chiralMarks = (smiles: string) => (smiles.match(/\[[A-Z][a-z]?@/g) ?? []).length

export interface LibMolecule extends LibEntry {
  model: SMolecule
  numbering: number[]
}

const cache = new Map<string, SMolecule>()
function modelFor(smiles: string) {
  let m = cache.get(smiles)
  if (!m) cache.set(smiles, (m = fromSmiles(smiles)))
  return m
}

export const LIBRARY: LibMolecule[] = E.map((e) => {
  const model = modelFor(e.smiles)
  const numbering = e.numbering ?? (e.group === 'amino' ? aminoNumbering(model) : e.group === 'sugar' ? sugarNumbering(model) : [])
  return { ...e, model, numbering }
})
export const libById = (id: string) => LIBRARY.find((m) => m.id === id) ?? null

/** One stereoisomer of a library molecule (mask 0 = the molecule itself). */
export function isomer(e: LibMolecule, mask: number): SMolecule {
  return mask ? modelFor(flipSmiles(e.smiles, mask)) : e.model
}

/** "C3" for an atom, from the IUPAC numbering (or the atom itself if it isn't numbered). */
export const locant = (e: LibMolecule, atom: number) => {
  const i = e.numbering.indexOf(atom)
  return i >= 0 ? `C${i + 1}` : 'the stereocenter'
}

/** "(2R,3S)" for an isomer, in IUPAC order. */
export function configLabel(e: LibMolecule, m: SMolecule) {
  const cs = stereocenters(m)
  if (!cs.length) return ''
  if (cs.length === 1 && e.numbering.length <= 1) return `(${descriptor(m, cs[0])})`
  const ordered = [...cs].sort((a, b) => e.numbering.indexOf(a) - e.numbering.indexOf(b))
  return `(${ordered.map((c) => `${e.numbering.indexOf(c) + 1}${descriptor(m, c)}`).join(',')})`
}

/** The R/S labels in PubChem's IUPAC name, e.g. "(2S,3R)-…" → [{2,S},{3,R}]; "(R)-…" → [{0,R}]. */
export function namedConfig(iupac: string): { loc: number; d: 'R' | 'S' }[] {
  const m = /^\(([0-9RS,]+)\)-/.exec(iupac)
  if (!m) return []
  return m[1].split(',').map((p) => {
    const x = /^(\d*)([RS])$/.exec(p)!
    return { loc: x[1] ? Number(x[1]) : 0, d: x[2] as 'R' | 'S' }
  })
}

/* ---------------------------------------------------------------- Fischer, D and L */

/** The Fischer projection of an isomer (amino acids and sugars). */
export function fischerOf(e: LibMolecule, m: SMolecule): Fischer | null {
  if (e.group !== 'amino' && e.group !== 'sugar') return null
  const cs = new Set(stereocenters(m))
  // Amino acids: COOH on top, the side chain (as one group) at the bottom.
  const chain = e.group === 'amino' ? e.numbering.slice(0, 3) : e.numbering
  if (chain.length < 3) return null
  const f = fischer(m, chain, (a) => cs.has(a))
  return e.group === 'amino' && e.side ? { ...f, bottom: e.side } : f
}

/** D or L, read from the Fischer projection (null if the molecule has no stereocenter). */
export function dOrL(e: LibMolecule, m: SMolecule): 'D' | 'L' | null {
  const f = fischerOf(e, m)
  if (!f) return null
  const stereoRows = f.rows.filter((r) => r.stereo)
  if (!stereoRows.length) return null
  if (e.group === 'amino') return stereoRows[0].left === 'NH₂' ? 'L' : 'D'
  // Sugars: the stereocenter farthest from the carbonyl (lowest in the drawing).
  const last = stereoRows[stereoRows.length - 1]
  return last.right === 'OH' ? 'D' : 'L'
}

/* ---------------------------------------------------------------- names */

/** A student-friendly name for an isomer: its own name, a known relative's, or "(2S,3R)-…". */
export function isomerName(e: LibMolecule, mask: number): string {
  if (!mask) return e.name
  const m = isomer(e, mask)
  const sig = configSignature(m)
  const skeleton = e.smiles.replace(/@/g, '')
  for (const o of LIBRARY) {
    if (o.smiles.replace(/@/g, '') !== skeleton) continue
    if (configSignature(o.model) === sig) return o.name
  }
  // The enantiomer of a named D/L or R/S compound.
  const all = (1 << chiralMarks(e.smiles)) - 1
  if (mask === all) {
    if (/^[DL]-/.test(e.name)) return (e.name[0] === 'D' ? 'L' : 'D') + e.name.slice(1)
    if (/^\([RS]\)-/.test(e.name)) return `(${e.name[1] === 'R' ? 'S' : 'R'})` + e.name.slice(3)
  }
  const core = e.iupac.replace(/^\([0-9RS,]+\)-/, '')
  return `${configLabel(e, m)}-${core}`
}

/** Stereocenters that are equivalent by connectivity (a meso form is possible). */
export function hasEquivalentCenters(m: SMolecule) {
  const cs = stereocenters(m)
  const cls = constitutionClasses(m)
  return new Set(cs.map((c) => cls[c])).size < cs.length
}
