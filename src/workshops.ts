import * as T from 'three'
import { Craft, brass, dark, cream, half, pi, sides, light } from './craft.ts'
import type { Room } from './manifest.ts'
import { helm } from './works.ts'
const oxide = 0x8c3a29,
  iron = 0x394344,
  coal = 0x171817,
  steel = '24'
const copper = new T.MeshStandardMaterial({ color: 0xb96c40, roughness: 0.389, metalness: 0.598 })
const slate = 0x323338
const white = 0xfbf3dc
function motor(k: Craft, x: number, z: number, r: number, s: number, fan = false) {
  k.box(iron, x, 0.286, z, 0.718, 0.477, 0.887)
  for (const d of sides) {
    k.box(steel, x, 0.478, z + 0.431 * d, 0.759, 0.082, 0.094)
    k.box(coal, x + 0.289 * d, 0.306, z, 0.037, 0.396, 0.945)
  }
  const h = 0.515 + r
  k.tube(iron, x, h, z, r, 0.659, 1, 32, 0, half)
  for (let j = -5; j <= 5; j++)
    k.tube(j % 3 === 0 ? copper : steel, x, h, z + j * 0.052, r + 0.013, 0.027, 1, 32, 0, half)
  for (const d of sides) {
    const q = z + d * 0.348
    k.tube(steel, x, h, q, r, 0.067, 1, 32, 0, half)
    k.tube(coal, x, h, q + d * 0.036, r * 0.866, 0.019, 1, 32, 0, half)
    k.tube(copper, x, h, q + d * 0.073, r * 0.224, 0.156, 1, 20, 0, half)
    for (let j = 0; j < 12; j++) {
      const a = (j * pi) / 6,
        u = Math.cos(a),
        v = Math.sin(a)
      k.tube(brass, x + r * 0.931 * u, h + r * 0.931 * v, q + d * 0.037, 0.012, 0.027, 1, 6, 0, half)
      if (fan)
        k.box(0x6f7774, x + r * 0.523 * u, h + r * 0.523 * v, q + d * 0.06, r * 0.583, 0.058, 0.028, 0, 0, a)
      else k.rod(iron, [x, h, q + d * 0.051], [x + r * 0.846 * u, h + r * 0.846 * v, q + d * 0.051], 0.018)
    }
  }
  const conduit = x + s * 0.19
  k.tube(copper, conduit, 1.749, z, 0.068, 1.596)
  for (const y of [h + r * 0.87, 2.504]) {
    k.tube(steel, conduit, y, z, 0.116, 0.062)
    k.tube(brass, conduit, y, z, 0.082, 0.092)
  }
}
function gauge(k: Craft, x: number, h: number, z: number) {
  k.tube(brass, x, h, z, 0.142, 0.067, 1, 28, 0, half)
  k.tube(white, x, h, z + 0.038, 0.121, 0.012, 1, 28, 0, half)
  for (let n = -7; n <= 7; n++) {
    const a = (pi * n) / 10
    k.box(dark, x + 0.098 * Math.sin(a), h + 0.098 * Math.cos(a), z + 0.045, 0.004, 0.021, 0.003, 0, 0, -a)
  }
  k.rod(oxide, [x, h, z + 0.049], [x + Math.sin(z * 6) * 0.093, h + 0.071, z + 0.05], 0.005)
  k.tube(brass, x, h, z + 0.051, 0.013, 0.021, 1, 10, 0, half)
}
function panel(k: Craft, x: number, z: number, s: number, battery: boolean) {
  const a = new Craft()
  a.box('0', 0, 1.128, 0, 0.937, 2.121, 0.224)
  a.box(slate, 0, 1.125, 0.129, 0.874, 2.021, 0.066)
  if (battery) {
    for (let y = 0.205; y < 1.993; y += 0.445) {
      a.box('1', 0, y, 0.268, 0.942, 0.057, 0.49)
      for (const d of [-1, 0, 1]) {
        const u = d * 0.291
        a.box(0x293e36, u, y + 0.18, 0.301, 0.261, 0.296, 0.28)
        a.box(coal, u, y + 0.339, 0.301, 0.277, 0.038, 0.294)
        for (const q of sides) a.tube(brass, u + 0.09 * q, y + 0.383, 0.301, 0.027, 0.057)
        a.rod(copper, [u - 0.09, y + 0.397, 0.301], [u + 0.09, y + 0.397, 0.301], 0.009)
      }
    }
  } else {
    for (const d of sides) {
      gauge(a, 0.211 * d, 1.818, 0.19)
      a.box('1', 0.213 * d, 1.324, 0.188, 0.19, 0.323, 0.047)
      for (const h of [1.246, 1.401]) a.tube(cream, 0.213 * d, h, 0.231, 0.04, 0.054, 1, 10, 0, half)
      a.rod(copper, [0.213 * d, 1.246, 0.267], [0.213 * d, 1.422, 0.297], 0.024)
      a.box(dark, 0.213 * d, 1.413, 0.328, 0.173, 0.043, 0.062)
    }
    for (let j = 0; j < 6; j++) {
      const u = 0.121 * (j - 2.5)
      a.tube(brass, u, 0.69, 0.249, 0.014, 0.862)
      for (let t = 0; t < 3; t++) a.tube(cream, u, 0.546 + 0.216 * t, 0.235, 0.042, 0.113, 1, 12, 0, half)
    }
  }
  k.merge(a, x, 0, z, -s * half)
}
function bench(k: Craft, x: number, s: number, wood: boolean, lamps: boolean) {
  for (const z of [-3.891, -2.603, -1.335])
    for (const d of sides) k.box('1', x + 0.311 * d, 0.48, z, 0.091, 0.91, 0.123)
  for (const h of [0.226, 0.926]) k.box(wood ? '2' : '1', x, h, -2.627, 0.791, 0.097, 3.146)
  for (let i = 0; i < 7; i++) {
    const z = -3.891 + 0.419 * i
    if (lamps) {
      k.tube(brass, x, 1.044, z, 0.113, 0.129, 1.14)
      k.tube(i === 1 ? light : 0xc6ba95, x, 1.254, z, 0.091, 0.293, 0.79)
      k.tube(brass, x, 1.41, z, 0.132, 0.061, 0.43)
      k.ring(iron, x, 1.52, z, 0.094, 0.009, 0, half)
      for (const d of sides) k.tube(dark, x + 0.089 * d, 1.259, z, 0.009, 0.326)
    } else {
      const u = x + s * 0.333
      k.box('2', u, 1.696, z, 0.063, 1.035, 0.416)
      for (const d of sides) {
        k.tube('0', u - s * 0.079, 1.627, z + d * 0.089, 0.027, 0.322)
        k.tube(brass, u - s * 0.079, 1.788, z + d * 0.089, 0.03, 0.039)
        k.box(steel, u - s * 0.079, 1.922, z + d * 0.089, 0.018, 0.233, 0.05)
      }
      k.box(steel, x, 1.035, z, 0.418, 0.114, 0.166, 0.11 * i)
      k.tube(brass, x, 1.119, z, 0.05, 0.084, 1, 10)
      for (let l = 0; l < 3; l++)
        k.box(wood ? '2' : steel, x, 0.317 + 0.095 * l, z, 0.549, 0.081, 0.342, 0.043 * l)
    }
  }
}
function pipework(k: Craft, x: number, s: number, wide: boolean) {
  for (const [j, h] of (wide ? [0.661, 1.417, 1.794] : [0.505, 1.068, 1.545, 1.984]).entries()) {
    const r = wide && j === 0 ? 0.242 : j % 2 ? 0.068 : 0.11
    k.tube(wide && !j ? steel : j % 2 ? copper : iron, x, h, -2.622, r, 3.671, 1, 28, 0, half)
    for (let i = 0; i < 4; i++) {
      const z = -4.071 + i * 0.991
      k.tube(iron, x, h, z, r + 0.042, 0.088, 1, 24, 0, half)
      for (let n = 0; n < 8; n++) {
        const a = (n * pi) / 4
        k.tube(
          brass,
          x + (r + 0.021) * Math.cos(a),
          h + (r + 0.021) * Math.sin(a),
          z,
          0.011,
          0.119,
          1,
          6,
          0,
          half,
        )
      }
      k.box('24', x + s * 0.24, h, z, 0.412, 0.129, 0.091)
      if (!wide && i === j && j > 0) {
        k.rod(brass, [x, h, z], [x - s * 0.311, h, z], 0.029)
        const wheel = new Craft()
        helm(wheel, 0, 0, 0, 0.144, oxide)
        k.merge(wheel, x - s * 0.299, h, z, -s * half)
      }
    }
  }
  if (wide) for (let i = 0; i < 3; i++) k.box(iron, x, 0.241, -3.568 + i * 1.022, 0.623, 0.408, 0.426)
}

