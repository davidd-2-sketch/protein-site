/*
  AminoScene.ts — the 3D view for the Amino acids page.

  Shows one amino acid (ball and stick) in the protonation state for the chosen pH, standing
  the textbook way: amino group on the left, carboxyl on the right, side chain pointing up.
  Optional extras:
    • a soft glow around the side chain, in its family's color;
    • a glow on the α-carbon;
    • HTML labels (drawn by AminoLabels.tsx): + and − charges, element symbols, R/S, and names
      for the backbone parts.
  Changing pH only adds or removes hydrogens, so the molecule never jumps.
  Built on Stage3D, so it only redraws when something changes.
*/
import * as THREE from 'three'
import { MolMeshes, frameRotation } from '../stereo/StereoScene'
import { descriptor } from '../stereo/cip'
import { Stage3D } from '../three/Stage3D'
import { elementStyle } from '../three/elements'
import { glossy, sphereGeometry, type GlossyMaterial } from '../three/quality3d'
import type { AminoForm } from './forms'

export const FAMILY_COLOR: Record<string, string> = {
  nonpolar: '#ffb35c',
  aromatic: '#c39bff',
  polar: '#5fd3a1',
  acidic: '#ff6b7a',
  basic: '#5ea8ff',
}
const CA_GLOW = '#6fe3ff'
const radiusOf = (el: string) => 0.15 + 0.19 * elementStyle(el).covalentRadius

export interface AminoView {
  form: AminoForm
  /** A new key turns the molecule back to its standard pose (e.g. a different amino acid). */
  poseKey: string
  family: string
  sideGlow?: boolean
  caGlow?: boolean
  /** Which labels to show. */
  charges?: boolean
  elements?: boolean
  rs?: boolean
  parts?: boolean
}

export interface AminoLabel {
  key: string
  text: string
  kind: 'plus' | 'minus' | 'element' | 'rs' | 'part'
  pos: THREE.Vector3
}

export class AminoScene {
  readonly stage: Stage3D
  private root = new THREE.Group()
  private mol: MolMeshes | null = null
  private glow = new THREE.Group()
  private sphere = sphereGeometry(1, 1)
  private cyl = new THREE.CylinderGeometry(1, 1, 1, 18)
  private mats = new Map<string, GlossyMaterial>()
  private bondMat: GlossyMaterial
  private glowMats = new Map<string, THREE.MeshBasicMaterial>()
  private view: AminoView | null = null
  private poseKey = ''
  private pos: THREE.Vector3[] = []
  private radius = 4

  constructor(container: HTMLElement) {
    this.stage = new Stage3D(container, 'amino')
    this.stage.scene.add(this.root)
    this.root.add(this.glow)
    this.bondMat = glossy({ color: '#c8cde6', roughness: 0.35, clearcoat: 0.4 })
  }

  private mat(el: string) {
    let m = this.mats.get(el)
    if (!m) {
      m = glossy({ color: elementStyle(el).color, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.18 })
      this.mats.set(el, m)
    }
    return m
  }

