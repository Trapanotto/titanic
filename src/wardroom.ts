import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Craft, brass, cream, half, pi, rng, sides } from './craft.ts'
import { painted, soft } from './storeFittings.ts'

// Rounded spines share a single atlas and one indexed draw. Raised bands
// catch the light. Technical subjects alternate with the men's fiction.
const titles = [
  'STEAM ENGINES',
  'THERMODYNAMICS',
  'DAVID COPPERFIELD',
  'THE ATLANTIC',
  'IRON & STEEL',
  'MARINE BOILERS',
  'TIDES',
  'THE TEMPEST',
  'THEORY OF HEAT',
  'A TALE OF TWO CITIES',
  'WORKSHOP PRACTICE',
  'THE ODYSSEY',
  'ELECTRICITY',
  'NORTH & SOUTH',
  'ENGINEERING TABLES',
  'THE SEA WOLF',
  'NAVIGATION',
  'STEAM TURBINES',
  'THE WRECKER',
  'ARITHMETIC',
  'THE LANCASHIRE BOILER',
  'LORD JIM',
  'SHIPBUILDING',
  'OCEAN CURRENTS',
  'THE MILL ON THE FLOSS',
  'MARINE ENGINES',
  'LUBRICATION',
  'SOUTH SEA TALES',
  'MACHINE DRAWING',
  'THE CRUISE',
  'SCREW PROPELLERS',
  'PLAIN TALES',
  'MECHANICS',
  'TREASURE ISLAND',
]
const hides = ['#6d3020', '#244439', '#352d27', '#80382f', '#1d3852', '#87613b', '#413441']
function gilt() {
  return painted('engineers bindings', 1904, 1024, (g) => {
    const random = rng(403)
    titles.forEach((title, i) => {
      g.save()
      g.translate((i % 17) * 112, Math.floor(i / 17) * 512)
      g.fillStyle = hides[(i * 5 + Math.floor(i / 6)) % hides.length]
      g.fillRect(0, 0, 112, 512)
      g.fillStyle = '#110c0b66'
      g.fillRect(17, 86, 78, 311)
      g.fillStyle = '#dbb474'
      for (const y of [18, 28, 69, 83, 400, 414, 477, 488]) g.fillRect(8, y, 96, 2)
      g.font = 'bold 20px Georgia'
      g.textAlign = 'center'
      g.fillText(['✦', '❧', '✧'][i % 3], 56, 56)
      g.font = 'bold 16px Georgia'
      g.fillText(String(1874 + ((i * 11) % 38)), 56, 451)
      g.save()
      g.translate(56, 241)
      g.rotate(half)
      g.font = 'bold 23px Georgia'
      g.fillText(title, 0, 8, 278)
      g.restore()
      for (let j = 0; j < 390; j++) {
        const e = random()
        g.fillStyle = j % 3 ? '#e5be8c22' : '#2613064a'
        g.fillRect(
          random() * 112,
          j % 2 ? 512 * e : 512 * (j % 4 ? 1 - e ** 5 : e ** 5),
          1 + random() * 5,
          0.7 + random() * 3,
        )
      }
      g.restore()
    })
  })
}

let bookRun: T.BufferGeometry | undefined
export function libraryShelf(a: Craft) {
  const random = rng(413)
  const pos: number[] = [],
    uv: number[] = [],
    index: number[] = []
  let x = -1.144
  for (let i = 0; i < titles.length; i++) {
    const w = 0.061 + random() * 0.011
    const h = 0.231 + random() * 0.105
    const z = -0.185 - random() * 0.016
    const u = x + w / 2
    a.box(cream, u, 1.5635 + h / 2, z - 0.095, w - 0.011, h - 0.01, 0.19)
    for (const s of sides)
      a.box(0x4e291d, u + s * (w / 2 - 0.003), 1.5635 + h / 2, z - 0.099, 0.005, h, 0.205)
    if (!bookRun) {
      let row = 0
      for (const y of [0, 0.044, 0.052, 0.061, 0.185, 0.195, 0.205, 0.835, 0.845, 0.855, 1]) {
        const raised = row === 2 || row === 5 || row === 8 ? 0.0025 : 0
        for (let j = 0; j <= 7; j++) {
          const t = (j / 7 - 0.5) * pi
          const p = pos.length / 3
          pos.push(u + Math.sin(t) * w * 0.488, 1.5635 + y * h, z + Math.cos(t) * (0.024 + raised))
          uv.push(
            ((i % 17) * 112 + 2 + (108 * j) / 7) / 1904,
            1 - (Math.floor(i / 17) * 512 + 3 + 506 * (1 - y)) / 1024,
          )
          if (row && j) index.push(p - 9, p - 8, p, p - 9, p, p - 1)
        }
        row++
      }
    }
    x += w + 0.0015
  }
  if (!bookRun) {
    bookRun = new T.BufferGeometry()
    bookRun.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    bookRun.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    bookRun.setIndex(index)
    bookRun.computeVertexNormals()
  }
  a.put(bookRun, gilt(), [0, 0, 0])
}

