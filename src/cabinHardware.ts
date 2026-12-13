import { Craft, brass, cream, dark, half, pi, sides } from './craft.ts'
import { cabinKit, turn } from './cabinKit.ts'

const bronze = 0x82542e,
  walnut = 0x4b2416
const rosette = turn(
  [
    [0.061, 0],
    [0.138, 0],
    [0.139, 0.006],
    [0.129, 0.014],
    [0.123, 0.024],
    [0.122, 0.077],
    [0.131, 0.081],
    [0.132, 0.091],
    [0.161, 0.104],
    [0.178, 0.107],
    [0.178, 0.117],
    [0.189, 0.119],
    [0.2, 0.133],
    [0.199, 0.141],
    [0.064, 0.141],
  ],
  36,
)
export function lampTrim(k: Craft, elegant: boolean) {
  k.merge(
    cabinKit('lamp-' + elegant, (m) => {
      m.put(rosette, brass, [0, 2.369, 0])
      m.tube(cream, 0, 2.518, 0, 0.228, 0.026, 1, 36)
      m.ring(bronze, 0, 2.475, 0, 0.168, 0.006, half)
      m.ring(brass, 0, 2.353, 0, 0.138, 0.009, half)
      for (let j = 0; j < 12; j++) {
        const a = (j * pi) / 6,
          u = Math.sin(a),
          v = Math.cos(a)
        m.tube(brass, 0.213 * u, 2.503, 0.213 * v, 0.006, 0.011, 1, 6)
        m.box(bronze, 0.123 * u, 2.414, 0.123 * v, 0.009, 0.042, 0.005, a)
        if (elegant) {
          m.box(brass, 0.151 * u, 2.328, 0.151 * v, 0.016, 0.037, 0.022, a)
          m.tube(bronze, 0.148 * u, 2.302, 0.148 * v, 0.007, 0.024, 1.381, 8)
        } else if (!(j % 2)) {
          m.rod(brass, [0.157 * u, 2.323, 0.157 * v], [0.149 * u, 2.231, 0.149 * v], 0.004)
          m.rod(brass, [0.149 * u, 2.231, 0.149 * v], [0.083 * u, 2.147, 0.083 * v], 0.004)
        }
      }
      if (!elegant) {
        m.ring(brass, 0, 2.231, 0, 0.149, 0.005, half)
        m.ring(brass, 0, 2.147, 0, 0.083, 0.004, half)
      }
    }),
    0,
    0,
    -2.15,
  )
}
export function scuttle(k: Craft) {
  k.merge(
    cabinKit('scuttle', (m) => {
      m.ring(0x44382b, 0, 0, 0.021, 0.264, 0.009)
      m.ring(brass, 0, 0, 0.027, 0.278, 0.014)
      m.ring(brass, 0, 0, 0.012, 0.318, 0.006)
      for (let i = 0; i < 12; i++) {
        const a = ((i + 0.5) * pi) / 6,
          x = 0.303 * Math.cos(a),
          y = 0.303 * Math.sin(a)
        m.tube(bronze, x, y, 0.014, 0.014, 0.01, 1, 12, 0, half)
        m.tube(brass, x, y, 0.023, 0.01, 0.011, 1, 6, 0, half)
      }
      for (const s of sides) {
        const x = s * 0.325
        m.box(brass, x, 0, 0.02, 0.086, 0.071, 0.029)
        m.tube(bronze, x, 0, 0.052, 0.016, 0.084, 1, 12, 0, half)
        m.tube(brass, x, 0, 0.078, 0.025, 0.023, 1, 12, 0, half)
        m.rod(brass, [x - 0.024, -0.041, 0.084], [x + 0.024, 0.041, 0.084], 0.008)
        for (const q of sides) m.tube(brass, x + q * 0.023, q * 0.044, 0.084, 0.014, 0.023, 1, 10, 0, half)
        m.box(brass, s * 0.051, -0.291, 0.024, 0.046, 0.051, 0.039)
        m.tube(brass, s * 0.053, -0.318, 0.046, 0.018, 0.049, 1, 12, 0, 0, half)
      }
      m.tube(bronze, 0, -0.318, 0.046, 0.012, 0.173, 1, 12, 0, 0, half)
    }),
    0,
    1.64,
    -4.421,
  )
}

