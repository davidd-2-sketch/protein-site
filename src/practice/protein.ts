/*
  protein.ts — Proteins practice cards, built on the real hemoglobin structure (PDB 4HHB).

  Answers come only from checked data or verified facts (sources in reference/README.md):
    • residue identities and chain lengths: read from the 4HHB file itself
      (src/protein/hemoglobin.ts, checked by tests/hemoglobin.test.ts);
    • side-chain classes: Lehninger's grouping (src/protein/aminoAcids.ts);
    • hemoglobin function (cooperativity, T/R states, Bohr effect, 2,3-BPG, Fe²⁺) and protein
      structure (levels, α-helix i → i+4, hydrophobic core): LibreTexts biochemistry texts.

  Card kinds (ID prefix = skill):
    prores    what does this key residue do? (proximal/distal His, sickle-cell site, BPG, Bohr)
    proclass  what kind of side chain does this residue (from the real sequence) have?
    prolevel  which level of protein structure does this view show?
    profact   key ideas (chains, O₂, iron, binding curve, T/R, Bohr, BPG, helices…)
*/
import { BY_ONE, PLAIN_SIDE_CHAIN, SIDE_CHAIN_LABEL, type SideChainClass } from '../protein/aminoAcids'
import { CHAINS, SEQUENCES } from '../protein/hemoglobin'
import type { Skill } from './more'
import type { Question } from './questions'
import { pick, someWrong, withChoices } from './util'

/** What the hemoglobin card shows. `highlight` is one residue, drawn in spheres or sticks. */
export type HemoView = 'tetramer' | 'chain' | 'secondary' | 'peptide' | 'residue'
export interface HemoVisual {
  kind: 'hemo3d'
  view: HemoView
  /** Chain shown for single-chain views ('A' = α₁, 'B' = β₁). */
  chain?: 'A' | 'B'
  highlight?: { chain: 'A' | 'B'; seq: number; label: string; style: 'spacefill' | 'ball-and-stick' }
}

type LessonId = 'amino-acids' | 'peptide-bonds' | 'helices' | 'folding' | 'teamwork' | 'sickle-cell'
const review = (lessonId: LessonId, label = 'Proteins lessons') => ({ module: 'protein' as const, lessonId, label })
const TETRAMER: HemoVisual = { kind: 'hemo3d', view: 'tetramer' }
const chainName = (c: 'A' | 'B') => (c === 'A' ? 'α' : 'β')

/* ---------------------------------------------------------------- key residues */
type Job = 'proximal' | 'distal' | 'sickle' | 'bpg' | 'bohr'
const JOBS: Record<Job, string> = {
  proximal: 'Bonds directly to the heme iron, holding the heme in place',
  distal: 'Sits on the oxygen side of the heme, next to where O₂ binds, without bonding the iron',
  sickle: 'Is replaced by valine in sickle-cell disease',
  bpg: 'Lines the central cavity and helps hold 2,3-BPG',
  bohr: 'Picks up a proton at lower pH (salt bridge to Asp94), part of the Bohr effect',
}
const EXPLAIN: Record<Job, string> = {
  proximal: 'This is the proximal histidine (F8). Its side-chain nitrogen bonds the heme iron from the side away from O₂. When O₂ binds, the iron moves and pulls this histidine and its helix along: the start of the T → R shift.',
  distal: 'This is the distal histidine (E7). It sits on the oxygen side of the heme but is too far away to bond the iron. It sits right next to the spot where O₂ binds.',
  sickle: 'Glutamate 6 of the β chain. In sickle-cell disease a single DNA change swaps it for valine, leaving a sticky hydrophobic patch on the surface, so deoxygenated hemoglobin clumps into fibers.',
  bpg: 'One of the positively charged β-chain residues (His2, Lys82, His143) lining the central cavity. Negatively charged 2,3-BPG binds there in the T state, which lowers O₂ affinity.',
  bohr: 'The C-terminal histidine of the β chain. In the T state it forms a salt bridge with Asp94, which helps it hold a proton. That is a big part of the Bohr effect: more acid, less O₂ affinity.',
}
/** Residues and their jobs. Identities checked against 4HHB in tests/proteinPractice.test.ts. */
export const KEY_JOBS: { chain: 'A' | 'B'; seq: number; three: string; job: Job }[] = [
  { chain: 'A', seq: 87, three: 'HIS', job: 'proximal' },
  { chain: 'B', seq: 92, three: 'HIS', job: 'proximal' },
  { chain: 'A', seq: 58, three: 'HIS', job: 'distal' },
  { chain: 'B', seq: 63, three: 'HIS', job: 'distal' },
  { chain: 'B', seq: 6, three: 'GLU', job: 'sickle' },
  { chain: 'B', seq: 2, three: 'HIS', job: 'bpg' },
  { chain: 'B', seq: 82, three: 'LYS', job: 'bpg' },
  { chain: 'B', seq: 143, three: 'HIS', job: 'bpg' },
  { chain: 'B', seq: 146, three: 'HIS', job: 'bohr' },
]
const NICE: Record<string, string> = { HIS: 'His', GLU: 'Glu', LYS: 'Lys' }

