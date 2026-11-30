/*
  elimination.ts — what the E2 and E1 viewers say, label, and ask.

  Facts used (checked 2026-11-30; sources in reference/README.md):
    • E2 is one concerted step; rate = k[base][RX]. The β-H and the leaving group must be
      anti-periplanar (OpenStax Organic Chemistry §11.8). In cyclohexanes that means both
      axial on opposite faces, "trans-diaxial", which can override Zaitsev's rule (OpenStax §11.9:
      menthyl vs neomenthyl chloride).
    • Zaitsev's rule: the more substituted alkene is usually the major product. 2-Bromobutane +
      ethoxide gives mostly 2-butene, trans over cis (MSU Virtual Textbook). A bulky base gives
      more of the less substituted (Hofmann) alkene: 2-bromo-2-methylbutane gives ~70%
      2-methyl-2-butene with ethoxide but ~72% 2-methyl-1-butene with tert-butoxide (KPU
      Organic Chemistry ch. 8; Master Organic Chemistry, citing Hughes & Ingold).
    • E1 is two steps through a carbocation; rate = k[RX]. SN1 and E1 share the carbocation and
      usually happen together; heat shifts the balance toward elimination only somewhat
      (LibreTexts; Master Organic Chemistry). t-BuBr in plain ethanol gives only ~19% alkene.
*/
import type { Quiz } from '../lessons/types'
import type { ReactionLabel, ReactionStep } from './sn2'

/* ======================================================================= E2 */
export const E2_STEPS: ReactionStep[] = [
  {
    title: 'Meet the reactants',
    from: 0,
    to: 0.12,
    text: {
      simple:
        'Here is **2-bromobutane** again, but this time it meets **ethoxide** (CH₃CH₂O⁻), a strong **base**, with heat. A base doesn’t want carbon: it wants a **hydrogen**.',
      standard:
        '(S)-2-Bromobutane is a secondary alkyl halide. Ethoxide is a strong base, and with heat it mostly pulls off a hydrogen instead of attacking carbon. Removing H and Br from neighboring carbons is an **elimination**: it makes a C=C double bond.',
      deep:
        'Strong bases can act as nucleophiles (SN2) or as bases (E2). With secondary substrates, strong bases like ethoxide and heat favor E2. The hydrogen taken is on a β-carbon (next to the carbon holding the leaving group).',
    },
  },
  {
    title: 'H and Br must point opposite ways',
    from: 0.12,
    to: 0.3,
    text: {
      simple:
        'Look at the two carbons in the middle. The hydrogen on top and the bromine on the bottom point in **exactly opposite** directions. E2 only works when they line up like this.',
      standard:
        'The H the base removes and the Br must be **anti-periplanar**: on neighboring carbons, pointing opposite ways in one plane (a 180° angle in a [[Newman projection]], like anti butane). That lets the C–H electrons slide straight into the space Br leaves.',
      deep:
        'Anti-periplanar alignment lets the C–H σ orbital overlap with the C–Br σ* orbital as the π bond forms. In cyclohexanes this means the H and the leaving group must both be **axial** on opposite faces (trans-diaxial); if a leaving group can only be equatorial, E2 has to wait for a ring flip, and that can even change which alkene forms (menthyl vs neomenthyl chloride).',
    },
  },
  {
    title: 'Everything happens at once',
    from: 0.3,
    to: 0.62,
    text: {
      simple:
        'In one smooth move: the base grabs the hydrogen, the C–H electrons become a **double bond**, and bromide leaves. Three arrows, one step.',
      standard:
        'E2 is one step (concerted): base takes H⁺, the C–H bond’s electrons form the π bond, and the C–Br electrons leave with bromide. Both the base and the substrate are in this step, so rate = k[base][RX]: the “2” in E2 (bimolecular).',
      deep:
        'Like SN2, E2 has a single transition state (one hump on the energy diagram). Because the alignment is fixed (anti-periplanar), E2 is stereospecific: which H is anti to Br decides whether the cis or trans alkene forms.',
    },
  },
  {
    title: 'The products',
    from: 0.62,
    to: 1,
    text: {
      simple:
        'The new double bond gives **2-butene**, plus ethanol and bromide. When there’s a choice, the double bond usually forms toward the side with **more** carbons around it (Zaitsev’s rule).',
      standard:
        'Products: **trans-2-butene**, ethanol, and Br⁻. With ethoxide, 2-bromobutane gives mostly 2-butene (the more substituted alkene: **Zaitsev’s rule**) and more trans than cis. A **bulky** base like tert-butoxide grabs the easiest-to-reach H instead, so the less substituted (Hofmann) alkene becomes more important.',
      deep:
        'Zaitsev vs Hofmann, measured: 2-bromo-2-methylbutane gives about 70% 2-methyl-2-butene (Zaitsev) with ethoxide, but about 72% 2-methyl-1-butene (Hofmann) with bulky tert-butoxide. More substituted alkenes are more stable, which is why Zaitsev usually wins with small bases.',
    },
  },
]

