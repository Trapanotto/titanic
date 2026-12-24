import * as T from 'three'
import { hourTurn, minuteTurn } from './shipTime.ts'
import { Craft, brass, dayglass, pi, half, sides, lit, clamp, type XYZ } from './craft.ts'
import { floorLight, type Glow } from './floorLight.ts'
import { aperture, collar } from './lightOpenings.ts'
import { hang, line, notice, pegs, stone } from './thirdWalls.ts'
import { enamel } from './yard.ts'
import type { Floor } from './walk.ts'

const ivory = 0xf0e6cf,
  white = 0xfff6e2,
  bead = 0xd5ccb5,
  ochre = 0x896c4b,
  base = 0x473225
const pin = new T.SphereGeometry(1, 6, 4)
const wire = new T.MeshStandardMaterial({ color: 0x6e6455, roughness: 0.37, metalness: 0.67 })
const floorMat = new T.MeshStandardMaterial({ color: 0x7d5339, roughness: 0.5 })
floorMat.onBeforeCompile = (s) => {
  s.vertexShader =
    'varying vec2 deck;\n' +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      `
    #include <begin_vertex>
    deck=uv*vec2(28.194,30.48);`,
    )
  s.fragmentShader =
    'varying vec2 deck;\n' +
    s.fragmentShader.replace(
      '#include <color_fragment>',
      `
    #include <color_fragment>
    vec2 cell=fract(deck/vec2(1.83,7.62));
    float seam=min(min(cell.x,1.-cell.x)*1.83,min(cell.y,1.-cell.y)*7.62);
    float aa=max(.0003,fwidth(seam));
    float speck=fract(sin(dot(floor(deck*490.),vec2(12.3,47.1)))*3873.54)-.5;
    float wear=.04*sin(deck.x*4.7+sin(deck.y*3.94))+.012*sin(deck.y*185.+deck.x*33.);
    // Trodden pale along the gangways and between the rows, darker by the walls.
    vec2 away=abs(deck-vec2(14.097,15.24));
    float patchy=.5+.25*sin(deck.x*1.9+2.*sin(deck.y*.83))+.25*sin(deck.y*2.3+1.7*sin(deck.x*1.31));
    float path=exp(-pow((away.x-3.75)/.52,2.));
    float row=min(min(abs(away.y-3.18),abs(away.y-5.785)),min(abs(away.y-8.43),abs(away.y-11.11)));
    path=max(path,.62*exp(-pow(row/.3,2.))*step(3.2,away.x));
    path=max(path,.8*exp(-pow((away.y-13.94)/.45,2.)));
    path*=.55+.45*patchy;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.47,.345,.235),.78*path);
    float scuff=smoothstep(.985,1.,sin(deck.x*31.+9.*sin(deck.y*2.1))*sin(deck.y*3.7+5.*sin(deck.x*1.7)));
    wear-=.16*scuff+.1*smoothstep(13.3,14.,away.x);
    diffuseColor.rgb*=.95+wear+speck*.136-.33*(1.-smoothstep(.0004,.0013+aa,seam))*(1.-smoothstep(.001,.012,aa));
    `,
    )
}
const glassGlow = new T.MeshBasicMaterial({ map: null, color: new T.Color(2.1, 1.3, 0.6) })
const ring = new T.TorusGeometry(1, 0.048, 5, 20)
function rivet(k: Craft, p: XYZ, r = 0.013) {
  k.put(pin, ivory, p, [r, r, r])
}
function lamp(k: Craft, x: number, h: number, z: number) {
  k.tube(wire, x, h - 0.016, z, 0.093, 0.036, 0.87, 14)
  k.tube(brass, x, h - 0.046, z, 0.044, 0.044, 0.7, 14)
  k.tube(wire, x, h - 0.077, z, 0.062, 0.031, 0.81, 14)
  k.ball(glassGlow, x, h - 0.138, z, 0.092, 0.095, 0.092)
  k.tube(ivory, x, h - 0.096, z, 0.139, 0.036, 0.5, 24)
  k.put(ring, brass, [x, h - 0.112, z], [0.139, 0.139, 0.139], [half, 0, 0])
  k.put(ring, wire, [x, h - 0.208, z], [0.068, 0.068, 0.068], [half, 0, 0])
  for (let i = 0; i < 4; i++) {
    const c = Math.cos(i * half),
      s = Math.sin(i * half)
    k.rod(
      wire,
      [x + c * 0.105, h - 0.108, z + s * 0.105],
      [x + c * 0.066, h - 0.209, z + s * 0.066],
      0.003,
      5,
    )
  }
}
// Brass-cased cable below the beams, clipped to each flange. A short branch
// climbs to every lamp.
function conduit(k: Craft, x: number, H: number, d: number, L: number) {
  const u = x - Math.sign(x) * 0.19,
    y = H - 0.142
  k.rod(wire, [u, y, d * 0.12], [u, y, d * (L - 0.12)], 0.013, 8)
  for (let j = 1; j <= 20; j++) {
    k.box(brass, u, H - 0.129, d * j * 0.73, 0.075, 0.006, 0.022)
    k.box(brass, u, H - 0.146, d * j * 0.73, 0.035, 0.024, 0.02)
  }
  for (const z of lampRows) {
    const at = d * (z + 0.573)
    k.tube(wire, u, y, at, 0.03, 0.034, 1, 12)
    k.rod(wire, [u, y, at], [x, H - 0.045, at], 0.011, 6)
  }
}
const lampRows = [1.88, 4.48, 7.09, 9.77, 12.45]
function porthole(k: Craft, x: number, z: number) {
  const a = new Craft()
  a.put(aperture(0.822, 0.815, 0, 0.266), bead, [0, 1.623, 0.016], [1, 1, 0.067])
  a.put(aperture(0.771, 0.78, 0, 0.266), white, [0, 1.623, 0.057], [1, 1, 0.032])
  a.put(collar(0.324, 0.266), base, [0, 1.623, 0.103], [1, 1, 0.086])
  a.put(collar(0.304, 0.25), brass, [0, 1.623, 0.15], [1, 1, 0.039])
  a.tube(dayglass, 0, 1.623, 0.177, 0.256, 0.018, 1, 40, 0, half)
  a.ring(wire, 0, 1.623, 0.191, 0.253, 0.012)
  a.ring(brass, 0, 1.623, 0.197, 0.27, 0.011)
  for (let j = 0; j < 14; j++)
    a.tube(
      wire,
      0.288 * Math.cos((j * pi) / 7),
      1.623 + 0.288 * Math.sin((j * pi) / 7),
      0.175,
      0.013,
      0.021,
      1,
      6,
      0,
      half,
    )
  for (const q of sides) {
    a.tube(wire, q * 0.301, 1.597, 0.19, 0.015, 0.173, 1, 10)
    a.tube(brass, q * 0.301, 1.586, 0.19, 0.021, 0.065, 1, 12)
    a.rod(brass, [q * 0.301, 1.587, 0.183], [q * 0.345, 1.549, 0.246], 0.014)
    a.ball(wire, q * 0.345, 1.549, 0.245, 0.019)
  }
  for (const q of sides) for (const s of sides) rivet(a, [q * 0.351, 1.623 + s * 0.341, 0.078])
  k.merge(a, x, 0, z, x > 0 ? -half : half)
}
function threshold(k: Craft, z: number, y: number, deck: string) {
  const a = new Craft()
  a.box('20', 0, 1.02, 0.038, 1.101, 2.041, 0.075)
  for (const s of sides) {
    a.box(ivory, 0.592 * s, 1.069, 0.082, 0.078, 2.138, 0.154)
    a.box('0', 0.554 * s, 1.038, 0.111, 0.03, 2.076, 0.072)
    a.box(brass, 0.492 * s, 0.993, 0.093, 0.024, 1.841, 0.02)
  }
  for (const h of [0.124, 0.864, 1.908]) a.box('0', 0, h, 0.091, 0.991, 0.041, 0.025)
  a.box('1', 0, 0.488, 0.087, 0.911, 0.648, 0.025)
  a.box('1', 0, 1.389, 0.087, 0.911, 0.949, 0.025)
  a.box(ivory, 0, 2.092, 0.083, 1.275, 0.093, 0.148)
  a.box(enamel(deck, true), 0, 1.603, 0.109, 0.652, 0.159, 0.028)
  a.box(brass, 0.418, 0.975, 0.115, 0.083, 0.237, 0.03)
  a.rod(brass, [0.419, 0.993, 0.112], [0.419, 0.993, 0.18], 0.021)
  a.rod(brass, [0.419, 0.993, 0.18], [0.251, 0.993, 0.18], 0.018)
  a.tube(base, 0.418, 0.915, 0.135, 0.013, 0.012, 1, 10, 0, half)
  for (let j = 0; j < 3; j++) a.tube(brass, -0.536, 0.258 + j * 0.739, 0.117, 0.017, 0.13)
  k.merge(a, 0, y, z, y > 0 ? 0 : pi)
}

