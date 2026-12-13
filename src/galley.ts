import * as T from 'three'
import { Craft, brass, cream, dark, half, sides, rng, type Finish } from './craft.ts'
import { metal, zinc, soft, oak, slate, crate, painted, dunnage } from './storeFittings.ts'
import { milk, shelf, cask } from './storeGoods.ts'
import { enamel } from './yard.ts'
import type { Room } from './manifest.ts'

const copper = new T.MeshStandardMaterial({ color: 0xcb7846, metalness: 0.7, roughness: 0.274 })
const pearl = new T.MeshStandardMaterial({ color: 0xf4f3df, roughness: 0.214 })
const silver = new T.MeshStandardMaterial({ color: 0xe4e4dc, metalness: 0.81, roughness: 0.179 })
const powder = 0xfff4d3,
  crust = 0xa95d29,
  grain = 0xd89d4d
const glass = new T.MeshStandardMaterial({
  color: 0xabbcc6,
  metalness: 0.43,
  roughness: 0.164,
  transparent: true,
  depthWrite: false,
  opacity: 0.627,
})
const tap = new T.TorusGeometry(0.068, 0.011, 6, 12, Math.PI)
const goblet = new T.LatheGeometry(
  [
    [0, 0],
    [0.036, 0.002],
    [0.004, 0.011],
    [0.005, 0.064],
    [0.032, 0.083],
    [0.043, 0.112],
    [0.036, 0.153],
  ].map(([x, y]) => new T.Vector2(x, y)),
  10,
)
const shelfWidth = 3.228

