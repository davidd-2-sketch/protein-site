/*
  stereo.ts — Stereochemistry practice cards (Orgo 1 + biochem level).

  Every answer is worked out from the molecule itself (src/stereo: CIP priorities, R/S,
  Fischer projections, D/L, relationships), and the molecules come from PubChem
  (src/stereo/library.ts), so cards can be generated in large numbers without hand-typed
  answers. Any stereoisomer of a molecule is available (a "mask" of flipped centers), and 3D
  cards are shown from a repeatable random angle (a "seed"), so the same idea comes back in
  many different-looking cards.

  Card kinds (the ID prefix is the skill):
    strs      assign R or S to a glowing stereocenter (3D, any angle)
    sttoward  R or S when group 4 points toward you (the reverse-it trap)
    stprio    which group is priority 1 / 4
    stcount   how many stereocenters (glow hidden)
    stclick   click a stereocenter on the 3D model
    stiso     how many stereoisomers (2ⁿ, and meso forms)
    stchiral  chiral or not (meso forms included)
    strel     identical, enantiomers, or diastereomers (two 3D models)
    stfis     R or S from a Fischer projection
    stdl      D or L from a Fischer projection
    stepi     sugar pairs: epimers (at which carbon), enantiomers, other diastereomers
    stsugar   name the sugar from its Fischer projection
    stopt     optical activity: [α] of the enantiomer, enantiomeric excess
    stfact    key ideas (racemic mixtures, meso, D/L vs R/S, enzymes and chirality…)
*/
import { descriptor, isChiral, priorities, relationship, stereocenters } from '../stereo/cip'
import { groupName } from '../stereo/fischer'
import { chiralMarks, dOrL, fischerOf, hasEquivalentCenters, isomer, isomerName, LIBRARY, libById, locant, type LibMolecule } from '../stereo/library'
import type { Skill } from './more'
import type { Question } from './questions'
import { pick, shuffle, withChoices } from './util'

const SEEDS = 12
const reviewLesson = (lessonId: string, label: string) => ({ module: 'stereo' as const, lessonId, label })

/* ---------------------------------------------------------------- pools */
const marks = (e: LibMolecule) => chiralMarks(e.smiles)
const masks = (e: LibMolecule) => 1 << marks(e)
/** One entry per molecular skeleton (D-glucose, D-mannose… share one), so random picks aren't lopsided. */
const UNIQUE = LIBRARY.filter((e, i) => LIBRARY.findIndex((o) => o.smiles.replace(/@/g, '') === e.smiles.replace(/@/g, '')) === i)
const CHIRAL = UNIQUE.filter((e) => stereocenters(e.model).length > 0)
const MULTI = UNIQUE.filter((e) => stereocenters(e.model).length >= 2)
const FISCHER = UNIQUE.filter((e) => (e.group === 'amino' || e.group === 'sugar') && stereocenters(e.model).length > 0)
const SUGARS2 = UNIQUE.filter((e) => e.group === 'sugar' && stereocenters(e.model).length >= 2 && e.numbering.length >= 4 && !e.iupac.includes('-one'))
const ALDOSES = UNIQUE.filter((e) => e.group === 'sugar' && !e.iupac.includes('-one'))

const valid = (e: LibMolecule | null, mask: number): e is LibMolecule => !!e && Number.isInteger(mask) && mask >= 0 && mask < masks(e)

/** Group names around a center, highest priority first. */
const ranked = (m: ReturnType<typeof isomer>, c: number) => priorities(m, c)!.map((a) => groupName(m, c, a))
const rankLine = (names: string[]) => names.map((n, i) => `${i + 1} ${n}`).join(', ')
/** The name without any stereo prefix (so the question doesn't give the answer away). */
export const plainName = (e: LibMolecule) => e.name.replace(/^(meso-|[DL]-\([+−-]\)-|[DL]-|\([RS0-9,]+\)-)/, '')
const where = (e: LibMolecule, c: number) => (stereocenters(e.model).length > 1 ? `${locant(e, c)} of ` : '')

/* ---------------------------------------------------------------- strs: R or S (3D) */
function rsCard(e: LibMolecule, mask: number, c: number, seed: number): Question {
  const m = isomer(e, mask)
  const rs = descriptor(m, c)!
  const names = ranked(m, c)
  const { choices, answer } = withChoices(rs, [rs === 'R' ? 'S' : 'R'])
  return {
    id: `strs:${e.id}:${mask}:${c}:${seed}`,
    topic: 'stereo',
    visual: { kind: 'stereo', mol: e.id, mask, center: c, seed, reveal: 'away' },
    question: `This is a stereoisomer of ${plainName(e)}. Is the glowing stereocenter R or S?`,
    choices,
    answer,
    explain: `${rs}. Priorities: ${rankLine(names)}. With group 4 (${names[3]}) pointing away, 1 → 2 → 3 runs ${rs === 'R' ? 'clockwise' : 'counterclockwise'}. (This is ${isomerName(e, mask)}.)${e.id === 'cys' && c === e.numbering[1] ? ' (Cysteine is the classic surprise: CH₂SH outranks COOH because S beats O.)' : ''}`,
    hint: 'Rank the four groups by atomic number. Then drag the model so group 4 points away from you, and trace 1 → 2 → 3.',
    review: reviewLesson('r-and-s', 'Naming R and S'),
  }
}

