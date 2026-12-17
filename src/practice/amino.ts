/*
  amino.ts — Amino acids practice cards, built on the 3D models and pKa table in src/amino/.

  Every answer is calculated from checked data, never typed in by hand:
    • families (Lehninger), names and codes: src/protein/aminoAcids.ts via src/amino/data.ts;
    • charges and pIs: the pKa table in src/amino/data.ts (Dawson et al. 1986, via Voet & Voet);
    • R/S: worked out from the 3D models (tests/amino.test.ts).
  The few fact cards use only claims recorded in reference/README.md ("Amino acids lessons").

  Card kinds (ID prefix = skill):
    aafam     which family is this glowing side chain?
    aaid      which amino acid is this 3D model?
    aacode    one-letter codes, both ways
    aacharge  net charge at a given pH (pKa values given)
    aapi      isoelectric point (pKa values given)
    aafact    key ideas (chirality, L = S except Cys, zwitterions, pI, His, Pro, Cys, pKa rule)
*/
import { AMINO, aminoByThree, FAMILY_LABEL, fmt2, fmtCharge, fmtPH, groups, majorCharge, pIShortcut, short, type AminoAcid } from '../amino/data'
import { PLAIN_SIDE_CHAIN } from '../protein/aminoAcids'
import type { Skill } from './more'
import type { Question } from './questions'
import { pick, shuffle, someWrong, withChoices } from './util'

/** What an amino-acid card shows. pH null = the uncharged molecule (–NH₂, –COOH). */
export interface AminoVisual {
  kind: 'amino3d'
  three: string
  pH: number | null
  /** Once answered, switch to this (another amino acid, or a charged form). */
  after?: { three?: string; pH?: number | null }
  /** Glow the side chain: a neutral color before answering, its family color after. */
  sideGlow?: boolean
  caGlow?: boolean
  /** Label N, O and S atoms. */
  elements?: boolean
  rs?: boolean
}

type LessonId = 'backbone' | 'families' | 'handedness' | 'charges' | 'isoelectric'
const review = (lessonId: LessonId) => ({ module: 'amino' as const, lessonId, label: 'Amino acids lessons' })
const THREES = AMINO.map((a) => a.three)
const nameOf = (a: AminoAcid) => `${a.name} (${short(a)}, ${a.one})`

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

/* ---------------------------------------------------------------- side-chain family */
const FAMILY_HINT = 'Only carbons and hydrogens? Nonpolar. A flat ring? Aromatic. An –OH, –SH or amide? Polar. A second –COOH? Acidic. An extra nitrogen group that can hold H⁺? Basic.'

function family(three: string): Question {
  const a = aminoByThree(three)
  const correct = FAMILY_LABEL[a.family]
  const { choices, answer } = withChoices(correct, someWrong(correct, Object.values(FAMILY_LABEL)))
  return {
    id: `aafam:${three}`,
    topic: 'amino',
    visual: { kind: 'amino3d', three, pH: null, sideGlow: true, elements: true },
    question: 'The glowing part is this amino acid’s side chain (N, O and S are labeled). Which family does it belong to?',
    choices,
    answer,
    explain: `This is ${nameOf(a)}. Its side chain is ${SIDE_DESC[three]}. ${correct}. ${PLAIN_SIDE_CHAIN[a.family]}`,
    hint: FAMILY_HINT,
    review: review('families'),
  }
}

/* ---------------------------------------------------------------- which amino acid */
function identify(three: string): Question {
  const a = aminoByThree(three)
  const same = AMINO.filter((b) => b.family === a.family && b !== a)
  const others = shuffle(AMINO.filter((b) => b.family !== a.family))
  const wrong = [...shuffle(same), ...others].slice(0, 3).map((b) => b.name)
  const { choices, answer } = withChoices(a.name, wrong)
  return {
    id: `aaid:${three}`,
    topic: 'amino',
    visual: { kind: 'amino3d', three, pH: null, sideGlow: true, elements: true },
    question: 'Which amino acid is this? Its side chain is glowing; N, O and S are labeled.',
    choices,
    answer,
    explain: `${nameOf(a)}: its side chain is ${SIDE_DESC[three]}.`,
    hint: 'Ignore the backbone (it is the same in all 20) and count what is in the glowing side chain: carbons, rings, O, N or S.',
    review: review('families'),
  }
}

