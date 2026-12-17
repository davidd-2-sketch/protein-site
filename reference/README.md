# Reference data (not shipped with the site)

- `4hhb.cif` — text version of hemoglobin structure 4HHB from the RCSB Protein Data Bank.
  The site loads the smaller binary version (`public/structures/4hhb.bcif`). This copy is kept
  so facts in the lessons (residue numbers, distances, helix ranges) can be re-checked by hand.

## Enzymes module

All downloaded on 2026-11-12 from the RCSB Protein Data Bank (https://www.rcsb.org).
Text copies here (`*.cif`, from files.rcsb.org/download); the site loads the binary versions
(`public/structures/*.bcif`, from models.rcsb.org). Facts below are measured from these files
and checked automatically by `tests/enzymes.test.ts`.

| PDB | What | Organism | Method | Resolution | Released |
|---|---|---|---|---|---|
| 6CHA | α-Chymotrypsin with phenylethane boronic acid (PBA), a tetrahedral transition-state mimic | *Bos taurus* (cow) | X-ray diffraction | 1.8 Å | 1987 |
| 4CHA | α-Chymotrypsin, nothing bound | *Bos taurus* (cow) | X-ray diffraction | 1.68 Å | 1985 |
| 1V4S | Human glucokinase (hexokinase IV), closed, with glucose (GLC) and a synthetic activator (MRK) | *Homo sapiens* | X-ray diffraction | 2.3 Å | 2004 |
| 1V4T | Human glucokinase, open ("super-open"), no glucose | *Homo sapiens* | X-ray diffraction | 3.4 Å | 2004 |

Glucokinase structures: Kamata et al., "Structural basis for allosteric regulation of the
monomeric allosteric enzyme human glucokinase", Structure 12, 429–438 (2004).

### Chymotrypsin (6CHA, 4CHA)
- Standard chymotrypsinogen numbering. The files contain TWO copies of the enzyme:
  chains A/B/C and E/F/G. The site uses A/B/C (A = residues 1–13, B = 16–146, C = 149–245).
- Catalytic triad: His57 (chain B), Asp102 (chain B), Ser195 (chain C).
  - His57 NE2 – Ser195 OG: 2.72 Å (6CHA), 2.82 Å (4CHA).
  - Asp102 OD1 – His57 ND1: 2.74 Å (6CHA), 2.61 Å (4CHA).
- PBA (6CHA, chain C): boron 1.88 Å from Ser195 OG (attached to Ser195).
  One PBA oxygen is 3.12 Å from Gly193 N and 2.88 Å from Ser195 N: the oxyanion hole.
- Residues within 4 Å of PBA (copy 1): His57, Tyr146 (B); Ser189, Ser190, Cys191, Met192,
  Gly193, Asp194, Ser195, Val213, Ser214, Trp215, Gly216 (C). Gly226 lines the S1 pocket
  (within 5 Å of the PBA ring).

### Glucokinase (1V4S, 1V4T)
- Residues with N/O atoms within 3.3 Å of a glucose oxygen (1V4S): Thr168, Lys169, Asn204,
  Asp205, Asn231, Glu256, Glu290. Within 4.0 Å also: Ser151, Phe152, Pro153, Ile225,
  Gly229, Cys230, Gln287.
- Residues 157–179 (including Thr168 and Lys169) are missing from the open structure 1V4T:
  disordered, too mobile to locate in the crystal.
- Pocket closing: the Cα center of residues 151–153 ("lid") is 27.9 Å from the Cα center of
  204/205/231/256/290 ("base") in 1V4T, and 6.3 Å in 1V4S. The base residues themselves barely
  move (average Cα spacing 9.9 Å open vs 9.7 Å closed).
- The activator MRK binds a separate (allosteric) site lined by residues 61–66, 210–220, 235,
  452 and 455; its nearest atom is 16.2 Å from glucose.

## Lewis structures (`src/lewis/molecules.ts`)

Rules (valence electron count, octet/duet, formal charge, resonance, exceptions) as taught in
OpenStax *Chemistry 2e* §7.3–7.4, Tro, and Zumdahl. Every structure is checked automatically by
`tests/lewis.test.ts` (electron count, octets, formal charges summing to the overall charge).

Measured values quoted in the lessons:
- O₃: both O–O bonds 127.8 pm (bond angle 116.8°). H₂O₂ O–O single bond 147.5 pm; O₂ O=O 120.7 pm.
- CO₂: both C–O bonds 116 pm (116.3 pm).
- CO: dipole moment 0.11 D, negative end on carbon.
- Carbonate and nitrate: all three bonds equal in length (stated qualitatively; no number shown).
- NO₂: O–N–O angle 134° (wider than 120° because a single electron repels less than a lone pair).
- Electronegativities used in the cyanate step (Pauling): O 3.44, N 3.04.
- Sulfate and SO₂: textbooks differ (expanded-octet structures that minimize formal charge vs.
  octet structures with charge separation). Both are accepted by the checker and the lessons say so;
  modern calculations favor little d-orbital involvement (e.g. Reed & Weinhold, JACS 1986; Gilheany,
  Chem. Rev. 1994). All four S–O bonds in sulfate are equal and the ion is tetrahedral.
- BeCl₂: the two-coordinate molecule is the gas-phase monomer; the solid is a chain polymer.
- Glycine: mostly the zwitterion H₃N⁺–CH₂–COO⁻ in water near pH 7.

## MO theory (`src/mo/diatomics.ts`)

Level order: standard Gen Chem (OpenStax *Chemistry 2e* §8.4; Tro; Housecroft):
Li₂–N₂ σ2s < σ*2s < π2p < σ2p < π*2p < σ*2p; O₂–Ne₂ σ2s < σ*2s < σ2p < π2p < π*2p < σ*2p.
Energies in the diagrams are schematic (order only). For CO, NO and HF the atoms' orbital heights
follow the order of measured valence orbital ionization energies (eV): H 1s −13.6; C 2s −19.4,
2p −10.7; N 2s −25.6, 2p −13.2; O 2s −32.4, 2p −15.9; F 2s −40.2, 2p −18.7 (Miessler, Fischer &
Tarr, *Inorganic Chemistry*). Bond orders and magnetism are computed by filling the diagrams and
checked against textbook values in `tests/mo.test.ts`.

Measured data shown (neutral molecules):

| Molecule | Bond length (pm) | Bond energy, 298 K (kJ/mol) | Magnetism |
|---|---|---|---|
| H₂ | 74.1 | 436.0 | diamagnetic |
| Li₂ | 267.3 | not shown | not shown |
| B₂ | 159.0 | not shown | paramagnetic |
| C₂ | 124.2 | not shown | diamagnetic |
| N₂ | 109.8 | 945.3 | diamagnetic |
| O₂ | 120.7 | 498.4 | paramagnetic |
| F₂ | 141.2 | 158.8 | diamagnetic |
| CO | 112.8 | 1076.5 | diamagnetic |
| NO | 115.1 | not shown | paramagnetic |
| HF | 91.7 | 569.9 | diamagnetic |

Bond lengths: Huber & Herzberg, *Constants of Diatomic Molecules* (1979), as listed by NIST.
Bond energies: CRC Handbook of Chemistry and Physics, cross-checked 2026-11-22 against the
Queen's University bond energy table and WebElements (N₂ 945.33, F₂ 158.78, CO 1076.5).
Li₂ (267 pm) and C₂ (124.2 pm) were cross-checked against recent papers citing Huber & Herzberg;
B₂ (159 pm) against a university MO handout. Not shown because they were not confirmed: NO's bond
energy, and bond lengths of the ions (O₂⁺, O₂⁻, O₂²⁻, NO⁺); the lessons only state their trend.

3D molecular orbital surfaces are an illustrative LCAO model (Slater effective nuclear charges;
CO geometry for the "polar" shapes; HF coefficients 0.45 H : 0.89 F), not computed orbitals.

## Stereochemistry (`src/stereo/molecules.ts`)

- **Structures:** isomeric SMILES and IUPAC names from PubChem (retrieved 2026-11-26), by CID:
  57518771 (R)-CHBrClF · 84682 (R)-2-butanol · 444683 (S)-2-butanol · 3776 2-propanol ·
  12236140 (S)-2-bromobutane · 5950 L-alanine · 71080 D-alanine · 107689 L-lactic acid ·
  79014 D-glyceraldehyde · 6288 L-threonine · 99289 L-allothreonine · 444305 L-tartaric acid ·
  439655 D-tartaric acid · 447315 meso-tartaric acid.
- **3D models:** built from the SMILES with ideal geometry (109.5°/120°, typical bond lengths,
  anti zigzag chains), so they are labeled Illustrative. The handedness comes from the SMILES
  @/@@ marks.
- **Checks (tests/stereo.test.ts):** R/S worked out from each 3D model with the CIP rules
  (src/stereo/cip.ts) must match PubChem's IUPAC name for every stereocenter; the Fischer
  projections must match textbook facts (D-glyceraldehyde OH right, L-alanine NH₂ left,
  L-threonine NH₂ left / OH right, meso-tartaric OH groups on one side).
- **Signs of optical rotation** quoted in the lessons come from PubChem compound titles:
  (−)-2-butanol is R (CID 84682); (+)-glyceraldehyde is R (CID 79014).

### Stereochemistry practice library (`src/stereo/library.ts`)

- 46 molecules from PubChem (retrieved 2026-11-29): the open-chain amino acids (L forms; glycine),
  open-chain sugars (D-glyceraldehyde, L-glyceraldehyde, D-erythrose/threose,
  D-ribose/arabinose/xylose/lyxose, D-glucose/mannose/galactose, D-fructose, D-erythrulose),
  Orgo 1 examples (2-butanol, 2-chloro/bromobutane, 2-butanamine, 3-methylhexane,
  2-methylbutanoic acid, meso-2,3-dibromobutane, 2,3-butanediol (R,R and meso),
  3-chloro-2-butanol, 2-propanol, tartaric acid) and metabolites (L-lactate, L-malate,
  D-threo-isocitrate, (R)-3-hydroxybutyrate, (R)-mevalonate, D-glycerate). CIDs are in the file.
- Other stereoisomers are made by flipping @/@@ marks; tests confirm one flip inverts exactly
  one stereocenter, and that every molecule's R/S (with IUPAC locants) matches PubChem's name.
- Textbook facts checked in tests/stereoLibrary.test.ts: all L amino acids are S except
  cysteine (R); D sugars are D by the Fischer rule; D-glucose's Fischer OH pattern is
  right, left, right, right; glucose/mannose are C2 epimers and glucose/galactose C4 epimers.
- Biochem facts on practice cards, verified 2026-11-30: thalidomide's enantiomers interconvert
  in vivo (reviews on PMC, e.g. PMC6244226); the liver's ketone body is D-/(R)-3-hydroxybutyrate
  (Yao et al., PMC8377336); aconitase gives (2R,3S)-isocitrate (= PubChem's (1R,2S) name, which
  numbers the propane chain).
- Optical-activity practice cards use made-up rotation values for "a chiral compound", and
  say so; no real compound's [α] is invented.

## Conformations (`src/conform/energy.ts`, `src/conform/chair.ts`)

- **Strain increments** (kJ/mol) as tabulated in McMurry, *Organic Chemistry* (Ch. 3–4):
  eclipsed H↔H 4.0, H↔CH₃ 6.0, CH₃↔CH₃ 11; gauche CH₃↔CH₃ 3.8. They sum to ethane's barrier
  (12), butane's eclipsed (16) and fully eclipsed (19) conformations.
- **1,3-diaxial strain per H↔X** (McMurry): CH₃ 3.8, CH₂CH₃ 4.0, CH(CH₃)₂ 4.6, C(CH₃)₃ 11.4,
  OH 2.1, Cl 1.0, Br 1.0. Axial methyl = 7.6 kJ/mol (≈95:5 equatorial at 25 °C);
  axial tert-butyl = 22.8 kJ/mol (>99.9% equatorial).
- Ring-flip intermediates quoted in the lessons: half-chair ≈ 45 kJ/mol, twist-boat ≈ 23 kJ/mol
  above the chair; flip rate ≈ 10⁵ s⁻¹ at room temperature.
- **Verified 2026-11-30 against published sources:**
  - Butane/ethane increments (4.0, 6.0, 11, 3.8; totals 12, 16, 19 kJ/mol): Fundamentals of
    Organic Chemistry, ch. 18 (open.maricopa.edu/fundamentalsoforganicchemistry), JoVE 11709.
  - 1,3-diaxial values per H: OpenStax Organic Chemistry (McMurry), Table 4.1, §4.7
    (openstax.org/books/organic-chemistry/pages/4-7-conformations-of-monosubstituted-cyclohexanes).
  - Ring flip: Wikipedia "Ring flip" (half-chair 10.8 kcal/mol ≈ 45 kJ/mol, ~10⁵ s⁻¹; twist-boat
    5.5 kcal/mol ≈ 23 kJ/mol); KPU Organic Chemistry (≈ 45 kJ/mol).
  - Butane anti population: sources range ~60–80% (Roberts & Caserio via LibreTexts 63%;
    Wikipedia ~69%), so the lesson gives the range rather than one number.
  - Origin of ethane's barrier is debated (Pophristic & Goodman, Nature 2001, argue
    hyperconjugation); the lesson says so.