// Inspection platforms share the pipe galleries, with different installations
// above the engine and boiler spaces.
function inspection(k: Craft, c: Room, W: number, block: (x: number, z: number, w: number, d: number) => void) {
  const engine = c.x < -15,
    side = c.side,
    end = -3.47
  block(0, -4.018, W * 2, 1.09)
  k.box(coal, 0, 1.275, -4.487, 2 * W, 2.5, 0.035)
  k.box(iron, 0, 0.043, -4.031, 2 * W, 0.04, 1.023)
  const r = Math.min(0.628, W * 0.358),
    u = 0.155 * side
  if (engine && c.deck < 8) {
    const height = 1.421
    k.tube(steel, u, height, -4.18, 0.883, 0.612, 1, 64, 0, half)
    k.tube(coal, u, height, -3.862, 0.807, 0.036, 1, 64, 0, half)
    k.ring(iron, u, height, -3.65, 0.865, 0.049)
    for (let i = 0; i < 10; i++) {
      const a = (i * 0.2 + side * 0.071) * pi
      k.box(
        0x6b807d,
        u + 0.482 * Math.cos(a),
        height + 0.482 * Math.sin(a),
        -3.778,
        0.608,
        0.202,
        0.056,
        0,
        0.093,
        a + 0.186,
      )
      k.tube(brass, u + 0.862 * Math.cos(a), height + 0.862 * Math.sin(a), -3.601, 0.021, 0.029, 1, 6, 0, half)
    }
    k.tube(iron, u, height, -3.749, 0.198, 0.202, 1, 26, 0, half)
    k.tube(brass, u, height, -3.627, 0.098, 0.063, 1, 12, 0, half)
    for (let i = 1; i <= 9; i++) k.ring(steel, u, height, -3.601, 0.091 * i, 0.009)
    for (let i = 0; i < 8; i++) k.box(iron, u, height, -3.58, 1.69, 0.018, 0.017, 0, 0, (i * pi) / 8)
  } else if (!engine && c.deck !== 9) {
    // Riveted, lagged uptakes with rolled seams.
    for (const s of sides) {
      const cx = s * (r + 0.043)
      k.tube(s === side ? 0x736c5c : 0x4a5353, cx, 1.273, -4.025, r, 2.52, 1, 48, 0, 0, 0, 0.75)
      for (const h of [0.12, 0.881, 1.76, 2.416]) {
        k.tube(iron, cx, h, -4.025, r + 0.026, 0.081, 1, 48, 0, 0, 0, 0.75)
        for (let i = -6; i <= 6; i++) {
          const a = i * 0.227
          k.ball(steel, cx + (r + 0.024) * Math.sin(a), h, -4.025 + (r + 0.024) * 0.75 * Math.cos(a), 0.018)
        }
      }
    }
  } else {
    k.box(slate, 0, 1.25, -4.274, 2.93, 2.424, 0.357)
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.553
      k.tube(i % 2 ? steel : copper, x, 1.274, -3.946, 0.101, 2.515)
      for (const h of [0.19, 0.728, 1.31, 2.41]) k.tube(iron, x, h, -3.946, 0.151, 0.068, 1, 16)
      gauge(k, x, 1.68 + (i % 2) * 0.069, -3.806)
      k.rod(brass, [x, 1.04, -3.946], [x, 1.04, -3.679], 0.049)
      helm(k, x, 1.04, -3.654, 0.181, i === side ? oxide : iron)
    }
  }
  if (c.deck !== 9) {
    for (const h of [0.47, 0.934]) k.rod(h > 0.7 ? brass : iron, [-W, h, end], [W, h, end], 0.025)
    for (const x of [-W + 0.114, 0, W - 0.114]) {
      k.tube(iron, x, 0.48, end, 0.03, 0.919)
      for (const h of [0.47, 0.934]) k.ball(brass, x, h, end, 0.046)
      k.tube(steel, x, 0.079, end, 0.07, 0.082)
    }
  }
  const span = W - 0.9,
    n = Math.floor((2 * span) / 0.042)
  k.box(coal, 0, 0.035, -2.139, 2 * span, 0.013, 2.66)
  for (let i = 0; i <= n; i++) k.box(steel, ((2 * i) / n - 1) * span, 0.049, -2.139, 0.016, 0.014, 2.66)
  for (let j = 0; j <= 16; j++) k.box(iron, 0, 0.045, -3.44 + j * 0.163, 2 * span, 0.014, 0.014)
  for (const z of [-3.454, -2.126, -0.828]) k.box(steel, 0, 0.052, z, 2 * span, 0.019, 0.049)
}