export const stairHalf = 3.048
export const foot = -1.81,
  landing = -5.785,
  exit = -7.64
export function stair(k: Craft, f: Floor, root: T.Group, H: number) {
  const halfW = stairHalf,
    run = foot - landing,
    steps = 15,
    step = run / steps,
    rise = H / steps,
    top = H + 2.69
  f.height = (x, z) => (Math.abs(x) <= halfW && z >= exit ? H * clamp((foot - z) / run) : 0)
  for (let j = 0; j < steps; j++) {
    const z = foot - (j + 0.5) * step,
      h = (j + 1) * rise
    k.box('0/7/1', 0, h - 0.026, z, halfW * 2, 0.052, step + 0.026)
    k.box(ochre, 0, h - rise * 0.5, z + 0.108, halfW * 2, rise, 0.028)
    k.box(brass, 0, h - 0.006, z + 0.128, halfW * 2, 0.016, 0.028)
    for (const offset of [-0.068, -0.012, 0.039])
      k.box(base, 0, h + 0.001, z + offset, halfW * 2, 0.003, 0.006)
  }
  k.box('10/5/1', 0, H - 0.033, (landing + exit) / 2, halfW * 2, 0.066, landing - exit)
  k.box(ivory, 0, H + 1.343, exit - 0.048, halfW * 2, 2.692, 0.096)
  k.box(ivory, 0, H + 1.344, foot + 0.173, halfW * 2, 2.69, 0.136)
  k.box(ivory, 0, top, (foot + exit) / 2, halfW * 2, 0.1, foot - exit + 0.27)
  f.add(0, exit - 0.06, halfW * 2, 0.12)
  for (const s of sides) {
    const x = s * halfW
    // Solid stringers enclose the underside and prevent lateral boarding.
    k.box(ivory, x, top / 2, (foot + exit) / 2, 0.094, top, foot - exit + 0.086)
    f.add(x, (foot + exit) / 2, 0.104, foot - exit + 0.102)
    for (let j = 0; j < 6; j++) {
      k.box(white, x + s * 0.057, H / 2, foot - 0.04 - j * 1.13, 0.042, H, 0.074)
      k.box(white, x - s * 0.057, H + 1.292, foot - 0.04 - j * 1.13, 0.042, 2.555, 0.074)
    }
    for (const h of [0.136, H + 0.116, top - 0.168])
      k.box(base, x - s * 0.055, h, (foot + exit) / 2, 0.05, 0.118, foot - exit)
    for (const h of [0.141, H - 0.131])
      k.box(h < 1 ? base : bead, x + s * 0.051, h, (foot + exit) / 2, 0.054, 0.184, foot - exit)
    const u = x - s * 0.159
    k.rod('1', [u, 0.981, foot + 0.056], [u, H + 0.981, landing + 0.066], 0.048)
    k.rod('1', [u, H + 0.981, landing + 0.066], [u, H + 0.981, exit], 0.048)
    for (let i = 0; i < 6; i++) {
      const z = foot - (i * run) / 5,
        h = f.height(u, z)
      k.tube(brass, u, h + 0.927, z, 0.024, 0.119)
      k.rod(brass, [x, h + 0.857, z], [u, h + 0.869, z], 0.018)
    }
    k.tube('0', u, 0.537, foot - 0.064, 0.071, 1.061)
    k.tube(brass, u, 0.958, foot - 0.064, 0.074, 0.081)
    k.ball('1', u, 1.081, foot - 0.064, 0.093)
    k.box('1', x - s * 0.057, H + 1.71, -4.274, 0.04, 0.598, 0.914)
    k.box('12', x - s * 0.082, H + 1.71, -4.274, 0.015, 0.542, 0.858)
    for (const z of [-3.036, -6.683]) lamp(k, s * 1.57, top - 0.041, z)
    lit(root, 1.57 * s, top - 0.401, -6.683, 2.898, 7.3, 0xffd5a7)
  }
  k.box(enamel('E  DECK', true), 0, H + 2.338, exit + 0.045, 0.925, 0.218, 0.055)
  threshold(k, exit, H, 'WORKING PASSAGE')
}
function casing(k: Craft, f: Floor, z: number, span: number, H: number) {
  const w = 5.24
  k.box(ivory, 0, H * 0.5, z, w, H, span)
  f.add(0, z, w + 0.202, span + 0.09)
  for (const s of sides) {
    const x = (s * w) / 2
    k.box(white, x, H * 0.5, z, 0.047, H, span)
    k.box(stone, x, 0.62, z, 0.055, 0.93, span)
    k.box(line, x, 1.098, z, 0.061, 0.026, span)
    for (const y of [0.132, H - 0.154]) k.box(y < 1 ? base : bead, x, y, z, 0.123, 0.182, span)
    const count = Math.round(span / 1.22)
    for (let i = 0; i <= count; i++) {
      const a = z + span * (i / count - 0.5)
      k.box(ivory, x, H * 0.5, a, 0.116, H, 0.079)
      for (let j = 0; j < 15; j++) rivet(k, [x + s * 0.061, 0.22 + 0.151 * j, a], 0.014)
      if (i === count) continue
      const bay = a + (span / count) * 0.5,
        out = x + s * 0.024
      if (i % 2) pegs(k, i * 5 + s, out, 1.87, bay, s * half)
      else notice(k, i / 2 + (s > 0 ? 0 : 2), out, 1.72, bay, s * half)
    }
    k.box(bead, 0, 0.127, z + (s * span) / 2, w, 0.208, 0.082)
    for (let i = -1; i <= 1; i++) {
      const u = z + i * span * 0.297
      k.box(0x171c1d, x, 0.68, u, 0.058, 0.551, 0.911)
      for (let j = 0; j < 11; j++)
        k.box(white, x + s * 0.049, 0.43 + j * 0.048, u, 0.049, 0.027, 0.958, 0, 0, -0.23 * s)
      for (const d of sides) k.box(ivory, x + s * 0.055, 0.679, u + 0.483 * d, 0.056, 0.58, 0.039)
    }
    for (const d of sides) {
      k.rod(brass, [x + s * 0.117, 1.043, z + d * span * 0.46], [x, 1.043, z + d * span * 0.46], 0.018)
      k.box(white, d * 1.525, 1.271, z + s * (span * 0.5 + 0.01), 0.087, 2.542, 0.07)
    }
    k.rod('1', [x + s * 0.117, 1.043, z - span * 0.46], [x + s * 0.117, 1.043, z + span * 0.46], 0.029)
  }
}
function crossBulkhead(k: Craft, f: Floor, W: number, H: number) {
  // A transverse watertight division. Both dogged leaves are secured
  // fully open in the tour. Steel jambs, compression strip and lugs.
  const centre = 3.84,
    halfGap = 0.914
  const end = centre + halfGap,
    inner = centre - halfGap
  function piece(x: number, w: number) {
    k.box(ivory, x, H / 2, 0, w, H, 0.169)
    f.add(x, 0, w, 0.196)
    for (const d of sides) {
      k.box(base, x, 0.078, d * 0.097, w, 0.149, 0.036)
      k.box(bead, x, H - 0.081, d * 0.097, w, 0.16, 0.036)
      k.box(stone, x, 0.62, d * 0.086, w, 0.93, 0.014)
      k.box(line, x, 1.098, d * 0.088, w, 0.026, 0.018)
      const n = Math.ceil(w / 1.217)
      for (let j = 1; j < n; j++) {
        const at = x + w * (j / n - 0.5)
        k.box(white, at, H / 2, d * 0.103, 0.053, H, 0.047)
        for (let i = 0; i < 16; i++) rivet(k, [at, 0.164 + i * 0.15, d * 0.128])
      }
    }
  }
  piece(0, 2 * inner)
  for (const s of sides) {
    const x = s * centre
    piece(s * (W + end) * 0.5, W - end)
    k.box(ivory, x, H * 0.5 + 1.024, 0, 1.831, H - 2.048, 0.196)
    k.box(wire, x, 0.018, 0, 1.834, 0.036, 0.289)
    for (const q of sides) {
      const u = x + q * halfGap
      k.box(wire, u, 1.035, 0, 0.115, 2.07, 0.291)
      k.box(brass, u - q * 0.048, 1.033, 0, 0.033, 2.066, 0.249)
      for (let j = 0; j <= 8; j++)
        for (const d of sides) k.tube(wire, u, 0.165 + 0.219 * j, d * 0.153, 0.021, 0.033, 1, 6, 0, half)
    }
    k.box(wire, x, 2.081, 0, 1.956, 0.108, 0.297)
    k.box(white, x, 2.167, 0, 2.131, 0.073, 0.285)
    for (const d of sides) {
      k.box(enamel(d > 0 ? 'FORWARD' : 'AFTER', true), x, 2.318, d * 0.12, 0.766, 0.164, 0.054)
      k.box(white, x + s * 1.421, 1.04, d * 0.168, 0.861, 1.988, 0.082)
      for (const q of sides) {
        k.box(bead, x + s * 1.421 + q * 0.376, 1.04, d * 0.232, 0.058, 1.91, 0.051)
        k.tube(wire, x + s * 0.96, 1.034 + q * 0.621, d * 0.222, 0.052, 0.238)
      }
      for (let j = 0; j < 4; j++)
        k.box(ivory, x + s * 1.421, 0.261 + j * 0.503, d * 0.226, 0.773, 0.05, 0.058)
      k.tube(wire, x + s * 1.427, 1.046, d * 0.209, 0.041, 0.134, 1, 12, 0, half)
      k.ring(wire, x + s * 1.427, 1.046, d * 0.291, 0.137, 0.012)
      for (const q of sides)
        k.rod(
          wire,
          [x + s * 1.427 - 0.092, 1.046 + q * 0.092, d * 0.291],
          [x + s * 1.427 + 0.092, 1.046 - q * 0.092, d * 0.291],
          0.008,
        )
    }
    f.add(x + s * 1.42, 0, 0.884, 0.581)
  }
}