  private glowMat(color: string) {
    let m = this.glowMats.get(color)
    if (!m) {
      m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.2, depthWrite: false })
      this.glowMats.set(color, m)
    }
    return m
  }

  setView(v: AminoView) {
    const f = v.form
    // The standard pose: Cα at the origin, side chain up, amino group left, carboxyl right.
    const raw = f.mol.atoms.map((a) => new THREE.Vector3(...a.pos))
    const ca = raw[f.ca].clone()
    const sideHeavy = f.side.filter((i) => f.mol.atoms[i].el !== 'H')
    const sideAtoms = sideHeavy.length ? sideHeavy : f.side
    const sideCenter = sideAtoms.reduce((s, i) => s.add(raw[i]), new THREE.Vector3()).multiplyScalar(1 / sideAtoms.length)
    const q = frameRotation(sideCenter.clone().sub(ca), raw[f.c].clone().sub(raw[f.n]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0))
    this.pos = raw.map((p) => p.clone().sub(ca).applyQuaternion(q))
    // Lift the middle of the molecule to the center of the view.
    const box = new THREE.Box3().setFromPoints(this.pos)
    const mid = box.getCenter(new THREE.Vector3())
    this.pos.forEach((p) => p.sub(mid))

    if (this.mol) this.root.remove(this.mol.group)
    this.mol = new MolMeshes(f.mol, (el) => this.mat(el), this.bondMat, this.sphere, this.cyl)
    this.mol.place(this.pos)
    this.root.add(this.mol.group)

    // Glows.
    this.glow.clear()
    if (v.sideGlow)
      for (const i of f.side) {
        const m = new THREE.Mesh(this.sphere, this.glowMat(FAMILY_COLOR[v.family] ?? '#dfe3ff'))
        m.position.copy(this.pos[i])
        m.scale.setScalar(radiusOf(f.mol.atoms[i].el) + (f.mol.atoms[i].el === 'H' ? 0.18 : 0.32))
        this.glow.add(m)
      }
    if (v.caGlow) {
      const m = new THREE.Mesh(this.sphere, this.glowMat(CA_GLOW))
      m.position.copy(this.pos[f.ca])
      m.scale.setScalar(0.62)
      this.glow.add(m)
    }

    this.view = v
    if (v.poseKey !== this.poseKey) {
      this.poseKey = v.poseKey
      this.radius = Math.max(...this.pos.map((p) => p.length())) + 0.6
      this.resetView()
    }
    this.stage.requestRender()
  }

  /** Labels for AminoLabels.tsx, in world coordinates. */
  labels(): AminoLabel[] {
    const v = this.view
    if (!v) return []
    const f = v.form
    const out: AminoLabel[] = []
    const outward = (i: number, dist: number) => {
      const p = this.pos[i]
      const d = p.clone().normalize()
      return p.clone().addScaledVector(d.lengthSq() ? d : new THREE.Vector3(0, 1, 0), dist)
    }
    if (v.elements)
      f.mol.atoms.forEach((a, i) => {
        if (a.el !== 'C' && a.el !== 'H') out.push({ key: `el${i}`, text: a.el, kind: 'element', pos: this.pos[i] })
      })
    if (v.charges) for (const c of f.charges) out.push({ key: `q${c.atom}`, text: c.sign > 0 ? '+' : '−', kind: c.sign > 0 ? 'plus' : 'minus', pos: outward(c.atom, 0.6) })
    if (v.rs) {
      const d = descriptor(f.mol, f.ca)
      if (d) out.push({ key: 'rs', text: d, kind: 'rs', pos: this.pos[f.ca].clone().add(new THREE.Vector3(0, -0.75, 0.3)) })
    }
    if (v.parts) {
      out.push({ key: 'p-n', text: 'Amino group', kind: 'part', pos: this.pos[f.n].clone().add(new THREE.Vector3(-0.4, -0.7, 0)) })
      out.push({ key: 'p-c', text: 'Carboxyl group', kind: 'part', pos: this.pos[f.c].clone().add(new THREE.Vector3(0.5, -0.8, 0)) })
      out.push({ key: 'p-ca', text: 'α-carbon', kind: 'part', pos: this.pos[f.ca].clone().add(new THREE.Vector3(0.75, 0.15, 0.4)) })
      const top = f.side.reduce((best, i) => (this.pos[i].y > this.pos[best].y ? i : best), f.side[0])
      if (top !== undefined) out.push({ key: 'p-r', text: 'Side chain (R)', kind: 'part', pos: this.pos[top].clone().add(new THREE.Vector3(0, 0.65, 0)) })
    }
    return out
  }

  /** Which atom is under this point of the canvas (CSS pixels), if any. */
  pick(x: number, y: number): number | null {
    if (!this.mol) return null
    const el = this.stage.renderer.domElement
    const ndc = new THREE.Vector2((x / el.clientWidth) * 2 - 1, -(y / el.clientHeight) * 2 + 1)
    const ray = new THREE.Raycaster()
    ray.setFromCamera(ndc, this.stage.camera)
    const hit = ray.intersectObjects(this.mol.atoms, false)[0]
    return hit ? this.mol.atoms.indexOf(hit.object as THREE.Mesh) : null
  }

  resetView() {
    this.stage.lookFrom(new THREE.Vector3(0.15, 0.12, 1), this.radius)
  }

  dispose() {
    this.mats.forEach((m) => m.dispose())
    this.glowMats.forEach((m) => m.dispose())
    this.bondMat.dispose()
    this.stage.dispose()
  }
}
