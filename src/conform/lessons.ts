/*
  lessons.ts — the Conformations lessons (Orgo 1 + MCAT level).

  Each step says what the 3D view shows (ConformScene) and which cards appear beside it: a
  Newman projection, the energy graph, a dial the student can turn, or a "flip the ring" button.
  Ring substituents: carbon 0 is C1, and C1's "up" bond is axial in the first chair
  (flipped: false) and equatorial after the flip.
*/
import type { BaseStep, Lesson } from '../lessons/types'
import type { ConformView } from './ConformScene'

export interface ConformLessonView {
  scene: ConformView
  newman?: boolean
  energy?: boolean
  /** Let the student turn the bond. */
  dial?: boolean
  /** Let the student flip the ring. */
  flipButton?: boolean
}

/** What the student did: turned the bond to φ, or flipped the ring. */
export interface ConformInput {
  phi?: number
  flipped?: boolean
}

export type ConformStep = BaseStep<ConformLessonView, ConformInput>

const ethane = (phi: number, camera: 'side' | 'newman' = 'newman', sweep = false): ConformView => ({ kind: 'chain', chain: 'ethane', phi, camera, sweep })
const butane = (phi: number, camera: 'side' | 'newman' = 'newman'): ConformView => ({ kind: 'chain', chain: 'butane', phi, camera })
const ring = (opts: Partial<Extract<ConformView, { kind: 'ring' }>> = {}): ConformView => ({ kind: 'ring', subs: [], flipped: false, ...opts })
const ME_UP = [{ at: 0, face: 'up' as const, group: 'CH3' as const }]
const TBU_UP = [{ at: 0, face: 'up' as const, group: 'tBu' as const }]
const staggered = (phi?: number) => phi !== undefined && Math.abs((((phi % 120) + 120) % 120) - 60) < 15
const near = (phi: number | undefined, target: number) => phi !== undefined && Math.abs(((phi - target + 540) % 360) - 180) < 15

