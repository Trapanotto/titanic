import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Craft, brass, cream, red, half, pi, sides, type Tick } from './craft.ts'
import { bouquet } from './botany.ts'
import type { Floor } from './walk.ts'

const padding = new RoundedBoxGeometry(1, 1, 1, 2, 0.245)
const cane = 0xa97b47,
  willow = 0xe6c083,
  oak = '1',
  damask = '34'
const woven = (t: number, v: number) => {
  const u = (t - 0.5) * pi * 1.141
  return new T.Vector3(
    (0.282 + 0.047 * v) * Math.sin(u),
    0.357 + v * (0.307 + 0.308 * Math.pow(Math.max(0, Math.cos(u)), 0.77)),
    0.012 - (0.25 + 0.099 * v) * Math.cos(u),
  )
}
// Splayed woven tub back with bound top, cane apron and paired side rails.
function wickerMaterial() {
  // Paired stakes, horizontal strips and two diagonal runs leave open octagons.
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 256
  const g = c.getContext('2d')!
  function strip(x: number, y: number, u: number, v: number, w: number) {
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(u, v)
    g.strokeStyle = '#674829'
    g.lineWidth = w
    g.stroke()
    g.strokeStyle = '#ba8b58'
    g.lineWidth = w * 0.72
    g.stroke()
    g.strokeStyle = '#ebc07e'
    g.lineWidth = w * 0.28
    g.stroke()
  }
  for (let i = -9; i <= 25; i++) {
    const start = i * 32
    strip(start, 0, start + 256, 256, 6)
    strip(start, 0, start - 256, 256, 6)
  }
  for (let i = 0; i <= 16; i++)
    for (const s of sides) {
      const p = i * 32 + s * 3.5
      strip(p, 0, p, 256, 6)
      if (i < 9) strip(0, p, 512, p, 6)
    }
  for (let i = 0; i <= 16; i++)
    for (let j = 0; j <= 8; j++) {
      const x = i * 32 + (j % 2 ? 3.5 : -3.5),
        y = j * 32
      strip(x, y - 8, x, y + 8, 6)
    }
  const map = new T.CanvasTexture(c)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(2.8, 2.64)
  map.anisotropy = 8
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.006, alphaTest: 0.39, roughness: 0.49 })
}
function wickerwork() {
  const shell = new T.PlaneGeometry(1, 1, 28, 4)
  const p = shell.attributes.position
  for (let i = 0; i < p.count; i++) {
    const v = woven(p.getX(i) + 0.5, p.getY(i) + 0.5)
    p.setXYZ(i, v.x, v.y, v.z)
  }
  shell.computeVertexNormals()
  const reverse = shell.clone()
  const index = reverse.index!
  for (let i = 0; i < index.count; i += 3) {
    const id = index.getX(i)
    index.setX(i, index.getX(i + 1))
    index.setX(i + 1, id)
  }
  reverse.computeVertexNormals()
  const bands = [1, 0.919, 0.037].map(
    (v) =>
      new T.TubeGeometry(
        new T.CatmullRomCurve3(Array.from({ length: 29 }, (_, j) => woven(j / 28, v))),
        28,
        v === 1 ? 0.018 : 0.011,
        6,
      ),
  )
  return { shell, reverse, bands, material: wickerMaterial() }
}
let weave: ReturnType<typeof wickerwork>

export function caneChair(k: Craft, x: number, z: number, yaw: number, pattern: number) {
  const a = new Craft()
  weave ??= wickerwork()
  for (const g of [weave.shell, weave.reverse]) a.put(g, weave.material, [0, 0, 0])
  for (const [i, b] of weave.bands.entries()) a.put(b, i === 1 ? willow : cane, [0, 0, 0])
  a.put(padding, '25', [0, 0.345, 0], [0.589, 0.099, 0.494])
  a.put(
    padding,
    pattern % 3 === 0 ? '30' : pattern % 3 === 1 ? '26' : damask,
    [0, 0.422, 0.012],
    [0.577, 0.135, 0.526],
  )
  for (const s of sides) {
    for (const q of sides) {
      a.rod(cane, [s * 0.258, 0.012, q * 0.243], [s * 0.227, 0.365, q * 0.189], 0.022)
      a.rod(willow, [s * 0.256, 0.034, q * 0.24], [s * 0.253, 0.065, q * 0.235], 0.024)
    }
    a.rod(cane, [s * 0.242, 0.24, -0.217], [s * 0.242, 0.24, 0.217], 0.014)
    a.rod(cane, [s * 0.296, 0.376, 0.053], [s * 0.316, 0.661, 0.087], 0.019)
    a.rod(cane, [s * 0.289, 0.365, 0.242], [s * 0.318, 0.634, 0.221], 0.021)
    a.rod(cane, [s * 0.32, 0.662, 0.061], [s * 0.318, 0.624, 0.246], 0.026)
    a.rod(willow, [s * 0.309, 0.676, 0.059], [s * 0.308, 0.639, 0.24], 0.014)
    a.rod(willow, [s * 0.242, 0.354, 0.228], [s * 0.302, 0.614, 0.217], 0.008)
    a.rod(cane, [s * 0.242, 0.193, 0.203], [-s * 0.242, 0.193, -0.202], 0.012)
  }
  a.shade(0, 0, 1.273, 1.169)
  a.seats.push({ x: 0, z: 0, yaw: -pi, pitch: -0.201 })
  k.merge(a, x, 0, z, yaw)
}

