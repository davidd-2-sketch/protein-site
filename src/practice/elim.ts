/*
  elim.ts — E1/E2 practice cards (Orgo 1 / MCAT level), in the Reactions topic.

  Answers come from verified rules and examples only (sources in reference/README.md):
    • the decision rules in src/reactions/decide.ts (OpenStax §11.12);
    • Zaitsev's rule (the more substituted alkene is usually major), and the one Hofmann
      example with measured numbers in two sources: 2-bromo-2-methylbutane gives mostly
      2-methyl-2-butene with ethoxide, mostly 2-methyl-1-butene with tert-butoxide;
    • 2-bromobutane + ethoxide gives mostly trans-2-butene (MSU);
    • E2 on cyclohexanes needs the leaving group axial (trans-diaxial; OpenStax §11.9, MSU),
      so cis-1-bromo-4-tert-butylcyclohexane eliminates much faster than trans.

  Card kinds (ID prefix = skill):
    elwhich   which mechanism: substrate + reagent (+ heat) → SN1, SN2, E1 or E2
    elzaitsev which alkene is the major product (ethoxide, or bulky tert-butoxide)
    elstage   which moment of the E2 or E1 animation is this frozen frame?
    elmech    which reaction is this frozen frame from?
    elaxial   is this chair set up for E2 (is the halogen axial)?
    eltbu     cis vs trans 1-bromo-4-tert-butylcyclohexane: fast or very slow E2?
    elfact    key ideas (rate laws, carbocations, heat, anti-periplanar…)
*/
import type { Sub } from '../conform/ConformScene'
import { chairReport } from '../conform/ringEnergy'
import { predict, REAGENTS, SUBSTRATES, type Path, type Substrate } from '../reactions/decide'
import type { Skill } from './more'
import type { Question } from './questions'
import { pick, withChoices } from './util'

const review = (m: 'e2' | 'e1' | 'guide', label: string) => ({ module: 'reaction' as const, lessonId: m, label })
const PATHS: Path[] = ['SN2', 'SN1', 'E2', 'E1']
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8]

/* ---------------------------------------------------------------- which mechanism? */
const SUBS = Object.keys(SUBSTRATES) as Substrate[]
/**
 * Combinations with one clear textbook answer. Left out: weak reagents on methyl/1° (only a
 * very slow SN2), weak reagents on 2° (a slow SN1/E1 mixture that sources treat differently),
 * and a bulky base on methyl (a slow SN2).
 */
export function clearCase(sub: Substrate, reagentId: string): boolean {
  const k = REAGENTS.find((r) => r.id === reagentId)?.kind
  if (!k) return false
  if (k === 'weak') return sub === 'tertiary'
  if (sub === 'methyl' && k === 'bulkyBase') return false
  return true
}
const WHICH: [Substrate, string, boolean][] = SUBS.flatMap((s) =>
  REAGENTS.filter((r) => clearCase(s, r.id)).flatMap((r) => [false, true].map((h) => [s, r.id, h] as [Substrate, string, boolean])),
)

function whichCard(sub: Substrate, reagentId: string, heat: boolean, seed: number): Question {
  const r = REAGENTS.find((x) => x.id === reagentId)!
  const p = predict(sub, r, heat)
  const sp = SUBSTRATES[sub]
  const { choices, answer } = withChoices(p.main, PATHS)
  return {
    id: `elwhich:${sub}:${reagentId}:${heat ? 1 : 0}:${seed}`,
    topic: 'reactions',
    visual: { kind: 'substrate', smiles: sp.smiles, center: sp.center, seed },
    question: `${cap(sp.example)} + ${r.formula} (${r.name.toLowerCase()})${heat ? ', with heat' : ', room temperature'}. Which mechanism mainly happens?`,
    choices,
    answer,
    explain: `${p.main}${p.minor ? ` (with some ${p.minor})` : ''}. ${p.why.join(' ')}`,
    hint: 'First: how crowded is the carbon holding Br (methyl, 1°, 2°, 3°)? Then: is the reagent a strong base, a good nucleophile, or weak?',
    review: review('guide', 'Which mechanism?'),
  }
}
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)