function printCards() {
  return painted('engineers whist', 1280, 352, (g) => {
    for (let i = 0; i < 5; i++) {
      g.save()
      g.translate(i * 256, 0)
      g.fillStyle = '#f6ecd1'
      g.fillRect(0, 0, 256, 352)
      if (i === 4) {
        g.fillStyle = '#27466a'
        g.fillRect(11, 11, 234, 330)
        g.strokeStyle = '#ecd7aa'
        g.strokeRect(16, 16, 224, 320)
        g.fillStyle = '#e7d7ae'
        g.textAlign = 'center'
        g.font = '18px Georgia'
        for (let j = 0; j < 10; j++)
          for (let k = 0; k < 15; k++) g.fillText((k + j) % 2 ? '✦' : '◇', 32 + j * 21, 37 + 20 * k)
      } else {
        const suit = ['♥', '♣', '♦', '♠'][i],
          rank = ['9', '4', '7', 'A'][i]
        g.fillStyle = i % 2 ? '#181d24' : '#a11f26'
        g.textAlign = 'center'
        for (let j = 0; j < 2; j++) {
          g.font = 'bold 39px Georgia'
          g.fillText(rank, 25, 42)
          g.font = '33px Georgia'
          g.fillText(suit, 25, 73)
          g.translate(256, 352)
          g.rotate(pi)
        }
        g.font = '56px Georgia'
        if (i < 3)
          for (const x of [76, 180])
            for (const y of [
              [74, 153, 232, 311],
              [74, 311],
              [74, 192, 311],
            ][i])
              g.fillText(suit, x, y)
        if (i === 3) g.font = '130px Georgia'
        if (i !== 1) g.fillText(suit, 128, [192, 0, 134, 219][i])
      }
      g.restore()
    }
  })
}
let dealt: T.BufferGeometry | undefined
export function whist(a: Craft, x: number, y: number, z: number) {
  if (!dealt) {
    const cards = Array.from({ length: 5 }, (_, i) => {
      const shape = new T.Shape()
      for (let j = 0; j < 4; j++) {
        const t = j * half
        shape.absarc(
          Math.cos(t + pi / 4) * Math.SQRT2 * 0.029,
          Math.sin(t + pi / 4) * Math.SQRT2 * 0.041,
          0.003,
          t,
          t + half,
          false,
        )
      }
      const mesh = new T.ShapeGeometry(shape, 3)
      const p = mesh.attributes.position,
        uv = mesh.attributes.uv
      for (let n = 0; n < p.count; n++) uv.setXY(n, (i + 0.5 + p.getX(n) / 0.065) / 5, 0.5 + p.getY(n) / 0.09)
      mesh.rotateX(-half)
      const angle = i === 4 ? -0.19 : 0.26 - i * 0.205
      mesh.rotateY(angle)
      mesh.translate(
        i === 4 ? -0.051 : i * 0.047,
        i === 4 ? 0.0165 : 0.0004 + 0.0009 * i,
        i === 4 ? -0.193 : (i - 1.5) ** 2 * 0.006,
      )
      return mesh
    })
    dealt = mergeGeometries(cards)
    for (const mesh of cards) mesh.dispose()
  }
  a.put(dealt, printCards(), [x, y, z])
  for (let i = 0; i < 4; i++)
    a.box(i === 1 ? 0xc3a875 : cream, x - 0.051, y + 0.002 + i * 0.004, z - 0.193, 0.063, 0.004, 0.087, -0.19)
  a.shade(x - 0.051, z - 0.193, 0.118, 0.16, y + 0.0002)
}

function dish() {
  const profile = [
    [0, 0],
    [0.057, 0],
    [0.062, 0.004],
    [0.063, 0.011],
    [0.078, 0.019],
    [0.084, 0.026],
    [0.084, 0.032],
    [0.08, 0.034],
    [0.066, 0.034],
    [0.061, 0.028],
    [0.051, 0.01],
    [0, 0.009],
  ]
  const basin = new T.LatheGeometry(
    profile.map(([x, y]) => new T.Vector2(x, y)),
    48,
  )
  const p = basin.attributes.position
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getX(i), p.getZ(i))
    const notch = Math.max(0, 1 - Math.abs(Math.sin(2 * a)) / 0.35)
    p.setY(i, p.getY(i) - 0.009 * notch * T.MathUtils.smoothstep(p.getY(i), 0.01, 0.025))
  }
  basin.computeVertexNormals()
  return basin
}
let tray: T.BufferGeometry | undefined
export function ashtray(a: Craft, used: boolean) {
  const k = new Craft()
  k.put((tray ??= dish()), brass, [0, 0, 0])
  k.shade(0, 0, 0.231, 0.231, 0.00035)
  if (used) {
    const random = rng(313)
    for (let i = 0; i < 18; i++)
      k.put(
        soft,
        i % 2 ? 0x605952 : 0x342820,
        [(random() - 0.5) * 0.045, 0.01, (random() - 0.5) * 0.039],
        [0.002 + random() * 0.006, 0.001 + random() * 0.003, 0.004],
      )
    k.rod(0x70381e, [-0.128, 0.047, 0], [-0.008, 0.019, 0], 0.009, 12)
    k.rod(0x342820, [-0.011, 0.0195, 0], [0.002, 0.017, 0], 0.0088, 12)
    k.rod(brass, [-0.104, 0.0414, 0], [-0.092, 0.0386, 0], 0.0095, 12)
    k.rod(0x8f342a, [-0.1, 0.0405, 0], [-0.096, 0.0395, 0], 0.0098, 12)
  }
  a.merge(k, 0, 0.627, -0.032, used ? 0.73 : 0.22)
}

