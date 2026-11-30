/*
  energy.ts — the strain energies behind conformations (Orgo 1 textbook values).

  Strain increments (kJ/mol), as tabulated in McMurry, Organic Chemistry (Ch. 3–4):
    eclipsed H↔H 4.0 · eclipsed H↔CH₃ 6.0 · eclipsed CH₃↔CH₃ 11 · gauche CH₃↔CH₃ 3.8
  1,3-diaxial strain per H↔X interaction (two per axial group):
    CH₃ 3.8 · CH₂CH₃ 4.0 · CH(CH₃)₂ 4.6 · C(CH₃)₃ 11.4 · OH 2.1 · Cl 1.0 · Br 1.0
  These add up to the familiar numbers: ethane's barrier 3 × 4.0 = 12 kJ/mol; butane's
  eclipsed conformations 16 and 19 kJ/mol; axial methylcyclohexane 2 × 3.8 = 7.6 kJ/mol.

  Curves between the textbook points are SCHEMATIC: a smooth cosine series through them
  (the real minima of butane's gauche form sit near 65°, not exactly 60°).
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

/* ---------------------------------------------------------------- torsion curves */
export type Chain = 'ethane' | 'butane'

/** Textbook energies at the key dihedral angles (degrees → kJ/mol). */
export const KEY_POINTS: Record<Chain, { phi: number; e: number; name: string }[]> = {
  // Ethane: dihedral H–C–C–H. Staggered at 60°, 180°, 300°; eclipsed at 0°, 120°, 240°.
  ethane: [
    { phi: 0, e: 3 * INCREMENTS.hhEclipsed, name: 'Eclipsed' },
    { phi: 60, e: 0, name: 'Staggered' },
  ],
  // Butane: dihedral CH₃–C–C–CH₃.
  butane: [
    { phi: 0, e: INCREMENTS.meMeEclipsed + 2 * INCREMENTS.hhEclipsed, name: 'Fully eclipsed' },
    { phi: 60, e: INCREMENTS.meMeGauche, name: 'Gauche' },
    { phi: 120, e: 2 * INCREMENTS.hMeEclipsed + INCREMENTS.hhEclipsed, name: 'Eclipsed' },
    { phi: 180, e: 0, name: 'Anti' },
  ],
}

/** Cosine series E = a0 + a1 cos φ + a2 cos 2φ + a3 cos 3φ through butane's four key points. */
function butaneCoefficients() {
  const [e0, e60, e120, e180] = KEY_POINTS.butane.map((p) => p.e)
  // Solve the 4×4 system (cos values at 0°, 60°, 120°, 180°).
  // e0   = a0 + a1 + a2 + a3
  // e60  = a0 + a1/2 − a2/2 − a3
  // e120 = a0 − a1/2 − a2/2 + a3
  // e180 = a0 − a1 + a2 − a3
  const a0 = (e0 + 2 * e60 + 2 * e120 + e180) / 6
  const a2 = (e0 - e60 - e120 + e180) / 3
  const a1 = (e0 + e60 - e120 - e180) / 3
  const a3 = (e0 - 2 * e60 + 2 * e120 - e180) / 6
  return [a0, a1, a2, a3]
}
const BUT = butaneCoefficients()

/** Torsional + steric energy (kJ/mol) at dihedral φ (degrees). */
export function torsionEnergy(chain: Chain, phiDeg: number) {
  const p = (phiDeg * Math.PI) / 180
  if (chain === 'ethane') return (KEY_POINTS.ethane[0].e / 2) * (1 + Math.cos(3 * p))
  return BUT[0] + BUT[1] * Math.cos(p) + BUT[2] * Math.cos(2 * p) + BUT[3] * Math.cos(3 * p)
}

/** The name of the conformation nearest φ (within 20°), or null between named ones. */
export function conformationName(chain: Chain, phiDeg: number): string | null {
  const phi = ((phiDeg % 360) + 360) % 360
  const fold = phi > 180 ? 360 - phi : phi
  if (chain === 'ethane') {
    const m = phi % 120
    return Math.abs(m - 60) < 20 ? 'Staggered' : m < 20 || m > 100 ? 'Eclipsed' : null
  }
  const hit = KEY_POINTS.butane.find((k) => Math.abs(k.phi - fold) < 20)
  return hit?.name ?? null
}
