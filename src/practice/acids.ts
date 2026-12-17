/*
  acids.ts — Acids and bases practice cards, on the 3D models in src/acids/.

  Answers come from checked data only (src/acids/data.ts, sources in reference/README.md):
  pKa values, which acids are strong, conjugate bases, and the calculated pH.

  Card kinds (ID prefix = skill):
    abph        pH of a strong acid solution (0.1, 0.01, 0.001 M)
    abstrong    strong or weak?
    abconj      what is the conjugate base?
    abstronger  which of two acids is stronger, and why (size, electronegativity, sharing, chlorines)
    abpka       which of two weak acids splits apart more, given their pKa values
*/
import type { ShownMolecule } from '../acids/AcidScene'
import { ACIDS, acidById, CONCENTRATIONS, formulaOf, shareText, solution } from '../acids/data'
import type { Skill } from './more'
import type { Question } from './questions'
import { pick, shuffle, withChoices } from './util'

/** What an acids card shows; `after` (if set) replaces the molecules once answered. */
export interface AcidVisual {
  kind: 'acid3d'
  molecules: ShownMolecule[]
  after?: ShownMolecule[]
  /** A beaker of 100 molecules, shown once answered. */
  beakerAfter?: { id: string; conc: number }
}

type LessonId = 'ph' | 'strong-weak' | 'conjugates' | 'size' | 'sharing'
const review = (lessonId: LessonId) => ({ module: 'acids' as const, lessonId, label: 'Acids and bases lessons' })
const acidForm = (id: string): ShownMolecule => ({ id, form: 'acid' })
const baseForm = (id: string): ShownMolecule => ({ id, form: 'base' })
const STRONG = ACIDS.filter((a) => a.strength === 'strong').map((a) => a.id)
const WITH_PKA = ACIDS.filter((a) => a.pKa !== undefined && !a.pKaText).map((a) => a.id)

/* ---------------------------------------------------------------- pH of a strong acid */
function strongPH(id: string, c: number): Question {
  const a = acidById(id)
  const correct = String(Math.round(solution(a, c).pH))
  const { choices, answer } = withChoices(correct, shuffle(['1', '2', '3', '4', '7', '13'].filter((x) => x !== correct)).slice(0, 3))
  return {
    id: `abph:${id}:${c}`,
    topic: 'acids',
    visual: { kind: 'acid3d', molecules: [acidForm(id)], beakerAfter: { id, conc: c } },
    question: `${a.name} (${a.formula}) is a strong acid. What is the pH of a ${c} M solution?`,
    choices,
    answer,
    explain: `A strong acid gives away all of its H⁺, so [H₃O⁺] = ${c} M = 10^−${correct}, and pH = ${correct}.`,
    hint: '0.1 M → pH 1. Each time you dilute ten times, the pH goes up by one.',
    review: review('ph'),
  }
}

/* ---------------------------------------------------------------- strong or weak */
const SW = ['Strong: it splits apart completely in water', 'Weak: only some molecules split apart', 'Not an acid: it can’t give away H⁺']
function strongOrWeak(id: string): Question {
  const a = acidById(id)
  const strong = a.strength === 'strong'
  const s = solution(a, 0.1)
  return {
    id: `abstrong:${id}`,
    topic: 'acids',
    visual: { kind: 'acid3d', molecules: [acidForm(id)], beakerAfter: { id, conc: 0.1 } },
    question: `Is ${a.name.toLowerCase()} (${a.formula}) a strong or a weak acid?`,
    choices: SW,
    answer: strong ? 0 : 1,
    explain: strong
      ? `Strong. In water, every ${a.formula} molecule gives up its H⁺. HCl, HBr and HI are the strong acids here; HF is the odd one out.`
      : `Weak. In 0.1 M solution, ${shareText(s.split)} molecules split apart.${a.id === 'hf' ? ' HF is the weak one among the hydrogen halides: its short H–F bond is strong.' : ''}`,
    hint: 'The strong acids to remember here: HCl, HBr, HI. Most other acids are weak.',
    review: review('strong-weak'),
  }
}

