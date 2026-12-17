/*
  data.ts — the acids on the Acids and bases page, their strengths, and the pH math.

  pKa values at 25 °C (sources in reference/README.md, "Acids and bases"):
    • weak acids: Harvey, Analytical Chemistry 2.1, Appendix 16.11 (from Martell & Smith,
      Critical Stability Constants), cross-checked against the CRC Handbook table on LibreTexts
      (E1) and OpenStax Chemistry 2e Appendix H;
    • ethanol: "about 16" (LibreTexts organic chemistry; some books say 17), so it is shown as
      approximate;
    • strong acids (HCl, HBr, HI): no pKa is shown. They split apart completely in water, and
      published values for them disagree by several units.
  The pH of each solution is calculated (charge balance with water's own H⁺ and OH⁻), not looked up.
*/
import { MODELS } from './structures'

export type Strength = 'strong' | 'weak' | 'very-weak'

export interface Acid {
  id: string
  name: string
  /** Formula with Unicode subscripts. */
  formula: string
  strength: Strength
  /** pKa at 25 °C; absent for strong acids. */
  pKa?: number
  /** Shown instead of a number when the value is rough ("about 16"). */
  pKaText?: string
  base: { name: string; formula: string }
  /** One plain sentence: what makes this acid as strong or weak as it is. */
  why: string
}

export const ACIDS: Acid[] = [
  { id: 'hcl', name: 'Hydrochloric acid', formula: 'HCl', strength: 'strong', base: { name: 'chloride', formula: 'Cl⁻' }, why: 'A strong acid: in water, every molecule gives up its H⁺.' },
  { id: 'hbr', name: 'Hydrobromic acid', formula: 'HBr', strength: 'strong', base: { name: 'bromide', formula: 'Br⁻' }, why: 'Bromine is bigger than chlorine, so the H–Br bond is longer and weaker. Strong.' },
  { id: 'hi', name: 'Hydroiodic acid', formula: 'HI', strength: 'strong', base: { name: 'iodide', formula: 'I⁻' }, why: 'Iodine is the biggest halogen here, with the weakest bond to H: the strongest of the four.' },
  { id: 'trichloroacetic', name: 'Trichloroacetic acid', formula: 'CCl₃COOH', strength: 'weak', pKa: 0.66, base: { name: 'trichloroacetate', formula: 'CCl₃COO⁻' }, why: 'Three chlorines pull electrons toward themselves, steadying the − charge on –COO⁻. The strongest of the weak acids here.' },
  { id: 'dichloroacetic', name: 'Dichloroacetic acid', formula: 'CHCl₂COOH', strength: 'weak', pKa: 1.3, base: { name: 'dichloroacetate', formula: 'CHCl₂COO⁻' }, why: 'Two electron-pulling chlorines: stronger than chloroacetic acid, weaker than trichloroacetic.' },
  { id: 'chloroacetic', name: 'Chloroacetic acid', formula: 'CH₂ClCOOH', strength: 'weak', pKa: 2.87, base: { name: 'chloroacetate', formula: 'CH₂ClCOO⁻' }, why: 'Acetic acid with one H swapped for a chlorine, which pulls electrons and makes it stronger.' },
  { id: 'hf', name: 'Hydrofluoric acid', formula: 'HF', strength: 'weak', pKa: 3.17, base: { name: 'fluoride', formula: 'F⁻' }, why: 'Fluorine is small and holds H tightly with a short, strong bond, so HF is weak, unlike HCl, HBr and HI.' },
  { id: 'formic', name: 'Formic acid', formula: 'HCOOH', strength: 'weak', pKa: 3.75, base: { name: 'formate', formula: 'HCOO⁻' }, why: 'The simplest carboxylic acid. Its − charge is shared by two oxygens.' },
  { id: 'acetic', name: 'Acetic acid', formula: 'CH₃COOH', strength: 'weak', pKa: 4.76, base: { name: 'acetate', formula: 'CH₃COO⁻' }, why: 'A carboxylic acid: its − charge is shared by two oxygens, so it gives up H⁺ far more easily than ethanol.' },
  { id: 'hcn', name: 'Hydrogen cyanide', formula: 'HCN', strength: 'weak', pKa: 9.21, base: { name: 'cyanide', formula: 'CN⁻' }, why: 'A very weak acid: only a tiny share of its molecules give up H⁺.' },
  { id: 'ammonium', name: 'Ammonium ion', formula: 'NH₄⁺', strength: 'weak', pKa: 9.24, base: { name: 'ammonia', formula: 'NH₃' }, why: 'An acid with a + charge. Giving up H⁺ leaves ammonia, which has no charge.' },
  { id: 'ethanol', name: 'Ethanol', formula: 'CH₃CH₂OH', strength: 'very-weak', pKa: 16, pKaText: 'about 16', base: { name: 'ethoxide', formula: 'CH₃CH₂O⁻' }, why: 'Its − charge would sit on one oxygen alone, so it barely gives up H⁺.' },
]

