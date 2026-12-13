import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Craft, brass, cream, dark, finish, half, pi, sides } from './craft.ts'
import type { Room } from './manifest.ts'
import { painted } from './storeFittings.ts'

// Individual set dressing for the eight boat-deck berths. These are props,
// not transcriptions of a particular person's papers.
const work: Record<string, [string, number, number]> = {
  'Leitender Offizier': ['STANDING ORDERS', 0x76392d, 0],
  'Erster Offizier': ['WATCH BILL', 0x2a4e43, 1],
  'Zweiter Offizier': ['NORTH ATLANTIC', 0x354358, 2],
  'Dritter Offizier': ['SIGNALS', 0x76392d, 3],
  'Vierter Offizier': ['OBSERVATIONS', 0x2a4e43, 4],
  'Fünfter Offizier': ['TIDE TABLES', 0x354358, 5],
  'Sechster Offizier': ['BEARINGS', 0x653c25, 6],
  Funkerkabine: ['MARCONI', 0x21252a, 7],
}
const ink = 0x131d2c,
  serge = 0x263347

// Shared print sheet. Each open notebook uses just one eighth of the sheet.
const pages = Object.values(work).map(([, , i]) => {
  const plane = new T.PlaneGeometry()
  const uv = plane.getAttribute('uv')
  for (let j = 0; j < uv.count; j++)
    uv.setXY(j, ((i % 2) + uv.getX(j)) / 2, (3 - Math.floor(i / 2) + uv.getY(j)) / 4)
  return plane
})
function paper() {
  return painted('officers-booklets', 1024, 1280, (g) => {
    for (const [heading, , i] of Object.values(work)) {
      g.save()
      g.translate((i % 2) * 512, Math.floor(i / 2) * 320)
      g.fillStyle = '#f2e5c7'
      g.fillRect(0, 0, 512, 320)
      g.strokeStyle = '#a27252'
      g.lineWidth = 2
      for (const x of [16, 272]) g.strokeRect(x, 14, 224, 290)
      g.fillStyle = '#223644'
      g.textAlign = 'center'
      g.font = 'bold 18px Georgia, serif'
      g.fillText(heading, 128, 55, 205)
      g.font = '14px Georgia, serif'
      g.fillText(i === 7 ? 'TELEGRAMS' : 'R. M. S.  TITANIC', 384, 49)
      g.strokeStyle = '#908876'
      g.lineWidth = 1.5
      for (let y = 70; y < 295; y += 22) {
        g.beginPath()
        g.moveTo(273, y)
        g.lineTo(495, y)
        g.stroke()
      }
      for (const x of [311, 437]) g.fillRect(x, 70, 1, 219)
      g.font = 'italic 14px Georgia, serif'
      for (let j = 0; j < 4 + (i % 4); j++) {
        g.fillText(String(j + 1).padStart(2, '0'), 291, 87 + j * 22)
        g.fillText(
          i === 7 ? ['MGY', 'CQ', 'MCE', 'MSG'][j % 4] : ['N.E.', 'W.', 'S.W.', 'W.N.W.'][(j + i) % 4],
          373,
          87 + j * 22,
        )
      }
      g.translate(128, 176)
      if (i === 7) {
        for (let n = 0; n < 3; n++) {
          g.fillRect(-70, -34 + n * 32, 12, 10)
          g.fillRect(-46, -34 + n * 32, 39, 10)
          g.fillRect(6, -34 + n * 32, 12, 10)
          g.fillRect(31, -34 + n * 32, 39, 10)
        }
      } else {
        for (const radius of [68, 74, 79]) {
          g.beginPath()
          g.arc(0, 0, radius, 0, 2 * pi)
          g.stroke()
        }
        for (let j = 0; j < 16; j++) {
          g.rotate(pi / 8)
          g.fillStyle = j % 4 === 3 ? '#8a3530' : '#34495b'
          g.beginPath()
          g.moveTo(-7, 0)
          g.lineTo(0, j % 2 === 0 ? -41 : -66)
          g.lineTo(5, 0)
          g.fill()
        }
      }
      g.restore()
    }
  })
}

