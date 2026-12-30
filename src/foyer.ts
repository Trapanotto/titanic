import { gangway, stairOpening, bathAxis, bathSpan, lowerLobbyWidth } from './saloonDoors.ts'
import { panels } from './ceilings.ts'
import { torch } from './torch.ts'
import { tracery } from './stairCarving.ts'
import * as T from 'three'
import { takeAsset, onPhone, picture } from './assets.ts'
import { recoveryOnLoad } from './mobileRecovery.ts'
import { floorLight, type Glow } from './floorLight.ts'
import { Craft, brass, dark, light, pi, sides, type Finish } from './craft.ts'
import { enamel } from './yard.ts'
import { wellY, midway, startZ, endZ, lastEnd } from './landings.ts'

const oak = '0',
  mahogany = '20'
const works = [
  ['bangor', 1920 / 1236],
  ['longbridge', 1200 / 636],
  ['emigrant', 1200 / 931],
  ['landscape', 1200 / 928],
] as const
const pictures = new Map<string, T.MeshStandardMaterial>()
const waiting = new Map<string, () => void>()
type Painting = (typeof works)[number][0]

// Recovery renders at one device pixel per CSS pixel. Decode the artwork
// near that size and keep dimensions aligned for four-pixel GPU blocks.
async function paintingImage(name: Painting) {
  const file = `${name}.jpg` as const
  if (!recoveryOnLoad || !onPhone()) return picture(file)
  const aspect = works.find(([key]) => key === name)![1]
  const width = 768,
    height = 4 * Math.round(width / aspect / 4)
  const blob = await takeAsset(file)
  const bitmap =
    typeof createImageBitmap === 'function'
      ? await createImageBitmap(blob, {
          resizeWidth: width,
          resizeHeight: height,
          resizeQuality: 'high',
        }).catch(() => undefined)
      : undefined
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  try {
    // A canvas keeps the same texture orientation as the normal image path.
    if (bitmap && bitmap.width === width && bitmap.height === height) {
      const target = canvas.getContext('bitmaprenderer')
      if (target) {
        target.transferFromImageBitmap(bitmap)
        return canvas
      }
    }
    const context = canvas.getContext('2d')
    if (!context) return picture(file, blob)
    const source = bitmap ?? (await picture(file, blob))
    context.drawImage(source, 0, 0, width, height)
    if ('removeAttribute' in source) source.removeAttribute('src')
    return canvas
  } finally {
    bitmap?.close()
  }
}
function painting(name: Painting, defer = false) {
  if (!pictures.has(name)) {
    const map = new T.Texture()
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    const material = new T.MeshStandardMaterial({ map, roughness: 0.704 })
    pictures.set(name, material)
    if (typeof window !== 'undefined') {
      // Keep the same shader and material even if the download stalls.
      const blank = document.createElement('canvas')
      blank.width = blank.height = 4
      const g = blank.getContext('2d')!
      g.fillStyle = '#4a3f33'
      g.fillRect(0, 0, 4, 4)
      map.image = blank
      map.needsUpdate = true
      const load = () => {
        if (!waiting.delete(name)) return
        material.onBeforeRender = T.Material.prototype.onBeforeRender
        void paintingImage(name).then(
          (image) => {
            // WebGL's immutable storage cannot grow from 4x4 to the real size.
            // Drop the allocation, keeping the shared texture in every frame.
            map.dispose()
            map.image = image
            map.needsUpdate = true
          },
          () => {}, // Keep the dark canvas if the painting is unavailable.
        )
      }
      // A free camera or a view through a door can see beyond the nearby rails.
      waiting.set(name, load)
      material.onBeforeRender = load
    }
  }
  if (!defer) waiting.get(name)?.()
  return pictures.get(name)!
}
// The same canvases, trimmed to a frame, for the walls of cabins.
const trimmed = new Map<string, T.PlaneGeometry>()
export function hang(
  k: Craft,
  choice: number,
  x: number,
  y: number,
  z: number,
  yaw: number,
  w: number,
  h: number,
) {
  const [name, shape] = works[choice % works.length],
    key = [name, w, h].join()
  let g = trimmed.get(key)
  if (!g) {
    trimmed.set(key, (g = new T.PlaneGeometry(w, h)))
    // Cut away a little all around, more where the canvas is too long.
    const across = 0.94 * Math.min(1, w / h / shape),
      down = 0.94 * Math.min(1, shape / (w / h)),
      uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, 0.5 + (uv.getX(i) - 0.5) * across, 0.5 + (uv.getY(i) - 0.5) * down)
  }
  k.put(g, painting(name), [x, y, z], [1, 1, 1], [0, yaw, 0])
}
// Start decoding alongside the sky. A late picture must never delay boarding.
export function landingPictures() {
  return works.map(([name]) => painting(name).map!)
}
// Carved oak pineapple on top of a newel.
export function pineapple(k: Craft, x: number, y: number, z: number, size = 1) {
  k.tube(oak, x, y + 0.02 * size, z, 0.085 * size, 0.04 * size, 0.8, 16)
  k.ball(oak, x, y + 0.14 * size, z, 0.095 * size, 0.13 * size, 0.095 * size)
  for (let j = 0; j < 5; j++) {
    const h = -0.68 + j * 0.34,
      r = Math.sqrt(1 - h * h)
    for (let i = 0; i < 9; i++) {
      const a = ((i + (j % 2) / 2) * pi * 2) / 9
      k.ball(
        oak,
        x + 0.086 * size * r * Math.cos(a),
        y + (0.14 + 0.121 * h) * size,
        z + 0.086 * size * r * Math.sin(a),
        0.015 * size,
      )
    }
  }
  for (let i = 0; i < 6; i++) {
    const a = (i * pi) / 3
    k.rod(
      oak,
      [x, y + 0.25 * size, z],
      [x + 0.05 * size * Math.cos(a), y + 0.32 * size, z + 0.05 * size * Math.sin(a)],
      0.012 * size,
      6,
    )
  }
}
function baluster(k: Craft, x: number, z: number, y: number) {
  k.box('2', x, y + 0.504, z, 0.26, 1.035, 0.26)
  for (const h of [0.095, 0.222, 0.861, 0.97, 1.063]) {
    k.box(h === 0.97 || h === 0.095 ? brass : oak, x, y + h, z, 0.327, 0.046, 0.327)
  }
  k.box('22', x, y + 0.54, z + 0.136, 0.218, 0.55, 0.029)
  k.tube(oak, x, y + 1.142, z, 0.127, 0.145, 0.75)
  pineapple(k, x, y + 1.18, z, 0.8)
}
function rail(k: Craft, x: number, z1: number, z2: number, y1: number, y2: number) {
  const n = Math.ceil((z1 - z2) / 0.265)
  for (let j = 0; j <= n; j++) {
    const u = j / n,
      z = z1 + u * (z2 - z1),
      y = y1 + u * (y2 - y1)
    k.rod(dark, [x, y + 0.014, z], [x, y + 0.995, z], 0.017)
    for (const h of [0.192, 0.817]) k.tube(brass, x, y + h, z, 0.032, 0.04, 1, 10)
    if (j === n) continue
    const midY = y + 0.5 + (y2 - y1) / (2 * n)
    const midZ = z + (z2 - z1) / (2 * n)
    tracery(k, x, midY, midZ, (z1 - z2) / n, y2 < y1)
  }
  for (const h of [0.09, 0.924, 1.011]) {
    k.rod(h === 0.924 ? brass : mahogany, [x, y1 + h, z1], [x, y2 + h, z2], h === 0.924 ? 0.021 : 0.067, 14)
  }
  baluster(k, x, z1 + 0.042, y1)
}
function run(k: Craft, x: number, w: number, y: number, top: number, last = endZ) {
  const n = Math.round(Math.abs(y - top) / 0.152),
    dx = (startZ - last) / n,
    dy = (top - y) / n
  for (let j = 0; j < n; j++) {
    const h = y + dy * (j + Number(dy > 0)),
      z = startZ - (j + 0.5) * dx
    k.box(oak, x, h - 0.114, z, w, 0.213, dx + 0.005)
    k.box('11/' + Math.round(w * 1.32) + '/1', x, h + 0.001, z, w - 0.062, 0.019, dx + 0.004)
    k.box(mahogany, x, h - 0.014, z + dx * 0.5, w, 0.044, 0.043)
    k.box(brass, x, h + 0.008, z + dx * 0.5 - 0.016, w - 0.074, 0.013, 0.022)
  }
  const h = top - y
  k.box(
    '2/' + Math.round(w / 1.1) + '/3',
    x,
    (y + top) * 0.5 - 0.192,
    (startZ + last) * 0.5,
    w,
    0.092,
    Math.hypot(startZ - last, h) + 0.07,
    0,
    Math.atan2(h, startZ - last),
  )
}
function flights(k: Craft, d: number, root: T.Group) {
  const y = wellY(d),
    top = wellY(d - 1),
    mid = midway(d)
  run(k, 0, 4.876, y, mid)
  const guards = new Craft()
  for (const s of sides) {
    run(k, 3.575 * s, 2.22, top, mid)
    if (d !== 1) {
      rail(guards, s * 2.45, startZ, endZ, y, mid)
      rail(guards, s * 4.72, startZ, endZ, top, mid)
      // Supported stringer guards the outside edge of the descending flight.
      k.box('2', s * 4.764, mid + 0.034, -0.305, 0.13, top - mid + 0.26, 3.28)
    }
  }
  k.box('2/8/3', 0, mid - 0.117, -3.566, 9.53, 0.213, 3.322)
  k.box('11/10/4', 0, mid, -3.566, 9.45, 0.024, 3.308)
  if (d === 1) return
  // Keep each flight's ironwork in its own batch. When looking down the
  // stairs the landings occlude the runs further below, but their bounds
  // would otherwise still intersect the camera and the sun frustum.
  const rails = new T.Group()
  rails.userData.guardHeight = mid + 0.5
  guards.bake(rails)
  root.add(rails)
  const h = midway(d - 1) - mid
  k.box('2/6/3', 0, mid + h / 2, -5.28, 9.55, h, 0.18)
  for (const s of sides) {
    for (const z of [-3.65, -0.45]) k.box('2/3/2', 4.79 * s, mid + h / 2, z, 0.153, h, 3.34)
    for (let i = 0; i < 4; i++) {
      const x = s * (0.571 + i * 1.163)
      k.box(oak, x, mid + 1.467, -5.159, 1.036, 2.624, 0.078)
      k.box('2', x, mid + 1.467, -5.102, 0.915, 2.476, 0.042)
    }
    k.box('22', 3.411 * s, mid + 1.548, -5.028, 0.69, 1.75, 0.099)
    k.rod(brass, [3.41 * s, mid + 1.52, -4.96], [3.41 * s, mid + 1.52, -4.712], 0.039)
    k.tube(brass, s * 3.41, mid + 1.577, -4.712, 0.073, 0.246)
    k.ball(light, s * 3.41, mid + 1.808, -4.712, 0.103, 0.175, 0.103)
  }
  for (const h of [0.135, 0.75, 2.736]) k.box(mahogany, 0, mid + h, -5.042, 9.41, 0.069, 0.146)
  // Raised mouldings around the paintings on the lower turn landings.
  const [name, aspect] = works[d - 2]
  const width = 1.353 * aspect
  for (const [i, material] of ([mahogany, brass, oak, brass] as Finish[]).entries()) {
    k.box(material, 0, mid + 1.566, -5.003 + 0.048 * i, width + 0.51 - 0.117 * i, 1.861 - 0.117 * i, 0.084)
  }
  // Keep the upper paintings ready at boarding. Lower ones follow when
  // their flight approaches. Cabins and preloaded desktop tours share them.
  if (d >= 4) rails.userData.painting = name
  k.box(painting(name, d >= 4), 0, mid + 1.566, -4.816, width, 1.353, 0.027)
  for (const s of sides) {
    const x = s * (width * 0.5 + 0.14)
    for (let i = -8; i <= 8; i++) k.ball(brass, x, mid + 1.566 + 0.084 * i, -4.803, 0.021, 0.033, 0.021)
  }
  k.box(enamel('DECK ' + String.fromCharCode(64 + d)), 0, mid + 0.45, -4.981, 1.18, 0.263, 0.102)
}
function electro(k: Craft, y: number) {
  const z = 1.48
  baluster(k, 0, z, y)
  for (const [count, r, h] of [
    [12, 0.57, 1.47],
    [8, 0.367, 1.773],
    [1, 0, 2.077],
  ]) {
    k.tube(brass, 0, y + h - 0.16, z, 0.052, 0.463)
    k.ball(brass, 0, y + h - 0.127, z, 0.129, 0.18, 0.129)
    for (let j = 0; j < count; j++) {
      const a = (2 * pi * j) / count,
        x = r * Math.sin(a),
        f = z + r * Math.cos(a)
      if (r > 0) {
        k.rod(brass, [0, y + h - 0.059, z], [x * 0.728, y + h - 0.218, z + (f - z) * 0.728], 0.023)
        k.rod(brass, [x * 0.728, y + h - 0.218, z + (f - z) * 0.728], [x, y + h - 0.131, f], 0.023)
        k.tube(brass, x, y + h - 0.066, f, 0.019, 0.145)
      }
      k.tube(brass, x, y + h, f, 0.083, 0.058, 0.58)
      k.tube(0xeee0b3, x, y + h + 0.123, f, 0.027, 0.238)
      k.ball(light, x, y + h + 0.264, f, 0.037, 0.072, 0.037)
    }
  }
}
export function portal(k: Craft, x: number, y: number, z: number, title: string, open = false) {
  for (const s of sides) {
    if (!open) {
      k.box(mahogany, x + 0.468 * s, y + 1.124, z, 0.927, 2.248, 0.179)
      k.box('2', x + 0.467 * s, y + 0.558, z - 0.104, 0.723, 0.799, 0.056)
      k.box('22', x + 0.467 * s, y + 0.559, z - 0.14, 0.579, 0.661, 0.031)
      k.box('5', x + 0.467 * s, y + 1.592, z - 0.097, 0.732, 1.009, 0.039)
      for (let j = -1; j <= 1; j++) {
        k.box(oak, x + 0.467 * s + j * 0.209, y + 1.592, z - 0.132, 0.022, 1.017, 0.037)
        k.box(oak, x + 0.467 * s, y + 1.592 + j * 0.257, z - 0.132, 0.734, 0.021, 0.037)
      }
      k.box(brass, x + 0.117 * s, y + 1.014, z - 0.136, 0.079, 0.267, 0.028)
      k.ball(brass, x + 0.117 * s, y + 1.03, z - 0.211, 0.058)
    }
    k.box(oak, x + 1.006 * s, y + 1.157, z - 0.047, 0.157, 2.312, 0.247)
    k.box(brass, x + 0.952 * s, y + 1.157, z - 0.179, 0.021, 2.3, 0.021)
  }
  k.box(mahogany, x, y + 2.346, z - 0.05, 2.31, 0.26, 0.264)
  k.box(enamel(title), x, y + 2.361, z - 0.193, 1.369, 0.222, 0.026)
}
export function visibleRails(root: T.Group, localY: number) {
  for (const node of root.children) {
    const centre = node.userData.guardHeight
    if (centre === undefined) continue
    node.visible = Math.abs(centre - localY) < 7.4
    if (node.visible && waiting.size && node.userData.painting) waiting.get(node.userData.painting)?.()
  }
}
export function foyers(k: Craft, W: number, L: number, H: number, root: T.Group) {
  for (let d = 0; d <= 6; d++) {
    const y = wellY(d)
    const height = (d === 0 ? H - 1.7 : wellY(d - 1)) - y
    const wall = d === 4 ? '3' : '2'
    // The painted boiserie already has a dado below and a swag above.
    const panelsHigh = (n: number) => '/' + n + (d === 4 ? '/1' : '/2')
    const width = d === 6 ? lowerLobbyWidth : W
    const deck = d === 0 ? 'BOAT DECK' : String.fromCharCode(64 + d) + ' DECK'
    if (d > 0 && d <= 5) flights(k, d, root)
    // Each level is built around an open well instead of a solid floor.
    if (d > 0) {
      k.box('11/14/6', 0, y - 0.092, (L + startZ) / 2, width * 2, 0.184, L - startZ)
      k.box(panels(width * 2, L - startZ), 0, y - 0.212, (L + startZ) / 2, width * 2, 0.062, L - startZ)
    } else {
      k.box('11/5/2', 0, y - 0.106, (L + 4.862) / 2, 4.864, 0.212, L - 4.862)
      k.box(panels(4.884, L - 4.862), 0, y - 0.238, (L + 4.862) / 2, 4.884, 0.06, L - 4.862)
      k.box('2', 0, y - 0.18, 4.827, 4.962, 0.38, 0.117)
      for (let j = -9; j <= 9; j++) {
        k.tube(dark, j * 0.254, y + 0.477, 4.868, 0.025, 0.946)
        k.ring(brass, j * 0.254, y + 0.477, 4.868, 0.104, 0.014)
      }
      k.box(oak, 0, y + 0.968, 4.868, 4.98, 0.112, 0.135)
    }
    if (d > 0 && d !== 4 && d < 6) {
      // Warm under the lamp over the landing, dimmer towards the panelling.
      const reach = (L - startZ) / 2
      const lamps: Glow[] = [
        [0, 2.2 - startZ - reach, 1.7],
        ...sides.map((s): Glow => [s * 4.1, 4.6 - startZ - reach, 1.3, 0.75]),
      ]
      const pool = floorLight(root, { blocks: [] }, W, reach, lamps, {
        warm: [1.17, 1, 0.76],
        dusk: 0.6,
        peak: 1.4,
      })
      pool.position.set(0, y + 0.007, startZ + reach)
    }
    if (d === 4) {
      // Pools below the four domes and the candelabrum. The tiles would
      // otherwise take on the blue of the evening air.
      const reach = (L - startZ) / 2
      const lamps: Glow[] = sides.flatMap((s) =>
        [2.65, 5.31].map((z): Glow => [s * 2.33, z - startZ - reach, 1.5]),
      )
      lamps.push([0, 0.2 - reach, 1.2, 0.9])
      const pool = floorLight(root, { blocks: [] }, W, reach, lamps, {
        warm: [1.2, 1, 0.72],
        mouth: [2.4, stairOpening],
      })
      pool.position.set(0, y + 0.007, startZ + reach)
      for (const s of sides) {
        k.box(
          wall,
          (s * (width + stairOpening)) / 2,
          y + height / 2,
          L + 0.052,
          width - stairOpening,
          height,
          0.105,
        )
        k.box(
          '3',
          (s * (width + stairOpening)) / 2,
          y + height - 0.257,
          L - 0.01,
          width - stairOpening,
          0.5,
          0.077,
        )
      }
      portal(k, gangway, y, L - 0.158, deck)
      electro(k, y)
    } else if (d === 6) {
      const span = bathAxis - bathSpan
      k.box(wall + '/7/2', 0, y + height / 2, L - 0.093, span * 2, height, 0.137)
      for (const h of [0.091, 0.802, height - 0.125]) k.box(oak, 0, y + h, L - 0.16, span * 2, 0.081, 0.104)
      portal(k, 0, y, L - 0.157, deck)
      for (const s of sides) {
        const border = bathAxis + bathSpan
        k.box(wall, (s * (border + width)) / 2, y + height / 2, L - 0.093, width - border, height, 0.137)
        k.box(wall, s * bathAxis, y + (height + 2.237) / 2, L - 0.093, bathSpan * 2, height - 2.237, 0.137)
        portal(k, s * bathAxis, y, L - 0.157, s > 0 ? 'SWIMMING BATH' : 'TURKISH BATHS', true)
        for (const x of [1.881, 3.515]) {
          k.box('22', s * x, y + 1.476, L - 0.154, 1.269, 1.747, 0.059)
          for (const a of sides) k.box(oak, s * x + a * 0.637, y + 1.348, L - 0.157, 0.071, 2.696, 0.117)
          for (const h of [0.166, 2.471]) k.box(oak, s * x, y + h, L - 0.154, 1.227, 0.09, 0.128)
        }
        const sideWidth = width - 4.746
        k.box(wall, s * (width - sideWidth / 2), y + height / 2, 1.358, sideWidth, height, 0.14)
        k.box('22', s * (width - sideWidth / 2), y + 1.241, 1.45, sideWidth - 0.232, 2.14, 0.083)
        k.box(
          panels(sideWidth, 5.753),
          s * (width - sideWidth / 2),
          y + height - 0.094,
          4.18,
          sideWidth,
          0.184,
          5.753,
        )
        k.box(wall, s * (4.746 + 0.059), y + height / 2, -2.906, 0.142, height, 8.51)
        k.tube(brass, s * bathAxis, y + height - 0.27, 4.879, 0.201, 0.177, 0.8)
        k.ball(light, s * bathAxis, y + height - 0.408, 4.879, 0.143, 0.166, 0.143)
      }
    } else {
      k.box(wall + '/9/2', 0, y + height / 2, L + 0.065, width * 2, height, 0.133)
      for (const h of [0.1, 0.721, height - 0.125]) k.box(oak, 0, y + h, L - 0.067, width * 2, 0.083, 0.134)
      for (let i = -4; i <= 4; i++)
        k.box(oak, (width * i) / 4.11, y + height / 2, L - 0.069, 0.09, height, 0.108)
      portal(k, 0, y, L - 0.157, deck)
    }
    if (d > 0 && d < 4) torch(k, 0, y, 1.521, d === 1 ? 1 : 0.829)

    for (const s of sides) {
      if (d === 0 || d === 6 || s > 0)
        k.box(wall + panelsHigh(7), s * (width + 0.058), y + height / 2, 0, 0.15, height, L * 2)
      else k.box(wall + panelsHigh(6), -(W + 0.058), y + height / 2, -2.725, 0.15, height, 8.55)
      if (d === 6) continue
      if (d !== 0) {
        k.box(oak, s * 5.529, y + height / 2, -2.017, 1.559, height, 6.62)
        k.box('22', s * 5.573, y + 1.356, 1.313, 1.07, 1.9, 0.043)
      }
      const lift = d !== 0 && s < 0
      if (!lift) {
        for (const h of [0.106, 0.811, height - 0.174])
          k.box(oak, s * (W - 0.045), y + h, 4.094, 0.134, 0.108, 5.825)
        for (const z of [1.624, 3.576, 5.542])
          k.box(oak, s * (W - 0.043), y + height * 0.5, z, 0.13, height, 0.09)
      }
      if (d >= 2) {
        for (const z of [1.55, 5.47]) {
          if (z > 5 && lift) continue
          k.tube(oak, s * 4.96, y + height / 2, z, 0.211, height, 1, 26)
          for (const h of [0.123, 0.46, height - 0.562, height - 0.32])
            k.tube(h === 0.46 ? brass : oak, s * 4.96, y + h, z, 0.279, 0.121)
          for (let i = 0; i < 12; i++) {
            const a = (i * pi) / 6
            k.tube(
              '2',
              s * 4.96 + 0.211 * Math.cos(a),
              y + height * 0.5,
              z + 0.211 * Math.sin(a),
              0.021,
              height - 1,
              0.94,
              8,
            )
          }
        }
        for (const z of [2.65, 5.31]) {
          k.tube(brass, 2.33 * s, y + height - 0.311, z, 0.225, 0.147, 0.8)
          k.ball(light, 2.33 * s, y + height - 0.45, z, 0.159, 0.177, 0.159)
        }
      }
    }
  }
  // Single flight from E down to F beside the narrower lower lobby.
  const y = wellY(6)
  run(k, 3.56, 2.219, wellY(5), y, lastEnd)
  rail(k, 2.45, startZ, lastEnd, wellY(5), y)
  rail(k, 4.68, startZ, lastEnd, wellY(5), y)
  k.box('11/8/7', 0, y - 0.11, -1.964, 9.488, 0.22, 6.54)
  k.box('2/7/2', 0, y + 2.256, -5.251, 9.606, 4.52, 0.172)
  k.box('2', 3.539, y + 1.326, 1.338, 2.242, 2.652, 0.117)
  k.box('22', 3.563, y + 1.304, 1.417, 1.859, 2.344, 0.05)
  k.box('2/2/3', -3.534, y + 2.091, -1.93, 2.285, 4.182, 6.507)
  for (const z of [-3.74, -2.307, -0.876, 0.555]) {
    k.box(mahogany, -2.306, y + 1.258, z, 0.126, 2.465, 1.352)
    k.box('22', -2.23, y + 1.342, z, 0.081, 1.504, 1.188)
    k.box('0', -2.208, y + 0.36, z, 0.052, 0.442, 1.174)
    k.box(brass, -2.14, y + 1.314, z, 0.145, 0.243, 0.126)
    k.ball(light, -2.049, y + 1.518, z, 0.09, 0.134, 0.088)
  }
  for (const s of sides) {
    for (const z of [2.34, 3.846, 5.374]) {
      k.box('0', s * (lowerLobbyWidth - 0.093), y + 1.31, z, 0.126, 2.36, 1.403)
      k.box('2', s * (lowerLobbyWidth - 0.177), y + 1.42, z, 0.076, 1.885, 1.251)
      k.tube(oak, s * (lowerLobbyWidth - 0.195), y + 1.291, z - 0.691, 0.079, 2.54)
    }
    k.box(mahogany, s * (lowerLobbyWidth - 0.274), y + 0.792, 4.171, 0.089, 0.085, 5.115)
    k.box(brass, s * (lowerLobbyWidth - 0.319), y + 0.825, 4.171, 0.022, 0.034, 5.118)
    k.box('22', 3.534 * s, y + 1.17, 1.358, 1.839, 2.146, 0.101)
  }
  for (const z of [-3, 0, 3.14, 5.469]) {
    const h = z < startZ ? wellY(5) - y + 1.4 * Math.min(1, (startZ - z) / 3.212) : wellY(5) - y
    k.tube(brass, 0, y + h - 0.336, z, 0.139, 0.289, 0.62)
    k.ball(light, 0, y + h - 0.552, z, 0.153, 0.173, 0.153)
  }

  k.box(enamel('F DECK'), 0, y + 1.554, -5.123, 1.451, 0.33, 0.113)
}