/** Molecules used only in lessons (the second-row comparison and water). */
export const EXTRAS = {
  methane: { name: 'Methane', formula: 'CH₄' },
  ammonia: { name: 'Ammonia', formula: 'NH₃' },
  water: { name: 'Water', formula: 'H₂O' },
} as const

/** The formula to print under a molecule, as the acid or as its conjugate base. */
export function formulaOf(id: string, form: 'acid' | 'base') {
  const a = ACIDS.find((x) => x.id === id)
  if (a) return form === 'acid' ? a.formula : a.base.formula
  const e = EXTRAS[id as keyof typeof EXTRAS]
  if (!e) return id
  return form === 'acid' ? e.formula : { methane: 'CH₃⁻', ammonia: 'NH₂⁻', water: 'OH⁻' }[id as keyof typeof EXTRAS]
}

export const STRENGTH_LABEL: Record<Strength, string> = { strong: 'Strong acids', weak: 'Weak acids', 'very-weak': 'Very weak' }

export const acidById = (id: string) => {
  const a = ACIDS.find((x) => x.id === id)
  if (!a) throw new Error(`Unknown acid ${id}`)
  return a
}
export const modelById = (id: string) => {
  const m = MODELS.find((x) => x.id === id)
  if (!m) throw new Error(`No 3D model for ${id}`)
  return m
}

/* ------------------------------------------------------------------ the math */

/** The three concentrations (mol/L) students can pick. */
export const CONCENTRATIONS = [0.1, 0.01, 0.001]

/** Water's ion product at 25 °C. */
export const KW = 1e-14

/** Fraction of the acid that has given up its H⁺ at this [H⁺]. Strong acids: all of it. */
export const splitFraction = (a: Acid, h: number) => (a.pKa === undefined ? 1 : 1 / (1 + h / 10 ** -a.pKa))

/**
 * [H⁺] of a solution of this acid alone in water, at total concentration c (mol/L).
 * Solves the charge balance  [H⁺] = (acid split apart) + [OH⁻]  by bisection on log[H⁺].
 * (For NH₄⁺, the Cl⁻ that came with it cancels the charge it starts with, so the same balance holds.)
 */
export function hydrogenIon(a: Acid, c: number) {
  let lo = -14
  let hi = 1
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2
    const h = 10 ** mid
    const f = h - c * splitFraction(a, h) - KW / h
    if (f > 0) hi = mid
    else lo = mid
  }
  return 10 ** ((lo + hi) / 2)
}

export interface Solution {
  pH: number
  /** Fraction of acid molecules split apart (0–1). */
  split: number
}

export function solution(a: Acid, c: number): Solution {
  const h = hydrogenIon(a, c)
  return { pH: -Math.log10(h), split: splitFraction(a, h) }
}

/** "1 in 100", "8 in 100", "fewer than 1 in a million": a beginner-friendly share. */
export function shareText(f: number) {
  if (f > 0.995) return 'all of them'
  if (f >= 0.01) return `about ${Math.round(f * 100)} in 100`
  if (f >= 0.001) return `about ${Math.round(f * 1000)} in 1,000`
  if (f >= 1e-6) return 'fewer than 1 in 1,000'
  return 'fewer than 1 in a million'
}

/** How many of 100 drawn molecules are split apart (rounded, at least 1 if any are noticeably split). */
export const splitOf100 = (f: number) => (f >= 0.005 ? Math.max(1, Math.round(f * 100)) : 0)