function logbook(k: Craft, cover: number, i: number) {
  k.box(cover, 0, 0.004, 0, 0.282, 0.008, 0.18)
  for (const s of sides) {
    k.box(cream, s * 0.068, 0.017, 0, 0.134, 0.018, 0.169)
    k.box(cover, s * 0.135, 0.009, 0, 0.003, 0.008, 0.172)
  }
  k.put(pages[i], paper(), [0, 0.0265, 0], [0.27, 0.168, 1], [-half, 0, 0])
  k.box(cover, 0, 0.027, 0.013, 0.004, 0.002, 0.198)
  k.rod(dark, [-0.119, 0.033, 0.073], [-0.022, 0.033, 0.036], 0.005, 10)
  k.rod(brass, [-0.022, 0.033, 0.036], [-0.007, 0.033, 0.031], 0.004)
}

// Soft square-edged silhouette of the folded wool, with rolled edges and
// a crown on the upper surface. Shared mesh, oriented along the z axis.
function fold() {
  const g = new T.SphereGeometry(1, 24, 12)
  const p = g.getAttribute('position')
  const edge = (v: number) => Math.sign(v) * Math.pow(Math.abs(v) < 1e-6 ? 0 : Math.abs(v), 0.42)
  for (let i = 0; i < p.count; i++) {
    const x = edge(p.getX(i)),
      y = edge(p.getY(i)),
      z = edge(p.getZ(i))
    p.setXYZ(i, x * (1 - 0.055 * z), y + Math.max(y, 0) * 0.064 * Math.sin(10 * x + 2 * z), z)
  }
  g.computeVertexNormals()
  return g
}
const cloth = fold()
function foldedJacket(k: Craft, operator: boolean) {
  const wool = operator ? 0x403b38 : ink
  const lapel = operator ? 0x544e46 : serge
  for (const s of sides) {
    k.put(cloth, wool, [s * 0.107, 0.032, 0], [0.113, 0.032, 0.17])
    k.put(cloth, lapel, [s * 0.049, 0.069, -0.084], [0.032, 0.008, 0.083], [0, -s * 0.46, 0])
    k.put(cloth, wool, [s * 0.146, 0.078, 0.006], [0.067, 0.031, 0.152], [0, -s * 0.3, 0])
    for (const z of [0, 0.059, 0.118]) {
      k.tube(operator ? dark : brass, s * 0.036, 0.067, z, 0.0085, 0.007, 1, 10)
    }
    k.put(cloth, operator ? cream : serge, [s * 0.115, 0.078, 0.109], [0.068, 0.033, 0.039], [0, -s * 0.3, 0])
    if (!operator) k.put(cloth, brass, [s * 0.121, 0.078, 0.09], [0.069, 0.034, 0.006], [0, -s * 0.3, 0])
  }
}
function peakedCap(k: Craft, white: boolean) {
  k.tube(dark, 0, 0.0105, 0.085, 0.096, 0.009, 1, 24, 0, 0.08, 0, 0.69)
  k.tube(ink, 0, 0.026, 0, 0.098, 0.052, 1.06, 24, 0, 0, 0, 1.12)
  k.tube(white ? cream : serge, 0, 0.069, 0, 0.105, 0.046, 1.28, 28, 0, -0.057, 0, 1.08)
  k.ball(white ? cream : serge, 0, 0.092, 0, 0.134, 0.016, 0.145)
  k.tube(ink, 0, 0.05, 0, 0.107, 0.006, 1, 24, 0, 0, 0, 1.12)
  for (const s of sides) {
    k.ball(brass, s * 0.098, 0.029, 0.038, 0.008)
    k.rod(brass, [s * 0.098, 0.029, 0.038], [s * 0.066, 0.023, 0.095], 0.003)
    k.rod(brass, [s * 0.066, 0.023, 0.095], [0, 0.02, 0.118], 0.003)
  }
  k.ball(ink, 0, 0.067, 0.134, 0.025, 0.03, 0.011)
  k.ring(brass, 0, 0.065, 0.144, 0.016, 0.003)
  k.box(0x8d2e22, 0, 0.065, 0.146, 0.022, 0.014, 0.002)
  k.ball(cream, 0, 0.065, 0.148, 0.0045)
}

function receivers(k: Craft) {
  // Ear cups lie flat on the counterpane, joined by a curved steel band.
  for (const s of sides) {
    const x = 0.083 * s
    for (const [height, r, material] of [
      [0.009, 0.041, dark],
      [0.022, 0.042, brass],
      [0.032, 0.037, ink],
      [0.043, 0.025, dark],
    ]) {
      k.tube(material, x, height, 0.071, r, 0.014, 1, 16)
    }
    k.rod(brass, [x, 0.036, 0.071], [s * 0.108, 0.036, -0.038], 0.005)
  }
  for (let j = 0; j < 16; j++) {
    const a = (j * pi) / 16,
      b = ((j + 1) * pi) / 16
    k.rod(
      dark,
      [0.108 * Math.cos(a), 0.036, -0.038 - 0.098 * Math.sin(a)],
      [0.108 * Math.cos(b), 0.036, -0.038 - 0.098 * Math.sin(b)],
      j < 3 || j > 12 ? 0.005 : 0.011,
    )
  }
}

