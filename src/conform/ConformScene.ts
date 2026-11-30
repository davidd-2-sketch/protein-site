/*
  ConformScene.ts — the 3D view for the Conformations page.

  Two kinds of model:
    • CHAINS (ethane, butane): one C–C bond turns to any dihedral angle φ. The camera can look
      from the side, or straight down the bond (the Newman view). A "sweep" turns it slowly
      all the way around.
    • CYCLOHEXANE (with optional substituents): a chair that can flip to the other chair along
      a smooth illustrative path (see chair.ts). Hydrogens can be colored by where they started
      (axial or equatorial), so students see them trade places; 1,3-diaxial contacts can be drawn.

  Declarative like the other scenes: setView() says what to show; changes animate.
  Built on Stage3D (draws only while something moves) and the shared ball-and-stick meshes.
*/
import * as THREE from 'three'
import { Stage3D } from '../three/Stage3D'
import { glossy, sphereGeometry, type GlossyMaterial } from '../three/quality3d'
import { elementStyle } from '../three/elements'
import { MolMeshes, frameRotation } from '../stereo/StereoScene'
import { fromSmiles, type SMolecule, type Vec3 } from '../stereo/smiles'
import { neighborsOf } from '../stereo/cip'
import { isAxial, ringCarbons, slots, v3 } from './chair'
import type { Chain } from './energy'

export type RingGroup = 'H' | 'CH3' | 'tBu' | 'OH' | 'Cl' | 'Br' | 'Et' | 'iPr'
export interface Sub {
  /** Ring carbon 0–5 (C1 is 0). */
  at: number
  face: 'up' | 'down'
  group: RingGroup
}

export type ConformView =
  | { kind: 'chain'; chain: Chain; phi: number; camera: 'side' | 'newman'; sweep?: boolean }
  | { kind: 'ring'; subs: Sub[]; flipped: boolean; color?: boolean; diaxial?: boolean }

const AX = '#6fe3ff'
const EQ = '#ffd27a'
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const V = (p: Vec3) => new THREE.Vector3(p[0], p[1], p[2])

/* ---------------------------------------------------------------- chains */
const CHAINS: Record<Chain, { smiles: string; front: number; back: number; ref: [number, number, number, number] | null }> = {
  ethane: { smiles: 'CC', front: 0, back: 1, ref: null },
  butane: { smiles: 'CCCC', front: 1, back: 2, ref: [0, 1, 2, 3] },
}

function dihedralDeg(p: Vec3[], a: number, b: number, c: number, d: number) {
  const b1 = v3.sub(p[b], p[a])
  const b2 = v3.sub(p[c], p[b])
  const b3 = v3.sub(p[d], p[c])
  const n1 = v3.cross(b1, b2)
  const n2 = v3.cross(b2, b3)
  const m1 = v3.cross(n1, v3.norm(b2))
  return (Math.atan2(v3.dot(m1, n2), v3.dot(n1, n2)) * 180) / Math.PI
}

function rotateAbout(p: Vec3, origin: Vec3, axis: Vec3, ang: number): Vec3 {
  const v = v3.sub(p, origin)
  const c = Math.cos(ang)
  const s = Math.sin(ang)
  const r = v3.add(v3.add(v3.mul(v, c), v3.mul(v3.cross(axis, v), s)), v3.mul(axis, v3.dot(axis, v) * (1 - c)))
  return v3.add(origin, r)
}

/** The chain's atoms with the C–C bond turned to dihedral φ (degrees). */
export function chainPositions(chain: Chain, model: SMolecule, phi: number): Vec3[] {
  const c = CHAINS[chain]
  const pos = model.atoms.map((a) => a.pos)
  const ref = c.ref ?? [neighborsOf(model, c.front).find((k) => k !== c.back)!, c.front, c.back, neighborsOf(model, c.back).find((k) => k !== c.front)!]
  const now = dihedralDeg(pos, ...ref)
  const axis = v3.norm(v3.sub(pos[c.back], pos[c.front]))
  // Everything on the back carbon's side turns.
  const side = new Set([c.back])
  const stack = [c.back]
  while (stack.length) {
    const i = stack.pop()!
    for (const k of neighborsOf(model, i)) {
      if (k === c.front || side.has(k)) continue
      side.add(k)
      stack.push(k)
    }
  }
  // Turning the back carbon's groups by +θ about front→back lowers the dihedral by θ.
  const ang = (-(phi - now) * Math.PI) / 180
  return pos.map((p, i) => (side.has(i) && i !== c.back ? rotateAbout(p, pos[c.back], axis, ang) : p))
}

