/*
  conform.ts — Conformations practice cards (Orgo 1 level).

  Every number comes from the verified textbook values (src/conform/energy.ts, chains.ts,
  ringEnergy.ts; sources in reference/README.md), and every answer is worked out, not typed.

  Card kinds (ID prefix = skill):
    cfname     name the conformation in a Newman projection
    cfenergy   its strain energy (relative to the most stable)
    cfrank     which of three Newman projections is most stable
    cfbarrier  barrier to rotation about a bond
    cfaxeq     is this group axial or equatorial? (3D chair)
    cfflip     what it becomes after a ring flip (the flip plays when answered)
    cfstable   is this chair, or the flipped one, more stable?
    cfcistrans is this disubstituted chair cis or trans? (3D)
    cfdiequ    can this isomer put both groups equatorial?
    cfpercent  about what fraction is equatorial at 25 °C
    cffact     key ideas (torsional vs steric strain, ring flips, tert-butyl lock…)
*/
import { barrier, CHAINS, conformationName, keyPoints, type Chain } from '../conform/chains'
import type { RingGroup, Sub } from '../conform/ConformScene'
import { axialPenalty, DIAXIAL, fractionLower } from '../conform/energy'
import { chairBalance, chairReport, groupLabel } from '../conform/ringEnergy'
import type { Skill } from './more'
import type { Question } from './questions'
import { pick, shuffle, withChoices } from './util'

const review = (lessonId: string, label: string) => ({ module: 'conform' as const, lessonId, label })
const CHAIN_IDS = Object.keys(CHAINS) as Chain[]
const NOT_ETHANE = CHAIN_IDS.filter((c) => c !== 'ethane')
const ANGLES = [0, 60, 120, 180, 240, 300]
const ROTS = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330]
const GROUPS = Object.keys(DIAXIAL) as RingGroup[]
const kj = (e: number) => `${Number.isInteger(e) ? e : e.toFixed(1)} kJ/mol`
const rel = (chain: Chain, phi: number) => {
  const k = keyPoints(chain)
  return k.find((x) => x.phi === phi)!.e - Math.min(...k.map((x) => x.e))
}
const bondOf = (c: Chain) => `${CHAINS[c].name}, looking down ${CHAINS[c].bond}`

/* ---------------------------------------------------------------- Newman cards */
function nameCard(chain: Chain, phi: number, rot: number): Question {
  const name = conformationName(chain, phi)!
  const names = [...new Set(keyPoints(chain).map((k) => k.name))]
  const { choices, answer } = withChoices(name, names.filter((n) => n !== name))
  const butaneLike = names.includes('Anti')
  return {
    id: `cfname:${chain}:${phi}:${rot}`,
    topic: 'conform',
    visual: { kind: 'conform', mode: 'newman', chain, phis: [phi], rot },
    question: `${bondOf(chain)}. Which conformation is this?`,
    choices,
    answer,
    explain: butaneLike
      ? `${name}. Staggered with the two CH₃ groups 180° apart is anti, 60° apart is gauche; eclipsed with CH₃ behind CH₃ is fully eclipsed.`
      : `${name}: ${name === 'Staggered' ? 'each back bond sits between two front bonds' : 'each back bond hides directly behind a front bond'}.`,
    hint: 'Do the back bonds sit between the front bonds (staggered) or behind them (eclipsed)? Then check where the big groups are.',
    review: review(butaneLike ? 'butane' : 'newman', butaneLike ? 'Butane' : 'Newman projections'),
  }
}

