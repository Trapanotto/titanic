import * as T from 'three'
import { onPhone } from './assets.ts'
import { clamp, group, type Tick, type XYZ } from './craft.ts'

// Two animals that belong to the ship's company: a passenger's Airedale out on
// deck and the cat that keeps the mail room free of mice. Each body is one soft
// surface drawn round a few rounded bones, with a coat of short hairs on top.
type Bone = { a: XYZ; b: XYZ; ra: number; rb: number; flat?: XYZ }
type Coat = (x: number, y: number, z: number) => T.Color
const bone = (a: XYZ, b: XYZ, ra: number, rb = ra, flat?: XYZ): Bone => ({ a, b, ra, rb, flat })
const mirrored = (list: Bone[]) =>
  list.flatMap((one) => {
    const turn = ([x, y, z]: XYZ): XYZ => [-x, y, z]
    return [one, { ...one, a: turn(one.a), b: turn(one.b) }]
  })
function distance({ a, b, ra, rb, flat }: Bone, x: number, y: number, z: number) {
  const [fx, fy, fz] = flat ?? [1, 1, 1]
  const bx = (b[0] - a[0]) * fx,
    by = (b[1] - a[1]) * fy,
    bz = (b[2] - a[2]) * fz
  const px = (x - a[0]) * fx,
    py = (y - a[1]) * fy,
    pz = (z - a[2]) * fz
  const h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz + 1e-9))
  return Math.hypot(px - h * bx, py - h * by, pz - h * bz) - ra - (rb - ra) * h
}
// Surface nets: one point in every cell the skin passes through.
function skin(bones: Bone[], cell: number, melt: number, coat: Coat) {
  const box = new T.Box3()
  for (const { a, b, ra, rb } of bones) {
    const r = Math.max(ra, rb) + melt + cell * 2
    for (const p of [a, b])
      box.union(
        new T.Box3(new T.Vector3(p[0] - r, p[1] - r, p[2] - r), new T.Vector3(p[0] + r, p[1] + r, p[2] + r)),
      )
  }
  const size = box.getSize(new T.Vector3()).divideScalar(cell).ceil(),
    [nx, ny, nz] = [size.x + 1, size.y + 1, size.z + 1]
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k)
  const field = new Float32Array(nx * ny * nz).fill(1)
  // Only the neighbourhood of each bone is measured.
  for (const one of bones) {
    const r = Math.max(one.ra, one.rb) + melt + cell * 2
    const lo = [0, 1, 2].map((i) =>
      Math.max(0, Math.floor((Math.min(one.a[i], one.b[i]) - r - box.min.getComponent(i)) / cell)),
    )
    const hi = [0, 1, 2].map((i) =>
      Math.min(
        [nx, ny, nz][i] - 1,
        Math.ceil((Math.max(one.a[i], one.b[i]) + r - box.min.getComponent(i)) / cell),
      ),
    )
    for (let k = lo[2]; k <= hi[2]; k++)
      for (let j = lo[1]; j <= hi[1]; j++)
        for (let i = lo[0]; i <= hi[0]; i++) {
          const d = distance(one, box.min.x + i * cell, box.min.y + j * cell, box.min.z + k * cell)
          const n = at(i, j, k),
            e = field[n],
            h = Math.max(melt - Math.abs(d - e), 0) / melt
          field[n] = Math.min(d, e) - h * h * melt * 0.25
        }
  }
  const pos: number[] = [],
    rgb: number[] = [],
    index: number[] = [],
    own = new Int32Array(nx * ny * nz).fill(-1)
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        // Nearly all cells lie wholly inside or outside.
        const m = at(i, j, k)
        const inside =
          Number(field[m] < 0) +
          Number(field[m + 1] < 0) +
          Number(field[m + nx] < 0) +
          Number(field[m + nx + 1] < 0) +
          Number(field[m + nx * ny] < 0) +
          Number(field[m + nx * ny + 1] < 0) +
          Number(field[m + nx * ny + nx] < 0) +
          Number(field[m + nx * ny + nx + 1] < 0)
        if (inside === 0 || inside === 8) continue
        let sx = 0,
          sy = 0,
          sz = 0,
          n = 0
        for (let e = 0; e < 12; e++) {
          // Twelve edges: the axis, and the corner it starts from.
          const axis = e >> 2,
            u = e & 1,
            v = (e >> 1) & 1
          const p = axis === 0 ? [0, u, v] : axis === 1 ? [u, 0, v] : [u, v, 0]
          const q = [...p]
          q[axis] = 1
          const a = field[at(i + p[0], j + p[1], k + p[2])],
            b = field[at(i + q[0], j + q[1], k + q[2])]
          if (a < 0 === b < 0) continue
          const t = a / (a - b)
          sx += p[0] + (q[0] - p[0]) * t
          sy += p[1] + (q[1] - p[1]) * t
          sz += p[2] + (q[2] - p[2]) * t
          n++
        }
        if (!n) continue
        own[at(i, j, k)] = pos.length / 3
        const x = box.min.x + (i + sx / n) * cell,
          y = box.min.y + (j + sy / n) * cell,
          z = box.min.z + (k + sz / n) * cell
        pos.push(x, y, z)
        rgb.push(...coat(x, y, z).toArray())
      }
  const steps = [1, nx, nx * ny]
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const n = at(i, j, k)
        for (let axis = 0; axis < 3; axis++) {
          const a = field[n] < 0,
            b = field[n + steps[axis]] < 0
          if (a === b) continue
          const u = steps[(axis + 1) % 3],
            v = steps[(axis + 2) % 3]
          const q = [own[n - u - v], own[n - v], own[n], own[n - u]]
          if (q.some((c) => c < 0)) continue
          if (a) index.push(q[0], q[1], q[2], q[0], q[2], q[3])
          else index.push(q[0], q[2], q[1], q[0], q[3], q[2])
        }
      }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

