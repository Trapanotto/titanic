import { bouquet, palm } from './botany.ts'
import * as T from 'three'
import { Craft, brass, dark, half, pi, sides, rng, type XYZ } from './craft.ts'
import { crystal } from './crystal.ts'
import { hawser } from './yard.ts'

// What people leave lying about. Every thing stands with its foot at the origin
// and is built once, however often it turns up.
const paper = 0xe9e0c8,
  linen = 0xeee9dc,
  china = new T.MeshStandardMaterial({ color: 0xf6f2e6, roughness: 0.22 }),
  silver = new T.MeshStandardMaterial({ color: 0xc9c4ba, metalness: 0.8, roughness: 0.24 }),
  steel = new T.MeshStandardMaterial({ color: 0x77787a, metalness: 0.7, roughness: 0.42 }),
  tin = new T.MeshStandardMaterial({ color: 0x9b9a93, metalness: 0.62, roughness: 0.5 })
const leather = (colour: number) => new T.MeshStandardMaterial({ color: colour, roughness: 0.55 })
const tan = leather(0x7c4e2c),
  oxblood = leather(0x4e1f1b),
  black = leather(0x1d1b1a)
const fabrics = new Map<number, T.Material>()
function fabric(colour: number) {
  if (!fabrics.has(colour))
    fabrics.set(colour, new T.MeshStandardMaterial({ color: colour, roughness: 0.95, side: T.DoubleSide }))
  return fabrics.get(colour)!
}

// Printed matter
const sheets = new Map<string, T.Material>()
function sheet(
  key: string,
  w: number,
  h: number,
  draw: (c: CanvasRenderingContext2D, w: number, h: number) => void,
) {
  if (sheets.has(key)) return sheets.get(key)!
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!, w, h)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const material = new T.MeshStandardMaterial({ map, roughness: 0.9, side: T.DoubleSide })
  sheets.set(key, material)
  return material
}
function lines(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  seed: number,
  pitch = 6,
) {
  const random = rng(seed)
  c.fillStyle = '#4d4940'
  for (let v = y; v < y + h; v += pitch) {
    let u = x
    const end = x + w * (random() < 0.12 ? 0.3 + 0.5 * random() : 1)
    while (u < end) {
      const word = Math.min(end - u, 4 + random() * 15)
      c.fillRect(u, v, word, pitch * 0.42)
      u += word + 3
    }
  }
}
const news = (page: number) =>
  sheet('news' + page, 384, 512, (c, w, h) => {
    c.fillStyle = '#ded4ba'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#2b2823'
    c.textAlign = 'center'
    if (!page) {
      c.font = 'bold 31px Georgia'
      c.fillText('ATLANTIC DAILY BULLETIN', w / 2, 40, w - 24)
      c.fillRect(14, 50, w - 28, 2)
      c.font = '13px Georgia'
      c.fillText('ON BOARD R.M.S. TITANIC  ·  APRIL 1912', w / 2, 67)
      c.fillRect(14, 74, w - 28, 1)
    } else {
      c.font = 'bold 22px Georgia'
      c.fillText(['', 'COURT AND SOCIETY', 'SHARES AND SHIPPING'][page], w / 2, 34)
    }
    const top = page ? 48 : 86
    for (let i = 0; i < 4; i++) {
      const x = 14 + i * 91
      if ((i + page) % 3 === 1) {
        c.fillStyle = '#8f877480'
        c.fillRect(x, top + 6, 82, 92)
        c.strokeStyle = '#3a362e'
        c.strokeRect(x + 3, top + 9, 76, 86)
        lines(c, x, top + 108, 82, h - top - 122, 31 + i + page * 9)
      } else lines(c, x, top + 6, 82, h - top - 20, 71 + i + page * 9)
    }
  })
const print = () =>
  sheet('print', 256, 360, (c, w, h) => {
    c.fillStyle = '#eee5cd'
    c.fillRect(0, 0, w, h)
    lines(c, 28, 34, w - 56, h - 68, 5, 10)
  })
const hand = () =>
  sheet('hand', 256, 330, (c, w, h) => {
    c.fillStyle = '#efe7d2'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#6d2c24'
    c.fillRect(w / 2 - 8, 20, 16, 11)
    c.strokeStyle = '#2f3550'
    c.lineWidth = 1.5
    const random = rng(19)
    for (let y = 58; y < h - 60; y += 17) {
      c.beginPath()
      c.moveTo(24, y)
      const end = w - 24 - (random() < 0.25 ? 110 * random() : 0)
      for (let x = 24; x < end; x += 4) c.lineTo(x, y + (Math.sin(x * 0.9 + y) + random() - 0.5) * 3.2)
      c.stroke()
    }
  })
const envelopeFace = () =>
  sheet('envelope', 256, 160, (c, w, h) => {
    c.fillStyle = '#e6dcc2'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#7d2f28'
    c.fillRect(w - 46, 14, 30, 36)
    c.strokeStyle = '#4d4940'
    c.beginPath()
    c.arc(w - 58, 42, 22, 0, 7)
    c.stroke()
    c.strokeStyle = '#2f3550'
    c.lineWidth = 2
    for (const [y, l] of [
      [82, 120],
      [104, 92],
      [126, 70],
    ]) {
      c.beginPath()
      for (let x = 70; x < 70 + l; x += 4) c.lineTo(x, y + Math.sin(x * 0.8 + y) * 3)
      c.stroke()
    }
  })
const tartan = (i: number) =>
  sheet('tartan' + i, 256, 256, (c, w, h) => {
    const [ground, broad, thin] = [
      ['#3f4d3a', '#22301f', '#c0a254'],
      ['#6a352c', '#3a1d1a', '#d1b679'],
      ['#34465c', '#1e2a3a', '#b9b3a2'],
    ][i]
    c.fillStyle = ground
    c.fillRect(0, 0, w, h)
    for (const across of [false, true]) {
      c.globalAlpha = 0.55
      c.fillStyle = broad
      for (let u = 0; u < w; u += 64)
        c.fillRect(across ? 0 : u, across ? u : 0, across ? w : 26, across ? 26 : h)
      c.globalAlpha = 0.8
      c.fillStyle = thin
      for (let u = 44; u < w; u += 64)
        c.fillRect(across ? 0 : u, across ? u : 0, across ? w : 3, across ? 3 : h)
    }
    c.globalAlpha = 1
  })
const suits = ['♠', '♥', '♣', '♦']
const cardFace = (i: number) =>
  sheet('card' + i, 96, 136, (c, w, h) => {
    c.fillStyle = '#f3ecd9'
    c.fillRect(0, 0, w, h)
    c.fillStyle = i % 2 ? '#9c2a22' : '#26231f'
    c.textAlign = 'center'
    c.font = 'bold 26px Georgia'
    const mark = ['A', '9', 'K', '7', 'Q', '3'][i % 6]
    c.fillText(mark, 16, 28)
    c.font = '22px Georgia'
    c.fillText(suits[i % 4], 16, 50)
    c.font = '54px Georgia'
    c.fillText(suits[i % 4], w / 2, h / 2 + 24)
  })
const cardBack = () =>
  sheet('back', 96, 136, (c, w, h) => {
    c.fillStyle = '#efe6d1'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#7b2a2a'
    c.fillRect(7, 7, w - 14, h - 14)
    c.strokeStyle = '#e4c9a6'
    for (let i = -h; i < w; i += 9) {
      c.beginPath()
      c.moveTo(i, 7)
      c.lineTo(i + h, h - 7)
      c.moveTo(i + h, 7)
      c.lineTo(i, h - 7)
      c.stroke()
    }
  })