/** The reference dihedral atoms for a chain (CH₃–C–C–CH₃ for butane, H–C–C–H for ethane). */
export function chainRef(chain: Chain, model: SMolecule) {
  const c = CHAINS[chain]
  return c.ref ?? ([neighborsOf(model, c.front).find((k) => k !== c.back)!, c.front, c.back, neighborsOf(model, c.back).find((k) => k !== c.front)!] as [number, number, number, number])
}

export const chainModel = (chain: Chain) => fromSmiles(CHAINS[chain].smiles)
export const chainAxis = (chain: Chain) => CHAINS[chain]

/* ---------------------------------------------------------------- rings */
interface RingAtom {
  el: string
  /** How to place it: a ring carbon, or a child of another atom. */
  role: { kind: 'ring'; j: number } | { kind: 'slot'; j: number; face: 'up' | 'down'; len: number } | { kind: 'child'; parent: number; grand: number; k: number; len: number }
  /** For hydrogens on ring carbons: where it started (for coloring). */
  start?: 'axial' | 'equatorial'
  /** The substituent this atom belongs to (index in subs), if any. */
  sub?: number
}

const LEN: Record<string, number> = { 'C-H': 1.09, 'C-C': 1.53, 'C-O': 1.43, 'O-H': 0.96, 'C-Cl': 1.77, 'C-Br': 1.94 }

/** The ring model's atoms and bonds (positions come from ringPositions). */
export function ringTopology(subs: Sub[]) {
  const atoms: RingAtom[] = []
  const bonds: [number, number, number][] = []
  for (let j = 0; j < 6; j++) atoms.push({ el: 'C', role: { kind: 'ring', j } })
  for (let j = 0; j < 6; j++) bonds.push([j, (j + 1) % 6, 1])
  const chair = ringCarbons(0)
  const addChild = (parent: number, grand: number, k: number, el: string, sub: number) => {
    const len = LEN[`${atoms[parent].el}-${el}`] ?? 1.5
    atoms.push({ el, role: { kind: 'child', parent, grand, k, len }, sub })
    bonds.push([parent, atoms.length - 1, 1])
    return atoms.length - 1
  }
  const methyl = (parent: number, grand: number, k: number, sub: number) => {
    const c = addChild(parent, grand, k, 'C', sub)
    for (let h = 0; h < 3; h++) addChild(c, parent, h, 'H', sub)
  }
  for (let j = 0; j < 6; j++)
    for (const face of ['up', 'down'] as const) {
      const si = subs.findIndex((s) => s.at === j && s.face === face)
      const g = si >= 0 ? subs[si].group : 'H'
      const heavy = g === 'H' ? 'H' : g === 'OH' ? 'O' : g === 'Cl' ? 'Cl' : g === 'Br' ? 'Br' : 'C'
      atoms.push({
        el: heavy,
        role: { kind: 'slot', j, face, len: LEN[`C-${heavy}`] ?? 1.53 },
        start: g === 'H' ? (isAxial(chair, j, face) ? 'axial' : 'equatorial') : undefined,
        sub: si >= 0 ? si : undefined,
      })
      const a = atoms.length - 1
      bonds.push([j, a, 1])
      if (g === 'CH3') for (let h = 0; h < 3; h++) addChild(a, j, h, 'H', si)
      if (g === 'OH') addChild(a, j, 0, 'H', si)
      if (g === 'tBu') for (let k = 0; k < 3; k++) methyl(a, j, k, si)
      if (g === 'Et') {
        methyl(a, j, 0, si)
        for (let h = 1; h < 3; h++) addChild(a, j, h, 'H', si)
      }
      if (g === 'iPr') {
        methyl(a, j, 0, si)
        methyl(a, j, 1, si)
        addChild(a, j, 2, 'H', si)
      }
    }
  return { atoms, bonds }
}