/* ---------------------------------------------------------------- sttoward: the trap */
function towardCard(e: LibMolecule, mask: number, c: number): Question {
  const m = isomer(e, mask)
  const rs = descriptor(m, c)!
  const seen = rs === 'R' ? 'counterclockwise' : 'clockwise'
  const { choices, answer } = withChoices(rs, [rs === 'R' ? 'S' : 'R'])
  return {
    id: `sttoward:${e.id}:${mask}:${c}`,
    topic: 'stereo',
    visual: { kind: 'stereo', mol: e.id, mask, center: c, seed: 0, view: 'toward', priorities: true, arrow: true },
    question: `Here group 4 points TOWARD you, and the arrow traces 1 → 2 → 3 as you see it (${seen}). Is ${where(e, c)}this center R or S?`,
    choices,
    answer,
    explain: `${rs}. Seen with group 4 toward you, the arrow looks ${seen}, which would be ${rs === 'R' ? 'S' : 'R'}, so reverse it: ${rs}.`,
    hint: 'When the lowest-priority group points at you, whatever you read is backwards.',
    review: reviewLesson('r-and-s', 'Naming R and S'),
  }
}

/* ---------------------------------------------------------------- stprio */
function prioCard(e: LibMolecule, c: number, rank: number, seed: number): Question {
  const names = ranked(e.model, c)
  const word = rank === 1 ? 'highest' : rank === 4 ? 'lowest' : 'second-highest'
  const { choices, answer } = withChoices(names[rank - 1], names.filter((_, i) => i !== rank - 1))
  return {
    id: `stprio:${e.id}:${c}:${rank}:${seed}`,
    topic: 'stereo',
    visual: { kind: 'stereo', mol: e.id, mask: 0, center: c, seed, revealPriorities: true },
    question: `On the glowing stereocenter of ${e.name}, which group has the ${word} priority (${rank})?`,
    choices,
    answer,
    explain: `${names[rank - 1]}. Full ranking: ${rankLine(names)}. Compare the atoms attached directly first; on a tie, compare the next atoms out (highest first), and count double bonds twice.`,
    hint: 'Higher atomic number wins. On a tie, look one atom further out.',
    review: reviewLesson('r-and-s', 'Naming R and S'),
  }
}

/* ---------------------------------------------------------------- stcount / stclick */
function countCard(e: LibMolecule, seed: number): Question {
  const n = stereocenters(e.model).length
  const opts = [...new Set([n, n + 1, Math.max(0, n - 1), n + 2, 0, 1, 2, 3])].filter((x) => x !== n).slice(0, 3)
  const { choices, answer } = withChoices(String(n), opts.map(String))
  return {
    id: `stcount:${e.id}:${seed}`,
    topic: 'stereo',
    visual: { kind: 'stereo', mol: e.id, mask: 0, seed, hideHalo: true, revealCenters: true },
    question: `How many stereocenters does ${e.name} have? (Drag the model to look around.)`,
    choices,
    answer,
    explain: n
      ? `${n}: ${stereocenters(e.model).map((c) => locant(e, c)).join(', ')}. Each has four different groups. Carbons with two H atoms, or with a double bond, can’t be stereocenters.`
      : `None: no carbon has four different groups.${e.id === 'gly' ? ' Glycine’s α-carbon has two H atoms, so it is the one amino acid that isn’t chiral.' : ''}`,
    hint: 'Check each carbon: does it have four DIFFERENT groups? Skip CH₂, CH₃ and C=O carbons.',
    review: reviewLesson('chirality', 'Chirality'),
  }
}

function clickCard(e: LibMolecule, seed: number): Question {
  const cs = stereocenters(e.model)
  return {
    id: `stclick:${e.id}:${seed}`,
    topic: 'stereo',
    visual: { kind: 'stereo', mol: e.id, mask: 0, seed, hideHalo: true, revealCenters: true },
    question: `Click ${cs.length > 1 ? 'any one of the stereocenters' : 'the stereocenter'} in ${e.name}.`,
    choices: [],
    answer: -1,
    interaction: { kind: 'click-stereo', correct: cs },
    explain: `${cs.map((c) => locant(e, c)).join(' and ')} ${cs.length > 1 ? 'are stereocenters' : 'is the stereocenter'}: four different groups.`,
    hint: 'Look for a carbon with four different groups (one is often an H).',
    review: reviewLesson('chirality', 'Chirality'),
  }
}

