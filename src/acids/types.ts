/* types.ts — the shape of the generated 3D data for the Acids and bases page. */
import type { SMolecule } from '../stereo/smiles'

export interface AcidModel extends SMolecule {
  id: string
  cid: number
  /** The hydrogen that leaves when the molecule acts as an acid. */
  h: number
  /** The atom that hydrogen is bonded to: it keeps the electrons. */
  site: number
  /** Atoms that share the − charge once the H⁺ is gone (both O of a carboxylate; else just `site`). */
  share: number[]
}
