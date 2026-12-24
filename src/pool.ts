import * as T from 'three'
import { Craft, brass, cream, dayglass, half, pi, light, lit, sides, group, rng, type Tick } from './craft.ts'
import type { Floor } from './walk.ts'
import type { Place } from './catalog.ts'
import { enamel } from './yard.ts'
import { portal } from './foyer.ts'
import {
  bathLadders,
  poolHalfLength as L,
  poolHalfWidth as W,
  poolLevel,
  swimmingWater,
} from './swimmingWater.ts'

const pitch = 0.97
export const poolRooms = [
  ...Array.from({ length: 13 }, (_, i) => ({
    name: 'Umkleide ' + (i + 1),
    kind: 'changing',
    x: -3.711,
    z: (i - 6) * pitch,
  })),
  ...[2.14, 3.406].map((x, i) => ({ name: 'Dusche ' + (i + 1), kind: 'shower', x, z: 6.018 })),
]
type Point = { x: number; z: number }
const iron = 0x545653,
  porcelain = 0xf9f8ec,
  steel = 0xe4e1d5,
  grey = 0xaaa89c,
  blue = 0x224759
const teak = '20',
  nickel = new T.MeshStandardMaterial({ color: 0xc6c9ba, metalness: 0.826, roughness: 0.245 })
const rivet = new T.SphereGeometry(1, 7, 4)

let striped: T.MeshStandardMaterial | undefined

const bathLinen = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.948, side: T.DoubleSide })
// The cloth follows the semicircular cap of the handrail before falling into two unequal tails.
const linen = (() => {
  const g = new T.PlaneGeometry(1, 1, 36, 68),
    v = g.attributes.position
  const colors: number[] = []
  const stripe = new T.Color(0x315267),
    white = new T.Color(0xfaebcd)
  for (let j = 0; j < v.count; j++) {
    const u = v.getX(j) + 0.5,
      t = v.getY(j) + 0.5
    const a = pi * Math.max(0, Math.min(1, (t - 0.393) / 0.141))
    const drop = Math.max(0, 0.393 - t, t - 0.534) * 1.23
    const r = 0.051 + drop * (0.081 + 0.034 * Math.sin(31 * u))
    const seam = Math.min(t, 1 - t)
    const color =
      seam < 0.016 || (seam > 0.038 && seam < 0.092) || (seam > 0.111 && seam < 0.127) ? stripe : white
    colors.push(color.r, color.g, color.b)
    v.setXYZ(
      j,
      Math.cos(a) * r,
      0.051 * Math.sin(a) - drop * (0.981 + 0.017 * Math.cos(u * 7)),
      (u - 0.5) * (0.431 + 0.035 * drop),
    )
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  return g
})()
const roll = new T.SphereGeometry(1, 24, 12)
const bag = roll.attributes.position
for (let j = 0; j < bag.count; j++) {
  const x = bag.getX(j),
    y = bag.getY(j),
    z = bag.getZ(j),
    ring = Math.pow(1 - y * y, 0.122)
  bag.setXYZ(
    j,
    Math.sin(Math.atan2(x, z)) * ring,
    Math.sign(y) * Math.abs(y) ** 0.275,
    Math.cos(Math.atan2(x, z)) * ring,
  )
}
roll.computeVertexNormals()
const spiral = new T.TubeGeometry(
  new T.CatmullRomCurve3(
    Array.from({ length: 84 }, (_, i) => {
      const a = i * 0.299,
        r = 0.005 + 0.000859 * i
      return new T.Vector3(0, r * Math.sin(a), r * Math.cos(a))
    }),
  ),
  72,
  0.0036,
  4,
)
function rolled(k: Craft, x: number, y: number, z: number) {
  k.put(roll, porcelain, [x, y, z], [0.084, 0.153, 0.084], [0, 0, half])
  k.put(spiral, 0xddd8c8, [x - 0.154, y, z])
  for (const s of sides) k.tube(blue, x + s * 0.094, y, z, 0.084, 0.011, 1, 20, 0, 0, half)
}

let notice: T.Material | undefined, glaze: T.Material | undefined
function rules() {
  if (notice) return notice
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 700
  const c = canvas.getContext('2d')!
  c.fillStyle = '#f8e6bf'
  c.fillRect(0, 0, 512, 700)
  c.strokeStyle = '#634524'
  c.lineWidth = 6
  c.strokeRect(16, 16, 480, 668)
  c.lineWidth = 2
  c.strokeRect(25, 25, 462, 650)
  c.textAlign = 'center'
  c.fillStyle = '#183449'
  c.font = 'bold 29px Georgia'
  c.fillText('WHITE STAR LINE', 256, 89)
  c.fillStyle = '#9b2825'
  c.font = 'bold 42px Georgia'
  c.fillText('Swimming Bath', 256, 152)
  c.fillStyle = '#1b384b'
  for (const [i, text] of [
    'GENTLEMEN',
    '6 to 9 a.m.   ·   Free',
    'LADIES',
    '10 a.m. to 1 p.m.',
    'GENTLEMEN',
    '2 to 6 p.m.',
  ].entries()) {
    c.font = i % 2 ? 'italic 33px Georgia' : 'bold 24px Georgia'
    c.fillText(text, 256, 235 + 47 * i)
  }
  c.fillRect(87, 529, 338, 2)
  c.font = '27px Georgia'
  c.fillText('Bathing costume included', 256, 602)
  c.font = 'bold 31px Georgia'
  c.fillText('1 SHILLING', 256, 570)
  c.font = 'italic 22px Georgia'
  c.fillText('Tickets at the Enquiry Office', 256, 649)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return (notice = new T.MeshStandardMaterial({ map, roughness: 0.68 }))
}
function tile() {
  if (glaze) return glaze
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 512
  const c = canvas.getContext('2d')!
  c.fillStyle = '#9a9c8a'
  c.fillRect(0, 0, 256, 512)
  const random = rng(252)
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 16; j++) {
      c.fillStyle = j === 4 || j === 12 ? '#48727b' : random() > 0.6 ? '#ebece0' : '#e0e3db'
      c.fillRect(32 * i, 32 * j, 31, 31)
    }
  const map = new T.CanvasTexture(canvas)
  map.anisotropy = 8
  map.colorSpace = T.SRGBColorSpace
  return (glaze = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.004, roughness: 0.263 }))
}
function notices(k: Craft, depth: number) {
  const z = -depth + 0.122
  for (const s of sides) {
    const x = s * 2.017
    k.box(teak, x, 1.477, z, 0.68, 0.843, 0.063)
    if (s === 1) k.box(rules(), x, 1.477, z + 0.04, 0.576, 0.767, 0.021)
    else {
      k.box(cream, x, 1.487, z + 0.039, 0.572, 0.771, 0.023)
      for (const side of sides)
        k.box(
          enamel(side === 1 ? 'DEPTH' : '6 FEET', true),
          x,
          1.49 + side * 0.127,
          z + 0.067,
          0.539,
          0.192,
          0.024,
        )
    }
  }
  k.put(linen, bathLinen, [-2.317, 0.921, 2.262], [0.992, 0.851, 1.215])
  k.put(linen, bathLinen, [2.287, 0.921, -3.051], [1, 1, 0.982])
  k.put(linen, bathLinen, [2.287, 0.921, 1.117], [1.07, 0.929, 1.019])
}