- The energy curve between textbook points is a schematic cosine series; the ring-flip path
  uses Cremer–Pople puckering coordinates (Q = 0.63 Å) and is illustrative, not computed.
- Checked in tests/conform.test.ts: the curve passes through the textbook values; the chair
  has C–C ≈ 1.53 Å and C–C–C ≈ 111°; axial bonds are parallel to the ring axis; a flip swaps
  axial/equatorial while keeping each face; equilibrium fractions.
- Explore (2026-11-30): torsion curves for propane, 2-methylbutane, 2,3- and 2,2-dimethylbutane
  are summed from the same four verified increments (propane's 14 kJ/mol barrier matches
  OpenStax §3.7). Substituted chairs: 1,3-diaxial values (OpenStax Table 4.1) plus a 3.8 kJ/mol
  gauche interaction for adjacent CH₃ groups (cis-1,2-dimethyl 11.4 kJ/mol in both chairs;
  trans-1,2 3.8 vs 15.2 — OpenStax §4.8 adaptations at ncstate.pressbooks.pub and LibreTexts
  4.08). Interactions without a textbook value (two axial groups 1,3 on one face; gauche
  between non-methyl neighbors) are shown as "not counted", never guessed.
- Practice cards (src/practice/conform.ts) use only the values above; answers are computed.
  Key-idea cards restate verified points (torsional vs steric strain, 1,3-diaxial = gauche
  butane per OpenStax §4.7, ring flip ≈ 10⁵ s⁻¹, cis-1,2-dimethyl chairs equal at 11.4 kJ/mol).
  Equilibrium percentages use K = e^(ΔE/RT) at 298 K (e.g. methyl 7.6 kJ/mol → 95.6%,
  which textbooks round to 95:5).