// The same skin once more for every layer of the coat. In each layer the hairs
// that are long enough show as dots, which join into strands.
const layers = 14
type Trim = (x: number, y: number, z: number) => number
function coated(g: T.BufferGeometry, trim?: Trim) {
  const n = g.attributes.position.count
  const out = new T.BufferGeometry()
  for (const name of ['position', 'normal', 'color']) {
    const from = g.attributes[name].array as Float32Array,
      all = new Float32Array(from.length * layers)
    for (let i = 0; i < layers; i++) all.set(from, i * from.length)
    out.setAttribute(name, new T.BufferAttribute(all, 3))
  }
  const level = new Float32Array(n * layers)
  for (let i = 0; i < level.length; i++) level[i] = (1 + Math.floor(i / n)) / layers
  out.setAttribute('level', new T.BufferAttribute(level, 1))
  // How long the hair is here, against the rest of the coat.
  const long = new Float32Array(n * layers).fill(1),
    p = g.attributes.position
  if (trim) for (let i = 0; i < long.length; i++) long[i] = trim(p.getX(i % n), p.getY(i % n), p.getZ(i % n))
  out.setAttribute('trimmed', new T.BufferAttribute(long, 1))
  const from = g.index!.array,
    index = new Uint32Array(from.length * layers)
  for (let i = 0; i < layers; i++)
    for (let j = 0; j < from.length; j++) index[i * from.length + j] = from[j] + i * n
  out.setIndex(new T.BufferAttribute(index, 1))
  return out
}
const noise = `
  float speck(vec3 p){p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}
  float soft(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(mix(speck(i),speck(i+vec3(1,0,0)),f.x),mix(speck(i+vec3(0,1,0)),speck(i+vec3(1,1,0)),f.x),f.y),
      mix(mix(speck(i+vec3(0,0,1)),speck(i+vec3(1,0,1)),f.x),mix(speck(i+vec3(0,1,1)),speck(i+vec3(1,1,1)),f.x),f.y),f.z);}\n`
// `length` in metres, `curl` how much the hairs wander, `comb` where they lie.
function pelt(length: number, curl: number, comb: XYZ, hairs: boolean) {
  // A cat's coat is finer than a terrier's.
  const fine = curl < 0.01 ? 780 : 460
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 })
  const vec = (v: XYZ) => `vec3(${v.map((n) => n.toFixed(4)).join(',')})`
  m.customProgramCacheKey = () => ['pelt', length, curl, comb, hairs].join()
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      (hairs ? 'attribute float level;attribute float trimmed;' : '') +
      'varying vec3 seat;varying float tip;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        seat=position;tip=${hairs ? 'level' : '0.'};
        ${hairs ? `transformed+=(normal*level+${vec(comb)}*level*level)*trimmed*${length.toFixed(5)};` : ''}`,
      )
    s.fragmentShader =
      'varying vec3 seat;varying float tip;' +
      noise +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 at=seat+(vec3(soft(seat*61.),soft(seat*61.+9.),soft(seat*61.+17.))-.5)*${curl.toFixed(4)}*(.35+tip);
        vec3 cell=at*${fine}.;
        float hair=speck(floor(cell)+3.),tuft=soft(seat*92.);
        ${hairs ? 'float slim=length(fract(cell)-.5);if(hair*(.55+.75*tuft)<tip||slim>.78-.45*tip)discard;' : ''}
        // Deep between the hairs it is dark. The tips are bleached a little.
        diffuseColor.rgb*=(${hairs ? '.42+.72*tip' : '.42'})*(.72+.42*tuft)*(.82+.36*hair);`,
      )
  }
  return m
}