/* ---------------------------------------------------------------- one-letter codes */
function code(three: string, dir: 'one' | 'name'): Question {
  const a = aminoByThree(three)
  const visual: AminoVisual = { kind: 'amino3d', three, pH: null, sideGlow: true }
  if (dir === 'one') {
    // Wrong answers include the name's first letter when that isn't the code (Lysine → L is leucine).
    const first = a.name[0]
    const pool = AMINO.map((b) => b.one).filter((x) => x !== a.one && x !== first)
    const wrong = [...(first !== a.one ? [first] : []), ...shuffle(pool)].slice(0, 3)
    const { choices, answer } = withChoices(a.one, wrong)
    const owner = AMINO.find((b) => b.one === first)
    return {
      id: `aacode:${three}:one`,
      topic: 'amino',
      visual,
      question: `What is the one-letter code for ${a.name.toLowerCase()} (${short(a)})?`,
      choices,
      answer,
      explain: `${a.name} is ${short(a)}, ${a.one}.${first !== a.one && owner ? ` ${first} is taken by ${owner.name.toLowerCase()}.` : ''}`,
      hint: 'When two amino acids start with the same letter, the more common one usually gets it.',
      review: review('backbone'),
    }
  }
  const starts = AMINO.filter((b) => b !== a && b.name[0] === a.one).map((b) => b.name)
  const wrong = [...starts, ...shuffle(AMINO.filter((b) => b !== a).map((b) => b.name))].slice(0, 3)
  const { choices, answer } = withChoices(a.name, wrong)
  return {
    id: `aacode:${three}:name`,
    topic: 'amino',
    visual,
    question: `Which amino acid has the one-letter code ${a.one}?`,
    choices,
    answer,
    explain: `${a.one} is ${a.name.toLowerCase()} (${short(a)}).${starts.length ? ` (${starts.join(' and ')} start${starts.length > 1 ? '' : 's'} with ${a.one} too, but ${starts.length > 1 ? 'have' : 'has'} other codes.)` : ''}`,
    hint: 'Not every code is the first letter of the name.',
    review: review('backbone'),
  }
}

/* ---------------------------------------------------------------- charge at a pH */
const GROUP_SHORT: Record<string, string> = { 'alpha-carboxyl': 'α-COOH', 'alpha-amino': 'α-NH₃⁺', side: 'side chain' }
const pkaList = (a: AminoAcid) => groups(a).map((g) => `${GROUP_SHORT[g.where]} ${g.pKa.toFixed(2)}`).join(', ')
/** pH values for charge cards: at least one unit from every pKa, so the answer is clear-cut. */
export const CHARGE_PHS = [1, 3, 5, 7.4, 11, 13]
export const chargePHs = (a: AminoAcid) => CHARGE_PHS.filter((pH) => groups(a).every((g) => Math.abs(g.pKa - pH) >= 1))

function charge(three: string, pH: number): Question {
  const a = aminoByThree(three)
  const q = majorCharge(a, pH)
  const all = [2, 1, 0, -1, -2]
  const wrong = all.filter((x) => x !== q).sort((x, y) => Math.abs(x - q) - Math.abs(y - q)).slice(0, 3)
  const { choices, answer } = withChoices(fmtCharge(q), wrong.map((x) => fmtCharge(x)))
  const steps = groups(a).map((g) => {
    const below = pH < g.pKa
    const part = g.kind === 'base' ? (below ? '+1' : '0') : below ? '0' : '−1'
    return `${GROUP_SHORT[g.where]} (${g.pKa.toFixed(2)}) is ${below ? 'above' : 'below'} the pH, so it ${below ? 'keeps' : 'has lost'} its H⁺: ${part}`
  })
  return {
    id: `aacharge:${three}:${pH}`,
    topic: 'amino',
    visual: { kind: 'amino3d', three, pH: null, after: { pH } },
    question: `What is the net charge of ${a.name.toLowerCase()} at pH ${fmtPH(pH)}? Its pKa values: ${pkaList(a)}.`,
    choices,
    answer,
    explain: `${steps.join('; ')}. Net charge ${fmtCharge(q)}. Now showing that form.`,
    hint: 'Take each group in turn. pH below its pKa: it keeps its H⁺ (–COOH is 0, –NH₃⁺ is +1). pH above: it loses it (–COO⁻ is −1, –NH₂ is 0).',
    review: review('charges'),
  }
}

