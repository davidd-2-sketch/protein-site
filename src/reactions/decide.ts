/*
  decide.ts — "Which mechanism?" SN1, SN2, E1 or E2, from the substrate, the reagent and heat.

  These are the standard textbook rules (OpenStax Organic Chemistry §11.12 "A Summary of
  Reactivity", and its LibreTexts versions; see reference/README.md):
    • Methyl and primary substrates can't form stable carbocations: no SN1/E1. Good
      nucleophiles give SN2; a strong, bulky base gives E2. Methyl has no β-hydrogen, so it
      can't eliminate at all.
    • Secondary: good nucleophiles that are weak bases give SN2; strong bases give mainly E2
      (some SN2); weak nucleophiles/bases (water, alcohols) give SN1 and E1, slowly.
    • Tertiary: too crowded for SN2. Strong bases give E2. Good nucleophiles that are weak
      bases (I⁻, N₃⁻, RS⁻) give SN1. Weak nucleophiles/bases (water, alcohols) give SN1 with E1
      (together, from the same carbocation); heat shifts that mixture toward E1.
  Real reactions often give mixtures; the guide names a main pathway and the usual
  competitor, never percentages.
*/

export type Substrate = 'methyl' | 'primary' | 'secondary' | 'tertiary'
export type ReagentKind = 'weak' | 'goodNuc' | 'strongBase' | 'bulkyBase'
export type Path = 'SN1' | 'SN2' | 'E1' | 'E2'

export interface Reagent {
  id: string
  name: string
  formula: string
  kind: ReagentKind
}

export const SUBSTRATES: Record<Substrate, { name: string; label: string; smiles: string; center: number; example: string }> = {
  methyl: { name: 'Methyl', label: 'CH₃–Br', smiles: 'CBr', center: 0, example: 'bromomethane' },
  primary: { name: 'Primary (1°)', label: '1-bromobutane', smiles: 'CCCCBr', center: 3, example: '1-bromobutane' },
  secondary: { name: 'Secondary (2°)', label: '2-bromobutane', smiles: 'CCC(C)Br', center: 2, example: '2-bromobutane' },
  tertiary: { name: 'Tertiary (3°)', label: 'tert-butyl bromide', smiles: 'CC(C)(C)Br', center: 1, example: 'tert-butyl bromide' },
}

export const REAGENTS: Reagent[] = [
  { id: 'water', name: 'Water', formula: 'H₂O', kind: 'weak' },
  { id: 'ethanol', name: 'Ethanol', formula: 'CH₃CH₂OH', kind: 'weak' },
  { id: 'iodide', name: 'Iodide', formula: 'I⁻', kind: 'goodNuc' },
  { id: 'azide', name: 'Azide', formula: 'N₃⁻', kind: 'goodNuc' },
  { id: 'thiolate', name: 'Methanethiolate', formula: 'CH₃S⁻', kind: 'goodNuc' },
  { id: 'hydroxide', name: 'Hydroxide', formula: 'HO⁻', kind: 'strongBase' },
  { id: 'ethoxide', name: 'Ethoxide', formula: 'CH₃CH₂O⁻', kind: 'strongBase' },
  { id: 'tbutoxide', name: 'tert-Butoxide', formula: '(CH₃)₃CO⁻', kind: 'bulkyBase' },
]

export const KIND_NAME: Record<ReagentKind, string> = {
  weak: 'weak nucleophile, weak base',
  goodNuc: 'good nucleophile, weak base',
  strongBase: 'strong base (and strong nucleophile)',
  bulkyBase: 'strong, bulky base',
}

export interface Prediction {
  /** The main pathway. */
  main: Path
  /** The usual competitor, if any. */
  minor: Path | null
  /** True when the reaction is slow (weak reagents). */
  slow: boolean
  /** What forms, in plain words. */
  product: string
  /** Why, as short plain-language reasons (first = most important). */
  why: string[]
}