function keyResidue(i: number): Question {
  const k = KEY_JOBS[i]
  const name = `${NICE[k.three]}${k.seq}`
  const { choices, answer } = withChoices(JOBS[k.job], someWrong(JOBS[k.job], Object.values(JOBS)))
  return {
    id: `prores:${i}`,
    topic: 'protein',
    visual: { kind: 'hemo3d', view: 'residue', chain: k.chain, highlight: { chain: k.chain, seq: k.seq, label: name, style: 'spacefill' } },
    question: `The highlighted residue is ${name} of a ${chainName(k.chain)} chain. Look where it sits. What is its job?`,
    choices,
    answer,
    explain: EXPLAIN[k.job],
    hint: k.three === 'HIS' && (k.job === 'proximal' || k.job === 'distal') ? 'Find the heme (the flat ring with iron). Does this histidine touch the iron, or sit across from it?' : 'Is it near a heme, on the outer surface, or facing the hole in the middle of the four chains?',
    review: review(k.job === 'sickle' ? 'sickle-cell' : k.job === 'proximal' || k.job === 'distal' ? 'folding' : 'teamwork'),
  }
}

/* ---------------------------------------------------------------- side-chain classes */
const CLASSES = Object.keys(SIDE_CHAIN_LABEL) as SideChainClass[]

function sideChain(chain: 'A' | 'B', seq: number): Question {
  const letter = SEQUENCES[chain === 'A' ? 'alpha' : 'beta'][seq - 1]
  const aa = BY_ONE.get(letter)!
  const correct = SIDE_CHAIN_LABEL[aa.sideChain]
  const { choices, answer } = withChoices(correct, someWrong(correct, CLASSES.map((c) => SIDE_CHAIN_LABEL[c])))
  const short = aa.three[0] + aa.three.slice(1).toLowerCase()
  return {
    id: `proclass:${chain}:${seq}`,
    topic: 'protein',
    visual: { kind: 'hemo3d', view: 'residue', chain, highlight: { chain, seq, label: `${short}${seq}`, style: 'ball-and-stick' } },
    question: `Residue ${seq} of hemoglobin’s ${chainName(chain)} chain is ${aa.name.toLowerCase()} (${short}, ${aa.one}). What kind of side chain does it have?`,
    choices,
    answer,
    explain: `${correct}. ${PLAIN_SIDE_CHAIN[aa.sideChain]}${aa.note ? ` ${aa.note}` : ''}`,
    hint: 'Oily carbons only? Nonpolar. A flat ring? Aromatic. An –OH, –SH or amide? Polar. A carboxylate (–COO⁻)? Acidic. A nitrogen group that holds H⁺ (+)? Basic.',
    review: review('amino-acids'),
  }
}
const randomResidue = () => {
  const chain = pick(['A', 'B'] as const)
  return `proclass:${chain}:${1 + Math.floor(Math.random() * CHAINS[chain].length)}`
}

/* ---------------------------------------------------------------- levels of structure */
const LEVELS = ['Primary structure', 'Secondary structure', 'Tertiary structure', 'Quaternary structure']
const LEVEL_CARDS: Record<string, { visual: HemoVisual; question: string; level: number; explain: string; lesson: LessonId }> = {
  primary: {
    visual: { kind: 'hemo3d', view: 'peptide', chain: 'A' },
    question: 'These are the first seven amino acids of the α chain, in order: V-L-S-P-A-D-K… Which level of structure is the ORDER of amino acids?',
    level: 0,
    explain: 'Primary structure is the amino-acid sequence: which amino acids, in what order, joined by peptide bonds.',
    lesson: 'peptide-bonds',
  },
  secondary: {
    visual: { kind: 'hemo3d', view: 'secondary', chain: 'A' },
    question: 'Each pink coil is an α-helix, held together by hydrogen bonds between backbone C=O and N–H groups. Which level of structure is a helix?',
    level: 1,
    explain: 'Secondary structure: local, repeating shapes of the backbone (α-helices and β-sheets), held by backbone hydrogen bonds.',
    lesson: 'helices',
  },
  tertiary: {
    visual: { kind: 'hemo3d', view: 'chain', chain: 'A' },
    question: 'This is ONE α chain, folded into its compact 3D shape (colored from start, blue, to end, red). Which level of structure is the overall fold of one chain?',
    level: 2,
    explain: 'Tertiary structure: the whole 3D fold of a single chain, including how its helices pack and where its side chains end up.',
    lesson: 'folding',
  },
  quaternary: {
    visual: TETRAMER,
    question: 'Four separate chains (each a different color) fit together to make one hemoglobin. Which level of structure is this arrangement?',
    level: 3,
    explain: 'Quaternary structure: how two or more separate chains fit together. Hemoglobin has four: two α and two β.',
    lesson: 'teamwork',
  },
}

