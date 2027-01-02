/** Poses: a vector of joint targets per figure, solved into bone matrices with two-bone IK for arms and legs. */
import * as T from 'three'
import type { Kind, Pose } from './people.ts'
import type { Rig } from './people-body.ts'

export const BONES = 20, LIGHT = 18
/**
 * 0-2 hips offset · 3-5 hips yaw, lean, roll · 6-8 chest yaw, lean, roll · 9-11 head yaw, nod, roll
 * 12.. right arm: target xyz (from the shoulder), elbow xyz, hand flex/spread/roll, space (0 chest, 1 root) · 22.. left arm
 * 32.. right foot: x, lift, out, pitch, knee out · 37.. left foot
 */
export const SIZE = 42
const R = 12, L = 22, FR = 32, FL = 37
export type P = Float32Array
const { sin, cos, PI } = Math
const sm = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
const mix = (a: number, b: number, t: number) => a + (b - a) * t

/** z is measured outwards, so both sides share the same numbers. */
const arm = (p: P, i: number, x: number, y: number, z: number, ex = -1, ey = 0, ez = 0.4, flex = 0.12, spread = 0, roll = 0, space = 0) => { p[i] = x; p[i + 1] = y; p[i + 2] = z; p[i + 3] = ex; p[i + 4] = ey; p[i + 5] = ez; p[i + 6] = flex; p[i + 7] = spread; p[i + 8] = roll; p[i + 9] = space }
const foot = (p: P, i: number, x: number, up: number, out: number, pitch = 0, knee = 0.12) => { p[i] = x; p[i + 1] = up; p[i + 2] = out; p[i + 3] = pitch; p[i + 4] = knee }

export interface Motion { t: number; phase: number; seed: number; kind: Kind; speed: number; rig: Rig; seat: number; swing?: number }
/** The racquet hand relative to the shoulder (forward, up, outward): -1 waits, 0 … 1 is a stroke. */
export function racquet(s: number): [number, number, number] {
  if (s < 0) return [0.3, -0.3, 0.06]
  const k = (a: number, b: number, c: number) => s < 0.5 ? mix(a, b, sm(0, 0.5, s)) : mix(b, c, sm(0.5, 1, s))
  return [k(-0.12, 0.3, 0.36), k(0.02, -0.34, 0.06), k(0.4, 0.34, -0.16)]
}