/* ---------------------------------------------------------------- stiso / stchiral */
function isoCount(e: LibMolecule) {
  const n = stereocenters(e.model).length
  return hasEquivalentCenters(e.model) && n === 2 ? 3 : 2 ** n
}

function isoCard(e: LibMolecule): Question {
  const n = stereocenters(e.model).length
  const k = isoCount(e)
  const opts = [...new Set([2 ** n, 2 ** n - 1, n, 2 * n, 2 ** (n + 1), 2 ** Math.max(0, n - 1)])].filter((x) => x !== k && x > 0).slice(0, 3)
  const { choices, answer } = withChoices(String(k), opts.map(String))
  const meso = k !== 2 ** n
  return {
    id: `stiso:${e.id}`,
    topic: 'stereo',
    visual: { kind: 'stereo', mol: e.id, mask: 0, seed: 1, revealCenters: true },
    question: `How many stereoisomers are possible for ${plainName(e)}?`,
    choices,
    answer,
    explain: meso
      ? `${k}. Two stereocenters give 2² = 4 combinations, but the two centers carry the same groups, so (R,S) and (S,R) are one meso compound: (R,R), (S,S) and meso.`
      : `${k}. ${n} stereocenter${n === 1 ? '' : 's'} → 2${n > 1 ? `^${n}` : ''} = ${k}.${e.group === 'sugar' && n >= 3 ? ' Half are D sugars and half L.' : ''}`,
    hint: 'Count stereocenters (n): the most is 2ⁿ. Fewer if a meso form exists.',
    review: reviewLesson('meso', 'Meso compounds'),
  }
}

function chiralCard(e: LibMolecule, mask: number, seed: number): Question {
  const m = isomer(e, mask)
  const chiral = isChiral(m)
  const n = stereocenters(m).length
  const { choices, answer } = withChoices(chiral ? 'Chiral' : 'Achiral', [chiral ? 'Achiral' : 'Chiral'])
  return {
    id: `stchiral:${e.id}:${mask}:${seed}`,
    topic: 'stereo',
    visual: { kind: 'stereo', mol: e.id, mask, seed, revealCenters: true },
    question: `Is this stereoisomer of ${plainName(e)} chiral?`,
    choices,
    answer,
    explain: chiral
      ? `Chiral: it can’t be superimposed on its mirror image${n > 1 ? ' (no internal mirror plane)' : ''}. (It is ${isomerName(e, mask)}.)`
      : n
        ? `Achiral: it has stereocenters, but they mirror each other (an internal mirror plane). It is ${isomerName(e, mask).startsWith('meso') ? isomerName(e, mask) : 'a meso compound'}, identical to its own mirror image.`
        : 'Achiral: no stereocenter, and it has a mirror plane.',
    hint: 'No stereocenter → achiral. Two matching stereocenters with opposite labels (R,S) → probably meso.',
    review: reviewLesson(n > 1 ? 'meso' : 'chirality', n > 1 ? 'Meso compounds' : 'Chirality'),
  }
}

/* ---------------------------------------------------------------- strel */
const REL_CHOICES = ['The same compound', 'Enantiomers', 'Diastereomers']
function relCard(e: LibMolecule, a: number, b: number, sa: number, sb: number): Question {
  const r = relationship(isomer(e, a), isomer(e, b))
  const ans = r === 'identical' ? REL_CHOICES[0] : r === 'enantiomers' ? REL_CHOICES[1] : REL_CHOICES[2]
  const why =
    r === 'identical'
      ? `Both are ${isomerName(e, a)}, just turned differently.${!isChiral(isomer(e, a)) ? ' (A meso compound is its own mirror image.)' : ''}`
      : r === 'enantiomers'
        ? `Every stereocenter is inverted: ${isomerName(e, a)} and ${isomerName(e, b)} are mirror images.`
        : `Some stereocenters match and some don’t, so they are stereoisomers but not mirror images: ${isomerName(e, a)} and ${isomerName(e, b)}.`
  return {
    id: `strel:${e.id}:${a}:${b}:${sa}:${sb}`,
    topic: 'stereo',
    visual: { kind: 'stereo', mol: e.id, mask: a, seed: sa, compare: { mask: b, seed: sb } },
    question: `How are these two molecules related? (Assign R/S to each stereocenter, or drag to compare.)`,
    choices: REL_CHOICES,
    answer: REL_CHOICES.indexOf(ans),
    explain: `${ans}. ${why}`,
    hint: 'Label every stereocenter R or S in both. All flipped → enantiomers; some flipped → diastereomers; none → the same compound.',
    review: reviewLesson('two-centers', 'Two stereocenters'),
  }
}

function randomRel(): string {
  const e = pick(MULTI)
  const all = masks(e) - 1
  const a = Math.floor(Math.random() * masks(e))
  const kind = pick(['same', 'mirror', 'other', 'other'])
  let b = kind === 'same' ? a : kind === 'mirror' ? a ^ all : a ^ (1 << Math.floor(Math.random() * marks(e)))
  if (b === a && kind !== 'same') b = a ^ 1
  return `strel:${e.id}:${a}:${b}:${Math.floor(Math.random() * SEEDS)}:${Math.floor(Math.random() * SEEDS) + SEEDS}`
}