// Last of all, when the tables stand.
export function lampPools(f: Floor, root: T.Group, W: number, L: number) {
  const lamps: Glow[] = sides.flatMap((s) =>
    sides.flatMap((d) =>
      lampRows.flatMap((z) => [3.84, 6.641, 10.742, 13.235].map((x): Glow => [x * s, d * (z + 0.573), 1.05])),
    ),
  )
  floorLight(root, f, W, L, lamps, { dusk: 0.55, peak: 1.5, warm: [1.05, 1, 0.92] })
}

export function boundaries(k: Craft, f: Floor, root: T.Group, W: number, L: number, H: number) {
  k.box(floorMat, 0, -0.062, 0, W * 2, 0.124, L * 2)
  const u = stairHalf
  for (const s of sides) {
    k.box(white, (W + u) * 0.5 * s, H + 0.066, 0, W - u, 0.132, 2 * L)
    k.box(ivory, 0, H / 2, s * L, 2 * W, H, 0.124)
    k.box(base, 0, 0.073, s * (L - 0.079), 2 * W, 0.146, 0.048)
    k.box(base, s * (W - 0.065), 0.079, 0, 0.061, 0.158, 2 * L)
    // Painted to the height of a chair back in a colour that takes a knock.
    k.box(stone, s * (W - 0.045), 0.62, 0, 0.02, 0.93, 2 * L)
    k.box(line, s * (W - 0.047), 1.098, 0, 0.024, 0.026, 2 * L)
    k.box(stone, 0, 0.62, s * (L - 0.066), 2 * W, 0.93, 0.02)
    k.box(line, 0, 1.098, s * (L - 0.068), 2 * W, 0.026, 0.024)
    k.box(bead, s * (W - 0.075), H - 0.109, 0, 0.097, 0.217, 2 * L)
    for (let j = 0; j < 20; j++) {
      const z = L * ((j + 0.5) / 10 - 1)
      k.put(aperture(L / 10, H, 1.623 - H / 2, 0.267), ivory, [s * W, H / 2, z], [1, 1, 0.074], [0, half, 0])
      porthole(k, s * (W - 0.069), z)
      const r = z - L / 20
      k.box(white, s * (W - 0.102), H / 2, r, 0.157, H, 0.131)
      k.box(white, s * (W - 0.216), H - 0.161, r, 0.119, 0.318, 0.142)
      for (let i = 0; i < 13; i++) rivet(k, [s * (W - 0.185), 0.209 + 0.164 * i, r])
    }
    for (const d of sides) {
      for (const z of lampRows) {
        const u = d * z
        for (const x of [3.84, 6.641, 10.742, 13.235]) lamp(k, x * s, H - 0.009, u + 0.573 * d)
      }
      for (const x of [3.84, 6.641, 10.742, 13.235]) conduit(k, x * s, H, d, L)
      for (const z of [1.88, 7.09, 12.45])
        lit(root, s * (z === 7.09 ? 10.742 : 4.9), H - 0.56, d * (z + 0.573), 9, 11, 0xffc083)
    }
  }
  k.box(white, 0, H + 0.066, (foot + L + 0.113) * 0.5, 2 * u, 0.132, L - foot - 0.113)
  k.box(white, 0, H + 0.066, (exit - L) * 0.5, 2 * u, 0.132, L + exit)
  for (let j = -20; j <= 20; j++) {
    const z = j * 0.73
    const beam = (x: number, w: number) => {
      k.box(ivory, x, H - 0.052, z, w, 0.104, 0.059)
      k.box(white, x, H - 0.114, z, w, 0.025, 0.127)
    }
    if (z < foot + 0.234 && z > exit) for (const s of sides) beam((s * (W + u)) / 2, W - u)
    else beam(0, W * 2)
  }
  // The stair-to-deck handoff is centred on the ship's working passage.
  for (const s of sides)
    for (const q of sides) {
      // Shell angles at the end bulkheads, with rails and individual turned coat pegs.
      for (let i = 1; i <= 10; i++) {
        const x = q * 1.291 * i
        k.box(white, x, H / 2, s * (L - 0.085), 0.061, H, 0.062)
        for (let j = 0; j < 12; j++) rivet(k, [x, 0.232 + j * 0.189, s * (L - 0.122)])
      }
      for (const x of [2.583, 7.743, 11.617]) {
        const z = s * (L - 0.132)
        k.box('0', q * x, 1.749, z, 2.499, 0.141, 0.049)
        for (let j = 0; j < 10; j++) {
          const at = q * x + 0.243 * (j - 4.5)
          k.tube(wire, at, 1.75, z - s * 0.033, 0.03, 0.021, 1, 12, 0, half)
          k.rod(brass, [at, 1.75, z - s * 0.038], [at, 1.791, z - s * 0.119], 0.012)
          k.ball(brass, at, 1.791, z - s * 0.119, 0.019)
          hang(k, j + Math.round(x) * 3 + q + s, at, 1.776, z - s * 0.1, s > 0 ? pi : 0)
        }
      }
      for (const [i, x] of [4.52, 9.68].entries())
        notice(k, i + q + s + 2, q * x, 1.72, s * (L - 0.062), s > 0 ? pi : 0)
    }
  threshold(k, L - 0.042, 0, 'F  DECK')
  lamp(k, 0, H - 0.009, L - 1.57)
  lit(root, 0, H - 0.4, L - 1.57, 5.5, 6, 0xffc083)
  stair(k, f, root, H)
  crossBulkhead(k, f, W, H)
  casing(k, f, 7.201, 8.88, H)
  casing(k, f, -10.413, 5.55, H)
}