function curtainMaterial() {
  if (striped) return striped
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 512
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#364856'
  ctx.fillRect(0, 0, 256, 512)
  ctx.fillStyle = '#abb1a4'
  for (const h of [23, 29, 466, 471, 478]) ctx.fillRect(0, h, 256, h === 471 ? 4 : 2)
  ctx.fillStyle = '#1c303d'
  for (let j = 0; j < 256; j += 16) ctx.fillRect(j, 0, 2, 512)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return (striped = new T.MeshStandardMaterial({ map, side: T.DoubleSide, roughness: 0.86 }))
}

const folds = new T.PlaneGeometry(1, 1, 88, 10)
const pos = folds.attributes.position
for (let i = 0; i < pos.count; i++) {
  const u = pos.getX(i) + 0.5,
    v = pos.getY(i) + 0.5
  const w = u + Math.sin(0.45 + u * 7) * 0.008 * (1 - v)
  pos.setXYZ(
    i,
    u * (1 + 0.047 * (1 - v)),
    v + 0.009 * (1 - v) * Math.cos(16 * pi * u),
    0.036 * Math.sin(w * 16 * pi) + 0.007 * (1 - v) * Math.sin(w * 11),
  )
}
folds.computeVertexNormals()

function screen(root: T.Group, x: number, z: number, yaw: number, width: number, initial: number) {
  const pivot = group(root, x, 0, z)
  pivot.rotation.y = yaw
  const rail = group(pivot, -width / 2, 0.165, 0)
  const cloth = new T.Mesh(folds, curtainMaterial())
  cloth.name = 'Badevorhang'
  cloth.scale.y = 1.678
  rail.add(cloth)
  const rings = new Craft()
  for (let j = 0; j <= 8; j++) rings.ring(nickel, 0, 1.699, 0, 0.032, 0.004, 0, half)
  rings.bake(rail)
  const supports = rail.children.at(-1) as T.InstancedMesh
  const m = new T.Matrix4()
  let covered = initial
  function move(q: number) {
    cloth.scale.x = width * q
    for (let j = 0; j <= 8; j++) {
      supports.getMatrixAt(j, m)
      m.elements[12] = (width * q * (j + 0.075)) / 8.19
      supports.setMatrixAt(j, m)
    }
    supports.instanceMatrix.needsUpdate = true
    supports.computeBoundingSphere()
  }
  move(covered)
  return (dt: number, near: number) => {
    const target = near < 0.83 ? 0.145 : initial
    if (Math.abs(target - covered) < 0.0004) return
    covered += (target - covered) * (1 - Math.exp(-dt * 8.1))
    move(covered)
  }
}