function dishes(a: Craft, x: number, y: number, z: number, n: number) {
  for (let i = 0; i < n; i++) {
    a.tube(pearl, x, y + 0.011 + i * 0.017, z, 0.114, 0.022, 1.214, 16)
    a.tube(0x34436b, x, y + 0.021 + i * 0.017, z, 0.139, 0.004, 1, 16)
    a.tube(pearl, x, y + 0.024 + i * 0.017, z, 0.128, 0.005, 1, 16)
  }
}
function urn(a: Craft, x: number, y: number, mat: Finish, r = 0.115) {
  a.tube(mat, x, y + 0.201, 0, r, 0.28, 1.09)
  a.tube(mat, x, y + 0.04, 0, r * 0.84, 0.08, 0.65)
  a.tube(mat, x, y + 0.343, 0, r * 1.154, 0.026)
  a.tube(mat, x, y + 0.377, 0, r * 1.093, 0.059, 0.32)
  a.ball(dark, x, y + 0.423, 0, 0.026)
  for (const s of sides) a.ring(mat, x + r * s, y + 0.247, 0, 0.063, 0.011)
  a.rod(brass, [x, y + 0.117, 0.062], [x, y + 0.117, r + 0.06], 0.014)
  a.tube(brass, x, y + 0.118, r + 0.058, 0.014, 0.079)
  a.box(dark, x, y + 0.158, r + 0.058, 0.091, 0.017, 0.019)
}
function table(a: Craft, top: Finish) {
  a.box(top, 0, 0.913, 0, shelfWidth, 0.076, 0.693)
  for (const s of sides) {
    a.box(metal, 0, 0.835, s * 0.293, shelfWidth - 0.058, 0.106, 0.024)
    for (let i = -1; i <= 1; i++) {
      a.tube(metal, i * 1.546, 0.455, s * 0.29, 0.037, 0.87, 1, 10)
      a.tube(zinc, i * 1.546, 0.084, s * 0.29, 0.052, 0.128, 1, 10)
    }
  }
  a.box(oak, 0, 0.242, 0, shelfWidth - 0.064, 0.055, 0.619)
  for (let j = 0; j < 7; j++) a.box(zinc, -1.491 + j * 0.491, 0.814, 0.316, 0.028, 0.029, 0.012)
}
function cooktop(a: Craft, soup: boolean, roast: boolean) {
  a.box(dark, 0, 0.472, 0, 3.164, 0.898, 0.632)
  a.box(zinc, 0, 0.918, 0, 3.211, 0.067, 0.697)
  a.box(metal, 0, 0.964, 0, 3.19, 0.025, 0.68)
  for (let j = 0; j < 4; j++) {
    const x = (j - 1.5) * 0.781
    for (let h = 0; h < 2; h++) {
      a.box(metal, x, 0.272 + h * 0.398, 0.339, 0.706, 0.35, 0.051)
      a.box(dark, x, 0.272 + h * 0.398, 0.373, 0.609, 0.261, 0.021)
      a.rod(brass, [x - 0.201, 0.358 + h * 0.398, 0.416], [x + 0.201, 0.358 + h * 0.398, 0.416], 0.018)
      for (const s of sides) {
        a.box(zinc, x + s * 0.196, 0.358 + h * 0.398, 0.392, 0.026, 0.054, 0.063)
        a.tube(brass, x + 0.318 * s, 0.272 + h * 0.398, 0.369, 0.013, 0.094)
      }
    }
    a.tube(dark, x, 0.989, 0, 0.276, 0.023)
    const r = soup ? 0.224 : 0.148 + 0.024 * j
    a.tube(j % 2 ? zinc : copper, x, 1.142, 0, r, 0.284, 1.048)
    a.ring(brass, x, 1.282, 0, r * 1.052, 0.009, half)
    if (j % 2 || roast) {
      a.tube(zinc, x, 1.297, 0, r * 1.08, 0.043, 0.457)
      a.ball(dark, x, 1.343, 0, 0.032)
    } else a.tube(0xa86431, x, 1.284, 0, r, 0.006)
    for (const s of sides) a.ring(metal, x + s * r, 1.204, 0, 0.057, 0.012)
    a.tube(brass, x, 0.847, 0.358, 0.034, 0.069, 1, 12, 0, half)
  }
  a.box(metal, 0, 2.136, 0, 3.291, 0.135, 0.755)
  a.box(zinc, 0, 2.209, 0, 3.229, 0.071, 0.693)
  for (let j = -1; j <= 1; j++) a.tube(metal, j * 1.042, 2.387, 0, 0.182, 0.294)
  for (let i = 0; i < 21; i++) a.box(dark, 0, 2.064, -0.327 + i * 0.033, 3.159, 0.011, 0.015)
}
function baking(a: Craft, pastry: boolean) {
  a.box(slate, 0, 1.021, 0, 3.116, 1.972, 0.649)
  for (let i = -1; i <= 1; i++)
    for (let j = 0; j < 3; j++) {
      const x = i * 0.996,
        y = 0.374 + j * 0.641
      a.box(zinc, x, y, 0.333, 0.921, 0.569, 0.056)
      a.box(dark, x, y, 0.371, 0.844, 0.478, 0.043)
      a.box(metal, x, y, 0.397, 0.789, 0.327, 0.013)
      a.rod(brass, [x - 0.311, y + 0.126, 0.467], [x + 0.311, y + 0.126, 0.467], 0.019)
      for (const s of sides) a.box(zinc, x + s * 0.293, y + 0.126, 0.423, 0.035, 0.049, 0.089)
      a.tube(brass, x, y - 0.046, 0.414, 0.049, 0.021, 1, 12, 0, half)
      for (let m = -2; m <= 2; m++) a.box(dark, x + m * 0.116, y - 0.134, 0.418, 0.072, 0.013, 0.008)
    }
  a.box(metal, 0, 2.013, 0, 3.251, 0.109, 0.729)
  a.box(enamel(pastry ? 'PASTRY' : 'BAKERY'), 0, 1.969, 0.412, 0.686, 0.113, 0.018)
}
function wash(a: Craft) {
  table(a, zinc)
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.987
    a.box(metal, x, 0.954, 0, 0.858, 0.009, 0.489)
    a.box(0x729092, x, 0.962, 0, 0.803, 0.01, 0.428)
    for (const s of sides) {
      a.box(silver, x + 0.409 * s, 0.972, 0, 0.029, 0.032, 0.442)
      a.box(silver, x, 0.972, 0.226 * s, 0.829, 0.032, 0.028)
      a.tube(brass, x + 0.104 * s, 1.018, -0.28, 0.02, 0.112)
      a.box(i === s ? 0x92302a : 0x294b61, x + 0.104 * s, 1.08, -0.28, 0.087, 0.018, 0.025)
    }
    a.tube(zinc, x, 1.101, -0.271, 0.017, 0.304)
    a.put(tap, silver, [x, 1.247, -0.203], [1, 1, 1], [0, half, 0])
    a.tube(silver, x, 1.206, -0.135, 0.014, 0.094)
    for (let j = 0; j < 4; j++) {
      a.tube(pearl, x - 0.229 + 0.097 * j, 1.066, 0, 0.123, 0.028, 1.108, 20, 0, 0, 1.264)
    }
  }
}
function rack(a: Craft, kind: string, count = 3) {
  for (let i = -2; i <= 2; i++) a.box(oak, i * 0.769, 1.236, -0.253, 0.046, 1.977, 0.071)
  for (let j = 0; j < count; j++) {
    const y = count === 3 ? 0.981 + 0.434 * j : 1.602 + 0.367 * j
    a.box(oak, 0, y, -0.087, 3.129, 0.042, 0.409)
    a.rod(brass, [-1.552, y + 0.082, 0.116], [1.552, y + 0.082, 0.116], 0.009)
    for (let i = -2; i <= 2; i++) a.box(zinc, i * 0.769, y + 0.054, 0.099, 0.016, 0.133, 0.026)
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * 0.332
      if (kind === 'silver') {
        a.put(goblet, silver, [x, y + 0.021, -0.081], [1.456, 1.461, 1.456])
        a.put(goblet, silver, [x + 0.129, y + 0.021, -0.081])
      } else if (kind === 'glass') {
        for (let m = 0; m < 3; m++)
          a.put(goblet, glass, [x + (m - 1) * 0.106, y + 0.021, -0.064], [1, 1.12 + 0.047 * m, 1])
      } else if (kind === 'can') {
        for (let m = -1; m <= 1; m++) {
          const u = x + 0.11 * m
          a.tube(zinc, u, y + 0.133, -0.077, 0.051, 0.216, 1, 10)
          a.tube(i % 2 ? 0xb44f32 : 0xb59760, u, y + 0.133, -0.077, 0.052, 0.172, 1, 10)
          a.box(cream, u, y + 0.145, -0.023, 0.068, 0.041, 0.004)
        }
      } else dishes(a, x, y + 0.027, -0.084, 4 + ((j + i) % 6))
    }
  }
}
function prep(a: Craft, title: string, seed: number) {
  const bread = /Back|Bäck|Kondit/.test(title),
    ice = title === 'Speiseeis',
    soup = title === 'Suppenküche',
    veg = /Gemüse|Kalte/.test(title)
  const fish = title === 'Fischküche',
    meat = /Metzger|Braten/.test(title),
    pastry = title === 'Konditorei'
  table(a, bread || ice ? '36' : oak)
  const r = rng(seed + 8)
  for (let j = 0; j < 4; j++) {
    const x = (j - 1.5) * 0.754
    a.box(metal, x, 0.962, 0, 0.704, 0.022, 0.509)
    if (ice) {
      a.tube(dunnage(), x, 1.157, 0, 0.206, 0.383, 1.136)
      for (const y of [1.017, 1.261]) a.tube(zinc, x, y, 0, 0.205 + (y - 1) * 0.083, 0.03)
      a.tube(zinc, x, 1.335, 0, 0.167, 0.136)
      a.box(metal, x, 1.427, 0, 0.495, 0.039, 0.049)
      a.tube(brass, x, 1.473, 0, 0.034, 0.071)
      a.box(zinc, x + 0.08, 1.523, 0, 0.18, 0.031, 0.031)
      a.tube(oak, x + 0.157, 1.592, 0, 0.024, 0.135)
    } else if (bread) {
      if (j === 3) {
        a.box('2', x, 0.993, 0, 0.675, 0.038, 0.484)
        a.rod(oak, [x - 0.308, 1.057, 0], [x + 0.308, 1.057, 0], 0.022)
        a.tube(grain, x, 1.076, 0, 0.066, 0.407, 1, 16, 0, 0, half)
      } else
        for (let i = 0; i < 6; i++) {
          const u = x + ((i % 3) - 1) * 0.222,
            z = (i < 3 ? -1 : 1) * 0.115
          if (pastry) {
            a.tube(crust, u, 1.009, z, 0.068, 0.071, 1.205)
            a.tube(powder, u, 1.047, z, 0.075, 0.016)
            a.put(soft, 0xa01e29, [u, 1.073, z], [0.026, 0.024, 0.026])
          } else {
            a.put(soft, j === 2 ? grain : crust, [u, 1.014, z], [0.092, 0.076, 0.099])
            for (let l = -1; l <= 1; l++)
              a.put(soft, grain, [u + l * 0.037, 1.087 - Math.abs(l) * 0.007, z], [0.008, 0.006, 0.033])
          }
        }
    } else if (soup || veg) {
      for (let m = 0; m < 15; m++) {
        const u = x + ((m % 5) - 2) * 0.122,
          z = (Math.floor(m / 5) - 1) * 0.141
        const c = [0x658649, 0xad3322, 0xb99963, 0xea923f][j]
        a.put(soft, c, [u, 1.025, z], [0.056, 0.051, 0.054])
        a.put(soft, 0x46723a, [u, 1.082, z], [0.033, 0.014, 0.014])
      }
    } else if (fish) {
      for (let l = -1; l <= 1; l++) {
        const z = 0.137 * l
        a.put(soft, zinc, [x, 1.033, z], [0.236, 0.056, 0.064])
        a.put(soft, 0x334d57, [x - 0.039, 1.061, z], [0.186, 0.039, 0.048])
        a.put(soft, dark, [x + 0.156, 1.069, z + 0.036], [0.011, 0.011, 0.011])
        a.tube(zinc, x - 0.242, 1.04, z, 0.073, 0.128, 0.281, 4, 0, 0, -half, 0.44)
      }
    } else if (meat) {
      a.put(soft, 0x95533b, [x, 1.088, 0], [0.292, 0.131, 0.157])
      for (let l = -2; l <= 2; l++)
        a.ring(powder, x + 0.077 * l, 1.083, 0, 0.131 - 0.013 * Math.abs(l), 0.006, 0, half)
    } else {
      a.tube(copper, x, 1.034, 0, 0.183, 0.124, 1.31)
      a.tube(0x99532a, x, 1.102, 0, 0.212, 0.014)
      for (let t = 0; t < 8; t++)
        a.put(soft, grain, [x + r() * 0.243 - 0.126, 1.111, r() * 0.198 - 0.093], [0.041, 0.023, 0.028])
    }
    a.tube(zinc, x, 0.381, 0, 0.151, 0.214, 1.051)
    a.tube(metal, x, 0.495, 0, 0.166, 0.024)
  }
  rack(a, 'china', 2)
}
function buffet(a: Craft, title: string, side: number) {
  const silverware = /Silber|silber/.test(title),
    drink = /Bar|Gläser|Getränke/.test(title)
  table(a, '36')
  if (side === 1) {
    rack(a, silverware ? 'silver' : drink ? 'glass' : 'china')
    for (let i = -1; i <= 1; i++)
      a.merge(crate(enamel(silverware ? 'SILVER' : 'W.S.L.', true)), i * 0.936, 0.278, 0)
    return
  }
  if (/Kaffee|Tee|Bar|büfett/.test(title)) {
    for (let i = -1; i <= 1; i++) urn(a, i * 0.776, 0.953, title === 'Kaffeeküche' ? copper : silver, 0.174)
    for (let j = -4; j <= 4; j++) {
      a.tube(pearl, j * 0.347, 1.013, 0.248, 0.048, 0.117, 1.163)
      a.ring(pearl, j * 0.347 + 0.059, 1.021, 0.248, 0.032, 0.006)
    }
  } else
    for (let i = -1; i <= 1; i++) {
      const x = i * 0.979
      if (!silverware) dishes(a, x, 0.957, -0.113, 7)
      else urn(a, x, 0.957, silver)
      a.box(0x184c43, x, 0.957, 0.177, 0.787, 0.011, 0.245)
      for (let j = -8; j <= 8; j++) {
        const u = x + j * 0.044
        a.box(silver, u, 0.973, 0.193, 0.009, 0.006, 0.145)
        a.put(soft, silver, [u, 0.974, 0.111], [0.017, 0.009, 0.029])
      }
    }
  rack(a, silverware ? 'silver' : drink ? 'glass' : 'china', 2)
}

