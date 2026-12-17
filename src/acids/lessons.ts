/*
  lessons.ts — the Acids and bases lessons (general chemistry, with an organic-chemistry finish).

  Every pKa, pH and "how many split apart" number is calculated from src/acids/data.ts, so the
  lessons and Explore always agree. Claims and their sources: reference/README.md
  ("Acids and bases").
*/
import type { BaseStep, Lesson } from '../lessons/types'
import type { ShownMolecule } from './AcidScene'
import { acidById, shareText, solution } from './data'

export interface AcidLessonView {
  molecules: ShownMolecule[]
  /** Show the beaker of 100 molecules (and pH scale) under the model. */
  beaker?: { id: string; conc: number }
  /** Don't mark the leaving H (a step that asks the student to find it), until the task is done. */
  hideH?: boolean
}

/** What the student clicked on the model. */
export interface AcidInput {
  leavingH: boolean
  el: string
}

export type AcidStep = BaseStep<AcidLessonView, AcidInput>

const pH = (id: string, c: number) => solution(acidById(id), c).pH.toFixed(1)
const share = (id: string, c: number) => shareText(solution(acidById(id), c).split)
const pk = (id: string) => acidById(id).pKa!.toFixed(2)
const one = (id: string, form: 'acid' | 'base' = 'acid'): ShownMolecule[] => [{ id, form }]

