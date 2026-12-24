import * as T from 'three'
import { costumes, pi } from './craft.ts'

const canvas = new T.MeshStandardMaterial({ map: costumes[3], roughness: 0.86, vertexColors: true })
// The work trousers are painted dark. Light flannel takes only their folds.
const flannels = new Map<number, T.MeshStandardMaterial>()
function flannel(tint: number) {
  let m = flannels.get(tint)
  if (!m)
    flannels.set(tint, (m = new T.MeshStandardMaterial({ color: tint, roughness: 0.93, vertexColors: true })))
  return m
}
const cached = new Map<number, T.BufferGeometry>()

// A pair of continuous, skinned trouser panels. Both sides have exactly
// the same centre seam above the fork. Below it the sections become full
// ellipses and turn with their own thigh and knee.
export function breeches(
  root: T.Group,
  base: T.Group,
  leg: T.Group,
  knee: T.Group,
  s: number,
  tint?: number,
) {
  if (!cached.has(s)) {
    const pos: number[] = [],
      uv: number[] = [],
      idx: number[] = [],
      bones: number[] = [],
      weights: number[] = [],
      rgb: number[] = []
    // Height from the hip, half breadth, depth, centre offset, separation.
    const sections = [
      [0.1, 0.163, 0.119, 0, 0],
      [0.091, 0.172, 0.122, 0, 0],
      [0.069, 0.177, 0.129, 0, 0],
      [0.028, 0.181, 0.136, 0, 0],
      [-0.011, 0.185, 0.137, 0, 0],
      [-0.041, 0.185, 0.134, 0, 0],
      [-0.065, 0.178, 0.128, 0.006, 0.12],
      [-0.101, 0.146, 0.122, 0.04, 0.44],
      [-0.129, 0.105, 0.115, 0.079, 0.83],
      [-0.16, 0.089, 0.109, 0.092, 1],
      [-0.214, 0.088, 0.103, 0.092, 1],
      [-0.293, 0.081, 0.091, 0.092, 1],
      [-0.358, 0.077, 0.085, 0.092, 1],
      [-0.385, 0.073, 0.082, 0.092, 1],
      [-0.417, 0.073, 0.081, 0.092, 1],
      [-0.439, 0.07, 0.078, 0.092, 1],
      [-0.477, 0.072, 0.083, 0.092, 1],
      [-0.52, 0.074, 0.084, 0.092, 1],
      [-0.598, 0.073, 0.082, 0.092, 1],
      [-0.68, 0.069, 0.077, 0.092, 1],
      [-0.716, 0.066, 0.074, 0.092, 1],
      [-0.748, 0.069, 0.08, 0.092, 1],
      [-0.766, 0.072, 0.081, 0.092, 1],
      [-0.781, 0.068, 0.074, 0.092, 1],
      [-0.799, 0.075, 0.084, 0.092, 1],
      [-0.818, 0.072, 0.079, 0.092, 1],
    ]
    const n = 44
    for (const [i, [y, w, d, x, split]] of sections.entries()) {
      const hip = T.MathUtils.smoothstep(y, -0.17, -0.044)
      const bend = T.MathUtils.smoothstep(-y, 0.36, 0.49)
      for (let j = 0; j <= n; j++) {
        const u = j / n
        const a = u * 2 * pi - 0.21 * pi
        const outside = Math.min(1, u / 0.71) * pi
        const sx = Math.sin(outside) * (1 - split) + Math.sin(a) * split
        const sz =
          (u <= 0.71 ? Math.cos(outside) : -1 + (2 * (u - 0.71)) / 0.29) * (1 - split) + Math.cos(a) * split
        const fold =
          0.013 * Math.cos(a * 5 + y * 6) + 0.021 * Math.sin(a * 9 - 4 * y) + 0.012 * Math.sin(42 * y + a * 3)
        const wrinkle =
          Math.exp(-(((y + 0.412) / 0.079) ** 2)) * 0.047 + Math.exp(-(((y + 0.781) / 0.052) ** 2)) * 0.071
        const radius = 1 + (fold + wrinkle * Math.cos(126 * y + Math.cos(a) * 2.5)) * split
        const v = pos.length / 3
        pos.push(s * (x + w * sx * radius), 0.898 + y, d * sz * radius)
        const seam = T.MathUtils.smoothstep(y, -0.172, -0.013) * T.MathUtils.smoothstep(sz, -0.24, 0.42)
        const px =
          (1 - seam) * (s < 0 ? 699 + Math.sin(a) * 43 : 851 + Math.sin(a) * 43) +
          seam * (782 + s * (x + w * sx) * 737)
        uv.push(px / 1536, 1 - (512 + Math.min(489, 403 + 82 * Math.abs(Math.sin((y - 0.09) * 7.4)))) / 1024)
        const shade =
          (0.86 + 0.1 * Math.cos(a * 3 + y)) * (1 - 0.45 * Math.max(0, -sx) ** 3) * (1 - 0.19 * wrinkle * 5)
        rgb.push(shade, shade, shade)
        bones.push(0, 1, 2, 0)
        weights.push(hip, 1 - hip - bend, bend, 0)
        if (i && j) {
          if (s > 0) idx.push(v - n - 2, v, v - n - 1, v - n - 2, v - 1, v)
          else idx.push(v - n - 2, v - n - 1, v, v - n - 2, v, v - 1)
        }
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(bones, 4))
    g.setIndex(idx)
    g.computeVertexNormals()
    cached.set(s, g)
  }
  const mesh = new T.SkinnedMesh(cached.get(s)!, tint ? flannel(tint) : canvas)
  mesh.castShadow = mesh.receiveShadow = true
  mesh.name = 'Work trousers'
  root.add(mesh)
  const joints = [base, leg, knee].map((part) => {
    const bone = new T.Bone()
    part.add(bone)
    return bone
  })
  root.updateWorldMatrix(true, true)
  mesh.bind(new T.Skeleton(joints))
}
