import * as T from 'three'
import { Craft, brass, cream, dark, light, half, pi, sides, group, type Tick } from './craft.ts'
import { enamel } from './yard.ts'

function fleur(k: Craft, x: number, y: number, z: number) {
  for (let j = 0; j < 6; j++) {
    const u = Math.sin((j * pi) / 3),
      v = Math.cos((j * pi) / 3)
    k.rod(brass, [x, y, z], [x, y + 0.071 * u, z + 0.071 * v], 0.012, 6)
    k.ball(brass, x, y + 0.064 * u, z + 0.064 * v, 0.012, 0.015, 0.015)
  }
  k.ball(brass, x, y, z, 0.032)
}
export function carving(k: Craft, root: T.Group, ticks: Tick[]) {
  const timber = '20'
  for (const s of sides) {
    const x = 2.45 * s
    for (const z of [1.371, -1.934]) {
      const y = z > 0 ? 0 : 1.65
      for (const h of [0.06, 0.12, 0.26, 0.982, 1.057, 1.135]) {
        k.box(h === 0.12 || h === 1.057 ? brass : timber, x, y + h, z, 0.391, 0.044, 0.396)
      }
      k.box('22', x, y + 0.63, z + 0.181, 0.344, 0.645, 0.027)
    }
    for (let j = 0; j < 12; j++) {
      const z = 1.32 - j * 0.267,
        y = (j * 1.65) / 12 + 0.486
      for (const h of [0.071, 0.61]) {
        k.ring(dark, x, y + h - 0.233, z - 0.132, 0.094, 0.012, 0, half)
        k.ring(brass, x, y + h - 0.233, z - 0.132, 0.063, 0.009, 0, half)
      }
      fleur(k, x, y + 0.063, z - 0.132)
      k.rod(dark, [x, y - 0.203, z], [x, y + 0.298, z - 0.268], 0.013)
    }
    k.box('22/5/1', 4.944 * s, 3.672, -1.832, 0.106, 0.84, 6.6)
    k.box('22/5/1', 2.404 * s, 3.052, 4.224, 0.04, 0.42, 5.72)
    k.box('14/2/3', 4.36 * s, 3.057, 4.266, 3.78, 0.053, 5.52)
    if (s === 1)
      for (let j = 0; j < 11; j++) {
        const z = 1.303 - j * 0.292
        k.box(brass, 0, j * 0.15 + 0.17, z, 4.705, 0.012, 0.024)
        k.box(timber, 0, j * 0.15 + 0.083, z, 4.67, 0.088, 0.03)
        for (const d of [-1, 1]) k.ball(brass, d * 2.206, j * 0.15 + 0.083, z + 0.023, 0.021)
      }
    for (const z of [-3.84, 1.55, 5.47]) {
      const dx = s * 4.96
      for (let j = 0; j < 16; j++) {
        const a = (j * pi) / 8
        k.tube('0', dx + 0.221 * Math.cos(a), 1.857, z + 0.221 * Math.sin(a), 0.022, 2.44, 1, 8)
      }
      for (const h of [0.38, 0.48, 0.592, 2.822, 2.958]) {
        k.tube(h === 2.958 ? brass : timber, dx, h, z, 0.272, 0.063)
      }
    }
    for (let i = 0; i < 7; i++) {
      const y = 2.77 + 0.129 * i
      k.rod(brass, [s * 1.47, y, -4.901], [s * 1.568, y + 0.084, -4.874], 0.023)
      k.ball('0', s * 1.545, y + 0.056, -4.86, 0.057)
    }
  }
  k.box('22/6/1', 0, 4.939, -4.883, 9.34, 0.635, 0.209)
  k.box(timber, 0, 4.574, -4.827, 9.47, 0.086, 0.248)
  for (const r of [0.501, 0.541, 0.6]) k.ring(r === 0.6 ? timber : brass, 0, 3.398, -4.975, r, 0.024)
  // A raised clock face above the allegorical carving.
  const c = document.createElement('canvas')
  c.width = c.height = 768
  const ctx = c.getContext('2d')!
  ctx.translate(384, 384)
  ctx.fillStyle = '#eee3c7'
  ctx.beginPath()
  ctx.arc(0, 0, 384, 0, pi * 2)
  ctx.fill()
  ctx.strokeStyle = ctx.fillStyle = '#271c13'
  ctx.font = '66px Georgia'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const numerals = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
  for (let i = 0; i < 60; i++) {
    if (i % 5 === 0) ctx.fillText(numerals[i / 5], 0, -282)
    ctx.fillRect(-2, -364, 4, i % 5 === 0 ? 31 : 13)
    ctx.rotate(pi / 30)
  }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  const clock = group(root, 0, 3.398, -4.944)
  const face = new T.Mesh(new T.CircleGeometry(0.498, 80), new T.MeshStandardMaterial({ map }))
  face.userData.unique = face.userData.privateMap = true
  clock.add(face)
  const minute = group(clock),
    hour = group(clock),
    hands = new Craft()
  for (const [g, l] of [
    [minute, 0.388],
    [hour, 0.24],
  ] as const) {
    hands.rod(dark, [0, -0.061, 0.02], [0, l, 0.02], 0.015)
    hands.ring(dark, 0, l * 0.808, 0.021, 0.029, 0.009)
    hands.ball(brass, 0, 0, 0.026, 0.033)
    hands.bake(g)
  }
  ticks.push((t) => {
    minute.rotation.z = -(t / 3600 + 0.31) * 2 * pi
    hour.rotation.z = -(t / 43200 + 5.31 / 12) * 2 * pi
  })
}
export function details(k: Craft, id: string, W: number, L: number, H: number) {
  if (
    [
      'lounge',
      'reception',
      'dining',
      'writing',
      'restaurant',
      'second',
      'smoking',
      'stairs',
      'suite',
      'library',
      'bath',
    ].includes(id)
  ) {
    for (const s of sides) {
      for (const h of [0.74, H - 0.295]) {
        k.box('22/' + Math.ceil(L * 1.64) + '/.25', s * (W - 0.126), h, 0, 0.05, 0.16, L * 2)
        k.box('22/' + Math.ceil(W * 1.64) + '/.25', 0, h, s * (L - 0.126), W * 2, 0.16, 0.05)
      }
      for (let j = -L + 0.71; j < L; j += 1.47) k.box(brass, s * (W - 0.095), 0.485, j, 0.028, 0.478, 0.019)
    }
  }
  if (['lounge', 'reception', 'writing', 'library', 'smoking'].includes(id)) {
    for (const s of sides) {
      const x = s * (W - 1.093)
      for (const z of [-0.234 * L, 0.604 * L]) {
        k.tube(brass, x, 0.051, z, 0.303, 0.091, 0.69)
        k.tube(timberFinish, x, 0.814, z, 0.039, 1.588)
        for (const h of [0.3, 1.212, 1.41]) k.ball(brass, x, h, z, 0.078)
        k.tube(id === 'smoking' ? 0x986336 : 0xf2c288, x, 1.731, z, 0.346, 0.442, 0.57, 28)
        k.ring(brass, x, 1.516, z, 0.352, 0.019, half)
        k.ball(light, x, 1.527, z, 0.127)
        for (let j = 0; j < 32; j++) {
          const a = (j * pi) / 16
          k.tube(0xc59a5f, x + 0.34 * Math.sin(a), 1.467, z + 0.34 * Math.cos(a), 0.012, 0.095, 1, 6)
        }
      }
    }
  }
  if (id === 'engine' || id === 'boilers') {
    for (const s of sides) {
      for (const y of [3.7, 6.22, 8.79, 11.4]) {
        if (y + 0.88 > H) break
        k.box('24', s * (W - 1.07), y, 0, 2.11, 0.24, L * 2)
        for (const h of [0.36, 0.69, 1.06]) k.box(brass, s * (W - 2.1), y + h, 0, 0.041, 0.049, L * 2)
        for (let z = -L + 0.441; z < L; z += 1.28) k.tube(cream, s * (W - 2.1), y + 0.58, z, 0.026, 1.06)
      }
      for (let z = -L + 1.01; z < L; z += 2.19) {
        k.box('24', s * (W - 0.15), H * 0.5, z, 0.34, H, 0.21)
        for (const y of [1.85, 4.52, 7.118, 9.16]) {
          if (y > H - 0.48) break
          k.rod(brass, [s * (W - 0.416), y, z], [s * (W - 0.416), y, Math.min(L, z + 2.22)], 0.141)
          k.tube(dark, s * (W - 0.416), y, z, 0.206, 0.13, 1, 16, 0, half)
        }
      }
    }
    for (const s of sides)
      for (const y of [1, 2.7, 4.3, 5.83]) {
        k.box('24', 0, y, s * (L - 0.132), W * 2, 0.192, 0.184)
        for (let i = -9; i <= 9; i++) k.tube(dark, i * 0.832, y, s * (L - 0.236), 0.052, 0.097, 1, 6, 0, half)
      }
    k.box('16/1/2', 0, 1.211, -L + 0.221, 1.678, 2.34, 0.168)
    k.box(enamel(id === 'engine' ? 'ENGINE ROOM' : 'BOILER ROOM'), 0, 2.61, -L + 0.39, 1.35, 0.298, 0.098)
  }
}
const timberFinish = '20'
