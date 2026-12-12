import * as T from 'three'
import { finish, pi } from './craft.ts'
// Cross sections in metres, lower edge first. The front and back have independent UVs.
type Section = [number, number, number, number]
function profile(parent: T.Object3D, sections: Section[], front: string, back: number | string, face = false) {
  const pos: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  const n = face ? 36 : 21
  for (let side = 0; side < 2; side++)
    for (let i = 0; i < sections.length; i++) {
      const [y, w, d, center] = sections[i]
      for (let j = 0; j <= n; j++) {
        const u = j / n,
          v = (y - sections[0][0]) / (sections.at(-1)![0] - sections[0][0])
        const angle = (u - 0.5 + side) * pi,
          off = Math.sin(angle)
        let x = off * w,
          z = Math.cos(angle) * d + center
        if (face && !side) {
          const bell = (x0: number, y0: number, a: number, b: number) =>
            Math.exp(-(((Math.abs(x) - x0) / a) ** 2 + ((y - y0) / b) ** 2))
          z +=
            0.023 * bell(0, 0.076, 0.014, 0.018) +
            0.013 * bell(0, 0.102, 0.011, 0.032) -
            0.008 * bell(0.034, 0.119, 0.018, 0.013) +
            0.005 * bell(0.034, 0.14, 0.028, 0.012) +
            0.004 * bell(0.04, 0.089, 0.024, 0.02) +
            0.004 * bell(0, 0.031, 0.027, 0.011)
        }
        if (!face && v < 0.57) {
          x *= 1 + 0.012 * Math.sin(angle * 16 + 0.9 * v)
          z += 0.0024 * Math.cos(angle * 13 + v * 0.77)
        }
        const idx = pos.length / 3
        pos.push(x, y, z)
        uv.push(face ? off * 0.494 + 0.5 : off * (side ? -0.494 : 0.494) + 0.5, v * 0.99 + 0.005)
        if (i && j) indices.push(idx - n - 2, idx - n - 1, idx, idx - n - 2, idx, idx - 1)
      }
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  geo.addGroup(0, indices.length / 2, 0)
  geo.addGroup(indices.length / 2, indices.length / 2, 1)
  const m = new T.Mesh(geo, [finish(front), finish(back)])
  m.userData.unique = m.castShadow = m.receiveShadow = true
  parent.add(m)
}
export function tailor(
  head: T.Object3D,
  chest: T.Object3D,
  role: string,
  coat: number,
  hair: number,
  id: number,
) {
  const lady = role === 'lady',
    officer = role === 'officer',
    staff = role === 'steward',
    worker = role === 'worker'
  const silhouette: Section[] = [
    [-0.032, 0.019, 0.029, 0.045],
    [-0.018, 0.047, 0.056, 0.038],
    [0.006, 0.062, 0.072, 0.027],
    [0.043, 0.071, 0.088, 0.014],
    [0.093, 0.079, 0.102, 0.002],
    [0.146, 0.078, 0.103, -0.001],
    [0.174, 0.074, 0.095, -0.003],
    [0.194, 0.068, 0.069, -0.005],
  ]
  const rings: Section[] = []
  for (let i = 0; i < silhouette.length - 1; i++) {
    const a = silhouette[i],
      b = silhouette[i + 1]
    for (let j = 0; j < 5; j++) rings.push(a.map((v, i) => v + ((b[i] - v) * j) / 5) as Section)
  }
  rings.push(silhouette.at(-1)!)
  profile(head, rings, lady ? '26' : worker || officer || id % 3 === 1 ? '27' : '25', hair, true)
  if (lady) {
    profile(
      chest,
      [
        [-0.841, 0.303, 0.269, -0.033],
        [-0.814, 0.302, 0.267, -0.032],
        [-0.57, 0.251, 0.218, -0.02],
        [-0.29, 0.191, 0.183, -0.012],
        [-0.058, 0.181, 0.14, 0],
        [0.089, 0.163, 0.125, 0],
        [0.163, 0.134, 0.104, 0],
      ],
      '32',
      '32',
    )
  }
  if (!staff)
    profile(
      chest,
      [
        [lady ? 0.154 : -0.121, lady ? 0.136 : 0.181, lady ? 0.11 : 0.134, 0],
        [0.165, 0.143, 0.112, 0],
        [0.252, 0.156, 0.122, 0.002],
        [0.331, 0.179, 0.134, 0.008],
        [0.398, 0.186, 0.134, 0.009],
        [0.484, 0.212, 0.122, 0],
        [0.528, 0.175, 0.112, 0],
        [0.565, 0.086, 0.083, 0],
        [0.576, 0.068, 0.072, 0],
      ],
      lady ? '29' : officer ? '30' : worker ? '31' : '28',
      lady ? creamShade : coat,
    )
}
const creamShade = 0xe6d6bb