/** Arms while standing or walking slowly; style is stable per person. */
function restArms(p: P, m: Motion, walking = false) {
  const s = m.seed % 1, fem = m.kind === 'lady', k = m.kind
  arm(p, R, 0.03, -0.522, 0.035); arm(p, L, 0.03, -0.522, 0.035)
  if (m.rig.prop === 'cane') { arm(p, R, 0.17, -0.455, 0.05, -1, -0.1, 0.5, 0.7, 0, 0.9); return }
  if (k === 'girl') { arm(p, L, 0.17, -0.3, -0.045, -0.7, -0.5, 0.8, 0.5, 0, 0.3); return }
  if (fem || k === 'steward' && s < 0.6 && !walking) { const x = fem ? 0.235 : 0.2, y = fem ? -0.345 : -0.33; arm(p, R, x, y, -0.128, -0.6, -0.4, 0.9, 0.35, 0, 0.5); arm(p, L, x + 0.03, y - 0.025, -0.125, -0.6, -0.4, 0.9, 0.35, 0, 0.5) }
  else if ((k === 'officer' || k === 'captain' || k === 'gentleman') && s < 0.55) { arm(p, R, -0.215, -0.395, -0.135, -0.5, 0.1, 1, 0.1, 0, 1.2); arm(p, L, -0.235, -0.42, -0.125, -0.5, 0.1, 1, 0.1, 0, 1.2) }
}
export function pose(kind: Pose, p: P, m: Motion) {
  still(kind, p, m)
  if (m.swing !== undefined) { arm(p, R, ...racquet(m.swing), -0.7, -0.4, 0.8, 0.9, 0, 1.2); arm(p, L, 0.2, -0.3, 0.12, -0.8, -0.3, 0.7, 0.4, 0, 0.6); if (m.swing >= 0) p[8] = 0.25 * (m.swing - 0.5); p[7] -= 0.12 }
}
function still(kind: Pose, p: P, m: Motion) {
  p.fill(0)
  const { t, seed, rig } = m, a = seed * 40, side = seed * 7 % 1 < 0.5 ? 1 : -1
  const sitting = (seat: number, reach: number, out: number) => {
    const y = seat + 0.1 * rig.k, shin = rig.knee - rig.ankle
    p[0] = -0.06 * rig.k; p[1] = y - rig.hip[1]
    const up = Math.max(0, y - 0.02 - shin - rig.ankle)
    foot(p, FR, reach * rig.k, up, out); foot(p, FL, (reach + 0.05 * side) * rig.k, up, out)
  }
  const seated = kind === 'sit' || (kind === 'work' && (m.kind === 'operator' || m.kind === 'gentleman' || m.kind === 'lady' || m.kind === 'musician'))
  if (seated) {
    sitting(m.seat || 0.46, rig.skirt ? 0.36 : 0.37, rig.prop === 'cello' ? 0.13 : rig.skirt ? -0.01 : 0.035)
    p[7] = 0.05
    if (m.seat && m.seat < 0.4) {
      // Stretched out in a steamer chair.
      foot(p, FR, 0.84 * rig.k, 0.34, 0, -0.1, 0.1); foot(p, FL, 0.8 * rig.k, 0.36, 0, -0.1, 0.05)
      p[4] = 0.25; p[7] = 0.22 + 0.01 * sin(t * 1.3 + a); p[10] = -0.2 + 0.05 * sin(t * 0.3); p[9] = 0.3 * sin(t * 0.17 + a)
      arm(p, R, 0.25, -0.38, -0.1, -0.6, -0.3, 1, 0.3, 0, 0.9); arm(p, L, 0.27, -0.4, -0.1, -0.6, -0.3, 1, 0.3, 0, 0.9)
      return
    }
    if (rig.prop === 'cello') {
      const w = sin(t * 1.9 + a), s = 0.2 + 0.16 * w
      p[7] = -0.12 + 0.02 * w; p[8] = 0.03 * w; p[10] = -0.12; p[9] = -0.12; p[FR + 4] = p[FL + 4] = 0.75
      arm(p, R, 0.4, 0.71 - 0.03 * w, 0.02 + s, -0.4, -0.2, 1, 0.5, 0, 0, 1)
      arm(p, L, 0.265, 0.98 + 0.035 * sm(-0.3, 0.3, sin(t * 0.7 + a)), 0.055, -0.2, -0.8, 1, 0.5, 0, 0.6, 1)
      return
    }
    if (kind === 'work' && m.kind === 'musician') {
      // At the piano.
      p[7] = -0.1 + 0.03 * sin(t * 0.9); p[8] = 0.04 * sin(t * 0.7); p[10] = -0.2 + 0.06 * sin(t * 1.8)
      for (const [i, q] of [[R, 0], [L, 2.1]]) arm(p, i, 0.41, -0.3 + 0.016 * sin(t * 7 + q) * sin(t * 1.7 + q), -0.02 + 0.13 * sin(t * 0.8 + q), -0.6, -0.5, 0.9, 0.35, 0, 1.4)
      return
    }
    if (kind === 'work') {
      const tap = m.kind === 'operator' ? Math.max(0, sin(t * 17 + sin(t * 3.1) * 4)) * 0.014 : 0, w = m.kind === 'operator' ? 0 : 1
      p[7] = -0.13; p[10] = -0.26 + 0.05 * sin(t * 0.4 + a); p[9] = 0.12 * sin(t * 0.31 + a)
      arm(p, R, 0.4 + w * 0.012 * sin(t * 6), -0.265 - tap, -0.05 + w * 0.03 * sin(t * 0.8), -0.5, -0.6, 0.8, 0.25, 0, 1.3)
      arm(p, L, 0.36, -0.275, -0.09, -0.5, -0.6, 0.8, 0.2, 0, 1.4)
    } else if (rig.skirt) { arm(p, R, 0.27, -0.35, -0.125, -0.5, -0.4, 1, 0.3, 0, 0.9); arm(p, L, 0.29, -0.375, -0.12, -0.5, -0.4, 1, 0.3, 0, 0.9); if (m.kind === 'girl') arm(p, L, 0.17, -0.27, -0.045, -0.7, -0.5, 0.8, 0.5, 0, 0.3) }
    else { arm(p, R, 0.27, -0.425, -0.03, -0.7, -0.2, 0.8, 0.3, 0, 1.2); arm(p, L, 0.3, -0.42, -0.02, -0.7, -0.2, 0.8, 0.3, 0, 1.2) }
    p[7] += 0.012 * sin(t * 1.5 + a)
  } else if (kind === 'row') {
    const c = sin(t * 2.1), v = cos(t * 2.1)
    sitting(m.seat || 0.42, 0.5, 0.06); p[7] = -0.12 - 0.32 * c; p[10] = 0.1 * c
    const x = 0.44 + 0.2 * c, y = 0.86 + 0.055 * v
    arm(p, R, x, y, 0.13, -0.8, -0.3, 0.7, 0.9, 0, 1.4, 1); arm(p, L, x, y, 0.13, -0.8, -0.3, 0.7, 0.9, 0, 1.4, 1)
  } else if (kind === 'walk') {
    const f = m.phase, long = stride(m) * 0.3, w = 6.2832
    for (const [i, q] of [[FR, f], [FL, f + 0.5]]) {
      const u = q % 1
      if (u < 0.6) { const s = u / 0.6; foot(p, i, long * (1 - 2 * s) + 0.02, 0, rig.skirt ? -0.03 : -0.015, s < 0.18 ? -0.32 * (1 - s / 0.18) : 0.85 * sm(0.52, 1, s) * (rig.skirt ? 0.75 : 1)) }
      else { const s = (u - 0.6) / 0.4; foot(p, i, long * mix(-1, 1, s * s * (3 - 2 * s) * 0.5 + s * 0.5) + 0.02, 0.045 * sin(s * PI), rig.skirt ? -0.03 : -0.015, mix(0.85 * (rig.skirt ? 0.75 : 1), -0.32, sm(0, 0.85, s))) }
    }
    const c = cos(f * w), b = cos((f - 0.3) * w * 2), e = m.kind === 'girl' ? 1.3 : 1
    p[1] = -0.026 + 0.014 * b * e; p[2] = 0.016 * cos((f - 0.3) * w); p[3] = 0.07 * c; p[5] = -0.03 * cos((f - 0.3) * w)
    p[6] = -0.15 * c; p[7] = -0.035; p[10] = 0.03 - 0.008 * b
    restArms(p, m, true)
    const swing = rig.skirt ? 0.3 : 0.4
    for (const [i, q] of [[R, -c], [L, c]]) if (p[i] < 0.05 && p[i] > -0.05) { const g = swing * q + 0.06, l = 0.525 - 0.03 * sm(0, 0.4, g); p[i] = sin(g) * l; p[i + 1] = -cos(g) * l; p[i + 2] = 0.02 }
  } else {
    // Standing figures shift their weight now and then.
    const w = sm(-0.35, 0.35, sin(t * 0.21 + a)) * 2 - 1, br = sin(t * 1.55 + a)
    p[2] = 0.022 * w; p[5] = -0.028 * w; p[8] = 0.03 * w; p[3] = 0.05 * w; p[7] = -0.008 + 0.009 * br; p[1] = -0.002
    foot(p, FR, 0.035 * Math.max(0, -w) - 0.01, 0, rig.skirt ? -0.02 : 0.015, 0, 0.25); foot(p, FL, 0.035 * Math.max(0, w) - 0.01, 0, rig.skirt ? -0.02 : 0.015, 0, 0.25)
    p[9] = 0.24 * (sm(-0.2, 0.3, sin(t * 0.37 + a * 1.7)) - 0.5) + 0.1 * sin(t * 0.13 + a); p[10] = 0.02 * sin(t * 0.5 + a)
    restArms(p, m)
    p[R + 1] += 0.002 * br; p[L + 1] += 0.002 * br
    if (kind === 'wave') { arm(p, R, 0.16, 0.42 + 0.015 * cos(t * 6.4), 0.17 + 0.1 * sin(t * 6.4), -0.1, -0.7, 0.9, -0.1, 0.25 * sin(t * 6.4 - 0.7), 1.5); p[10] = 0.09; p[8] -= 0.03 }
    else if (kind === 'violin') {
      const s = 0.27 + 0.17 * sin(t * 2.6 + a) * (0.75 + 0.25 * sin(t * 0.6)), sway = sin(t * 1.3 + a)
      p[8] = 0.03 * sway; p[6] = 0.05 * sway; p[9] = 0.42; p[10] = -0.17; p[11] = -0.12
      arm(p, R, 0.12 + 0.7 * s, 0.085 + 0.02 * s, -0.36 + 0.71 * s, -0.25, -0.3, 1, 0.25, 0, 0.9)
      arm(p, L, 0.335, 0.035, 0.215, 0.2, -1, 0.35, 0.5, 0, 1.3)
    } else if (kind === 'work' && m.kind === 'stoker') {
      // Scoop low, swing up and throw to the front.
      const u = (t * 0.36 + seed) % 1, dig = sm(0.05, 0.3, u) * (1 - sm(0.34, 0.55, u)), toss = sm(0.5, 0.66, u) * (1 - sm(0.76, 1, u)), carry = sm(0.32, 0.5, u) * (1 - sm(0.8, 1, u))
      p[1] = -0.09 - 0.1 * dig; p[2] = 0; p[3] = -0.35 + 0.3 * carry; p[6] = -0.35 + 0.75 * carry; p[7] = -0.42 - 0.38 * dig + 0.2 * toss; p[8] = 0; p[9] = 0.2 - 0.3 * carry; p[10] = 0.15
      foot(p, FR, -0.2, 0, 0.05, 0.12, 0.4); foot(p, FL, 0.24, 0, 0.05, 0, 0.35)
      arm(p, R, 0.1 + 0.14 * toss + 0.05 * dig, -0.4 + 0.08 * carry, -0.02, -0.9, 0.2, 0.7, 0.7, 0, 0.6)
      arm(p, L, 0.4 + 0.1 * toss, -0.36 - 0.06 * dig + 0.16 * toss, -0.03, -0.3, -0.8, 0.8, 0.7, 0, 1.2)
    } else if (kind === 'work') {
      p[7] -= 0.07; p[10] = -0.08; p[9] *= 0.5
      arm(p, R, 0.4, -0.27 + 0.02 * sin(t * 0.9 + a), 0.03, -0.4, -0.8, 0.7, 0.6, 0, 1.3); arm(p, L, 0.38, -0.3 - 0.02 * sin(t * 0.9 + a), 0.03, -0.4, -0.8, 0.7, 0.6, 0, 1.3)
    }
  }
}
/** Ground covered by one full cycle (two steps). */
export const stride = (m: { rig: Rig; speed: number }) => m.rig.k * (m.rig.skirt ? 0.72 : 0.78) * Math.min(2.4, 0.62 + 0.8 * Math.pow(Math.max(0.2, m.speed), 0.7))