function changingRow(k: Craft, f: Floor, root: T.Group) {
  const edge = -3.302,
    rear = -4.572
  k.box(steel, -3.91, 2.217, 0, 1.316, 0.116, pitch * 13 + 0.148)
  k.box(cream, edge, 2.172, 0, 0.102, 0.246, pitch * 13 + 0.132)
  k.box(teak, edge + 0.027, 2.05, 0, 0.09, 0.052, pitch * 13 + 0.136)
  k.rod(nickel, [edge, 1.883, -6.32], [edge, 1.883, 6.32], 0.013, 12)
  for (let i = 0; i <= 13; i++) {
    const z = (i - 6.5) * pitch
    k.box(cream, -3.948, 1.135, z, 1.246, 2.072, 0.043)
    k.box(porcelain, edge, 1.094, z, 0.084, 2.184, 0.083)
    k.box(teak, edge, 0.117, z, 0.102, 0.207, 0.096)
    k.box(steel, edge, 2.293, z, 0.113, 0.168, 0.127)
    k.shade(edge, z, 0.347)
    f.add(-3.904, z, 1.294, 0.065)
  }
  const random = rng(476812)
  const drawers: ReturnType<typeof screen>[] = []
  for (const [i, r] of poolRooms.slice(0, 13).entries()) {
    const z = r.z
    k.box(0xb9b9ac, rear + 0.057, 1.085, z, 0.085, 2.14, pitch - 0.047)
    for (let j = 0; j < 5; j++) k.box(cream, rear + 0.113, 1.15, z + (j - 2) * 0.179, 0.033, 2.01, 0.174)
    k.box(teak, rear + 0.263, 0.418, z, 0.371, 0.087, 0.868)
    k.shade(rear + 0.396, z, 0.65, 1.069)
    f.add(rear + 0.229, z, 0.437, 0.852)
    for (const s of sides) {
      k.box(teak, rear + 0.302, 0.227, z + 0.343 * s, 0.213, 0.302, 0.063)
      k.ball(brass, rear + 0.203, 1.674, z + 0.268 * s, 0.023)
      k.rod(brass, [rear + 0.134, 1.633, z + 0.268 * s], [rear + 0.201, 1.677, z + 0.268 * s], 0.014)
    }
    if (i % 3) {
      for (let j = 0; j < 2; j++) {
        k.box(porcelain, rear + 0.281, 0.498 + j * 0.066, z + 0.067, 0.277, 0.064, 0.455)
        k.box(blue, rear + 0.281, 0.502 + j * 0.066, z + 0.204, 0.28, 0.064, 0.019)
      }
    } else {
      k.tube(porcelain, rear + 0.275, 0.535, z, 0.077, 0.384, 1, 16, 0, half)
      k.tube(blue, rear + 0.275, 0.535, z - 0.128, 0.078, 0.024, 1, 16, 0, half)
    }
    if (i % 3 === 1) {
      k.rod(nickel, [rear + 0.194, 1.673, z - 0.261], [rear + 0.194, 1.673, z + 0.261], 0.011)
      k.put(linen, bathLinen, [rear + 0.194, 1.667, z], [0.531, 1.348, 0.766])
    }
    k.tube(brass, edge + 0.068, 2.159, z, 0.076, 0.026, 1, 24, 0, 0, half)
    k.box(enamel(String(i + 1), true), edge + 0.086, 2.159, z, 0.237, 0.096, 0.013, half)
    drawers.push(screen(root, edge, z, half, 0.87, i % 4 === 2 ? 0.812 : 0.296 + 0.35 * random()))
  }
  return (dt: number, p: Point) => {
    drawers.forEach((move, i) => {
      const r = poolRooms[i]
      move(dt, Math.hypot(p.x - edge, p.z - r.z))
    })
  }
}
const droplets = new T.CylinderGeometry(0.00085, 0.00041, 1, 5),
  mist = new T.MeshBasicMaterial({ color: 0xbfe5eb, transparent: true, opacity: 0.383, depthWrite: false })

