import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { keyboard, salonWaltz } from './salonWaltz.ts'
import { Craft, brass, dark, half, pi, sides, tiles, type Tick } from './craft.ts'
import type { Floor } from './walk.ts'

const ebony = new T.MeshStandardMaterial({ color: 0x151517, roughness: 0.198, metalness: 0.144 })
let mahogany: T.MeshStandardMaterial
const natural = 0xf5ebce,
  felt = 0x942629
const cushion = new RoundedBoxGeometry(1, 1, 1, 3, 0.18)
let lid: T.ExtrudeGeometry, rim: T.ExtrudeGeometry, score: T.MeshStandardMaterial

function outline(front: number) {
  // The long left rim is the axis of the raised lid. The treble cheek curves into the tail.
  const shape = new T.Shape()
  shape.moveTo(-0.768, -front)
  shape.lineTo(0.768, -front)
  shape.lineTo(0.768, -0.125)
  shape.bezierCurveTo(0.768, 0.383, 0.16, 0.205, 0.065, 0.924)
  shape.bezierCurveTo(-0.072, 1.638, -0.768, 1.519, -0.768, 1.108)
  shape.closePath()
  return new T.ExtrudeGeometry(shape, { depth: 1, curveSegments: 28, bevelEnabled: false })
    .rotateX(-half)
    .translate(0.768, 0, 0)
}
export function music() {
  if (score) return score
  const c = document.createElement('canvas')
  c.width = 960
  c.height = 616
  const a = c.getContext('2d')!
  a.scale(1, 616 / 613)
  a.fillStyle = '#f2e3bb'
  a.fillRect(0, 0, 960, 613)
  a.fillStyle = '#30241b'
  a.font = 'bold 28px Georgia'
  a.textAlign = 'center'
  a.strokeStyle = '#30241b'
  // One variation per page. Use the same pitches and bars as the sounding instrument.
  for (let j = 0; j < 2; j++) {
    const left = j * 480 + 27
    a.font = 'bold 26px Georgia'
    a.fillText(j ? 'VARIATION' : 'V A L S E', left + 213, 55)
    a.font = 'italic 16px Georgia'
    a.fillText(j ? 'dolce' : 'con grazia', left + 47, 102)
    a.fillText('rit.', left + 212, 367)
    for (let system = 0; system < 2; system++) {
      const y = 148 + system * 245
      for (const staff of [0, 1]) {
        const top = y + staff * 101
        for (let line = 0; line < 5; line++) a.fillRect(left, top + line * 10, 426, 1.32)
        a.font = '48px Georgia'
        a.fillText(staff ? '𝄢' : '𝄞', left + 18, top + 33)
        a.font = '26px Georgia'
        for (const [i, d] of [0, -15, 5].entries())
          a.fillText('♭', left + 38 + 10 * i, top + 23 + d + staff * 10)
        a.font = 'bold 21px Georgia'
        a.fillText('3', left + 79, top + 18)
        a.fillText('4', left + 79, top + 38)
      }
      for (const x of [left, left + 257, left + 425]) a.fillRect(x, y, 1.85, 142)
      if (system) a.fillRect(left + 418, y, 3, 142)
    }
    const notes = salonWaltz(j)
    for (const [index, note] of notes.entries()) {
      const upper = (index >= 15 && index < 25) || index >= 28
      const step = Math.floor(note.midi / 12 - 1) * 7 + [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6][note.midi % 12]
      const ledger = step - (upper ? 30 : 18)
      const bar = Math.floor(note.beat / 3)
      const x = left + 107 + 168 * (bar % 2) + 49 * (note.beat % 3)
      const y = 188 + 245 * Math.floor(bar / 2) + (upper ? 0 : 101)
      const b = y - ledger * 5
      if (ledger > 9) for (let d = 10; d <= ledger; d += 2) a.fillRect(x - 10, y - 5 * d, 20, 1.31)
      if (ledger < -1) for (let d = -2; d >= ledger; d -= 2) a.fillRect(x - 10, y - 5 * d, 20, 1.31)
      a.beginPath()
      a.ellipse(x, b, 6.5, 4.45, -0.413, 0, pi * 2)
      const up = bar === 3 ? !upper : upper && note.beat < 1 ? !j : ledger < 4
      if (index === 15) {
        a.beginPath()
        a.lineWidth = 4.2
        a.moveTo(x + (up ? 6 : -6), b + (up ? -30 : 30))
        a.lineTo(x + (up ? 6 : -6) + 24.5, b + (up ? -40 : 15))
        a.stroke()
      }
      if (bar === 3) {
        a.lineWidth = 2.65
        a.stroke()
        a.fillRect(x + 10, b, 3, 3)
      } else a.fill()
      a.fillRect(x + (up ? 5 : -6.7), b, 1.83, up ? -30 : 30)
    }
  }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return (score = new T.MeshStandardMaterial({ map, roughness: 0.91 }))
}