/* ---------------------------------------------------------------- Fischer cards */
/** Stereocenters drawn as crosses in the Fischer projection (amino acids show only Cα). */
const fischerCenters = (e: LibMolecule, mask: number) => fischerOf(e, isomer(e, mask))!.rows.filter((r) => r.stereo).map((r) => r.atom)

function fisCard(e: LibMolecule, mask: number, c: number): Question {
  const m = isomer(e, mask)
  const rs = descriptor(m, c)!
  const names = ranked(m, c)
  const row = fischerOf(e, m)!.rows.find((r) => r.atom === c)!
  const hHorizontal = row.left === 'H' || row.right === 'H'
  const { choices, answer } = withChoices(rs, [rs === 'R' ? 'S' : 'R'])
  return {
    id: `stfis:${e.id}:${mask}:${c}`,
    topic: 'stereo',
    visual: { kind: 'stereo', mol: e.id, mask, seed: 0, fischer: 'one', fischerMark: c },
    question: `In this Fischer projection (a stereoisomer of ${plainName(e)}), is ${locant(e, c)} (marked) R or S?`,
    choices,
    answer,
    explain: `${rs}. Priorities: ${rankLine(names)}. ${hHorizontal ? 'H is on a horizontal bond (toward you), so trace 1 → 2 → 3 on the drawing and reverse it.' : 'H is on a vertical bond (away from you), so read 1 → 2 → 3 directly.'}`,
    hint: 'Horizontal bonds point toward you. If H is horizontal, read the direction and then flip it.',
    review: reviewLesson('fischer', 'Fischer projections'),
  }
}

function dlCard(e: LibMolecule, mask: number): Question {
  const m = isomer(e, mask)
  const dl = dOrL(e, m)!
  const { choices, answer } = withChoices(dl, [dl === 'D' ? 'L' : 'D'])
  const amino = e.group === 'amino'
  return {
    id: `stdl:${e.id}:${mask}`,
    topic: 'stereo',
    visual: { kind: 'stereo', mol: e.id, mask, seed: 0, fischer: 'one' },
    question: amino ? 'Is this amino acid D or L?' : 'Is this sugar D or L?',
    choices,
    answer,
    explain: amino
      ? `${dl}: with COOH on top, the NH₂ is on the ${dl === 'L' ? 'left' : 'right'}. Proteins are built from L amino acids.`
      : `${dl}: the stereocenter farthest from the C=O (lowest one drawn) has its OH on the ${dl === 'D' ? 'right' : 'left'}. Sugars in your body are mostly D.`,
    hint: amino ? 'Look at the NH₂ on the α-carbon: left = L, right = D.' : 'Only the LOWEST stereocenter decides: OH right = D, left = L.',
    review: reviewLesson('fischer', 'Fischer projections, D and L'),
  }
}

/** A sugar pair: epimers at one carbon, enantiomers, or diastereomers that aren't epimers. */
function epiCard(e: LibMolecule, a: number, b: number): Question {
  const ma = isomer(e, a)
  const mb = isomer(e, b)
  const cs = stereocenters(ma).sort((x, y) => e.numbering.indexOf(x) - e.numbering.indexOf(y))
  const differ = cs.filter((c) => descriptor(ma, c) !== descriptor(mb, c))
  const epimerChoices = cs.map((c) => `Epimers at ${locant(e, c)}`)
  const correct = differ.length === cs.length ? 'Enantiomers' : differ.length === 1 ? `Epimers at ${locant(e, differ[0])}` : 'Diastereomers, not epimers'
  const pool = [...epimerChoices, 'Enantiomers', 'Diastereomers, not epimers'].filter((x) => x !== correct)
  const { choices, answer } = withChoices(correct, shuffle(pool).slice(0, 3))
  return {
    id: `stepi:${e.id}:${a}:${b}`,
    topic: 'stereo',
    visual: { kind: 'stereo', mol: e.id, mask: a, seed: 0, fischer: 'pair', compare: { mask: b, seed: 0 } },
    question: 'How are these two sugars related?',
    choices,
    answer,
    explain:
      correct === 'Enantiomers'
        ? `Enantiomers: every stereocenter is flipped (mirror images, D vs L): ${isomerName(e, a)} and ${isomerName(e, b)}.`
        : differ.length === 1
          ? `${correct}: ${isomerName(e, a)} and ${isomerName(e, b)} differ at only one stereocenter. (D-glucose and D-mannose are C2 epimers; D-glucose and D-galactose are C4 epimers.)`
          : `Diastereomers: they differ at ${differ.map((c) => locant(e, c)).join(' and ')}, more than one center but not all.`,
    hint: 'Compare each row of the two drawings. One difference = epimers; all different = enantiomers.',
    review: reviewLesson('two-centers', 'Two stereocenters'),
  }
}