export function chesterfield(k: Craft, x: number, z: number, yaw: number, variant = 0) {
  const a = new Craft()
  const textile = variant % 2 ? '26/3/1' : '34/3/1'
  a.put(padding, oak, [0, 0.234, 0], [2.048, 0.216, 0.757])
  a.put(padding, textile, [0, 0.64, -0.283], [2.042, 0.651, 0.248], [-0.129, 0, 0])
  a.put(padding, textile, [0, 0.904, -0.296], [2.061, 0.192, 0.281])
  for (const s of sides) {
    for (const q of sides) {
      a.tube(oak, s * 0.869, 0.106, q * 0.283, 0.042, 0.198, 1.55, 10)
      a.tube(brass, s * 0.869, 0.035, q * 0.283, 0.046, 0.048)
    }
    a.put(padding, textile, [s * 0.924, 0.528, 0.017], [0.199, 0.432, 0.729])
    a.tube(textile, s * 0.93, 0.746, 0.009, 0.144, 0.789, 1, 24, 0, half)
    a.tube(variant % 2 ? '26' : '34', s * 0.93, 0.745, 0.411, 0.11, 0.029, 1, 24, 0, half)
    a.ring(brass, s * 0.93, 0.744, 0.424, 0.108, 0.004)
    a.tube(brass, s * 0.93, 0.744, 0.427, 0.012, 0.012, 1, 8, 0, half)
    for (let j = 0; j < 6; j++) a.tube(brass, s * 0.93, 0.307 + j * 0.067, 0.391, 0.009, 0.008, 1, 8, 0, half)
  }
  for (const i of [-1, 0, 1]) {
    a.put(padding, variant % 2 ? '26' : damask, [i * 0.554, 0.396, 0.088], [0.555, 0.186, 0.639])
    a.seats.push({ x: i * 0.561, z: 0.046, yaw: -pi, pitch: -0.169 })
  }
  a.shade(0, 0, 3.823, 1.752)
  k.merge(a, x, 0, z, yaw)
}

function wingChair(k: Craft, x: number, z: number, yaw: number, variant: number) {
  const a = new Craft()
  const cloth = variant % 3 === 0 ? '30' : '29'
  a.put(padding, oak, [0, 0.262, 0], [0.697, 0.107, 0.584])
  a.put(padding, cloth, [0, 0.389, 0.033], [0.695, 0.18, 0.645])
  a.put(padding, cloth, [0, 0.772, -0.259], [0.713, 0.803, 0.188], [-0.161, 0, 0])
  a.put(padding, cloth, [0, 1.08, -0.297], [0.671, 0.219, 0.21])
  for (const s of sides) {
    a.put(padding, cloth, [s * 0.319, 0.873, -0.178], [0.109, 0.557, 0.277], [-0.181, s * 0.12, 0])
    a.put(padding, cloth, [s * 0.354, 0.527, 0], [0.147, 0.37, 0.629])
    a.put(padding, cloth, [s * 0.35, 0.693, 0], [0.17, 0.117, 0.647])
    for (const q of sides) {
      a.tube(oak, s * 0.279, 0.143, q * 0.229, 0.031, 0.272, 1.67, 10)
      a.tube(brass, s * 0.279, 0.029, q * 0.229, 0.036, 0.043)
    }
    for (let j = 0; j < 6; j++) a.tube(brass, s * 0.353, 0.34 + 0.058 * j, 0.318, 0.008, 0.01, 1, 8, 0, half)
  }
  a.shade(0, 0, 1.61, 1.393)
  a.seats.push({ x: 0, z: 0, yaw: -pi, pitch: -0.194 })
  k.merge(a, x, 0, z, yaw)
}

const white = 0xfaf0db,
  tea = 0x9a4313