function panel(k: Craft, x: number, y: number, width: number, height: number, front: number) {
  for (const q of sides) {
    k.box(walnut, x + (q * width) / 2, y, front, 0.024, height + 0.018, 0.012)
    k.box(walnut, x, y + (q * height) / 2, front, width - 0.014, 0.024, 0.012)
    k.box(0xb58351, x + q * (width / 2 - 0.014), y, front + 0.006, 0.004, height - 0.029, 0.007)
    k.box(0xb58351, x, y + q * (height / 2 - 0.014), front + 0.006, width - 0.022, 0.004, 0.007)
  }
}
export function wardrobe(k: Craft, x: number, z: number, s: number, mirror: boolean) {
  k.merge(
    cabinKit('wardrobe-' + s + mirror, (a) => {
      if (!mirror) {
        panel(a, 0, 1.469, 0.626, 0.747, 0.004)
        panel(a, 0, 0.648, 0.626, 0.699, 0.004)
        for (const q of sides) a.box(walnut, 0, 1.048 + q * 0.031, 0.004, 0.669, 0.011, 0.011)
      } else {
        panel(a, 0, 0.348, 0.62, 0.23, 0.007)
        for (const q of sides) a.box(brass, q * 0.348, 1.242, 0.048, 0.009, 1.278, 0.012)
      }
      const u = s * (mirror ? 0.368 : 0.278)
      for (const h of [0.36, 1.048, 1.734]) {
        a.box(bronze, -s * 0.391, h, 0.002, 0.084, 0.091, 0.011)
        for (const q of sides) {
          a.tube(brass, -s * 0.389, h + 0.028 * q, 0.012, 0.012, 0.052, 1, 12)
          a.tube(brass, -s * 0.36, h + 0.026 * q, 0.01, 0.004, 0.006, 1, 8, 0, half)
        }
        a.tube(brass, -s * 0.389, h, 0.012, 0.008, 0.179, 1, 10)
      }
      a.box(brass, u, 1.013, 0.01, mirror ? 0.04 : 0.055, 0.174, 0.01)
      a.tube(bronze, u, 1.044, 0.026, 0.023, 0.029, 1, 16, 0, half)
      a.tube(dark, u, 0.97, 0.018, 0.006, 0.007, 1, 12, 0, half)
      a.box(dark, u, 0.957, 0.018, 0.006, 0.019, 0.007)
      for (const h of [0.944, 1.086]) a.tube(bronze, u, h, 0.019, 0.004, 0.007, 1, 8, 0, half)
      a.box(walnut, 0, 1.981, -0.007, 0.909, 0.037, 0.028)
      a.box(bronze, 0, 1.988, 0.008, 0.906, 0.006, 0.007)
      a.box(walnut, 0, 0.093, 0, 0.894, 0.089, 0.025)
    }),
    x - s * 0.303,
    0,
    z,
    -s * half,
  )
}
export function deskTrim(k: Craft) {
  k.merge(
    cabinKit('bureau', (a) => {
      for (const s of sides) {
        const x = s * 0.631
        for (let j = 0; j < 3; j++) {
          const h = 0.165 + j * 0.213
          panel(a, x, h, 0.268, 0.137, 0.38)
          a.tube(brass, x, h, 0.382, 0.037, 0.011, 1, 16, 0, half)
          for (const q of sides) a.tube(bronze, x + 0.031 * q, h, 0.389, 0.003, 0.006, 1, 8, 0, half)
        }
        a.box(walnut, x, 0.049, 0.364, 0.365, 0.037, 0.058)
        a.box(bronze, x, 0.025, 0.368, 0.365, 0.009, 0.054)
        a.box(walnut, x, 0.729, 0.365, 0.361, 0.023, 0.035)
        for (const q of sides)
          a.rod(walnut, [x + 0.176 * q, 0.068, 0.346], [x + 0.176 * q, 0.71, 0.346], 0.013)
      }
      a.box(walnut, 0, 0.775, 0.371, 1.716, 0.061, 0.011)
      for (const q of sides) a.box(0xb58351, 0, 0.775 + 0.022 * q, 0.379, 1.71, 0.005, 0.006)
      for (let j = 0; j < 22; j++) {
        const t = (j * pi) / 11
        a.rod(
          0x466d53,
          [-0.63 + 0.182 * Math.cos(t), 1.114, 0.182 * Math.sin(t)],
          [-0.63 + 0.122 * Math.cos(t), 1.312, 0.122 * Math.sin(t)],
          0.0028,
          5,
        )
      }
      for (const h of [0.883, 0.903, 1.051, 1.074]) a.tube(brass, -0.63, h, 0, 0.033, 0.012, 1, 16)
      a.rod(brass, [-0.492, 1.125, 0.036], [-0.492, 0.971, 0.036], 0.0025, 5)
      a.tube(brass, -0.492, 0.961, 0.036, 0.006, 0.025, 1.74, 10)
    }),
    0,
    0,
    -4.03,
  )
}

export function sofaTrim(k: Craft, x: number, z: number, s: number) {
  k.merge(
    cabinKit('settee', (a) => {
      for (const q of sides) {
        a.box(walnut, 0, 0.103, q * 0.332, 1.735, 0.061, 0.027)
        a.box(bronze, 0, 0.507, q * 0.339, 1.718, 0.012, 0.007)
        a.box(walnut, 0, 0.442, q * 0.338, 1.734, 0.096, 0.013)
        for (let j = -6; j <= 6; j++) a.tube(brass, j * 0.123, 0.441, q * 0.347, 0.009, 0.012, 1, 8, 0, half)
        for (const d of sides) {
          a.tube(brass, d * 0.684, 0.094, q * 0.281, 0.034, 0.153, 1.271, 12)
          a.tube(walnut, d * 0.684, 0.146, q * 0.28, 0.046, 0.079, 1.33, 12)
        }
      }
      for (let j = -4; j <= 4; j++) {
        for (const y of [0.778, 0.953]) {
          const X = j * 0.159 + (y < 0.8 ? 0.043 : -0.043)
          a.tube(0x593425, X, y, -0.179, 0.017, 0.017, 1, 10, 0, half)
          a.tube(0xb68353, X, y, -0.171, 0.009, 0.004, 1, 10, 0, half)
        }
      }
      a.rod(0x73513c, [-0.752, 1.059, -0.185], [0.752, 1.059, -0.185], 0.006)
      a.rod(0x73513c, [-0.757, 0.658, 0.334], [0.757, 0.658, 0.334], 0.007)
    }),
    x,
    0,
    z,
    s * half,
  )
}