function randomEpi(): string {
  const e = pick(SUGARS2)
  const a = Math.floor(Math.random() * masks(e))
  const all = masks(e) - 1
  const kind = pick(['epi', 'epi', 'mirror', 'two'])
  const bit = () => 1 << Math.floor(Math.random() * marks(e))
  let b = kind === 'epi' ? a ^ bit() : kind === 'mirror' ? a ^ all : a ^ bit() ^ bit()
  if (b === a) b = a ^ bit()
  if (b === a) b = a ^ 1
  return `stepi:${e.id}:${a}:${b}`
}

/** Name the sugar from its Fischer projection (D/L glucose, mannose, galactose, ribose…). */
function sugarCard(e: LibMolecule, mask: number): Question {
  const name = isomerName(e, mask)
  const sameSize = LIBRARY.filter((o) => o.group === 'sugar' && o.smiles.replace(/@/g, '') === e.smiles.replace(/@/g, ''))
  const all = masks(e) - 1
  const pool = [...new Set(sameSize.flatMap((o) => [o.name, isomerName(o, all)]))].filter((x) => x !== name && !x.startsWith('('))
  const { choices, answer } = withChoices(name, shuffle(pool).slice(0, 3))
  return {
    id: `stsugar:${e.id}:${mask}`,
    topic: 'stereo',
    visual: { kind: 'stereo', mol: e.id, mask, seed: 0, fischer: 'one', hideName: true },
    question: 'Which sugar is this?',
    choices,
    answer,
    explain: `${name}.${e.note && !mask ? ' ' + e.note : ''} Its OH groups from C2 down to C${e.numbering.length - 1}: ${fischerOf(e, isomer(e, mask))!
      .rows.filter((r) => r.stereo)
      .map((r) => (r.right === 'OH' ? 'right' : 'left'))
      .join(', ')}.`,
    hint: 'Start with D or L (the lowest OH), then compare the other OH groups. D-glucose’s OH groups go right, left, right, right.',
    review: reviewLesson('fischer', 'Fischer projections, D and L'),
  }
}

/** Masks of a sugar skeleton that have a common name (D or L form of a named sugar). */
function namedSugarMasks(e: LibMolecule) {
  return Array.from({ length: masks(e) }, (_, k) => k).filter((k) => !isomerName(e, k).startsWith('('))
}