/* ---------------------------------------------------------------- Zaitsev vs Hofmann */
interface ZCase {
  name: string
  smiles: string
  center: number
  /** The more substituted alkene (Zaitsev) and the less substituted one, with C=C substitution. */
  zaitsev: [string, number]
  hofmann: [string, number]
}
const ZCASES: Record<string, ZCase> = {
  bb: { name: '2-bromobutane', smiles: 'CCC(C)Br', center: 2, zaitsev: ['2-butene', 2], hofmann: ['1-butene', 1] },
  bmb: { name: '2-bromo-2-methylbutane', smiles: 'CCC(C)(C)Br', center: 2, zaitsev: ['2-methyl-2-butene', 3], hofmann: ['2-methyl-1-butene', 2] },
  b3mb: { name: '2-bromo-3-methylbutane', smiles: 'CC(C)C(C)Br', center: 3, zaitsev: ['2-methyl-2-butene', 3], hofmann: ['3-methyl-1-butene', 1] },
  bdmb: { name: '2-bromo-2,3-dimethylbutane', smiles: 'CC(C)C(C)(C)Br', center: 3, zaitsev: ['2,3-dimethyl-2-butene', 4], hofmann: ['2,3-dimethyl-1-butene', 2] },
  bmp: { name: '3-bromo-3-methylpentane', smiles: 'CCC(C)(Br)CC', center: 2, zaitsev: ['3-methyl-2-pentene', 3], hofmann: ['2-ethyl-1-butene', 2] },
}
/** Bulky-base (Hofmann) cards only for the example with published numbers. */
const Z_IDS: [string, 'eto' | 'tbuo'][] = [...Object.keys(ZCASES).map((k) => [k, 'eto'] as [string, 'eto']), ['bmb', 'tbuo']]
const subst = (n: number) => ['', 'monosubstituted', 'disubstituted', 'trisubstituted', 'tetrasubstituted'][n]

function zaitsevCard(id: string, base: 'eto' | 'tbuo', seed: number): Question {
  const z = ZCASES[id]
  const bulky = base === 'tbuo'
  const [right, wrong] = bulky ? [z.hofmann, z.zaitsev] : [z.zaitsev, z.hofmann]
  const { choices, answer } = withChoices(right[0], [wrong[0]])
  return {
    id: `elzaitsev:${id}:${base}:${seed}`,
    topic: 'reactions',
    visual: { kind: 'substrate', smiles: z.smiles, center: z.center, seed },
    question: `${cap(z.name)} reacts with ${bulky ? 'potassium tert-butoxide ((CH₃)₃CO⁻, a bulky base)' : 'sodium ethoxide (CH₃CH₂O⁻)'} by E2. Which alkene is the major product?`,
    choices,
    answer,
    explain: bulky
      ? `${right[0]} (the Hofmann product). tert-Butoxide is too bulky to reach the more crowded β-hydrogens, so it takes one from the CH₃ on the edge, giving the less substituted alkene. With ethoxide, ${wrong[0]} would be major instead.`
      : `${right[0]} (Zaitsev’s rule): it is ${subst(right[1])} (${right[1]} carbon groups on the C=C), while ${wrong[0]} is ${subst(wrong[1])}. More substituted alkenes are more stable, so a small base like ethoxide mostly forms them.${id === 'bb' ? ' (Mostly trans-2-butene.)' : ''}`,
    hint: 'Find the β-carbons (next to the carbon holding Br). Which double bond would have more carbon groups on it? Is the base small or bulky?',
    review: review('e2', 'The E2 reaction'),
  }
}

/* ---------------------------------------------------------------- frozen frames */
const STAGE: Record<'e2' | 'e1', Record<string, [string, string]>> = {
  e2: {
    '0.04': ['Reactants: the base is still approaching', 'Br is fully bonded and the base hasn’t reached the H yet.'],
    '0.46': ['Transition state: bonds forming and breaking at once', 'Dashed (partial) bonds to H and to Br at the same moment: E2 happens in one step.'],
    '0.97': ['Products: an alkene, ethanol, and bromide', 'The C=C double bond is complete, ethanol has the H, and bromide has drifted away.'],
  },
  e1: {
    '0.03': ['Reactants: bromide still attached', 'The C–Br bond is intact; nothing has happened yet.'],
    '0.43': ['The carbocation intermediate', 'Bromide has left and the carbon is flat (sp²) with an empty p orbital: the carbocation. Water hasn’t taken an H yet.'],
    '0.97': ['Products: an alkene and H₃O⁺', 'The C=C double bond has formed and water has become H₃O⁺.'],
  },
}