export function workshop(c: Room, k: Craft, block: (x: number, z: number, w: number, d: number) => void) {
  const W = c.w / 2 - 0.065,
    title = c.title
  const casing = c.kind === 'casing'
  const service = casing || /Wellentunnel|Rohrtunnel|Heizergang|Heizertunnel|Maschinenzugang/.test(title)
  const wood = /Schreinerei/.test(title)
  k.box(wood ? '10/2/3' : '15/3/4', 0, 0.024, -2.291, W * 2, 0.009, 4.411)
  if (casing) inspection(k, c, W, block)
  const ribs = [-4.128, -2.601, -1.062]
  for (const z of ribs) k.box(iron, 0, 2.385, z, 2 * W - 0.1, 0.103, 0.104)
  for (const s of sides) {
    k.box(0x617675, s * (W - 0.019), 0.48, -2.306, 0.049, 0.947, 4.378)
    k.box(iron, s * (W - 0.046), 0.955, -2.306, 0.019, 0.028, 4.378)
    const x = s * (W - 0.453)
    block(x, -2.643, 0.871, 3.619)
    for (const z of ribs) {
      k.box(steel, s * (W - 0.058), 1.28, z, 0.095, 2.449, 0.099)
      for (let i = 0; i < 13; i++)
        k.tube(iron, s * (W - 0.114), 0.216 + i * 0.18, z, 0.015, 0.023, 1, 6, 0, 0, half)
    }
    if (service)
      pipework(
        k,
        x,
        s,
        casing ? s === c.side : title.includes('Wellentunnel') && s === (title.includes('Backbord') ? -1 : 1),
      )
    else if (
      /Schreinerei|Werkzeug|Ersatzteile|Maschinenwerkstatt|Lampenraum/.test(title) &&
      (s > 0 || !title.includes('Maschinen'))
    )
      bench(k, x, s, wood, title === 'Lampenraum')
    else if (
      /Schaltraum|Akkumulatoren/.test(title) ||
      (c.kind === 'electric' && s === 1 && title !== 'Lüfterraum')
    ) {
      for (const z of [-3.646, -2.61, -1.578]) panel(k, x + s * 0.291, z, s, title === 'Akkumulatoren')
    } else if (/Winde|Anker|Verhol|Festmach/.test(title)) {
      for (const z of [-3.598, -1.786]) {
        k.tube(iron, x, 0.393, z, 0.371, 0.694)
        k.tube(steel, x, 0.946, z, 0.282, 0.649, 0.87)
        for (let i = 0; i < 11; i++) k.ring(0x93704a, x, 0.717 + i * 0.044, z, 0.28, 0.026, half)
        k.tube(iron, x, 1.271, z, 0.338, 0.096)
      }
    } else if (/Rudermaschine|Lenzpumpen|Pumpenraum/.test(title)) {
      for (let i = 0; i < 3; i++) {
        const z = -3.638 + i * 1.007
        k.tube(iron, x, 0.298, z, 0.359, 0.537)
        k.tube(copper, x, 0.816, z, 0.061, 0.77)
        k.tube(iron, x, 1.518, z, 0.265, 0.754)
        for (const h of [1.154, 1.879]) k.tube(steel, x, h, z, 0.309, 0.076)
        k.tube(brass, x, 2.217, z, 0.071, 0.664)
        k.tube(iron, x, 2.512, z, 0.117, 0.063)
        gauge(k, x, 1.563, z + 0.274)
      }
    } else for (const z of [-3.501, -1.721]) motor(k, x, z, 0.334, s, title === 'Lüfterraum')
  }
}