function energyCard(chain: Chain, phi: number, rot: number): Question {
  const e = rel(chain, phi)
  const others = [...new Set(keyPoints(chain).map((k) => rel(chain, k.phi)))].filter((x) => Math.abs(x - e) > 0.05)
  const extra = [e + 3.8, e + 6, Math.max(0, e - 4), e + 11].filter((x) => x >= 0 && !others.some((o) => Math.abs(o - x) < 0.05) && Math.abs(x - e) > 0.05)
  const wrong = shuffle([...others, ...extra]).slice(0, 3).map(kj)
  const { choices, answer } = withChoices(kj(e), wrong)
  return {
    id: `cfenergy:${chain}:${phi}:${rot}`,
    topic: 'conform',
    visual: { kind: 'conform', mode: 'newman', chain, phis: [phi], rot },
    question: `${bondOf(chain)}. How much higher in energy is this conformation than the most stable one?`,
    choices,
    answer,
    explain: `${kj(e)}. Add up the interactions: eclipsed H↔H 4.0, H↔CH₃ 6.0, CH₃↔CH₃ 11, and gauche CH₃↔CH₃ 3.8 kJ/mol, then subtract the most stable conformation’s total.`,
    hint: 'List every eclipsed pair and every gauche CH₃↔CH₃ pair, and add their costs.',
    review: review('butane', 'Butane'),
  }
}

const LETTERS = ['A', 'B', 'C']
function rankCard(chain: Chain, a: number, b: number, c: number, rot: number): Question {
  const phis = [a, b, c]
  const es = phis.map((p) => rel(chain, p))
  const best = es.indexOf(Math.min(...es))
  return {
    id: `cfrank:${chain}:${a}:${b}:${c}:${rot}`,
    topic: 'conform',
    visual: { kind: 'conform', mode: 'newman', chain, phis, rot },
    question: `${bondOf(chain)}. Which conformation is the most stable?`,
    choices: LETTERS.map((l) => `${l}`),
    answer: best,
    explain: `${LETTERS[best]} (${kj(es[best])}). The others: ${phis.map((_, i) => (i === best ? '' : `${LETTERS[i]} ${kj(es[i])}`)).filter(Boolean).join(', ')}. Staggered beats eclipsed; then keep the big groups apart.`,
    hint: 'First rule out eclipsed ones. Among staggered, count gauche CH₃↔CH₃ pairs.',
    review: review('butane', 'Butane'),
  }
}

function randomRank(): string {
  for (;;) {
    const chain = pick(NOT_ETHANE)
    const [a, b, c] = shuffle(ANGLES).slice(0, 3)
    const es = [a, b, c].map((p) => rel(chain, p))
    const min = Math.min(...es)
    if (es.filter((e) => Math.abs(e - min) < 0.05).length === 1) return `cfrank:${chain}:${a}:${b}:${c}:${pick(ROTS)}`
  }
}

function barrierCard(chain: Chain): Question {
  const e = barrier(chain)
  const others = [...new Set(CHAIN_IDS.map(barrier))].filter((x) => Math.abs(x - e) > 0.05)
  const { choices, answer } = withChoices(kj(e), shuffle(others).slice(0, 3).map(kj))
  return {
    id: `cfbarrier:${chain}`,
    topic: 'conform',
    visual: { kind: 'conform', mode: 'newman', chain, phis: [0], rot: 0 },
    question: `What is the barrier to rotation about the ${CHAINS[chain].bond} bond of ${CHAINS[chain].name.toLowerCase()} (highest minus lowest conformation)?`,
    choices,
    answer,
    explain: `${kj(e)}: the worst eclipsed conformation minus the best staggered one, using H↔H 4.0, H↔CH₃ 6.0, CH₃↔CH₃ 11 (eclipsed) and 3.8 (gauche CH₃↔CH₃) kJ/mol.${chain === 'ethane' ? ' (3 × 4.0 = 12.)' : chain === 'propane' ? ' (2 × 4.0 + 6.0 = 14.)' : ''}`,
    hint: 'Find the most strained eclipsed form and the least strained staggered form.',
    review: review('butane', 'Butane'),
  }
}

/* ---------------------------------------------------------------- chair cards */
const subsFrom = (g: RingGroup, at: number, face: 'up' | 'down'): Sub[] => [{ at, face, group: g }]