type Part = { near: T.Group; bare: T.Mesh; hair?: T.Mesh }
function part(
  parent: T.Group,
  g: T.BufferGeometry,
  length: number,
  curl: number,
  comb: XYZ,
  trim?: Trim,
): Part {
  const near = group(parent)
  const bare = new T.Mesh(g, pelt(length, curl, comb, false))
  bare.castShadow = bare.receiveShadow = true
  near.add(bare)
  if (onPhone()) {
    bare.material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })
    return { near, bare }
  }
  const hair = new T.Mesh(coated(g, trim), pelt(length, curl, comb, true))
  hair.receiveShadow = true
  near.add(hair)
  return { near, bare, hair }
}
const wet = new T.MeshStandardMaterial({ color: 0x0b0908, roughness: 0.12 })
const nose = new T.MeshStandardMaterial({ color: 0x15110f, roughness: 0.38 })
const ball = new T.SphereGeometry(1, 20, 14)
function bead(parent: T.Object3D, material: T.Material, at: XYZ, size: XYZ) {
  const m = new T.Mesh(ball, material)
  m.position.set(...at)
  m.scale.set(...size)
  parent.add(m)
  return m
}
const mix = (a: T.Color, b: T.Color, t: number) => a.clone().lerp(b, clamp(t))
const ramp = (x: number, a: number, b: number) => T.MathUtils.smoothstep((x - a) / (b - a), 0, 1)

export type Animal = {
  kind: 'dog' | 'cat' | 'top'
  object: T.Group
  // Height of the head above its place, for the hand that reaches for it.
  head: number
  pet: () => void
}
// Tan legs, chest and head under a black saddle.
const tan = new T.Color(0x9a5a2a),
  saddle = new T.Color(0x2e2a28)
