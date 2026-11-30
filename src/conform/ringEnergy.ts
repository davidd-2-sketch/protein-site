/*
  ringEnergy.ts — how strained each chair of a substituted cyclohexane is.

  Counted (verified textbook values, see energy.ts and reference/README.md):
    • each axial group: two 1,3-diaxial interactions with axial H atoms (table per group);
    • two CH₃ groups on neighboring carbons that are gauche (both equatorial, or one axial and
      one equatorial): 3.8 kJ/mol, as in 1,2-dimethylcyclohexane.
  NOT counted, but flagged so the page can say so honestly:
    • two axial groups on the same face, 1,3 to each other (e.g. cis-1,3 diaxial): they clash
      with each other, far more than with an H;
    • a gauche interaction between two neighboring groups that aren't both CH₃ (no textbook value).
*/
import { isAxial, ringCarbons } from './chair'
import type { Sub } from './ConformScene'
import { axialPenalty, fractionLower, INCREMENTS } from './energy'

export interface ChairReport {
  /** Per substituent: axial or equatorial in this chair. */
  positions: ('axial' | 'equatorial')[]
  /** Counted strain, kJ/mol. */
  strain: number
  /** Plain-language parts of the sum, e.g. "CH₃ axial: 7.6". */
  parts: string[]
  /** Interactions that make it worse but have no number here. */
  extra: string[]
}

const LABEL: Record<string, string> = { CH3: 'CH₃', Et: 'CH₂CH₃', iPr: 'CH(CH₃)₂', tBu: 'C(CH₃)₃', OH: 'OH', Cl: 'Cl', Br: 'Br' }
export const groupLabel = (g: string) => LABEL[g] ?? g

const adjacent = (a: number, b: number) => (a - b + 6) % 6 === 1 || (b - a + 6) % 6 === 1
const oneThree = (a: number, b: number) => (a - b + 6) % 6 === 2 || (b - a + 6) % 6 === 2

/** The strain in one chair: flipped = false is the first chair (C1's up bond axial). */
export function chairReport(subs: Sub[], flipped: boolean): ChairReport {
  const ring = ringCarbons(flipped ? 180 : 0)
  const positions = subs.map((s) => (isAxial(ring, s.at, s.face) ? 'axial' : 'equatorial') as 'axial' | 'equatorial')
  let strain = 0
  const parts: string[] = []
  const extra: string[] = []
  subs.forEach((s, i) => {
    if (positions[i] !== 'axial') return
    const p = axialPenalty(s.group)
    strain += p
    parts.push(`${groupLabel(s.group)} axial: ${p.toFixed(1)}`)
  })
  if (subs.length === 2) {
    const [a, b] = subs
    const bothAxial = positions[0] === 'axial' && positions[1] === 'axial'
    if (adjacent(a.at, b.at) && !bothAxial) {
      if (a.group === 'CH3' && b.group === 'CH3') {
        strain += INCREMENTS.meMeGauche
        parts.push(`CH₃/CH₃ gauche: ${INCREMENTS.meMeGauche.toFixed(1)}`)
      } else extra.push('the two neighboring groups are gauche to each other (extra strain, no textbook value)')
    }
    if (oneThree(a.at, b.at) && bothAxial && a.face === b.face) extra.push('the two axial groups point at each other across the ring (a severe clash, much worse than with H)')
  }
  return { positions, strain, parts, extra }
}

/** Which chair wins, and by how much (25 °C). Null when it can't be decided from counted strain. */
export function chairBalance(subs: Sub[]) {
  const a = chairReport(subs, false)
  const b = chairReport(subs, true)
  // A flagged clash only ever makes that chair worse.
  const aWorse = a.extra.some((x) => x.includes('clash'))
  const bWorse = b.extra.some((x) => x.includes('clash'))
  const dE = b.strain - a.strain // > 0: chair A is better
  const better: 'A' | 'B' | 'equal' = aWorse && !bWorse ? 'B' : bWorse && !aWorse ? 'A' : Math.abs(dE) < 0.05 ? 'equal' : dE > 0 ? 'A' : 'B'
  const fraction = better === 'equal' ? 0.5 : fractionLower(Math.abs(dE))
  return { a, b, better, dE: Math.abs(dE), fraction, approximate: a.extra.length > 0 || b.extra.length > 0 }
}