/* ---------------------------------------------------------------- optical activity */
const ALPHAS = [8.2, 12.5, 23.1, 34.0, 41.6, 52.3, 66.4, 18.7]
const PCTS = [55, 60, 65, 70, 75, 80, 85, 90, 95]
function optCard(variant: number, x: number, y: number): Question {
  const a = ALPHAS[x % ALPHAS.length]
  const p = PCTS[y % PCTS.length]
  const base = { topic: 'stereo' as const, visual: { kind: 'stereo' as const, mol: 'but2ol', mask: 0, seed: 3, mirror: true }, review: reviewLesson('two-centers', 'Optical activity') }
  const id = `stopt:${variant}:${x}:${y}`
  const fmt = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(1)}°`
  if (variant === 0) {
    const { choices, answer } = withChoices(fmt(-a), [fmt(a), '0.0°', fmt(-a / 2)])
    return { ...base, id, question: `A chiral compound’s (R) form has a specific rotation of ${fmt(a)}. What is the specific rotation of its (S) form?`, choices, answer, explain: `${fmt(-a)}. Enantiomers rotate plane-polarized light by the same amount in opposite directions.`, hint: 'Mirror images: same size, opposite sign.' }
  }
  if (variant === 1) {
    const ee = Math.abs(2 * p - 100)
    const { choices, answer } = withChoices(`${ee}%`, [`${p}%`, `${100 - p}%`, `${Math.round(ee / 2)}%`].filter((s) => s !== `${ee}%`))
    return { ...base, id, question: `A mixture contains ${p}% of the R enantiomer and ${100 - p}% of the S enantiomer. What is its enantiomeric excess (ee)?`, choices, answer, explain: `${ee}%. ee = % major − % minor = ${p} − ${100 - p}. The racemic part (${100 - p}% R + ${100 - p}% S) cancels out.`, hint: 'ee = (% major) − (% minor).' }
  }
  if (variant === 2) {
    const ee = PCTS[y % PCTS.length] - 50 + 10 // 15–55%
    const obs = (a * ee) / 100
    const { choices, answer } = withChoices(`${ee}%`, [`${100 - ee}%`, `${Math.round(50 + ee / 2)}%`, `${Math.round(ee / 2)}%`].filter((s) => s !== `${ee}%`))
    return { ...base, id, question: `Pure (S)-X has a specific rotation of ${fmt(a)}. A sample of X shows ${fmt(obs)}. What is its enantiomeric excess?`, choices, answer, explain: `${ee}%. ee = observed ÷ pure × 100 = ${obs.toFixed(2)} ÷ ${a.toFixed(1)} × 100.`, hint: 'ee = (observed rotation ÷ rotation of the pure enantiomer) × 100.' }
  }
  if (variant === 3) {
    const ee = (PCTS[y % PCTS.length] - 50) * 2 // 10–90%
    const major = 50 + ee / 2
    const { choices, answer } = withChoices(`${major}%`, [`${ee}%`, `${100 - major}%`, `${Math.min(99, ee + 10)}%`].filter((s) => s !== `${major}%`))
    return { ...base, id, question: `A sample has ${ee}% ee of the R enantiomer. What percentage of the sample is R?`, choices, answer, explain: `${major}%. The ${100 - ee}% that isn’t in excess is racemic (half R, half S): ${ee} + ${(100 - ee) / 2} = ${major}%.`, hint: 'The non-excess part is split 50:50.' }
  }
  const { choices, answer } = withChoices('0°', [fmt(a), fmt(-a), fmt(a / 2)])
  return { ...base, id, question: `The (R) enantiomer of a compound rotates light ${fmt(a)}. What rotation does a racemic mixture (50:50) show?`, choices, answer, explain: '0°. In a racemic mixture the two enantiomers’ rotations cancel exactly, so it is optically inactive.', hint: 'Equal amounts of opposite rotations.' }
}

/* ---------------------------------------------------------------- key ideas */
const FACTS: { q: string; right: string; wrong: string[]; why: string; lesson: string }[] = [
  { q: 'Which property is DIFFERENT for two enantiomers?', right: 'The direction they rotate plane-polarized light', wrong: ['Boiling point', 'Melting point', 'Solubility in water'], why: 'In an achiral environment enantiomers have identical physical properties, except that they rotate polarized light in opposite directions.', lesson: 'two-centers' },
  { q: 'Which statement about diastereomers is true?', right: 'They usually have different physical properties', wrong: ['They are always mirror images', 'They always rotate light by equal and opposite amounts', 'They can’t be separated'], why: 'Diastereomers are stereoisomers that are not mirror images; they differ in melting point, solubility, etc., so ordinary methods can separate them.', lesson: 'two-centers' },
  { q: 'A racemic mixture is…', right: 'A 50:50 mixture of two enantiomers, optically inactive', wrong: ['A pure meso compound', 'A 50:50 mixture of two diastereomers', 'Any mixture that rotates light'], why: 'Equal amounts of enantiomers cancel each other’s rotation.', lesson: 'two-centers' },
  { q: 'Why is a meso compound optically inactive?', right: 'It has an internal mirror plane, so it is achiral', wrong: ['It has no stereocenters', 'It is a racemic mixture', 'Its stereocenters are all R'], why: 'A meso compound has stereocenters but is superimposable on its mirror image.', lesson: 'meso' },
  { q: 'What is the maximum number of stereoisomers for a molecule with 3 stereocenters?', right: '8', wrong: ['3', '6', '9'], why: '2ⁿ = 2³ = 8 (fewer if any are meso).', lesson: 'meso' },
  { q: 'Does an (R) configuration mean the compound rotates light to the right (+)?', right: 'No: R/S and (+)/(−) are unrelated', wrong: ['Yes, always', 'Only for amino acids', 'Only for sugars'], why: 'R/S is a naming rule; the sign of rotation is measured. (R)-2-butanol is (−) while (R)-glyceraldehyde is (+).', lesson: 'two-centers' },
  { q: 'Is the L of L-amino acids the same as S?', right: 'No: L-cysteine is R, even though it is L', wrong: ['Yes, L always means S', 'Yes, L always means R', 'L and S are both measured with a polarimeter'], why: 'D/L compares to glyceraldehyde in a Fischer projection; R/S follows CIP priorities. Cysteine’s CH₂SH outranks COOH, so L-cysteine is R.', lesson: 'fischer' },
  { q: 'Swapping any two groups on a stereocenter…', right: 'Inverts it (R ↔ S)', wrong: ['Leaves it unchanged', 'Makes it achiral', 'Turns it into a meso compound'], why: 'One swap gives the enantiomer at that center; a second swap restores it.', lesson: 'r-and-s' },
  { q: 'Rotating a Fischer projection 90° in the plane of the page…', right: 'Inverts every stereocenter', wrong: ['Keeps it the same', 'Makes it meso', 'Only changes D to L at C2'], why: 'A 90° turn puts the “away” bonds horizontal, which inverts each center. A 180° turn keeps the configuration.', lesson: 'fischer' },
  { q: 'Which carbon can be a stereocenter?', right: 'An sp³ carbon with four different groups', wrong: ['Any carbon with an OH', 'A C=O carbon', 'A CH₂ carbon in a ring'], why: 'A stereocenter needs four different groups; sp² carbons have only three.', lesson: 'chirality' },
  { q: 'Why do enzymes often act on only one enantiomer?', right: 'Their active sites are chiral, so the two fit differently', wrong: ['Enantiomers have different formulas', 'One enantiomer is always less stable', 'Enzymes only bind achiral molecules'], why: 'Enzymes are built from L amino acids, so binding pockets are chiral, like a right hand fitting a right glove.', lesson: 'chirality' },
  { q: 'D-glucose and D-galactose differ only at C4. They are…', right: 'C4 epimers (a kind of diastereomer)', wrong: ['Enantiomers', 'The same compound', 'Anomers'], why: 'Epimers differ at exactly one stereocenter; they are diastereomers, not mirror images.', lesson: 'two-centers' },
  { q: 'The D or L of a sugar is set by…', right: 'The stereocenter farthest from the C=O', wrong: ['C2', 'The sign of its optical rotation', 'The number of OH groups'], why: 'In the Fischer projection, the lowest stereocenter’s OH: right = D, left = L.', lesson: 'fischer' },
  { q: 'An aldohexose (like glucose, open chain) has 4 stereocenters. How many aldohexose stereoisomers are there?', right: '16 (8 D and 8 L)', wrong: ['4', '8', '24'], why: '2⁴ = 16: eight D sugars (glucose, mannose, galactose, allose, altrose, gulose, idose, talose) and their eight L enantiomers.', lesson: 'meso' },
  { q: 'In a Fischer projection, vertical bonds point…', right: 'Away from you', wrong: ['Toward you', 'In the plane of the page', 'Either way, it doesn’t matter'], why: 'Horizontal = toward you, vertical = away.', lesson: 'fischer' },
  { q: 'A compound shows an observed rotation of 0°. Which could it NOT be?', right: 'A single pure enantiomer', wrong: ['A racemic mixture', 'A meso compound', 'An achiral compound'], why: 'A pure enantiomer always rotates light (at nearly any wavelength); the others show 0°.', lesson: 'two-centers' },
  { q: 'Which amino acid is NOT chiral?', right: 'Glycine', wrong: ['Alanine', 'Serine', 'Cysteine'], why: 'Glycine’s α-carbon carries two H atoms.', lesson: 'chirality' },
  { q: 'Thalidomide was sold as a racemic mixture. Why wouldn’t giving only one enantiomer have made it safe?', right: 'Its enantiomers interconvert in the body', wrong: ['Both enantiomers are identical', 'The body can’t absorb single enantiomers', 'Enantiomers always have the same effect'], why: 'Thalidomide’s stereocenter racemizes in the body, so a single enantiomer quickly becomes a mixture.', lesson: 'chirality' },
]

function factCard(i: number): Question {
  const f = FACTS[i]
  const { choices, answer } = withChoices(f.right, f.wrong)
  return {
    id: `stfact:${i}`,
    topic: 'stereo',
    visual: { kind: 'stereo', mol: 'but2ol', mask: 0, seed: 5, mirror: true },
    question: f.q,
    choices,
    answer,
    explain: f.why,
    review: reviewLesson(f.lesson, 'Stereochemistry'),
  }
}

/* ---------------------------------------------------------------- registry */
const seed = () => Math.floor(Math.random() * SEEDS)
const randMask = (e: LibMolecule) => Math.floor(Math.random() * masks(e))
const randCenter = (e: LibMolecule, mask: number) => pick(stereocenters(isomer(e, mask)))

export const STEREO_SKILLS: Record<string, Skill> = {
  strs: { topic: 'stereo', name: 'assigning R and S', share: 2, random: () => { const e = pick(CHIRAL); const m = randMask(e); return `strs:${e.id}:${m}:${randCenter(e, m)}:${seed()}` } },
  sttoward: { topic: 'stereo', name: 'R and S with group 4 toward you', share: 0.8, random: () => { const e = pick(CHIRAL); const m = randMask(e); return `sttoward:${e.id}:${m}:${randCenter(e, m)}` } },
  stprio: { topic: 'stereo', name: 'CIP priorities', share: 1.2, random: () => { const e = pick(CHIRAL); return `stprio:${e.id}:${pick(stereocenters(e.model))}:${pick([1, 1, 2, 4])}:${seed()}` } },
  stcount: { topic: 'stereo', name: 'finding stereocenters', share: 0.8, random: () => `stcount:${pick(UNIQUE).id}:${seed()}` },
  stclick: { topic: 'stereo', name: 'finding stereocenters', share: 0.8, random: () => `stclick:${pick(CHIRAL).id}:${seed()}` },
  stiso: { topic: 'stereo', name: 'counting stereoisomers', share: 0.6, random: () => `stiso:${pick(CHIRAL).id}` },
  stchiral: { topic: 'stereo', name: 'chiral, achiral and meso', share: 1, random: () => { const e = pick([...MULTI, ...MULTI, ...UNIQUE]); return `stchiral:${e.id}:${randMask(e)}:${seed()}` } },
  strel: { topic: 'stereo', name: 'enantiomers vs diastereomers', share: 1.4, random: randomRel },
  stfis: { topic: 'stereo', name: 'R and S from Fischer projections', share: 1, random: () => { const e = pick(FISCHER); const m = randMask(e); return `stfis:${e.id}:${m}:${pick(fischerCenters(e, m))}` } },
  stdl: { topic: 'stereo', name: 'D and L', share: 0.9, random: () => { const e = pick(FISCHER); return `stdl:${e.id}:${randMask(e)}` } },
  stepi: { topic: 'stereo', name: 'epimers and sugar relationships', share: 0.8, random: randomEpi },
  stsugar: { topic: 'stereo', name: 'recognizing sugars', share: 0.6, random: () => { const e = pick(ALDOSES); return `stsugar:${e.id}:${pick(namedSugarMasks(e))}` } },
  stopt: { topic: 'stereo', name: 'optical activity', share: 0.7, random: () => `stopt:${Math.floor(Math.random() * 5)}:${Math.floor(Math.random() * ALPHAS.length)}:${Math.floor(Math.random() * PCTS.length)}` },
  stfact: { topic: 'stereo', name: 'stereochemistry key ideas', share: 0.8, random: () => `stfact:${Math.floor(Math.random() * FACTS.length)}` },
}

/** Rebuild one of these cards from its ID (or null if it isn't one / is malformed). */
export function stereoFromId(kind: string, p: string[]): Question | null {
  const e = libById(p[0] ?? '')
  const n = (i: number) => Number(p[i])
  const isCenter = (mask: number, c: number) => valid(e, mask) && stereocenters(isomer(e, mask)).includes(c)
  switch (kind) {
    case 'strs':
      return isCenter(n(1), n(2)) && n(3) >= 0 ? rsCard(e!, n(1), n(2), n(3)) : null
    case 'sttoward':
      return isCenter(n(1), n(2)) ? towardCard(e!, n(1), n(2)) : null
    case 'stprio':
      return isCenter(0, n(1)) && [1, 2, 4].includes(n(2)) ? prioCard(e!, n(1), n(2), n(3)) : null
    case 'stcount':
      return e ? countCard(e, n(1)) : null
    case 'stclick':
      return e && stereocenters(e.model).length ? clickCard(e, n(1)) : null
    case 'stiso':
      return e && stereocenters(e.model).length ? isoCard(e) : null
    case 'stchiral':
      return valid(e, n(1)) ? chiralCard(e, n(1), n(2)) : null
    case 'strel':
      return valid(e, n(1)) && valid(e, n(2)) ? relCard(e, n(1), n(2), n(3), n(4)) : null
    case 'stfis':
      return valid(e, n(1)) && fischerOf(e, e.model) && fischerCenters(e, n(1)).includes(n(2)) ? fisCard(e, n(1), n(2)) : null
    case 'stdl':
      return valid(e, n(1)) && fischerOf(e, e.model) && dOrL(e, isomer(e, n(1))) ? dlCard(e, n(1)) : null
    case 'stepi':
      return valid(e, n(1)) && valid(e, n(2)) && n(1) !== n(2) && e.group === 'sugar' ? epiCard(e, n(1), n(2)) : null
    case 'stsugar':
      return valid(e, n(1)) && e.group === 'sugar' && !isomerName(e, n(1)).startsWith('(') ? sugarCard(e, n(1)) : null
    case 'stopt':
      return n(0) >= 0 && n(0) < 5 && n(1) >= 0 && n(2) >= 0 ? optCard(n(0), n(1), n(2)) : null
    case 'stfact':
      return FACTS[n(0)] ? factCard(n(0)) : null
  }
  return null
}

/** For tests: how many distinct cards each kind can make. */
export function stereoVariety(): Record<string, number> {
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
  const centersAll = (e: LibMolecule) => sum(Array.from({ length: masks(e) }, (_, k) => stereocenters(isomer(e, k)).length))
  return {
    strs: sum(CHIRAL.map(centersAll)) * SEEDS,
    sttoward: sum(CHIRAL.map(centersAll)),
    stprio: sum(CHIRAL.map((e) => stereocenters(e.model).length * 3)) * SEEDS,
    stcount: UNIQUE.length * SEEDS,
    stclick: CHIRAL.length * SEEDS,
    stiso: CHIRAL.length,
    stchiral: sum(UNIQUE.map(masks)) * SEEDS,
    strel: sum(MULTI.map((e) => masks(e) * masks(e))) * SEEDS * SEEDS,
    stfis: sum(FISCHER.map((e) => sum(Array.from({ length: masks(e) }, (_, k) => fischerCenters(e, k).length)))),
    stdl: sum(FISCHER.map(masks)),
    stepi: sum(SUGARS2.map((e) => masks(e) * (masks(e) - 1))),
    stsugar: sum(ALDOSES.map((e) => namedSugarMasks(e).length)),
    stopt: 5 * ALPHAS.length * PCTS.length,
    stfact: FACTS.length,
  }
}

