import * as T from 'three'
import { batten, beam, section, shaft } from './beam.ts'
import { Craft, clamp, cream, pi, rng, sides, type XYZ } from './craft.ts'

export const sheer = (x: number) => 1.65 * Math.pow(Math.abs(x) / 134.53, 4)
const keel = -10.3,
  top = 12.18
const plate = 9.2
export const antifouling = 0x803426,
  black = 0x1c2229
const gilt = 0xd09339

// Four plates of a strake side by side: a double row of rivets along both laps
// and a treble one at the butts, with the streaks that weather leaves on paint.
// The same picture serves as relief.
let sheet: T.CanvasTexture | undefined
function riveted() {
  if (sheet) return sheet
  const w = 2048,
    h = 256,
    c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')!,
    rand = rng(77)
  for (let i = 0; i < 4; i++) {
    const tone = 214 + Math.round(rand() * 20)
    g.fillStyle = `rgb(${tone},${tone},${tone})`
    g.fillRect((i * w) / 4, 0, w / 4, h)
  }
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(${rand() > 0.5 ? '255,255,255' : '96,84,74'},${0.02 + 0.06 * rand()})`
    const y = rand() * h
    g.fillRect(rand() * w, y, 2 + rand() * 9, (h - y) * (0.3 + 0.7 * rand()))
  }
  const rivet = (x: number, y: number) => {
    g.fillStyle = 'rgba(70,66,62,.75)'
    g.fillRect(x - 2, y - 1, 5, 5)
    g.fillStyle = '#fff'
    g.fillRect(x - 2, y - 2, 4, 4)
  }
  for (let x = 6; x < w; x += 13)
    for (const y of [9, 21, h - 21, h - 9]) rivet(x + (y > 15 && y < 240 ? 6 : 0), y)
  for (let i = 0; i < 4; i++) {
    const x = (i * w) / 4
    g.fillStyle = 'rgba(40,38,36,.8)'
    g.fillRect(x, 0, 2, h)
    for (let y = 32; y < h - 26; y += 12) for (const d of [8, 19, 30]) rivet(x + d, y)
  }
  g.fillStyle = 'rgba(48,44,40,.7)'
  g.fillRect(0, h - 4, w, 4)
  sheet = new T.CanvasTexture(c)
  sheet.colorSpace = T.SRGBColorSpace
  sheet.wrapS = sheet.wrapT = T.RepeatWrapping
  sheet.anisotropy = 8
  return sheet
}
let paint: T.MeshStandardMaterial | undefined
export function sidePaint() {
  if (!paint) {
    paint = new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.52,
      metalness: 0.2,
      side: T.DoubleSide,
      map: riveted(),
      bumpMap: riveted(),
      bumpScale: 1.1,
    })
    // The picture is a light grey, so that its rivets can stand out from it.
    paint.color.setScalar(1.28)
    // Laps a few centimetres wide must not grow into black bars far away. Once a
    // pixel covers more than they do, only the mean tone of the plates is left.
    paint.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `vec2 plateX=dFdx(vMapUv)*vec2(36.8,1.5), plateY=dFdy(vMapUv)*vec2(36.8,1.5);
          float plateFar=smoothstep(.022,.075,max(length(plateX),length(plateY)));
          vec4 plateTone=texture2D(map,vMapUv);
          plateTone.rgb=mix(plateTone.rgb,vec3(.68),.62*plateFar);
          diffuseColor*=plateTone;`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          'vec3 plateFlat=normal;\n#include <normal_fragment_maps>\nnormal=normalize(mix(normal,plateFlat,plateFar));',
        )
    }
  }
  return paint
}

// Collects curved patches in one buffer. A patch is a grid of points, and its
// normals come from the surface itself and not from the facets between them.
export class Skin {
  position: number[] = []
  normal: number[] = []
  uv: number[] = []
  color: number[] = []
  index: number[] = []
  patch(
    us: number[],
    vs: number[],
    at: (u: number, v: number) => XYZ,
    tint: (u: number, v: number) => T.Color,
    uv: (u: number, v: number) => [number, number],
    outward: (p: T.Vector3, u: number, v: number) => T.Vector3,
    fair: [number, number] = [0.02, 0.02],
  ) {
    const first = this.position.length / 3,
      a = new T.Vector3(),
      b = new T.Vector3(),
      p = new T.Vector3()
    const [lowU, highU, lowV, highV] = [us[0], us[us.length - 1], vs[0], vs[vs.length - 1]]
    for (const v of vs)
      for (const u of us) {
        p.fromArray(at(u, v))
        this.position.push(p.x, p.y, p.z)
        this.uv.push(...uv(u, v))
        this.color.push(...tint(u, v).toArray())
        a.fromArray(at(Math.min(highU, u + fair[0]), v)).sub(b.fromArray(at(Math.max(lowU, u - fair[0]), v)))
        const across = new T.Vector3()
          .fromArray(at(u, Math.min(highV, v + fair[1])))
          .sub(b.fromArray(at(u, Math.max(lowV, v - fair[1]))))
        const n = a.cross(across)
        const out = outward(p, u, v)
        if (n.lengthSq() < 1e-14) n.copy(out)
        n.normalize()
        if (n.dot(out) < 0) n.negate()
        this.normal.push(n.x, n.y, n.z)
      }
    const w = us.length
    for (let j = 1; j < vs.length; j++)
      for (let i = 1; i < w; i++) {
        const q = first + (j - 1) * w + i
        this.triangle(q - 1, q, q + w - 1)
        this.triangle(q, q + w, q + w - 1)
      }
  }
  // The renderer turns the normal of whatever is seen from its back, so every
  // triangle has to run the way its normals point.
  private triangle(a: number, b: number, c: number) {
    const p = (i: number) => new T.Vector3().fromArray(this.position, i * 3)
    const n = new T.Vector3()
    for (const i of [a, b, c]) n.add(new T.Vector3().fromArray(this.normal, i * 3))
    const o = p(a),
      face = p(b).sub(o).cross(p(c).sub(o))
    if (face.lengthSq() < 1e-12) return
    if (face.dot(n) < 0) this.index.push(a, c, b)
    else this.index.push(a, b, c)
  }
  solid(g: T.BufferGeometry, tint: T.Color) {
    const whole = g.index ? g.toNonIndexed() : g,
      { position, normal } = whole.attributes,
      first = this.position.length / 3
    for (let i = 0; i < position.count; i++) {
      this.position.push(position.getX(i), position.getY(i), position.getZ(i))
      this.normal.push(normal.getX(i), normal.getY(i), normal.getZ(i))
      this.uv.push(position.getX(i) / (4 * plate) + 0.06, 0.5)
      this.color.push(tint.r, tint.g, tint.b)
      this.index.push(first + i)
    }
  }
  build() {
    const g = new T.BufferGeometry()
    g.setIndex(this.index)
    g.setAttribute('position', new T.Float32BufferAttribute(this.position, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(this.normal, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    g.setAttribute('color', new T.Float32BufferAttribute(this.color, 3))
    return g
  }
}

export const spread = (a: number, b: number, n: number) =>
  Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n)

// Laps of the strakes, from the keel to the sheer strake.
const strakes = [
  [-10.3, -9.75],
  [-9.75, -8.3],
  [-8.3, -6.7],
  [-6.7, -5],
  [-5, -3.3],
  [-3.3, -1.6],
  [-1.6, 0.08],
  [0.08, 0.34],
  [0.34, 1.7],
  [1.7, 3.2],
  [3.2, 4.7],
  [4.7, 6.1],
  [6.1, 7.45],
  [7.45, 8.72],
  [8.72, 8.86],
  [8.86, 10.5],
  [10.5, 12.18],
]
export const spot = (x: number, y: number, s: number): XYZ => {
  const frame = section(x, y)
  return [frame.x, y + sheer(x) * clamp(y / 9), s * frame.width]
}
const paintAt = (y: number) =>
  y < 0.34 ? antifouling : y < 8.72 ? black : y < 8.86 ? gilt : cream
// `rise` is the height of the rows, `bend` moves points of the finished shell.
export function strake(
  skin: Skin,
  stations: number[],
  rise: number,
  bend: (p: XYZ, s: number) => XYZ = (p) => p,
) {
  const tint = new T.Color()
  for (const s of sides)
    for (const [i, [low, high]] of strakes.entries()) {
      const outer = i % 2 && high - low > 0.5
      const skinDepth = outer ? 0.022 : 0
      const lapped = outer ? 0.05 : 0
      const color = new T.Color(paintAt((low + high) / 2)).multiplyScalar(outer ? 1 : 0.93)
      const rows = spread(
        low - lapped,
        Math.min(top, high + lapped),
        Math.max(1, Math.round((high - low) / rise)),
      )
      skin.patch(
        stations,
        rows,
        (x, y) => {
          const p = spot(x, clamp(y, keel, top), s)
          // Both sides still meet on the centreline.
          p[2] += s * skinDepth * clamp(Math.abs(p[2]) * 2)
          return bend(p, s)
        },
        () => tint.copy(color),
        (x, y) => [x / (4 * plate) + (i % 2) * 0.125 + i * 0.25, (y - low) / Math.max(1.2, high - low)],
        (_, x, y) => {
          const near = section(x, y).width < 0.6
          return new T.Vector3(near ? Math.sign(x) * 0.3 : 0, near && y < 4 ? -0.1 : 0, s)
        },
        [0.35, 0.2],
      )
    }
}

function slab(points: [number, number][], thick: number, hole?: [number, number][]) {
  const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
  if (hole)
    shape.holes.push(new T.Path(new T.SplineCurve(hole.map(([x, y]) => new T.Vector2(x, y))).getPoints(48)))
  return new T.ExtrudeGeometry(shape, {
    depth: thick - 0.12,
    bevelSize: 0.06,
    bevelThickness: 0.06,
    bevelSegments: 2,
  }).translate(0, 0, -(thick - 0.12) / 2)
}
const wing = { x: -112.6, y: -5.95, z: 6.9 }
// Stern frame, rudder and the bossings round the outer shafts belong to the
// shell and share its buffer.
function sternCastings(skin: Skin) {
  const red = new T.Color(antifouling)
  // The solepiece carries the post behind the screw aperture.
  skin.solid(
    slab(
      [
        [-112.8, -10.3],
        [-120.5, -10.3],
        [-120.62, 0.9],
        [-119.86, 0.9],
        [-119.82, -1.75],
        [-119.7, -8.7],
        [-119.3, -9.4],
        [-118.4, -9.62],
        [-114.4, -9.62],
        [-113.5, -9.3],
        [-112.8, -8.6],
      ],
      0.56,
    ),
    red.clone().multiplyScalar(0.9),
  )
  // One tall plate casting. Its thickness tapers from the stock to the edge.
  const trail = batten([
    [-10.05, 122.6],
    [-9.5, 124.1],
    [-8.4, 125.1],
    [-7, 125.55],
    [-5.4, 125.45],
    [-3.8, 124.9],
    [-2.2, 124],
    [-0.8, 123.25],
    [0.35, 122.95],
    [1.15, 122.7],
  ])
  const aft = (y: number) => -trail(y)
  const lead = -120.7
  const rows = spread(-10.05, 1.15, 28)
  const black_ = new T.Color(black)
  for (const s of sides)
    skin.patch(
      [0, 0.02, 0.08, 0.2, 0.4, 0.6, 0.8, 0.94, 1],
      rows,
      (u, y) => [
        lead + (aft(y) - lead) * u,
        y,
        s * (u === 1 ? 0 : 0.05 + 0.2 * Math.sqrt(clamp(u / 0.06)) * (1 - 0.82 * u)),
      ],
      (_, y) => (y > 0.2 ? black_ : red),
      (u, y) => [0.055 + u * 0.05, y / 1.7],
      () => new T.Vector3(0, 0, s),
      [0.02, 0.3],
    )
  for (const [i, y] of [-9.3, -7.35, -5.4, -3.45, -1.5].entries()) {
    // Pintle, gudgeon and the arm that stiffens the plate at the same height.
    const long = (lead - aft(y)) * 0.86
    skin.solid(
      new T.CylinderGeometry(0.36, 0.36, 0.5, 14).translate(-120.66, y, 0),
      red.clone().multiplyScalar(0.72),
    )
    skin.solid(
      new T.CylinderGeometry(0.3, 0.3, 0.34, 14).translate(-120.66, y - 0.46, 0),
      red.clone().multiplyScalar(0.84),
    )
    for (const s of sides) {
      const arm = new T.CylinderGeometry(0.035, 0.12, long, 8).rotateZ(pi / 2)
      arm.scale(1, 1.25, 0.8).rotateY(s * 0.032)
      skin.solid(arm.translate(lead - long / 2, y, s * 0.17), red.clone().multiplyScalar(i % 2 ? 0.86 : 0.92))
    }
  }
  // Plated bossings: a web runs out from the hull and swells round the shaft.
  const around = 28
  for (const s of sides)
    skin.patch(
      [-86, -90, -94, -97, -100, -102, -104, -106, -108, -109.4, -110.6, -111.3, -111.7],
      spread(0, 1, around),
      (x, v) => {
        const root = Math.min(wing.z, section(x, -4.8).width * 0.72)
        const along = clamp((-86 - x) / 25.7),
          radius = 0.5 + 0.42 * Math.sin(along * pi * 0.5) - 0.16 * clamp((-110 - x) / 1.7)
        const angle = (v - 0.5) * 2 * 2.72
        // The boss itself, then both faces of the web back to the shell.
        const out = Math.cos(angle),
          up = Math.sin(angle)
        const inward = clamp((Math.abs(angle) - 1.45) / 1.27)
        const width = radius * (inward ? 1 - 0.62 * Math.sqrt(inward) : 1)
        const chord = clamp((x + 112.6) / 9)
        const reach = (wing.z - root) * chord
        const z = inward
          ? wing.z - reach * inward ** 1.4 - radius * 0.35 * (1 - inward) * inward
          : wing.z + radius * out
        return [
          x,
          wing.y + width * up * (inward ? 1 / Math.max(0.42, Math.abs(up)) : 1) + inward ** 1.5 * chord * 0.9,
          s * z,
        ]
      },
      () => red,
      (x, v) => [x / (4 * plate), v * 3],
      (_, x, v) => {
        const angle = (v - 0.5) * 2 * 2.72
        return new T.Vector3(0, Math.sin(angle), s * Math.max(0, Math.cos(angle)) + 0.01 * s)
      },
      [0.5, 0.012],
    )
}

export function plating(root: T.Group, start: number, end: number, close: number) {
  const skin = new Skin()
  const stations: number[] = []
  // The round of the counter needs short steps, the middle body long ones.
  if (start < -130) {
    for (let i = 0; i < 26; i++) stations.push(-134.53 + 10.5 * (i / 26) ** 1.8)
    for (let x = -124.03; x < -60; x += 1.45) stations.push(x)
    for (let x = -60; x < end - close; x += 3) stations.push(x)
    stations.push(end - close)
  } else {
    for (let x = start + close; x < 48; x += 3) stations.push(x)
    for (let x = 48; x < 130; x += 2) stations.push(x)
    stations.push(130, 131.5, 133, 134, 134.5)
  }
  strake(skin, stations, start < -130 ? 0.42 : 0.85)
  for (const s of sides) {
    // The flat of the bottom closes the hull below the garboard strakes.
    skin.patch(
      stations,
      [0, 1],
      (x, v) => {
        const p = spot(x, keel, s)
        return [p[0], p[1] - 0.05 * (1 - v), p[2] * v]
      },
      () => new T.Color(antifouling).multiplyScalar(0.88),
      (x, v) => [x / (4 * plate), v],
      () => new T.Vector3(0, -1, 0),
    )
    // Bilge keels stand off at right angles to the turn of the bilge.
    const from = Math.max(start, -44),
      to = Math.min(end, 46)
    skin.patch(
      spread(from, to, 22),
      [0, 1],
      (x, v) => {
        const p = spot(x, -8.7, s),
          depth = 0.62 * Math.sqrt(clamp(Math.min(x + 44, 46 - x) / 5))
        return [p[0], p[1] - 0.7 * depth * v, p[2] + s * (0.72 * depth * v - 0.05)]
      },
      () => new T.Color(antifouling).multiplyScalar(0.8),
      (x, v) => [x / (4 * plate), 0.3 + 0.4 * v],
      () => new T.Vector3(0, 0.6, s),
    )
  }
  if (start < -130) sternCastings(skin)
  // The bar of the stem closes the shell. Without it the far side, lit from
  // behind, shone through the gap between the two plates as a broken line.
  else
    for (const [low, high] of strakes)
      skin.patch(
        spread(0, pi, 6),
        spread(low, high, Math.max(1, Math.round((high - low) / 0.6))),
        (a, y) => {
          const p = spot(134.5, y, 1)
          return [p[0] - 0.12 + 0.2 * Math.sin(a), p[1], 0.115 * Math.cos(a)]
        },
        () => new T.Color(paintAt((low + high) / 2)).multiplyScalar(0.9),
        () => [0.06, 0.5],
        (_, a) => new T.Vector3(Math.sin(a), 0, Math.cos(a)),
        [0.05, 0.2],
      )
  const shell = new T.Mesh(skin.build(), sidePaint())
  shell.userData.unique = true
  shell.castShadow = shell.receiveShadow = true
  root.add(shell)
  return shell
}

// A manganese bronze blade. Its sections turn from almost fore and aft at the
// root to nearly athwartships at the tip, as on a true screw surface.
function bladeGeometry(radius: number, hub: number, pitch: number, width: number) {
  const skin = new Skin()
  const white = new T.Color(1, 1, 1)
  const at = (r: number, a: number): XYZ => {
    const t = (r - hub) / (radius - hub)
    const chord =
      width * (0.42 + 0.58 * Math.sin(pi * clamp(t * 0.86 + 0.13))) * Math.sqrt(clamp((1 - t) * 6))
    const c = Math.cos(a) * chord * 0.5 + 0.1 * width * Math.sin(t * 2.6),
      thick = Math.sin(a) * (0.13 - 0.105 * t) * radius * 0.42
    const twist = Math.atan(pitch / (2 * pi * r))
    // Axis along x, blade up. The section lies along the local helix.
    const x = c * Math.sin(twist) + thick * Math.cos(twist) - 0.1 * r * t,
      z = c * Math.cos(twist) - thick * Math.sin(twist)
    const turn = z / r
    return [x, r * Math.cos(turn), r * Math.sin(turn)]
  }
  skin.patch(
    [0, 0.08, 0.2, 0.34, 0.48, 0.62, 0.74, 0.84, 0.91, 0.96, 0.99, 1].map((t) => hub + (radius - hub) * t),
    spread(0, 2 * pi, 14),
    at,
    () => white,
    (r, a) => [r, a],
    (p, r) => {
      const [x, y, z] = at(r, 0),
        [u, v, w] = at(r, pi)
      return new T.Vector3(p.x - (x + u) / 2, p.y - (y + v) / 2, p.z - (z + w) / 2)
    },
    [0.03, 0.08],
  )
  const g = skin.build()
  g.deleteAttribute('color')
  return g
}
const bronze = new T.MeshStandardMaterial({ color: 0xa8743a, roughness: 0.36, metalness: 0.72 })
export function propellers(k: Craft) {
  // The builders' own record gives the centre screw three blades and seventeen feet.
  const large = bladeGeometry(3.58, 0.62, 9.6, 2.5),
    small = bladeGeometry(2.59, 0.42, 4.6, 1.75)
  const hub = (r: number) =>
    new T.LatheGeometry(
      [
        [0.86, -1.3],
        [0.98, -1.1],
        [1.12, -0.4],
        [1.1, 0.35],
        [0.94, 0.86],
        [0.72, 1.35],
        [0.42, 1.75],
        [0.12, 1.95],
        [0, 1.97],
      ].map(([a, b]) => new T.Vector2(a * r, b * r)),
      24,
    ).rotateZ(pi / 2)
  const big = hub(0.68),
    little = hub(0.46)
  for (const s of sides) {
    k.put(big, bronze, [wing.x, wing.y, s * wing.z])
    for (let i = 0; i < 3; i++) {
      const a = (i * 2 * pi) / 3 + (s > 0 ? 0.25 : 0.7)
      // Handed screws: the port one is a mirror image of the other.
      k.put(large, bronze, [wing.x, wing.y, s * wing.z], [1, 1, s], [a, 0, 0])
      // Each blade is bolted to the boss by its flange.
      for (let j = 0; j < 7; j++) {
        const b = (j / 7) * 2 * pi,
          m = new T.Vector3(0.24 * Math.cos(b), 0.76, 0.24 * Math.sin(b)).applyAxisAngle(
            new T.Vector3(1, 0, 0),
            a,
          )
        k.ball(bronze, wing.x + m.x, wing.y + m.y, s * wing.z + m.z, 0.05)
      }
    }
  }
  k.put(little, bronze, [-116.15, shaft, 0])
  for (let i = 0; i < 3; i++)
    k.put(small, bronze, [-116.2, shaft, 0], [1, 1, 1], [(i * pi * 2) / 3 + 0.4, 0, 0])
}

// Figures of the draught in feet and the name on the counter, painted on strips
// that follow the shell.
function painted(width: number, height: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  draw(c.getContext('2d')!)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return new T.MeshStandardMaterial({
    map,
    alphaTest: 0.35,
    roughness: 0.55,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  })
}
const roman = (n: number) =>
  'X'.repeat(Math.floor(n / 10)) + ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][n % 10]
export function markings(root: T.Group, front: boolean) {
  const white = new T.Color(1, 1, 1),
    marks = new Skin()
  const foot = 0.3048
  // Where the shell passes a fixed distance from the stem or the post.
  const across = (x: number, y: number, s: number, off: number): XYZ => {
    let low = front ? 90 : -134.53,
      high = front ? 134.53 : -90
    for (let i = 0; i < 24; i++) {
      const mid = (low + high) / 2
      if (section(mid, y).x < x) low = mid
      else high = mid
    }
    const p = spot(low, y, s)
    return [x, p[1], p[2] + s * off]
  }
  for (const s of sides) {
    const x = front ? 124.5 : -111.4
    marks.patch(
      spread(x - 0.75, x + 0.75, 3),
      spread(-9, 1.4, 40),
      (x, y) => across(x, y, s, 0.05),
      () => white,
      (u, y) => [0.5 + (s * (u - x)) / 1.5, (y + 9) / 10.4],
      () => new T.Vector3(0, 0, s),
    )
  }
  const numerals = painted(128, 1024, (g) => {
    g.fillStyle = '#ece8dc'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = 'bold 31px Arial'
    // Aft, the shaft bossings hide the lower figures.
    for (let n = front ? 6 : 24; n <= 38; n += 2) {
      const y = -10.3 + n * foot
      if (y > -8.9 && y < 1.3) g.fillText(roman(n), 64, 1024 * (1 - (y + 9) / 10.4))
    }
  })
  const add = (skin: Skin, material: T.Material) => {
    const g = skin.build()
    g.deleteAttribute('color')
    const m = new T.Mesh(g, material)
    m.receiveShadow = true
    m.userData.unique = true
    root.add(m)
  }
  add(marks, numerals)
  if (front) return
  // The outline of the counter at the height of the letters, measured round.
  const name = new Skin(),
    low = 5.95,
    high = 8.45
  const arc: [number, number][] = [[0, -134.53]]
  for (let i = 1; i <= 160; i++) {
    const x = -134.53 + 12 * (i / 160) ** 2,
      [a, , c] = spot(x, 7.4, 1),
      [d, , f] = spot(arc[i - 1][1], 7.4, 1)
    arc.push([arc[i - 1][0] + Math.hypot(a - d, c - f), x])
  }
  const station = (u: number) => {
    const i = Math.max(
      1,
      arc.findIndex(([q]) => q >= Math.abs(u)),
    )
    const [a, x] = arc[i - 1],
      [b, z] = arc[i]
    return x + ((z - x) * (Math.abs(u) - a)) / (b - a)
  }
  name.patch(
    spread(-4.6, 4.6, 46),
    spread(low, high, 6),
    (u, y) => {
      const p = spot(station(u), y, u < 0 ? -1 : 1),
        near = clamp(1 - Math.abs(p[2]) / 4)
      return [p[0] - 0.09 * near - 0.02, p[1], p[2] + Math.sign(u) * 0.06]
    },
    () => white,
    (u, y) => [(u + 4.6) / 9.2, (y - low) / (high - low)],
    () => new T.Vector3(-1, 0, 0),
  )
  add(
    name,
    painted(1024, 278, (g) => {
      g.fillStyle = '#e5be75'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      // Eighteen and twelve inches high, thin and widely spaced.
      const word = (text: string, size: number, step: number, y: number) => {
        g.font = size + 'px Arial, Helvetica, sans-serif'
        for (const [i, letter] of [...text].entries())
          g.fillText(letter, 512 + (i - (text.length - 1) / 2) * step, y)
      }
      word('TITANIC', 71, 78, 92)
      word('LIVERPOOL', 47, 52, 190)
    }),
  )
}

// Weather deck in one piece: it follows the sheer without a step and falls by a
// thumb's breadth to either side. A margin plank runs along the waterway.
export function deckHeight(x: number, z: number) {
  return top + sheer(x) + 0.012 - 0.032 * clamp(Math.abs(z) / 12) ** 2
}
export function planking(k: Craft, start: number, end: number) {
  const white = new T.Color(1, 1, 1)
  const stations: number[] = []
  for (let x = start; x < end - 0.01; x += Math.abs(x) > 74 ? (Math.abs(x) > 122 ? 0.6 : 2) : 8)
    stations.push(x)
  stations.push(end)
  const edge = (x: number) => Math.max(0.02, beam(x) - 0.02)
  const strip = (
    inner: (x: number) => number,
    outer: (x: number) => number,
    lift: number,
    margin: boolean,
  ) => {
    const skin = new Skin()
    for (const s of margin ? sides : [1])
      skin.patch(
        stations,
        margin ? [0, 1] : spread(-1, 1, 8),
        (x, v) => {
          const z = margin ? s * (inner(x) + (outer(x) - inner(x)) * v) : v * outer(x)
          return [x, deckHeight(x, z) + lift, z]
        },
        () => white,
        // Eleven planks to a picture, fore and aft. The margin shows only two.
        (x, v) => (margin ? [0.012 + 0.165 * v, x / 4.16] : [(v * outer(x)) / 2.12, x / 4.16]),
        () => new T.Vector3(0, 1, 0),
      )
    const g = skin.build()
    g.deleteAttribute('color')
    return g
  }
  const width = (x: number) => Math.min(0.42, edge(x) * 0.5)
  k.put(strip(edge, edge, 0, false), '21/1/1', [0, 0, 0])
  k.put(
    strip((x) => edge(x) - width(x), edge, 0.008, true),
    margin(),
    [0, 0, 0],
  )
  // Seam between the ends of the planks and the margin.
  k.put(
    strip(
      (x) => edge(x) - width(x) - 0.03,
      (x) => edge(x) - width(x),
      0.009,
      true,
    ),
    0x2a211b,
    [0, 0, 0],
  )
}
let dark: T.MeshStandardMaterial | undefined
function margin() {
  if (!dark) dark = new T.MeshStandardMaterial({ color: 0xa07a55, roughness: 0.62 })
  return dark
}

// Rails follow the edge of the deck and close at the stem and round the counter.
export function weatherRails(k: Craft, start: number, end: number) {
  const edge: { x: number; z: number }[] = []
  const add = (x: number, s: number) => edge.push({ x, z: s * beam(x) })
  if (start < -130) {
    for (let x = end; x > -124; x -= 1.45) add(x, -1)
    // Even steps round the fantail.
    const n = 24
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * pi
      add(-124 - 10.53 * Math.sin(a), i * 2 < n ? -1 : 1)
    }
    for (let x = -124 + 1.45; x < end; x += 1.45) add(x, 1)
    add(end, 1)
  } else {
    for (let x = start; x < 134; x += 1.45) add(x, -1)
    edge.push({ x: 134.6, z: 0 })
    const back = edge.slice(0, -1).reverse()
    for (const p of back) edge.push({ x: p.x, z: -p.z })
  }
  for (const [i, { x, z }] of edge.entries()) {
    const p = (h: number): XYZ => [x, top + sheer(x) + h, z]
    k.rod(cream, p(0), p(1.02), 0.037)
    const next = edge[i + 1]
    if (!next) break
    const q = (h: number): XYZ => [next.x, top + sheer(next.x) + h, next.z]
    for (const h of [0.3, 0.6]) k.rod(cream, p(h), q(h), 0.022)
    k.rod(0xb88a55, p(1.02), q(1.02), 0.048)
    // The waterway closes the joint between the deck and the sheer strake.
    k.rod(cream, p(0.02), q(0.02), 0.115, 6)
  }
}
