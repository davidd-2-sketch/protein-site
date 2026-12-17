/*
  lessons.ts — the Amino acids lessons (intro biochem / MCAT level).

  Every number quoted is calculated from src/amino/data.ts (pKa values from Dawson et al. 1986,
  via Voet & Voet), so lessons and Explore always agree. R/S labels come from the 3D models and
  match PubChem's names (tests/amino.test.ts). Sources: reference/README.md.
*/
import type { BaseStep, Lesson } from '../lessons/types'
import { aminoByThree, pIShortcut } from './data'

export interface AminoLessonView {
  amino: string
  pH: number
  sideGlow?: boolean
  caGlow?: boolean
  parts?: boolean
  rs?: boolean
  charges?: boolean
  /** Show element symbols (N, O, S). */
  elements?: boolean
  /** Show the net-charge-vs-pH chart beside the model. */
  chart?: boolean
}

/** What the student clicked: an atom, and which part of the amino acid it belongs to. */
export interface AminoInput {
  part: 'ca' | 'amino' | 'carboxyl' | 'side' | 'other'
}

export type AminoStep = BaseStep<AminoLessonView, AminoInput>

/** A pI to two decimals, rounded the way a student would (7.685 → 7.69). */
export const fmt2 = (x: number) => (Math.round(x * 100 + 1e-6) / 100).toFixed(2)
const pI = (three: string) => fmt2(pIShortcut(aminoByThree(three)).pI)
const pk = (n: number) => n.toFixed(2)
const GLY = aminoByThree('GLY')
const ASP = aminoByThree('ASP')
const LYS = aminoByThree('LYS')
const HIS = aminoByThree('HIS')