function stageCard(mech: 'e2' | 'e1', s: string): Question {
  const [right, why] = STAGE[mech][s]
  const { choices, answer } = withChoices(right, Object.values(STAGE[mech]).map((x) => x[0]))
  return {
    id: `elstage:${mech}:${s}`,
    topic: 'reactions',
    visual: { kind: 'sn2', s: Number(s), mech },
    question: `This is one frozen frame of the ${mech.toUpperCase()} reaction${mech === 'e2' ? ' (ethoxide + 2-bromobutane)' : ' (tert-butyl bromide in water)'}. Which moment is it?`,
    choices,
    answer,
    explain: `${right}. ${why}`,
    hint: 'Look at the C–Br bond and the C–H bond: solid, dashed, or gone? Is there a double bond yet?',
    review: review(mech, `The ${mech.toUpperCase()} reaction`),
  }
}

const MECH_FRAMES: Record<string, { mech: 'sn2' | 'e2' | 'e1'; s: number; path: Path; why: string }> = {
  e2: { mech: 'e2', s: 0.46, path: 'E2', why: 'The base is pulling off an H on the carbon next door while Br leaves, all at once (partial bonds to both): E2.' },
  e1: { mech: 'e1', s: 0.6, path: 'E1', why: 'Bromide is already gone (it left first, making a carbocation), and water is taking an H from the neighboring carbon: E1.' },
  sn2: { mech: 'sn2', s: 0.5, path: 'SN2', why: 'The nucleophile bonds to the carbon itself from the back while Br leaves from the front, all at once: SN2.' },
}
function mechCard(key: string): Question {
  const f = MECH_FRAMES[key]
  const { choices, answer } = withChoices(f.path, PATHS)
  return {
    id: `elmech:${key}`,
    topic: 'reactions',
    visual: { kind: 'sn2', s: f.s, mech: f.mech },
    question: 'Which reaction is this frozen frame from? (Drag to turn it.)',
    choices,
    answer,
    explain: f.why,
    hint: 'Is the incoming molecule attacking the carbon (substitution) or an H (elimination)? Has Br already left (two steps) or is it leaving right now (one step)?',
    review: review(f.path === 'E1' ? 'e1' : f.path === 'E2' ? 'e2' : 'guide', f.path === 'SN2' ? 'Which mechanism?' : `The ${f.path} reaction`),
  }
}

/* ---------------------------------------------------------------- rings: trans-diaxial E2 */
const halo = (g: 'Cl' | 'Br') => (g === 'Cl' ? 'chlorine' : 'bromine')

function axialCard(g: 'Cl' | 'Br', at: number, face: 'up' | 'down', flipped: boolean): Question {
  const subs: Sub[] = [{ at, face, group: g }]
  const axial = chairReport(subs, flipped).positions[0] === 'axial'
  const yes = `Yes: the ${halo(g)} is axial`
  const no = `Not yet: the ${halo(g)} is equatorial; the ring must flip first`
  const { choices, answer } = withChoices(axial ? yes : no, [axial ? no : yes])
  return {
    id: `elaxial:${g}:${at}:${face}:${flipped ? 1 : 0}`,
    topic: 'reactions',
    visual: { kind: 'conform', mode: 'ring', subs, flipped },
    question: `${g === 'Cl' ? 'Chloro' : 'Bromo'}cyclohexane, with a strong base. Can this chair do E2 as drawn?`,
    choices,
    answer,
    explain: axial
      ? `Yes. E2 needs the H and the leaving group anti-periplanar. On a chair that means both axial (trans-diaxial): an axial ${halo(g)} points straight up or down, exactly opposite the axial H on each neighboring carbon.`
      : `Not in this chair. An equatorial ${halo(g)} isn’t anti-periplanar to any H on the neighboring carbons. The ring has to flip so the ${halo(g)} becomes axial; then E2 can happen.`,
    hint: 'E2 on a ring needs the leaving group and a neighboring H both axial (trans-diaxial). Is the halogen pointing straight up/down?',
    review: review('e2', 'The E2 reaction'),
  }
}