/** Positions of every ring-model atom at puckering angle θ (degrees). */
export function ringPositions(top: ReturnType<typeof ringTopology>, thetaDeg: number): Vec3[] {
  const ring = ringCarbons(thetaDeg)
  const pos: Vec3[] = []
  const c = -1 / 3
  const s = Math.sqrt(1 - c * c)
  top.atoms.forEach((a, i) => {
    const r = a.role
    if (r.kind === 'ring') pos[i] = ring[r.j]
    else if (r.kind === 'slot') {
      const [up, down] = slots(ring, r.j)
      pos[i] = v3.add(ring[r.j], v3.mul(r.face === 'up' ? up : down, r.len))
    } else {
      // Three tetrahedral children around the parent's bond, staggered against the grandparent.
      const p = pos[r.parent]
      const back = v3.norm(v3.sub(pos[r.grand], p))
      // Reference: away from the ring's center, perpendicular to the bond.
      let ref = v3.sub(p, [0, 0, p[2]] as Vec3)
      ref = v3.sub(ref, v3.mul(back, v3.dot(ref, back)))
      if (Math.hypot(...ref) < 1e-3) ref = v3.cross(back, [1, 0, 0])
      ref = v3.norm(ref)
      const side = v3.cross(back, ref)
      const ang = (2 * Math.PI * r.k) / 3
      const dir = v3.add(v3.mul(back, c), v3.mul(v3.add(v3.mul(ref, Math.cos(ang)), v3.mul(side, Math.sin(ang))), s))
      pos[i] = v3.add(p, v3.mul(dir, r.len))
    }
  })
  return pos
}

/* ---------------------------------------------------------------- the scene */
class Tween {
  value: number
  from: number
  to: number
  t = 1
  constructor(v: number) {
    this.value = this.from = this.to = v
  }
  set(to: number, instant = false) {
    if (instant) {
      this.value = this.from = this.to = to
      this.t = 1
      return
    }
    if (to === this.to) return
    this.from = this.value
    this.to = to
    this.t = 0
  }
  step(dt: number, seconds: number) {
    if (this.t >= 1) return false
    this.t = Math.min(1, this.t + dt / seconds)
    this.value = this.from + (this.to - this.from) * ease(this.t)
    return true
  }
}

export class ConformScene {
  readonly stage: Stage3D
  private root = new THREE.Group()
  private mesh: MolMeshes | null = null
  private mats = new Map<string, GlossyMaterial>()
  private bondMat: GlossyMaterial
  private axMat: GlossyMaterial
  private eqMat: GlossyMaterial
  private sphere = sphereGeometry(1, 1)
  private cyl = new THREE.CylinderGeometry(1, 1, 1, 18)
  private view: ConformView | null = null
  private key = ''
  private chainModel: SMolecule | null = null
  private ring: ReturnType<typeof ringTopology> | null = null
  private phi = new Tween(180)
  private theta = new Tween(0)
  private qFrom = new THREE.Quaternion()
  private qTo = new THREE.Quaternion()
  private qT = new Tween(1)
  private lines = new THREE.Group()
  private lineMat = new THREE.LineDashedMaterial({ color: '#ff9db1', dashSize: 0.12, gapSize: 0.09, transparent: true, opacity: 0 })
  private diaxialK = new Tween(0)

  constructor(container: HTMLElement) {
    this.stage = new Stage3D(container, 'conform')
    this.stage.scene.add(this.root)
    this.root.add(this.lines)
    this.bondMat = glossy({ color: '#c8cde6', roughness: 0.35, clearcoat: 0.4 })
    this.axMat = glossy({ color: AX, roughness: 0.3, clearcoat: 0.6 })
    this.eqMat = glossy({ color: EQ, roughness: 0.3, clearcoat: 0.6 })
    this.stage.onBeforeRender((dt) => this.tick(dt))
  }

  private mat(el: string) {
    let m = this.mats.get(el)
    if (!m) {
      m = glossy({ color: elementStyle(el).color, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.18 })
      this.mats.set(el, m)
    }
    return m
  }

  /** The current dihedral (chains), for the Newman card and energy graph. */
  get dihedral() {
    return ((this.phi.value % 360) + 360) % 360
  }