export const E2_STEP_STOPS = [0.06, 0.22, 0.46, 1]

export const E2_LABELS: ReactionLabel[] = [
  { text: 'Base (CH₃CH₂O⁻)', atom: 'O', kind: 'name', from: 0, to: 0.36 },
  { text: 'β-hydrogen', atom: 'Ha', kind: 'name', from: 0.06, to: 0.32 },
  { text: 'Leaving group', atom: 'Br', kind: 'name', from: 0, to: 0.32 },
  { text: 'Bromide (Br⁻)', atom: 'Br', kind: 'name', from: 0.62, to: 1 },
  { text: 'Ethanol', atom: 'O', kind: 'name', from: 0.66, to: 1 },
  { text: 'C=C', atom: 'C3', kind: 'name', from: 0.64, to: 1 },
  { text: '−', atom: 'O', kind: 'charge', from: 0, to: 0.34 },
  { text: 'O', atom: 'O', kind: 'element', from: 0, to: 1 },
  { text: 'Br', atom: 'Br', kind: 'element', from: 0, to: 1 },
  { text: 'CH₃', atom: 'C1', kind: 'group', from: 0, to: 1 },
  { text: 'CH₃', atom: 'C4', kind: 'group', from: 0, to: 1 },
]

export const E2_CHECKPOINTS: { at: number; quiz: Quiz }[] = [
  {
    at: 0.1,
    quiz: {
      question: 'Which hydrogen will the base remove?',
      choices: ['The H on the next carbon that points opposite to Br', 'The H on the same carbon as Br', 'Any hydrogen on the molecule'],
      answer: 0,
      explain: 'E2 removes a β-hydrogen (on the neighboring carbon) that is anti-periplanar to the leaving group: pointing exactly the opposite way.',
      hint: 'The new double bond forms between the carbon that loses H and the carbon that loses Br.',
    },
  },
  {
    at: 0.3,
    quiz: {
      question: 'How many steps does an E2 reaction take?',
      choices: ['One: everything happens at once', 'Two: Br leaves first, then H', 'Three, like SN1'],
      answer: 0,
      explain: 'One concerted step: the H comes off, the π bond forms, and Br leaves together. That’s why its rate depends on both the base and the substrate.',
      hint: 'Watch for a carbocation. Does one ever appear?',
    },
  },
]

