import { Craft, brass, half, pi, sides, rng } from './craft.ts'
import { metal, zinc, slate, soft, crate } from './storeFittings.ts'
import { enamel } from './yard.ts'

const red = 0x872a21,
  black = 0x242425
function flange(a: Craft, x: number, y: number, z: number, r: number) {
  a.tube(metal, x, y, z, r, 0.064, 1, 24, 0, half)
  a.ring(zinc, x, y, z + 0.031, r * 0.74, 0.009)
  for (let i = 0; i < 8; i++) {
    const angle = (i * pi) / 4
    a.tube(
      brass,
      x + Math.sin(angle) * 0.875 * r,
      y + Math.cos(angle) * 0.875 * r,
      z + 0.046,
      0.012,
      0.039,
      1,
      6,
      0,
      half,
    )
  }
}

function ventilator(a: Craft, x: number) {
  a.box(metal, x, 0.111, 0, 1.352, 0.222, 0.708)
  a.box(slate, x - 0.377, 1.568, -0.121, 0.544, 1.857, 0.448)
  for (const y of [1.632, 2.13, 2.426]) {
    a.box(zinc, x - 0.377, y, -0.121, 0.576, 0.054, 0.511)
    for (const s of sides) a.ball(brass, x - 0.377 + s * 0.227, y, 0.143, 0.014)
  }
  a.tube(slate, x, 0.96, -0.088, 0.664, 0.511, 1, 40, 0, half)
  a.tube(black, x, 0.96, 0.179, 0.539, 0.033, 1, 40, 0, half)
  a.ring(zinc, x, 0.96, 0.204, 0.561, 0.034)
  for (let i = 0; i < 12; i++) {
    const angle = (pi * i) / 6
    a.box(
      i % 2 ? metal : zinc,
      x + Math.sin(angle) * 0.322,
      0.96 + Math.cos(angle) * 0.322,
      0.219,
      0.148,
      0.391,
      0.025,
      0,
      0.198,
      -angle,
    )
    a.rod(
      metal,
      [x, 0.96, 0.331],
      [x + Math.sin(angle) * 0.546, 0.96 + Math.cos(angle) * 0.546, 0.331],
      0.009,
    )
  }
  for (let i = 1; i < 5; i++) a.ring(metal, x, 0.96, 0.329, 0.116 * i, 0.008)
  flange(a, x, 0.96, 0.333, 0.126)
}

function hoist(a: Craft) {
  for (const s of sides) {
    a.box(metal, s * 0.73, 1.219, 0, 0.116, 2.398, 0.646)
    a.tube(zinc, s * 0.737, 1.222, 0.344, 0.029, 2.41)
    a.box(black, s * 1.149, 1.228, -0.286, 0.694, 2.311, 0.131)
    for (let i = 0; i < 7; i++) a.box(metal, s * (0.87 + i * 0.094), 1.218, 0.11, 0.029, 2.291, 0.071)
  }
  a.box(black, 0, 1.189, -0.362, 1.341, 2.378, 0.048)
  a.box('2', 0, 0.169, 0, 1.388, 0.128, 0.61)
  a.merge(crate(enamel('PROVISIONS')), 0, 0.238, 0)
  a.box(metal, 0, 2.181, 0.107, 1.531, 0.217, 0.414)
  a.box(enamel('PROVISION HOIST'), 0, 2.179, 0.326, 1.12, 0.111, 0.036)
  for (const x of [-0.63, 0, 0.63]) a.box(metal, x, 1.097, 0.322, 0.033, 1.92, 0.057)
  for (let i = 0; i < 7; i++) {
    for (const s of sides)
      a.box(zinc, -0.54 + i * 0.18, 1.111, 0.292 + s * 0.019, 0.024, 1.847, 0.017, 0, 0, s * 0.094)
  }
  for (const s of sides) a.box(slate, 0, 1.107 + s * 0.939, 0.331, 1.296, 0.066, 0.058)
  a.box('20', 1.196, 1.246, 0.181, 0.265, 0.454, 0.144)
  for (const s of sides) {
    a.tube(brass, 1.196, 1.246 + 0.094 * s, 0.268, 0.07, 0.053, 1, 16, 0, half)
    a.tube(s < 0 ? red : slate, 1.196, 1.246 + 0.094 * s, 0.303, 0.048, 0.03, 1, 16, 0, half)
  }
}

