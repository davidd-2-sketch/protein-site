/*
  AcidScene.ts — the 3D view for the Acids and bases page.

  Shows one to four molecules side by side, each either as the ACID (the hydrogen it gives away
  glowing gold) or as its CONJUGATE BASE (that H gone, the − charge marked; where two oxygens
  share the charge, both glow and one − sits between them). Each molecule stands with its
  leaving H pointing up, so comparisons line up. Labels are drawn by AcidLabels.tsx.
  Built on Stage3D, so it only redraws when something changes.
*/
import * as THREE from 'three'
import { MolMeshes, frameRotation } from '../stereo/StereoScene'
import type { SMolecule } from '../stereo/smiles'
import { Stage3D } from '../three/Stage3D'
import { elementStyle } from '../three/elements'
import { glossy, sphereGeometry, type GlossyMaterial } from '../three/quality3d'
import { formulaOf, modelById } from './data'
import type { AcidModel } from './types'

export type AcidForm = 'acid' | 'base'
export interface ShownMolecule {
  id: string
  form: AcidForm
}
export interface AcidLabel {
  key: string
  text: string
  kind: 'name' | 'plus' | 'minus' | 'hplus'
  pos: THREE.Vector3
}

const H_GLOW = '#ffd27a'
const MINUS_GLOW = '#ff6b7a'
const radiusOf = (el: string) => 0.15 + 0.19 * elementStyle(el).covalentRadius

/** The molecule without its leaving H, with old → new atom indices. */
export function baseOf(m: AcidModel): { mol: SMolecule; map: (i: number) => number } {
  const map = (i: number) => (i < m.h ? i : i - 1)
  return {
    mol: {
      atoms: m.atoms.filter((_, i) => i !== m.h),
      bonds: m.bonds.filter(([a, b]) => a !== m.h && b !== m.h).map(([a, b, o]) => [map(a), map(b), o] as [number, number, number]),
    },
    map,
  }
}

interface Placed {
  shown: ShownMolecule
  model: AcidModel
  mol: SMolecule
  pos: THREE.Vector3[]
  /** Index in `mol` of the leaving H (acid form) or -1. */
  h: number
  share: number[]
  site: number
  low: number
}

export class AcidScene {
  readonly stage: Stage3D
  private root = new THREE.Group()
  private sphere = sphereGeometry(1, 1)
  private cyl = new THREE.CylinderGeometry(1, 1, 1, 18)
  private mats = new Map<string, GlossyMaterial>()
  private bondMat: GlossyMaterial
  private glowMats = new Map<string, THREE.MeshBasicMaterial>()
  private placed: Placed[] = []
  private meshes: MolMeshes[] = []
  private poseKey = ''
  private radius = 3
  private names = true
  private markH = true