function level(key: string): Question {
  const c = LEVEL_CARDS[key]
  const { choices, answer } = withChoices(LEVELS[c.level], LEVELS)
  return {
    id: `prolevel:${key}`,
    topic: 'protein',
    visual: c.visual,
    question: c.question,
    choices,
    answer,
    explain: c.explain,
    hint: 'Primary = sequence. Secondary = local coils and sheets. Tertiary = one whole chain folded. Quaternary = several chains together.',
    review: review(c.lesson),
  }
}

/* ---------------------------------------------------------------- key ideas */
interface Fact {
  q: string
  a: string
  wrong: string[]
  explain: string
  lesson: LessonId
  visual?: HemoVisual
}
export const PROTEIN_FACTS: Fact[] = [
  { q: 'How many polypeptide chains make up one hemoglobin?', a: 'Four: two α and two β', wrong: ['One', 'Two: one α and one β', 'Eight'], explain: 'Hemoglobin is a tetramer: two α chains and two β chains, each holding one heme.', lesson: 'teamwork' },
  { q: 'At most, how many O₂ molecules can one hemoglobin carry?', a: 'Four', wrong: ['One', 'Two', 'Eight'], explain: 'Four chains, one heme each, and each heme’s iron binds one O₂: four in all.', lesson: 'teamwork' },
  { q: 'In working hemoglobin, O₂ binds to iron in which form?', a: 'Fe²⁺ (ferrous iron)', wrong: ['Fe³⁺ (ferric iron)', 'Fe⁰ (iron metal)', 'Cu²⁺ (copper, not iron)'], explain: 'O₂ binds the Fe²⁺ at the center of each heme. Hemoglobin whose iron has been oxidized to Fe³⁺ is called methemoglobin.', lesson: 'folding' },
  { q: 'What shape is hemoglobin’s O₂-binding curve?', a: 'S-shaped (sigmoidal)', wrong: ['Hyperbolic, like myoglobin', 'A straight line', 'Bell-shaped'], explain: 'Sigmoidal, because binding is cooperative: once one heme binds O₂, the others bind more easily. Myoglobin has one chain and a hyperbolic curve.', lesson: 'teamwork' },
  { q: 'Which state of hemoglobin has the higher O₂ affinity?', a: 'The R (relaxed) state', wrong: ['The T (tense) state', 'Both are the same', 'Neither: affinity depends only on the iron'], explain: 'The R state binds O₂ tightly; the T (deoxy) state binds it weakly. Binding O₂ shifts hemoglobin from T toward R.', lesson: 'teamwork' },
  { q: 'Working muscle makes its blood more acidic (lower pH). What happens to hemoglobin’s O₂ affinity there?', a: 'It drops, so more O₂ is released', wrong: ['It rises, so less O₂ is released', 'It doesn’t change', 'Hemoglobin falls apart into single chains'], explain: 'The Bohr effect: extra H⁺ stabilizes the T state, lowering O₂ affinity just where tissues need O₂.', lesson: 'teamwork' },
  { q: 'Tissues release CO₂ into the blood. What does more CO₂ do to hemoglobin’s O₂ affinity?', a: 'Lowers it, helping O₂ unload', wrong: ['Raises it', 'No effect', 'CO₂ takes O₂’s place on the iron'], explain: 'CO₂ binds the ends of the chains (as carbamate) and, like H⁺, stabilizes the T state, so hemoglobin lets go of O₂ in tissues that are busy making CO₂.', lesson: 'teamwork' },
  { q: '2,3-BPG binds in the cavity between the two β chains. Which state does it stabilize?', a: 'The T state, lowering O₂ affinity', wrong: ['The R state, raising O₂ affinity', 'Neither: it binds the heme iron', 'It splits hemoglobin into αβ halves'], explain: 'Negatively charged 2,3-BPG fits the central cavity of the T state, held by positive β-chain residues. Binding O₂ narrows the cavity and pushes it out.', lesson: 'teamwork' },
  { q: 'Fetal hemoglobin binds 2,3-BPG only weakly. Compared with the mother’s hemoglobin, its O₂ affinity is…', a: 'Higher, so it can take O₂ from the mother’s blood', wrong: ['Lower, so it releases O₂ to the fetus', 'The same', 'Zero until birth'], explain: 'With less 2,3-BPG holding it in the T state, fetal hemoglobin spends more time in the high-affinity R state and pulls O₂ across the placenta.', lesson: 'teamwork' },
  { q: 'Which chain is longer in human hemoglobin?', a: 'β: 146 amino acids vs 141 in α', wrong: ['α: 146 amino acids vs 141 in β', 'They are exactly the same length', 'α, by about twice'], explain: 'Counted from the structure file: each α chain has 141 residues and each β chain 146.', lesson: 'teamwork' },
  { q: 'In an α-helix, the backbone C=O of residue i hydrogen-bonds to the N–H of which residue?', a: 'i + 4', wrong: ['i + 1', 'i + 2', 'i + 3'], explain: 'Each C=O bonds the N–H four residues along (i → i+4). With 3.6 residues per turn, that links one turn to the next.', lesson: 'helices', visual: { kind: 'hemo3d', view: 'secondary', chain: 'A' } },
  { q: 'About how many amino acids make one turn of an α-helix?', a: '3.6', wrong: ['2', '5.4', '10'], explain: '3.6 residues per turn. (5.4 Å is the pitch: how far the helix rises in one turn.)', lesson: 'helices', visual: { kind: 'hemo3d', view: 'secondary', chain: 'A' } },
  { q: 'Which way do α-helices like hemoglobin’s coil?', a: 'Right-handed', wrong: ['Left-handed', 'Half of each', 'They don’t coil: they are flat'], explain: 'α-helices in proteins are right-handed coils.', lesson: 'helices', visual: { kind: 'hemo3d', view: 'secondary', chain: 'A' } },
  { q: 'When two amino acids join by a peptide bond, which small molecule is released?', a: 'Water (H₂O)', wrong: ['Carbon dioxide (CO₂)', 'Ammonia (NH₃)', 'Oxygen (O₂)'], explain: 'A condensation (dehydration) reaction: the carboxyl group of one and the amino group of the next join, and a water molecule leaves.', lesson: 'peptide-bonds', visual: { kind: 'hemo3d', view: 'peptide', chain: 'A' } },
  { q: 'Where do oily (hydrophobic) side chains usually end up when a protein folds?', a: 'Buried inside, away from water', wrong: ['On the surface, facing water', 'Inside the heme', 'Spread evenly, inside and out'], explain: 'Hydrophobic side chains pack into the core, away from water; charged and polar ones mostly face the water outside.', lesson: 'folding', visual: { kind: 'hemo3d', view: 'chain', chain: 'A' } },
  { q: 'Sickle-cell disease replaces glutamate 6 of the β chain with which amino acid?', a: 'Valine (nonpolar)', wrong: ['Aspartate (acidic)', 'Serine (polar)', 'Leucine (nonpolar)'], explain: 'Glu6 → Val. A charged, water-loving side chain becomes an oily one, leaving a sticky patch on the surface.', lesson: 'sickle-cell' },
]