## Eliminations (`src/reactions/e2Geometry.ts`, `e1Geometry.ts`, `elimination.ts`)

Verified 2026-11-30:
- E2 needs the β-H and leaving group anti-periplanar; in cyclohexanes, trans-diaxial, which can
  override Zaitsev (OpenStax Organic Chemistry §11.8–11.9: menthyl vs neomenthyl chloride; the
  rate ratio is quoted as both ~200× and ~10× by different sources, so no number is given).
- 2-Bromobutane + ethoxide: mostly 2-butene, trans over cis (MSU Virtual Textbook; trans:cis ≈ 6:1
  there). The lessons say "mostly" rather than quoting numbers that vary between sources.
- Zaitsev vs Hofmann, 2-bromo-2-methylbutane: ~70% 2-methyl-2-butene with ethoxide; ~72–73%
  2-methyl-1-butene with tert-butoxide (KPU Organic Chemistry ch. 8; Master Organic Chemistry,
  citing Hughes & Ingold). Two sources agree.
- E1: rate = k[RX], same carbocation as SN1, usually a mixture; heat shifts toward elimination
  only modestly. t-BuBr in plain ethanol gives ~19% alkene (single source: Master Organic
  Chemistry), quoted in the Deeper text as an example.
- Decision rules for later parts: OpenStax/LibreTexts §11.12 (summary of reactivity).
- Animations: E2 starts exactly anti-periplanar and ends as planar trans-2-butene; E1's leaving
  H lines up with the empty p orbital; no atom clashes along either path (tests/elimination.test.ts).