function tile() {
  const t = painted(
    'galley tile',
    1024,
    576,
    (g) => {
      g.fillStyle = '#959687'
      g.fillRect(0, 0, 1024, 576)
      for (let i = 0; i < 16; i++)
        for (let j = 0; j < 9; j++) {
          const x = i * 64,
            y = j * 64
          g.fillStyle = j === 1 || j === 6 ? '#345049' : '#dedbcc'
          g.fillRect(x + 1, y + 1, 62, 62)
          g.fillStyle = '#ffffff55'
          g.fillRect(x + 1, y + 1, 62, 2)
          g.fillRect(x + 1, y + 1, 2, 62)
          g.fillStyle = '#4d534f55'
          g.fillRect(x + 1, y + 61, 62, 2)
        }
    },
    true,
  )
  t.roughness = 0.39
  return t
}
export function galley(c: Room, k: Craft, block: (x: number, z: number, w: number, d: number) => void) {
  const W = c.w * 0.5 - 0.065,
    title = c.title,
    seed = Number(c.key.split('-')[1]),
    reverse = seed % 2 === 0 ? -1 : 1
  const lining = tile()
  k.box(lining, 0, 1.27, -4.47, 2 * W, 2.54, 0.035)
  for (const sign of sides) {
    k.box(lining, sign * (W - 0.018), 1.27, -2.313, 0.04, 2.54, 4.394)
    k.box(slate, sign * (W - 0.046), 0.089, -2.313, 0.039, 0.138, 4.394)
    k.rod(metal, [sign * (W - 0.14), 2.392, -4.434], [sign * (W - 0.14), 2.392, -0.151], 0.028, 10)
    k.box(lining, sign * (W + 0.58) * 0.5, 1.27, -0.123, W - 0.58, 2.54, 0.043)
  }
  const dry = /Trocken|Konserven|Lebensmittel|Speisekammer|Mehl/.test(title)
  for (const s of sides) {
    const a = new Craft(),
      primary = s === reverse
    const x = s * (W - 0.412),
      z = -2.662
    if (/Spül/.test(title)) {
      if (primary) wash(a)
      else buffet(a, title, 1)
    } else if (/Wein|Obst|Kartoffeln|Butter|Getränke/.test(title)) {
      const goods = /Wein/.test(title)
        ? 4
        : /Getränke/.test(title)
          ? 5
          : /Obst/.test(title)
            ? 0
            : /Kartoffeln/.test(title)
              ? 1
              : primary
                ? 2
                : 3
      a.merge(shelf(goods, seed + (primary ? 1 : 0), 3), 0, 0.022)
    } else if (dry) {
      if (primary && title !== 'Mehlkammer') {
        table(a, '2')
        rack(a, 'can')
      } else {
        for (let i = -1; i <= 1; i++)
          for (let j = 0; j < 3; j++)
            a.merge(
              crate(enamel(title === 'Mehlkammer' ? 'FLOUR' : 'PROVISIONS', true)),
              0.946 * i,
              0.023 + 0.485 * j,
              0,
            )
      }
    } else if (c.kind === 'galley') {
      if (primary && /Back|Bäck|Kondit/.test(title)) baking(a, title === 'Konditorei')
      else if (primary && /Speiseeis|Kalte|Metzgerei|Gemüse|Fisch/.test(title)) wash(a)
      else if (primary) cooktop(a, /Suppen/.test(title), title === 'Bratenküche')
      else prep(a, title, seed)
    } else buffet(a, title, primary ? 1 : -1)
    a.shade(0, 0, 4.033, 1.371, 0.025)
    k.merge(a, x, 0, z, -s * half)
    block(x, z, 0.916, 3.332)
  }
  if (c.w > 5) {
    const a = new Craft()
    if (title === 'Weinkeller') {
      a.merge(cask(), -0.337, 0.023)
      a.merge(cask(), 0.337, 0.023)
    } else {
      a.box(oak, 0, 0.433, 0, 1.234, 0.828, 0.617)
      a.box('36', 0, 0.893, 0, 1.357, 0.106, 0.709)
      if (title === 'Butter und Käse') a.merge(milk(), -0.379, 0.946)
      else dishes(a, -0.346, 0.946, 0.034, 5)
      a.merge(crate(enamel('STORE', true)), 0.209, 0.947, 0, 0, 0.761)
    }
    k.merge(a, 0, 0, -3.977)
    block(0, -3.977, 1.381, 0.769)
  }
}