function teacup(k: Craft, x: number, z: number, angle: number, full: boolean) {
  const a = new Craft()
  a.tube(white, 0, 0.011, 0, 0.058, 0.016, 1.28, 24)
  a.ring(brass, 0, 0.019, 0, 0.069, 0.0019, half)
  a.tube(white, 0, 0.05, 0, 0.026, 0.062, 1.67, 24)
  a.tube(full ? tea : cream, 0, 0.081, 0, 0.04, 0.002)
  a.ring(red, 0, 0.069, 0, 0.041, 0.004, half)
  a.ring(brass, 0, 0.082, 0, 0.043, 0.002, half)
  a.ring(white, 0.046, 0.054, 0, 0.018, 0.004)
  a.rod(brass, [-0.055, 0.022, -0.021], [-0.047, 0.023, 0.079], 0.0022)
  a.ball(brass, -0.055, 0.022, -0.026, 0.008, 0.003, 0.014)
  k.merge(a, x, 0.653, z, angle)
}
function service(k: Craft) {
  k.tube(cream, 0, 0.664, 0, 0.145, 0.019)
  k.ring(brass, 0, 0.676, 0, 0.137, 0.006, half)
  k.tube(white, 0, 0.702, 0, 0.064, 0.064, 1.17)
  k.ball(white, 0, 0.767, 0, 0.096, 0.084, 0.096)
  k.tube(red, 0, 0.783, 0, 0.093, 0.008)
  k.tube(brass, 0, 0.801, 0, 0.089, 0.005)
  k.tube(white, 0, 0.844, 0, 0.069, 0.021, 1.051)
  k.ball(white, 0, 0.851, 0, 0.075, 0.021, 0.075)
  k.ball(brass, 0, 0.88, 0, 0.012)
  k.ring(white, -0.095, 0.764, 0, 0.059, 0.011)
  k.rod(white, [0.057, 0.745, 0], [0.112, 0.783, 0], 0.028)
  k.rod(white, [0.111, 0.778, 0], [0.156, 0.844, 0], 0.015)
  k.tube(brass, 0.156, 0.844, 0, 0.019, 0.008)
}
function pastries(k: Craft) {
  k.tube(brass, 0, 0.796, 0, 0.008, 0.281)
  k.ring(brass, 0, 0.943, 0, 0.033, 0.005)
  for (const [y, r, n] of [
    [0.694, 0.147, 7],
    [0.857, 0.096, 4],
  ]) {
    k.tube(white, 0, y - 0.01, 0, r * 0.74, 0.016, 1.32)
    k.tube(white, 0, y, 0, r, 0.014)
    k.ring(brass, 0, y + 0.007, 0, r - 0.004, 0.003, half)
    for (let j = 0; j < n; j++) {
      const a = (2 * pi * j) / n,
        x = r * 0.651 * Math.sin(a),
        z = r * 0.651 * Math.cos(a)
      const cake = n === 7 ? 0xc78246 : 0x552e23
      k.tube(cake, x, y + 0.024, z, 0.029, 0.032, 1, 10)
      k.tube(cream, x, y + 0.025, z, 0.03, 0.005, 1, 10)
      k.tube(j % 3 ? white : 0xeab4ac, x, y + 0.042, z, 0.03, 0.006, 1, 10)
      k.ball(j % 2 ? red : cake, x, y + 0.049, z, 0.009, 0.007, 0.009)
    }
  }
}
function reading(k: Craft) {
  k.box('1', 0, 0.677, 0, 0.248, 0.044, 0.191, 0.26)
  k.box(0xe5d8b3, 0, 0.677, 0.004, 0.245, 0.036, 0.191, 0.26)
  k.box(red, 0, 0.699, 0, 0.252, 0.006, 0.196, 0.26)
  k.box(0x292731, 0.014, 0.717, 0.005, 0.213, 0.024, 0.137, -0.19)
  k.box(cream, 0.014, 0.717, 0.009, 0.21, 0.016, 0.137, -0.19)
  k.box(0x292731, 0.014, 0.731, 0.005, 0.213, 0.004, 0.137, -0.19)
  k.box(brass, 0.014, 0.734, 0.005, 0.11, 0.002, 0.029, -0.19)
  k.ring(brass, 0.069, 0.672, 0.212, 0.031, 0.002, half)
  k.ring(brass, 0.141, 0.672, 0.212, 0.031, 0.002, half)
  k.rod(brass, [0.099, 0.673, 0.218], [0.11, 0.673, 0.218], 0.002)
  for (const s of sides)
    k.rod(brass, [0.105 + s * 0.067, 0.672, 0.215], [0.105 - s * 0.037, 0.661, 0.253], 0.002)
}