// Shapes
const shapes = new Map<string, T.BufferGeometry>()
function form(key: string, make: () => T.BufferGeometry) {
  if (!shapes.has(key)) shapes.set(key, make())
  return shapes.get(key)!
}
function surface(nu: number, nv: number, at: (u: number, v: number) => XYZ) {
  const pos: number[] = [],
    uv: number[] = [],
    index: number[] = []
  for (let i = 0; i <= nv; i++)
    for (let j = 0; j <= nu; j++) {
      pos.push(...at(j / nu, i / nv))
      uv.push(j / nu, 1 - i / nv)
      if (i && j) {
        const p = pos.length / 3 - 1
        index.push(p - nu - 2, p - 1, p, p - nu - 2, p, p - nu - 1)
      }
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}
const turned = (key: string, profile: [number, number][], n = 28) =>
  form(
    key,
    () =>
      new T.LatheGeometry(
        profile.map(([r, y]) => new T.Vector2(r, y)),
        n,
      ),
  )
// Cloth that was dropped, not laid out: gathered towards the middle, with folds.
const heap = (seed: number, w: number, d: number, high: number) =>
  form(['heap', seed, w, d, high].join(), () => {
    const random = rng(seed),
      waves = Array.from({ length: 6 }, () => [
        random() * 6.3,
        3.4 + random() * 6.5,
        random() * 6.3,
        random(),
      ])
    return surface(26, 22, (u, v) => {
      const a = u * 2 - 1,
        b = v * 2 - 1
      let lift = 0,
        dx = 0,
        dz = 0
      for (const [turn, rate, phase, force] of waves) {
        const s = Math.sin((a * Math.cos(turn) + b * Math.sin(turn)) * rate + phase)
        lift += force * (1 - Math.abs(s)) ** 2
        // The hem wanders in long, soft bends. Only the folds inside are tight.
        dx += force * Math.sin(b * (1.1 + rate * 0.12) + phase)
        dz += force * Math.sin(a * (1.1 + rate * 0.12) + turn)
      }
      const edge = Math.max(Math.abs(a), Math.abs(b))
      const y = 0.003 + high * (lift / 2.6) * (1 - 0.8 * edge ** 3) + high * 0.35 * (1 - edge) ** 0.6
      return [
        (a * (1 - 0.1 * b * b) * w) / 2 + dx * 0.02 * w,
        y,
        (b * (1 - 0.1 * a * a) * d) / 2 + dz * 0.02 * d,
      ]
    })
  })
// Two leaves that lift a little from the fold.
const spread = (w: number, h: number, rise: number) =>
  form(['spread', w, h, rise].join(), () =>
    surface(14, 4, (u, v) => [
      (u - 0.5) * w * (0.985 + 0.01 * Math.sin(v * 5)),
      0.004 + rise * Math.sin(Math.min(1, u * 1.04) * pi) ** 0.7 + 0.006 * Math.sin(u * 7 + v * 4) ** 2,
      (v - 0.5) * h,
    ]),
  )
type Maker = () => Craft
const make = (draw: (a: Craft) => void): Maker => {
  let made: Craft | undefined
  return () => {
    if (!made) {
      made = new Craft()
      draw(made)
    }
    return made
  }
}
const footprint = (a: Craft, w: number, d = w) => a.shade(0, 0, w, d, 0.0015)

function book(a: Craft, colour: T.Material, y: number, yaw: number, w: number, d: number, h: number) {
  const b = new Craft()
  b.box(0xcdbf99, 0.004, h / 2, 0, w - 0.012, h - 0.007, d - 0.012)
  for (const v of [0.002, h - 0.002]) b.box(colour, 0, v, 0, w, 0.004, d)
  b.tube(colour, -w / 2 + 0.002, h / 2, 0, h / 2, d, 1, 12, 0, half)
  for (const s of sides) b.box(brass, 0, h + 0.0003, s * d * 0.38, w * 0.82, 0.0006, 0.003)
  a.merge(b, 0, y, 0, yaw)
}
function pedestal(a: Craft, h: number, r: number) {
  a.tube('1', 0, h, 0, r, 0.022, 1, 28)
  a.ring(brass, 0, h - 0.012, 0, r * 0.98, 0.004, half)
  a.tube('1', 0, h * 0.55, 0, 0.03, h * 0.8, 0.75, 14)
  a.ball('1', 0, h * 0.32, 0, 0.055, 0.075, 0.055)
  a.ball('1', 0, h * 0.86, 0, 0.042, 0.035, 0.042)
  a.tube('1', 0, h * 0.13, 0, 0.062, 0.04, 0.7, 18)
  for (let i = 0; i < 3; i++) {
    const t = i * 2.094
    a.rod(
      '1',
      [Math.sin(t) * 0.04, h * 0.15, Math.cos(t) * 0.04],
      [Math.sin(t) * r * 0.95, 0.02, Math.cos(t) * r * 0.95],
      0.017,
      8,
    )
    a.ball('1', Math.sin(t) * r * 0.95, 0.02, Math.cos(t) * r * 0.95, 0.024)
  }
}
function handbag(a: Craft, colour: number) {
  footprint(a, 0.34, 0.2)
  const g = form('handbag', () =>
    surface(32, 10, (u, v) => {
      const t = u * 2 * pi,
        c = Math.cos(t),
        q = Math.sin(t),
        soft = (n: number) => Math.sign(n) * Math.abs(n) ** 0.45,
        slump = 1 + 0.12 * Math.sin(v * pi)
      return [soft(c) * (0.115 - 0.02 * v) * slump, v * 0.13, soft(q) * (0.045 * (1 - v) + 0.008) * slump]
    }),
  )
  a.put(g, leather(colour), [0, 0.002, 0])
  a.box(brass, 0, 0.133, 0, 0.185, 0.01, 0.02)
  for (const s of sides) a.ball(brass, s * 0.007, 0.143, 0, 0.0065)
  a.put(
    form('handle', () => new T.TorusGeometry(0.055, 0.005, 7, 24, pi)),
    leather(colour),
    [0, 0.128, 0.012],
    [1, 0.9, 1],
    [0.95, 0, 0],
  )
}
function newspaperFolded(a: Craft, page: number) {
  footprint(a, 0.4, 0.34)
  a.box(paper, 0, 0.004, 0, 0.3, 0.007, 0.212, 0.03)
  a.box(paper, 0.004, 0.01, 0.003, 0.297, 0.005, 0.21, -0.02)
  a.put(
    form('leaf', () => new T.PlaneGeometry(1, 1).rotateX(-half)),
    news(page),
    [0.002, 0.0136, 0.001],
    [0.212, 1, 0.298],
    [0, half - 0.01, 0],
  )
}
const spirits = new Map<number, T.Material>()
// Clear, and only as dark as it is deep.
function spirit(colour: number) {
  if (!spirits.has(colour))
    spirits.set(
      colour,
      new T.MeshStandardMaterial({
        color: colour,
        roughness: 0.08,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      }),
    )
  return spirits.get(colour)!
}
function tumbler(a: Craft, x: number, z: number, fill: number, colour = 0x8a3d06) {
  a.put(
    turned('tumbler', [
      [0, 0],
      [0.031, 0],
      [0.036, 0.09],
      [0.0345, 0.09],
      [0.03, 0.01],
      [0, 0.01],
    ]),
    crystal,
    [x, 0, z],
  )
  if (fill) a.tube(spirit(colour), x, 0.01 + fill / 2, z, 0.0305, fill, 1.05, 20)
}
function goblet(a: Craft, x: number, z: number, fill: number, colour = 0x4a0d14) {
  a.put(
    turned('goblet', [
      [0, 0.002],
      [0.033, 0.002],
      [0.031, 0.006],
      [0.005, 0.012],
      [0.004, 0.075],
      [0.012, 0.084],
      [0.034, 0.112],
      [0.037, 0.14],
      [0.032, 0.17],
      [0.031, 0.17],
      [0.0355, 0.14],
      [0.032, 0.112],
      [0, 0.087],
    ]),
    crystal,
    [x, 0, z],
  )
  if (fill)
    a.put(
      turned('wine', [
        [0, 0.088],
        [0.031, 0.112],
        [0.0345, 0.128],
        [0, 0.128],
      ]),
      colour,
      [x, 0, z],
      [1, 1, 1],
    )
}
function cup(a: Craft, x: number, z: number, turn: number, dregs: number) {
  const b = new Craft()
  b.put(
    turned('saucer', [
      [0, 0.004],
      [0.035, 0.004],
      [0.07, 0.014],
      [0.071, 0.012],
      [0.036, 0],
      [0, 0],
    ]),
    china,
    [0, 0, 0],
  )
  b.put(
    turned('cup', [
      [0, 0.006],
      [0.02, 0.006],
      [0.024, 0.014],
      [0.036, 0.034],
      [0.04, 0.06],
      [0.0385, 0.06],
      [0.033, 0.034],
      [0.02, 0.014],
      [0, 0.012],
    ]),
    china,
    [0, 0, 0],
  )
  b.ring(china, 0.047, 0.037, 0, 0.014, 0.0028)
  b.tube(0x4a2a14, 0, 0.013 + dregs / 2, 0, 0.026 + dregs * 0.24, dregs, 1.12, 20)
  b.ring(brass, 0, 0.0145, 0, 0.069, 0.0007, half)
  b.rod(silver, [-0.05, 0.016, -0.045], [0.03, 0.0125, -0.047], 0.0016, 6)
  b.ball(silver, 0.038, 0.013, -0.047, 0.012, 0.003, 0.008)
  a.merge(b, x, 0, z, turn)
}
function plate(a: Craft, x: number, z: number, r = 0.095) {
  a.put(
    turned(
      'plate',
      [
        [0, 0.004],
        [0.62, 0.004],
        [1, (0.02 / 0.095) * 0.095],
        [1.005, 0.017],
        [0.64, 0],
        [0, 0],
      ],
      40,
    ),
    china,
    [x, 0, z],
    [r, 1, r],
  )
  a.ring(0x35506d, x, 0.0175, z, r * 0.94, r * 0.008, half)
}
function crumbs(a: Craft, seed: number, x: number, z: number, r: number, y: number, n = 16) {
  const random = rng(seed)
  for (let i = 0; i < n; i++) {
    const t = random() * 6.3,
      d = r * Math.sqrt(random()),
      s = 0.0015 + 0.003 * random() ** 2
    a.ball(
      random() < 0.5 ? 0xb98a4e : 0xd9bb86,
      x + Math.sin(t) * d,
      y + s * 0.5,
      z + Math.cos(t) * d,
      s,
      s * 0.7,
      s * 1.2,
    )
  }
}
const glove = () =>
  form('glove', () => {
    const s = new T.Shape()
    s.moveTo(-0.03, -0.1)
    s.lineTo(0.03, -0.1)
    s.quadraticCurveTo(0.026, -0.05, 0.037, -0.015)
    s.lineTo(0.066, 0.02)
    s.quadraticCurveTo(0.071, 0.034, 0.058, 0.034)
    s.lineTo(0.036, 0.018)
    for (const [x, y] of [
      [0.026, 0.086],
      [0.007, 0.099],
      [-0.012, 0.093],
      [-0.03, 0.073],
    ]) {
      s.lineTo(x + 0.0085, y)
      s.quadraticCurveTo(x, y + 0.014, x - 0.0085, y)
      s.lineTo(x - 0.0095, 0.03)
    }
    s.quadraticCurveTo(-0.04, -0.02, -0.03, -0.1)
    return new T.ExtrudeGeometry(s, {
      depth: 0.004,
      bevelEnabled: true,
      bevelSize: 0.003,
      bevelThickness: 0.004,
      bevelSegments: 2,
      curveSegments: 5,
    })
      .rotateX(-half)
      .translate(0, 0.004, 0)
  })
function gloves(a: Craft, m: T.Material) {
  footprint(a, 0.24, 0.28)
  a.put(glove(), m, [-0.02, 0, 0], [1, 1, 1], [0, 0.2, 0])
  a.put(glove(), m, [0.03, 0.011, 0.012], [-1, 1, 1], [0.03, -0.35, 0.05])
}
function bowler(a: Craft, colour: number) {
  footprint(a, 0.36, 0.42)
  const felt = fabric(colour)
  a.put(
    turned('bowler', [
      [0.142, 0.03],
      [0.15, 0.024],
      [0.144, 0.013],
      [0.1, 0.008],
      [0.098, 0.05],
      [0.094, 0.09],
      [0.07, 0.125],
      [0.03, 0.137],
      [0, 0.138],
    ]),
    felt,
    [0, 0, 0],
    [0.92, 1, 1.12],
  )
  a.put(
    turned('band', [
      [0.101, 0.01],
      [0.1005, 0.036],
    ]),
    black,
    [0, 0, 0],
    [0.92, 1, 1.12],
  )
}
function boater(a: Craft, ribbon: number) {
  footprint(a, 0.38, 0.42)
  const straw = 0xd9be84
  a.put(
    turned('boater', [
      [0.15, 0.008],
      [0.151, 0.004],
      [0.095, 0.002],
      [0.094, 0.075],
      [0.088, 0.08],
      [0, 0.081],
    ]),
    fabric(straw),
    [0, 0, 0],
    [0.94, 1, 1.1],
  )
  a.put(
    turned('ribbon', [
      [0.0965, 0.006],
      [0.096, 0.045],
    ]),
    fabric(ribbon),
    [0, 0, 0],
    [0.94, 1, 1.1],
  )
  a.box(ribbon, 0.092, 0.026, 0, 0.012, 0.028, 0.05)
}
function flatCap(a: Craft, colour: number) {
  footprint(a, 0.32)
  // Eight gores over a band. The crown has slumped forward on to the peak.
  a.put(
    form('cap crown', () =>
      surface(64, 14, (u, v) => {
        const t = u * 2 * pi,
          gore = Math.abs(Math.sin(t * 4)),
          // Out from the band, over the bulge and in to the button.
          r =
            v < 0.35
              ? 0.098 + 0.036 * Math.sin((v / 0.35) * half)
              : 0.134 * Math.cos(((v - 0.35) / 0.65) * half),
          h =
            v < 0.35
              ? 0.012 + 0.03 * (v / 0.35) ** 1.4
              : 0.042 + 0.036 * Math.sin(((v - 0.35) / 0.65) * half),
          fold = 0.006 * Math.sin(t * 3 + 1) * Math.sin(v * pi) + 0.004 * gore * Math.sin(v * pi)
        const z = Math.cos(t) * r * 1.06
        return [
          Math.sin(t) * (r + fold),
          Math.max(0.004, h + fold - 0.12 * Math.max(0, z) * h * 3.2),
          z + 0.16 * h,
        ]
      }),
    ),
    fabric(colour),
    [0, 0, 0],
  )
  a.put(
    form('cap peak', () =>
      surface(22, 10, (u, v) => {
        // Out along the upper side and back underneath.
        const t = (u - 0.5) * 2,
          out = v < 0.5 ? v * 2 : 2 - v * 2,
          angle = t * 1.02,
          r = 0.094 + 0.056 * out * (1 - 0.72 * t * t)
        return [
          Math.sin(angle) * r,
          0.02 - 0.015 * out + 0.014 * t * t * (1 - out) - (v < 0.5 ? 0 : 0.004),
          Math.cos(angle) * r * 1.06 + 0.004,
        ]
      }),
    ),
    fabric(new T.Color(colour).multiplyScalar(0.8).getHex()),
    [0, 0, 0],
  )
  a.ball(fabric(colour), 0, 0.079, 0.012, 0.009, 0.005, 0.009)
}
function ladyHat(a: Craft, tone: number, ribbon: number, seed: number) {
  footprint(a, 0.5)
  a.put(
    form('brim', () =>
      surface(48, 5, (u, v) => {
        const t = u * 2 * pi,
          r = 0.085 + v * 0.125
        return [
          Math.sin(t) * r,
          0.02 + v * v * 0.02 * (1 + 0.9 * Math.sin(t * 2 + 0.6)),
          Math.cos(t) * r * 1.06,
        ]
      }),
    ),
    fabric(tone),
    [0, 0, 0],
  )
  a.put(
    turned('crown', [
      [0.088, 0.018],
      [0.092, 0.07],
      [0.078, 0.098],
      [0, 0.103],
    ]),
    fabric(tone),
    [0, 0, 0],
  )
  a.put(
    turned('sash', [
      [0.0925, 0.022],
      [0.0955, 0.05],
    ]),
    fabric(ribbon),
    [0, 0, 0],
  )
  const random = rng(seed)
  for (let i = 0; i < 7; i++) {
    const t = 0.5 + i * 0.28
    a.ball(
      i % 3 ? ribbon : 0xe4cfc0,
      Math.sin(t) * 0.105,
      0.05 + random() * 0.03,
      Math.cos(t) * 0.105,
      0.021,
      0.018,
      0.021,
    )
  }
}
function shoes(a: Craft, m: T.Material, boot: boolean) {
  footprint(a, 0.28, 0.36)
  for (const s of sides) {
    const b = new Craft()
    b.ball(m, 0, 0.036, 0.065, 0.041, 0.032, 0.075)
    b.ball(m, 0, 0.046, -0.045, 0.036, 0.042, 0.066)
    if (boot) b.tube(m, 0, 0.12, -0.052, 0.042, 0.15, 1.08, 18)
    b.tube(dark, 0, boot ? 0.196 : 0.08, -0.05, boot ? 0.041 : 0.03, 0.003, 1, 18)
    b.box(dark, 0, 0.012, 0.03, 0.07, 0.007, 0.19)
    b.box(dark, 0, 0.009, -0.075, 0.056, 0.018, 0.05)
    if (boot)
      for (let i = 0; i < 4; i++)
        b.rod(
          dark,
          [-0.014, 0.072 + i * 0.03, -0.008 - i * 0.004],
          [0.014, 0.08 + i * 0.03, -0.008 - i * 0.004],
          0.0025,
          5,
        )
    a.merge(b, s * 0.055, 0, s * 0.018, s * 0.14)
  }
}
function case_(a: Craft, m: T.Material, w: number, h: number, d: number) {
  footprint(a, w * 1.25, d * 1.5)
  a.box(m, 0, h / 2 + 0.008, 0, w, h, d)
  for (const s of sides) {
    a.box(dark, s * w * 0.29, h / 2 + 0.008, 0, 0.03, h + 0.006, d + 0.006)
    a.box(brass, s * w * 0.29, h * 0.66, d / 2 + 0.006, 0.036, 0.03, 0.008)
    for (const t of sides)
      for (const u of sides) a.ball(brass, (s * w) / 2, h / 2 + 0.008 + (t * h) / 2, (u * d) / 2, 0.014)
  }
  a.box(dark, 0, h * 0.62, d / 2 + 0.001, w, 0.005, 0.002)
  a.rod(dark, [-0.06, h + 0.03, 0], [0.06, h + 0.03, 0], 0.009)
  for (const s of sides) a.rod(dark, [s * 0.06, h + 0.03, 0], [s * 0.07, h, 0], 0.007)
  a.box(paper, -w * 0.08, h * 0.35, d / 2 + 0.0035, w * 0.17, h * 0.2, 0.001, 0, 0, 0.12)
}
function closedUmbrella(a: Craft, colour: number, parasol = false) {
  // Lies on its side, slightly rolled open.
  const g = turned(
    'umbrella',
    [
      [0.006, 0],
      [0.013, 0.05],
      [0.02, 0.25],
      [0.031, 0.48],
      [0.034, 0.56],
      [0.012, 0.575],
    ],
    10,
  )
  a.shade(0, 0, 0.98, 0.14, 0.0015)
  a.put(g, fabric(colour), [-0.44, 0.03, 0], [1, 1, 1], [0, 0, -half + 0.02])
  a.rod(parasol ? 0xd8c7a0 : 0x3a2115, [-0.49, 0.03, 0], [0.4, 0.02, 0], 0.0055)
  if (parasol) a.ball(0xd8c7a0, 0.41, 0.02, 0, 0.018)
  else {
    a.put(
      form('crook', () => new T.TorusGeometry(0.04, 0.0085, 8, 18, pi)),
      0x3a2115,
      [0.4, 0.02, 0.04],
      [1, 1, 1],
      [half, 0, -half],
    )
  }
}

// What is left of a main course, for a plate that is already there.
function meal(a: Craft, left: number) {
  const random = rng(left * 10 + 3)
  const gravy = new T.MeshStandardMaterial({ color: 0x6b3a1a, roughness: 0.18 })
  a.tube(gravy, 0.012, 0.0015, 0.008, 0.052, 0.002, 1, 22, 0.4, 0, 0, 0.72)
  a.tube(gravy, -0.04, 0.0014, -0.024, 0.017, 0.002, 1, 14)
  if (left > 0.1) {
    for (let i = 0; i < (left > 0.7 ? 3 : 1); i++)
      a.ball(0x7e4526, 0.024 - i * 0.016, 0.009 + i * 0.002, 0.022 - i * 0.005, 0.034, 0.0075, 0.024)
    for (let i = 0; i < (left > 0.7 ? 4 : 2); i++)
      a.ball(0xe0b562, -0.036 + (i % 2) * 0.027, 0.013, -0.006 + (i >> 1) * 0.027, 0.0145, 0.012, 0.013)
  } else a.rod(0xe4d7bd, [-0.02, 0.006, 0.01], [0.03, 0.007, 0.022], 0.0045, 7)
  for (let i = 0; i < 4 + left * 14; i++) {
    const t = random() * 6.3,
      d = 0.02 * random()
    a.ball(0x58752f, 0.02 + Math.sin(t) * d, 0.005 + 0.004 * random(), -0.036 + Math.cos(t) * d, 0.0052)
  }
  // Knife and fork: laid together at the end, resting on the rim before that.
  const n = left > 0.1 ? 1 : 0
  a.rod(silver, [0.045 + n * 0.02, 0.012, 0.1], [0.012 + n * 0.04, 0.006, -0.03], 0.0021, 6)
  a.rod(silver, [0.03 - n * 0.09, 0.012, 0.104], [-0.002 - n * 0.035, 0.006, -0.02], 0.0021, 6)
}

export const props: Record<string, Maker> = {
  news: make((a) => newspaperFolded(a, 0)),
  news2: make((a) => newspaperFolded(a, 2)),
  newsOpen: make((a) => {
    footprint(a, 0.7, 0.5)
    a.put(spread(0.56, 0.37, 0.012), news(1), [0, 0, 0])
    a.put(spread(0.55, 0.365, 0.008), news(0), [0.02, 0.001, 0.012], [1, 0.8, 1], [0, 0.06, 0])
  }),
  // A page that slipped to the floor.
  loosePage: make((a) => {
    footprint(a, 0.36, 0.44)
    a.put(spread(0.28, 0.37, 0.022), news(2), [0, 0, 0])
  }),
  book: make((a) => {
    footprint(a, 0.22, 0.28)
    book(a, oxblood, 0, 0.1, 0.13, 0.19, 0.03)
  }),
  books: make((a) => {
    footprint(a, 0.25, 0.29)
    book(a, leather(0x24402f), 0, 0.05, 0.15, 0.22, 0.036)
    book(a, tan, 0.036, -0.24, 0.13, 0.19, 0.026)
    book(a, leather(0x2b3450), 0.062, 0.34, 0.11, 0.17, 0.022)
  }),
  bookOpen: make((a) => {
    footprint(a, 0.36, 0.28)
    a.box(oxblood, 0, 0.003, 0, 0.275, 0.005, 0.195)
    for (const s of sides)
      a.put(
        form('page' + s, () =>
          surface(10, 2, (u, v) => [
            s * (0.002 + (s > 0 ? u : 1 - u) * 0.128),
            0.008 + 0.016 * Math.sin(Math.min(1, (s > 0 ? u : 1 - u) * 1.05 + 0.12) * pi) ** 0.8,
            (v - 0.5) * 0.185,
          ]),
        ),
        print(),
        [0, 0, 0],
      )
    a.box(0x8d2b26, 0.012, 0.026, 0.06, 0.007, 0.001, 0.12, 0.12)
  }),
  letter: make((a) => {
    footprint(a, 0.3, 0.3)
    a.put(spread(0.14, 0.19, 0.004), hand(), [-0.03, 0, 0], [1, 1, 1], [0, 0.12, 0])
    a.box(envelopeFace(), 0.07, 0.0035, 0.045, 0.15, 0.003, 0.092, -0.3)
    a.rod(dark, [0.0, 0.012, -0.08], [0.1, 0.008, -0.03], 0.0038)
    a.rod(brass, [-0.02, 0.012, -0.09], [0.001, 0.012, -0.0795], 0.0026)
  }),
  letters: make((a) => {
    footprint(a, 0.24, 0.2)
    const random = rng(5)
    for (let i = 0; i < 5; i++)
      a.box(
        envelopeFace(),
        (random() - 0.5) * 0.03,
        0.002 + i * 0.004,
        (random() - 0.5) * 0.03,
        0.15,
        0.0034,
        0.092,
        (random() - 0.5) * 0.8,
      )
  }),
  postcards: make((a) => {
    footprint(a, 0.24, 0.2)
    for (const [i, c] of [0x7d93a0, 0xa89a78, 0x8f6d57].entries()) {
      a.box(
        paper,
        i * 0.05 - 0.05,
        0.002 + i * 0.0016,
        i * 0.022 - 0.02,
        0.138,
        0.0014,
        0.088,
        i * 0.42 - 0.3,
      )
      a.box(c, i * 0.05 - 0.05, 0.0029 + i * 0.0016, i * 0.022 - 0.02, 0.126, 0.0006, 0.076, i * 0.42 - 0.3)
    }
  }),
  gloves: make((a) => gloves(a, leather(0xc9b797))),
  glovesDark: make((a) => gloves(a, oxblood)),
  bowler: make((a) => bowler(a, 0x201d1c)),
  boater: make((a) => boater(a, 0x23304a)),
  cap: make((a) => flatCap(a, 0x5b5347)),
  hatBlue: make((a) => ladyHat(a, 0x34495c, 0x9fb4b4, 3)),
  hatRose: make((a) => ladyHat(a, 0x6b3a33, 0xd2a79a, 8)),
  whisky: make((a) => {
    footprint(a, 0.12)
    tumbler(a, 0, 0, 0.026)
    a.ring(0x7b4a22, 0.055, 0.0008, 0.045, 0.034, 0.0005, half)
  }),
  whiskyPair: make((a) => {
    footprint(a, 0.24, 0.16)
    tumbler(a, -0.05, 0.02, 0.012)
    tumbler(a, 0.055, -0.02, 0.041)
  }),
  wine: make((a) => {
    footprint(a, 0.1)
    goblet(a, 0, 0, 1)
  }),
  winePair: make((a) => {
    footprint(a, 0.22, 0.14)
    goblet(a, -0.05, 0.01, 0)
    goblet(a, 0.05, -0.015, 1, 0xc9a24a)
  }),
  tea: make((a) => {
    footprint(a, 0.2)
    cup(a, 0, 0, 0.7, 0.006)
  }),
  teaPair: make((a) => {
    footprint(a, 0.34, 0.24)
    cup(a, -0.075, 0.02, 2.4, 0.004)
    cup(a, 0.085, -0.02, -0.5, 0.03)
    crumbs(a, 4, 0, 0.08, 0.05, 0, 10)
  }),
  cake: make((a) => {
    footprint(a, 0.24)
    plate(a, 0, 0, 0.082)
    a.box(0xc9974f, 0.012, 0.022, -0.008, 0.05, 0.03, 0.036, 0.4)
    a.box(0x6a1d22, 0.012, 0.0385, -0.008, 0.05, 0.004, 0.036, 0.4)
    crumbs(a, 9, -0.012, 0.01, 0.052, 0.005, 18)
    a.rod(silver, [-0.05, 0.021, 0.05], [0.07, 0.021, 0.028], 0.002, 6)
    a.box(silver, 0.082, 0.021, 0.0262, 0.03, 0.0015, 0.013, 0.18)
  }),
  fruit: make((a) => {
    footprint(a, 0.26)
    plate(a, 0, 0)
    a.ball(0xc9742a, 0.035, 0.034, -0.02, 0.033)
    a.put(
      form('peel', () => new T.TorusGeometry(0.03, 0.007, 5, 22, 4.6).rotateX(half).scale(1, 0.45, 1)),
      0xd98a35,
      [-0.035, 0.012, 0.03],
    )
    a.ball(0xe8dcc0, -0.03, 0.022, -0.04, 0.011, 0.016, 0.011)
    a.ball(0x9c3329, -0.03, 0.036, -0.04, 0.015, 0.007, 0.015)
    a.rod(silver, [0.0, 0.021, 0.07], [0.1, 0.02, 0.035], 0.003, 6)
  }),
  napkin: make((a) => {
    footprint(a, 0.27)
    a.put(heap(3, 0.23, 0.21, 0.045), fabric(linen), [0, 0, 0])
  }),
  handkerchief: make((a) => a.put(heap(6, 0.16, 0.14, 0.024), fabric(0xf1ece3), [0, 0, 0])),
  ashtray: make((a) => {
    footprint(a, 0.17)
    a.put(
      turned('ash', [
        [0, 0.006],
        [0.045, 0.006],
        [0.056, 0.026],
        [0.063, 0.026],
        [0.056, 0],
        [0, 0],
      ]),
      crystal,
      [0, 0, 0],
    )
    a.tube(0x6d6962, 0, 0.0085, 0, 0.042, 0.005, 0.9, 18)
    a.rod(0x5a3520, [0.012, 0.025, 0], [0.083, 0.032, 0.012], 0.0072)
    a.rod(0xaaa59b, [-0.001, 0.0238, -0.002], [0.012, 0.025, 0], 0.0069)
    for (const [x, z] of [
      [-0.02, 0.013],
      [-0.012, -0.022],
    ])
      a.rod(0xc4b48f, [x, 0.012, z], [x + 0.028, 0.013, z + 0.012], 0.0015, 5)
  }),
  pipe: make((a) => {
    footprint(a, 0.2, 0.12)
    a.tube(0x4b2716, -0.055, 0.024, 0, 0.0175, 0.04, 1.08, 18, 0, 0, 0.35)
    a.tube(0x171412, -0.0615, 0.0437, 0, 0.0145, 0.002, 1, 16, 0, 0, 0.35)
    a.rod(0x4b2716, [-0.05, 0.012, 0], [0.01, 0.015, 0], 0.0062)
    a.rod(black, [0.01, 0.015, 0], [0.08, 0.008, 0], 0.0045)
    a.box(0xa8342a, 0.03, 0.007, 0.06, 0.052, 0.014, 0.035, 0.4)
    a.box(0xd8c58c, 0.03, 0.0143, 0.06, 0.044, 0.0006, 0.027, 0.4)
  }),
  cards: make((a) => {
    footprint(a, 0.42, 0.34)
    const flat = form('leaf', () => new T.PlaneGeometry(1, 1).rotateX(-half))
    for (let i = 0; i < 5; i++)
      a.put(
        flat,
        cardFace(i),
        [-0.09 + i * 0.024, 0.002 + i * 0.0008, 0.06 + Math.abs(i - 2) * 0.005],
        [0.062, 1, 0.088],
        [0, 0.3 - i * 0.15, 0],
      )
    a.box(cardBack(), 0.1, 0.007, -0.04, 0.062, 0.013, 0.088, 0.2)
    for (let i = 0; i < 3; i++)
      a.box(
        cardBack(),
        0.03 - i * 0.05,
        0.0015 + i * 0.001,
        -0.075 + i * 0.014,
        0.062,
        0.0012,
        0.088,
        i * 0.9,
      )
    for (let i = 0; i < 6; i++)
      a.tube(
        i % 2 ? 0x8f2b25 : 0xe9dfc6,
        0.115,
        0.0025 + (i % 4) * 0.004,
        0.06 + (i > 3 ? 0.045 : 0),
        0.018,
        0.0036,
        1,
        18,
      )
  }),
  spectacles: make((a) => {
    footprint(a, 0.17, 0.14)
    for (const s of sides) {
      a.ring(brass, s * 0.031, 0.012, 0.035, 0.02, 0.0012, half - 0.5)
      a.rod(brass, [s * 0.052, 0.02, 0.028], [s * 0.044, 0.003, -0.07], 0.0011, 5)
    }
    a.rod(brass, [-0.011, 0.016, 0.03], [0.011, 0.016, 0.03], 0.0012, 5)
  }),
  fan: make((a) => {
    footprint(a, 0.36, 0.22)
    for (let i = 0; i < 13; i++) {
      const t = -1.05 + i * 0.175
      a.box(
        i % 2 ? 0xd9b9a5 : 0xe7d3c0,
        Math.sin(t) * 0.1,
        0.004 + (i % 2) * 0.002,
        0.07 - Math.cos(t) * 0.1,
        0.031,
        0.0012,
        0.1,
        -t,
      )
      a.rod(0xd8c7a0, [0, 0.004, 0.07], [Math.sin(t) * 0.155, 0.0055, 0.07 - Math.cos(t) * 0.155], 0.0018, 5)
    }
  }),
  bagTan: make((a) => handbag(a, 0x8a5a34)),
  reticule: make((a) => {
    footprint(a, 0.24, 0.2)
    // A beaded evening bag, fallen on its side.
    a.put(
      turned(
        'reticule',
        [
          [0.0, 0],
          [0.018, 0.004],
          [0.05, 0.03],
          [0.058, 0.07],
          [0.04, 0.105],
          [0.02, 0.118],
          [0.034, 0.135],
        ],
        22,
      ),
      fabric(0x20242c),
      [-0.05, 0.028, 0],
      [1, 1, 0.5],
      [half, half, 0],
    )
    for (let i = 0; i < 26; i++) {
      const t = i * 2.4
      a.ball(
        silver,
        0.012 + 0.036 * Math.sin(t) * ((i % 5) / 5 + 0.2),
        0.054,
        0.034 * Math.cos(t) * ((i % 4) / 4 + 0.2),
        0.0022,
      )
    }
    a.put(
      form('strap', () => new T.TorusGeometry(0.07, 0.0035, 6, 24, pi)),
      0x20242c,
      [0.075, 0.006, 0],
      [0.8, 0.8, 1],
      [half, 0.4, 0],
    )
  }),
  bookBlue: make((a) => {
    footprint(a, 0.22, 0.28)
    book(a, leather(0x2b3a55), 0, -0.2, 0.12, 0.18, 0.024)
    a.box(paper, 0.03, 0.0245, 0.09, 0.02, 0.0008, 0.05, -0.2)
  }),
  shawlGreen: make((a) => a.put(heap(13, 0.36, 0.33, 0.115), fabric(0x46584a), [0, 0, 0])),
  shawlGrey: make((a) => a.put(heap(15, 0.4, 0.29, 0.12), fabric(0x8b867c), [0, 0, 0])),
  bundle: make((a) => {
    footprint(a, 0.28, 0.2)
    const random = rng(23)
    for (let i = 0; i < 9; i++)
      a.box(
        [0xd8c7a6, 0xa9815a, 0x93a3ad, 0xe6dcc2][Math.floor(random() * 4)],
        (random() - 0.5) * 0.012,
        0.004 + i * 0.0068,
        (random() - 0.5) * 0.012,
        0.15 + random() * 0.04,
        0.0062,
        0.09 + random() * 0.02,
        (random() - 0.5) * 0.12,
      )
    a.box(0x8a6b43, 0, 0.032, 0, 0.004, 0.066, 0.122)
    a.box(0x8a6b43, 0, 0.032, 0, 0.2, 0.066, 0.004)
    a.ball(0x8a6b43, 0, 0.067, 0, 0.008, 0.005, 0.008)
  }),
  slips: make((a) => {
    const random = rng(44)
    for (let i = 0; i < 6; i++)
      a.box(
        i % 3 ? envelopeFace() : 0xa9815a,
        (random() - 0.5) * 0.7,
        0.002 + i * 0.001,
        (random() - 0.5) * 0.5,
        0.15,
        0.0014,
        0.092,
        random() * 6,
      )
    for (let i = 0; i < 4; i++)
      a.rod(
        0x8a6b43,
        [i * 0.06 - 0.2, 0.003, Math.sin(i * 2) * 0.05],
        [i * 0.06 - 0.14, 0.003, Math.sin(i * 2 + 2) * 0.05],
        0.0016,
        4,
      )
  }),
  ledger: make((a) => {
    footprint(a, 0.46, 0.34)
    a.box(leather(0x2f4334), 0, 0.006, 0, 0.42, 0.012, 0.29)
    for (const s of sides)
      a.put(
        form('page' + s, () => new T.PlaneGeometry(0.13, 0.185).rotateX(-half)),
        print(),
        [s * 0.1, 0.022, 0],
        [1.5, 1, 1.48],
        [0, 0, s * -0.05],
      )
    a.rod(0x24324a, [0.06, 0.032, 0.1], [0.2, 0.026, 0.03], 0.0042)
  }),
  // The bill of fare, standing half open.
  menu: make((a) => {
    for (const s of sides) {
      const b = new Craft()
      b.box(0xe6dcc3, 0.045, 0.072, 0, 0.09, 0.144, 0.0014)
      b.box(0x9c7434, 0.045, 0.125, 0.0011, 0.05, 0.006, 0.0006)
      for (let i = 0; i < 8; i++)
        b.box(0x7b7160, 0.045, 0.108 - i * 0.011, 0.0011, 0.03 + 0.03 * ((i * 7) % 3) * 0.5, 0.0026, 0.0006)
      a.merge(b, 0, 0, 0, s > 0 ? -0.55 : pi + 0.55)
    }
  }),
  // Small furniture for the bare stretches of wall.
  fern: make((a) => palm(a, 0, 0, 0.62)),
  flowerStand: make((a) => {
    footprint(a, 0.5)
    pedestal(a, 0.88, 0.15)
    const b = new Craft()
    bouquet(b, 0, 0, 0)
    a.merge(b, 0, 0.895, 0, 0.4)
  }),
  lampStand: make((a) => {
    footprint(a, 0.5)
    pedestal(a, 0.7, 0.17)
    a.tube(brass, 0, 0.725, 0, 0.062, 0.02, 0.8, 20)
    a.tube(brass, 0, 0.84, 0, 0.012, 0.24, 1, 10)
    a.tube(0xd9b98a, 0, 1.0, 0, 0.13, 0.14, 0.55, 28)
    a.ring(brass, 0, 0.935, 0, 0.13, 0.004, half)
    a.merge(props.book(), -0.09, 0.712, 0.07, 0.6)
  }),
  readingStand: make((a) => {
    footprint(a, 0.5)
    pedestal(a, 0.66, 0.17)
    a.merge(props.tea(), 0.05, 0.672, 0.05, 1.2)
    a.merge(props.postcards(), -0.08, 0.672, -0.05, 0.3)
  }),
  fireBuckets: make((a) => {
    footprint(a, 0.5)
    for (const [x, z] of [
      [-0.12, 0.02],
      [0.13, -0.03],
    ]) {
      a.tube(0x54231c, x, 0.13, z, 0.11, 0.24, 1.3, 20)
      a.ring(0x3c1a15, x, 0.25, z, 0.128, 0.006, half)
      a.tube(0xa8946a, x, 0.225, z, 0.118, 0.012, 1, 20)
      a.rod(steel, [x - 0.12, 0.25, z], [x - 0.1, 0.15, z + 0.125], 0.005, 6)
      a.rod(steel, [x + 0.12, 0.25, z], [x + 0.1, 0.15, z + 0.125], 0.005, 6)
      a.rod(steel, [x - 0.1, 0.15, z + 0.125], [x + 0.1, 0.15, z + 0.125], 0.005, 6)
    }
  }),
  broomLeft: make((a) => {
    footprint(a, 0.4)
    a.rod(0x9c7a4c, [0, 0.12, 0.05], [0.04, 1.35, -0.12], 0.013, 8)
    a.box(0x7a5a38, 0, 0.12, 0.05, 0.28, 0.045, 0.06)
    a.box(0xa58450, 0, 0.05, 0.05, 0.27, 0.1, 0.05)
  }),
  coins: make((a) => {
    const random = rng(12)
    for (let i = 0; i < 9; i++)
      a.tube(
        i % 3 ? silver : brass,
        i < 4 ? 0 : (random() - 0.5) * 0.11,
        i < 4 ? 0.001 + i * 0.002 : 0.001,
        i < 4 ? 0 : (random() - 0.5) * 0.11,
        0.012 + 0.003 * (i % 2),
        0.0019,
        1,
        18,
      )
  }),
  keys: make((a) => {
    a.ring(steel, 0, 0.003, 0, 0.02, 0.0016, half)
    for (const t of [0.3, 1.1, 1.9]) {
      a.rod(
        t > 1.5 ? brass : steel,
        [Math.sin(t) * 0.02, 0.003, Math.cos(t) * 0.02],
        [Math.sin(t) * 0.085, 0.003, Math.cos(t) * 0.085],
        0.003,
        6,
      )
      a.box(t > 1.5 ? brass : steel, Math.sin(t) * 0.08, 0.003, Math.cos(t) * 0.08, 0.018, 0.003, 0.01, t)
    }
    a.box(0x7c4e2c, -0.03, 0.002, -0.012, 0.05, 0.003, 0.025, 0.5)
  }),
  clock: make((a) => {
    a.box('1', 0, 0.02, 0, 0.26, 0.04, 0.12)
    a.box('1', 0, 0.1, 0, 0.2, 0.15, 0.1)
    a.tube('1', 0, 0.175, 0, 0.1, 0.1, 1, 30, 0, half)
    a.tube(brass, 0, 0.13, 0.051, 0.072, 0.006, 1, 30, 0, half)
    a.tube(china, 0, 0.13, 0.055, 0.064, 0.004, 1, 30, 0, half)
    a.rod(dark, [0, 0.13, 0.059], [0.02, 0.164, 0.059], 0.0022, 5)
    a.rod(dark, [0, 0.13, 0.0595], [-0.032, 0.137, 0.0595], 0.0027, 5)
  }),
  photographs: make((a) => {
    for (const [x, w, h, yaw] of [
      [-0.1, 0.12, 0.17, 0.3],
      [0.09, 0.1, 0.14, -0.35],
    ]) {
      const b = new Craft()
      b.box(brass, 0, h / 2, 0, w, h, 0.012, 0, -0.17)
      b.box(0xb9a98a, 0, h / 2, 0.0075, w - 0.02, h - 0.02, 0.002, 0, -0.17)
      b.ball(0x5b4a39, 0, h * 0.62, 0.0065, w * 0.13, h * 0.13, 0.003)
      b.ball(0x4a3b2e, 0, h * 0.32, 0.013, w * 0.27, h * 0.19, 0.003)
      a.merge(b, x, 0, 0, yaw)
    }
  }),
  invitations: make((a) => {
    for (const [x, t, c] of [
      [-0.05, 0.1, 0xefe7d2],
      [0.03, -0.12, 0xe2d2c4],
      [0.1, 0.05, 0xf3ecd9],
    ])
      a.box(c, x, 0.052, 0, 0.12, 0.1, 0.002, t * 2, -0.2, t)
  }),
  bag: make((a) => handbag(a, 0x3d2320)),
  shawl: make((a) => {
    a.put(heap(12, 0.38, 0.32, 0.12), fabric(0x8c5a4c), [0, 0, 0])
  }),
  scarf: make((a) => {
    a.put(heap(21, 0.4, 0.16, 0.085), fabric(0x3f5566), [0, 0, 0])
  }),
  coat: make((a) => {
    a.put(heap(17, 0.46, 0.36, 0.17), fabric(0x2c2a2b), [0, 0, 0])
  }),
  // A travelling rug over the foot of a deck chair, one corner hanging down.
  ...Object.fromEntries(
    [0, 1, 2].map((i) => [
      'lapRug' + i,
      make((a) => {
        const at = (u: number, v: number): XYZ => {
          const z = -0.05 + v * (0.92 + 0.1 * i),
            x = (u - 0.5) * 0.86 + 0.05 * Math.sin(v * 3 + i * 2) + (i - 1) * 0.05,
            over = Math.max(0, Math.abs(x) - 0.3),
            bed = 0.468 - 0.268 * Math.max(0, z - 0.36)
          return [
            Math.sign(x) * Math.min(Math.abs(x), 0.3 + over * 0.22),
            bed - over * 0.95 + 0.011 * Math.sin(u * 17 + v * 5 + i) * Math.sin(v * 9 + i * 2) + 0.012,
            z + 0.012 * Math.sin(u * 13),
          ]
        }
        a.put(surface(34, 26, at), tartan(i), [0, 0, 0])
        for (let j = 0; j <= 26; j++) {
          const p = at(j / 26, 1)
          a.rod(
            [0x3b4636, 0x5b332c, 0x2f3c4f][i],
            p,
            [p[0] + 0.004 * Math.sin(j * 3), p[1] - 0.035, p[2] + 0.012],
            0.0028,
            4,
          )
        }
      }),
    ]),
  ),
  rug: make((a) => {
    for (const [i, c] of [0x4d5a48, 0x6b4438, 0x4d5a48].entries())
      a.box(c, 0.004 * i, 0.012 + i * 0.022, 0, 0.4 - i * 0.012, 0.021, 0.3, 0.03 * i)
    for (let i = 0; i < 17; i++)
      a.rod(0x8b7a5f, [-0.19 + i * 0.0235, 0.055, 0.15], [-0.187 + i * 0.0235, 0.022, 0.166], 0.0022, 4)
  }),
  knitting: make((a) => {
    footprint(a, 0.3, 0.24)
    a.ball(0x9a4a45, -0.07, 0.042, 0.02, 0.043)
    for (let i = 0; i < 5; i++) a.ring(0x8b403c, -0.07, 0.042, 0.02, 0.0415, 0.0028, i * 0.7, i * 1.1)
    a.put(heap(31, 0.2, 0.15, 0.02), fabric(0x9a4a45), [0.06, 0, 0.01])
    a.rod(steel, [-0.01, 0.03, -0.1], [0.16, 0.018, 0.09], 0.0022, 6)
    a.rod(steel, [0.02, 0.018, 0.1], [0.13, 0.034, -0.09], 0.0022, 6)
  }),
  umbrella: make((a) => closedUmbrella(a, 0x1f2022)),
  parasol: make((a) => closedUmbrella(a, 0xddcdb0, true)),
  cane: make((a) => {
    a.shade(0, 0, 1.0, 0.09, 0.0015)
    a.rod(0x3a2115, [-0.45, 0.012, 0], [0.42, 0.018, 0], 0.009)
    a.ball(silver, 0.435, 0.02, 0, 0.022)
    a.tube(brass, -0.455, 0.012, 0, 0.01, 0.03, 1, 12, 0, 0, half)
  }),
  suitcase: make((a) => case_(a, tan, 0.6, 0.38, 0.19)),
  valise: make((a) => case_(a, oxblood, 0.42, 0.27, 0.15)),
  luggage: make((a) => {
    a.merge(
      (() => {
        const b = new Craft()
        case_(b, leather(0x54402d), 0.72, 0.3, 0.42)
        return b
      })(),
    )
    a.merge(
      (() => {
        const b = new Craft()
        case_(b, tan, 0.5, 0.2, 0.32)
        return b
      })(),
      0.05,
      0.31,
      0.01,
      0.2,
    )
  }),
  hatbox: make((a) => {
    footprint(a, 0.42)
    a.tube(0xc8b38c, 0, 0.11, 0, 0.165, 0.22, 1, 36)
    a.tube(0x7d3f3b, 0, 0.215, 0, 0.17, 0.045, 1, 36)
    for (const t of [0, half]) a.box(0x7d3f3b, 0, 0.239, 0, 0.342, 0.004, 0.02, t)
    a.put(
      form('strap', () => new T.TorusGeometry(0.07, 0.0035, 6, 24, pi)),
      dark,
      [0, 0.238, 0],
      [1, 0.8, 1],
      [0.5, 0.3, 0],
    )
  }),
  bear: make((a) => {
    footprint(a, 0.24)
    const fur = fabric(0xa9763f)
    a.ball(fur, 0, 0.075, 0, 0.056, 0.068, 0.05)
    a.ball(fur, 0, 0.172, 0.008, 0.045, 0.043, 0.042)
    a.ball(0xd0a56e, 0, 0.16, 0.046, 0.019, 0.016, 0.018)
    a.ball(dark, 0, 0.167, 0.062, 0.0065, 0.005, 0.005)
    for (const s of sides) {
      a.ball(fur, s * 0.036, 0.21, 0.004, 0.017, 0.017, 0.01)
      a.ball(dark, s * 0.016, 0.181, 0.045, 0.0045)
      a.ball(fur, s * 0.063, 0.1, 0.02, 0.019, 0.044, 0.021)
      a.ball(fur, s * 0.04, 0.024, 0.062, 0.024, 0.023, 0.05)
    }
  }),
  toyBall: make((a) => {
    footprint(a, 0.2)
    a.ball(0xb33a2d, 0, 0.09, 0, 0.09)
    a.ring(0xe8dcbc, 0, 0.09, 0, 0.0865, 0.007, 0.5, 0.4)
    a.ring(0x2f4a68, 0, 0.09, 0, 0.0865, 0.007, 1.9, 0.3)
  }),
  top: make((a) => {
    footprint(a, 0.14)
    a.put(
      turned('spin', [
        [0, 0],
        [0.008, 0.01],
        [0.045, 0.04],
        [0.045, 0.052],
        [0.008, 0.062],
        [0.006, 0.1],
        [0, 0.102],
      ]),
      0xb8452f,
      [0, 0.03, 0],
      [1, 1, 1],
      [0, 0, 1.05],
    )
    a.ring(0xe3c26d, -0.038, 0.053, 0, 0.0455, 0.003, half + 0.0001, 0)
  }),
  blocks: make((a) => {
    footprint(a, 0.4, 0.34)
    const random = rng(6)
    for (let i = 0; i < 7; i++)
      a.box(
        [0xb0493a, 0xd6b25c, 0x42627c, 0xcfb892][i % 4],
        (random() - 0.5) * 0.28,
        i === 6 ? 0.066 : 0.022,
        (random() - 0.5) * 0.22,
        0.044,
        0.044,
        0.044,
        random() * 3,
      )
  }),
  boots: make((a) => shoes(a, black, true)),
  shoes: make((a) => shoes(a, leather(0x5c3420), false)),
  slippers: make((a) => {
    footprint(a, 0.3, 0.32)
    for (const s of sides) {
      a.ball(0x6a4a30, s * 0.055, 0.012, 0.01 * s, 0.043, 0.011, 0.125)
      a.ball(fabric(0x7a2d2c), s * 0.055, 0.026, 0.06 + 0.01 * s, 0.043, 0.032, 0.062)
    }
  }),
  towel: make((a) => a.put(heap(41, 0.42, 0.28, 0.14), fabric(0xc9c3b6), [0, 0, 0])),
  towels: make((a) => {
    for (let i = 0; i < 4; i++)
      a.box(
        i % 3 ? 0xece8dc : 0xdedfd6,
        0.004 * (i % 2),
        0.021 + i * 0.039,
        0.005 * (i % 3),
        0.34,
        0.036,
        0.25,
        0.025 * (i % 3),
      )
    for (let i = 0; i < 4; i++)
      for (const s of sides)
        a.box(
          0x355a7a,
          s * 0.12 + 0.004 * (i % 2),
          0.021 + i * 0.039,
          0.005 * (i % 3),
          0.012,
          0.0372,
          0.2515,
          0.025 * (i % 3),
        )
  }),
  puddle: make((a) => {
    const wet = new T.MeshStandardMaterial({
      color: 0x20282b,
      roughness: 0.05,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    })
    for (const [x, z, r] of [
      [0, 0, 0.15],
      [0.16, 0.06, 0.08],
      [-0.12, 0.13, 0.06],
      [0.05, -0.19, 0.045],
    ])
      a.tube(wet, x, 0.0022, z, r, 0.001, 1, 28, 0, 0, 0, 0.8)
  }),
  dumbbells: make((a) => {
    footprint(a, 0.34, 0.26)
    for (const s of sides) {
      a.rod(0x7a5230, [-0.08, 0.036, s * 0.055], [0.08, 0.036, s * 0.07], 0.013)
      for (const d of sides) a.ball(0x7a5230, d * 0.09, 0.036, s * 0.0625 + d * 0.0075, 0.036)
    }
  }),
  mug: make((a) => {
    footprint(a, 0.15)
    a.put(
      turned('mug', [
        [0, 0.003],
        [0.038, 0.003],
        [0.041, 0.085],
        [0.039, 0.085],
        [0.036, 0.008],
        [0, 0.008],
      ]),
      tin,
      [0, 0, 0],
    )
    a.ring(tin, 0.054, 0.045, 0, 0.02, 0.003)
    a.tube(0x3c2413, 0, 0.022, 0, 0.0365, 0.03, 1.02, 20)
  }),
  lunch: make((a) => {
    footprint(a, 0.34, 0.24)
    a.box(tin, -0.04, 0.045, 0, 0.17, 0.09, 0.11, 0.2)
    a.box(0x9c6a35, 0.085, 0.022, 0.03, 0.09, 0.04, 0.065, -0.5)
    a.box(0xe6d3a4, 0.085, 0.043, 0.03, 0.08, 0.003, 0.056, -0.5)
    crumbs(a, 14, 0.06, 0.07, 0.07, 0, 14)
  }),
  rag: make((a) => a.put(heap(51, 0.24, 0.2, 0.045), fabric(0x6f5f4c), [0, 0, 0])),
  oilcan: make((a) => {
    footprint(a, 0.22)
    a.tube(0x8a5a2a, 0, 0.055, 0, 0.062, 0.11, 0.86, 24)
    a.tube(0x8a5a2a, 0, 0.128, 0, 0.053, 0.036, 0.3, 24)
    a.rod(0x8a5a2a, [0, 0.14, 0], [0.13, 0.225, 0], 0.0062)
    a.ring(0x8a5a2a, -0.075, 0.07, 0, 0.034, 0.005)
  }),
  spanners: make((a) => {
    footprint(a, 0.36, 0.2)
    for (const [z, l, yaw] of [
      [-0.04, 0.27, 0.15],
      [0.035, 0.2, -0.3],
    ]) {
      const b = new Craft()
      b.box(steel, 0, 0.006, 0, l, 0.008, 0.017)
      for (const s of sides) {
        b.tube(steel, (s * l) / 2, 0.007, 0, 0.021, 0.013, 1, 6)
        b.box(dark, (s * l) / 2 + s * 0.012, 0.0075, 0, 0.022, 0.0135, 0.014)
      }
      a.merge(b, 0, 0, z, yaw)
    }
  }),
  bucket: make((a) => {
    footprint(a, 0.4)
    a.put(
      turned('pail', [
        [0, 0.005],
        [0.105, 0.005],
        [0.14, 0.26],
        [0.146, 0.262],
        [0.137, 0.26],
        [0.102, 0.012],
        [0, 0.012],
      ]),
      tin,
      [0, 0, 0],
    )
    a.tube(0x4a4c46, 0, 0.1, 0, 0.117, 0.004, 1, 28)
    a.put(
      form('bail', () => new T.TorusGeometry(0.142, 0.0032, 6, 26, pi)),
      steel,
      [0, 0.255, 0],
      [1, 1, 1],
      [1.25, 0, 0],
    )
  }),
  mop: make((a) => {
    a.merge(props.bucket())
    a.rod(0xb58a55, [0.02, 0.05, 0.02], [0.17, 1.28, -0.1], 0.0125)
    for (let i = 0; i < 12; i++)
      a.rod(
        0xb9b09b,
        [0.03, 0.2, 0.01],
        [0.03 + 0.075 * Math.sin(i * 0.52), 0.09, 0.02 + 0.075 * Math.cos(i * 0.52)],
        0.009,
        6,
      )
  }),
  crate: make((a) => {
    footprint(a, 0.66, 0.54)
    const deal = [0x9c8259, 0x8f764f, 0xa88e64]
    // Rough boards with gaps, nailed to battens. Straw shows between them.
    a.box(0x5a4a2c, 0, 0.15, 0, 0.44, 0.24, 0.29)
    for (let i = 0; i < 3; i++)
      for (const s of sides) {
        a.box(deal[(i + (s > 0 ? 1 : 0)) % 3], 0, 0.065 + i * 0.105, s * 0.165, 0.5, 0.084, 0.013)
        a.box(deal[(i + 2) % 3], s * 0.243, 0.065 + i * 0.105, 0, 0.013, 0.084, 0.316)
      }
    for (const x of sides)
      for (const z of sides) a.box(0x7d673f, x * 0.215, 0.17, z * 0.179, 0.042, 0.31, 0.014)
    for (const s of sides) {
      a.rod(0xb9a274, [s * 0.254, 0.24, -0.06], [s * 0.275, 0.19, 0], 0.008, 6)
      a.rod(0xb9a274, [s * 0.275, 0.19, 0], [s * 0.254, 0.24, 0.06], 0.008, 6)
    }
    for (let i = 0; i < 3; i++) a.box(deal[i], 0, 0.325, (i - 1) * 0.116, 0.5, 0.013, 0.098, 0.012 * (i - 1))
  }),
  parcel: make((a) => {
    footprint(a, 0.36, 0.28)
    a.box(0x9c7a4d, 0, 0.055, 0, 0.27, 0.11, 0.19)
    a.box(0xd9cba4, 0, 0.056, 0, 0.005, 0.113, 0.194)
    a.box(0xd9cba4, 0.02, 0.056, 0, 0.274, 0.113, 0.005)
    a.box(envelopeFace(), -0.07, 0.1105, 0.045, 0.1, 0.001, 0.062)
  }),
  rope: make((a) => {
    footprint(a, 0.5)
    for (let i = 0; i < 5; i++)
      a.ring(
        hawser(),
        0.012 * Math.sin(i * 2.3),
        0.016 + i * 0.022,
        0.012 * Math.cos(i * 3.1),
        0.17 - i * 0.006,
        0.0125,
        half + 0.05 * Math.sin(i * 2),
      )
    a.rod(0x8d8069, [0.16, 0.014, 0.05], [0.31, 0.012, 0.13], 0.0115)
  }),
  coal: make((a) => {
    const random = rng(77)
    for (let i = 0; i < 26; i++) {
      const t = random() * 6.3,
        d = 0.3 * Math.sqrt(random()),
        s = 0.01 + 0.032 * random() ** 2
      a.box(
        0x16161a,
        Math.sin(t) * d,
        s * 0.45,
        Math.cos(t) * d,
        s * 1.5,
        s,
        s * 1.2,
        random() * 3,
        random() * 0.7,
        random() * 0.7,
      )
    }
  }),
  broom: make((a) => {
    a.shade(0, 0, 1.3, 0.16, 0.0015)
    a.rod('0', [-0.62, 0.014, 0], [0.45, 0.04, 0], 0.013)
    a.box('0', 0.48, 0.045, 0, 0.05, 0.05, 0.3)
    a.box(0xa88a52, 0.55, 0.04, 0, 0.12, 0.034, 0.31)
  }),
  petals: make((a) => {
    const random = rng(33)
    for (let i = 0; i < 9; i++)
      a.ball(
        i % 4 ? 0xb5475a : 0xd7a3a3,
        (random() - 0.5) * 0.3,
        0.003,
        (random() - 0.5) * 0.26,
        0.012,
        0.0022,
        0.009,
      )
  }),
  coatStand: make((a) => {
    const wood = '1'
    footprint(a, 0.62)
    a.tube(wood, 0, 0.9, 0, 0.026, 1.76, 0.72, 16)
    a.ball(wood, 0, 1.8, 0, 0.036)
    for (let i = 0; i < 4; i++) {
      const t = i * half + 0.4,
        u = Math.sin(t),
        v = Math.cos(t)
      a.rod(wood, [0, 0.16, 0], [u * 0.21, 0.02, v * 0.21], 0.017)
      a.ball(wood, u * 0.21, 0.02, v * 0.21, 0.022)
      a.rod(brass, [0, 1.58, 0], [u * 0.17, 1.7, v * 0.17], 0.009)
      a.ball(brass, u * 0.17, 1.705, v * 0.17, 0.016)
    }
    // Two coats and a scarf, hanging from the hooks in folds.
    for (const [i, c, l] of [
      [0, 0x4a4750, 1.08],
      [2, 0x75624c, 0.94],
      [3, 0x6f2f33, 0.62],
    ]) {
      const wide = i === 3 ? 0.35 : 1
      const g = form('hung' + i, () =>
        surface(28, 12, (u, v) => {
          const t = u * 2 * pi,
            r = (0.035 + 0.075 * v ** 0.5 + 0.035 * v) * (1 + 0.16 * v * Math.sin(t * 6 + i)),
            flat = 0.55
          return [Math.sin(t) * r * 1.45 * wide, -v * l, Math.cos(t) * r * flat]
        }),
      )
      const t = i * half + 0.4
      a.put(g, fabric(c), [Math.sin(t) * 0.135, 1.69, Math.cos(t) * 0.135], [1, 1, 1], [0, t, 0])
    }
    const hat = new Craft()
    bowler(hat, 0x201d1c)
    const t = half + 0.4
    a.merge(hat, Math.sin(t) * 0.17, 1.66, Math.cos(t) * 0.17, 0.4, 0.92)
  }),
  umbrellaStand: make((a) => {
    footprint(a, 0.46)
    a.tube(0x35586b, 0, 0.27, 0, 0.13, 0.54, 1.1, 30)
    a.tube(dark, 0, 0.541, 0, 0.128, 0.003, 1, 30)
    for (const y of [0.05, 0.49]) a.ring(brass, 0, y, 0, 0.137, 0.008, half)
    for (const [x, z, c] of [
      [0.05, 0.03, 0x1f2022],
      [-0.06, 0.02, 0x3d2f28],
      [0.01, -0.06, 0x2c3a33],
    ]) {
      a.tube(fabric(c), x * 1.2, 0.5, z * 1.2, 0.03, 0.42, 0.5, 9, 0, z * 1.6, -x * 1.6)
      a.rod(0x3a2115, [x * 1.4, 0.68, z * 1.4], [x * 1.9, 0.9, z * 1.9], 0.0085)
      a.put(
        form('crook', () => new T.TorusGeometry(0.04, 0.0085, 8, 18, pi)),
        0x3a2115,
        [x * 1.9 + 0.04, 0.9, z * 1.9],
      )
    }
  }),
  paperRack: make((a) => {
    footprint(a, 0.56, 0.4)
    for (const s of sides) {
      for (const t of sides) a.rod('1', [s * 0.2, 0, t * 0.12], [s * 0.2, 0.55, t * -0.02 + t * 0.09], 0.014)
      a.rod('1', [s * 0.2, 0.55, -0.07], [s * 0.2, 0.55, 0.07], 0.014)
    }
    a.box('1', 0, 0.17, 0, 0.4, 0.015, 0.2)
    for (const z of [-0.09, 0, 0.09])
      for (const y of [0.3, 0.46]) a.rod('1', [-0.2, y, z], [0.2, y, z], 0.008)
    for (let i = 0; i < 4; i++)
      a.box(
        news(i % 3),
        -0.02 + 0.02 * (i % 3),
        0.36 + 0.02 * (i % 2),
        -0.06 + i * 0.038,
        0.29,
        0.36,
        0.009,
        0,
        0.09 * (i - 1.5),
        0.05 * ((i % 3) - 1),
      )
  }),
  basket: make((a) => {
    footprint(a, 0.4)
    a.put(
      turned('basket', [
        [0, 0.01],
        [0.1, 0.01],
        [0.13, 0.31],
        [0.122, 0.31],
        [0.094, 0.02],
        [0, 0.02],
      ]),
      fabric(0x9a7443),
      [0, 0, 0],
    )
    for (let i = 0; i < 7; i++) a.ring(0x7d5a30, 0, 0.03 + i * 0.043, 0, 0.102 + i * 0.0043, 0.004, half)
    for (const [x, y, z, r] of [
      [0.03, 0.27, 0.02, 0.046],
      [-0.05, 0.25, -0.02, 0.05],
      [0.02, 0.26, -0.06, 0.04],
      [0.24, 0.03, 0.1, 0.032],
    ])
      a.put(
        form('ball of paper', () => new T.IcosahedronGeometry(1, 1)),
        paper,
        [x, y, z],
        [r, r * 0.86, r * 1.05],
        [x * 9, y * 9, z * 9],
      )
  }),
  ashStand: make((a) => {
    footprint(a, 0.34)
    a.tube(brass, 0, 0.012, 0, 0.115, 0.024, 0.9, 26)
    a.tube(brass, 0, 0.3, 0, 0.012, 0.56, 1, 12)
    a.tube(brass, 0, 0.585, 0, 0.085, 0.03, 1.12, 26)
    a.tube(0x6d6962, 0, 0.598, 0, 0.08, 0.006, 1, 22)
    a.rod(0x5a3520, [0.03, 0.607, 0], [0.115, 0.617, 0.02], 0.0072)
    a.rod(0xc4b48f, [-0.03, 0.604, 0.02], [0, 0.605, 0.045], 0.0015, 5)
  }),
  meal: make((a) => meal(a, 1)),
  mealHalf: make((a) => meal(a, 0.5)),
  mealDone: make((a) => meal(a, 0)),
  roll: make((a) => {
    plate(a, 0.01, 0.004, 0.062)
    a.ball(0xb9803e, 0, 0.022, 0, 0.034, 0.018, 0.024)
    a.ball(0xe9d3a0, 0.036, 0.017, 0.022, 0.016, 0.011, 0.014)
    crumbs(a, 27, 0.02, 0.01, 0.065, 0.004, 16)
  }),
  crumbs: make((a) => {
    crumbs(a, 61, 0, 0, 0.11, 0, 34)
  }),
  binoculars: make((a) => {
    footprint(a, 0.22)
    for (const s of sides) {
      a.tube(black, s * 0.032, 0.06, 0, 0.027, 0.11, 0.72, 20)
      a.tube(brass, s * 0.032, 0.118, 0, 0.02, 0.012, 1, 20)
      a.tube(brass, s * 0.032, 0.006, 0, 0.0285, 0.012, 1, 20)
    }
    a.box(brass, 0, 0.075, 0, 0.03, 0.014, 0.012)
  }),
  tray: make((a) => {
    footprint(a, 0.56, 0.42)
    a.box(silver, 0, 0.007, 0, 0.44, 0.006, 0.3)
    for (const s of sides) {
      a.box(silver, s * 0.22, 0.016, 0, 0.007, 0.022, 0.306)
      a.box(silver, 0, 0.016, s * 0.15, 0.447, 0.022, 0.007)
    }
    const b = new Craft()
    cup(b, -0.11, 0.05, 1.3, 0.005)
    plate(b, 0.08, 0.03, 0.09)
    crumbs(b, 8, 0.08, 0.03, 0.06, 0.005, 16)
    b.put(
      turned('pot', [
        [0, 0],
        [0.045, 0],
        [0.06, 0.035],
        [0.052, 0.09],
        [0.034, 0.11],
        [0.034, 0.118],
        [0.012, 0.128],
        [0, 0.14],
      ]),
      silver,
      [-0.09, 0, -0.085],
    )
    b.rod(silver, [-0.04, 0.045, -0.085], [0.0, 0.1, -0.085], 0.008)
    b.ring(silver, -0.158, 0.062, -0.085, 0.028, 0.0045)
    b.put(heap(3, 0.23, 0.21, 0.045), fabric(linen), [0.12, 0, -0.08], [0.7, 0.8, 0.6])
    a.merge(b, 0, 0.01, 0)
  }),
}