function spray(root: T.Group, x: number, z: number) {
  const drops = new T.InstancedMesh(droplets, mist, 583)
  drops.name = 'Brause'
  drops.position.set(x, 2.138, z)
  drops.frustumCulled = false
  drops.visible = false
  root.add(drops)
  const matrix = new T.Matrix4()
  return (t: number, active: boolean) => {
    drops.visible = active
    if (!active) return
    for (let i = 0; i < drops.count; i++) {
      const phase = (t * 1.52 + i * 0.465) % 1
      const radius = (0.056 + phase * 0.22) * Math.sqrt(((i * 93) % 583) / 583)
      const a = i * 2.4
      matrix.makeScale(1, 0.013 + phase * 0.041, 1)
      matrix.setPosition(
        radius * Math.cos(a),
        -0.065 - 0.47 * phase - 1.55 * phase * phase,
        radius * Math.sin(a),
      )
      drops.setMatrixAt(i, matrix)
    }
    drops.instanceMatrix.needsUpdate = true
  }
}

function showers(k: Craft, f: Floor, root: T.Group) {
  const back = 6.843,
    edge = 5.508
  for (const x of [1.507, 2.773, 4.039]) {
    k.box(steel, x, 1.127, (edge + back) * 0.5, 0.073, 2.254, back - edge)
    k.box(porcelain, x, 1.132, edge, 0.106, 2.264, 0.092)
    k.box(teak, x, 0.09, edge, 0.124, 0.18, 0.109)
    f.add(x, (back + edge) * 0.5, 0.107, back - edge + 0.08)
  }
  const sprays: ((t: number, dt: number, p: Point) => boolean)[] = []
  for (const [id, { x, z }] of poolRooms.slice(13).entries()) {
    k.box(cream, x, 2.164, edge, 1.278, 0.261, 0.081)
    k.box(enamel('SHOWER ' + (id + 1)), x, 2.167, edge - 0.055, 0.612, 0.146, 0.026)
    k.box(tile(), x, 1.116, back - 0.035, 1.179, 2.212, 0.077)
    k.rod(nickel, [x - 0.609, 1.883, edge], [x + 0.609, 1.883, edge], 0.013, 12)
    k.rod(nickel, [x, 0.626, back - 0.173], [x, 2.3, back - 0.173], 0.021, 12)
    k.rod(nickel, [x, 2.306, back - 0.173], [x, 2.306, z], 0.021, 12)
    k.ball(nickel, x, 2.306, back - 0.173, 0.037)
    k.tube(nickel, x, 2.245, z, 0.021, 0.139)
    k.tube(nickel, x, 2.198, z, 0.123, 0.101, 0.27, 24)
    k.tube(brass, x, 2.147, z, 0.125, 0.021, 1, 24)
    for (let j = 0; j < 27; j++)
      k.tube(
        iron,
        x + 0.104 * Math.sqrt(j / 27) * Math.cos(2.4 * j),
        2.133,
        z + 0.104 * Math.sqrt(j / 27) * Math.sin(2.4 * j),
        0.006,
        0.009,
        1,
        6,
      )
    k.rod(nickel, [x - 0.216, 1.092, back - 0.163], [x + 0.216, 1.092, back - 0.163], 0.02, 12)
    for (const s of sides) {
      k.tube(nickel, x + s * 0.186, 0.989, back - 0.163, 0.019, 0.968)
      k.tube(brass, x + s * 0.186, 1.091, back - 0.219, 0.031, 0.176, 1, 12, 0, half)
      k.ring(nickel, x + s * 0.186, 1.091, back - 0.314, 0.074, 0.012)
      k.tube(s === 1 ? 0x982b1f : blue, x + s * 0.186, 1.091, back - 0.314, 0.027, 0.037, 1, 12, 0, half)
      for (let i = 0; i < 3; i++)
        k.box(nickel, x + s * 0.186, 1.091, back - 0.314, 0.135, 0.008, 0.012, 0, 0, (i * pi) / 3)
    }
    for (let j = -7; j <= 7; j++) k.box(teak, x + 0.074 * j, 0.017, z + 0.13, 0.063, 0.035, 1.165)
    const panel = screen(root, x, edge, pi, 1.124, 0.25)
    const run = spray(root, x, z)
    sprays.push((t: number, dt: number, p: Point) => {
      panel(dt, Math.hypot(p.x - x, p.z - edge))
      const active = Math.abs(p.x - x) < 0.511 && p.z > edge + 0.224
      run(t, active)
      return active
    })
  }
  return (t: number, dt: number, p: Point) => {
    const wet = sprays.map((run) => run(t, dt, p))
    root.userData.showering = wet.some(Boolean)
  }
}