export function grandPiano(k: Craft, f: Floor, x: number, z: number, root: T.Group, ticks: Tick[]) {
  const a = new Craft()
  // The Model B arrived unfinished. A. Heaton & Co. supplied the decorative case.
  mahogany ??= new T.MeshStandardMaterial({
    map: tiles[1],
    color: 0x966a54,
    roughness: 0.219,
    bumpMap: tiles[1],
    bumpScale: 0.003,
  })
  rim ??= outline(0.478)
  lid ??= outline(0.213)
  a.put(rim, mahogany, [-0.768, 0.629, 0], [1, 0.315, 1])
  a.put(rim, '0', [-0.716, 0.945, 0.015], [0.927, 0.012, 0.938])
  a.put(rim, brass, [-0.694, 0.957, 0.015], [0.895, 0.008, 0.915])
  for (let i = 0; i < 52; i++) {
    const u = -0.612 + i * 0.024
    const t = i / 51,
      z1 = 1.223 - 0.898 * t + 0.115 * Math.cos(t * pi)
    const x1 = -0.362 + 0.471 * t
    a.rod(dark, [u, 0.971, 0.105], [x1, 0.971, -z1], 0.00194, 5)
    a.tube(brass, u, 0.982, 0.109, 0.0045, 0.021, 1, 6)
  }
  for (const [u, v, z1] of [
    [-0.615, -0.551, -1.211],
    [-0.26, -0.247, -1.289],
    [0.071, -0.119, -1.104],
    [0.421, 0.124, -0.488],
    [0.611, 0.404, -0.274],
  ]) {
    a.rod(brass, [u, 0.991, 0.122], [v, 0.991, z1], 0.023)
  }
  a.box(mahogany, 0, 0.671, 0.522, 1.532, 0.112, 0.349)
  a.box(felt, 0, 0.743, 0.529, 1.272, 0.033, 0.241)
  keyboard(root, ticks, x, z, ebony, natural)
  a.box(mahogany, 0, 0.836, 0.456, 1.314, 0.192, 0.092)
  a.box(brass, 0, 0.906, 0.505, 1.296, 0.005, 0.004)
  a.box('31', 0, 0.858, 0.504, 1.251, 0.062, 0.003)
  a.ring(brass, 0, 0.858, 0.507, 0.031, 0.002)
  for (let i = 0; i < 8; i++) {
    const u = Math.cos((pi * i) / 4),
      v = Math.sin((pi * i) / 4)
    a.rod(0xe1ba7f, [0, 0.858, 0.507], [0.022 * u, 0.858 + 0.022 * v, 0.507], 0.003, 5)
  }
  for (const s of sides) {
    a.box(0xe1ba7f, 0, 0.858 + s * 0.032, 0.508, 1.251, 0.002, 0.003)
    for (const q of sides) {
      a.rod(0xe1ba7f, [s * 0.214, 0.858, 0.508], [s * 0.422, 0.858 + q * 0.016, 0.508], 0.0018)
      a.rod(0xe1ba7f, [s * 0.601, 0.858, 0.508], [s * 0.422, 0.858 + q * 0.016, 0.508], 0.0018)
      a.rod(0xe1ba7f, [s * 0.047, 0.858, 0.508], [s * 0.128, 0.858 + q * 0.011, 0.508], 0.0018)
      a.rod(0xe1ba7f, [s * 0.194, 0.858, 0.508], [s * 0.128, 0.858 + q * 0.011, 0.508], 0.0018)
    }
  }
  for (const s of sides) {
    a.box(mahogany, s * 0.696, 0.802, 0.549, 0.146, 0.181, 0.253)
    a.box(brass, s * 0.696, 0.887, 0.551, 0.147, 0.004, 0.23)
    a.tube(brass, -0.762, 0.948, s * 0.376 - 0.234, 0.014, 0.148, 1, 16, 0, half)
    a.rod(dark, [s * 0.089, 0.672, 0.568], [s * 0.089, 0.114, 0.573], 0.017)
    a.rod(brass, [s * 0.073, 0.121, 0.584], [s * 0.138, 0.577, 0.237], 0.009)
  }
  a.box(mahogany, 0, 0.118, 0.567, 0.264, 0.078, 0.137)
  for (const d of [-1, 0, 1]) {
    a.rod(brass, [d * 0.073, 0.113, 0.582], [d * 0.081, 0.074, 0.704], 0.014)
    a.ball(brass, d * 0.081, 0.072, 0.718, 0.023, 0.011, 0.047)
  }
  for (const [u, v] of [
    [-0.653, 0.507],
    [0.653, 0.507],
    [-0.369, -1.221],
  ]) {
    a.tube(mahogany, u, 0.354, v, 0.046, 0.563, 1.62, 8, pi / 8)
    for (const [y, r] of [
      [0.121, 0.056],
      [0.528, 0.076],
      [0.606, 0.091],
    ])
      a.tube(brass, u, y, v, r, 0.019)
    a.tube(brass, u, 0.073, v, 0.047, 0.068)
    a.tube(dark, u, 0.036, v, 0.036, 0.045, 1, 14, 0, 0, half)
    a.shade(u, v, 0.44)
  }
  a.put(lid, mahogany, [-0.768, 0.964, 0], [1, 0.038, 1], [0, 0, 0.389])
  a.rod(ebony, [0.696, 0.943, -0.047], [0.418, 1.452, -0.047], 0.018)
  a.rod(brass, [0.692, 0.941, -0.047], [0.629, 1.057, -0.047], 0.019)
  a.box(mahogany, 0, 1.089, 0.34, 0.588, 0.346, 0.021, 0, -0.326)
  a.box(mahogany, 0, 0.954, 0.392, 0.617, 0.023, 0.114)
  a.box(music(), 0, 1.105, 0.377, 0.479, 0.312, 0.013, 0, -0.326)
  a.rod(0xaf9877, [0, 0.96, 0.439], [0, 1.254, 0.34], 0.002)
  a.shade(-0.118, -0.177, 2.672, 3.656)
  a.box(mahogany, 0, 0.42, 1.095, 0.938, 0.097, 0.394)
  a.put(cushion, '34/3/1', [0, 0.498, 1.095], [0.95, 0.112, 0.417])
  for (const s of sides)
    for (const q of sides) {
      const u = s * 0.383,
        v = 1.095 + q * 0.15
      a.tube(mahogany, u, 0.202, v, 0.024, 0.403, 1.52, 8)
      a.tube(brass, u, 0.036, v, 0.028, 0.055)
      a.shade(u, v, 0.227)
    }
  a.shade(0, 1.095, 1.52, 0.88)
  a.seats.push({ x: 0, z: 1.095, yaw: 0, pitch: -0.398 })
  k.merge(a, x, 0, z)
  f.add(x, z - 0.181, 1.526, 1.766)
  f.add(x - 0.31, z - 1.204, 0.877, 0.498)
  f.add(x, z + 1.095, 0.949, 0.414)
}