function axeqCard(g: RingGroup, at: number, face: 'up' | 'down', flipped: boolean): Question {
  const pos = chairReport(subsFrom(g, at, face), flipped).positions[0]
  const { choices, answer } = withChoices(pos === 'axial' ? 'Axial' : 'Equatorial', [pos === 'axial' ? 'Equatorial' : 'Axial'])
  return {
    id: `cfaxeq:${g}:${at}:${face}:${flipped ? 1 : 0}`,
    topic: 'conform',
    visual: { kind: 'conform', mode: 'ring', subs: subsFrom(g, at, face), flipped },
    question: `Is the ${groupLabel(g)} group axial or equatorial in this chair?`,
    choices,
    answer,
    explain: pos === 'axial' ? `Axial: it points straight up or down, parallel to the ring’s axis, alongside the other axial H atoms on that face (1,3-diaxial).` : 'Equatorial: it points outward around the ring’s middle, roughly parallel to two ring bonds.',
    hint: 'Axial bonds are vertical (parallel to the ring axis). Equatorial bonds stick out sideways.',
    review: review('chair', 'The chair'),
  }
}

function flipCard(g: RingGroup, at: number, face: 'up' | 'down', flipped: boolean): Question {
  const before = chairReport(subsFrom(g, at, face), flipped).positions[0]
  const after = before === 'axial' ? 'equatorial' : 'axial'
  const right = `${after[0].toUpperCase()}${after.slice(1)}, still ${face}`
  const wrong = [`${before[0].toUpperCase()}${before.slice(1)}, now ${face === 'up' ? 'down' : 'up'}`, `${after[0].toUpperCase()}${after.slice(1)}, now ${face === 'up' ? 'down' : 'up'}`, `${before[0].toUpperCase()}${before.slice(1)}, still ${face}`]
  const { choices, answer } = withChoices(right, wrong)
  return {
    id: `cfflip:${g}:${at}:${face}:${flipped ? 1 : 0}`,
    topic: 'conform',
    visual: { kind: 'conform', mode: 'ring', subs: subsFrom(g, at, face), flipped, flipAfter: true },
    question: `Here the ${groupLabel(g)} is ${before} and points ${face}. After a ring flip it will be…`,
    choices,
    answer,
    explain: `${right}. A ring flip swaps axial ↔ equatorial at every carbon, but a group never changes faces (that would need a bond to break). Watch the flip.`,
    hint: 'Flip: axial ↔ equatorial changes. Up/down doesn’t.',
    review: review('ring-flip', 'The ring flip'),
  }
}

function stableCard(g1: RingGroup, g2: RingGroup | 'none', pos: number, cis: boolean, flipped: boolean): Question {
  const subs: Sub[] = [{ at: 0, face: 'up', group: g1 }]
  if (g2 !== 'none') subs.push({ at: pos - 1, face: cis ? 'up' : 'down', group: g2 })
  const b = chairBalance(subs)
  const shownIsA = !flipped
  const correct = b.better === 'equal' ? 'Equally stable' : (b.better === 'A') === shownIsA ? 'This chair' : 'The flipped chair'
  const choices = ['This chair', 'The flipped chair', 'Equally stable']
  const r = (x: ReturnType<typeof chairReport>) => subs.map((s, i) => `${groupLabel(s.group)} ${x.positions[i]}`).join(', ')
  const shown = flipped ? b.b : b.a
  const other = flipped ? b.a : b.b
  return {
    id: `cfstable:${g1}:${g2}:${pos}:${cis ? 1 : 0}:${flipped ? 1 : 0}`,
    topic: 'conform',
    visual: { kind: 'conform', mode: 'ring', subs, flipped, flipAfter: correct === 'The flipped chair', diaxialAfter: true },
    question: `This chair has ${subs.map((x) => groupLabel(x.group)).join(' and ')} on the ring${subs.length > 1 ? ` (1,${pos}, ${cis ? 'cis' : 'trans'})` : ''}. Which is more stable: this chair, or the chair you get after a ring flip?`,
    choices,
    answer: choices.indexOf(correct),
    explain: `${correct}. This chair: ${r(shown)} (${shown.strain.toFixed(1)} kJ/mol${shown.extra.length ? ' plus a clash' : ''}). Flipped: ${r(other)} (${other.strain.toFixed(1)} kJ/mol${other.extra.length ? ' plus a clash' : ''}). Big groups want to be equatorial; an axial group costs two 1,3-diaxial interactions.`,
    hint: 'Count the axial groups in each chair, and weigh them: tert-butyl costs far more than CH₃ or OH.',
    review: review(g2 === 'none' ? 'substituents' : 'two-groups', 'Substituents'),
  }
}