/* ---------------------------------------------------------------- isoelectric point */
function isoelectric(three: string): Question {
  const a = aminoByThree(three)
  const g = groups(a)
  const { pI, pair } = pIShortcut(a)
  const correct = fmt2(pI)
  const wrong =
    g.length === 3
      ? [fmt2((g[0].pKa + g[1].pKa) / 2), fmt2((g[1].pKa + g[2].pKa) / 2), fmt2((g[0].pKa + g[2].pKa) / 2), fmt2((g[0].pKa + g[1].pKa + g[2].pKa) / 3)]
      : [g[0].pKa.toFixed(2), g[1].pKa.toFixed(2), '7.00']
  const { choices, answer } = withChoices(correct, wrong.filter((w) => w !== correct).slice(0, 3))
  // Charges from most to least protonated: start with one + per base group.
  const start = g.filter((x) => x.kind === 'base').length
  const ladder = g.reduce((acc) => [...acc, acc[acc.length - 1] - 1], [start]).map((x) => fmtCharge(x))
  return {
    id: `aapi:${three}`,
    topic: 'amino',
    visual: { kind: 'amino3d', three, pH: null, after: { pH: Number(correct) } },
    question: `What is the isoelectric point (pI) of ${a.name.toLowerCase()}? Its pKa values: ${pkaList(a)}.`,
    choices,
    answer,
    explain: `As protons come off, the charge goes ${ladder.join(' → ')}. The neutral form sits between pKa ${pair[0].toFixed(2)} and ${pair[1].toFixed(2)}, so pI = (${pair[0].toFixed(2)} + ${pair[1].toFixed(2)}) ÷ 2 = ${correct}. Now showing pH ${correct}.`,
    hint: 'List the forms from most to least protonated and find the neutral one. Average the two pKa values on either side of it.',
    review: review('isoelectric'),
  }
}

/* ---------------------------------------------------------------- key ideas */
interface Fact {
  q: string
  a: string
  wrong: string[]
  explain: string
  hint?: string
  lesson: LessonId
  visual: AminoVisual
}
const HIS = aminoByThree('HIS')
export const AMINO_FACTS: Fact[] = [
  {
    q: 'Alanine’s α-carbon (glowing) holds four different groups, so it is a stereocenter. Which standard amino acid has NO stereocenter at its α-carbon?',
    a: 'Glycine',
    wrong: ['Alanine', 'Proline', 'Serine'],
    explain: 'Glycine. Its side chain is a hydrogen, so its α-carbon holds two H atoms: not a stereocenter, and glycine is not chiral. Now showing glycine.',
    hint: 'Which side chain is the same as one of the other groups on the α-carbon?',
    lesson: 'handedness',
    visual: { kind: 'amino3d', three: 'ALA', pH: null, caGlow: true, elements: true, after: { three: 'GLY' } },
  },
  {
    q: 'L-alanine is S in the R/S system, like almost every L amino acid. Which one of the 20 is L but R?',
    a: 'Cysteine',
    wrong: ['Serine', 'Methionine', 'Threonine'],
    explain: 'Cysteine. Its –CH₂SH side chain has a sulfur, which outranks the oxygens of –COOH in the CIP rules. The 3D arrangement is the same as other L amino acids; only the ranking changes. Now showing L-cysteine.',
    hint: 'Which side chain has an atom heavier than oxygen right next to its first carbon?',
    lesson: 'handedness',
    visual: { kind: 'amino3d', three: 'ALA', pH: null, caGlow: true, rs: true, elements: true, after: { three: 'CYS' } },
  },
  {
    q: 'Which BASIC side chain has a pKa near neutral pH, so a small change in pH can flip its charge?',
    a: 'Histidine',
    wrong: ['Lysine', 'Arginine', 'Asparagine'],
    explain: `Histidine: its side-chain pKa is ${HIS.pKR!.toFixed(2)}, not far from body pH 7.4 (lysine’s is ${aminoByThree('LYS').pKR!.toFixed(2)}, arginine’s ${aminoByThree('ARG').pKR!.toFixed(2)}). That is why enzymes often use it to pass protons around. Now showing histidine at pH 7.4.`,
    lesson: 'charges',
    visual: { kind: 'amino3d', three: 'ALA', pH: 7.4, after: { three: 'HIS', pH: 7.4 } },
  },
  {
    q: 'At pH 7, glycine carries –NH₃⁺ and –COO⁻ but no net charge. What is a molecule like this called?',
    a: 'A zwitterion',
    wrong: ['An enantiomer', 'A racemic mixture', 'A free radical'],
    explain: 'A zwitterion: a molecule with both a + and a − charge but no net charge. Amino acids exist mostly this way near neutral pH.',
    lesson: 'charges',
    visual: { kind: 'amino3d', three: 'GLY', pH: 7 },
  },
  {
    q: 'What is true of an amino acid at its isoelectric point (pI)?',
    a: 'Its average net charge is zero',
    wrong: ['All of its groups hold their protons', 'The pH is exactly 7', 'It has no charged groups at all'],
    explain: 'At the pI the average net charge is zero (mostly the zwitterion), so it does not move in an electric field. The pI is usually not 7: for aspartate it is near 3, for lysine near 10.',
    lesson: 'isoelectric',
    visual: { kind: 'amino3d', three: 'GLY', pH: Number(fmt2(pIShortcut(aminoByThree('GLY')).pI)) },
  },
  {
    q: 'This amino acid’s side chain (glowing) bonds back to its own backbone nitrogen, closing a ring. Which amino acid is it?',
    a: 'Proline',
    wrong: ['Phenylalanine', 'Histidine', 'Tryptophan'],
    explain: 'Proline. Its ring makes the backbone stiff, so proline is rare in α-helices. The other three have rings too, but theirs do not touch the backbone.',
    lesson: 'families',
    visual: { kind: 'amino3d', three: 'PRO', pH: null, sideGlow: true, elements: true },
  },
  {
    q: 'Which amino acid’s side chain can link to another of its kind through a disulfide (S–S) bond?',
    a: 'Cysteine',
    wrong: ['Methionine', 'Serine', 'Threonine'],
    explain: 'Cysteine: two –SH groups can join as –S–S–. Methionine also has a sulfur, but it is already bonded to two carbons, so it has no –SH. Now showing cysteine.',
    hint: 'You need a sulfur that still has an H on it.',
    lesson: 'families',
    visual: { kind: 'amino3d', three: 'MET', pH: null, sideGlow: true, elements: true, after: { three: 'CYS' } },
  },
  {
    q: 'Aspartate’s side chain has pKa 3.90. At pH 6, what state is that group mostly in?',
    a: 'Lost its H⁺ (–COO⁻), about 100 to 1',
    wrong: ['Holding its H⁺ (–COOH), about 100 to 1', 'Exactly half and half', 'Lost its H⁺, but only about 2 to 1'],
    explain: 'pH 6 is about 2 units above the pKa, so by Henderson–Hasselbalch the ratio [COO⁻]/[COOH] is about 10² = 100 to 1. Now showing aspartate at pH 6.',
    hint: 'Each pH unit past the pKa multiplies the ratio by 10.',
    lesson: 'charges',
    visual: { kind: 'amino3d', three: 'ASP', pH: null, after: { pH: 6 } },
  },
]