- "Which mechanism?" guide (`src/reactions/decide.ts`): rules from OpenStax §11.12 / LibreTexts
  "A Summary of Reactivity", cross-checked with the Rose-Hulman SN1/SN2/E1/E2 table and Lumen
  (SUNY Potsdam) §8.6. Weak nucleophiles on methyl/1° give only a very slow SN2 (sources agree).
  The guide gives a main pathway and the usual competitor, never percentages.
- Correction (2026-11-30): tertiary + good nucleophile/weak base (I⁻, N₃⁻, RS⁻) → SN1 only, not
  SN1/E1 ("nucleophile only" reagents substitute; Pearson summary: 1° → SN2, 2° → SN2/SN1,
  3° → SN1). Heat does not turn these into E1 in the guide.
- E1/E2 practice (`src/practice/elim.ts`): "Which mechanism?" cards use only clear-cut cases
  (no weak reagents on methyl/1°/2°). Zaitsev cards apply the rule (more substituted alkene) to
  ethoxide reactions; the only bulky-base (Hofmann) card is 2-bromo-2-methylbutane, the example
  with numbers in two sources. Ring cards: E2 needs the leaving group axial; cis-1-bromo-4-tert-
  butylcyclohexane (Br axial) eliminates much faster than trans (Br equatorial, locked) — MSU
  Virtual Textbook and LibreTexts §11.9 (no rate ratio quoted for this pair, so none is given).