/** Random disubstituted (or mono) chair whose answer can be decided from counted strain. */
function randomStable(): string {
  for (;;) {
    const g1 = pick(GROUPS)
    const g2 = Math.random() < 0.3 ? 'none' : pick(GROUPS)
    const pos = pick([2, 3, 4])
    const cis = Math.random() < 0.5
    const subs: Sub[] = [{ at: 0, face: 'up', group: g1 }]
    if (g2 !== 'none') subs.push({ at: pos - 1, face: cis ? 'up' : 'down', group: g2 })
    const b = chairBalance(subs)
    // Skip cases where an uncounted interaction appears in both chairs (can't be decided honestly).
    if (b.a.extra.length && b.b.extra.length) continue
    if (b.approximate && b.better === 'equal') continue
    return `cfstable:${g1}:${g2}:${pos}:${cis ? 1 : 0}:${Math.random() < 0.5 ? 1 : 0}`
  }
}

function cisTransCard(g1: RingGroup, g2: RingGroup, pos: number, cis: boolean, flipped: boolean): Question {
  const subs: Sub[] = [
    { at: 0, face: 'up', group: g1 },
    { at: pos - 1, face: cis ? 'up' : 'down', group: g2 },
  ]
  const { choices, answer } = withChoices(cis ? 'cis' : 'trans', [cis ? 'trans' : 'cis'])
  const p = chairReport(subs, flipped).positions
  return {
    id: `cfcistrans:${g1}:${g2}:${pos}:${cis ? 1 : 0}:${flipped ? 1 : 0}`,
    topic: 'conform',
    visual: { kind: 'conform', mode: 'ring', subs, flipped },
    question: `This ring has a ${groupLabel(g1)} and a ${groupLabel(g2)}, 1,${pos} to each other. Is this the cis or the trans isomer?`,
    choices,
    answer,
    explain: `${cis ? 'cis' : 'trans'}: both groups are on ${cis ? 'the same face' : 'opposite faces'} of the ring (here ${p[0]} and ${p[1]}). Don’t judge by axial/equatorial alone: check whether each bond points up or down.`,
    hint: 'Ask of each group: does its bond point up or down? Same → cis, different → trans.',
    review: review('two-groups', 'Two substituents'),
  }
}

/** Can this isomer put both groups equatorial? */
function diequCard(pos: number, cis: boolean, g: RingGroup): Question {
  const subs: Sub[] = [
    { at: 0, face: 'up', group: g },
    { at: pos - 1, face: cis ? 'up' : 'down', group: g },
  ]
  const can = [false, true].some((f) => chairReport(subs, f).positions.every((x) => x === 'equatorial'))
  const { choices, answer } = withChoices(can ? 'Yes' : 'No: one group is always axial', [can ? 'No: one group is always axial' : 'Yes'])
  const name = `${cis ? 'cis' : 'trans'}-1,${pos}-di${g === 'CH3' ? 'methyl' : g === 'Et' ? 'ethyl' : g === 'Cl' ? 'chloro' : 'bromo'}cyclohexane`
  return {
    id: `cfdiequ:${pos}:${cis ? 1 : 0}:${g}`,
    topic: 'conform',
    visual: { kind: 'conform', mode: 'ring', subs, flipped: false, flipAfter: true },
    question: `Can ${name} put both groups equatorial?`,
    choices,
    answer,
    explain: `${can ? 'Yes' : 'No'}. In a chair, ${cis ? 'cis' : 'trans'}-1,${pos} is always ${can ? 'equatorial–equatorial or axial–axial' : 'one axial and one equatorial'}. (Pattern: 1,2 and 1,4 → trans can be e,e; 1,3 → cis can be e,e.)`,
    hint: 'Draw (or flip) the chair: which faces are “up” at each position?',
    review: review('two-groups', 'Two substituents'),
  }
}