/** cis/trans-1-bromo-4-tert-butylcyclohexane, drawn in its locked chair (tert-butyl equatorial). */
function tbuSubs(cis: boolean, at: number): { subs: Sub[]; flipped: boolean } {
  const subs: Sub[] = [
    { at, face: 'up', group: 'Br' },
    { at: (at + 3) % 6, face: cis ? 'up' : 'down', group: 'tBu' },
  ]
  const flipped = chairReport(subs, false).positions[1] === 'axial'
  return { subs, flipped }
}

function tbuCard(cis: boolean, at: number): Question {
  const { subs, flipped } = tbuSubs(cis, at)
  const brAxial = chairReport(subs, flipped).positions[0] === 'axial'
  const fast = 'Fast: Br is axial, anti to axial H atoms next door'
  const slow = 'Very slow: Br is equatorial, and the ring can’t flip to fix it'
  const { choices, answer } = withChoices(brAxial ? fast : slow, [brAxial ? slow : fast])
  return {
    id: `eltbu:${cis ? 1 : 0}:${at}`,
    topic: 'reactions',
    visual: { kind: 'conform', mode: 'ring', subs, flipped },
    question: `${cis ? 'cis' : 'trans'}-1-Bromo-4-tert-butylcyclohexane with sodium ethoxide. How fast is its E2 reaction?`,
    choices,
    answer,
    explain: `${brAxial ? 'Fast' : 'Very slow'}. The huge tert-butyl group stays equatorial, locking the ring. In the ${cis ? 'cis' : 'trans'} isomer that puts Br ${brAxial ? 'axial, trans-diaxial to the neighboring axial H atoms, just what E2 needs' : 'equatorial; the flip that would make it axial would also force tert-butyl axial, so almost no molecules are ever in the right shape'}. So the cis isomer eliminates much faster than the trans.`,
    hint: 'Where must tert-butyl sit? Then: is Br axial or equatorial in that chair?',
    review: review('e2', 'The E2 reaction'),
  }
}