// Coordinates are in the two open wings. Keep every grouped seat reachable from a perimeter aisle.
export function teaParty(k: Craft, f: Floor, x: number, z: number, variant: number, mist: Craft) {
  const a = new Craft()
  a.shade(0, 0, 1.674)
  a.tube(oak, 0, 0.058, 0, 0.214, 0.078, 0.837)
  a.tube(oak, 0, 0.296, 0, 0.053, 0.472, 1.329)
  a.ball(oak, 0, 0.255, 0, 0.099, 0.124, 0.099)
  for (const y of [0.169, 0.352, 0.506]) a.tube(brass, 0, y, 0, 0.083, 0.014)
  for (const s of sides)
    for (const q of sides) {
      a.rod(oak, [0, 0.166, 0], [s * 0.219, 0.049, q * 0.219], 0.029)
      a.tube(brass, s * 0.219, 0.033, q * 0.219, 0.027, 0.051)
    }
  a.tube(oak, 0, 0.549, 0, 0.21, 0.091, 1.645)
  a.tube(oak, 0, 0.621, 0, 0.441, 0.059, 1, 40)
  a.tube('37', 0, 0.65, 0, 0.426, 0.006, 1, 40)
  a.ring(brass, 0, 0.632, 0, 0.441, 0.006, half)
  if (variant % 4 === 0) reading(a)
  else if (variant % 4 === 1) bouquet(a, 0, 0.654, 0)
  else if (variant % 4 === 3) pastries(a)
  else service(a)
  const count = variant % 4 === 0 ? 1 : variant % 3 === 0 ? 3 : 2
  const rotate = variant * 0.61 + 0.81
  for (let i = 0; i < count; i++) {
    const angle = rotate + (i * 2 * pi) / count
    const dx = 0.287 * Math.sin(angle),
      dz = 0.287 * Math.cos(angle)
    teacup(a, dx, dz, angle, i !== 1)
    if (i === 0 && variant % 2 === 0) mist.put(vapourPlane, vapour, [x + dx, 0.729, z + dz], [0.113, 0.241, 1])
  }
  k.merge(a, x, 0, z)
  f.add(x, z, 0.865, 0.865)
  if ([0, 3, 8, 11].includes(variant)) {
    const s = z > 0 ? 1 : -1
    chesterfield(k, x, z + s * 1.048, s > 0 ? pi : 0, variant)
    f.add(x, z + s * 1.048, 2.16, 0.834)
    for (const dir of sides) {
      wingChair(k, x + dir * 0.886, z - s * 0.533, -dir * half + s * dir * 0.547, variant)
      f.add(x + dir * 0.886, z - s * 0.533, 0.839, 0.819)
    }
  } else {
    for (let i = 0; i < 4; i++) {
      if (i === variant % 4 && variant % 3 === 0) continue
      const angle = pi * (i * 0.5 + 0.206) + 0.061 * Math.sin(variant * 5 + i)
      const X = x + Math.sin(angle) * 1.011,
        Z = z + Math.cos(angle) * 1.011
      const tall = i === 1 && variant % 3 === 1
      const place = tall ? wingChair : caneChair
      place(k, X, Z, pi + angle + 0.078 * Math.cos(variant * 8 + i), variant + i)
      f.add(X, Z, tall ? 0.852 : 0.717, tall ? 0.825 : 0.714)
    }
  }
}

// The curls rise from hot cups. Keep their width in metres and let the camera turn around each table.
const vapourPlane = new T.PlaneGeometry().translate(0, 0.5, 0)
const vapour = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: { time: { value: 0 } },
  vertexShader: `varying vec2 v; varying float seed;
  void main(){
    v=uv;
    vec4 c=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
    seed=instanceMatrix[3].x*4.37+instanceMatrix[3].z*1.771;
    c.x+=position.x*instanceMatrix[0].x;
    c.y+=position.y*instanceMatrix[1].y;
    gl_Position=projectionMatrix*c;
  }`,
  fragmentShader: `varying vec2 v; varying float seed; uniform float time;
    void main(){
      float y=v.y;
      float a=seed+11.*y-3.3*time;
      float d=v.x-.5-(.02+.125*y)*sin(a)-.063*sin(a*.524);
      float m=exp(-d*d/(.006+.043*y));
      gl_FragColor=vec4(.98,.921,.839, .272*m*(1.-y)*smoothstep(0.,.13,y)*(.78+.22*cos(a*1.39)));
      #include <colorspace_fragment>
    }`,
})
export function steam(a: Craft, root: T.Group, ticks: Tick[]) {
  a.bake(root)
  ticks.push((t) => {
    vapour.uniforms.time.value = t
  })
}