const haunch = (() => {
  const s = new T.Shape()
  s.moveTo(0, 0)
  s.lineTo(0.725, 0)
  s.bezierCurveTo(0.336, -0.069, 0.146, -0.151, 0, -0.816)
  s.closePath()
  return new T.ExtrudeGeometry(s, {
    depth: 0.038,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
  })
})()
const quarter = new T.TorusGeometry(0.381, 0.039, 7, 20, half)

const ports = Array.from({ length: 7 }, (_, i) => (i - 3.25) * 1.82)
// Cut the actual openings through both the steel plate and the iron flanges.
// In this local plane, horizontal runs along the pool and +Z points inboard.
function portPlate(length: number, height: number) {
  const sheet = new T.Shape()
  sheet.moveTo(-length, 0).lineTo(length, 0).lineTo(length, height).lineTo(-length, height).closePath()
  for (const z of ports) {
    const hole = new T.Path()
    hole.absarc(z, 1.549, 0.24, 0, 2 * pi, true)
    sheet.holes.push(hole)
  }
  return new T.ExtrudeGeometry(sheet, { depth: 0.086, bevelEnabled: false, curveSegments: 24 })
}
const flange = new T.RingGeometry(0.23, 0.298, 48)
let plate: T.BufferGeometry | undefined
function shell(k: Craft, f: Floor, Wd: number, Ld: number, H: number) {
  k.put((plate ??= portPlate(Ld, H)), steel, [Wd + 0.086, 0, 0], [1, 1, 1], [0, -half, 0])
  k.box(steel, 0, H + 0.039, 0, 2 * Wd, 0.08, 2 * Ld)
  for (const s of sides) {
    if (s < 0) k.box(steel, s * (Wd + 0.043), H / 2, 0, 0.086, H, Ld * 2)
    if (s > 0) {
      k.box(cream, 0, H / 2, Ld + 0.05, 2 * Wd, H, 0.104)
      k.box(teak, 0, 0.084, Ld - 0.043, Wd * 2, 0.164, 0.086)
    } else {
      for (const hand of sides) {
        const x = (hand * (Wd + 0.93)) / 2
        k.box(cream, x, H / 2, -Ld - 0.05, Wd - 0.93, H, 0.104)
        k.box(teak, x, 0.084, -Ld + 0.043, Wd - 0.93, 0.164, 0.086)
      }
      k.box(cream, 0, (H + 2.241) / 2, -Ld - 0.05, 1.86, H - 2.241, 0.104)
    }
    const d = new Craft()
    if (s > 0) portal(d, 0, 0, 0, 'F DECK')
    else portal(d, 0, 0, 0, 'STAIRCASE', true)
    k.merge(d, 0, 0, s * (Ld - 0.112), s > 0 ? 0 : pi)
    for (let j = -6; j <= 6; j++) {
      if (Math.abs(j) < 2) continue
      const x = j * 0.714
      k.box(porcelain, x, 1.226, s * (Ld - 0.039), 0.054, 2.473, 0.078)
      for (let i = 0; i < 14; i++)
        k.put(rivet, grey, [x, 0.11 + 0.16 * i, s * (Ld - 0.085)], [0.011, 0.011, 0.009])
    }
    k.box(cream, 0, H - 0.134, s * (Ld - 0.054), 2 * Wd, 0.247, 0.128)
    k.box('10/1.5/5', s * (W + Wd) * 0.5, -0.043, 0, Wd - W, 0.086, Ld * 2)
    k.box('10/3/1', 0, -0.043, s * (L + Ld) * 0.5, W * 2, 0.086, Ld - L)
    k.box(cream, (W + 0.092) * s, poolLevel / 2, 0, 0.183, -poolLevel + 0.039, L * 2)
    k.box(cream, 0, poolLevel / 2, (L + 0.092) * s, W * 2 + 0.369, -poolLevel + 0.039, 0.183)
    k.box(teak, (W + 0.129) * s, 0.029, 0, 0.286, 0.067, 2 * L + 0.52)
    k.box(teak, 0, 0.029, (L + 0.129) * s, 2 * W, 0.067, 0.276)
    k.box(blue, (W + 0.012) * s, -0.065, 0, 0.028, 0.046, 2 * L)
    k.box(blue, 0, -0.065, (L + 0.012) * s, 2 * W, 0.046, 0.027)
    for (let j = 0; j < 4; j++) {
      k.box(railWood, (W + 0.034 + 0.044 * j) * s, 0.064, 0, 0.01, 0.007, 2 * L + 0.42)
      k.box(railWood, 0, 0.064, (L + 0.034 + 0.044 * j) * s, 2 * W, 0.007, 0.01)
    }
    for (let i = 0; i < 91; i++) {
      const z = (i - 45) * 0.099
      k.box(iron, s * (W + 0.315), 0.003, z, 0.077, 0.006, 0.036)
    }
  }
  f.add(0, 0, 2 * W + 0.548, 2 * L + 0.548)
  const pitch = 0.91
  for (let i = -7; i <= 7; i++) {
    const z = i * pitch
    k.box(cream, 0, H - 0.107, z, 2 * Wd, 0.192, 0.044)
    k.box(porcelain, 0, H - 0.195, z, 2 * Wd, 0.041, 0.139)
    k.box(bead, Wd - 0.078, H * 0.5, z, 0.166, H, 0.068)
    k.box(cream, Wd - 0.159, H * 0.5, z, 0.061, H, 0.168)
    k.box(teak, Wd - 0.17, 0.08, z, 0.089, 0.16, 0.2)
    k.put(haunch, cream, [Wd - 0.14, H - 0.184, z + 0.017], [1, 1, 1], [0, pi, 0])
    k.put(quarter, porcelain, [Wd - 0.556, H - 0.59, z], [1, 1, 1])
    for (let j = 0; j <= 13; j++) {
      k.put(rivet, grey, [Wd - 0.192, 0.19 + j * 0.158, z], [0.011, 0.011, 0.011])
      for (const s of sides) k.put(rivet, grey, [s * (0.144 + 0.3 * j), H - 0.219, z], [0.011, 0.008, 0.011])
    }
  }
  for (const z of ports) {
    const x = Wd - 0.029,
      y = 1.549
    k.put(flange, iron, [x - 0.031, y, z], [1, 1, 1], [0, -half, 0])
    k.tube(dayglass, x - 0.043, y, z, 0.232, 0.057, 1, 48, 0, 0, half)
    k.ring(brass, x - 0.062, y, z, 0.252, 0.022, 0, half)
    k.ring(nickel, x - 0.076, y, z, 0.226, 0.009, 0, half)
    for (let j = 0; j < 12; j++) {
      const a = (j * pi) / 6
      k.tube(
        brass,
        x - 0.046,
        y + 0.279 * Math.sin(a),
        z + 0.279 * Math.cos(a),
        0.011,
        0.036,
        1,
        6,
        0,
        0,
        half,
      )
    }
    for (const s of sides) {
      k.box(brass, x - 0.076, y, z + s * 0.257, 0.063, 0.081, 0.044)
      k.tube(nickel, x - 0.132, y, z + s * 0.258, 0.016, 0.136, 1, 9, 0, 0, 0.1)
    }
    k.box(brass, x - 0.054, y + 0.268, z, 0.086, 0.077, 0.149)
    k.tube(nickel, x - 0.098, y + 0.277, z, 0.016, 0.192, 1, 10, 0, half)
  }
  for (const x of [-2.317, 2.287]) {
    for (let j = -5; j <= 5; j++) {
      const z = j * 0.91
      if (x < 0) {
        k.tube(porcelain, x, H / 2, z, 0.057, H, 1, 14)
        for (const y of [0.128, 0.9, 2.353]) k.tube(cream, x, y, z, 0.079, 0.099, 1, 14)
        k.tube(cream, x, 2.444, z, 0.083, 0.171, 1.872, 14)
      } else k.tube(nickel, x, 0.47, z, 0.018, 0.927, 1, 9)
      k.tube(brass, x, 0.101, z, 0.056, 0.048, 1, 12)
      k.shade(x, z, 0.288, 0.296, 0.066)
    }
    for (const y of [0.378, 0.626]) k.rod(nickel, [x, y, -4.56], [x, y, 4.56], 0.012, 9)
    k.rod(railWood, [x, 0.921, -4.58], [x, 0.921, 4.58], 0.04, 16)
    for (const s of sides) k.ball(brass, x, 0.921, s * 4.58, 0.043)
  }
  for (const { x, sign: s } of bathLadders) {
    for (const b of sides) {
      const u = x + b * 0.314
      k.tube(nickel, u, 0.075, s * (L - 0.18), 0.027, 0.471)
      k.tube(nickel, u, 0.187, s * (L + 0.215), 0.029, 0.269)
      k.tube(brass, u, 0.076, s * (L + 0.215), 0.055, 0.037)
      k.put(handle, nickel, [u, 0.307, s * (L + 0.0175)], [1, 1, 1], [0, half, 0])
    }
  }
}