## Proteins practice cards (`src/practice/protein.ts`)

Checked 2026-12-16. Residue identities, chain lengths (α 141, β 146) and every side-chain card
are read from `4hhb.cif` by `tests/proteinPractice.test.ts`. Side-chain classes follow
Lehninger (see `src/protein/aminoAcids.ts`). Function and structure facts were checked against:

- LibreTexts, *Hemoglobin and Allosteric Regulation* (Roosevelt Univ. BCHM 355/455):
  two α + two β chains, one heme each; O₂ binds Fe²⁺, oxidized Fe³⁺ form = methemoglobin;
  sigmoidal Hb curve (cooperativity) vs hyperbolic myoglobin; deoxy = T, oxy = R, O₂ binding
  drives T → R; H⁺ (His146β–Asp94β salt bridge) and CO₂ (carbamate at the N-termini) stabilize T
  and lower O₂ affinity (Bohr effect); 2,3-BPG binds the central cavity between the β chains
  (His2, Lys82, His143) and is pushed out on oxygenation; proximal His bonds the iron, distal His
  sits on the far side of the heme without bonding it. Fetal Hb has higher O₂ affinity.
  https://bio.libretexts.org/Courses/Roosevelt_University/BCHM_355_455_Biochemistry_(Roosevelt_University)/02:_Unit_2_-_Enzymes/2.04:_Enzyme_Allostery/2.4.02:_Hemoglobin_and_Allosteric_Regulation