export function seatLeather(green: boolean) {
  const material = painted(
    green ? 'engineers bottle green' : 'engineers oxblood',
    512,
    512,
    (g) => {
      const random = rng(green ? 727 : 1313)
      g.fillStyle = green ? '#284b3d' : '#783d2b'
      g.fillRect(0, 0, 512, 512)
      // Polished edges, a double row of saddle stitching and broken
      // creases where a hand has rested on the arm of the chair.
      for (let i = 0; i < 8000; i++) {
        g.fillStyle = i % 3 ? '#f2dcab16' : '#120f0d38'
        g.fillRect(random() * 512, random() * 512, 0.4 + random() * 4, 0.6 + random() * 2)
      }
      for (let i = 0; i < 4; i++) {
        g.fillStyle = '#dda36908'
        for (let j = 0; j < 28; j++) g.fillRect(0, j * 1.4, 512, 33 - j)
        for (let j = 0; j < 220; j++) {
          const x = random() * 512,
            y = 11 + random() ** 2 * 56
          g.strokeStyle = j % 2 ? '#e4bb833a' : '#180d0742'
          g.beginPath()
          g.moveTo(x, y)
          g.quadraticCurveTo(x + random() * 5, y + 4, x + random() * 23 - 8, y + random() * 11)
          g.stroke()
        }
        g.translate(512, 0)
        g.rotate(half)
      }
      for (let i = 0; i < 2; i++) {
        g.strokeStyle = i ? '#ecc192a0' : '#1d1611'
        g.lineWidth = i ? 1.2 : 3
        g.setLineDash(i ? [4, 4] : [])
        g.beginPath()
        g.roundRect(16 + i * 5, 16 + i * 5, 480 - i * 10, 480 - i * 10, 38)
        g.stroke()
      }
    },
    true,
  )
  material.roughness = green ? 0.48 : 0.45
  material.bumpScale = 0.0027
  return material
}

let tufted: T.BufferGeometry | undefined
export function chairBack() {
  if (tufted) return tufted
  // Only the front panel needs enough vertices to pull in the buttons.
  // Keep the rim of the back face, fan it to the centre behind the timber.
  const cols = 28,
    rows = 22
  const shape = new T.BoxGeometry(1, 1, 1, cols, rows, 1)
  const p = shape.attributes.position
  const first = p.count - (cols + 1) * (rows + 1)
  const index = Array.from(shape.index!.array.slice(0, shape.groups[5].start))
  const center = first + (cols + 1) * (rows / 2) + cols / 2
  for (let j = 0; j < cols; j++) {
    const top = first + j,
      bottom = top + (cols + 1) * rows
    index.push(center, top + 1, top, center, bottom, bottom + 1)
  }
  for (let i = 0; i < rows; i++) {
    const left = first + i * (cols + 1),
      right = left + cols
    index.push(center, left, left + cols + 1, center, right + cols + 1, right)
  }
  shape.clearGroups()
  shape.setIndex(index)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i)
    const edge = Math.max(Math.abs(x), Math.abs(y))
    const roll = T.MathUtils.smoothstep(edge, 0.424, 0.5)
    let z = p.getZ(i) * (1 - 0.55 * roll)
    if (z > 0) {
      let depth = 0
      for (let row = 0; row < 3; row++) {
        const v = (y * 0.54 + 0.157 - row * 0.149) / 0.149
        const u = (x * 0.664) / 0.148 + 1.5 - 0.5 * (row % 2)
        const dx = u - Math.round(u)
        depth = Math.max(depth, Math.exp(-16 * (v * v + dx * dx)))
      }
      z += (0.041 - 0.246 * depth) * (1 - roll)
    }
    const corner = T.MathUtils.smoothstep(Math.abs(x) + Math.abs(y), 0.88, 1)
    p.setXYZ(i, x * (1 - 0.073 * corner), y * (1 - 0.073 * corner), z)
  }
  shape.computeVertexNormals()
  return (tufted = shape)
}