// An independent, slow-running saloon clock over the descending flight.
export function saloonClock(k: Craft, root: T.Group, ticks: import('./craft.ts').Tick[], H: number) {
  const y = H + 1.188,
    z = foot + 0.099
  k.tube('0', 0, y, z - 0.049, 0.397, 0.099, 1, 48, 0, half)
  k.tube(brass, 0, y, z - 0.093, 0.343, 0.077, 1, 48, 0, half)
  k.tube(ivory, 0, y, z - 0.137, 0.324, 0.015, 1, 48, 0, half)
  k.ring(brass, 0, y, z - 0.148, 0.322, 0.014)
  k.ring(base, 0, y, z - 0.146, 0.284, 0.003)
  for (let i = 0; i < 60; i++) {
    const a = (i * pi) / 30,
      c = Math.cos(a),
      s = Math.sin(a)
    k.rod(
      base,
      [0.306 * s, y + 0.306 * c, z - 0.146],
      [(i % 5 ? 0.291 : 0.252) * s, y + (i % 5 ? 0.291 : 0.252) * c, z - 0.146],
      i % 5 ? 0.002 : 0.006,
      6,
    )
  }
  for (const [r, speed, offset] of [
    [0.188, 43200, hourTurn() / (2 * pi)],
    [0.257, 3600, minuteTurn() / (2 * pi)],
    [0.289, 60, 0.0],
  ]) {
    const g = new T.Group(),
      a = new Craft()
    a.rod(r === 0.289 ? 0x8a371a : base, [0, -0.054, 0], [0, r, 0], r === 0.289 ? 0.003 : 0.009)
    a.bake(g)
    g.position.set(0, y, z - 0.154 - (r - 0.14) * 0.31)
    root.add(g)
    ticks.push((t) => (g.rotation.z = (offset + t / speed) * pi * 2))
  }
  k.tube(brass, 0, y, z - 0.178, 0.019, 0.068, 1, 12, 0, half)
  k.box(enamel('F  DECK'), 0, H + 0.488, z - 0.049, 1.01, 0.232, 0.064, pi)
  for (const q of sides) {
    for (const h of [H + 0.09, H + 2.489]) k.box(bead, 1.524 * q, h, z - 0.043, 3.048, 0.158, 0.076)
    for (const a of [0.916, 2.746]) {
      k.box(white, q * a, H + 1.3, z - 0.019, 0.071, 2.54, 0.048)
      for (let j = 0; j < 15; j++) rivet(k, [q * a, H + 0.217 + j * 0.146, z - 0.046])
    }
    k.box(0x383333, q * 1.861, H + 1.271, z - 0.042, 1.351, 0.682, 0.089)
    for (let j = 0; j < 12; j++)
      k.box(white, q * 1.861, H + 0.952 + j * 0.057, z - 0.089, 1.371, 0.038, 0.04, 0, 0.21)
    for (const d of sides) k.box(ivory, q * 1.861 + d * 0.688, H + 1.271, z - 0.085, 0.048, 0.737, 0.054)
  }
}
