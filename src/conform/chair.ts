/*
  chair.ts — cyclohexane geometry, from a chair through the ring flip to the other chair.

  The ring's shape uses Cremer–Pople puckering coordinates (the standard way to describe ring
  shapes). With total puckering Q = 0.63 Å (cyclohexane) and an angle θ:
    θ = 0°: chair · θ = 90°: boat · θ = 180°: the flipped chair.
  The ring flip is drawn along this path (chair → half-chair-like → boat → … → chair). It is a
  smooth, ILLUSTRATIVE path, not a computed reaction path; the real flip passes through a
  half-chair (≈ 45 kJ/mol above the chair) and a twist-boat (≈ 23 kJ/mol).

  Each ring carbon has two remaining bonds. We call them by FACE: "up" (toward +z) and "down".
  In a chair, one of them points straight along the ring axis (axial) and the other points out
  around the ring's equator (equatorial). A ring flip keeps the faces but swaps axial ↔ equatorial.
*/
import type { Vec3 } from '../stereo/smiles'

const Q = 0.63
const RADIUS = 1.441 // in-plane radius giving C–C ≈ 1.53 Å in the chair
const TET_HALF = (109.47 / 2) * (Math.PI / 180)

const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const mul = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k]
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const norm = (a: Vec3): Vec3 => mul(a, 1 / Math.hypot(...a))
export const v3 = { add, sub, mul, dot, cross, norm }

/** The six ring carbons at puckering angle θ (degrees). Carbon 0 starts "up" in the first chair. */
export function ringCarbons(thetaDeg: number): Vec3[] {
  const t = (thetaDeg * Math.PI) / 180
  const q2 = Q * Math.sin(t)
  const q3 = Q * Math.cos(t)
  return Array.from({ length: 6 }, (_, j) => {
    const a = (2 * Math.PI * j) / 6
    const z = Math.sqrt(1 / 3) * q2 * Math.cos((4 * Math.PI * j) / 6) + Math.sqrt(1 / 6) * q3 * (j % 2 ? -1 : 1)
    return [RADIUS * Math.cos(a), RADIUS * Math.sin(a), z] as Vec3
  })
}

/** The two free bond directions at ring carbon j: [up, down] (unit vectors). */
export function slots(ring: Vec3[], j: number): [Vec3, Vec3] {
  const c = ring[j]
  const u1 = norm(sub(ring[(j + 5) % 6], c))
  const u2 = norm(sub(ring[(j + 1) % 6], c))
  const b = norm(mul(add(u1, u2), -1))
  let n = norm(cross(u1, u2))
  if (n[2] < 0) n = mul(n, -1)
  const up = norm(add(mul(b, Math.cos(TET_HALF)), mul(n, Math.sin(TET_HALF))))
  const down = norm(add(mul(b, Math.cos(TET_HALF)), mul(n, -Math.sin(TET_HALF))))
  return [up, down]
}

/** Is this face's bond axial at carbon j (more along the ring axis than the other bond)? */
export function isAxial(ring: Vec3[], j: number, face: 'up' | 'down') {
  const [up, down] = slots(ring, j)
  const d = face === 'up' ? up : down
  const o = face === 'up' ? down : up
  return Math.abs(d[2]) > Math.abs(o[2])
}
