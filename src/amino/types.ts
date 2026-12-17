/* types.ts — the shape of one amino acid's 3D model (see structures.ts and the script that makes it). */
import type { AtomRecord, BondRecord } from '../three/types'

export type Vec3 = [number, number, number]

export interface AminoModel {
  three: string
  /** PubChem compound ID the coordinates come from. */
  cid: number
  atoms: AtomRecord[]
  bonds: BondRecord[]
  n: number
  ca: number
  c: number
  o: number
  oxt: number
  hxt: number
  side: number[]
  nAddH: Vec3
  site: { atom: number; kind: 'acid'; h: number } | { atom: number; kind: 'base'; addH: Vec3 } | null
}
