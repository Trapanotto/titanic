import * as T from 'three'
import { castSolid } from './stableShadow.ts'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { cast, fabric } from './cast.ts'
import { neck } from './profile.ts'
import { fasten, lapels } from './haberdashery.ts'
import { hand } from './hands.ts'
import { breeches } from './trousers.ts'
import { sleeve } from './sleeves.ts'
import { nap, napInSun, woven } from './weave.ts'
import { leatherShoes } from './cobbler.ts'
import { portrait, coordinate } from './portrait.ts'
import { distantLikeness, hasLikeness, likeness } from './likeness.ts'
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
    s.fragmentShader.replace('#include <lights_fragment_end>', napInSun).replace(
      '#include <map_fragment>',
      `
 vec2 at=vMapUv;
 vec3 c=at.x>2.?texture2D(coatMap,at-vec2(2.,0.)).rgb:at.x>1.?texture2D(verso,at-vec2(1.,0.)).rgb:texture2D(map,at).rgb;
 c.g=min(c.g,max(c.r,c.b)*1.08+.001);` + nap,
    )
}
const cache = new Map<string, T.BufferGeometry>()
const closeCloth = cloth.clone()
// The two source photographs have different lighting. Feather them at
// the sewing line using the matching position on the opposite panel.
closeCloth.onBeforeCompile = (shader, renderer) => {
  cloth.onBeforeCompile(shader, renderer)
  shader.vertexShader =
    'attribute vec3 joining; varying vec3 vJoining;\n' +
    shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vJoining = joining;')
  shader.fragmentShader =
    'varying vec3 vJoining;\n' +
    shader.fragmentShader.replace(
      'c.g=min(c.g,',
      `if(vJoining.z > 0.) {
      vec2 facing = vJoining.xy;
      vec3 edge = facing.x>2.?texture2D(coatMap, facing-vec2(2.,0.)).rgb:
        facing.x>1.?texture2D(verso, facing-vec2(1.,0.)).rgb:texture2D(map,facing).rgb;
      c = mix(c,edge,vJoining.z);
    }
    c.g=min(c.g,`,
    )
}
woven(closeCloth)
// The photographed coats are padded wide. Next to them the heads looked small.
export function stature(identity: number) {
  const { build = 1, coat } = cast[identity]
  return coat === 1 ? { build, crown: 1.015 } : { build: build * 0.945, crown: 1.04 }
}
export function dress(root: T.Group, id: number, distant = false, identity = id) {
  const member = cast[identity]
  const lady = id === 1,
    worker = id === 4,
    older = id === 5
  root.userData.figure = true
  const base = group(root, 0, 0.91),
    head = group(base, 0, worker ? 0.59 : 0.607, 0.031)
  const { build, crown } = stature(identity)
  base.scale.set(build, 1, 1 + (build - 1) * 0.9)
  head.scale.set(crown / build, crown, crown / base.scale.z)
  const row = id >= 3 ? 630 : 0,
    center = [208, 625, 1043, 211, 625, 1045][id]
  let index = 0
  function form(parent: T.Object3D, rows: Slice[], s = 1, coat = false, folds = 0, knee?: T.Group) {
    const key = (distant ? 'far' : 'near') + id + '-' + index++
    const trouser = !coat && !lady && rows[0][3] === 271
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
            const ripple = Math.cos(15 * angle + y * 2) + 0.45 * Math.sin(8 * angle - 3 * y)
            // Pressed front crease, kneecap and fabric bunching above the shoe.
            const knee = Math.exp(-(((y + 0.425) / 0.071) ** 2))
            const shoe = Math.exp(-(((y + 0.771) / 0.05) ** 2))
            const line = Math.max(0, cos) ** 35
            const crease = trouser
              ? 0.054 * line + (0.077 * shoe + 0.051 * knee) * Math.cos(y * 113 + 2.6 * cos + 1.5 * s * sine)
              : 0
            // Slightly asymmetric gathers and side seams. The skirt flares
            // gradually, with folds launched from the hips, not the hem.
            const jacquard =
              lady && !coat
                ? (0.037 * Math.cos(angle * 9 + 0.34 * Math.sin(y * 3.6)) +
                    0.013 * Math.sin(13 * angle + y)) *
                  T.MathUtils.smoothstep(-y, -0.07, 0.26)
                : 0
            const r = 1 + folds * ripple + crease + jacquard
            const tuck = trouser ? T.MathUtils.smoothstep(y, -0.17, 0.028) : 0
            const px = x * s + w * r * sine * (1 - (worker ? 0 : 0.105) * tuck) - s * 0.009 * tuck
            let pz = h * r * cos * (1 - (worker ? 0 : 0.147) * tuck) + z
            if (coat && i > 3 && i < 11) {
              // The fitted waist draws into the small of the back. Allow
              // ease over the shoulder blades and the curved princess seams.
              const dart = Math.exp(-(((Math.abs(sine) - 0.52) / 0.21) ** 2))
              const bust = Math.exp(-(((y - 0.359) / 0.084) ** 2))
              const waist = Math.exp(-(((y - 0.218) / 0.086) ** 2))
              if (back) pz += (0.011 * waist - 0.007 * bust * dart) * -cos
              else pz += ((0.008 + (lady ? 0.016 : 0.004) * dart) * bust - 0.003 * waist * dart) * cos
            }
            const idx = pos.length / 3
            const vent =
              coat && i === 11 && !lady && id !== 2 && id !== 3 && id !== 4
                ? (back ? 0.033 : 0.067) * Math.exp(-((sine / 0.32) ** 2))
                : 0
            // Shape the open throat of the work shirt around the neck.
            // At the sides the stand rises towards the nape.
            const opening =
              worker && coat && i < 4 ? (1 - i / 4) * (0.033 + 0.022 * Math.max(0, cos) ** 4) : 0
            if (opening) pz += Math.max(0, cos) * opening * 0.18
            pos.push(px, y + vent - opening, pz)
            if (coat && !back) {
              const v = [6, 24, 38, 58, 78, 116, 163, 212, 281, 342, 409, 464, 471][i]
              const radius = (
                worker
                  ? [53, 65, 83, 103, 130, 145, 144, 140, 134, 131, 137, 145, 13]
                  : [34, 43, 59, 84, 116, 124, 125, 120, 109, 117, 135, 141, 13]
              )[i]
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
      if (trouser && !distant) {
        // Keep the waistband underneath the turning jacket. Transfer
        // the swing of the thigh into the fabric below its hem.
        const end = older || id === 3 ? -0.043 : -0.005
        const weights: number[] = [],
          bones: number[] = []
        for (let i = 1; i < pos.length; i += 3) {
          const waist = T.MathUtils.smoothstep(pos[i], end - 0.118, end)
          const knee = T.MathUtils.smoothstep(-pos[i], 0.364, 0.48)
          weights.push(waist, 1 - waist - knee, knee, 0)
          bones.push(0, 1, 2, 0)
        }
        geo.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
        geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(bones, 4))
      }
      // Front and back use distinct cloth coordinates, but share the
      // surface normal at both side seams so the light wraps around them.
      const normals = geo.attributes.normal
      const average = new T.Vector3()
      const half = rows.length * (n + 1)
      if (!distant) {
        const joining = new T.BufferAttribute(new Float32Array(half * 6), 3)
        for (let i = 0; i < half; i++) {
          const j = i % (n + 1)
          const other = half + i + n - 2 * j
          const fraction = 0.5 * (1 - T.MathUtils.smoothstep(Math.min(j, n - j), 0, 0.19 * n))
          joining.setXYZ(i, uv[2 * other], uv[2 * other + 1], fraction)
          joining.setXYZ(other, uv[2 * i], uv[2 * i + 1], fraction)
        }
        geo.setAttribute('joining', joining)
      }
      for (let i = 0; i < half; i += n + 1) {
        for (const offset of [0, n]) {
          const a = i + offset,
            b = half + i + n - offset
          average
            .set(
              normals.getX(a) + normals.getX(b),
              normals.getY(a) + normals.getY(b),
              normals.getZ(a) + normals.getZ(b),
            )
            .normalize()
          normals.setXYZ(a, average.x, average.y, average.z)
          normals.setXYZ(b, average.x, average.y, average.z)
        }
      }
      if (lady && !coat && rows[0][3] === 307 && !distant) {
        // The shoes draw the fabric forwards. The travelling wave reaches
        // the hem last. Store these displacements once for every skirt.
        geo.morphTargetsRelative = true
        geo.morphAttributes.position = [-1, 1, 0].map((side) => {
          const delta: number[] = []
          for (let i = 0; i < pos.length; i += 3) {
            const x = pos[i],
              y = pos[i + 1],
              z = pos[i + 2]
            const depth = T.MathUtils.smoothstep(-y, 0.066, 0.82)
            const front = T.MathUtils.smoothstep(z, -0.108, 0.124)
            const bias = Math.exp(-(((x - side * 0.108) / 0.183) ** 2))
            const ripple = depth * Math.sin(Math.atan2(x, z) * 8 - 5 * y)
            if (side === 0) delta.push(0.025 * depth + 0.004 * ripple, 0.003 * ripple, 0.014 * depth)
            else
              delta.push(
                -side * 0.008 * depth * bias,
                depth * (0.031 * bias * front + 0.005 * ripple + 0.008),
                depth * bias * (0.114 * front - 0.042 * (1 - front)) + 0.007 * ripple,
              )
          }
          return new T.Float32BufferAttribute(delta, 3)
        })
      }
      if (coat && !distant) {
        const facing = lapels(geo, id)
        facing.setAttribute(
          'joining',
          new T.BufferAttribute(new Float32Array(facing.attributes.position.count * 3), 3),
        )
        geo = mergeGeometries([geo, facing])
      }
      cache.set(key, geo)
    }
    const material = fabric(
      distant ? cloth : closeCloth,
      coat ? member.jacket : rows[0][3] >= 580 ? undefined : member.lower,
    )
    const m = trouser && !distant ? new T.SkinnedMesh(geo, material) : new T.Mesh(geo, material)
    m.receiveShadow = m.castShadow = true
    parent.add(m)
    if (m instanceof T.SkinnedMesh) {
      const waist = new T.Bone(),
        thigh = new T.Bone(),
        shin = new T.Bone()
      base.add(waist)
      parent.add(thigh)
      knee!.add(shin)
      root.updateWorldMatrix(true, true)
      m.bind(new T.Skeleton([waist, thigh, shin]))
      m.name = 'Pressed trousers'
    }
    if (coat && !distant) fasten(parent, geo, id)
    return m
  }
  const chin = [101, 121, 96, 99, 91, 96][id]
  const real = hasLikeness(identity)
  const blink = !real
    ? portrait(head, identity, distant)
    : distant
      ? distantLikeness(head, identity)
      : likeness(base, head, identity)
  if (!distant && !real) neck(base, head, identity)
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
      [0.491, lady ? 0.197 : 0.209, 0.132, shoulders + 29, 53],
      [0.397, lady ? 0.184 : 0.197, 0.134, shoulders + 48, 52, 0, 0, 0.004],
      [0.321, lady ? 0.169 : 0.181, 0.136, 197, lady ? 39 : 52, 0, 0, 0.01],
      [0.226, lady ? 0.122 : 0.161, 0.115, 228, lady ? 29 : 51],
      [0.149, lady ? 0.132 : 0.166, 0.117, 248, lady ? 33 : 51],
      [
        worker ? 0.079 : 0.066,
        lady ? 0.17 : worker ? 0.173 : 0.187,
        lady ? 0.132 : worker ? 0.123 : 0.143,
        Math.min(hem - 1, 277),
        lady ? 47 : 53,
      ],
      [
        lady ? 0.009 : older || id === 3 ? -0.113 : worker ? 0.076 : -0.04,
        lady ? 0.186 : worker ? 0.158 : 0.198,
        lady ? 0.131 : worker ? 0.113 : 0.152,
        hem - 1,
        53,
      ],
      [lady ? 0.005 : older || id === 3 ? -0.115 : worker ? 0.073 : -0.042, 0.012, 0.013, hem - 1, 6],
    ],
    1,
    true,
    0.009,
  )
  let skirt: T.Group | undefined, drape: number[] | undefined
  if (lady) {
    skirt = group(base)
    drape = form(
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
    ).morphTargetInfluences
  }
  const joints = sides.map((s) => {
    const arm = group(base, (lady ? 0.171 : 0.182) * s, 0.465)
    const elbow = sleeve(arm, id, s, distant, member.jacket)
    const wrist = hand(elbow, id, s, distant, identity)
    arm.rotation.z = s * 0.049
    const leg = group(root, 0.092 * s, 0.898),
      knee = group(leg, 0, -0.421, 0)
    if (worker && !distant) breeches(root, base, leg, knee, s, member.lower)
    if (!lady && (!worker || distant)) {
      form(
        leg,
        [
          [0.088, 0.061, 0.075, 271, 20, 29],
          [0.069, 0.083, 0.101, 289, 23, 31],
          [0.035, 0.091, 0.117, 304, 24, 32],
          [0, 0.093, 0.12, 323, 25, 32],
          [-0.073, 0.093, 0.121, 345, 24, 33],
          [-0.136, 0.089, 0.111, 364, 24, 34],
          [-0.244, 0.084, 0.099, 398, 21, 36],
          [-0.3, 0.078, 0.092, 417, 19, 38],
          [-0.35, 0.074, 0.082, 432, 18, 39],
          ...(!distant
            ? ([
                [-0.383, 0.072, 0.081, 444, 17, 39],
                [-0.409, 0.071, 0.08, 451, 17, 40],
                [-0.426, 0.072, 0.081, 458, 17, 41],
                [-0.441, 0.071, 0.077, 465, 17, 41],
                [-0.46, 0.072, 0.081, 471, 17, 42],
                [-0.487, 0.07, 0.08, 478, 17, 42],
                [-0.524, 0.072, 0.086, 487, 17, 43, 0, -0.004],
                [-0.623, 0.071, 0.082, 522, 16, 45, 0, -0.007],
                [-0.712, 0.069, 0.075, 555, 17, 46],
                [-0.736, 0.069, 0.075, 563, 16, 46],
                [-0.758, 0.072, 0.081, 571, 14, 47],
                [-0.774, 0.069, 0.074, 575, 14, 47],
                [-0.792, 0.073, 0.082, 578, 14, 47],
                [-0.804, 0.071, 0.079, 580, 14, 47],
                [-0.815, 0.07, 0.078, 581, 14, 47],
                [-0.816, 0.064, 0.072, 581, 14, 47],
              ] as Slice[])
            : [[-0.451, 0.068, 0.075, 465, 16, 41] as Slice]),
        ],
        s,
        false,
        0.015,
        knee,
      )
      if (distant)
        form(
          knee,
          [
            [0.044, 0.064, 0.072, 435, 16, 39],
            [0, 0.071, 0.079, 458, 17, 41],
            [-0.103, 0.072, 0.086, 487, 17, 43],
            [-0.202, 0.071, 0.082, 522, 16, 45],
            [-0.291, 0.069, 0.075, 555, 17, 46],
            [-0.337, 0.072, 0.081, 571, 14, 47],
            [-0.353, 0.069, 0.074, 575, 14, 47],
            [-0.371, 0.073, 0.082, 578, 14, 47],
            [-0.394, 0.069, 0.077, 581, 14, 47],
          ],
          s,
          false,
          0.023,
        )
    }
    const ankle = group(knee, 0, -0.394)
    if (!distant) leatherShoes(ankle, s, id)
    else
      form(
        group(ankle, 0, 0.394),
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
    return { s, arm, leg, elbow, knee, wrist, ankle }
  })
  base.traverse((mesh) => {
    if (mesh.castShadow && mesh instanceof T.Mesh) castSolid(mesh)
  })
  return { base, head, joints, skirt, drape, blink }
}