- LibreTexts, *Biochemistry Free and Easy* (Ahern & Rajagopal) §3.3: 2,3-BPG favors the T state;
  fetal hemoglobin binds 2,3-BPG poorly and so stays in the R state more (only source found for
  the "why" of fetal Hb's higher affinity; it is the standard textbook explanation).
- LibreTexts, *General Biology* (Boundless) §3.3C: levels of protein structure (primary to
  quaternary); α-helix is right-handed; hydrophobic side chains mostly inside; sickle cell =
  β-chain glutamate → valine.
- LibreTexts, *Fundamentals of Biochemistry* (Jakubowski & Flatt) §4.2: α-helix C=O(i)···H–N(i+4),
  3.6 residues per turn (5.4 Å pitch).
- LibreTexts, *The Structure of Proteins*: a peptide bond forms with loss of water.

Left out on purpose (no source found in this check): peptide-bond planarity / partial
double-bond character, and "Fe³⁺ cannot bind O₂". The distal histidine card says only that it
sits next to the O₂ site, not that it hydrogen-bonds O₂.

## Amino acids (`src/amino/`, `reference/amino-acids/`)

Downloaded 2026-12-16 from PubChem (PUG REST): the computed 3D conformer (SDF) and the title,
IUPAC name and isomeric SMILES of each of the 20 standard amino acids (`pubchem-names.csv`).
CIDs: Gly 750, Ala 5950, Val 6287, Leu 6106, Ile 6306, Met 6137, Pro 145742, Phe 6140,
Tyr 6057, Trp 6305, Ser 5951, Thr 6288, Cys 5862, Asn 6267, Gln 5961, Asp 5960, Glu 33032,
Lys 5962, Arg 6322, His 6274. All are the L forms; PubChem names them (2S), except cysteine
(2R, because sulfur outranks the carboxyl group), threonine (2S,3R) and isoleucine (2S,3S).
`tests/amino.test.ts` re-derives every one of these R/S labels from the 3D models.
`scripts/make-amino-acids.mjs` turns the SDFs into `src/amino/structures.ts`. The 3D shapes are
computed (not measured): labeled Illustrative.

pKa values (pK₁ α-COOH, pK₂ α-NH₃⁺, pK_R side chain): Voet & Voet, *Biochemistry*, Table 4-1,
citing Dawson, Elliott, Elliott & Jones, *Data for Biochemical Research*, 3rd ed. (Oxford, 1986).
Read from the table as posted at https://spdbv.unil.ch/TheMolecularLevel/Goodies/AATable.pdf.
Every pI on the site is calculated from these (average of the two pKa values on either side of
the neutral form, the standard textbook method), not copied.

Cross-check: a second table (Northern Kentucky Univ. CHE 311,
https://nku.edu/~russellk/courses/che311/aminoacids.htm, values like Lehninger/McMurry) gives
pIs within 0.3 of ours for all 20 (tested). Textbooks really do differ by a few tenths (for
example Phe pK₁ 2.20 here vs 1.83 there; His pK_R 6.04 vs 6.00); the page says so. That table
prints Trp pK₁ as 2.83, which looks like a typo for 2.38 (its own pI, 5.89, needs 2.38).

### Amino acids lessons (`src/amino/lessons.ts`)

Every pKa and pI quoted in the lessons is computed from `src/amino/data.ts` (above), and every
R/S label from the 3D models, so the lessons cannot drift from the data. Other claims, checked
2026-12-17 against LibreTexts:
- [A] Biochem Remix (Acevedo), 3.1 Amino Acids and Peptides:
  https://bio.libretexts.org/Workbench/Biochem_Remix_Acevedo/03%3A_Amino_Acids_Peptides_and_Proteins/3.01%3A_Amino_Acids_and_Peptides
- [B] Organic Chemistry (Morsch et al.), 26.3 Amino Acids, the Henderson–Hasselbalch Equation
  and Isoelectric Points:
  https://chem.libretexts.org/Bookshelves/Organic_Chemistry/Organic_Chemistry_(Morsch_et_al.)/26%3A_Biomolecules-_Amino_Acids_Peptides_and_Proteins/26.03%3A_Amino_Acids_the_Henderson-Hasselbalch_Equation_and_Isoelectric_Points
- [C] Fundamentals of Biochemistry (Jakubowski & Flatt), 4.2 Secondary Structure and Loops:
  https://bio.libretexts.org/Bookshelves/Biochemistry/Fundamentals_of_Biochemistry_(Jakubowski_and_Flatt)/01:_Unit_I-_Structure_and_Catalysis/04:_The_Three-Dimensional_Structure_of_Proteins/4.02:_Secondary_Structure_and_Loops

| Claim | Source |
| --- | --- |
| Proteins use L amino acids; glycine is the only achiral one | [A] |
| D/L and R/S are separate systems; L-Cys is R, the other chiral L amino acids S | [A], and PubChem names |
| Proline's side chain closes a ring onto the backbone N; proline is rare in α-helices | [A], [C] |
| Proline's N in a peptide has no H to donate | [C] (read only in a summary of the page) |
| Two cysteines can form a disulfide bond | [A] (summary) |
| Zero net charge at the pI; molecules at their pI don't move in electrophoresis | [B] |
| pI = average of the two pKa values flanking the neutral form (Asp: pK₁, pK_R; Arg/Lys: pK₂, pK_R) | [B] |
| Amino acids are zwitterions near neutral pH | [B] |
| His side-chain pKa near physiological pH, so it works as an acid/base in enzymes | [A], [B] |
| Methionine counts as nonpolar; Tyr and Trp are more polar than Phe (Kyte–Doolittle) | [A] |
| Glycine is flexible and common in turns | [C] (summary) |
| Side-chain pKa values shift inside proteins | [A] (summary) |

Left out because no source above supported it: "proteins are least soluble at their pI", the
280 nm absorbance of Tyr/Trp, and leucine's share of all residues. Family names and grouping
(Cys with polar, Tyr with aromatic) follow Lehninger, as on the Proteins page.

### Amino acids practice cards (`src/practice/amino.ts`)

Answers are calculated, not typed: families from the Lehninger grouping, codes and names from
`src/protein/aminoAcids.ts`, charges and pIs from the pKa table above, R/S from the 3D models.
Charge cards only use pHs at least one unit from every pKa, so the major form is clear-cut.
Side-chain descriptions are checked against the 3D models' heavy atoms
(`tests/aminoPractice.test.ts`). Fact cards use only the claims in the table above. Note: among
ALL side chains, cysteine's pKa (8.37) is closer to 7.4 than histidine's (6.04); the His card
asks only about basic side chains, and the test checks this.

## Acids and bases (`src/acids/`, `reference/acids/`)

3D shapes: PubChem computed conformers, downloaded 2026-12-17 (`*.sdf`, names in
`pubchem-names.csv`). CIDs: HCl 313, HBr 260, HI 24841, HF 14917, acetic 176, formic 284,
chloroacetic 300, dichloroacetic 6597, trichloroacetic 6421, HCN 768, ammonium 223, ethanol 702,
water 962, methane 297, ammonia 222. `scripts/make-acids.mjs` writes `src/acids/structures.ts` and
marks the H that leaves. Computed shapes: labeled Illustrative.

pKa at 25 °C, primary source: Harvey, *Analytical Chemistry 2.1*, Appendix 16.11 (values from
Martell & Smith, *Critical Stability Constants*):
https://chem.libretexts.org/Bookshelves/Analytical_Chemistry/Analytical_Chemistry_2.1_(Harvey)/16:_Appendix/16.11:__Acid_Dissociation_Constants
HF 3.17, acetic 4.757, formic 3.745, chloroacetic 2.865, dichloroacetic 1.30, trichloroacetic 0.66
(measured at ionic strength 0.1 M), HCN 9.21, NH₄⁺ 9.244.

Cross-checks:
- CRC Handbook (84th ed.) table on LibreTexts, E1:
  https://chem.libretexts.org/Bookshelves/Ancillary_Materials/Reference/Reference_Tables/Equilibrium_Constants/E1:_Acid_Dissociation_Constants_at_25C
  HF 3.20, acetic 4.756, formic 3.75, chloroacetic 2.87, dichloroacetic 1.35, trichloroacetic 0.66, HCN 9.21.
- OpenStax *Chemistry 2e* Appendix H (Ka only):
  https://openstax.org/books/chemistry-2e/pages/h-ionization-constants-of-weak-acids
  HF 6.4 × 10⁻⁴, acetic 1.8 × 10⁻⁵, formic 1.8 × 10⁻⁴, HCN 4.9 × 10⁻¹⁰ (pKa 9.31; differs by 0.1).
  NH₄⁺ Ka 5.6 × 10⁻¹⁰ in OpenStax 14.3 (pKa 9.25).
- Single-source numbers: dichloroacetic differs between the two tables (1.30 vs 1.35); NH₄⁺ only in
  Harvey plus an OpenStax worked answer. Ethanol: "about 16" (LibreTexts organic chemistry, e.g.
  Morsch et al. 20.2; some LibreTexts pages say about 17), so the page says "about 16".
- Strong acids (HCl, HBr, HI) get no pKa: they ionize completely in water (water "levels" them,
  OpenStax 14.3), and published estimates disagree widely.

pH of each solution is calculated from the pKa (charge balance including water, Kw = 1.0 × 10⁻¹⁴ at
25 °C), checked in `tests/acids.test.ts` (0.10 M acetic acid: pH 2.88, about 1.3% ionized).

Claims (checked 2026-12-17):
| Claim | Source |
| --- | --- |
| pH = −log[H₃O⁺]; pH + pOH = 14.00 and neutral pH 7 at 25 °C | OpenStax 14.2 https://openstax.org/books/chemistry-2e/pages/14-2-ph-and-poh |
| HCl, HBr, HI are strong; HF is weak | OpenStax 14.3 https://openstax.org/books/chemistry-2e/pages/14-3-relative-strengths-of-acids-and-bases |
| The stronger the acid, the weaker its conjugate base | OpenStax 14.3 |
| Down a group, H–X bonds weaken and acid strength rises: HF < HCl < HBr < HI | OpenStax 14.3 (bond lengths also from the 3D models, tested) |
| Across a row, acid strength rises with electronegativity: CH₄ < NH₃ < H₂O < HF | OpenStax 14.3 |
| Diluting a weak acid raises the share that ionizes | OpenStax 14.3 (also follows from the math, tested) |
| Water levels strong acids | OpenStax 14.3 |
| Cl substituents strengthen carboxylic acids by induction; chloro < dichloro < trichloro | Morsch et al. 20.4 https://chem.libretexts.org/Bookshelves/Organic_Chemistry/Organic_Chemistry_(Morsch_et_al.)/20:_Carboxylic_Acids_and_Nitriles/20.04:_Substituent_Effects_on_Acidity |
| Carboxylic acids beat alcohols because the carboxylate's charge is shared over two O (resonance) | LibreTexts organic chemistry (Morsch et al. 20.2 and Wade 21.2), read via search extracts only |
| An acid donates H⁺, a base accepts it (Brønsted–Lowry); a conjugate pair differs by one H⁺ | OpenStax 14.1 https://openstax.org/books/chemistry-2e/pages/14-1-bronsted-lowry-acids-and-bases |
| Ka × Kb = Kw for a conjugate pair | OpenStax 14.3 |
| 0.100 M acetic acid is about 1.3% ionized | OpenStax 14.3 (a check answer); matches our calculation (tested) |
| Kw changes with temperature, so neutral is pH 7 only at 25 °C | OpenStax 14.2 |
| The inductive effect fades with distance along the chain | Morsch et al. 20.4 |