function dress(k: Craft, c: Room, side: number) {
  const entry = work[c.title]
  const [, cover, i] = entry
  const w = c.w / 2 - 0.065
  // The foot runner is 933 × 464 mm. Keep the items on its upper face,
  // clear of the narrower quilt behind it and the projecting fringe.
  const jacket = new Craft(),
    headdress = new Craft(),
    book = new Craft()
  foldedJacket(jacket, i === 7)
  if (i === 7) receivers(headdress)
  else peakedCap(headdress, i === 0 || i === 2 || i === 5)
  const bed = side * (w - 0.53)
  k.merge(jacket, bed + side * 0.156, 0.7145, -1.596, ((i % 3) - 1) * 0.13)
  k.merge(headdress, bed - side * 0.233, 0.7145, -1.596, -side * (0.48 + 0.09 * i))
  // All boat-deck officer desks have the minimum lateral offset of 49 mm.
  logbook(book, cover, i)
  k.merge(book, 0.142 + side * 0.049, 0.821, -4.267)
  // Leather chart tubes, retaining straps and turned brass end caps.
  const x = -side * (w - 0.293)
  if (i === 7) {
    // Spare coils in the operator's cabin.
    for (const q of sides) {
      const z = -0.703 + q * 0.156
      k.tube(0x944a26, x, 2.182, z, 0.091, 0.184, 1, 24)
      for (let j = 0; j < 8; j++) k.tube(0x753716, x, 2.104 + j * 0.022, z, 0.092, 0.003, 1, 24)
      for (const h of [2.085, 2.279]) k.tube(0x653c25, x, h, z, 0.107, 0.017)
      k.tube(brass, x, 2.289, z, 0.043, 0.006)
      k.tube(dark, x, 2.292, z, 0.023, 0.004)
    }
    return
  }
  for (let n = 0; n < 1 + (i % 2); n++) {
    const u = x + side * (n * 0.143 - 0.061)
    k.tube(n ? 0x593221 : 0x75432c, u, 2.137, -0.703, 0.0585, 0.716, 1, 16, 0, half)
    for (const q of sides) {
      k.tube(brass, u, 2.137, -0.703 + q * 0.357, 0.06, 0.021, 1, 16, 0, half)
      k.tube(dark, u, 2.137, -0.703 + q * 0.213, 0.0605, 0.032, 1, 16, 0, half)
    }
    k.rod(0x593221, [u, 2.191, -0.916], [u, 2.257, -0.793], 0.009)
    k.rod(0x593221, [u, 2.257, -0.793], [u, 2.257, -0.613], 0.009)
    k.rod(0x593221, [u, 2.257, -0.613], [u, 2.191, -0.49], 0.009)
  }
}

// One static batch each for cloth/leather, polished brass and printed paper.
// Cache the local transforms so crossing a threshold never recompiles a set.
const kits = new Map<string, Craft>()
const dyed = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.72,
})
export function officerDetails(k: Craft, c: Room, side: number) {
  if (!work[c.title]) return
  const key = c.title + '|' + side + '|' + c.w
  let kit = kits.get(key)
  if (!kit) {
    const details = new Craft()
    dress(details, c, side)
    const cloth: T.BufferGeometry[] = [],
      metal: T.BufferGeometry[] = []
    kit = new Craft()
    for (const { geometry, material, transforms } of details.bins.values()) {
      const m = material as T.MeshStandardMaterial
      for (const transform of transforms) {
        const g = geometry.clone().applyMatrix4(transform)
        if (m.map) kit.put(g, m, [0, 0, 0])
        else if (m === finish(brass)) metal.push(g)
        else {
          const colors = new Float32Array(g.attributes.position.count * 3)
          for (let p = 0; p < colors.length; p += 3) m.color.toArray(colors, p)
          g.setAttribute('color', new T.BufferAttribute(colors, 3))
          cloth.push(g)
        }
      }
    }
    kit.put(mergeGeometries(cloth), dyed, [0, 0, 0])
    kit.put(mergeGeometries(metal), brass, [0, 0, 0])
    kits.set(key, kit)
  }
  k.merge(kit)
}