const M = Array.from({ length: BONES }, () => new T.Matrix4()), e = new T.Euler(0, 0, 0, 'YZX'), v = new T.Vector3(), g = new T.Vector3(), d = new T.Vector3(), q = new T.Vector3(), X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), W = new T.Matrix4()
const joint = (out: T.Matrix4, parent: T.Matrix4, x: number, y: number, z: number, yaw: number, lean: number, roll: number) => out.multiplyMatrices(parent, W.makeRotationFromEuler(e.set(roll, yaw, lean)).setPosition(x, y, z))
const root = new T.Matrix4()
/** Two-bone chain from s towards g with the joint bent towards q. Hinge follows the rest pose (z axis). */
function limb(a: T.Matrix4, b: T.Matrix4, s: T.Vector3, l1: number, l2: number, bend: 1 | -1) {
  d.subVectors(g, s)
  const D = Math.min((l1 + l2) * 0.999, Math.max(Math.abs(l1 - l2) + 0.02, d.length()))
  d.normalize(); q.addScaledVector(d, -q.dot(d)).normalize()
  const c = (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), n = Math.sqrt(Math.max(0, 1 - c * c))
  Z.crossVectors(q, d).multiplyScalar(bend)
  const kx = s.x + (d.x * c + q.x * n) * l1, ky = s.y + (d.y * c + q.y * n) * l1, kz = s.z + (d.z * c + q.z * n) * l1
  Y.set(s.x - kx, s.y - ky, s.z - kz).normalize(); X.crossVectors(Y, Z)
  a.makeBasis(X, Y, Z).setPosition(s)
  Y.set(kx - s.x - d.x * D, ky - s.y - d.y * D, kz - s.z - d.z * D).normalize(); X.crossVectors(Y, Z)
  b.makeBasis(X, Y, Z).setPosition(kx, ky, kz)
}
const SIDES = [1, -1]
/** Bone i relative to its joint at (x, y, z) of the rest pose. */
const put = (out: Float32Array, i: number, x: number, y: number, z: number) => {
  const a = M[i].elements, o = i * 16
  for (let j = 0; j < 12; j++) out[o + j] = a[j]
  out[o + 12] = a[12] - a[0] * x - a[4] * y - a[8] * z; out[o + 13] = a[13] - a[1] * x - a[5] * y - a[9] * z; out[o + 14] = a[14] - a[2] * x - a[6] * y - a[10] * z; out[o + 15] = 1
}
/** Write the bone matrices of pose p into out (column major, one mat4 per bone). */
export function solve(p: P, r: Rig, m: Motion, blink: number, look: number, nod: number, kind: Pose, out: Float32Array) {
  const k = r.k
  joint(M[0], root, p[0], r.hip[1] + p[1], p[2], p[3], p[4], p[5])
  joint(M[1], M[0], 0, r.waist - r.hip[1], 0, p[6], p[7], p[8])
  joint(M[2], M[1], r.neck[0], r.neck[1] - r.waist, 0, p[9] + look, p[10] + nod, p[11])
  joint(M[15], M[2], r.eye[0] - r.neck[0], r.eye[1] - r.neck[1], 0, 0, -0.56 * blink, 0)
  for (const s of SIDES) {
    // Arm
    const i = s > 0 ? R : L, b = s > 0 ? 3 : 6
    v.set(r.shoulder[0], r.shoulder[1] - r.waist, r.shoulder[2] * s).applyMatrix4(M[1])
    g.set(r.shoulder[0] + p[i] * k, r.shoulder[1] - r.waist + p[i + 1] * k, s * (r.shoulder[2] + p[i + 2] * k)).applyMatrix4(M[1])
    if (p[i + 9] > 0) g.lerp(X.set(p[i], p[i + 1], s * p[i + 2]).multiplyScalar(k), p[i + 9])
    q.set(p[i + 3], p[i + 4], p[i + 5] * s).transformDirection(M[1])
    limb(M[b], M[b + 1], v, r.shoulder[1] - r.elbow, r.elbow - r.wrist, 1)
    joint(M[b + 2], M[b + 1], 0, r.wrist - r.elbow, 0, p[i + 8] * s, p[i + 6], p[i + 7] * s)
    // Leg
    const f = s > 0 ? FR : FL, c = s > 0 ? 9 : 12, h = p[f + 3], ch = cos(h), sh = sin(h), A = r.ankle, ball = 0.12 * k, heel = 0.055 * k
    v.set(0, 0, r.hip[2] * s).applyMatrix4(M[0])
    g.set(p[f] + (h > 0 ? ball - ball * ch + A * sh : -heel + heel * ch + A * sh), p[f + 1] + (h > 0 ? ball * sh + A * ch : -heel * sh + A * ch), s * (r.hip[2] + p[f + 2]))
    q.set(1, 0.15, s * p[f + 4])
    limb(M[c], M[c + 1], v, r.hip[1] - r.knee, r.knee - A, -1)
    M[c + 2].makeRotationFromEuler(e.set(0, -s * p[f + 4] * 0.5, -h)).setPosition(g)
  }
  props(r, kind, m, k)
  put(out, 0, 0, r.hip[1], 0); put(out, 1, 0, r.waist, 0); put(out, 2, r.neck[0], r.neck[1], 0); put(out, 15, r.eye[0], r.eye[1], 0)
  for (const s of SIDES) {
    const b = s > 0 ? 3 : 6, c = s > 0 ? 9 : 12, z = s * r.shoulder[2], y = s * r.hip[2]
    put(out, b, r.shoulder[0], r.shoulder[1], z); put(out, b + 1, r.shoulder[0], r.elbow, z); put(out, b + 2, r.shoulder[0], r.wrist, z)
    put(out, c, 0, r.hip[1], y); put(out, c + 1, 0, r.knee, y); put(out, c + 2, 0, r.ankle, y)
  }
  put(out, 16, 0, 0, 0); put(out, 17, 0, 0, 0)
}
/** Place an axis system: +y along d, +x as close as possible to n. */
const frame = (o: T.Matrix4, at: T.Vector3, dir: T.Vector3, n: T.Vector3, k: number) => {
  Y.copy(dir).normalize(); Z.crossVectors(n, Y).normalize(); X.crossVectors(Y, Z)
  o.makeBasis(X.multiplyScalar(k), Y.multiplyScalar(k), Z.multiplyScalar(k)).setPosition(at)
}
const palm = (i: number, r: Rig, out: T.Vector3) => out.set(0, -0.085 * r.k, 0).applyMatrix4(M[i])
function props(r: Rig, kind: Pose, m: Motion, k: number) {
  const chest = (o: T.Vector3, x: number, y: number, z: number) => o.set(x * k, y * k - r.waist, z * k).applyMatrix4(M[1])
  const dir = (o: T.Vector3, x: number, y: number, z: number) => o.set(x, y, z).transformDirection(M[1])
  if (r.prop === 'doll') { chest(v, 0, 0, 0); v.set(0.155 * k, r.shoulder[1] - r.waist - 0.36 * k, -0.11 * k).applyMatrix4(M[1]); frame(M[16], v, dir(d, 0.05, 1, 0.18), dir(q, 1, 0, -0.2), 1.05) }
  else if (r.prop === 'violin') {
    if (kind === 'violin') {
      frame(M[16], chest(v, 0.055, 1.472, -0.085), dir(d, 0.7, 0.03, -0.714), dir(q, 0.05, 0.93, 0.36), k)
      palm(5, r, v); chest(g, 0.17, 1.53, -0.2)
      frame(M[17], v, d.subVectors(g, v), dir(q, 0.1, 1, 0.3), k)
    } else {
      palm(8, r, v); frame(M[16], v.addScaledVector(d.set(0, 1, 0), 0.1), d.set(0.35, -1, 0), q.set(0, 0, -1), k)
      palm(5, r, v); frame(M[17], v, d.set(0.4, -1, 0), q.set(1, 0, 0), k)
      M[16].multiply(W.makeTranslation(0, -0.42, 0))
    }
  } else if (r.prop === 'cello') {
    d.set(-0.33, 1, -0.05).normalize(); v.set(0.56 * k, 0.27 * k, -0.02).addScaledVector(d, 0.0)
    frame(M[16], v, d, q.set(1, 0, 0), k)
    g.set(0.081, 0.345, 0).applyMatrix4(M[16])
    palm(5, r, v); frame(M[17], v, d.subVectors(g, v), q.set(0.9, 0.35, 0), k)
  } else if (r.prop === 'cane') {
    palm(5, r, v); v.y = Math.max(v.y, 0.862 * k)
    frame(M[17], v, d.set(kind === 'walk' ? 0.3 * cos(m.phase * PI * 2) : -0.03, 1, 0), q.set(1, 0, 0), k)
  } else if (r.prop === 'shovel') {
    palm(5, r, v); palm(8, r, g)
    if (kind === 'work') frame(M[17], v, d.subVectors(v, g), q.set(0, 1, 0), 1)
    else frame(M[17], v.set(v.x + 0.02, 1.17 * k, v.z + 0.03), d.set(0, 1, 0), q.set(1, 0, 0), k)
  }
}