const railWood = 0x553523,
  bead = 0xe0ded4,
  handle = new T.TorusGeometry(0.1975, 0.028, 8, 22, pi)

function benches(k: Craft, f: Floor) {
  for (const z of [-2.62, 0.241, 3.042]) {
    const x = 4.087
    for (let j = -2; j <= 2; j++) k.box(teak, x + 0.083 * j, 0.428, z, 0.076, 0.046, 1.837)
    for (let j = 0; j < 3; j++) k.box(teak, x + 0.216, 0.628 + j * 0.112, z, 0.036, 0.094, 1.845)
    for (const s of sides) {
      k.box(iron, x + 0.211, 0.471, z + s * 0.726, 0.039, 0.883, 0.05)
      k.box(iron, x - 0.158, 0.206, z + s * 0.726, 0.051, 0.412, 0.051)
      k.box(iron, x, 0.381, z + s * 0.726, 0.416, 0.044, 0.052)
      for (const row of [0, 1, 2])
        k.tube(brass, x + 0.191, 0.628 + 0.112 * row, z + s * 0.726, 0.011, 0.014, 1, 8, 0, 0, half)
      for (const xx of [x - 0.158, x + 0.211]) k.shade(xx, z + s * 0.726, 0.265)
      k.seats.push({ x, z: z + s * 0.468, yaw: half, pitch: -0.113 })
    }
    if (z < 0) rolled(k, x, 0.534, z)
    else if (z > 1)
      for (let i = 0; i < 3; i++)
        rolled(k, x, 0.534 + (i === 2 ? 0.146 : 0), z + (i === 2 ? 0 : (i - 0.5) * 0.169))
    else k.put(linen, bathLinen, [x + 0.216, 0.903, z], [1.234, 0.833, 0.918])
    k.shade(x, z, 1.09, 2.638)
    f.add(4.195, z, 0.646, 1.852)
  }
}