function percentCard(g: RingGroup): Question {
  const dE = axialPenalty(g)
  const f = fractionLower(dE)
  const fmt = (x: number) => (x > 0.999 ? '> 99.9%' : `about ${Math.round(x * 100)}%`)
  // Wrong answers stay clearly apart from the right one (no "95%" next to "96%").
  const opts = [0.5, 0.7, 0.85, 0.95, 0.99, 0.9995].filter((x) => Math.abs(x - f) > 0.035 && fmt(x) !== fmt(f)).map(fmt)
  const { choices, answer } = withChoices(fmt(f), [...new Set(opts)].slice(0, 3))
  return {
    id: `cfpercent:${g}`,
    topic: 'conform',
    visual: { kind: 'conform', mode: 'ring', subs: [{ at: 0, face: 'up', group: g }], flipped: true, diaxialAfter: true },
    question: `An axial ${groupLabel(g)} costs ${dE.toFixed(1)} kJ/mol (two 1,3-diaxial interactions). At 25 °C, what fraction of molecules have it equatorial?`,
    choices,
    answer,
    explain: `${fmt(f)}. K = e^(ΔE/RT) = e^(${dE.toFixed(1)} / 2.48) ≈ ${Math.exp(dE / 2.4776).toFixed(dE > 15 ? 0 : 1)}, so equatorial : axial ≈ ${Math.exp(dE / 2.4776).toFixed(dE > 15 ? 0 : 1)} : 1. (Treating the strain as the free-energy difference, as textbooks do.)`,
    hint: 'RT ≈ 2.48 kJ/mol at 25 °C. Every 5.7 kJ/mol is about a factor of 10.',
    review: review('substituents', 'Substituents'),
  }
}

/* ---------------------------------------------------------------- key ideas (all verified) */
const FACTS: { q: string; right: string; wrong: string[]; why: string; lesson: string }[] = [
  { q: 'Torsional strain comes from…', right: 'Eclipsed bonds on neighboring carbons', wrong: ['Bond angles away from 109.5°', 'Atoms bumping into each other across a ring', 'A double bond'], why: 'Torsional strain is the extra energy of eclipsing interactions (like ethane’s 12 kJ/mol barrier). Atoms crowding each other is steric strain; distorted angles are angle strain.', lesson: 'newman' },
  { q: 'Gauche butane is less stable than anti because of…', right: 'Steric strain between the two CH₃ groups', wrong: ['Torsional strain', 'Angle strain', 'Hydrogen bonding'], why: 'Both are staggered (no torsional strain); in gauche the CH₃ groups are close enough to crowd each other: 3.8 kJ/mol of steric strain.', lesson: 'butane' },
  { q: 'Why is the chair the most stable shape of cyclohexane?', right: 'Angles near 109.5° and every bond staggered', wrong: ['It is flat', 'Its axial H atoms are far apart', 'It has a double bond'], why: 'The chair has C–C–C ≈ 111° (no angle strain) and all neighboring C–H bonds staggered (no torsional strain).', lesson: 'chair' },
  { q: 'A ring flip…', right: 'Rotates around single bonds; no bonds break', wrong: ['Breaks and re-forms a C–C bond', 'Turns cis into trans', 'Only happens when heated strongly'], why: 'A flip is a change of conformation; cis/trans (which face) can’t change without breaking bonds. Cyclohexane flips about 10⁵ times per second at room temperature.', lesson: 'ring-flip' },
  { q: 'An axial CH₃ on cyclohexane is crowded by…', right: 'The two axial H atoms on C3 and C5 (same face)', wrong: ['The equatorial H atoms on C2 and C6', 'The H atom on its own carbon', 'All six axial H atoms'], why: 'Two 1,3-diaxial interactions, 3.8 kJ/mol each: 7.6 kJ/mol.', lesson: 'substituents' },
  { q: 'Each CH₃↔H 1,3-diaxial interaction costs the same as…', right: 'One gauche butane interaction (3.8 kJ/mol)', wrong: ['One eclipsed H↔H interaction (4.0)', 'Fully eclipsed butane (19)', 'Nothing: it costs no energy'], why: 'An axial CH₃ is gauche to ring carbons C3 and C5, so each 1,3-diaxial interaction matches gauche butane: 3.8 kJ/mol.', lesson: 'substituents' },
  { q: 'Why does a tert-butyl group “lock” a cyclohexane ring?', right: 'Axial tert-butyl costs about 22.8 kJ/mol, so it stays equatorial', wrong: ['It forms a bond across the ring', 'It makes the ring flat', 'It can’t rotate'], why: 'With such a large penalty, more than 99.9% of molecules keep tert-butyl equatorial.', lesson: 'substituents' },
  { q: 'Which statement about conformations is true?', right: 'They interconvert by rotation about single bonds and are not separate compounds', wrong: ['They can be separated in a bottle at room temperature', 'They have different molecular formulas', 'They differ in which atoms are bonded'], why: 'Rotation barriers like ethane’s (12 kJ/mol) are crossed constantly at room temperature.', lesson: 'newman' },
  { q: 'In a Newman projection, the circle stands for…', right: 'The back carbon', wrong: ['The front carbon', 'A lone pair', 'The whole molecule'], why: 'The front carbon is the point where three bonds meet; the back carbon is the circle with bonds coming from behind it.', lesson: 'newman' },
  { q: 'In cis-1,2-dimethylcyclohexane, how do the two chairs compare?', right: 'Equal: each has one axial and one equatorial CH₃', wrong: ['The diequatorial chair wins', 'The diaxial chair wins', 'Only one chair exists'], why: 'Both chairs are a,e: 7.6 (axial CH₃) + 3.8 (gauche CH₃/CH₃) = 11.4 kJ/mol each.', lesson: 'two-groups' },
]