export const ACID_LESSONS: Lesson<AcidStep>[] = [
  /* ------------------------------------------------------------------ 1 */
  {
    id: 'ph',
    title: 'What pH means',
    summary: 'Acids give away H⁺, and pH counts how much is around. One step on the scale is ten times.',
    minutes: 4,
    steps: [
      {
        title: 'Acids give away H⁺',
        text: {
          simple: 'This is hydrogen chloride, HCl. In water it gives away its hydrogen (gold) as H⁺. That is what makes something an acid.',
          standard: 'An acid is a molecule that gives away H⁺ (a hydrogen without its electron). In water, HCl hands its H⁺ to a water molecule, making H₃O⁺, and leaves Cl⁻ behind.',
          deep: 'This is the Brønsted–Lowry definition: an acid donates H⁺, a base accepts it. Here water is the base: HCl + H₂O → H₃O⁺ + Cl⁻.',
        },
        view: { molecules: one('hcl'), beaker: { id: 'hcl', conc: 0.1 } },
      },
      {
        title: 'pH counts the H⁺',
        text: {
          simple: `The beaker shows HCl in water. Every molecule has let go of its H⁺. pH measures how much H⁺ there is: this one is pH ${pH('hcl', 0.1)}. Low pH means lots of H⁺.`,
          standard: `pH tells you how much H₃O⁺ is in a solution: the lower the pH, the more acidic. 0.1 M HCl splits apart completely, so it has 0.1 M of H₃O⁺: pH ${pH('hcl', 0.1)}.`,
          deep: 'pH = −log[H₃O⁺]. For 0.1 M HCl, [H₃O⁺] = 0.1 = 10⁻¹, so pH = 1.',
        },
        view: { molecules: one('hcl', 'base'), beaker: { id: 'hcl', conc: 0.1 } },
      },
      {
        title: 'Ten times less, one step up',
        text: {
          simple: `Now the acid is 10 times more watered down. There is 10 times less H⁺, and the pH went up by just one, to ${pH('hcl', 0.01)}.`,
          standard: `Diluting 0.1 M HCl ten times gives 0.01 M of H₃O⁺: pH ${pH('hcl', 0.01)}. Each step of 1 on the pH scale means ten times more (or less) H₃O⁺.`,
          deep: '[H₃O⁺] = 0.01 = 10⁻², so pH = 2. Because pH is a log scale, pH 1 has 10× the H₃O⁺ of pH 2 and 100× that of pH 3.',
        },
        view: { molecules: one('hcl', 'base'), beaker: { id: 'hcl', conc: 0.01 } },
        quiz: {
          question: 'If you dilute it ten times more, to 0.001 M HCl, what is the pH?',
          choices: ['3', '2.5', '1', '0.001'],
          answer: 0,
          explain: `Ten times less H⁺ is one step up the scale: pH ${pH('hcl', 0.001)}. Now showing 0.001 M.`,
          hint: 'Each tenfold dilution raises the pH by one.',
        },
        revealView: { molecules: one('hcl', 'base'), beaker: { id: 'hcl', conc: 0.001 } },
      },
      {
        title: 'Neutral is 7',
        text: {
          simple: 'Pure water sits in the middle of the scale at pH 7: neutral. Below 7 is acidic, above 7 is basic.',
          standard: 'At 25 °C, pure water has pH 7: neutral. Below 7 is acidic, above 7 is basic. pOH measures OH⁻ the same way, and pH + pOH = 14.',
          deep: 'Water itself splits a tiny bit: [H₃O⁺][OH⁻] = Kw = 1.0 × 10⁻¹⁴ at 25 °C, so pH + pOH = 14.00. Kw changes with temperature, so “neutral” is exactly 7 only at 25 °C.',
        },
        view: { molecules: one('water') },
      },
    ],
  },

  /* ------------------------------------------------------------------ 2 */
  {
    id: 'strong-weak',
    title: 'Strong and weak acids',
    summary: 'Strong acids give away every H⁺. Weak acids give away only a few. pKa tells you which.',
    minutes: 5,
    steps: [
      {
        title: 'Strong: all of them',
        text: {
          simple: 'In the beaker, every HCl molecule has given up its H⁺. Acids that do this are called strong.',
          standard: 'A strong acid splits apart (ionizes) completely in water. HCl, HBr and HI are strong acids.',
          deep: 'Strong acids are all “leveled” by water: H₃O⁺ is the strongest acid that can exist in water, so every strong acid looks equally strong there.',
        },
        view: { molecules: one('hcl'), beaker: { id: 'hcl', conc: 0.1 } },
      },
      {
        title: 'Weak: only a few',
        text: {
          simple: `Acetic acid at the same amount: only ${share('acetic', 0.1)} molecules let go of their H⁺. Acids like this are called weak.`,
          standard: `At the same concentration, acetic acid splits only partly: ${share('acetic', 0.1)}. Fewer H₃O⁺, so a higher pH: ${pH('acetic', 0.1)} instead of ${pH('hcl', 0.1)}.`,
          deep: 'A weak acid sets up an equilibrium: HA + H₂O ⇌ H₃O⁺ + A⁻, lying far to the left. Most of the acid stays whole.',
        },
        view: { molecules: one('acetic'), beaker: { id: 'acetic', conc: 0.1 } },
        quiz: {
          question: 'Same concentration, 0.1 M. Which has the LOWER pH?',
          choices: ['Hydrochloric acid (strong)', 'Acetic acid (weak)', 'They are the same'],
          answer: 0,
          explain: `HCl gives away all of its H⁺, acetic acid only a few, so HCl has more H⁺ and the lower pH (${pH('hcl', 0.1)} vs ${pH('acetic', 0.1)}).`,
          hint: 'More H⁺ means a lower pH.',
        },
      },
      {
        title: 'pKa: a number for strength',
        text: {
          simple: `Each weak acid has a number called its pKa. The SMALLER the pKa, the stronger the acid. Acetic acid’s is ${pk('acetic')}; chloroacetic acid’s is ${pk('chloroacetic')}, so it is stronger.`,
          standard: `Ka measures how far an acid splits apart; pKa = −log Ka. A smaller pKa means a stronger acid. Chloroacetic acid (pKa ${pk('chloroacetic')}) splits more than acetic acid (pKa ${pk('acetic')}): ${share('chloroacetic', 0.1)} at 0.1 M.`,
          deep: 'Ka = [H₃O⁺][A⁻]/[HA]. Each unit lower in pKa is ten times larger Ka.',
        },
        view: { molecules: one('chloroacetic'), beaker: { id: 'chloroacetic', conc: 0.1 } },
        quiz: {
          question: `Hydrofluoric acid has pKa ${pk('hf')}; hydrogen cyanide has pKa ${pk('hcn')}. Which is the stronger acid?`,
          choices: ['Hydrofluoric acid (HF)', 'Hydrogen cyanide (HCN)', 'They are equally strong'],
          answer: 0,
          explain: `HF: its pKa (${pk('hf')}) is smaller. In 0.1 M solution, ${share('hf', 0.1)} HF molecules split apart, but only ${share('hcn', 0.1)} for HCN.`,
          hint: 'Smaller pKa, stronger acid.',
        },
      },
      {
        title: 'Watering down a weak acid',
        text: {
          simple: `Here is acetic acid 100 times more watered down. Now ${share('acetic', 0.001)} molecules let go of their H⁺: a bigger share than before.`,
          standard: `Diluting a weak acid raises the share that splits apart: ${share('acetic', 0.1)} at 0.1 M, ${share('acetic', 0.001)} at 0.001 M. (The pH still rises, because there is less acid overall.)`,
          deep: 'For a strong acid the share is already 100%, so dilution only lowers [H₃O⁺]. For a weak acid, the share that splits apart grows as the solution gets more dilute.',
        },
        view: { molecules: one('acetic'), beaker: { id: 'acetic', conc: 0.001 } },
      },
    ],
  },

  /* ------------------------------------------------------------------ 3 */
  {
    id: 'conjugates',
    title: 'Conjugate acids and bases',
    summary: 'What is left after an acid gives away H⁺, and why strong acids leave weak bases behind.',
    minutes: 4,
    steps: [
      {
        title: 'Find the H that leaves',
        text: {
          simple: 'Acetic acid has four hydrogens, but only one leaves as H⁺. Click it.',
          standard: 'Acetic acid has four H atoms, but only one is acidic: the one on oxygen. Click the hydrogen it gives away.',
          deep: 'The O–H hydrogen leaves because the oxygen left behind can share the − charge with the other oxygen (lesson 5 shows this).',
        },
        view: { molecules: one('acetic'), hideH: true },
        task: {
          prompt: 'Click the hydrogen that leaves as H⁺.',
          check: (p) => p.leavingH,
          success: 'That’s it: the H on oxygen. Now it glows gold.',
          hint: 'Look for the hydrogen attached to an oxygen, not to a carbon.',
        },
      },
      {
        title: 'The conjugate base',
        text: {
          simple: 'Take the H⁺ away and what is left is called the conjugate base: here, acetate. It now has a − charge, shared by the two oxygens (both glowing red).',
          standard: 'When an acid loses H⁺, what remains is its conjugate base. Acetic acid (CH₃COOH) becomes acetate (CH₃COO⁻). The − charge is shared by the two oxygens.',
          deep: 'An acid and its conjugate base differ by exactly one H⁺: a conjugate acid–base pair. Acetate can take an H⁺ back, which makes it a (weak) base.',
        },
        view: { molecules: [{ id: 'acetic', form: 'acid' }, { id: 'acetic', form: 'base' }] },
      },
      {
        title: 'Strong acid, weak base',
        text: {
          simple: 'HCl lets go of its H⁺ completely, so Cl⁻ almost never takes one back. A strong acid leaves a very weak base behind.',
          standard: 'The stronger the acid, the weaker its conjugate base. HCl is strong, so Cl⁻ has almost no pull on H⁺.',
          deep: 'For a conjugate pair in water, Ka × Kb = Kw. A huge Ka means a tiny Kb.',
        },
        view: { molecules: [{ id: 'hcl', form: 'acid' }, { id: 'hcl', form: 'base' }] },
      },
      {
        title: 'Acids can have a + charge',
        text: {
          simple: 'The ammonium ion, NH₄⁺, is an acid too. When it gives away H⁺, it loses its + charge and becomes ammonia, NH₃.',
          standard: `Acids don’t have to be neutral. NH₄⁺ (pKa ${pk('ammonium')}) gives away H⁺ and becomes NH₃, its conjugate base, which has no charge.`,
          deep: 'Giving away H⁺ always lowers the charge by one: neutral → −1 (HA → A⁻), or +1 → neutral (NH₄⁺ → NH₃).',
        },
        view: { molecules: [{ id: 'ammonium', form: 'acid' }, { id: 'ammonium', form: 'base' }] },
        quiz: {
          question: 'What is the conjugate base of hydrofluoric acid, HF?',
          choices: ['F⁻', 'H₂F⁺', 'F₂', 'HF⁻'],
          answer: 0,
          explain: 'Take away one H⁺ (and no electrons): HF → F⁻.',
          hint: 'Remove one H⁺. What is left, and what charge does it have?',
        },
      },
    ],
  },

  /* ------------------------------------------------------------------ 4 */
  {
    id: 'size',
    title: 'Why acids are strong: size and pull',
    summary: 'Bigger atoms let go of H more easily. Across a row, the atom that pulls hardest on electrons wins.',
    minutes: 4,
    steps: [
      {
        title: 'Down a group: bigger is stronger',
        text: {
          simple: 'Fluorine, chlorine, bromine and iodine, each bonded to H. As the atom gets bigger, its bond to H gets longer and weaker, so the acid gets stronger.',
          standard: 'Going down group 17, the H–X bond gets longer and weaker, so the acid gets stronger: HF < HCl < HBr < HI. Only HF is weak.',
          deep: `Bond strength wins over electronegativity here: F is the most electronegative, yet HF (pKa ${pk('hf')}) is the weakest, because the short H–F bond is the strongest.`,
        },
        view: { molecules: ['hf', 'hcl', 'hbr', 'hi'].map((id) => ({ id, form: 'acid' as const })) },
        quiz: {
          question: 'Which of these four is the WEAK acid?',
          choices: ['HF', 'HCl', 'HBr', 'HI'],
          answer: 0,
          explain: 'HF. Fluorine is small and holds its H with a short, strong bond. HCl, HBr and HI are all strong.',
          hint: 'Look at the bond lengths: which H is held most tightly?',
        },
      },
      {
        title: 'Across a row: pull wins',
        text: {
          simple: 'Now four atoms from the same row: carbon, nitrogen, oxygen, fluorine. They are about the same size, so here the atom that pulls hardest on electrons makes the strongest acid.',
          standard: 'Across a row, atoms are similar in size, so electronegativity decides: the more strongly the atom pulls on electrons, the more polar the H bond and the stronger the acid. CH₄ < NH₃ < H₂O < HF.',
          deep: 'Across a row the H–A bond gets more polar as A gets more electronegative, so the H leaves as H⁺ more easily.',
        },
        view: { molecules: ['methane', 'ammonia', 'water', 'hf'].map((id) => ({ id, form: 'acid' as const })) },
        quiz: {
          question: 'Which of these is the strongest acid?',
          choices: ['HF', 'H₂O', 'NH₃', 'CH₄'],
          answer: 0,
          explain: 'HF: fluorine is the most electronegative of the four, so the H–F bond is the most polar.',
          hint: 'Which atom pulls hardest on electrons?',
        },
      },
    ],
  },

  /* ------------------------------------------------------------------ 5 */
  {
    id: 'sharing',
    title: 'Why acids are strong: sharing the charge',
    summary: 'A − charge that can spread out is easier to make, so the acid gives away H⁺ more easily.',
    minutes: 4,
    steps: [
      {
        title: 'Two acids with an O–H',
        text: {
          simple: 'Ethanol and acetic acid both have an H on oxygen. Yet acetic acid gives it away far more easily. Why?',
          standard: `Both have an O–H. Ethanol’s pKa is about 16; acetic acid’s is ${pk('acetic')}: a huge difference for the same kind of bond.`,
          deep: 'About 11 pKa units apart: acetic acid’s Ka is roughly 10¹¹ times bigger. (Ethanol’s value is approximate; books give about 16–17.)',
        },
        view: { molecules: [{ id: 'ethanol', form: 'acid' }, { id: 'acetic', form: 'acid' }] },
      },
      {
        title: 'Look at what is left',
        text: {
          simple: 'Take the H⁺ away. In ethanol the − charge is stuck on one oxygen. In acetate it is shared by two oxygens. A shared charge is more comfortable.',
          standard: 'Compare the conjugate bases. Ethoxide keeps its − charge on one oxygen; acetate spreads it over two oxygens (resonance). Spreading the charge makes the base more stable, so the acid gives up H⁺ more easily.',
          deep: 'Acetate is a resonance hybrid of two equivalent structures, each oxygen carrying half the charge. Ethoxide has no such structures.',
        },
        view: { molecules: [{ id: 'ethanol', form: 'base' }, { id: 'acetic', form: 'base' }] },
        quiz: {
          question: 'Why is acetic acid a stronger acid than ethanol?',
          choices: ['Acetate shares its − charge over two oxygens', 'Acetic acid has more hydrogens', 'Ethanol has no oxygen', 'Acetic acid is a bigger molecule'],
          answer: 0,
          explain: 'In acetate the − charge is shared by two oxygens (resonance), which steadies it. In ethoxide it sits on one oxygen.',
          hint: 'Look at the red glow on each conjugate base.',
        },
      },
      {
        title: 'Electron pullers help too',
        text: {
          simple: 'Swap one H of acetic acid for a chlorine. Chlorine pulls electrons toward itself, which helps steady the − charge. The acid gets stronger.',
          standard: `Chlorine pulls electron density through the bonds (an inductive effect), steadying the carboxylate’s − charge. Chloroacetic acid (pKa ${pk('chloroacetic')}) is stronger than acetic acid (pKa ${pk('acetic')}).`,
          deep: 'The inductive effect fades with distance: a chlorine farther along the chain helps less.',
        },
        view: { molecules: [{ id: 'acetic', form: 'base' }, { id: 'chloroacetic', form: 'base' }] },
      },
      {
        title: 'More chlorines, stronger acid',
        text: {
          simple: 'One, two, then three chlorines: each extra one makes the acid stronger.',
          standard: `pKa: chloroacetic ${pk('chloroacetic')}, dichloroacetic ${pk('dichloroacetic')}, trichloroacetic ${pk('trichloroacetic')}. Each chlorine pulls a little more.`,
          deep: `At 0.1 M, ${share('trichloroacetic', 0.1)} trichloroacetic acid molecules split apart, close to a strong acid.`,
        },
        view: { molecules: ['chloroacetic', 'dichloroacetic', 'trichloroacetic'].map((id) => ({ id, form: 'acid' as const })), beaker: { id: 'trichloroacetic', conc: 0.1 } },
        quiz: {
          question: 'Which is the strongest acid?',
          choices: ['Trichloroacetic acid', 'Dichloroacetic acid', 'Chloroacetic acid', 'Acetic acid'],
          answer: 0,
          explain: `Trichloroacetic acid: three electron-pulling chlorines (pKa ${pk('trichloroacetic')}).`,
          hint: 'Count the chlorines.',
        },
      },
    ],
  },
]