/* ---------------------------------------------------------------- key ideas */
interface Fact {
  q: string
  right: string
  wrong: string[]
  why: string
  mech: 'e2' | 'e1'
}
const FACTS: Fact[] = [
  { mech: 'e2', q: 'What is the rate law for an E2 reaction?', right: 'rate = k[base][RX]', wrong: ['rate = k[RX]', 'rate = k[base]', 'rate = k[RX]²'], why: 'E2 is one step involving both the base and the substrate, so both appear in the rate law: second order (the “2” in E2).' },
  { mech: 'e1', q: 'What is the rate law for an E1 reaction?', right: 'rate = k[RX]', wrong: ['rate = k[base][RX]', 'rate = k[base]', 'rate = k[RX][H₂O]²'], why: 'The slow step is the C–X bond breaking on its own to form a carbocation. The base acts only afterward, so it isn’t in the rate law: first order (the “1” in E1).' },
  { mech: 'e2', q: 'How must the β-hydrogen and the leaving group be arranged for E2?', right: 'Anti-periplanar (180° apart, in one plane)', wrong: ['Syn-periplanar (0°, same side)', 'Gauche (60° apart)', 'Any arrangement works'], why: 'Anti-periplanar lines up the C–H bond with the back of the C–X bond, so its electrons can form the π bond as X leaves. E2 strongly prefers it.' },
  { mech: 'e1', q: 'Which intermediate forms in an E1 reaction?', right: 'A carbocation', wrong: ['A carbanion', 'None: E1 is one step', 'A radical'], why: 'E1 is two steps: the leaving group leaves first, giving a flat carbocation; then a base removes a neighboring H.' },
  { mech: 'e1', q: 'SN1 and E1 often happen together. Why?', right: 'They share the same carbocation intermediate', wrong: ['They have the same transition state', 'Both need a strong base', 'Both are one step'], why: 'After the slow step makes a carbocation, a weak nucleophile can either bond to it (SN1) or take a neighboring H (E1). You usually get a mixture.' },
  { mech: 'e1', q: 'For an SN1/E1 mixture, what does heating do?', right: 'Shifts the products toward elimination', wrong: ['Shifts them toward substitution', 'Has no effect on the ratio', 'Stops elimination entirely'], why: 'Elimination makes more molecules (higher entropy), so higher temperatures favor it.' },
  { mech: 'e2', q: 'What does Zaitsev’s rule predict?', right: 'The more substituted alkene is usually the major product', wrong: ['The less substituted alkene is always major', 'Only cis alkenes form', 'Substitution beats elimination'], why: 'More substituted alkenes (more carbon groups on the C=C) are more stable, and a small base usually forms mostly that one.' },
  { mech: 'e2', q: 'Why does tert-butoxide give more of the less substituted (Hofmann) alkene?', right: 'It is bulky, so it takes the easiest-to-reach H', wrong: ['It is a weak base', 'It forms a carbocation first', 'It only reacts with methyl halides'], why: 'The β-hydrogens on the edge (a CH₃) are less crowded than those on an inner carbon, so a bulky base reaches them more easily.' },
  { mech: 'e2', q: 'Why can’t bromomethane (CH₃Br) undergo elimination?', right: 'It has no β-hydrogen (no neighboring carbon)', wrong: ['Its C–Br bond is too strong', 'Methyl carbocations are too stable', 'It is too crowded'], why: 'Elimination removes an H from the carbon next to the one holding the leaving group. CH₃Br has no such carbon, so only substitution (SN2) is possible.' },
  { mech: 'e2', q: 'Which kind of reagent is needed for E2?', right: 'A strong base', wrong: ['A weak base like water', 'A good nucleophile that is a weak base, like I⁻', 'An acid'], why: 'In E2 the base pulls off the H at the same moment the leaving group leaves, so it must be strong (HO⁻, RO⁻, tert-butoxide). Weak bases wait for a carbocation (E1).' },
  { mech: 'e1', q: 'Which substrate reacts fastest by E1?', right: 'A tertiary alkyl halide', wrong: ['A primary alkyl halide', 'A methyl halide', 'A secondary and a primary react equally'], why: 'The slow step forms a carbocation, and tertiary carbocations are the most stable. Methyl and primary carbocations are too unstable to form.' },
  { mech: 'e1', q: 'Can the carbocation in an E1 reaction rearrange?', right: 'Yes, by a hydride or methyl shift to a more stable carbocation', wrong: ['No, carbocations never rearrange', 'Only in E2 reactions', 'Only if the base is bulky'], why: 'Like in SN1, a less stable carbocation can shift an H or CH₃ from a neighbor to become more stable before the H is removed. E2 has no carbocation, so it never rearranges.' },
  { mech: 'e2', q: 'On a cyclohexane chair, where must the leaving group be for E2?', right: 'Axial, with an axial H on the neighboring carbon (trans-diaxial)', wrong: ['Equatorial', 'Either; position doesn’t matter', 'Axial, with an equatorial H next door'], why: 'Only axial–axial bonds on neighboring carbons are anti-periplanar (180°). If the leaving group is equatorial, the ring must flip before E2 can happen.' },
  { mech: 'e2', q: '2-Bromobutane + sodium ethoxide: which 2-butene is major?', right: 'trans-2-Butene', wrong: ['cis-2-Butene', 'Equal amounts of each', 'Neither: only 1-butene forms'], why: 'In trans-2-butene the two CH₃ groups are on opposite sides of the C=C, so they don’t crowd each other: it is more stable, and forms more.' },
  { mech: 'e2', q: 'In an E2 reaction, how many steps are there?', right: 'One (concerted)', wrong: ['Two, through a carbocation', 'Three', 'Two, through a carbanion'], why: 'The base takes the H, the π bond forms, and the leaving group leaves all in one step, with one transition state.' },
]

function factCard(i: number): Question {
  const f = FACTS[i]
  const { choices, answer } = withChoices(f.right, f.wrong)
  return {
    id: `elfact:${i}`,
    topic: 'reactions',
    visual: f.mech === 'e2' ? { kind: 'sn2', s: 0.46, mech: 'e2' } : { kind: 'sn2', s: 0.43, mech: 'e1' },
    question: f.q,
    choices,
    answer,
    explain: f.why,
    review: review(f.mech, `The ${f.mech.toUpperCase()} reaction`),
  }
}