  /** 0 = first chair, 1 = flipped chair (in between while flipping). */
  get flipProgress() {
    return this.theta.value / 180
  }

  setView(v: ConformView, instant = false) {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    instant ||= reduced
    const key = v.kind === 'chain' ? `chain:${v.chain}` : `ring:${JSON.stringify(v.subs)}`
    if (key !== this.key) {
      this.key = key
      if (this.mesh) this.root.remove(this.mesh.group)
      if (v.kind === 'chain') {
        this.chainModel = chainModel(v.chain)
        this.ring = null
        this.mesh = new MolMeshes(this.chainModel, (el) => this.mat(el), this.bondMat, this.sphere, this.cyl)
      } else {
        this.ring = ringTopology(v.subs)
        this.chainModel = null
        this.mesh = new MolMeshes({ atoms: this.ring.atoms.map((a) => ({ el: a.el, pos: [0, 0, 0] })), bonds: this.ring.bonds }, (el) => this.mat(el), this.bondMat, this.sphere, this.cyl)
      }
      this.root.add(this.mesh.group)
      instant = true
    }
    const prev = this.view
    this.view = v
    if (v.kind === 'chain') {
      // Turn the short way around.
      const cur = this.phi.value
      let target = v.phi
      while (target - cur > 180) target -= 360
      while (target - cur < -180) target += 360
      this.phi.set(target, instant)
    } else {
      this.theta.set(v.flipped ? 180 : 0, instant)
      this.diaxialK.set(v.diaxial ? 1 : 0, instant)
    }
    const camChanged = !prev || prev.kind !== v.kind || (v.kind === 'chain' && prev.kind === 'chain' && prev.camera !== v.camera) || key !== this.key
    this.qFrom.copy(this.root.quaternion)
    this.qTo.copy(this.orientation(v))
    if (camChanged || instant) {
      this.qT.set(0, true)
      this.qT.set(1, instant)
      if (instant) this.root.quaternion.copy(this.qTo)
    }
    if (instant) this.stage.lookFrom(new THREE.Vector3(0, 0, 1), v.kind === 'chain' ? (v.chain === 'butane' ? 3.0 : 2.3) : 3.7)
    this.recolor()
    this.update()
  }