export const CONFORM_LESSONS: Lesson<ConformStep>[] = [
  /* ------------------------------------------------------------------ 1 */
  {
    id: 'newman',
    title: 'Newman projections',
    summary: 'Single bonds turn. Looking down the bond shows staggered vs eclipsed.',
    minutes: 4,
    steps: [
      {
        title: 'Single bonds spin',
        text: {
          simple: 'A single bond is like an axle: the two ends can spin. Watch ethane’s two CH₃ ends turn around the C–C bond.',
          standard:
            'Groups joined by a single (σ) bond can rotate around it, because the overlap of the bonding orbitals doesn’t depend on the angle. The different shapes a molecule passes through as it turns are called conformations.',
          deep:
            'Rotation about a σ bond leaves the σ overlap unchanged, so conformations interconvert far too fast to separate at room temperature. Conformations differ by rotation only; they are not different compounds.',
        },
        view: { scene: ethane(60, 'side', true) },
      },
      {
        title: 'Look straight down the bond',
        text: {
          simple: 'Now we look along the C–C bond. The front carbon is the dot where three bonds meet. The back carbon hides behind it, drawn as a circle. This drawing is a Newman projection.',
          standard:
            'A Newman projection looks straight down one C–C bond. The front carbon is a point where its three bonds meet; the back carbon is a circle with its bonds sticking out from behind. Here the back C–H bonds sit exactly between the front ones: the staggered conformation.',
          deep: 'In the Newman projection the dihedral (torsion) angle between front and back bonds can be read directly. Staggered: 60° between neighboring front and back bonds; eclipsed: 0°.',
        },
        view: { scene: ethane(60), newman: true },
      },
      {
        title: 'Eclipsed costs energy',
        text: {
          simple: 'Turn 60° and the back bonds line up behind the front ones: eclipsed. The electrons in the bonds push on each other, so this costs energy.',
          standard:
            'Turn by 60° and each back C–H lines up behind a front C–H: the eclipsed conformation. It is about 12 kJ/mol higher in energy (3 × 4.0 kJ/mol for the three H↔H eclipsing interactions). This energy cost is called torsional strain.',
          deep:
            'The 12 kJ/mol barrier is called torsional strain. Its physical cause is still debated: textbooks usually describe repulsion between the bonding electron pairs, while some studies argue the staggered form is favored mainly by σ→σ* hyperconjugation. Either way, the barrier is small enough that rotation is fast at room temperature.',
        },
        view: { scene: ethane(0), newman: true, energy: true },
      },
      {
        title: 'Your turn',
        text: {
          simple: 'Drag the dial to turn the back carbon. Find a staggered conformation (the energy dot at the bottom).',
          standard: 'Turn the bond yourself with the dial. Stop at a staggered conformation, where the energy graph is at its lowest.',
          deep: 'Turn to any of the three staggered minima (60°, 180°, 300°). For ethane they are identical by symmetry.',
        },
        view: { scene: ethane(0), newman: true, energy: true, dial: true },
        task: {
          prompt: 'Turn the bond to a staggered conformation.',
          check: (i) => staggered(i.phi),
          success: 'Staggered: every back bond sits between two front bonds, the lowest-energy arrangement.',
          hint: 'Keep turning until the back bonds sit halfway between the front ones.',
        },
        quiz: {
          question: 'Why is eclipsed ethane higher in energy than staggered?',
          choices: ['Torsional strain: the eclipsed bonds’ electrons repel', 'The C–C bond is longer', 'The H atoms are bonded to each other', 'Angle strain'],
          answer: 0,
          explain: 'Eclipsing puts bonding electron pairs closest together. That repulsion is torsional strain: 4.0 kJ/mol per H↔H pair, 12 kJ/mol in all.',
        },
      },
    ],
  },

  /* ------------------------------------------------------------------ 2 */
  {
    id: 'butane',
    title: 'Butane: anti, gauche, eclipsed',
    summary: 'Bigger groups add steric strain. Read the energy graph.',
    minutes: 5,
    steps: [
      {
        title: 'Anti: the most stable',
        text: {
          simple: 'Butane’s middle bond has a CH₃ on each carbon. When the two CH₃ groups point opposite ways, they are as far apart as possible: anti. This is the lowest energy.',
          standard: 'Looking down butane’s C2–C3 bond, each carbon carries one CH₃. With the CH₃ groups 180° apart, the conformation is anti: staggered, and the big groups as far apart as possible. It is the lowest-energy conformation (0 kJ/mol).',
          deep: 'Anti butane (dihedral CH₃–C–C–CH₃ = 180°) has no eclipsing and no gauche interaction; it is the global minimum. Most butane molecules are anti at room temperature (published estimates range from about 60% to 80%).',
        },
        view: { scene: butane(180), newman: true, energy: true },
      },
      {
        title: 'Gauche: still staggered, a bit crowded',
        text: {
          simple: 'Turn so the CH₃ groups are 60° apart. Still staggered, but the two CH₃ groups bump a little. That costs 3.8 kJ/mol.',
          standard: 'At 60° the conformation is still staggered, but the two CH₃ groups are close enough to crowd each other. This gauche conformation is 3.8 kJ/mol above anti. Crowding between groups is steric strain.',
          deep: 'Gauche butane carries one CH₃↔CH₃ gauche interaction, 3.8 kJ/mol of steric strain (van der Waals repulsion). There are two gauche conformations (+60° and −60°), mirror images of each other.',
        },
        view: { scene: butane(60), newman: true, energy: true },
      },
      {
        title: 'Eclipsed: CH₃ behind H',
        text: {
          simple: 'At 120°, each back group hides behind a front group: eclipsed. CH₃ lines up with H. That costs 16 kJ/mol.',
          standard: 'At 120° butane is eclipsed with each CH₃ behind an H: two CH₃↔H eclipsings (6.0 each) plus one H↔H (4.0) = 16 kJ/mol.',
          deep: 'Strain energies add: 2 × 6.0 (H↔CH₃ eclipsed) + 4.0 (H↔H eclipsed) = 16 kJ/mol, a mix of torsional and steric strain.',
        },
        view: { scene: butane(120), newman: true, energy: true },
      },
      {
        title: 'Fully eclipsed: the worst',
        text: {
          simple: 'At 0°, the two CH₃ groups line up right on top of each other. This is the highest energy: 19 kJ/mol.',
          standard: 'At 0° the CH₃ groups eclipse each other: 11 (CH₃↔CH₃) + 2 × 4.0 (H↔H) = 19 kJ/mol, the top of the energy curve.',
          deep: 'Fully eclipsed (syn-periplanar) butane is the rotational maximum at about 19 kJ/mol. Even this barrier is crossed many times per second at room temperature.',
        },
        view: { scene: butane(0), newman: true, energy: true },
      },
      {
        title: 'Your turn',
        text: {
          simple: 'Turn the dial and watch the energy dot ride the curve. Find the most stable conformation.',
          standard: 'Turn the bond yourself. Find the lowest-energy conformation of butane.',
          deep: 'Explore the full 360° profile: two gauche minima, two eclipsed maxima, one anti minimum, one fully eclipsed maximum.',
        },
        view: { scene: butane(0), newman: true, energy: true, dial: true },
        task: {
          prompt: 'Turn butane to its most stable conformation.',
          check: (i) => near(i.phi, 180),
          success: 'Anti: staggered, with the two CH₃ groups 180° apart.',
          hint: 'Staggered isn’t enough: put the two CH₃ groups as far apart as possible.',
        },
        quiz: {
          question: 'Rank butane’s conformations from most to least stable.',
          choices: ['Anti > gauche > eclipsed > fully eclipsed', 'Gauche > anti > eclipsed > fully eclipsed', 'Anti > eclipsed > gauche > fully eclipsed', 'Fully eclipsed > eclipsed > gauche > anti'],
          answer: 0,
          explain: 'Anti 0, gauche 3.8, eclipsed 16, fully eclipsed 19 kJ/mol.',
        },
      },
    ],
  },

  /* ------------------------------------------------------------------ 3 */
  {
    id: 'chair',
    title: 'The chair',
    summary: 'Why cyclohexane isn’t flat, and its axial and equatorial positions.',
    minutes: 4,
    steps: [
      {
        title: 'Rings aren’t flat',
        text: {
          simple: 'A flat hexagon would squeeze the bond angles to 120° and line up every C–H bond. Cyclohexane avoids both by puckering into a chair shape.',
          standard:
            'A flat cyclohexane would have 120° angles (angle strain) and every bond eclipsed (torsional strain). Instead it puckers into a chair: every C–C–C angle is about 111°, close to tetrahedral, and every C–C bond is staggered. The chair is essentially strain-free.',
          deep:
            'The chair has C–C–C ≈ 111° and all twelve vicinal C–H pairs staggered, so ring strain is near zero (the heat of combustion per CH₂ matches an open-chain alkane). Other shapes (boat, twist-boat, half-chair) are higher in energy.',
        },
        view: { scene: ring() },
      },
      {
        title: 'Axial and equatorial',
        text: {
          simple: 'Each carbon has two H atoms. One points straight up or down (axial, blue). The other points out around the ring’s “equator” (equatorial, gold).',
          standard:
            'Each carbon in the chair has one axial bond, parallel to the ring’s axis (blue), and one equatorial bond, pointing outward around the ring’s middle (gold). That is 6 axial and 6 equatorial hydrogens.',
          deep: 'Axial bonds are parallel to the C₃ axis of the chair; equatorial bonds point outward, each roughly parallel to two ring C–C bonds. Drawing them correctly (parallel lines!) is a classic exam skill.',
        },
        view: { scene: ring({ color: true }) },
      },
      {
        title: 'Up, down, up, down',
        text: {
          simple: 'Go around the ring: the axial H atoms alternate up, down, up, down. So do the equatorial ones (slightly up, slightly down).',
          standard: 'Going around the ring, axial bonds alternate up and down. Each carbon’s equatorial bond points slightly the opposite way to its axial bond. So every carbon has one “up” and one “down” position.',
          deep: 'On each carbon the two substituent positions are on opposite faces: if axial is up, equatorial is (slightly) down. This is why cis/trans relationships map onto axial/equatorial in alternating patterns.',
        },
        view: { scene: ring({ color: true }) },
        quiz: {
          question: 'How many axial hydrogens does cyclohexane’s chair have?',
          choices: ['6', '3', '12', '2'],
          answer: 0,
          explain: 'One per carbon: 6 axial (3 up, 3 down) and 6 equatorial.',
        },
      },
    ],
  },

  /* ------------------------------------------------------------------ 4 */
  {
    id: 'ring-flip',
    title: 'The ring flip',
    summary: 'Chairs flip into each other. Axial becomes equatorial; up stays up.',
    minutes: 3,
    steps: [
      {
        title: 'Watch the flip',
        text: {
          simple: 'The chair can flip into another chair. Watch the colors: the H atoms keep the color they started with. Every blue (axial) H becomes equatorial, and every gold one becomes axial.',
          standard:
            'A ring flip turns one chair into the other by rotating around single bonds (no bonds break). Each H keeps its starting color here, so you can follow it: every axial H becomes equatorial and every equatorial H becomes axial.',
          deep:
            'The flip passes through higher-energy shapes (half-chair, about 45 kJ/mol above the chair, and twist-boat, about 23 kJ/mol), yet it happens roughly 10⁵ times per second at room temperature. The animation follows a smooth illustrative path.',
        },
        view: { scene: ring({ color: true, flipped: true }), flipButton: true },
        note: 'The flip animation follows a smooth illustrative path between the two chairs, not a computed reaction path.',
      },
      {
        title: 'Up stays up',
        text: {
          simple: 'Flip it yourself. A blue H that pointed up (axial) still points up after the flip, just now equatorial. Up stays up!',
          standard: 'Flip it back and forth. A group that points up stays on the top face, but it switches between axial and equatorial. Axial ↔ equatorial changes; up ↔ down never does.',
          deep: 'A ring flip is a conformational change: it cannot change which face a substituent is on (that would need bonds to break). It does interchange axial and equatorial at every carbon.',
        },
        view: { scene: ring({ color: true }), flipButton: true },
        task: {
          prompt: 'Flip the ring.',
          check: (i) => i.flipped === true,
          success: 'Every axial H is now equatorial and vice versa, and each one stayed on its own face.',
          hint: 'Press “Flip the ring” under the model.',
        },
        quiz: {
          question: 'An H points axial and up. After a ring flip it points…',
          choices: ['Equatorial and up', 'Axial and down', 'Equatorial and down', 'Axial and up'],
          answer: 0,
          explain: 'Axial ↔ equatorial switches; up/down (the face) stays the same.',
        },
      },
    ],
  },

  /* ------------------------------------------------------------------ 5 */
  {
    id: 'substituents',
    title: 'Substituents: axial or equatorial?',
    summary: '1,3-diaxial interactions, why big groups go equatorial, and tert-butyl locks the ring.',
    minutes: 5,
    steps: [
      {
        title: 'Methyl, equatorial',
        text: {
          simple: 'Put a CH₃ on the ring. Here it is equatorial, pointing out away from the ring. Nothing bumps into it.',
          standard: 'In methylcyclohexane, the chair with the CH₃ equatorial points it outward, away from the rest of the ring. This is the more stable chair.',
          deep: 'Equatorial methyl is anti to ring C3 and C5 across the C1–C2 and C1–C6 bonds, so it has no gauche interactions with the ring.',
        },
        view: { scene: ring({ subs: ME_UP, flipped: true }), flipButton: true },
      },
      {
        title: 'Flip it: methyl, axial',
        text: {
          simple: 'Flip the ring and the CH₃ becomes axial. Now it bumps into the two axial H atoms on the same side (dashed lines). That costs 7.6 kJ/mol.',
          standard:
            'After the flip the CH₃ is axial. It now crowds the two axial H atoms on the same face, two carbons away (C3 and C5): two 1,3-diaxial interactions of 3.8 kJ/mol each, 7.6 kJ/mol in all. At 25 °C that means about 95% of molecules have the CH₃ equatorial.',
          deep:
            'Each 1,3-diaxial CH₃↔H interaction is the same as a gauche butane interaction (3.8 kJ/mol): axial CH₃ is gauche to C3 and C5. ΔE = 7.6 kJ/mol gives K = e^(ΔE/RT) ≈ 21, about 95:5 equatorial:axial.',
        },
        view: { scene: ring({ subs: ME_UP, diaxial: true }), flipButton: true },
      },
      {
        title: 'Bigger groups care more',
        text: {
          simple: 'A tert-butyl group is huge. Axial, it crashes into the axial H atoms (22.8 kJ/mol). So it basically always sits equatorial: it “locks” the ring.',
          standard:
            'The larger the group, the bigger the 1,3-diaxial penalty: about 22.8 kJ/mol for tert-butyl. More than 99.9% of tert-butylcyclohexane molecules have it equatorial, so tert-butyl effectively locks the ring in one chair.',
          deep: 'For tert-butyl, one methyl must point back over the ring when axial, giving 2 × 11.4 = 22.8 kJ/mol. Chemists use tert-butyl to hold a ring in one conformation while studying other groups.',
        },
        view: { scene: ring({ subs: TBU_UP, diaxial: true }), flipButton: true },
        quiz: {
          question: 'Why do large substituents prefer the equatorial position?',
          choices: ['Axial groups suffer 1,3-diaxial interactions', 'Equatorial bonds are shorter', 'Axial positions have angle strain', 'Equatorial groups are more polar'],
          answer: 0,
          explain: 'An axial group crowds the two axial H atoms on the same face (C3 and C5). Equatorial points away from the ring.',
        },
      },
    ],
  },

  /* ------------------------------------------------------------------ 6 */
  {
    id: 'two-groups',
    title: 'Two substituents: cis and trans',
    summary: 'Which chair is better when there are two groups?',
    minutes: 4,
    steps: [
      {
        title: 'trans-1,4-Dimethyl: both can be equatorial',
        text: {
          simple: 'Trans means one CH₃ up and one down. In this chair both are equatorial: very comfortable.',
          standard: 'In trans-1,4-dimethylcyclohexane one CH₃ is on the top face and one on the bottom. One chair puts both equatorial (no 1,3-diaxial strain).',
          deep: 'trans-1,4: C1 up and C4 down are both equatorial in one chair (e,e) and both axial in the other (a,a).',
        },
        view: { scene: ring({ subs: [{ at: 0, face: 'up', group: 'CH3' }, { at: 3, face: 'down', group: 'CH3' }], flipped: true }), flipButton: true },
      },
      {
        title: '…or both axial',
        text: {
          simple: 'Flip it: now both CH₃ groups are axial, and each bumps two H atoms. That’s 15.2 kJ/mol worse, so almost all molecules use the other chair.',
          standard: 'The flipped chair has both CH₃ groups axial: four 1,3-diaxial interactions, 2 × 7.6 = 15.2 kJ/mol. So the diequatorial chair dominates (over 99%).',
          deep: 'ΔE = 15.2 kJ/mol → K ≈ 460, so >99% diequatorial at 25 °C.',
        },
        view: { scene: ring({ subs: [{ at: 0, face: 'up', group: 'CH3' }, { at: 3, face: 'down', group: 'CH3' }], diaxial: true }), flipButton: true },
      },
      {
        title: 'cis-1,4-Dimethyl: one of each',
        text: {
          simple: 'Cis means both CH₃ on the same face. Then one is always axial and one equatorial. Flip it: they just trade jobs. Both chairs are equally good.',
          standard: 'In cis-1,4-dimethylcyclohexane both CH₃ groups are on the top face. Every chair has one axial and one equatorial; flipping swaps them. The two chairs have the same energy (7.6 kJ/mol each), so it is a 50:50 mix.',
          deep: 'cis-1,4 is (a,e) ⇌ (e,a), degenerate. With two different groups, the chair with the larger group equatorial wins (compare their 1,3-diaxial penalties).',
        },
        view: { scene: ring({ subs: [{ at: 0, face: 'up', group: 'CH3' }, { at: 3, face: 'up', group: 'CH3' }], diaxial: true }), flipButton: true },
        quiz: {
          question: 'Which is more stable: cis- or trans-1,4-dimethylcyclohexane?',
          choices: ['trans (it can put both groups equatorial)', 'cis (both groups on the same face)', 'They are equally stable'],
          answer: 0,
          explain: 'trans can be diequatorial (no 1,3-diaxial strain); cis always has one axial CH₃ (7.6 kJ/mol).',
        },
      },
    ],
  },
]