/* ---------------------------------------------------------------- conjugate base */
function conjugate(id: string): Question {
  const a = acidById(id)
  const others = shuffle(ACIDS.filter((b) => b.id !== id).map((b) => b.base.formula))
  // A classic slip: adding an H⁺ instead of removing it.
  const added = { hcl: 'H₂Cl⁺', hbr: 'H₂Br⁺', hi: 'H₂I⁺', hf: 'H₂F⁺', ammonium: 'NH₅²⁺', acetic: 'CH₃C(OH)₂⁺', formic: 'HC(OH)₂⁺' }[id]
  const wrong = [...(added ? [added] : []), ...others].slice(0, 3)
  const { choices, answer } = withChoices(a.base.formula, wrong)
  return {
    id: `abconj:${id}`,
    topic: 'acids',
    visual: { kind: 'acid3d', molecules: [acidForm(id)], after: [acidForm(id), baseForm(id)] },
    question: `What is the conjugate base of ${a.name.toLowerCase()}, ${a.formula}?`,
    choices,
    answer,
    explain: `Take away one H⁺ (the gold hydrogen): ${a.formula} → ${a.base.formula}, ${a.base.name}. The charge drops by one.`,
    hint: 'Remove exactly one H⁺, and lower the charge by one.',
    review: review('conjugates'),
  }
}

/* ---------------------------------------------------------------- which is stronger, and why */
interface Pair {
  a: string
  b: string
  /** The stronger one. */
  win: string
  why: string
  lesson: LessonId
  /** Show the conjugate bases once answered (when the reason is about the base). */
  showBases?: boolean
}
export const PAIRS: Pair[] = [
  { a: 'hf', b: 'hi', win: 'hi', why: 'Down a group the H–X bond gets longer and weaker, so HI gives up H⁺ far more easily. HI is strong; HF is weak.', lesson: 'size' },
  { a: 'hf', b: 'hcl', win: 'hcl', why: 'Chlorine is bigger than fluorine, so the H–Cl bond is longer and weaker. HCl is strong; HF is weak.', lesson: 'size' },
  { a: 'water', b: 'hf', win: 'hf', why: 'Same row: fluorine is more electronegative than oxygen, so the H–F bond is more polar.', lesson: 'size' },
  { a: 'ammonia', b: 'water', win: 'water', why: 'Same row: oxygen is more electronegative than nitrogen, so the O–H bond is more polar.', lesson: 'size' },
  { a: 'methane', b: 'ammonia', win: 'ammonia', why: 'Same row: nitrogen is more electronegative than carbon. (Both are extremely weak acids.)', lesson: 'size' },
  { a: 'ethanol', b: 'acetic', win: 'acetic', why: 'Acetate shares its − charge over two oxygens (resonance); ethoxide keeps it on one.', lesson: 'sharing', showBases: true },
  { a: 'acetic', b: 'chloroacetic', win: 'chloroacetic', why: 'The chlorine pulls electrons toward itself, steadying the − charge of the conjugate base.', lesson: 'sharing', showBases: true },
  { a: 'chloroacetic', b: 'trichloroacetic', win: 'trichloroacetic', why: 'Three electron-pulling chlorines beat one.', lesson: 'sharing' },
  { a: 'dichloroacetic', b: 'chloroacetic', win: 'dichloroacetic', why: 'Two electron-pulling chlorines beat one.', lesson: 'sharing' },
]
const nameOf = (id: string) => ACIDS.find((x) => x.id === id)?.name ?? { water: 'Water', ammonia: 'Ammonia', methane: 'Methane' }[id] ?? id