function fact(i: number): Question {
  const f = PROTEIN_FACTS[i]
  const { choices, answer } = withChoices(f.a, f.wrong)
  return {
    id: `profact:${i}`,
    topic: 'protein',
    visual: f.visual ?? TETRAMER,
    question: f.q,
    choices,
    answer,
    explain: f.explain,
    review: review(f.lesson),
  }
}

/* ---------------------------------------------------------------- wiring */
export function proteinFromId(kind: string, p: string[]): Question | null {
  switch (kind) {
    case 'prores':
      return KEY_JOBS[Number(p[0])] ? keyResidue(Number(p[0])) : null
    case 'proclass': {
      const chain = p[0] === 'A' || p[0] === 'B' ? p[0] : null
      const seq = Number(p[1])
      return chain && Number.isInteger(seq) && seq >= 1 && seq <= CHAINS[chain].length ? sideChain(chain, seq) : null
    }
    case 'prolevel':
      return LEVEL_CARDS[p[0]] ? level(p[0]) : null
    case 'profact':
      return PROTEIN_FACTS[Number(p[0])] ? fact(Number(p[0])) : null
  }
  return null
}

const idx = (list: readonly unknown[]) => String(Math.floor(Math.random() * list.length))
export const PROTEIN_SKILLS: Record<string, Skill> = {
  prores: { topic: 'protein', name: 'key hemoglobin residues', share: 0.9, random: () => `prores:${idx(KEY_JOBS)}` },
  proclass: { topic: 'protein', name: 'side-chain types', share: 1, random: randomResidue },
  prolevel: { topic: 'protein', name: 'levels of protein structure', share: 0.6, random: () => `prolevel:${pick(Object.keys(LEVEL_CARDS))}` },
  profact: { topic: 'protein', name: 'how hemoglobin works', share: 1.2, random: () => `profact:${idx(PROTEIN_FACTS)}` },
}