/* ---------------------------------------------------------------- registry */
const HALOS = ['Cl', 'Br'] as const
const bool = () => Math.random() < 0.5
export const ELIM_SKILLS: Record<string, Skill> = {
  elwhich: { topic: 'reactions', name: 'which mechanism (SN1, SN2, E1, E2)', share: 1.6, random: () => { const [s, r, h] = pick(WHICH); return `elwhich:${s}:${r}:${h ? 1 : 0}:${pick(SEEDS)}` } },
  elzaitsev: { topic: 'reactions', name: 'Zaitsev vs Hofmann', share: 1, random: () => { const [id, b] = pick(Z_IDS); return `elzaitsev:${id}:${b}:${pick(SEEDS)}` } },
  elstage: { topic: 'reactions', name: 'the E1 and E2 mechanisms', share: 0.6, random: () => { const m = pick(['e2', 'e1'] as const); return `elstage:${m}:${pick(Object.keys(STAGE[m]))}` } },
  elmech: { topic: 'reactions', name: 'the E1 and E2 mechanisms', share: 0.5, random: () => `elmech:${pick(Object.keys(MECH_FRAMES))}` },
  elaxial: { topic: 'reactions', name: 'E2 on rings (trans-diaxial)', share: 0.7, random: () => `elaxial:${pick(HALOS)}:${Math.floor(Math.random() * 6)}:${bool() ? 'up' : 'down'}:${bool() ? 1 : 0}` },
  eltbu: { topic: 'reactions', name: 'E2 on rings (trans-diaxial)', share: 0.4, random: () => `eltbu:${bool() ? 1 : 0}:${Math.floor(Math.random() * 6)}` },
  elfact: { topic: 'reactions', name: 'E1 and E2 key ideas', share: 1, random: () => `elfact:${Math.floor(Math.random() * FACTS.length)}` },
}

/** Rebuild one of these cards from its ID (or null if malformed). */
export function elimFromId(kind: string, p: string[]): Question | null {
  const n = (i: number) => Number(p[i])
  const seed = (i: number) => SEEDS.includes(n(i))
  const at = (x: number) => Number.isInteger(x) && x >= 0 && x < 6
  switch (kind) {
    case 'elwhich':
      return (SUBS as string[]).includes(p[0]) && clearCase(p[0] as Substrate, p[1]) && (p[2] === '0' || p[2] === '1') && seed(3) ? whichCard(p[0] as Substrate, p[1], p[2] === '1', n(3)) : null
    case 'elzaitsev':
      return Z_IDS.some(([id, b]) => id === p[0] && b === p[1]) && seed(2) ? zaitsevCard(p[0], p[1] as 'eto' | 'tbuo', n(2)) : null
    case 'elstage':
      return (p[0] === 'e2' || p[0] === 'e1') && STAGE[p[0]][p[1]] ? stageCard(p[0], p[1]) : null
    case 'elmech':
      return MECH_FRAMES[p[0]] ? mechCard(p[0]) : null
    case 'elaxial':
      return (p[0] === 'Cl' || p[0] === 'Br') && at(n(1)) && (p[2] === 'up' || p[2] === 'down') ? axialCard(p[0], n(1), p[2], p[3] === '1') : null
    case 'eltbu':
      return (p[0] === '0' || p[0] === '1') && at(n(1)) ? tbuCard(p[0] === '1', n(1)) : null
    case 'elfact':
      return FACTS[n(0)] ? factCard(n(0)) : null
  }
  return null
}

/** For tests: every card ID each kind can make. */
export function elimIds(): string[] {
  return [
    ...WHICH.flatMap(([s, r, h]) => SEEDS.map((sd) => `elwhich:${s}:${r}:${h ? 1 : 0}:${sd}`)),
    ...Z_IDS.flatMap(([id, b]) => SEEDS.map((sd) => `elzaitsev:${id}:${b}:${sd}`)),
    ...(['e2', 'e1'] as const).flatMap((m) => Object.keys(STAGE[m]).map((s) => `elstage:${m}:${s}`)),
    ...Object.keys(MECH_FRAMES).map((k) => `elmech:${k}`),
    ...HALOS.flatMap((g) => [0, 1, 2, 3, 4, 5].flatMap((a) => ['up', 'down'].flatMap((f) => [0, 1].map((fl) => `elaxial:${g}:${a}:${f}:${fl}`)))),
    ...[0, 1].flatMap((c) => [0, 1, 2, 3, 4, 5].map((a) => `eltbu:${c}:${a}`)),
    ...FACTS.map((_, i) => `elfact:${i}`),
  ]
}

export const _test = { ZCASES, tbuSubs }
