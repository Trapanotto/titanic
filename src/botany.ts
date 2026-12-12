import * as T from 'three'
import { Craft, V, pi, sides, brass, half, rng } from './craft.ts'

class Surface {
  pos: number[] = []
  color: number[] = []
  tri: number[] = []
  patch(rows: number, cols: number, point: (t: number, u: number) => [T.Vector3, T.Color]) {
    for (let i = 0; i <= rows; i++) {
      for (let j = 0; j <= cols; j++) {
        const [v, c] = point(i / rows, (j / cols) * 2 - 1)
        const p = this.pos.length / 3
        this.pos.push(...v.toArray())
        this.color.push(...c.toArray())
        if (i && j) this.tri.push(p - cols - 2, p - 1, p, p - cols - 2, p, p - cols - 1)
      }
    }
  }
  geometry() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.color, 3))
    g.setIndex(this.tri)
    g.computeVertexNormals()
    return g
  }
}
const foliage = new T.MeshStandardMaterial({ roughness: 0.6, side: T.DoubleSide, vertexColors: true })
const fern = new Surface()
const rand = rng(601)
for (let j = 0; j < 16; j++) {
  const theta = 2.39996 * j
  const forward = new V(Math.sin(theta), 0, Math.cos(theta))
  const lateral = new V(forward.z, 0, -forward.x)
  const length = 0.75 - 0.033 * j + rand() * 0.088
  const height = 0.88 + 0.048 * j
  const arch = 0.4 + 0.1 * rand()
  const point = (v: number) =>
    forward
      .clone()
      .multiplyScalar(0.115 + length * v ** 1.38)
      .setY(0.51 + height * (1.63 * v - 0.79 * v * v) - arch * Math.pow(v, 5))
  fern.patch(18, 2, (t, u) => [
    point(t).addScaledVector(lateral, (0.013 - 0.01 * t) * u),
    new T.Color(u === 0 ? 0x839147 : 0x394c21),
  ])
  for (let i = 0; i < 17; i++)
    for (const sign of sides) {
      const t = 0.38 + i * 0.034 + rand() * 0.012,
        anchor = point(t)
      const size = 0.12 + 0.177 * Math.sin((t - 0.28) * pi * 1.31) + rand() * 0.055
      const color = new T.Color(i % 5 ? 0x326531 : 0x5a802b).multiplyScalar(0.49 + rand() * 0.66)
      const dip = (0.47 + rand() * 0.66) * size
      fern.patch(6, 2, (q, u) => {
        const width = 0.026 * Math.pow(Math.sin(pi * q), 0.68) + 0.0001
        const pos = anchor.clone().addScaledVector(lateral, sign * q * size)
        pos.addScaledVector(forward, q * size * 0.66 + width * u)
        pos.y += 0.049 * Math.sin(pi * q) - dip * q ** 2 - width * Math.abs(u) * 0.47 + 0.014 * u * q
        return [pos, color.clone().multiplyScalar((1.23 - Math.abs(u) * 0.5) * (0.65 + q * 0.48))]
      })
    }
}
const fronds = fern.geometry()
const ceramic = new T.MeshStandardMaterial({ color: 0x295452, roughness: 0.26 })
const planter = new T.LatheGeometry(
  [
    [0, 0],
    [0.207, 0],
    [0.211, 0.037],
    [0.187, 0.053],
    [0.198, 0.101],
    [0.259, 0.257],
    [0.286, 0.384],
    [0.266, 0.465],
    [0.29, 0.498],
    [0.294, 0.531],
    [0.245, 0.531],
    [0.232, 0.47],
    [0, 0.47],
  ].map((p) => new T.Vector2(...p)),
  48,
)
export function palm(k: Craft, x: number, z: number, scale = 1) {
  k.shade(x, z, 1.32)
  k.put(planter, ceramic, [x, 0, z])
  k.tube(0x241911, x, 0.493, z, 0.245, 0.019)
  for (const [h, r] of [
    [0.039, 0.211],
    [0.425, 0.278],
    [0.467, 0.27],
    [0.525, 0.294],
  ])
    k.ring(brass, x, h, z, r, 0.009, half)
  k.put(fronds, foliage, [x, 0, z], [0.93 * scale, 0.94 * scale, 0.93 * scale], [0, x * 0.78, 0])
}

const petals = new Surface()
for (let i = 0; i < 21; i++) {
  const a = i * 2.4,
    forward = new V(Math.sin(a), 0, Math.cos(a)),
    axis = new V(forward.z, 0, -forward.x)
  const r = 0.009 + i * 0.00183
  petals.patch(5, 6, (v, u) => {
    const bend = Math.sin(v * pi * 0.5)
    const point = forward.clone().multiplyScalar(r * bend * (1 - 0.36 * u * u))
    point.addScaledVector(axis, u * r * (0.14 + 0.71 * bend))
    point.y =
      (0.046 - i * 0.0008) * v - 0.009 * v * u * u + 0.005 * Math.sin(v * pi) + 0.002 * Math.cos(u * 6 + a) * v
    return [point, new T.Color(0xffe4d4).multiplyScalar((0.23 + 0.77 * v) * (0.53 + i / 42))]
  })
}
const flower = petals.geometry()
const scarlet = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, color: 0xae1c2e })
const vase = new T.LatheGeometry(
  [
    [0, 0.003],
    [0.057, 0.003],
    [0.048, 0.021],
    [0.046, 0.036],
    [0.068, 0.092],
    [0.065, 0.123],
    [0.047, 0.151],
    [0.046, 0.179],
    [0.058, 0.19],
    [0.052, 0.195],
    [0.04, 0.176],
  ].map((p) => new T.Vector2(...p)),
  36,
)
export function bouquet(k: Craft, x: number, y: number, z: number) {
  k.put(vase, ceramic, [x, y, z])
  for (const [h, r] of [
    [0.009, 0.054],
    [0.142, 0.055],
    [0.19, 0.056],
  ])
    k.ring(brass, x, y + h, z, r, 0.0032, half)
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      r = i ? 0.071 : 0
    const X = x + r * Math.sin(a),
      Z = z + r * Math.cos(a),
      Y = y + 0.239 + 0.036 * Math.sin(a * 2) + (i ? 0 : 0.074)
    k.rod(0x47633b, [x, y + 0.117, z], [X, Y, Z], 0.0036, 6)
    k.put(flower, i % 3 ? scarlet : foliage, [X, Y - 0.006, Z], [1, 1, 1], [i ? 0.69 : 0, a, 0])
  }
}