/* ======================================================================= E1 */
export const E1_STEPS: ReactionStep[] = [
  {
    title: 'Meet the reactants',
    from: 0,
    to: 0.1,
    text: {
      simple:
        '**tert-Butyl bromide**: a crowded carbon with three CH₃ groups and a bromine. It sits in **water** (a weak base) and is heated. No strong base here.',
      standard:
        'tert-Butyl bromide is a tertiary alkyl halide, and water is a weak base and weak nucleophile. Those are SN1 conditions, and the same conditions also allow **E1**, especially when heated.',
      deep: 'Tertiary substrate, weak base/nucleophile, polar protic solvent: SN1 and E1 both start the same way. Heat favors elimination somewhat, because elimination makes more molecules (an entropy gain).',
    },
  },
  {
    title: 'Bromide leaves first',
    from: 0.1,
    to: 0.38,
    text: {
      simple: 'Just like SN1: the C–Br bond breaks **on its own**, and bromide leaves. This is the slow part.',
      standard: 'Step 1 is the same as in SN1: the C–Br bond breaks heterolytically to form a [[carbocation]]. It is the slow, rate-determining step, so rate = k[RX]: the “1” in E1 (unimolecular).',
      deep: 'Because the base isn’t in the slow step, a stronger base doesn’t speed up E1. (A strong base would switch the reaction to E2 instead.)',
    },
  },
  {
    title: 'The carbocation: a fork in the road',
    from: 0.38,
    to: 0.5,
    text: {
      simple: 'The carbocation is flat, with a positive charge. Water can now do one of two things: attack the carbon (SN1), or pull off a neighboring hydrogen (E1).',
      standard:
        'SN1 and E1 share this carbocation. If water bonds to the carbon, you get substitution (SN1). If water instead takes a hydrogen from a neighboring carbon, you get elimination (E1). Both usually happen, giving a mixture.',
      deep: 'Measured example: t-butyl bromide in plain ethanol gives only about 19% alkene; the rest is substitution. Heat raises the alkene share somewhat. Carbocations can also rearrange (hydride or methyl shifts) before losing H.',
    },
  },
  {
    title: 'Water takes a neighboring H',
    from: 0.5,
    to: 0.72,
    text: {
      simple: 'Water grabs an H from a **neighboring** carbon. The electrons from that C–H bond swing over to make a **double bond**.',
      standard:
        'Step 2: water acts as a base and removes a β-hydrogen. The C–H bond’s electrons fill the empty p orbital on the carbocation, forming the π bond. The H that leaves is the one lined up with that empty orbital.',
      deep: 'Unlike E2, E1 has no anti-periplanar requirement: the C–C bond can rotate to line any β-hydrogen up with the empty p orbital. When several alkenes are possible, E1 usually favors the more substituted one (Zaitsev).',
    },
  },
  {
    title: 'The products',
    from: 0.72,
    to: 1,
    text: {
      simple: 'Out comes **2-methylpropene** (an alkene), plus H₃O⁺ and Br⁻. In a real flask some SN1 alcohol forms too.',
      standard: 'Products: 2-methylpropene, H₃O⁺ and Br⁻. Expect a mixture with the SN1 product (tert-butanol). To make an alkene cleanly, chemists use a strong base instead, which goes by E2.',
      deep: 'E1 vs E2 in practice: E1 needs a stable carbocation (tertiary, or stabilized) and weak bases; E2 works with strong bases and can use primary, secondary or tertiary substrates.',
    },
  },
]

export const E1_STEP_STOPS = [0.04, 0.26, 0.44, 0.62, 1]

export const E1_LABELS: ReactionLabel[] = [
  { text: 'Tertiary carbon', atom: 'C2', kind: 'name', from: 0, to: 0.1 },
  { text: 'Leaving group', atom: 'Br', kind: 'name', from: 0, to: 0.3 },
  { text: 'Bromide (Br⁻)', atom: 'Br', kind: 'name', from: 0.4, to: 1 },
  { text: 'Carbocation', atom: 'C2', kind: 'name', from: 0.38, to: 0.5 },
  { text: 'Water (base)', atom: 'O', kind: 'name', from: 0.4, to: 0.7 },
  { text: 'β-hydrogen', atom: 'Ha', kind: 'name', from: 0.4, to: 0.54 },
  { text: 'H₃O⁺', atom: 'O', kind: 'name', from: 0.74, to: 1 },
  { text: 'C=C', atom: 'C1', kind: 'name', from: 0.72, to: 1 },
  { text: '+', atom: 'C2', kind: 'charge', from: 0.36, to: 0.6 },
  { text: 'O', atom: 'O', kind: 'element', from: 0, to: 1 },
  { text: 'Br', atom: 'Br', kind: 'element', from: 0, to: 1 },
  { text: 'C', atom: 'C2', kind: 'element', from: 0, to: 1 },
]

export const E1_CHECKPOINTS: { at: number; quiz: Quiz }[] = [
  {
    at: 0.08,
    quiz: {
      question: 'No strong base is present. What happens first?',
      choices: ['The C–Br bond breaks on its own', 'Water pulls off a hydrogen right away', 'H and Br leave together in one step'],
      answer: 0,
      explain: 'Without a strong base, the tertiary C–Br bond breaks first, making a carbocation, exactly like SN1. That slow step sets the rate: rate = k[RX].',
      hint: 'Water is a weak base: it can’t pull off H until something makes it easier.',
    },
  },
  {
    at: 0.47,
    quiz: {
      question: 'For E1, what does water do with the carbocation?',
      choices: ['Removes an H from a neighboring carbon', 'Bonds to the positive carbon', 'Puts the bromide back'],
      answer: 0,
      explain: 'In E1, water acts as a base and takes a β-hydrogen, forming the C=C bond. (Bonding to the carbon instead would be SN1; in a real flask, both happen.)',
      hint: 'Elimination makes a double bond. Which choice makes one?',
    },
  },
]