export const AMINO_LESSONS: Lesson<AminoStep>[] = [
  /* ------------------------------------------------------------------ 1 */
  {
    id: 'backbone',
    title: 'One backbone, twenty side chains',
    summary: 'The four groups every amino acid shares, and the one part that makes each different.',
    minutes: 4,
    steps: [
      {
        title: 'Meet alanine',
        text: {
          simple:
            'This is alanine, one of the 20 [[amino acids|amino acid]] your body builds proteins from. Grey balls are carbon, white hydrogen, red oxygen, blue nitrogen. Drag it around.',
          standard:
            'Alanine, one of the 20 standard [[amino acids|amino acid]]. Every one of them has the same core: an amino group (–NH₂), a carboxyl group (–COOH), and a hydrogen, all attached to one central carbon, the [[α-carbon]].',
          deep:
            'An α-amino acid has its amino and carboxyl groups on the same carbon (Cα). The fourth substituent, the [[side chain]] or R group, is what distinguishes the 20 standard amino acids. (Shown here as the neutral molecule; in water it is charged, as lesson 4 shows.)',
        },
        view: { amino: 'ALA', pH: 7, parts: true, charges: false },
        note: 'Shown uncharged for now, to keep the groups easy to see.',
      },
      {
        title: 'Find the center',
        text: {
          simple: 'Everything hangs off one carbon in the middle. Click it.',
          standard: 'Click the α-carbon: the one carbon bonded to the nitrogen, the carboxyl carbon, a hydrogen, and the side chain.',
          deep: 'Click Cα. It is sp³: four single bonds, about 109.5° apart.',
        },
        view: { amino: 'ALA', pH: 7 },
        task: {
          prompt: 'Click the α-carbon.',
          check: (p) => p.part === 'ca',
          success: 'That’s the α-carbon. Amino group on one side, carboxyl on the other, side chain on top.',
          hint: 'Look for the carbon bonded to BOTH the nitrogen (blue) and the carbon of the –COOH group.',
        },
      },
      {
        title: 'The side chain',
        text: {
          simple: 'The glowing part is the side chain. In alanine it is just a –CH₃. Swap the side chain and you get a different amino acid.',
          standard:
            'The glowing group is alanine’s [[side chain]] (R group): a methyl, –CH₃. The other 19 amino acids have the same backbone with a different R group.',
          deep: 'Side chains range from a single H (glycine) to a two-ring indole (tryptophan). Their size, polarity, charge and shape decide how a protein folds and what it can do.',
        },
        view: { amino: 'ALA', pH: 7, sideGlow: true },
      },
      {
        title: 'Same backbone, bigger side chain',
        text: {
          simple: 'Leucine: the same backbone, but a bigger, oily side chain.',
          standard: 'Leucine has the same amino group, α-carbon and carboxyl group. Only the side chain is different: four carbons, branched.',
          deep: 'Leucine’s isobutyl side chain is purely hydrocarbon: nonpolar and hydrophobic. It is the most common amino acid in proteins, about 9% of all residues (Voet & Voet, Table 4-1).',
        },
        view: { amino: 'LEU', pH: 7, sideGlow: true },
        task: {
          prompt: 'Click any atom of the side chain.',
          check: (p) => p.part === 'side',
          success: 'Yes. Everything above the α-carbon here is side chain.',
          hint: 'That atom is part of the backbone shared by all 20. Try one of the glowing atoms.',
        },
      },
      {
        title: 'The smallest one',
        text: {
          simple: 'Glycine’s side chain is just one hydrogen. It is the smallest amino acid.',
          standard: 'Glycine (Gly, G) is the exception that proves the rule: its R group is a single hydrogen, so its α-carbon carries two H atoms.',
          deep: 'With no side-chain carbon, glycine is very flexible, which is why it often sits in tight turns of a protein chain.',
        },
        view: { amino: 'GLY', pH: 7, sideGlow: true },
        quiz: {
          question: 'Which part is different in each of the 20 amino acids?',
          choices: ['The side chain (R group)', 'The amino group', 'The carboxyl group', 'The α-carbon'],
          answer: 0,
          explain: 'Only the side chain changes. The amino group, carboxyl group, H and α-carbon are shared by all 20.',
          hint: 'Compare alanine, leucine and glycine: which part kept changing?',
        },
      },
    ],
  },

  /* ------------------------------------------------------------------ 2 */
  {
    id: 'families',
    title: 'Side-chain families',
    summary: 'Oily, ringed, water-loving, negative and positive: the five groups of side chains.',
    minutes: 5,
    steps: [
      {
        title: 'Nonpolar: oily',
        text: {
          simple: 'Valine’s side chain is all carbon and hydrogen, like oil. Oily side chains hide inside proteins, away from water.',
          standard:
            'Nonpolar, aliphatic side chains (Gly, Ala, Val, Leu, Ile, Met, Pro) are mostly C and H. They are [[hydrophobic]], so in a folded protein they cluster in the core.',
          deep: 'This grouping follows Lehninger. Methionine’s thioether sulfur is barely polar, so it counts as nonpolar. Proline is listed here too, but it is special: its side chain loops back and bonds to the backbone nitrogen.',
        },
        view: { amino: 'VAL', pH: 7, sideGlow: true },
      },
      {
        title: 'Proline is a ring',
        text: {
          simple: 'Proline’s side chain bends back and joins the nitrogen, making a ring. That makes it stiff.',
          standard: 'In proline the side chain bonds back to the amino nitrogen, forming a five-membered ring. That locks the backbone and puts a kink in protein chains.',
          deep: 'Because its nitrogen is part of a ring, proline’s amino group is a secondary amine. In a protein its nitrogen has no H to donate to a hydrogen bond, one reason proline breaks α-helices.',
        },
        view: { amino: 'PRO', pH: 7, sideGlow: true },
      },
      {
        title: 'Aromatic: flat rings',
        text: {
          simple: 'Phenylalanine has a flat ring of six carbons. Rings like this are mostly oily too.',
          standard: 'Aromatic side chains (Phe, Tyr, Trp) carry flat rings. Phe is quite hydrophobic; Tyr’s –OH and Trp’s N–H make them a little more polar.',
          deep: 'On hydrophobicity scales (e.g. Kyte–Doolittle), Phe ranks as strongly hydrophobic while Tyr and Trp come out closer to polar, thanks to their –OH and N–H.',
        },
        view: { amino: 'PHE', pH: 7, sideGlow: true },
      },
      {
        title: 'Polar: water-loving',
        text: {
          simple: 'Serine’s side chain ends in –OH, like water. It can hydrogen-bond with water, so it likes the surface.',
          standard:
            'Polar, uncharged side chains (Ser, Thr, Cys, Asn, Gln) have O, N or S that can form [[hydrogen bonds|hydrogen bond]] with water. They are [[hydrophilic]] but carry no charge at body pH.',
          deep: 'Cysteine is grouped here, following Lehninger. Two cysteines can link through their sulfurs (a disulfide bond), which helps hold some proteins together.',
        },
        view: { amino: 'SER', pH: 7, sideGlow: true },
      },
      {
        title: 'Charged: negative and positive',
        text: {
          simple: 'Aspartate’s side chain has lost a proton and is negative (−) at body pH. Lysine’s has gained one and is positive (+).',
          standard: `Acidic side chains (Asp, Glu) are negatively charged at pH 7.4; basic ones (Lys, Arg) are positively charged. Charges come from protons gained or lost, which lesson 4 explains.`,
          deep: `Asp’s side-chain pKa is ${pk(ASP.pKR!)} and Lys’s is ${pk(LYS.pKR!)}, both far from 7.4, so each is almost fully charged in the body. Histidine (pKa ${pk(HIS.pKR!)}) is the in-between case.`,
        },
        view: { amino: 'ASP', pH: 7.4, sideGlow: true, charges: true },
        revealView: { amino: 'LYS', pH: 7.4, sideGlow: true, charges: true },
        quiz: {
          question: 'Lysine’s side chain ends in an amino group (–NH₂). At body pH, what charge do you predict for it?',
          choices: ['Positive (+): it picks up a proton, –NH₃⁺', 'Negative (−): it loses a proton', 'No charge'],
          answer: 0,
          explain: `Amino groups pick up H⁺ and become –NH₃⁺. Lysine’s side-chain pKa is ${pk(LYS.pKR!)}, far above 7.4, so it stays protonated: positive. Now showing lysine.`,
          hint: 'Amino groups are bases: they grab protons.',
        },
      },
    ],
  },

  /* ------------------------------------------------------------------ 3 */
  {
    id: 'handedness',
    title: 'Handedness: L amino acids',
    summary: 'Why the α-carbon is a stereocenter, why glycine isn’t, and why L means S, except for cysteine.',
    minutes: 4,
    steps: [
      {
        title: 'Four different groups',
        text: {
          simple: 'The glowing α-carbon holds four DIFFERENT things. That means alanine comes in two mirror-image forms, like your left and right hands.',
          standard: 'Alanine’s α-carbon holds –NH₂, –COOH, –H and –CH₃: four different groups, so it is a [[stereocenter]] and alanine has two mirror-image forms.',
          deep: 'Any sp³ carbon with four different substituents is a stereocenter. The two mirror-image forms are enantiomers (see the Stereochemistry page).',
        },
        view: { amino: 'ALA', pH: 7, caGlow: true, elements: true },
      },
      {
        title: 'Life uses L',
        text: {
          simple: 'Your proteins use only one of the two forms, called “L”. Here it is labeled S, its name in the R/S system.',
          standard:
            'Proteins are built only from L amino acids. In the R/S (CIP) system, L-alanine is S. The label is worked out from this 3D model and matches PubChem’s name, (2S)-2-aminopropanoic acid.',
          deep: 'D/L is the older Fischer-projection naming (relative to glyceraldehyde); R/S comes from the CIP priority rules. The two systems are independent, so they don’t always line up, as the next steps show.',
        },
        view: { amino: 'ALA', pH: 7, caGlow: true, rs: true, elements: true },
      },
      {
        title: 'The odd one out: glycine',
        text: {
          simple: 'Glycine’s α-carbon has two hydrogens. Two of its groups are the same, so it has no left- or right-handed form.',
          standard: 'Glycine’s α-carbon carries two H atoms, so it is not a stereocenter. Glycine is the only standard amino acid that is not chiral.',
          deep: 'With two identical substituents, glycine has a mirror plane through N, Cα and C: it is achiral, and has no D or L form.',
        },
        view: { amino: 'GLY', pH: 7, caGlow: true, elements: true },
        quiz: {
          question: 'Which standard amino acid is NOT chiral?',
          choices: ['Glycine', 'Alanine', 'Proline', 'Cysteine'],
          answer: 0,
          explain: 'Glycine. Its side chain is H, so its α-carbon holds two hydrogens and isn’t a stereocenter.',
          hint: 'Look for an α-carbon with two identical groups.',
        },
      },
      {
        title: 'L but R: cysteine',
        text: {
          simple: 'Cysteine is L, like the others, but its R/S name is R. That’s because its sulfur atom is heavy and changes the ranking.',
          standard:
            'L-cysteine is R, not S. The arrangement in space is the same as every other L amino acid, but the sulfur in –CH₂SH outranks the oxygens of –COOH in the CIP rules, which flips the letter.',
          deep: 'At the first point of difference, –CH₂SH has (S, H, H) and –COOH has (O, O, O). Compare the highest atoms first: S (Z = 16) beats O (Z = 8), so the side chain becomes priority 2 instead of 3, and S becomes R. (PubChem: (2R)-2-amino-3-sulfanylpropanoic acid.)',
        },
        view: { amino: 'CYS', pH: 7, caGlow: true, rs: true, elements: true },
      },
      {
        title: 'Two stereocenters',
        text: {
          simple: 'Threonine has a second stereocenter in its side chain. It still comes in just one natural form.',
          standard: 'Threonine and isoleucine each have a second stereocenter in the side chain (C3). Nature uses one specific form: L-threonine is (2S,3R) and L-isoleucine is (2S,3S).',
          deep: 'With two stereocenters there are four possible stereoisomers, but proteins use just this one. Both labels are worked out from the 3D model and match PubChem’s names.',
        },
        view: { amino: 'THR', pH: 7, caGlow: true, rs: true, elements: true, sideGlow: true },
      },
    ],
  },

  /* ------------------------------------------------------------------ 4 */
  {
    id: 'charges',
    title: 'Charges and pH',
    summary: 'Why amino acids carry charges in water, and how pH and pKa decide which ones.',
    minutes: 5,
    steps: [
      {
        title: 'In water, it’s charged',
        text: {
          simple: 'In water at pH 7, glycine’s –COOH gives away a proton (−) and its –NH₂ picks one up (+). One plus, one minus: no overall charge.',
          standard:
            'At neutral pH the carboxyl group is deprotonated (–COO⁻) and the amino group is protonated (–NH₃⁺). A molecule with both charges but no net charge is a zwitterion.',
          deep: `Glycine’s pKa values are ${pk(GLY.pK1)} (α-COOH) and ${pk(GLY.pK2)} (α-NH₃⁺). At pH 7 the first is far below the pH (proton lost) and the second far above (proton kept).`,
        },
        view: { amino: 'GLY', pH: 7, charges: true, chart: true },
      },
      {
        title: 'Very acidic: pH 1',
        text: {
          simple: 'At pH 1 there are so many protons around that the –COO⁻ grabs one back. Only the + is left.',
          standard: 'At pH 1, below both pKa values, both groups hold their protons: –COOH and –NH₃⁺. Net charge +1.',
          deep: 'Below pKa₁ the cationic form dominates. Follow the red dot on the curve.',
        },
        view: { amino: 'GLY', pH: 1, charges: true, chart: true },
      },
      {
        title: 'Very basic: pH 13',
        text: {
          simple: 'At pH 13 protons are scarce, so the –NH₃⁺ lets its extra proton go. Only the − is left.',
          standard: 'At pH 13, above both pKa values, both groups have lost their protons: –COO⁻ and –NH₂. Net charge −1.',
          deep: 'Above pKa₂ the anionic form dominates.',
        },
        view: { amino: 'GLY', pH: 13, charges: true, chart: true },
      },
      {
        title: 'The pKa rule',
        text: {
          simple: 'Each group has a number called its pKa. If the pH is below it, the group keeps its proton; above it, the group loses it. Right at the pKa, half and half.',
          standard: `A group’s [[pKa]] is the pH where it is half protonated. Below the pKa it is mostly protonated; above, mostly not. Henderson–Hasselbalch: pH = pKa + log([A⁻]/[HA]).`,
          deep: 'One pH unit past the pKa, the ratio is 10 : 1; two units, 100 : 1. That’s why the curve changes steeply near each pKa (dashed lines) and is flat in between.',
        },
        view: { amino: 'GLY', pH: GLY.pK2, charges: true, chart: true },
        quiz: {
          question: `Glycine’s α-amino group has pKa ${pk(GLY.pK2)}. At pH 7, is it mostly –NH₃⁺ or –NH₂?`,
          choices: ['–NH₃⁺ (protonated)', '–NH₂ (not protonated)', 'Exactly half and half'],
          answer: 0,
          explain: `pH 7 is below ${pk(GLY.pK2)}, so the group mostly keeps its proton: –NH₃⁺.`,
          hint: 'pH below the pKa → the proton stays on.',
        },
      },
      {
        title: 'Histidine: right in between',
        text: {
          simple: 'Histidine’s side chain has a pKa close to body pH. So it can switch between charged and uncharged easily.',
          standard: `Histidine’s side-chain pKa is ${pk(HIS.pKR!)}, close to body pH 7.4. At 7.4 it is mostly neutral, but a small change in pH (or nearby charges) flips it. Slide toward pH 6 to see it gain a + charge.`,
          deep: 'Because it can give or take a proton near neutral pH, histidine often works as an acid or base in enzyme active sites, like His57 in chymotrypsin (see the Enzymes page). Inside a protein its pKa can shift from the free value.',
        },
        view: { amino: 'HIS', pH: 7.4, charges: true, chart: true, sideGlow: true },
        revealView: { amino: 'HIS', pH: 5.5, charges: true, chart: true, sideGlow: true },
        quiz: {
          question: 'At pH 5.5, below histidine’s side-chain pKa, what does the side chain do?',
          choices: ['Picks up a proton and becomes positive', 'Loses a proton and becomes negative', 'Nothing changes'],
          answer: 0,
          explain: 'Below its pKa the imidazole ring holds an extra proton: + charge. Now showing pH 5.5.',
          hint: 'Below the pKa, protons stay on (or get added).',
        },
      },
    ],
  },

  /* ------------------------------------------------------------------ 5 */
  {
    id: 'isoelectric',
    title: 'The isoelectric point (pI)',
    summary: 'The pH where an amino acid has no net charge, and the shortcut to calculate it.',
    minutes: 4,
    steps: [
      {
        title: 'Zero net charge',
        text: {
          simple: 'The pI is the pH where the + and − charges balance out exactly. On the curve, it is where the line crosses zero.',
          standard: `The isoelectric point (pI) is the pH where the average net charge is zero. For glycine, average the two pKa values: (${pk(GLY.pK1)} + ${pk(GLY.pK2)}) ÷ 2 = ${pI('GLY')}.`,
          deep: 'For an amino acid with two ionizable groups, the neutral zwitterion is most abundant exactly halfway between the two pKa values, in log terms.',
        },
        view: { amino: 'GLY', pH: Number(pI('GLY')), charges: true, chart: true },
      },
      {
        title: 'Acidic side chain: aspartate',
        text: {
          simple: 'Aspartate has an extra group that can be negative, so its pI is low: it has to be very acidic to cancel the extra −.',
          standard: `With three groups, average the two pKa values on either side of the neutral form. For Asp, that’s the α-carboxyl and the side chain: (${pk(ASP.pK1)} + ${pk(ASP.pKR!)}) ÷ 2 = ${pI('ASP')}.`,
          deep: 'Write the forms from most to least protonated: +1 → 0 → −1 → −2. The neutral form sits between pK₁ and pK_R, so those two are averaged.',
        },
        view: { amino: 'ASP', pH: Number(pI('ASP')), charges: true, chart: true },
      },
      {
        title: 'Basic side chain: lysine',
        text: {
          simple: 'Lysine has an extra group that can be positive, so its pI is high.',
          standard: `For Lys the neutral form sits between the α-amino and the side-chain pKa: (${pk(LYS.pK2)} + ${pk(LYS.pKR!)}) ÷ 2 = ${pI('LYS')}.`,
          deep: 'Forms: +2 → +1 → 0 → −1. Neutral lies between pK₂ and pK_R.',
        },
        view: { amino: 'LYS', pH: Number(pI('LYS')), charges: true, chart: true },
      },
      {
        title: 'Your turn: histidine',
        text: {
          simple: 'Histidine is basic, like lysine. Which two numbers would you average?',
          standard: `Histidine’s pKa values are ${pk(HIS.pK1)} (α-COOH), ${pk(HIS.pKR!)} (side chain) and ${pk(HIS.pK2)} (α-NH₃⁺). Find the two on either side of the neutral form.`,
          deep: 'Order them: +2 (below 1.80) → +1 → 0 → −1. Which pKa values bracket 0?',
        },
        view: { amino: 'HIS', pH: 7, charges: true, chart: true },
        revealView: { amino: 'HIS', pH: Number(pI('HIS')), charges: true, chart: true },
        quiz: {
          question: 'What is histidine’s pI?',
          choices: [fmt2((HIS.pKR! + HIS.pK2) / 2), fmt2((HIS.pK1 + HIS.pKR!) / 2), fmt2((HIS.pK1 + HIS.pK2) / 2), pk(HIS.pK2)],
          answer: 0,
          explain: `(${pk(HIS.pKR!)} + ${pk(HIS.pK2)}) ÷ 2 = ${pI('HIS')}. Below 6.04 histidine is +1 or +2; between 6.04 and 9.33 it is neutral; so those two bracket the neutral form.`,
          hint: 'Count the charge as protons come off: +2, then +1, then 0. The neutral form sits between which two pKa values?',
        },
      },
      {
        title: 'Why pI matters',
        text: {
          simple: 'At its pI a molecule has no net charge, so an electric field doesn’t pull it either way. Scientists use that to separate molecules.',
          standard: 'At its pI an amino acid (or protein) has no net charge, so it doesn’t move in an electric field, while molecules with a different pI do. That is how electrophoresis and isoelectric focusing separate them.',
          deep: 'Note: these pKa values are for FREE amino acids, from one standard table (Dawson et al. 1986). Other textbooks list values a few tenths different, and inside a protein a side chain’s pKa can shift.',
        },
        view: { amino: 'LYS', pH: 7.4, charges: true, chart: true },
      },
    ],
  },
]
