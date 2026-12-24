import * as T from 'three'
import { section } from './beam.ts'
import { Craft, brass, cream, clamp, cube, group, pi, rng, sides, type XYZ } from './craft.ts'
import { Skin, sidePaint, spread, spot, strake } from './plates.ts'
import { fadeAt } from './sequence.ts'

// The side plating, torn floors and double bottom use the same local coordinate
// system as the pivot. A positive direction leads into the forward section.
export const lip = 4.65
// The shell is torn over a longer piece of its own, with small plates.
export const seam = 8
const roofing = '21/8/3'
const lap = 0x77736a

const speck = (i: number, j: number) => {
  const n = Math.imul(i * 374761393 + j * 668265263, 1274126177)
  return (Math.imul(n ^ (n >>> 13), 1274126177) >>> 0) / 4294967296
}
// Smooth noise from -1 to 1.
function noise(a: number, b: number) {
  const i = Math.floor(a),
    j = Math.floor(b)
  const u = (a - i) ** 2 * (3 - 2 * (a - i)),
    v = (b - j) ** 2 * (3 - 2 * (b - j))
  const mix = (p: number, q: number, t: number) => p + (q - p) * t
  return 2 * mix(mix(speck(i, j), speck(i + 1, j), u), mix(speck(i, j + 1), speck(i + 1, j + 1), u), v) - 1
}
// The same without the rounding: steel creases and tears in angles.
function crease(a: number, b: number) {
  const i = Math.floor(a),
    j = Math.floor(b),
    u = a - i,
    v = b - j
  const low = speck(i, j) * (1 - u) + speck(i + 1, j) * u,
    high = speck(i, j + 1) * (1 - u) + speck(i + 1, j + 1) * u
  return 2 * (low * (1 - v) + high * v) - 1
}
// How far the tear has eaten into the ship at a height and a distance from the
// centreline. Every floor, wall and plate is cut along this one ragged surface,
// so that neighbouring parts end where the same crack ran through them.
function tear(y: number, z: number, dir: number) {
  const o = dir * 31.7
  const run = (z + y * 0.7) * 0.83 + noise(z * 0.7 + o, y) * 1.4
  const tooth = run - Math.floor(run)
  return clamp(
    1.75 +
      1.5 * noise(z * 0.17 + o, y * 0.21) +
      0.8 * crease(z * 0.61 - o, y * 0.83 + o) +
      0.6 * crease(z * 2.1, y * 2.3 + o) +
      0.42 * (tooth - 0.5),
    0.12,
    3.55,
  )
}
export function fracture(parent: T.Group, x: number, dir: number) {
  const root = group(parent, x)
  const rand = rng(dir === 1 ? 424 : 731)
  const skin = new Skin(),
    uv = (): [number, number] => [0, 0]
  const tone = (hex: number, k = 1) => new T.Color(hex).multiplyScalar(k)
  const bare = tone(0xb4aa9a),
    girder = tone(0x6d6864),
    rust = tone(0x6d4a38)

  // A sheet of plate or planking with a thickness, bright along its torn edge.
  // `at` takes the way from the tear (0) to the sound part (1) and along it.
  function torn(
    along: number[],
    at: (t: number, v: number, back: number) => XYZ,
    face: T.Color,
    rear: T.Color,
    out: T.Vector3,
    steps = [0, 0.07, 0.2, 0.42, 0.7, 1],
    // How much of the light is lost towards the depth of the ship.
    gloom = 0,
    snapped = bare,
  ) {
    const shades = new Map<number, number>()
    for (let i = 0; i < along.length; i += 2) {
      const shade = 0.76 + 0.24 * rand()
      for (const v of along.slice(i, i + 2)) shades.set(v, shade)
    }
    const worn = (c: T.Color) => {
      const mixed = new T.Color()
      return (t: number, v: number) =>
        mixed.copy(c).multiplyScalar((t < 0.05 ? 0.72 : 1 - gloom * t) * shades.get(v)!)
    }
    const inward = out.clone().negate(),
      front = new T.Vector3(-dir, 0, 0),
      coarse = steps.filter((_, i) => i % 2 === 0 || i === steps.length - 1)
    skin.patch(
      steps,
      along,
      (t, v) => at(t, v, 0),
      worn(face),
      uv,
      () => out,
      [0.05, 0.12],
    )
    skin.patch(
      coarse,
      along,
      (t, v) => at(t, v, 1),
      worn(rear),
      uv,
      () => inward,
      [0.05, 0.12],
    )
    skin.patch(
      [0, 1],
      along,
      (b, v) => at(0, v, b),
      worn(snapped),
      uv,
      () => front,
      [1, 0.12],
    )
  }
  // A bar or cable through a row of points.
  function bar(points: XYZ[], w: number, h: number, color: T.Color, n = 4) {
    const path = points.map((p) => new T.Vector3(...p))
    const frames = path.map((_, i) => {
      const d = path[Math.min(path.length - 1, i + 1)]
        .clone()
        .sub(path[Math.max(0, i - 1)])
        .normalize()
      const side = new T.Vector3(-d.z, 0, d.x)
      if (side.lengthSq() < 0.01) side.set(1, 0, 0)
      side.normalize()
      return [side, d.cross(side).normalize()]
    })
    const turn = n === 4 ? pi / 4 : 0,
      k = n === 4 ? Math.SQRT1_2 : 0.5
    skin.patch(
      path.map((_, i) => i),
      spread(0, 2 * pi, n),
      (i, a) => {
        const p = path[i],
          [s, u] = frames[i]
        const c = Math.cos(a + turn) * w * k,
          e = Math.sin(a + turn) * h * k
        return [p.x + s.x * c + u.x * e, p.y + s.y * c + u.y * e, p.z + s.z * c + u.z * e]
      },
      () => color,
      uv,
      (p, i) => p.clone().sub(path[i]),
      [1, (2 * pi) / n],
    )
  }
  const placed = new T.Matrix4(),
    turned = new T.Quaternion()
  function box(
    u: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: T.Color,
    tilt = 0,
    yaw = 0,
  ) {
    turned.setFromEuler(new T.Euler(tilt, yaw, 0))
    placed.compose(new T.Vector3(dir * u, y, z), turned, new T.Vector3(w, h, d))
    skin.solid(cube.clone().applyMatrix4(placed), color)
  }

  // The shell of this piece, whole and torn. The graphics card moves between
  // the two while the ship parts.
  const stations = [0, 0.16, 0.4, 0.75, 1.2, 1.8, 2.5, 3.3, 4.3, 5.4, 6.6, seam].map((u) => x + dir * u)
  const whole = new Skin(),
    ripped = new Skin()
  const bend = (p: XYZ, s: number): XYZ => {
    const u = clamp((dir * (p[0] - x)) / seam)
    const cut = tear(p[1], s * 14, dir),
      loose = Math.max(0, 1 - (u * seam) / 3.4) ** 2,
      slack = (1 - u) ** 1.5
    const curl = 0.2 + 0.7 * crease(p[1] * 0.3 + s * 9, dir * 3.3) + 0.12 * crease(p[1] * 1.3, s * 5.1)
    return [
      x + dir * (cut + u * (seam - cut)),
      p[1] + loose * 0.3 * noise(p[1] * 0.9, 7.7 * s),
      p[2] + s * (loose * curl + slack * 0.22 * noise(u * 9, p[1] * 0.8 + s)),
    ]
  }
  strake(whole, stations, 0.3)
  strake(ripped, stations, 0.3, bend)
  const shape = whole.build()
  shape.morphAttributes.position = [new T.Float32BufferAttribute(ripped.position, 3)]
  shape.morphAttributes.normal = [new T.Float32BufferAttribute(ripped.normal, 3)]
  const shell = new T.Mesh(shape, sidePaint())
  shell.updateMorphTargets()
  shell.userData.unique = true
  shell.castShadow = shell.receiveShadow = true
  parent.add(shell)
  // The torn edge shows the thickness of the plates.
  for (const s of sides)
    skin.patch(
      [0, 1],
      spread(-10.2, 12.18, 90),
      (b, y) => {
        const p = bend(spot(x, y, s), s)
        return [p[0] - x + dir * 0.03 * b, p[1], p[2] - s * 0.2 * b]
      },
      () => bare,
      uv,
      () => new T.Vector3(-dir, 0, 0),
      [1, 0.1],
    )

  const floors = [-9.5, -8.54, -5.4, -2.5, 0.3, 3.1, 5.9, 9.1, 12.18, 15.35, 18.44, 21.53]
  const depth = (i: number) => (i < 8 ? 9.4 : lip)
  const span = (i: number) =>
    i < 8 ? section(x, floors[i]).width - 0.12 : i === 8 ? 13.95 : i < 11 ? 13.8 : 7.1
  const plank = 0.56
  const plankAt = (z: number) => Math.floor((z + 20) / plank)
  // Where a floor runs once the ship has parted. It sags and frays at the tear.
  const floorAt = (i: number, t: number, z: number): XYZ => {
    const y = floors[i],
      // Every plank has snapped at a place of its own.
      cut = Math.max(
        0.1,
        tear(y, z, dir) -
          0.45 +
          1.9 * speck(plankAt(z), i * 7 + dir) ** 2 +
          0.9 * speck(Math.floor(plankAt(z) / 4 + i * 0.4), i * 5 - dir) ** 2,
      ),
      loose = (1 - t) ** 2
    const sag =
      (i === 11 ? 0.34 : 0.12) +
      0.2 * crease(z * 0.23 + i * 5.1, dir * 2.2) +
      0.16 * (speck(plankAt(z), i * 3 + 40) - 0.5)
    return [dir * (cut + (depth(i) - cut) * t), y - 0.012 - loose * sag, z]
  }
  // Both edges of each plank, a hair apart from its neighbours'.
  const boards = (w: number) => {
    const list = [-w]
    for (let n = plankAt(-w) + 1; n <= plankAt(w); n++) {
      const z = n * plank - 20
      if (z - 0.02 > -w && z + 0.02 < w) list.push(z - 0.012, z + 0.012)
    }
    return [...list, w]
  }
  const steel = tone(0x4c4b4e),
    deal = tone(0xa48c6d),
    enamelled = tone(0xc9c2b2)
  for (let i = 0; i < floors.length; i++) {
    const w = span(i),
      thick = i < 8 ? 0.26 : 0.32
    torn(
      boards(w),
      (t, z, b) => {
        const p = floorAt(i, t, z)
        p[1] -= thick * b
        return p
      },
      i === 11 ? tone(0xa3907a) : i < 6 ? steel : deal,
      i > 5 ? enamelled.clone().multiplyScalar(0.6) : steel,
      new T.Vector3(0, 1, 0),
      undefined,
      i < 8 ? 0.7 : 0,
      tone(i < 6 ? 0x5f5c5a : 0x7d6a52),
    )
    // Girders reach out past the planking they carried. Thick steel snaps short
    // and stays straight; only a few were wrenched aside.
    const count = Math.round(w / 1.9)
    for (let j = 0; j <= count; j++) {
      const z = -w * 0.97 + (1.94 * w * j) / count
      const wrenched = rand() < 0.55 ? 1 : 0.2
      const poke = 0.1 + 3.4 * rand() ** 2.1,
        drop = (0.25 + rand() * 1.5) * wrenched,
        slew = (rand() - 0.5) * 2.2 * wrenched
      const points = [0, 0.18, 0.42, 1].map((t): XYZ => {
        const p = floorAt(i, t, z)
        const far = Math.max(0, 1 - t / 0.42) ** 2
        return [p[0] - dir * poke * far, p[1] - thick - 0.12 - drop * far * Math.max(0, poke), z + slew * far]
      })
      const heavy = j % 2 === 0
      bar(points, heavy ? 0.1 : 0.14, heavy ? 0.4 : 0.26, j % 5 === 2 ? rust : girder)
      if (!heavy) continue
      // Flanges make the larger ones read as rolled sections.
      for (const h of [-0.19, 0.19])
        bar(
          points.map(([x, y, z]): XYZ => [x, y + h, z]),
          0.27,
          0.05,
          j % 5 === 2 ? rust : girder,
        )
    }
    for (const u of [depth(i) - 0.6, depth(i) - 2.4])
      if (u > 2.6) box(u, floors[i] - thick - 0.15, 0, 0.16, 0.24, w * 1.96, girder)
  }

  const linings = [0xd9d0bb, 0xb9c0a8, 0x7d5133, 0xcdb7a6, 0xa9b4b8, 0x8c5f3c]
  for (let i = 1; i < floors.length - 1; i++) {
    const low = floors[i],
      high = floors[i + 1] - 0.18,
      deep = depth(i),
      houseWall = i === 8 ? 13.65 : i === 9 ? 9.175 : i === 10 ? 7 : 0
    const w = houseWall || Math.min(span(i), span(i + 1))
    // Cabins, corridors and casings side by side, each with its own paint.
    const walls = [-w]
    while (w - walls[walls.length - 1] > 4.4)
      walls.push(walls[walls.length - 1] + (i < 5 ? 5.2 : 2.1 + 1.5 * rand()))
    walls.push(w)
    for (let j = 1; j < walls.length; j++) {
      const a = walls[j - 1],
        b = walls[j],
        mid = (a + b) / 2,
        hex = i < 5 ? 0x3b3d40 : linings[Math.floor(rand() * linings.length)]
      box(deep - 0.1, (low + high) / 2, mid, 0.08, high - low, b - a, tone(hex, 0.26))
      if (i >= 5) {
        const door = mid + (rand() - 0.5) * Math.max(0, b - a - 1.6)
        box(deep - 0.17, low + 1.06, door, 0.08, 2.12, 0.98, tone(0xd8cfba, 0.36))
        box(deep - 0.2, low + 1, door, 0.08, 2, 0.78, tone(0x120f0d))
        box(deep - 0.16, low + 0.95, mid, 0.07, 0.07, b - a - 0.08, tone(hex, 0.45))
        // Beds, wardrobes and washstands have slid against whatever still stands.
        const kind = rand(),
          slide = tear(low, mid, dir) + 1.5 + rand() * 0.8,
          askew = 0.2 * (rand() - 0.5)
        if (kind < 0.45 && slide < deep - 1) {
          box(slide, low + 0.36, a + 0.62, 1.9, 0.42, 0.86, tone(0x57301d), 0, askew)
          box(slide, low + 0.63, a + 0.62, 1.8, 0.16, 0.8, tone(0xe6dfd0), 0, askew)
        } else if (kind < 0.75)
          box(deep - 0.65, low + 0.98, b - 0.6, 0.62, 1.9, 0.9, tone(0x64371f), 0.12 * rand(), 0.4 * rand())
      }
      if (j === walls.length - 1) continue
      const ajar = rand()
      torn(
        spread(low, high, 6),
        (t, y, back) => {
          const cut = Math.min(deep - 0.8, tear(y, b, dir) + 0.25 + 0.7 * ajar),
            loose = (1 - t) ** 2
          return [
            dir * (cut + (deep - cut) * t),
            y - loose * 0.3 * clamp((y - low) / 1.5),
            b + 0.15 * back + loose * (0.22 * crease(y * 0.4, b) + 0.05 * crease(y * 1.9, b * 3)),
          ]
        },
        tone(hex),
        tone(linings[(j + i) % linings.length], i < 5 ? 0.35 : 1),
        new T.Vector3(0, 0, -1),
        [0, 0.12, 0.35, 0.65, 1],
        0.72,
      )
    }
    if (!houseWall) continue
    for (const s of sides) {
      // The outer wall is still flush with the sound part at its root. It
      // buckles towards the tear and curls away from the frames behind it.
      const wall = (t: number, y: number, back: number): XYZ => {
        const cut = clamp(tear(y, s * houseWall, dir) + 0.5 * crease(y * 2.1, s * 4 + i), 0.15, 3.7),
          loose = (1 - t) ** 2
        const curl = loose * (0.14 + 0.42 * crease(y * 0.36 + i * 3, s * 2.6))
        return [
          dir * (cut + (lip - cut) * t),
          y - loose * 0.2 * noise(y * 0.8, i),
          s * (houseWall - 0.17 * back + curl + 0.16 * (1 - t) * crease(t * 5, y * 1.1)),
        ]
      }
      torn(
        spread(low + 0.05, high + 0.1, 18),
        wall,
        tone(cream),
        tone(0x9c8a72),
        new T.Vector3(0, 0, s),
        [0, 0.05, 0.13, 0.25, 0.42, 0.64, 0.84, 1],
      )
      for (const u of [1.5, 2.5, 3.5, 4.4]) {
        const free = Math.max(0, tear((low + high) / 2, s * houseWall, dir) - u)
        if (free > 1.2) continue
        const points = spread(low, high, 5).map((y): XYZ => {
          const q = (y - low) / (high - low),
            bow = 4 * free * q * (1 - q)
          return [dir * (u - 0.6 * bow), y, s * (houseWall - 0.2 + 0.7 * bow)]
        })
        bar(points, 0.1, 0.14, girder)
      }
      if (tear(low + 1.6, s * houseWall, dir) < 2.7) {
        const [gx, gy, gz] = wall(0.86, low + 1.63, 0)
        box(dir * gx, gy, gz + s * 0.02, 0.92, 1.12, 0.09, tone(cream, 0.86))
        box(dir * gx, gy, gz + s * 0.05, 0.74, 0.94, 0.09, tone(0x10161c))
      }
    }
  }
  // Frames of the hull stand out of the torn plating like ribs.
  for (const s of sides)
    for (const [n, u] of [0.55, 1.45, 2.35, 3.25, 4.15, 5.05, 5.95, 6.85].entries()) {
      let piece: XYZ[] = []
      const end = () => {
        if (piece.length > 1) bar(piece, 0.12, 0.24, n % 2 ? girder : rust)
        piece = []
      }
      const strength = 0.7 + 1.5 * rand()
      for (let y = -9; y < 12.1; y += 0.88) {
        const w = section(x, y).width - 0.24
        const free = Math.max(0, tear(y, s * 14, dir) - u)
        if (free > strength) end()
        else
          piece.push([dir * (u - 0.35 * free * free), y - 0.1 * free, s * (w + 0.4 * free * noise(y, u * 7))])
      }
      end()
    }
  // The rails of the two promenades trail over the edge.
  for (const i of [9, 10])
    for (const s of sides) {
      const lean = 0.3 + rand() * 0.8,
        over = 0.4 + rand()
      const at = (t: number, h: number): XYZ => {
        const p = floorAt(i, t, s * 13.7),
          loose = (1 - t) ** 2
        return [p[0] - dir * over * loose, p[1] + h * (1 - 0.5 * loose), p[2] + s * loose * lean * (0.4 + h)]
      }
      for (const h of [0.26, 0.52, 0.78, 1.04])
        bar(
          [1, 0.75, 0.5, 0.25, 0].map((t) => at(t, h)),
          h > 1 ? 0.09 : 0.045,
          h > 1 ? 0.08 : 0.045,
          h > 1 ? tone(0x6b3220) : tone(cream),
        )
      for (const t of [0.8, 0.45, 0.12]) bar([at(t, 0), at(t, 1.04)], 0.07, 0.07, tone(cream))
      const [px, py, pz] = floorAt(i - 1, 0.55, s * 13.63)
      const post: XYZ[] = [
        [px, py, pz],
        [px - dir * 0.2, py + 1.4, pz + s * 0.25],
        [px, floors[i] - 0.2, pz],
      ]
      bar(post, 0.13, 0.18, tone(cream, 0.9))
    }
  // Lagged pipes and sagging cables.
  const colours = [tone(0x15181c), tone(0x15181c), tone(0x8a5a2c), tone(0x3a3431)]
  for (let n = 0; n < 84; n++) {
    const i = 4 + Math.floor(rand() * 8),
      z = (rand() * 2 - 1) * span(i) * 0.95,
      pipe = n % 3 === 0
    const start = floorAt(i, 0.5, z),
      brink = floorAt(i, 0.05, z)
    const swing = (rand() - 0.5) * 1.6,
      fall = pipe ? 0.5 + rand() * 1.9 : 0.9 + rand() * 3.6,
      out = pipe ? 0.5 + rand() * 1.3 : 0.15 + rand() * 0.7
    start[1] -= 0.42
    brink[1] -= 0.4
    const points: XYZ[] = [start, brink]
    for (let q = 1; q <= 4; q++) {
      const t = q / 4
      points.push([
        brink[0] - dir * out * Math.sin(t * 1.5),
        brink[1] - fall * t ** 1.4,
        brink[2] + swing * t * t + 0.1 * Math.sin(t * 7 + n),
      ])
    }
    if (pipe)
      bar(points, n % 2 ? 0.26 : 0.18, n % 2 ? 0.26 : 0.18, n % 2 ? tone(0xb7ad99) : tone(brass, 0.6), 6)
    else bar(points, 0.07, 0.07, colours[n % colours.length], 3)
  }
  // Plates that hang by their last rivets.
  for (let n = 0; n < 26; n++) {
    const i = 6 + Math.floor(rand() * 6),
      z = (rand() * 2 - 1) * span(i) * 0.93,
      large = n < 9,
      w = (0.5 + rand() * 0.9) * (large ? 2.6 : 1),
      h = (0.8 + rand() * 1.3) * (large ? 1.8 : 1),
      twist = (rand() - 0.5) * 1.6
    const [hx, hy] = floorAt(i, 0.02, z)
    torn(
      spread(-w / 2, w / 2, 3),
      (t, v, b) => {
        const a = twist * (1 - t)
        return [
          hx - dir * (0.05 + 0.5 * (1 - t) ** 2 * h) + v * Math.sin(a) + 0.05 * b * dir,
          hy - 0.15 - (1 - t) * h - 0.25 * v * twist,
          z + v * Math.cos(a) * (0.75 + 0.25 * t),
        ]
      },
      n % 3 ? tone(0xa39a88) : steel,
      steel,
      new T.Vector3(-dir, 0, 0),
      [0, 0.3, 0.65, 1],
    )
  }
  const wreck = new T.Mesh(
    skin.build(),
    new T.MeshStandardMaterial({
      side: T.DoubleSide,
      vertexColors: true,
      flatShading: true,
      roughness: 0.62,
      metalness: 0.2,
    }),
  )
  wreck.userData.unique = true
  wreck.castShadow = wreck.receiveShadow = true
  root.add(wreck)
  root.visible = false
  return (t: number) => {
    const amount = fadeAt(55, 55.71, t)
    root.visible = amount > 0
    root.scale.x = 0.52 + 0.48 * amount
    if (shell.morphTargetInfluences) shell.morphTargetInfluences[0] = amount
  }
}
// Rails, windows, lamps and mouldings near the split belong to the sound ship
// only. Take them out of the fixed batches: they fold away with the walls as
// the tearing starts, instead of floating in front of the open decks.
export function trimSeam(k: Craft, split: number, sign: number) {
  const loose = new Craft(),
    edge = split + sign * lip
  const inside = (x: number) => sign * (x - split) > -0.2 && sign * (x - edge) < 0
  for (const [key, bin] of [...k.bins]) {
    const { geometry, material } = bin,
      taken: T.Matrix4[] = [],
      kept: T.Matrix4[] = []
    for (const m of bin.transforms) {
      const e = m.elements,
        // The column of a cube that lies along the ship, if it is a long one.
        along = geometry === cube ? [0, 4, 8].find((c) => Math.abs(e[c]) > 3) : undefined
      if (along === undefined) {
        ;(inside(e[12]) ? taken : kept).push(m)
        continue
      }
      const long = Math.abs(e[along]),
        near = e[12] - (sign * long) / 2,
        cut = Math.abs(edge - near)
      if (!inside(near + sign * 0.01) || (material as T.MeshStandardMaterial).map || cut >= long) {
        kept.push(m)
        continue
      }
      // A moulding along the whole wall is cut where the wall is.
      const part = (size: number, x: number) => {
        const p = m.clone()
        p.elements[along] = Math.sign(e[along]) * size
        p.elements[12] = x
        return p
      }
      taken.push(part(cut, near + (sign * cut) / 2))
      kept.push(part(long - cut, edge + (sign * (long - cut)) / 2))
    }
    if (taken.length) loose.bins.set(key, { geometry, material, transforms: taken })
    if (kept.length) bin.transforms = kept
    else k.bins.delete(key)
  }
  return loose
}
// Bulkheads end inboard of the damaged zone, leaving an open cross-section.
// In the undamaged ship thin, flush walls cover this region. They fold back
// as the tearing starts, revealing the twisted plates and the deck interiors.
export function deckhouse(
  k: Craft,
  r: T.Group,
  a: number,
  b: number,
  y: number,
  h: number,
  w: number,
  split: number,
  folds: T.Group[],
) {
  const forward = Math.abs(a - split) < 0.2,
    astern = Math.abs(b - split) < 0.2
  const mat = '16/' + Math.round((b - a) / 3) + '/1'
  // The top of the boat deck houses is weathered sheathing with raised laps
  // and a low coaming, not another coat of fresh white enamel.
  const roof = (q: Craft, left: number, right: number) => {
    if (y < 18) return
    q.box(roofing, (left + right) / 2, y + h + 0.09, 0, right - left, 0.03, w + 0.12)
    for (let x = Math.ceil(left / 2.1) * 2.1; x < right - 0.1; x += 2.1)
      q.box(lap, x, y + h + 0.113, 0, 0.07, 0.028, w + 0.1)
    for (const s of sides)
      q.box(lap, (left + right) / 2, y + h + 0.115, s * w * 0.25, right - left, 0.026, 0.06)
  }
  if (!forward && !astern) {
    k.box(mat, (a + b) / 2, y + h / 2, 0, b - a, h, w)
    k.box(cream, (a + b) / 2, y + h, 0, b - a + 0.5, 0.16, w + 0.45)
    roof(k, a, b)
    return
  }
  const sign = forward ? 1 : -1
  const left = forward ? split + lip : a,
    right = astern ? split - lip : b
  k.box(mat, (left + right) / 2, y + h / 2, 0, right - left, h, w)
  k.box(cream, (left + right) / 2, y + h, 0, right - left + 0.5, 0.16, w + 0.45)
  roof(k, left, right)
  const edge = group(r, split + sign * lip)
  const skin = new Craft()
  for (const s of sides) skin.box('16/2/1', (-sign * lip) / 2, y + h / 2, s * (w / 2 - 0.041), lip, h, 0.082)
  skin.box(cream, (-sign * lip) / 2, y + h, 0, lip, 0.16, w + 0.45)
  if (sign > 0) roof(skin, -lip, 0)
  else roof(skin, 0, lip)
  skin.bake(edge)
  folds.push(edge)
}
