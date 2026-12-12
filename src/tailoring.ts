import * as T from 'three'
import { sleeve } from './sleeves.ts'
import { portrait, coordinate } from './portrait.ts'
import { group, pi, sides, costumes } from './craft.ts'
// Each garment is a pair of curved half-surfaces. Rings encode axial position,
// breadth, depth, then the position and half width in the costume photographs.
type Slice = [number, number, number, number, number, number?, number?, number?]
const cloth = new T.MeshStandardMaterial({ map: costumes[0], roughness: 0.84 })
cloth.onBeforeCompile = (s) => {
  s.uniforms.coatMap = { value: costumes[3] }
  s.uniforms.verso = { value: costumes[1] }
  s.fragmentShader =
    'uniform sampler2D verso,coatMap;\n' +
    s.fragmentShader.replace(
      '#include <map_fragment>',
      `
 vec2 at=vMapUv;
 vec3 c=at.x>2.?texture2D(coatMap,at-vec2(2.,0.)).rgb:at.x>1.?texture2D(verso,at-vec2(1.,0.)).rgb:texture2D(map,at).rgb;
 c.g=min(c.g,max(c.r,c.b)*1.08+.001);
 diffuseColor.rgb*=c;`,
    )
}
const cache = new Map<string, T.BufferGeometry>()
export function dress(root: T.Group, id: number, distant = false) {
  const lady = id === 1,
    older = id === 5
  const base = group(root, 0, 0.91),
    head = group(base, 0, 0.607, 0.031)
  const row = id >= 3 ? 630 : 0,
    center = [208, 625, 1043, 211, 625, 1045][id]
  let index = 0
  function form(parent: T.Object3D, rows: Slice[], s = 1, coat = false, folds = 0) {
    const key = (distant ? 'far' : 'near') + id + '-' + index++
    let geo = cache.get(key)
    if (!geo) {
      geo = new T.BufferGeometry()
      const pos: number[] = [],
        uv: number[] = [],
        indices: number[] = []
      const n = distant ? (coat ? 8 : 5) : coat ? 36 : folds ? 24 : 12
      for (let back = 0; back < 2; back++) {
        for (let i = 0; i < rows.length; i++) {
          const [y, w, h, v, uw, tx = 0, x = 0, z = 0] = rows[i]
          for (let j = 0; j <= n; j++) {
            const angle = (j / n - 0.5 + back) * pi,
              sine = Math.sin(angle),
              cos = Math.cos(angle)
            const r = 1 + folds * (Math.cos(15 * angle + y * 2) + 0.45 * Math.sin(8 * angle - 3 * y))
            const px = x * s + w * r * sine
            const pz = h * r * cos + z
            const idx = pos.length / 3
            pos.push(px, y, pz)
            if (coat && !back) {
              const v = [6, 24, 38, 58, 78, 116, 163, 212, 281, 342, 409, 464, 471][i]
              const radius = [34, 43, 59, 84, 116, 124, 125, 120, 109, 117, 135, 141, 13][i]
              const shift = [0, 0, 9, 13, 9, 11][id]
              uv.push(
                2 + (512 * (id % 3) + 256 + shift + sine * (lady ? radius * 0.814 : radius)) / 1536,
                1 - (Math.floor(id / 3) * 512 + v) / 1024,
              )
            } else {
              const atlasX = coordinate(back, center, v + row, (tx * s + uw * sine) * (back ? -1 : 1))
              uv.push(back + atlasX / 1254, 1 - (v + row) / 1254)
            }
            if (i && j) indices.push(idx - n - 2, idx, idx - n - 1, idx - n - 2, idx - 1, idx)
          }
        }
      }
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
      geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      geo.setIndex(indices)
      geo.computeVertexNormals()
      cache.set(key, geo)
    }
    const m = new T.Mesh(geo, cloth)
    m.receiveShadow = m.castShadow = true
    parent.add(m)
  }
  const chin = [101, 121, 96, 99, 91, 96][id]
  const blink = portrait(head, id, distant)
  const shoulders = lady ? 145 : 121,
    hem = [279, 308, 281, 342, 256, 342][id]
  form(
    base,
    [
      [0.625, 0.056, 0.068, chin + 2, 13],
      [0.602, 0.064, 0.071, chin + 7, 17],
      [0.566, 0.079, 0.082, chin + 13, 19],
      [0.552, 0.117, 0.104, shoulders + 4, 29],
      [0.529, 0.173, 0.118, shoulders + 13, 51],
      [0.491, 0.214, 0.132, shoulders + 29, 53],
      [0.397, 0.194, 0.134, shoulders + 48, 52, 0, 0, 0.004],
      [0.321, 0.178, 0.136, 197, lady ? 39 : 52, 0, 0, 0.01],
      [0.226, lady ? 0.122 : 0.161, 0.115, 228, lady ? 29 : 51],
      [0.149, lady ? 0.132 : 0.166, 0.117, 248, lady ? 33 : 51],
      [0.066, 0.17, 0.132, Math.min(hem - 1, 277), lady ? 47 : 53],
      [lady ? 0.009 : older || id === 3 ? -0.113 : -0.031, 0.186, 0.131, hem - 1, 53],
      [lady ? 0.005 : older || id === 3 ? -0.115 : -0.033, 0.012, 0.013, hem - 1, 6],
    ],
    1,
    true,
    0.009,
  )
  let skirt: T.Group | undefined
  if (lady) {
    skirt = group(base)
    form(
      skirt,
      [
        [0.058, 0.163, 0.122, 307, 47],
        [-0.045, 0.192, 0.145, 337, 55],
        [-0.29, 0.211, 0.161, 397, 63],
        [-0.51, 0.251, 0.191, 469, 75],
        [-0.772, 0.282, 0.236, 552, 87],
        [-0.828, 0.308, 0.265, 576, 89],
        [-0.841, 0.284, 0.263, 581, 87],
      ],
      1,
      false,
      0.025,
    )
  }
  const joints = sides.map((s) => {
    const arm = group(base, 0.189 * s, 0.461)
    const elbow = sleeve(arm, id, s, distant)
    const palm = id === 4 ? 327 : 337
    form(
      elbow,
      [
        [-0.211, 0.031, 0.038, palm - 15, 6, 119, 0.013],
        [-0.267, 0.031, 0.034, palm - 14, 7, 120, 0.013],
        [-0.303, 0.034, 0.045, palm - 3, 7, 120, 0.012],
        [-0.336, 0.031, 0.041, palm + 4, 7, 123, 0.011],
        [distant ? -0.392 : -0.349, 0.026, 0.032, palm + 6, 5, 124, 0.009],
      ],
      s,
    )
    if (!distant) {
      for (let i = 0; i < 4; i++) {
        const len = [0.381, 0.399, 0.404, 0.393][i],
          z = (i - 1.5) * 0.018
        form(
          elbow,
          [
            [-0.333, 0.01, 0.011, palm + 2, 3, 123, 0.01, z],
            [-0.356, 0.01, 0.009, palm + 10, 3, 124, 0.008, z],
            [-0.371, 0.009, 0.009, palm + 12, 3, 124, 0.003, z],
            [-len, 0.007, 0.008, palm + 13, 3, 124, -0.013, z],
            [-len - 0.004, 0.001, 0.001, palm + 13, 2, 124, -0.017, z],
          ],
          s,
        )
      }
      form(
        elbow,
        [
          [-0.294, 0.011, 0.013, palm - 6, 3, 120, 0.009, 0.034],
          [-0.327, 0.012, 0.015, palm - 2, 3, 119, -0.006, 0.05],
          [-0.351, 0.005, 0.007, palm + 5, 3, 120, -0.013, 0.054],
        ],
        s,
      )
    }
    arm.rotation.z = s * 0.049
    const leg = group(root, 0.092 * s, 0.898),
      knee = group(leg, 0, -0.421, 0)
    if (!lady) {
      form(
        leg,
        [
          [0.102, 0.067, 0.092, 271, 22, 29],
          [0.052, 0.091, 0.12, 296, 25, 31],
          [0, 0.094, 0.124, 323, 25, 32],
          [-0.136, 0.09, 0.117, 364, 24, 34],
          [-0.244, 0.084, 0.099, 398, 21, 36],
          [-0.389, 0.07, 0.077, 444, 17, 39],
          [-0.451, 0.068, 0.075, 465, 16, 41],
        ],
        s,
        false,
        0.015,
      )
      form(
        knee,
        [
          [0.044, 0.064, 0.072, 435, 16, 39],
          [0, 0.071, 0.079, 458, 17, 41],
          [-0.103, 0.072, 0.086, 487, 17, 43],
          [-0.202, 0.071, 0.082, 522, 16, 45],
          [-0.291, 0.069, 0.075, 555, 17, 46],
          [-0.337, 0.072, 0.081, 571, 14, 47],
          [-0.394, 0.069, 0.077, 581, 14, 47],
        ],
        s,
        false,
        0.023,
      )
    }
    form(
      knee,
      [
        [-0.342, 0.052, 0.071, 580, 12, 47],
        [-0.402, 0.062, 0.104, 593, 13, 49, 0, 0.021],
        [-0.433, 0.067, 0.151, 602, 15, 53, 0.007, 0.06],
        [-0.467, 0.068, 0.15, 611, 14, 55, 0.009, 0.06],
        [-0.477, 0.061, 0.135, 613, 13, 55, 0.009, 0.06],
        [-0.478, 0.001, 0.002, 613, 1, 55, 0.009, 0.06],
      ],
      s,
    )
    return { s, arm, leg, elbow, knee }
  })
  return { base, head, joints, skirt, blink }
}
