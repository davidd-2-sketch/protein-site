/*
  energy.ts — the strain energies behind conformations (Orgo 1 textbook values).

  Strain increments (kJ/mol), as tabulated in McMurry, Organic Chemistry (Ch. 3–4):
    eclipsed H↔H 4.0 · eclipsed H↔CH₃ 6.0 · eclipsed CH₃↔CH₃ 11 · gauche CH₃↔CH₃ 3.8
  1,3-diaxial strain per H↔X interaction (two per axial group):
    CH₃ 3.8 · CH₂CH₃ 4.0 · CH(CH₃)₂ 4.6 · C(CH₃)₃ 11.4 · OH 2.1 · Cl 1.0 · Br 1.0
  These add up to the familiar numbers: ethane's barrier 3 × 4.0 = 12 kJ/mol; butane's
  eclipsed conformations 16 and 19 kJ/mol; axial methylcyclohexane 2 × 3.8 = 7.6 kJ/mol.

  The torsion curves built from these live in chains.ts. Curves between the textbook points
  are SCHEMATIC (the real minima of butane's gauche form sit near 65°, not exactly 60°).
*/

export const INCREMENTS = { hhEclipsed: 4.0, hMeEclipsed: 6.0, meMeEclipsed: 11, meMeGauche: 3.8 }

/** 1,3-diaxial strain per H↔X interaction, kJ/mol (McMurry). An axial group has two. */
export const DIAXIAL: Record<string, { name: string; perH: number }> = {
  CH3: { name: 'methyl (CH₃)', perH: 3.8 },
  Et: { name: 'ethyl (CH₂CH₃)', perH: 4.0 },
  iPr: { name: 'isopropyl (CH(CH₃)₂)', perH: 4.6 },
  tBu: { name: 'tert-butyl (C(CH₃)₃)', perH: 11.4 },
  OH: { name: 'hydroxyl (OH)', perH: 2.1 },
  Cl: { name: 'chloro (Cl)', perH: 1.0 },
  Br: { name: 'bromo (Br)', perH: 1.0 },
}

/** Energy of a group being axial instead of equatorial (two 1,3-diaxial interactions). */
export const axialPenalty = (group: string) => 2 * (DIAXIAL[group]?.perH ?? 0)

const R = 8.314e-3 // kJ/(mol·K)
/**
 * Fraction in the lower-energy form at temperature T, for an energy difference dE (kJ/mol).
 * (Treats the strain energy as the free-energy difference, as textbooks do here.)
 */
export const fractionLower = (dE: number, T = 298) => {
  const K = Math.exp(dE / (R * T))
  return K / (1 + K)
}