function stronger(i: number): Question {
  const p = PAIRS[i]
  const label = (id: string) => `${formulaOf(id, 'acid')} (${nameOf(id).toLowerCase()})`
  const choices = [label(p.a), label(p.b), 'They are equally strong']
  return {
    id: `abstronger:${i}`,
    topic: 'acids',
    visual: { kind: 'acid3d', molecules: [acidForm(p.a), acidForm(p.b)], after: p.showBases ? [baseForm(p.a), baseForm(p.b)] : undefined },
    question: `Which is the stronger acid: ${formulaOf(p.a, 'acid')} or ${formulaOf(p.b, 'acid')}?`,
    choices,
    answer: p.win === p.a ? 0 : 1,
    explain: `${formulaOf(p.win, 'acid')}. ${p.why}`,
    hint: p.lesson === 'size' ? 'Same column: the bigger atom wins. Same row: the more electronegative atom wins.' : 'Look at the conjugate base: is its − charge shared, or pulled on by nearby chlorines?',
    review: review(p.lesson),
  }
}

/* ---------------------------------------------------------------- compare pKa values */
function byPka(x: string, y: string): Question {
  const a = acidById(x)
  const b = acidById(y)
  const win = a.pKa! < b.pKa! ? a : b
  const label = (z: typeof a) => `${z.name} (pKa ${z.pKa!.toFixed(2)})`
  return {
    id: `abpka:${x}:${y}`,
    topic: 'acids',
    visual: { kind: 'acid3d', molecules: [acidForm(x), acidForm(y)], beakerAfter: { id: win.id, conc: 0.1 } },
    question: `At the same concentration, which acid gives away more of its H⁺ in water: ${label(a)} or ${label(b)}?`,
    choices: [a.name, b.name, 'Both give away the same share'],
    answer: win === a ? 0 : 1,
    explain: `${win.name}: the smaller pKa means the stronger acid. At 0.1 M, ${shareText(solution(a, 0.1).split)} ${a.name.toLowerCase()} molecules split apart, vs ${shareText(solution(b, 0.1).split)} for ${b.name.toLowerCase()}.`,
    hint: 'Smaller pKa, stronger acid.',
    review: review('strong-weak'),
  }
}

/* ---------------------------------------------------------------- IDs and skills */
export function acidsFromId(kind: string, p: string[]): Question | null {
  const isAcid = (id: string) => ACIDS.some((a) => a.id === id)
  switch (kind) {
    case 'abph':
      return STRONG.includes(p[0]) && CONCENTRATIONS.includes(Number(p[1])) ? strongPH(p[0], Number(p[1])) : null
    case 'abstrong':
      return isAcid(p[0]) ? strongOrWeak(p[0]) : null
    case 'abconj':
      return isAcid(p[0]) ? conjugate(p[0]) : null
    case 'abstronger':
      return PAIRS[Number(p[0])] ? stronger(Number(p[0])) : null
    case 'abpka':
      return WITH_PKA.includes(p[0]) && WITH_PKA.includes(p[1]) && p[0] !== p[1] && acidById(p[0]).pKa !== acidById(p[1]).pKa ? byPka(p[0], p[1]) : null
    default:
      return null
  }
}

export const ACID_SKILLS: Record<string, Skill> = {
  abph: { topic: 'acids', name: 'pH of a strong acid', share: 2, random: () => `abph:${pick(STRONG)}:${pick(CONCENTRATIONS)}` },
  abstrong: { topic: 'acids', name: 'strong vs weak acids', share: 2, random: () => `abstrong:${pick(ACIDS).id}` },
  abconj: { topic: 'acids', name: 'conjugate bases', share: 2, random: () => `abconj:${pick(ACIDS).id}` },
  abstronger: { topic: 'acids', name: 'why one acid is stronger', share: 3, random: () => `abstronger:${Math.floor(Math.random() * PAIRS.length)}` },
  abpka: {
    topic: 'acids',
    name: 'comparing pKa values',
    share: 2,
    random: () => {
      const [x, y] = shuffle(WITH_PKA)
      return `abpka:${x}:${y}`
    },
  },
}