function fuel(a: Craft, seed: number) {
  const random = rng(seed)
  a.box(metal, 0, 0.43, 0, 3.213, 0.86, 0.701)
  for (let j = 0; j < 8; j++) {
    a.box(slate, (j - 3.5) * 0.395, 0.442, 0.352, 0.384, 0.813, 0.038)
    for (const y of [0.151, 0.756]) a.tube(zinc, (j - 3.5) * 0.395, y, 0.377, 0.019, 0.027, 1, 6, 0, half)
  }
  for (let j = 0; j < 110; j++) {
    const x = (random() - 0.5) * 2.93,
      z = (random() - 0.5) * 0.481
    a.box(
      j % 2 ? black : 0x3a4143,
      x,
      0.856 + random() * 0.069,
      z,
      0.084 + random() * 0.113,
      0.143,
      0.139,
      random() * pi,
      0.72,
      random(),
    )
  }
  for (const s of sides) {
    a.rod('0', [s * 0.951, 1.076, 0.113], [s * 1.17, 1.893, -0.191], 0.031)
    a.box(metal, s * 0.951, 1.019, 0.13, 0.212, 0.25, 0.046, 0, -0.192, -s * 0.26)
    a.ring('1', s * 1.18, 1.946, -0.199, 0.068, 0.019)
  }
}

function racks(a: Craft, s: number) {
  for (const x of [-1.483, 0, 1.483])
    for (const z of [-0.311, 0.311]) a.box(metal, x, 1.043, z, 0.049, 2.09, 0.046)
  for (let i = 0; i < 3; i++) {
    const h = 0.131 + i * 0.641
    a.box('2', 0, h, 0, 3.011, 0.064, 0.671)
    for (let j = 0; j < 6; j++) {
      const x = (j - 2.5) * 0.48
      if ((i + j + s) % 3 === 0) {
        a.tube(slate, x, h + 0.34, 0, 0.131, 0.365, 1, 16)
        for (const d of sides) a.tube(brass, x, h + 0.34 + d * 0.166, 0, 0.161, 0.058, 1, 20)
        a.tube(black, x, h + 0.547, 0, 0.104, 0.014)
      } else {
        flange(a, x, h + 0.364, 0.124, 0.179)
        a.tube(slate, x, h + 0.364, 0, 0.137, 0.263, 1, 16, 0, half)
        a.tube(black, x, h + 0.364, 0.161, 0.091, 0.017, 1, 16, 0, half)
      }
    }
  }
}

export function gear(a: Craft, role: string, side: number) {
  if (role === 'fan') {
    for (const s of sides) ventilator(a, s * 0.76)
  } else if (role === 'tools') racks(a, side)
  else if (role === 'hoist' && side === 1) hoist(a)
  else if (role === 'coalbin') fuel(a, 91 + side)
  else return false
  return true
}

export function peeler(a: Craft) {
  a.tube(metal, -0.724, 1.032, 0, 0.229, 0.192, 1, 24)
  a.tube(zinc, -0.724, 1.289, 0, 0.253, 0.361, 1, 32)
  a.tube(black, -0.724, 1.473, 0, 0.222, 0.014, 1, 32)
  a.ring(brass, -0.724, 1.467, 0, 0.248, 0.017, half)
  a.box(slate, -0.724, 1.15, 0.26, 0.235, 0.169, 0.104)
  a.box(brass, -0.724, 1.217, 0.342, 0.201, 0.038, 0.044)
  a.tube(metal, -1.144, 1.148, -0.039, 0.121, 0.377)
  for (let i = 0; i < 7; i++) a.tube(zinc, -1.144, 1.038 + i * 0.038, -0.039, 0.134, 0.011)
  a.tube(brass, -0.974, 1.151, -0.044, 0.051, 0.415, 1, 12, 0, 0, half)
  a.merge(crate(enamel('POTATOES'), false), 0.725, 0.953, 0)
  const random = rng(548)
  for (let i = 0; i < 43; i++) {
    const drum = i % 3 === 0
    const x = (random() - 0.5) * (drum ? 0.237 : 0.685)
    const z = (random() - 0.5) * (drum ? 0.226 : 0.446)
    a.put(
      soft,
      i % 2 ? 0xc99550 : 0xb78242,
      [(drum ? -0.724 : 0.725) + x, (drum ? 1.495 : 1.338) + random() * 0.043, z],
      [0.078, 0.051, 0.046],
      [0, random() * pi, random() * 0.315],
    )
  }
}