  /** Where the molecule is turned for each kind of view. */
  private orientation(v: ConformView) {
    if (v.kind === 'ring') {
      // The ring's axis points up the screen; seen a little from above, like a textbook chair.
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0))
      const tilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.32)
      const turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -0.35)
      return tilt.multiply(turn).multiply(q)
    }
    const c = chainAxis(v.chain)
    const m = this.chainModel!
    const front = V(m.atoms[c.front].pos)
    const axis = V(m.atoms[c.back].pos).sub(front)
    // "Up" on screen: the front carbon's first other group.
    const upAtom = neighborsOf(m, c.front).find((k) => k !== c.back)!
    const up = V(m.atoms[upAtom].pos).sub(front)
    if (v.camera === 'newman') return frameRotation(axis, up, new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0))
    const side = frameRotation(axis, up, new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0))
    return new THREE.Quaternion().setFromEuler(new THREE.Euler(0.25, -0.55, 0)).multiply(side)
  }

  private recolor() {
    if (!this.mesh) return
    const v = this.view
    this.mesh.atoms.forEach((mesh, i) => {
      const a = this.ring?.atoms[i]
      const el = v?.kind === 'ring' ? a!.el : this.chainModel!.atoms[i].el
      mesh.material = v?.kind === 'ring' && v.color && a?.start ? (a.start === 'axial' ? this.axMat : this.eqMat) : this.mat(el)
    })
  }

  private tick(dt: number) {
    let moving = false
    const v = this.view
    if (v?.kind === 'chain' && v.sweep && this.phi.t >= 1) {
      // Keep turning slowly (30° per second).
      this.phi.value += dt * 30
      this.phi.from = this.phi.to = this.phi.value
      moving = true
    }
    if (this.phi.step(dt, 1.1)) moving = true
    if (this.theta.step(dt, 2.2)) moving = true
    if (this.qT.step(dt, 0.9)) {
      this.root.quaternion.slerpQuaternions(this.qFrom, this.qTo, ease(this.qT.t))
      moving = true
    }
    if (this.diaxialK.step(dt, 0.5)) moving = true
    if (moving) this.update()
    return moving
  }

  /** Current positions (model coordinates). */
  positions(): Vec3[] {
    const v = this.view
    if (!v) return []
    if (v.kind === 'chain') return chainPositions(v.chain, this.chainModel!, this.phi.value)
    return ringPositions(this.ring!, this.theta.value)
  }

  private update() {
    const v = this.view
    if (!v || !this.mesh) return
    const pos = this.positions()
    const center = v.kind === 'chain' ? V(pos[chainAxis(v.chain).front]).add(V(pos[chainAxis(v.chain).back])).multiplyScalar(0.5) : new THREE.Vector3()
    this.mesh.place(pos.map((p) => V(p).sub(center)))
    if (this.qT.t >= 1) this.root.quaternion.copy(this.qTo)
    this.updateDiaxial(pos)
    this.stage.requestRender()
  }

  /** Dashed lines from each axial substituent to the axial H atoms two carbons away (same face). */
  private updateDiaxial(pos: Vec3[]) {
    this.lines.children.forEach((l) => (l as THREE.Line).geometry.dispose())
    this.lines.clear()
    const v = this.view
    if (v?.kind !== 'ring' || !this.ring || this.diaxialK.value < 0.01) return
    const ring = ringCarbons(this.theta.value)
    const chairLike = Math.abs(Math.cos((this.theta.value * Math.PI) / 180)) > 0.85
    if (!chairLike) return
    this.lineMat.opacity = 0.9 * this.diaxialK.value
    const slotAtom = (j: number, face: string) => this.ring!.atoms.findIndex((a) => a.role.kind === 'slot' && a.role.j === j && a.role.face === face)
    for (const s of v.subs) {
      if (!isAxial(ring, s.at, s.face)) continue
      const from = slotAtom(s.at, s.face)
      for (const j of [(s.at + 2) % 6, (s.at + 4) % 6]) {
        const to = slotAtom(j, s.face)
        if (to < 0 || !isAxial(ring, j, s.face)) continue
        const g = new THREE.BufferGeometry().setFromPoints([V(pos[from]), V(pos[to])])
        const line = new THREE.Line(g, this.lineMat)
        line.computeLineDistances()
        this.lines.add(line)
      }
    }
  }

  /**
   * The Newman projection right now (chains): angles (degrees, 0 = up, clockwise) and labels of
   * the front carbon's groups and the back carbon's groups, as seen looking down the bond.
   */
  newman(groupLabel: (m: SMolecule, from: number, atom: number) => string) {
    const v = this.view
    if (v?.kind !== 'chain' || !this.chainModel) return null
    const c = chainAxis(v.chain)
    const pos = this.positions()
    const m: SMolecule = { atoms: this.chainModel.atoms.map((a, i) => ({ el: a.el, pos: pos[i] })), bonds: this.chainModel.bonds }
    const axis = v3.norm(v3.sub(pos[c.back], pos[c.front]))
    const upAtom = neighborsOf(m, c.front).find((k) => k !== c.back)!
    let up = v3.sub(pos[upAtom], pos[c.front])
    up = v3.norm(v3.sub(up, v3.mul(axis, v3.dot(up, axis))))
    // Looking down the axis: screen x = up × axis… chosen so angles run clockwise.
    const right = v3.cross(axis, up)
    const angle = (from: number, to: number) => {
      const d = v3.sub(pos[to], pos[from])
      return ((Math.atan2(v3.dot(d, right), v3.dot(d, up)) * 180) / Math.PI + 360) % 360
    }
    const list = (atom: number, other: number) => neighborsOf(m, atom).filter((k) => k !== other).map((k) => ({ angle: angle(atom, k), label: groupLabel(m, atom, k) }))
    return { front: list(c.front, c.back), back: list(c.back, c.front) }
  }

  resetView() {
    if (this.view) this.setView(this.view, true)
  }

  dispose() {
    this.lines.children.forEach((l) => (l as THREE.Line).geometry.dispose())
    this.mats.forEach((m) => m.dispose())
    for (const m of [this.bondMat, this.axMat, this.eqMat, this.lineMat]) m.dispose()
    this.stage.dispose()
  }
}
