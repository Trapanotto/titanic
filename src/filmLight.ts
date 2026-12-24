import * as T from 'three'
import type { filmFrame } from './sequence.ts'
import { shadowSpan, snapShadow } from './stableShadow.ts'
import { finish, light } from './craft.ts'
import { filmTone } from './lens.ts'
import { flashAt } from './rockets.ts'
import { fadeAt } from './sequence.ts'

// The night was moonless. A film still needs form, so every shot has one cool,
// low key that stands in for starlight, usually from beside or behind the
// subject. The fill stays low enough for the ship's own lamps to carry.
type Key = [start: number, x: number, y: number, z: number, strength: number, fill: number, radius: number]
const keys: Key[] = [
  [0, -0.72, 0.42, 0.5, 0.92, 0.26, 150],
  [7, 0.35, 0.5, 0.8, 1.12, 0.25, 62],
  [11, 0.5, 0.46, 0.74, 1.12, 0.23, 74],
  [16, 0.62, 0.52, 0.6, 1.15, 0.26, 66],
  [21, 0.62, 0.36, -0.7, 1.05, 0.28, 150],
  [28, -0.5, 0.62, -0.6, 0.95, 0.3, 48],
  [35, -0.6, 0.4, 0.68, 1.1, 0.29, 150],
  [42, -0.35, 0.5, -0.8, 1.15, 0.29, 96],
  [48, -0.62, 0.4, -0.68, 1.15, 0.29, 130],
  // The lamps are out: a raking light on the torn end leaves the long side dark.
  [54.94, 0.9, 0.4, -0.2, 1.75, 0.1, 84],
  [61, 0.62, 0.42, 0.72, 2.1, 0.36, 120],
  [67, -0.92, 0.36, 0.12, 1.9, 0.34, 90],
]
// Four acts: a clear, calm night; the warmth of a ship that still works; the
// green cold of the water that takes it; and an almost colourless end.
type Tone = [start: number, shade: number[], shine: number[], chroma: number]
const tones: Tone[] = [
  [0, [1.0, 1.06, 1.08], [1.04, 1.02, 0.98], 0.9],
  [16, [1.08, 1.08, 1.03], [1.1, 1.03, 0.93], 0.86],
  [42, [0.94, 1.12, 1.06], [1.04, 1.04, 0.97], 0.78],
  [54.94, [0.95, 1.11, 1.06], [1.02, 1.04, 0.99], 0.72],
  [61, [0.98, 1.06, 1.08], [1, 1.02, 1.03], 0.62],
]
const direction = new T.Vector3(),
  white = new T.Color(0xf4f6ff)
let drawn = -1,
  scene = -1
export function filmLight(
  sun: T.DirectionalLight,
  fill: T.HemisphereLight,
  frame: ReturnType<typeof filmFrame>,
  t: number,
  shadows: boolean,
  interval = 0.02,
) {
  const [start, x, y, z, strength, ambient, radius] = keys.findLast((k) => k[0] <= t) ?? keys[0]
  direction.set(x, y, z).normalize()
  const [, shade, shine, chroma] = tones.findLast((k) => k[0] <= t) ?? tones[0]
  filmTone.shade.value.fromArray(shade)
  filmTone.shine.value.fromArray(shine)
  filmTone.chroma.value = chroma
  // Buff paint only glows while the ship's own lamps shine on it.
  filmTone.warm.value = chroma * 1.04 + (1.04 - chroma * 1.04) * frame.power
  filmTone.pale.value = fadeAt(60.9, 61, t)
  const [, , , ax, ay, az] = frame.lens
  // Follow the camera in whole shadow texels, so no edge crawls as it glides.
  sun.target.position.set(ax, ay, az)
  snapShadow(sun.target.position, direction, radius, sun.shadow.mapSize.x)
  sun.position.copy(sun.target.position).addScaledVector(direction, 110)
  // Without the lamps nothing warm is left to light the buff of the funnels. The
  // tone below takes the blue back out of the white paint.
  const bleak = start === 54.94
  sun.color.setHex(bleak ? 0x9db6f4 : 0xb4cdf5)
  // With the lamps gone the eye finds only the stars on the paint.
  const dark = start === 48 ? 1 - frame.power : 0
  sun.intensity = strength * (1 - 0.42 * dark)
  sun.castShadow = shadows
  // Stars cast none. What is left only seats one part on another.
  sun.shadow.intensity = start >= 61 ? 0.4 : 1
  // The probe of a moonless sky is nearly black. This lift is a choice of the
  // camera operator, not physics.
  fill.color.setHex(bleak ? 0x9db0dc : 0xb3c3da)
  fill.groundColor.setHex(0x434d5c)
  fill.intensity = ambient * 2.3 * (1 - 0.5 * dark)
  // A distress signal bursts: white paint and foam stand out for a moment.
  const flash = flashAt(t)
  if (flash) {
    fill.color.lerp(white, 0.75 * Math.min(1, flash * 2))
    // The burst itself is a lamp of its own, see spray.ts. Little is left for the sky.
    fill.intensity += 0.4 * flash
  }
  shadowSpan(sun, radius)
  // Ships and ice move slowly enough for their shadows to keep a lower rate
  // than the picture. A cut or a seek always draws a new one.
  if (start !== scene || t < drawn || t - drawn >= interval || !sun.shadow.map) {
    sun.shadow.needsUpdate = true
    drawn = t
    scene = start
  }
  lamps(frame.power, 0.4)
}

// Deck lamps and the glass dome are shared with the tour. Dim them with the
// ship's supply and hand them back unchanged.
const lampColor = light.color.clone()
export function lamps(power = 1, dome = 1) {
  light.color.copy(lampColor).multiplyScalar(power)
  const glass = finish('6/18/4') as T.MeshStandardMaterial
  glass.emissiveIntensity = power * dome
  glass.emissive.setRGB(1.5, dome < 1 ? 0.93 : 1.5, dome < 1 ? 0.46 : 1.5)
}