const airedale: { body?: T.BufferGeometry; head?: T.BufferGeometry; tail?: T.BufferGeometry } = {}
export function dog(parent: T.Group, ticks: Tick[], eye: T.Vector3): Animal {
  const object = group(parent)
  airedale.body ??= skin(
    [
      bone([0, 0.13, -0.17], [0, 0.2, -0.13], 0.098, 0.106),
      bone([0, 0.2, -0.13], [0, 0.36, 0], 0.104, 0.112, [1.14, 1, 1]),
      bone([0, 0.36, 0], [0, 0.45, 0.055], 0.116, 0.092, [1.12, 1, 1]),
      bone([0, 0.46, 0.05], [0, 0.625, 0.1], 0.082, 0.054),
      ...mirrored([
        bone([0.066, 0.4, 0.06], [0.078, 0.25, 0.035], 0.055, 0.038),
        bone([0.078, 0.25, 0.035], [0.078, 0.06, 0.088], 0.034, 0.03),
        bone([0.078, 0.03, 0.092], [0.08, 0.026, 0.122], 0.031, 0.026),
        bone([0.085, 0.16, -0.13], [0.122, 0.175, 0.0], 0.082, 0.052),
        bone([0.122, 0.165, 0], [0.118, 0.05, -0.1], 0.044, 0.03),
        bone([0.118, 0.03, -0.1], [0.12, 0.028, 0.035], 0.028, 0.03),
      ]),
    ],
    0.0125,
    0.035,
    (x, y, z) => {
      const back = ramp(z - (y - 0.2) * 0.42, 0.055, -0.03) * ramp(y, 0.13, 0.27)
      return mix(tan, saddle, back * (1 - ramp(Math.abs(x), 0.13, 0.17) * ramp(y, 0.26, 0.18)))
    },
  )
  airedale.tail ??= skin(
    [
      bone([0, 0, 0], [0, 0.075, -0.03], 0.026, 0.024),
      bone([0, 0.075, -0.03], [0, 0.165, -0.012], 0.024, 0.014),
    ],
    0.007,
    0.02,
    (_, y, z) => mix(tan, saddle, ramp(z + y * 0.1, 0.004, -0.016)),
  )
  // The long square face, eyebrows and beard.
  airedale.head ??= skin(
    [
      bone([0, 0.03, -0.012], [0, 0.034, 0.045], 0.052, 0.045),
      bone([0, 0.018, 0.05], [0, 0.002, 0.152], 0.039, 0.027),
      bone([0, -0.012, 0.09], [0, -0.028, 0.15], 0.027, 0.024),
      bone([0, -0.045, 0.132], [0, -0.038, 0.15], 0.017, 0.016),
      ...mirrored([
        bone([0.021, 0.053, 0.066], [0.026, 0.046, 0.082], 0.012, 0.009),
        bone([0.016, 0, 0.142], [0.024, -0.03, 0.146], 0.016, 0.012),
        // The ears fold forward and hang beside the eyes.
        bone([0.038, 0.074, -0.012], [0.062, 0.073, 0.016], 0.014, 0.012),
        bone([0.062, 0.07, 0.016], [0.069, 0.026, 0.042], 0.021, 0.007, [2.4, 1, 1]),
      ]),
    ],
    0.0052,
    0.014,
    (x, y, z) =>
      mix(tan, saddle, 0.55 * ramp(Math.abs(x), 0.05, 0.064) * ramp(y, 0.02, 0.05) + 0.1 * ramp(z, 0.1, 0)),
  )
  const body = part(object, airedale.body, 0.017, 0.022, [0, -0.7, -0.25])
  const tail = group(object, 0, 0.115, -0.248),
    brush = part(tail, airedale.tail, 0.015, 0.014, [0, 0.2, -0.3])
  const head = group(object, 0, 0.655, 0.1),
    // Clipped round the eyes and on the ears.
    face = part(head, airedale.head, 0.0115, 0.012, [0, -0.6, 0.5], (x, y, z) => {
      const eye = Math.exp(
        -(((Math.abs(x) - 0.031) / 0.013) ** 2 + ((y - 0.034) / 0.012) ** 2 + ((z - 0.084) / 0.02) ** 2),
      )
      return (
        (1 - 0.92 * eye) * (1 - 0.55 * ramp(Math.abs(x), 0.05, 0.062)) * (1 + 0.5 * ramp(y, -0.01, -0.03))
      )
    })
  for (const s of [-1, 1]) {
    bead(head, wet, [s * 0.0325, 0.0365, 0.0825], [0.0096, 0.0096, 0.009])
    bead(head, nose, [s * 0.0055, 0.012, 0.187], [0.009, 0.0085, 0.008])
  }
  bead(head, nose, [0, 0.0135, 0.184], [0.0135, 0.0105, 0.0105])
  // A leather collar with its ring.
  const strap = new T.Mesh(
    new T.TorusGeometry(0.076, 0.0085, 8, 40).scale(1, 1, 2.1),
    new T.MeshStandardMaterial({ color: 0x5b2116, roughness: 0.52 }),
  )
  strap.position.set(0, 0.56, 0.078)
  strap.rotation.x = Math.PI / 2 - 0.3
  strap.castShadow = true
  object.add(strap)
  let petted = -99,
    now = 0,
    glad = 0,
    look = 0
  const place = new T.Vector3()
  ticks.push((t, dt) => {
    now = t
    object.getWorldPosition(place)
    const d = place.distanceTo(eye)
    for (const p of [body, brush, face]) if (p.hair) p.hair.visible = d < 7
    if (d > 45) return
    const since = t - petted
    glad += ((since < 5 ? 1 : d < 3.2 ? 0.45 : 0.06) - glad) * (1 - Math.exp(-dt * 3))
    // It turns to whoever comes close, otherwise to what goes on around it.
    const towards = object.worldToLocal(place.copy(eye))
    const yaw = Math.atan2(towards.x, towards.z)
    const wander = 0.55 * Math.sin(t * 0.31) + 0.3 * Math.sin(t * 0.73 + 1)
    const aim = d < 4 && Math.abs(yaw) < 1.9 ? clamp(yaw, -1.05, 1.05) : wander
    look += (aim - look) * (1 - Math.exp(-dt * 3.4))
    const pant = Math.sin(t * (glad > 0.5 ? 13 : 2.3))
    head.rotation.set(
      -0.08 - 0.42 * glad + 0.012 * pant,
      look,
      0.16 * glad * Math.sin(t * 1.1) + 0.05 * Math.sin(t * 0.43),
    )
    tail.rotation.set(0.1 * glad, 0, (0.09 + 0.55 * glad) * Math.sin(t * (3 + 11 * glad)))
    body.near.scale.set(1 + 0.006 * pant, 1, 1 + 0.004 * pant)
  })
  return { kind: 'dog', object, head: 0.66, pet: () => void (petted = now) }
}