function fittings(k: Craft, f: Floor, H: number, Ld: number) {
  const x = -2.264
  k.box(cream, x, 1.207, Ld - 0.152, 1.669, 2.413, 0.256)
  for (let i = 0; i < 5; i++) {
    k.box(teak, x, 0.123 + i * 0.462, Ld - 0.343, 1.654, 0.05, 0.564)
    for (let j = 0; j < 7; j++) {
      const u = x + (j - 3) * 0.206,
        y = 0.251 + i * 0.462
      k.tube(porcelain, u, y, Ld - 0.412, 0.096, 0.349, 1, 18, 0, half)
      k.tube(cream, u, y, Ld - 0.587, 0.061, 0.012, 1, 18, 0, half)
      k.tube(0xbbb8aa, u, y, Ld - 0.593, 0.023, 0.016, 1, 18, 0, half)
    }
  }
  for (const s of sides) k.box(teak, x + s * 0.824, 1.218, Ld - 0.343, 0.067, 2.414, 0.564)
  k.box(enamel('TOWELS'), x, 2.273, Ld - 0.617, 0.711, 0.163, 0.032)
  f.add(x, Ld - 0.321, 1.726, 0.658)
  for (const u of [-0.948, 0.897, 3.011]) {
    for (const z of [-5.079, -2.734, 0, 2.734, 5.079]) {
      k.tube(iron, u, H - 0.218, z, 0.085, 0.071)
      k.tube(nickel, u, H - 0.243, z, 0.112, 0.052)
      k.ball(light, u, H - 0.331, z, 0.099, 0.123, 0.099)
      for (let j = 0; j < 5; j++) {
        const a = (j * 2 * pi) / 5
        k.rod(
          nickel,
          [u + 0.105 * Math.sin(a), H - 0.244, z + 0.105 * Math.cos(a)],
          [u + 0.082 * Math.sin(a), H - 0.446, z + 0.082 * Math.cos(a)],
          0.004,
          6,
        )
      }
      k.ring(nickel, u, H - 0.429, z, 0.087, 0.006, half)
    }
    k.rod(steel, [u, H - 0.216, -Ld], [u, H - 0.216, Ld], 0.017)
  }
  for (const u of [-2.896, 3.653]) {
    for (const dx of [-0.071, 0.071]) {
      k.rod(grey, [u + dx, H - 0.349, -Ld], [u + dx, H - 0.349, Ld], 0.048, 15)
      for (let j = -6; j <= 6; j++) k.tube(nickel, u + dx, H - 0.349, j * 0.91, 0.063, 0.053, 1, 16, 0, half)
    }
    for (const z of [-5.46, -1.82, 1.82, 5.46]) {
      k.box(steel, u, H - 0.419, z, 0.331, 0.038, 0.073)
      for (const s of sides) k.tube(iron, u + s * 0.15, H - 0.294, z, 0.007, 0.266)
    }
  }
}