function fact(i: number): Question {
  const f = AMINO_FACTS[i]
  const { choices, answer } = withChoices(f.a, f.wrong)
  return { id: `aafact:${i}`, topic: 'amino', visual: f.visual, question: f.q, choices, answer, explain: f.explain, hint: f.hint, review: review(f.lesson) }
}

/* ---------------------------------------------------------------- IDs and skills */
export function aminoFromId(kind: string, p: string[]): Question | null {
  const ok = THREES.includes(p[0])
  switch (kind) {
    case 'aafam':
      return ok ? family(p[0]) : null
    case 'aaid':
      return ok ? identify(p[0]) : null
    case 'aacode':
      return ok && (p[1] === 'one' || p[1] === 'name') ? code(p[0], p[1]) : null
    case 'aacharge':
      return ok && chargePHs(aminoByThree(p[0])).includes(Number(p[1])) ? charge(p[0], Number(p[1])) : null
    case 'aapi':
      return ok ? isoelectric(p[0]) : null
    case 'aafact':
      return AMINO_FACTS[Number(p[0])] ? fact(Number(p[0])) : null
    default:
      return null
  }
}

/** Charge cards lean toward the seven amino acids with ionizable side chains. */
const IONIZABLE = AMINO.filter((a) => a.pKR !== undefined).map((a) => a.three)

export const AMINO_SKILLS: Record<string, Skill> = {
  aafam: { topic: 'amino', name: 'side-chain families', share: 3, random: () => `aafam:${pick(THREES)}` },
  aaid: { topic: 'amino', name: 'recognizing amino acids in 3D', share: 2, random: () => `aaid:${pick(THREES)}` },
  aacode: { topic: 'amino', name: 'one-letter codes', share: 2, random: () => `aacode:${pick(THREES)}:${pick(['one', 'name'])}` },
  aacharge: {
    topic: 'amino',
    name: 'charge at a given pH',
    share: 3,
    random: () => {
      const three = Math.random() < 0.7 ? pick(IONIZABLE) : pick(THREES)
      return `aacharge:${three}:${pick(chargePHs(aminoByThree(three)))}`
    },
  },
  aapi: { topic: 'amino', name: 'isoelectric point', share: 2, random: () => `aapi:${Math.random() < 0.7 ? pick(IONIZABLE) : pick(THREES)}` },
  aafact: { topic: 'amino', name: 'amino acid key ideas', share: 2, random: () => `aafact:${Math.floor(Math.random() * AMINO_FACTS.length)}` },
}