function factCard(i: number): Question {
  const f = FACTS[i]
  const { choices, answer } = withChoices(f.right, f.wrong)
  return {
    id: `cffact:${i}`,
    topic: 'conform',
    visual: f.lesson === 'newman' || f.lesson === 'butane' ? { kind: 'conform', mode: 'newman', chain: 'butane', phis: [60], rot: 0 } : { kind: 'conform', mode: 'ring', subs: [{ at: 0, face: 'up', group: 'CH3' }], flipped: true },
    question: f.q,
    choices,
    answer,
    explain: f.why,
    review: review(f.lesson, 'Conformations'),
  }
}

/* ---------------------------------------------------------------- registry */
const bool = () => Math.random() < 0.5
const face = () => (bool() ? 'up' : 'down') as 'up' | 'down'
export const CONFORM_SKILLS: Record<string, Skill> = {
  cfname: { topic: 'conform', name: 'naming conformations', share: 1.2, random: () => `cfname:${pick(CHAIN_IDS)}:${pick(ANGLES)}:${pick(ROTS)}` },
  cfenergy: { topic: 'conform', name: 'conformation energies', share: 1.2, random: () => `cfenergy:${pick(NOT_ETHANE)}:${pick(ANGLES)}:${pick(ROTS)}` },
  cfrank: { topic: 'conform', name: 'comparing conformations', share: 1, random: randomRank },
  cfbarrier: { topic: 'conform', name: 'rotation barriers', share: 0.4, random: () => `cfbarrier:${pick(CHAIN_IDS)}` },
  cfaxeq: { topic: 'conform', name: 'axial vs equatorial', share: 1.2, random: () => `cfaxeq:${pick(GROUPS)}:${Math.floor(Math.random() * 6)}:${face()}:${bool() ? 1 : 0}` },
  cfflip: { topic: 'conform', name: 'ring flips', share: 0.9, random: () => `cfflip:${pick(GROUPS)}:${Math.floor(Math.random() * 6)}:${face()}:${bool() ? 1 : 0}` },
  cfstable: { topic: 'conform', name: 'the more stable chair', share: 1.4, random: randomStable },
  cfcistrans: { topic: 'conform', name: 'cis and trans on rings', share: 1, random: () => `cfcistrans:${pick(GROUPS)}:${pick(GROUPS)}:${pick([2, 3, 4])}:${bool() ? 1 : 0}:${bool() ? 1 : 0}` },
  cfdiequ: { topic: 'conform', name: 'cis and trans on rings', share: 0.6, random: () => `cfdiequ:${pick([2, 3, 4])}:${bool() ? 1 : 0}:${pick(['CH3', 'Et', 'Cl', 'Br'])}` },
  cfpercent: { topic: 'conform', name: 'axial vs equatorial populations', share: 0.6, random: () => `cfpercent:${pick(GROUPS)}` },
  cffact: { topic: 'conform', name: 'conformation key ideas', share: 0.7, random: () => `cffact:${Math.floor(Math.random() * FACTS.length)}` },
}