const tabby = {
  body: undefined as T.BufferGeometry | undefined,
  head: undefined as T.BufferGeometry | undefined,
}
const fur = new T.Color(0x9a8468),
  stripe = new T.Color(0x2c241d),
  bib = new T.Color(0xcfc5b4),
  inner = new T.Color(0xb98f7e)
export function cat(parent: T.Group, ticks: Tick[], eye: T.Vector3): Animal {
  const object = group(parent)
  // Curled up: the back runs round in an arc, the tail closes the circle.
  const arc = (a: number, r: number, y: number): XYZ => [r * Math.sin(a), y, r * Math.cos(a)]
  const back: Bone[] = []
  const thick = [0.045, 0.057, 0.066, 0.071, 0.074, 0.075, 0.07]
  for (let i = 0; i < 6; i++)
    back.push(
      bone(
        arc(0.95 + i * 0.62, 0.107, thick[i] * 0.92),
        arc(0.95 + (i + 1) * 0.62, 0.107, thick[i + 1] * 0.92),
        thick[i],
        thick[i + 1],
      ),
    )
  const tail: Bone[] = []
  for (let i = 0; i < 7; i++)
    tail.push(
      bone(
        arc(4.7 + i * 0.29, 0.176 - i * 0.004, 0.022),
        arc(4.99 + i * 0.29, 0.172 - i * 0.004, 0.021),
        0.021 - i * 0.0011,
        0.02 - i * 0.0011,
      ),
    )
  tabby.body ??= skin(
    [
      ...back,
      ...tail,
      // Haunch, tucked paws and the fill in the middle.
      bone(arc(4.35, 0.115, 0.062), arc(4.95, 0.1, 0.05), 0.064, 0.045),
      bone(arc(5.2, 0.11, 0.02), arc(5.75, 0.105, 0.018), 0.02, 0.018),
      bone(arc(1.1, 0.07, 0.03), arc(0.1, 0.085, 0.022), 0.026, 0.018),
      bone([0, 0.03, 0], [0, 0.032, 0.03], 0.055),
    ],
    0.0082,
    0.02,
    (x, y, z) => {
      const a = Math.atan2(x, z),
        r = Math.hypot(x, z)
      const bars = Math.sin(a * 17 + 2.2 * Math.sin(r * 42) + 0.8 * Math.sin(y * 60))
      const spine = Math.exp(-(((y - 0.135) / 0.018) ** 2))
      return mix(
        mix(fur, stripe, 0.75 * ramp(bars, 0.15, 0.75) + 0.5 * spine),
        bib,
        r < 0.06 && y < 0.07 ? 0.7 : 0,
      )
    },
  )
  tabby.head ??= skin(
    [
      bone([-0.007, 0.004, 0.001], [0.007, 0.004, 0.001], 0.038, 0.038),
      bone([0, -0.01, 0.028], [0, -0.012, 0.036], 0.017, 0.0135),
      ...mirrored([
        bone([0.009, -0.013, 0.034], [0.011, -0.014, 0.036], 0.0105, 0.01),
        bone([0.021, -0.006, 0.018], [0.022, -0.008, 0.02], 0.016),
        bone([0.022, 0.03, -0.002], [0.034, 0.072, -0.004], 0.0145, 0.0022, [1, 1, 2.1]),
        bone([0.036, 0.024, -0.002], [0.036, 0.07, -0.004], 0.01, 0.0022, [1, 1, 2.1]),
      ]),
    ],
    0.0036,
    0.008,
    (x, y, z) => {
      // Pale inside the ears, dark along their edge.
      if (y > 0.046) return mix(stripe, z > 0.0005 ? inner : fur, z > 0.0005 ? 0.85 : 0.35)
      const bars =
        ramp(Math.sin(Math.abs(x) * 390 + 1.2), 0.45, 0.95) * ramp(y, 0.017, 0.026) * ramp(z, -0.03, -0.005)
      const lids =
        Math.exp(-(((Math.abs(x) - 0.0175) / 0.011) ** 2 + ((y - 0.007) / 0.009) ** 2)) * ramp(z, 0.02, 0.03)
      const cheek =
        ramp(Math.sin(y * 330 + Math.abs(x) * 120), 0.4, 0.9) *
        ramp(Math.abs(x), 0.022, 0.03) *
        ramp(y, 0.02, 0.005)
      return mix(
        mix(fur, stripe, 0.8 * Math.max(bars, 0.7 * cheek)),
        bib,
        Math.max(0.65 * lids, ramp(y, 0, -0.012) * ramp(z, 0.012, 0.03)),
      )
    },
  )
  const body = part(object, tabby.body, 0.011, 0.005, [-0.2, -0.5, -0.2])
  const head = group(object, 0.03, 0.062, 0.128),
    face = part(head, tabby.head, 0.0062, 0.003, [0, -0.2, -0.7], (x, y, z) =>
      z > 0.02 && y < 0.02
        ? 0.22 + 0.3 * ramp(Math.abs(x), 0.015, 0.03)
        : y > 0.036
          ? 0.16
          : z > 0.012 && y < 0.03
            ? 0.4
            : 0.9,
    )
  object.scale.setScalar(0.94)
  head.scale.setScalar(1.28)
  const iris = new T.MeshStandardMaterial({ color: 0x9aa13a, roughness: 0.1 })
  const eyes = [-1, 1].map((s) => {
    const g = group(head, s * 0.0172, 0.0075, 0.0362)
    g.rotation.set(-0.12, s * 0.4, 0)
    bead(g, iris, [0, 0, 0], [0.0084, 0.0084, 0.0056])
    bead(g, wet, [0, 0, 0.002], [0.0034, 0.0072, 0.0043])
    // Asleep, only the dark seam of the lid shows.
    const lid = bead(head, nose, [s * 0.0175, 0.005, 0.0405], [0.0084, 0.0012, 0.002])
    lid.rotation.set(0, s * 0.42, s * 0.18)
    return { g, lid }
  })
  bead(
    head,
    new T.MeshStandardMaterial({ color: 0x8a4a40, roughness: 0.5 }),
    [0, -0.0045, 0.0505],
    [0.005, 0.0034, 0.0034],
  )
  const whisker = new T.CylinderGeometry(0.00012, 0.0003, 0.05, 4).translate(0, 0.025, 0)
  const white = new T.MeshStandardMaterial({ color: 0xe8e2d6, roughness: 0.6 })
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const m = new T.Mesh(whisker, white)
      m.position.set(s * 0.012, -0.011 - i * 0.003, 0.042)
      m.rotation.set(0.12, 0, -s * (1.42 + i * 0.17))
      head.add(m)
    }
  let petted = -99,
    now = 0,
    awake = 0
  const place = new T.Vector3()
  ticks.push((t, dt) => {
    now = t
    const d = object.getWorldPosition(place).distanceTo(eye)
    for (const p of [body, face]) if (p.hair) p.hair.visible = d < 5
    if (d > 25) return
    awake += ((t - petted < 9 ? 1 : 0) - awake) * (1 - Math.exp(-dt * 2.2))
    const breath = Math.sin(t * 1.9)
    body.near.scale.set(1 + 0.008 * breath, 1 + 0.024 * breath, 1 + 0.008 * breath)
    const towards = object.worldToLocal(place.copy(eye))
    const yaw = clamp(Math.atan2(towards.x - head.position.x, towards.z - head.position.z), -0.9, 0.9)
    // Asleep the chin lies on the paws, turned towards the tail.
    head.position.y = 0.055 + 0.055 * awake + 0.002 * breath
    head.rotation.set(
      0.24 * (1 - awake) - 0.8 * awake,
      -0.55 * (1 - awake) + yaw * awake,
      0.34 * (1 - awake) + 0.14 * awake * Math.sin(t * 1.3),
    )
    const blink = Math.sin(t * 0.9) > 0.985 ? 0.1 : 1
    for (const { g, lid } of eyes) {
      const open = T.MathUtils.smoothstep(awake, 0.35, 0.9) * blink
      g.visible = open > 0.05
      g.scale.y = Math.max(0.05, open * 0.82)
      lid.visible = open <= 0.05
    }
  })
  return { kind: 'cat', object, head: 0.1, pet: () => void (petted = now) }
}
// The animal within reach that somebody looks at.
export function animalAt(list: Animal[], x: number, z: number, yaw: number, height: number) {
  return list.find(({ object }) => {
    const p = object.getWorldPosition(new T.Vector3())
    const dx = p.x - x,
      dz = p.z - z,
      d = Math.hypot(dx, dz)
    return (
      d < 1.5 && Math.abs(p.y - height) < 2 && (-dx * Math.sin(yaw) - dz * Math.cos(yaw)) / (d + 1e-6) > 0.72
    )
  })
}