export function predict(sub: Substrate, reagent: Reagent, heat: boolean): Prediction {
  const k = reagent.kind
  const nu = reagent.formula
  const subst = `substitution: ${nu.replace('⁻', '')} replaces Br`
  const alkene = 'elimination: an alkene (C=C) forms'

  if (sub === 'methyl') {
    if (k === 'weak')
      return { main: 'SN2', minor: null, slow: true, product: `${subst} (very slowly)`, why: ['A methyl cation is far too unstable, so SN1 can’t happen.', `${reagent.name} is a weak nucleophile, so the only path, SN2, is very slow.`] }
    return {
      main: 'SN2',
      minor: null,
      slow: k === 'bulkyBase',
      product: subst,
      why: ['Methyl carbons are the easiest to reach from behind: ideal for SN2.', 'There is no β-hydrogen (no neighboring carbon), so elimination is impossible.', ...(k === 'bulkyBase' ? ['A bulky base is a poor nucleophile, so even this SN2 is slow.'] : [])],
    }
  }

  if (sub === 'primary') {
    if (k === 'weak')
      return { main: 'SN2', minor: null, slow: true, product: `${subst} (very slowly)`, why: ['Primary carbocations are too unstable, so SN1 and E1 don’t happen.', `${reagent.name} is a weak nucleophile, so SN2 is very slow.`] }
    if (k === 'bulkyBase')
      return { main: 'E2', minor: 'SN2', slow: false, product: alkene, why: ['A bulky base can’t reach the carbon from behind, so SN2 is blocked.', 'It can still pluck off a β-hydrogen on the edge of the molecule: E2.'] }
    return {
      main: 'SN2',
      minor: k === 'strongBase' ? 'E2' : null,
      slow: false,
      product: subst,
      why: ['Primary carbons are uncrowded, so backside attack (SN2) is easy.', ...(k === 'strongBase' ? ['A strong base can also cause some E2, but on a primary carbon SN2 usually wins.'] : ['A good nucleophile that is a weak base substitutes rather than eliminates.'])],
    }
  }

  if (sub === 'secondary') {
    if (k === 'weak')
      return {
        main: heat ? 'E1' : 'SN1',
        minor: heat ? 'SN1' : 'E1',
        slow: true,
        product: heat ? `mostly ${alkene}, with some substitution` : `mostly substitution (${nu} adds, then loses H⁺), with some alkene`,
        why: ['A weak nucleophile can’t push out Br, so the C–Br bond has to break first: a carbocation forms (slowly, since it’s only secondary).', 'SN1 and E1 share that carbocation, so you get a mixture.', heat ? 'Heat tips the balance toward elimination (E1).' : 'At room temperature, substitution (SN1) is usually the larger part.'],
      }
    if (k === 'goodNuc') return { main: 'SN2', minor: null, slow: false, product: subst, why: ['A good nucleophile that is only a weak base attacks the carbon: SN2.', 'Secondary carbons are crowded but still reachable from behind.'] }
    if (k === 'bulkyBase') return { main: 'E2', minor: null, slow: false, product: `${alkene} (more of the less substituted alkene: Hofmann)`, why: ['A bulky base can’t do backside attack on a crowded carbon.', 'It removes the easiest-to-reach β-hydrogen: E2, favoring the less substituted alkene.'] }
    return {
      main: 'E2',
      minor: 'SN2',
      slow: false,
      product: `${alkene} (mostly the more substituted alkene: Zaitsev)`,
      why: ['A strong base on a secondary carbon mostly removes a β-hydrogen: E2.', 'Some SN2 competes.', ...(heat ? ['Heat favors elimination even more.'] : [])],
    }
  }

  // tertiary
  if (k === 'strongBase' || k === 'bulkyBase')
    return {
      main: 'E2',
      minor: null,
      slow: false,
      product: `${alkene}${k === 'bulkyBase' ? ' (more of the less substituted alkene: Hofmann)' : ' (mostly the more substituted alkene: Zaitsev)'}`,
      why: ['The carbon is far too crowded for SN2.', 'A strong base doesn’t wait for a carbocation: it removes a β-hydrogen right away (E2).'],
    }
  if (k === 'goodNuc')
    return {
      main: 'SN1',
      minor: null,
      slow: false,
      product: subst,
      why: [
        'Too crowded for SN2, but the tertiary carbocation is stable enough to form on its own.',
        `${reagent.name} is a good nucleophile but a weak base, so it bonds to the carbocation (SN1) rather than removing an H. Elimination is minor${heat ? ', even with heat' : ''}.`,
      ],
    }
  return {
    main: heat ? 'E1' : 'SN1',
    minor: heat ? 'SN1' : 'E1',
    slow: false,
    product: heat ? `mostly ${alkene}, with some substitution` : `mostly ${subst}, with some alkene`,
    why: [
      'Too crowded for SN2, but the tertiary carbocation is stable enough to form on its own.',
      `${reagent.name} is not a strong base, so the carbocation forms first: SN1 and E1 share it.`,
      heat ? 'Heat tips the balance toward elimination (E1).' : 'At room temperature, substitution (SN1) is usually the larger part.',
    ],
  }
}