const reflectedLight = new T.ShaderMaterial({
  transparent: true,
  blending: T.AdditiveBlending,
  depthWrite: false,
  side: T.DoubleSide,
  uniforms: { time: { value: 0 }, night: dayglass.uniforms.night },
  vertexShader: `
    varying vec3 p;
    void main(){
      p=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }
  `,
  fragmentShader: `
    varying vec3 p;
    uniform float time,night;
    void main(){
      vec3 rgb;
      if(p.y<.03){
        float z=mod(p.z+.455-.28+.91,1.82)-.91;
        float u=p.x-2.968;
        float d=length(vec2(u*2.8,(z+.196*u)*4.5));
        float sun=1.-smoothstep(.878,1.14,d);
        rgb=(1.-night)*vec3(1.08,1.,.853)*(.79*sun+.114*exp(-d*d));
      }else{
        float t=time*.577;
        vec2 q=p.xz*3.9;
        q+=sin(q.yx*1.33+vec2(t,-.64*t))*.51+.28*sin(q*.89+1.54*t);
        float pat=abs(sin(q.x+t)+cos(1.131*q.y-.59*t)+.74*cos(q.x*.57-q.y*.916-t));
        float pool=exp(-.19*p.x*p.x-.027*p.z*p.z);
        rgb=vec3(.03,.189,.234)*(.25+.91*exp(-6.96*pat))*pool*(1.-.71*night);
      }
      gl_FragColor=vec4(rgb,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
})
const sheet = new T.PlaneGeometry()
function bounce(k: Craft, ticks: Tick[], H: number) {
  k.put(sheet, reflectedLight, [0, H - 0.004, 0], [8.81, 13.24, 1], [half, 0, 0])
  k.put(sheet, reflectedLight, [3.109, 0.008, 0], [1.312, 13.211, 1], [-half, 0, 0])
  ticks.push((t) => (reflectedLight.uniforms.time.value = t))
}

export function poolRoom(k: Craft, f: Floor, root: T.Group, ticks: Tick[], p: Place) {
  const { width, length, height: H } = p
  f.spawn.x = -0.6
  f.spawn.yaw = 0.16
  f.spawn.z = length / 2 - 1.35
  f.spawn.pitch = -0.184
  shell(k, f, width / 2, length / 2, H)
  const screens = changingRow(k, f, root),
    wash = showers(k, f, root)
  fittings(k, f, H, length / 2)
  notices(k, length / 2)
  benches(k, f)
  bounce(k, ticks, H)
  const wake = swimmingWater(root, ticks)
  let at: Point = f.spawn
  root.userData.poolMotion = (swimmer: Point | undefined, visitor: Point) => {
    wake(swimmer)
    at = visitor ?? swimmer ?? f.spawn
  }
  ticks.push((t, dt) => {
    screens(dt, at)
    wash(t, dt, at)
  })
  for (const z of [-4.81, 0, 4.81]) {
    lit(root, -1.203, 2.125, z, 2.71, 6.7, 0xffd8ae)
    const window = lit(root, 3.72, 1.657, z, 4.09, 7.81, 0xc3e1ff)
    ticks.push(() => (window.intensity = dayglass.uniforms.night.value ? 0.14 : 2.9))
  }
}