/** Rebuild one of these cards from its ID (or null if malformed). */
export function conformFromId(kind: string, p: string[]): Question | null {
  const chain = p[0] as Chain
  const n = (i: number) => Number(p[i])
  const isChain = CHAINS[chain] !== undefined
  const isAngle = (x: number) => ANGLES.includes(x)
  const isRot = (x: number) => ROTS.includes(x)
  const g = (x: string) => (GROUPS as string[]).includes(x)
  const at = (x: number) => Number.isInteger(x) && x >= 0 && x < 6
  const fc = (x: string) => x === 'up' || x === 'down'
  switch (kind) {
    case 'cfname':
      return isChain && isAngle(n(1)) && isRot(n(2)) ? nameCard(chain, n(1), n(2)) : null
    case 'cfenergy':
      return isChain && isAngle(n(1)) && isRot(n(2)) ? energyCard(chain, n(1), n(2)) : null
    case 'cfrank': {
      const ok = isChain && [n(1), n(2), n(3)].every(isAngle) && new Set([n(1), n(2), n(3)]).size === 3 && isRot(n(4))
      if (!ok) return null
      const es = [n(1), n(2), n(3)].map((x) => rel(chain, x))
      return es.filter((e) => Math.abs(e - Math.min(...es)) < 0.05).length === 1 ? rankCard(chain, n(1), n(2), n(3), n(4)) : null
    }
    case 'cfbarrier':
      return isChain ? barrierCard(chain) : null
    case 'cfaxeq':
      return g(p[0]) && at(n(1)) && fc(p[2]) ? axeqCard(p[0] as RingGroup, n(1), p[2] as 'up' | 'down', p[3] === '1') : null
    case 'cfflip':
      return g(p[0]) && at(n(1)) && fc(p[2]) ? flipCard(p[0] as RingGroup, n(1), p[2] as 'up' | 'down', p[3] === '1') : null
    case 'cfstable':
      return g(p[0]) && (p[1] === 'none' || g(p[1])) && [2, 3, 4].includes(n(2)) ? stableCard(p[0] as RingGroup, p[1] as RingGroup | 'none', n(2), p[3] === '1', p[4] === '1') : null
    case 'cfcistrans':
      return g(p[0]) && g(p[1]) && [2, 3, 4].includes(n(2)) ? cisTransCard(p[0] as RingGroup, p[1] as RingGroup, n(2), p[3] === '1', p[4] === '1') : null
    case 'cfdiequ':
      return [2, 3, 4].includes(Number(p[0])) && ['CH3', 'Et', 'Cl', 'Br'].includes(p[2]) ? diequCard(Number(p[0]), p[1] === '1', p[2] as RingGroup) : null
    case 'cfpercent':
      return g(p[0]) ? percentCard(p[0] as RingGroup) : null
    case 'cffact':
      return FACTS[n(0)] ? factCard(n(0)) : null
  }
  return null
}

/** For tests: how many distinct cards each kind can make. */
export function conformVariety(): Record<string, number> {
  return {
    cfname: CHAIN_IDS.length * ANGLES.length * ROTS.length,
    cfenergy: NOT_ETHANE.length * ANGLES.length * ROTS.length,
    cfrank: NOT_ETHANE.length * 120 * ROTS.length,
    cfbarrier: CHAIN_IDS.length,
    cfaxeq: GROUPS.length * 6 * 2 * 2,
    cfflip: GROUPS.length * 6 * 2 * 2,
    cfstable: GROUPS.length * (GROUPS.length + 1) * 3 * 2 * 2,
    cfcistrans: GROUPS.length * GROUPS.length * 3 * 2 * 2,
    cfdiequ: 3 * 2 * 4,
    cfpercent: GROUPS.length,
    cffact: FACTS.length,
  }
}
