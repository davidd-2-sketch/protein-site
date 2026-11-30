/*
  reactions.ts — everything the Reactions page needs to know about each mechanism,
  so one page can show SN2, SN1, or both side by side.
*/
import type { Quiz } from '../lessons/types'
import type { Mechanism } from './mechanism'
import { SN1_CHECKPOINTS, SN1_LABELS, SN1_STEP_STOPS, SN1_STEPS } from './sn1'
import { makeSn1, sn1Configuration, sn1Energy } from './sn1Geometry'
import { energyAt, SN2_CHECKPOINTS, SN2_LABELS, SN2_STEPS, type ReactionLabel, type ReactionStep } from './sn2'
import { configuration, SN2, type ReactionAtom } from './sn2Geometry'
import { E2, e2Configuration, e2Energy } from './e2Geometry'
import { E1, e1Energy } from './e1Geometry'
import { E1_CHECKPOINTS, E1_LABELS, E1_STEP_STOPS, E1_STEPS, E2_CHECKPOINTS, E2_LABELS, E2_STEP_STOPS, E2_STEPS } from './elimination'

export type ReactionId = 'sn2' | 'sn1' | 'e2' | 'e1'
/** SN1 only: which face of the flat carbocation water attacks. −1 = opposite bromide, +1 = bromide’s side. */
export type Face = 1 | -1

export interface EnergyNote {
  s: number
  text: string
  /** Put the text under the curve (valleys) instead of above it (peaks). */
  below?: boolean
  anchor?: 'start' | 'middle' | 'end'
}

export interface ReactionDef {
  id: ReactionId
  /** Substitution (SN1/SN2) or elimination (E1/E2). */
  family: 'sub' | 'elim'
  /** "SN2" / "SN1" (rendered with a subscript N), or "E2" / "E1". */
  number: '1' | '2'
  equation: (face: Face) => string
  steps: ReactionStep[]
  stepStops: number[]
  labels: ReactionLabel[]
  checkpoints: { at: number; quiz: Quiz }[]
  mechanism: (face: Face) => Mechanism
  configuration: (atoms: ReactionAtom[], s: number) => 'R' | 'S' | null
  /** The stereocenter whose R/S is shown (null if the substrate has none). */
  stereoAtom: string | null
  energy: (s: number) => number
  energyNotes: EnergyNote[]
  /** Where the activation-energy bracket is drawn (the highest peak). */
  eaAt: number
  summary: string
  ariaName: string
}

export const REACTIONS: Record<ReactionId, ReactionDef> = {
  sn2: {
    id: 'sn2',
    family: 'sub',
    number: '2',
    equation: () => 'HO⁻ + (S)-2-bromobutane → (R)-butan-2-ol + Br⁻',
    steps: SN2_STEPS,
    stepStops: [0.06, 0.32, 0.5, 0.72, 1],
    labels: SN2_LABELS,
    checkpoints: SN2_CHECKPOINTS,
    mechanism: () => SN2,
    configuration: (atoms) => configuration(atoms),
    stereoAtom: 'C2',
    energy: energyAt,
    energyNotes: [
      { s: 0.03, text: 'Reactants', below: true, anchor: 'start' },
      { s: 0.5, text: '‡ Transition state' },
      { s: 0.97, text: 'Products', anchor: 'end' },
    ],
    eaAt: 0.5,
    summary: 'One step (concerted)',
    ariaName: 'an SN2 reaction',
  },
  sn1: {
    id: 'sn1',
    family: 'sub',
    number: '1',
    equation: (face) => `H₂O + (S)-3-bromo-3-methylhexane → ${face === -1 ? '(R)' : '(S)'}-3-methylhexan-3-ol + H₃O⁺ + Br⁻`,
    steps: SN1_STEPS,
    stepStops: SN1_STEP_STOPS,
    labels: SN1_LABELS,
    checkpoints: SN1_CHECKPOINTS,
    mechanism: makeSn1,
    configuration: sn1Configuration,
    stereoAtom: 'C3',
    energy: sn1Energy,
    energyNotes: [
      { s: 0.03, text: 'Reactants', below: true, anchor: 'start' },
      { s: 0.24, text: '‡ slow step' },
      { s: 0.43, text: 'C⁺', below: true },
      { s: 0.97, text: 'Products', anchor: 'end' },
    ],
    eaAt: 0.24,
    summary: 'Three steps, through a carbocation',
    ariaName: 'an SN1 reaction',
  },
  e2: {
    id: 'e2',
    family: 'elim',
    number: '2',
    equation: () => 'CH₃CH₂O⁻ + (S)-2-bromobutane, heat → trans-2-butene + CH₃CH₂OH + Br⁻',
    steps: E2_STEPS,
    stepStops: E2_STEP_STOPS,
    labels: E2_LABELS,
    checkpoints: E2_CHECKPOINTS,
    mechanism: () => E2,
    configuration: e2Configuration,
    stereoAtom: 'C2',
    energy: e2Energy,
    energyNotes: [
      { s: 0.03, text: 'Reactants', below: true, anchor: 'start' },
      { s: 0.46, text: '‡ Transition state' },
      { s: 0.97, text: 'Products', anchor: 'end' },
    ],
    eaAt: 0.46,
    summary: 'One step (concerted)',
    ariaName: 'an E2 elimination',
  },
  e1: {
    id: 'e1',
    family: 'elim',
    number: '1',
    equation: () => 'H₂O + tert-butyl bromide, heat → 2-methylpropene + H₃O⁺ + Br⁻',
    steps: E1_STEPS,
    stepStops: E1_STEP_STOPS,
    labels: E1_LABELS,
    checkpoints: E1_CHECKPOINTS,
    mechanism: () => E1,
    configuration: () => null,
    stereoAtom: null,
    energy: e1Energy,
    energyNotes: [
      { s: 0.03, text: 'Reactants', below: true, anchor: 'start' },
      { s: 0.24, text: '‡ slow step' },
      { s: 0.43, text: 'C⁺', below: true },
      { s: 0.97, text: 'Products', anchor: 'end' },
    ],
    eaAt: 0.24,
    summary: 'Two steps, through a carbocation',
    ariaName: 'an E1 elimination',
  },
}

/** "SN2" or "E1" etc. as plain text. */
export const mechName = (d: ReactionDef) => (d.family === 'sub' ? `SN${d.number}` : `E${d.number}`)
