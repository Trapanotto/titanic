import { tailor } from './tailoring.ts'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Craft, group, pi, brass, coal, cream, sides, type Tick } from './craft.ts'
// Local skinning pivots for hips, knees, shoulders and neck. Each rigid part shares a single material.
const cloth = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.79 })
function limb(parent: T.Object3D, x: number, y: number, z: number, fn: (k: Craft) => void) {
  const k = new Craft()
  fn(k)
  const pieces: T.BufferGeometry[] = []
  for (const bin of k.bins.values())
    for (const matrix of bin.transforms) {
      const g = bin.geometry.clone().applyMatrix4(matrix),
        col = (bin.material as T.MeshStandardMaterial).color
      const data = new Float32Array(g.getAttribute('position').count * 3)
      for (let i = 0; i < data.length; i += 3) col.toArray(data, i)
      g.setAttribute('color', new T.BufferAttribute(data, 3))
      pieces.push(g)
    }
  const m = new T.Mesh(mergeGeometries(pieces), cloth)
  m.userData.unique = true
  m.castShadow = m.receiveShadow = true
  m.position.set(x, y, z)
  parent.add(m)
  return m
}
export function company(root: T.Object3D, ticks: Tick[]) {
  let index = 0
  return function person(
    x: number,
    z: number,
    role: 'guest' | 'lady' | 'officer' | 'steward' | 'worker',
    yaw: number,
    walk = 0,
    y = 0,
  ) {
    const id = index++,
      lady = role === 'lady',
      officer = role === 'officer',
      worker = role === 'worker',
      staff = role === 'steward'
    const skin = worker || officer ? 0xb47d61 : 0xd29976,
      hair = [0x352622, 0x684733, 0x34231d][id % 3]
    const coat = lady
      ? 0xe6d6bb
      : officer
        ? 0x132137
        : staff
          ? cream
          : worker
            ? 0x584e42
            : [0x473b32, 0x273744, 0x3c4042][id % 3]
    const legs = staff || lady ? 0x25232b : coat
    const g = group(root, x, y, z)
    g.userData.role = role
    g.scale.setScalar((lady ? 0.953 : 1) + 0.024 * Math.sin(id * 23))
    const base = limb(g, 0, 0.91, 0, (k) => {
      if (staff) k.tube(coat, 0, 0.26, 0, 0.14, 0.5, 1.31, 20, 0, 0, 0, 0.75)
      k.ball(coat, 0, 0.485, 0, 0.196, 0.071, 0.095)
      k.tube(skin, 0, 0.59, 0, 0.064, 0.14)
      k.tube(cream, 0, 0.554, 0, 0.089, 0.073, 0.87)
      if (staff) {
        k.ball(cream, 0, 0.434, 0.124, 0.068, 0.126, 0.014)
        k.box(lady ? brass : 0x581c27, 0, 0.45, 0.144, 0.034, 0.15, 0.021)
        for (const s of sides) {
          k.box(coat, 0.078 * s, 0.393, 0.119, 0.08, 0.262, 0.034, 0, 0, -s * 0.42)
          for (let j = 0; j < 4; j++)
            k.ball(officer ? brass : 0x473526, s * 0.032, 0.079 + j * 0.068, 0.12 + j * 0.005, 0.009)
        }
      }
      if (lady) {
        k.tube(0x2a262b, 0, 0.152, 0, 0.147, 0.055, 1, 28, 0, 0, 0, 0.82)
        k.tube(0x292131, 0, -0.799, -0.029, 0.304, 0.024, 1, 28, 0, 0, 0, 0.87)
      } else if (staff) k.tube(coat, 0, 0.044, 0, 0.177, 0.32, 0.86, 20, 0, 0, 0, 0.76)
    })
    const head = limb(base, 0, 0.62, 0, (k) => {
      k.ball(hair, 0, 0.143, -0.035, 0.083, 0.105, 0.099)
      k.ball(hair, 0, 0.187, 0.016, 0.08, 0.058, 0.09)
      for (const s of sides) {
        k.ball(skin, 0.079 * s, 0.083, -0.001, 0.014, 0.03, 0.019)
        if (lady) k.ball(brass, 0.081 * s, 0.053, 0.004, 0.007, 0.014, 0.006)
        k.ball(hair, 0.074 * s, 0.139, -0.011, 0.011, 0.053, 0.032)
      }
      if (lady) k.ball(hair, 0, 0.112, -0.109, 0.084, 0.092, 0.079)
      if (!staff) {
        const hat = officer ? 0x101827 : lady ? 0xd4b288 : worker ? 0x4e453a : id % 2 ? 0xb2966c : 0x252425
        const reach = lady ? 0.246 : worker || officer ? 0.127 : 0.168
        k.tube(hat, 0, 0.192, 0.019, reach, 0.016, 1, 32)
        k.tube(hat, 0, 0.235, 0, lady ? 0.131 : 0.107, worker ? 0.068 : 0.113, officer ? 1.22 : 0.96)
        k.tube(coal, 0, 0.217, 0, lady ? 0.132 : 0.113, 0.038)
        if (officer) k.ball(brass, 0, 0.238, 0.114, 0.018)
        if (lady)
          for (let i = 0; i < 5; i++)
            k.ball(i % 2 ? cream : 0x792338, 0.086 + i * 0.012, 0.23, 0.078 - i * 0.024, 0.033)
      }
    })
    tailor(head, base, role, coat, hair, id)
    const joints = sides.map((s) => {
      const leg = limb(g, 0.091 * s, 0.884, 0, (k) => k.tube(legs, 0, -0.21, 0, 0.077, 0.44, 1.15, 12))
      const foot = limb(leg, 0, -0.42, 0, (k) => {
        k.tube(legs, 0, -0.188, 0, 0.064, 0.422, 1.18, 12)
        k.ball(coal, 0, -0.414, 0.054, 0.069, 0.051, 0.142)
      })
      const arm = limb(base, s * 0.19, 0.458, 0, (k) => {
        k.ball(coat, 0, 0, 0, 0.067, 0.078, 0.091)
        k.tube(coat, 0, -0.138, 0, 0.055, 0.3, 1.32, 14)
        k.tube(coat, 0, -0.4, 0.033, 0.046, 0.254, 1.18, 14, 0, -0.24)
        k.tube(cream, 0, -0.523, 0.062, 0.047, 0.031, 1, 18, 0, -0.24)
        if (officer)
          for (let j = 0; j < 3; j++)
            k.tube(brass, 0, -0.436 + j * 0.018, 0.043 - j * 0.004, 0.051, 0.009, 1, 12, 0, -0.24)
        k.ball(staff ? cream : skin, 0, -0.588, 0.084, 0.041, 0.074, 0.035)
      })
      arm.rotation.z = s * 0.083
      return { leg, foot, arm, s }
    })
    const shade = new Craft()
    shade.shade(0, 0, 0.9, 0.6)
    shade.bake(g)
    ticks.push((t) => {
      const phase = t * 5.4 + id * 4,
        u = walk ? t / (Math.abs(walk) * 1.02) + id * 0.91 : 0
      const stride = walk ? Math.sin(u) : 0,
        gait = Math.min(1, Math.abs(stride) * 4)
      g.position.set(x + Math.sin(yaw) * walk * Math.cos(u), y, z + Math.cos(yaw) * walk * Math.cos(u))
      g.rotation.y = yaw + (walk ? pi * 0.5 * (1 + Math.tanh(stride * 10)) : 0)
      base.position.y = 0.91 + 0.022 * Math.sin(phase * 2) * gait + 0.004 * Math.sin(t * 2)
      head.rotation.y = 0.25 * Math.sin(id + t * 0.84)
      head.rotation.x = 0.075 * Math.sin(1.6 * t + id)
      for (const { arm, leg, foot, s } of joints) {
        arm.rotation.x =
          gait * 0.33 * s * Math.sin(phase) -
          0.098 -
          (walk ? 0 : s === 1 ? 0.32 + 0.31 * Math.sin(t * 1.78 + id) : 0.02)
        leg.rotation.x = -gait * ((lady ? 0.19 : 0.43) * s * Math.sin(phase) + 0.07)
        foot.rotation.x = gait * Math.max(0, 0.7 * s * Math.cos(phase))
      }
    })
  }
}