  constructor(container: HTMLElement) {
    this.stage = new Stage3D(container, 'acids')
    this.stage.scene.add(this.root)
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
      // Additive: the glow brightens what is behind it, like light, instead of tinting it dark.
      m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending })
      this.glowMats.set(color, m)
    }
    return m
  }

  /** Show these molecules. A new set of ids re-frames the camera; switching acid ↔ base does not. */
  setView(list: ShownMolecule[], opts: { names?: boolean; markH?: boolean } = {}) {
    this.names = opts.names ?? list.length > 1
    this.markH = opts.markH ?? true
    this.root.clear()
    this.meshes = []
    this.placed = []
    let x = 0
    const gap = 1.4
    for (const shown of list) {
      const model = modelById(shown.id)
      // Pose: leaving H straight up, the rest of the molecule spread left-right.
      const raw = model.atoms.map((a) => new THREE.Vector3(...a.pos))
      const site = raw[model.site]
      const up = raw[model.h].clone().sub(site)
      const rest = raw.filter((_, i) => i !== model.h && i !== model.site)
      const center = rest.length ? rest.reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / rest.length) : site.clone().add(new THREE.Vector3(1, 0, 0))
      let side = center.clone().sub(site)
      if (side.clone().cross(up).lengthSq() < 1e-6) side = new THREE.Vector3(up.y, -up.x, 0.3)
      const q = frameRotation(up, side, new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0))
      let pos = raw.map((p) => p.clone().sub(site).applyQuaternion(q))
      const isBase = shown.form === 'base'
      const { mol, map } = isBase ? baseOf(model) : { mol: model as SMolecule, map: (i: number) => i }
      if (isBase) pos = pos.filter((_, i) => i !== model.h)
      // Lay molecules out left to right, centered on their own middle.
      const box = new THREE.Box3().setFromPoints(pos)
      const mid = box.getCenter(new THREE.Vector3())
      const width = box.max.x - box.min.x
      const shift = new THREE.Vector3(x + width / 2 - mid.x, -mid.y, -mid.z)
      pos.forEach((p) => p.add(shift))
      x += width + gap
      this.placed.push({ shown, model, mol, pos, h: isBase ? -1 : model.h, share: model.share.map(map), site: map(model.site), low: box.min.y - mid.y })
    }
    // Center the whole row.
    const total = x - gap
    for (const p of this.placed) p.pos.forEach((v) => (v.x -= total / 2))

    for (const p of this.placed) {
      const mm = new MolMeshes(p.mol, (el) => this.mat(el), this.bondMat, this.sphere, this.cyl)
      mm.place(p.pos)
      this.root.add(mm.group)
      this.meshes.push(mm)
      const glow = (i: number, color: string, extra: number) => {
        const g = new THREE.Mesh(this.sphere, this.glowMat(color))
        g.position.copy(p.pos[i])
        g.scale.setScalar(radiusOf(p.mol.atoms[i].el) + extra)
        this.root.add(g)
      }
      if (p.h >= 0) {
        if (this.markH) glow(p.h, H_GLOW, 0.3)
      } else for (const i of p.share) glow(i, MINUS_GLOW, 0.32)
    }

    const key = list.map((m) => m.id).join('|')
    if (key !== this.poseKey) {
      this.poseKey = key
      const all = this.placed.flatMap((p) => p.pos)
      this.radius = Math.max(2.2, ...all.map((v) => v.length())) + 0.9
      this.resetView()
    }
    this.stage.requestRender()
  }

  labels(): AcidLabel[] {
    const out: AcidLabel[] = []
    this.placed.forEach((p, k) => {
      const centroid = p.pos.reduce((s, v) => s.add(v), new THREE.Vector3()).multiplyScalar(1 / p.pos.length)
      if (this.names) out.push({ key: `n${k}`, text: formulaOf(p.shown.id, p.shown.form), kind: 'name', pos: new THREE.Vector3(centroid.x, p.low - 0.9, 0) })
      if (p.shown.id === 'ammonium' && p.shown.form === 'acid') out.push({ key: `q${k}`, text: '+', kind: 'plus', pos: p.pos[p.site].clone().add(new THREE.Vector3(0.55, -0.55, 0.3)) })
      if (p.shown.form === 'base' && p.shown.id !== 'ammonium') {
        const c = p.share.reduce((s, i) => s.add(p.pos[i]), new THREE.Vector3()).multiplyScalar(1 / p.share.length)
        const out1 = c.clone().sub(centroid)
        if (out1.lengthSq() < 1e-6) out1.set(0, 1, 0)
        out.push({ key: `q${k}`, text: '−', kind: 'minus', pos: c.clone().addScaledVector(out1.normalize(), 0.75) })
      }
      if (p.h >= 0 && this.markH) out.push({ key: `h${k}`, text: 'H⁺', kind: 'hplus', pos: p.pos[p.h].clone().add(new THREE.Vector3(0, 0.6, 0)) })
    })
    return out
  }

  /** Which molecule and atom is under this point of the canvas (CSS pixels): is it the leaving H? */
  pick(x: number, y: number): { molecule: number; atom: number; leavingH: boolean; el: string } | null {
    const el = this.stage.renderer.domElement
    const ndc = new THREE.Vector2((x / el.clientWidth) * 2 - 1, -(y / el.clientHeight) * 2 + 1)
    const ray = new THREE.Raycaster()
    ray.setFromCamera(ndc, this.stage.camera)
    const hit = ray.intersectObjects(this.meshes.flatMap((m) => m.atoms), false)[0]
    if (!hit) return null
    for (let k = 0; k < this.meshes.length; k++) {
      const atom = this.meshes[k].atoms.indexOf(hit.object as THREE.Mesh)
      if (atom >= 0) return { molecule: k, atom, leavingH: atom === this.placed[k].h, el: this.placed[k].mol.atoms[atom].el }
    }
    return null
  }

  resetView() {
    this.stage.lookFrom(new THREE.Vector3(0.1, 0.15, 1), this.radius)
  }

  dispose() {
    this.mats.forEach((m) => m.dispose())
    this.glowMats.forEach((m) => m.dispose())
    this.bondMat.dispose()
    this.stage.dispose()
  }
}
