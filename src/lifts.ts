import { Group } from 'three'
import { Craft, brass, cream, dark, half, pi, sides, light, clamp, group } from './craft.ts'
import { wellY, deckOnStairs, isFlight } from './landings.ts'
import { enamel } from './yard.ts'
import type { Walker } from './passages.ts'
import type { Floor } from './walk.ts'
import type { Sound } from './sound.ts'

const cars = [2.493, 4.267, 6.041]
export function liftAt(p: Walker, tier: number) {
  const deck = deckOnStairs(tier)
  if (isFlight(tier) || deck < 1 || deck > 5 || p.x > -4.39 || Math.sin(p.yaw) < 0.62) return
  const car = cars.findIndex((z) => Math.abs(z - p.z) < 0.872)
  if (car >= 0) return { kind: 'lift', label: 'Aufzug ' + (car + 1) + ' rufen', target: String(car) }
}

function grille(k: Craft) {
  for (const s of sides) {
    k.box('20', 0, 1.052, s * 0.618, 0.065, 2.1, 0.057)
    k.tube(brass, 0.057, 1.02, s * 0.607, 0.034, 2.023)
  }
  for (const y of [0.08, 0.77, 0.85, 1.936, 2.07])
    k.box(y === 0.77 ? brass : '20', 0, y, 0, 0.056, 0.054, 1.247)
  for (let i = -4; i <= 4; i++) {
    const z = i * 0.139
    k.tube(dark, 0.032, 1.023, z, 0.014, 2)
    k.ball(brass, 0.044, 0.875, z, 0.026)
    for (let j = 0; j < 3; j++) {
      const y = 1.064 + j * 0.325
      k.ring(brass, 0.042, y, z, 0.058, 0.011, 0, half)
      k.rod(dark, [0.034, y - 0.145, z - 0.065], [0.034, y + 0.145, z + 0.065], 0.009)
      k.rod(dark, [0.034, y + 0.145, z - 0.065], [0.034, y - 0.145, z + 0.065], 0.009)
    }
    k.box('22', 0, 0.413, z, 0.056, 0.582, 0.109)
  }
}
function cab(g: Group) {
  const k = new Craft()
  k.box('8/2/2', -0.91, -0.083, 0, 1.808, 0.177, 1.558)
  k.box('14', -0.91, 2.22, 0, 1.82, 0.145, 1.64)
  k.box('2', -1.784, 1.098, 0, 0.105, 2.211, 1.62)
  k.box('22', -1.708, 1.298, 0, 0.063, 1.13, 1.106)
  for (const s of sides) {
    k.box('2', -0.901, 1.095, s * 0.792, 1.79, 2.2, 0.088)
    for (let i = 0; i < 3; i++) {
      k.box('0', -0.326 - i * 0.567, 1.18, s * 0.731, 0.47, 1.658, 0.049)
      k.box('22', -0.326 - i * 0.567, 1.232, s * 0.696, 0.366, 1.298, 0.022)
    }
    for (const y of [0.094, 0.827, 1.967]) k.box('20', -0.895, y, s * 0.687, 1.789, 0.058, 0.125)
    k.rod(brass, [-0.144, 0.94, 0.563 * s], [-1.601, 0.94, 0.563 * s], 0.031, 14)
    k.tube(brass, -0.114, 1.104, s * 0.674, 0.059, 2.151, 1, 16)
    k.box(enamel('WHITE STAR'), -0.631, 1.663, s * 0.66, 0.653, 0.134, 0.051, s > 0 ? pi : 0)
  }
  k.rod(brass, [-1.568, 0.938, -0.562], [-1.568, 0.938, 0.562], 0.032)
  k.box(enamel('LIFT'), -1.646, 1.66, 0, 0.477, 0.144, 0.018, half)
  k.ball(light, -0.946, 2.096, 0, 0.217, 0.094, 0.217)
  k.box(brass, -0.057, 0.005, 0, 0.121, 0.023, 1.47)
  k.bake(g)
}
function install(root: Group, k: Craft, index: number) {
  const z = cars[index],
    x = -6.274
  const cabin = group(root, x, wellY(1 + 2 * index), z)
  cab(cabin)
  const gates: Group[] = []
  const pointers: Group[] = []
  const base = wellY(5),
    top = wellY(0)
  k.box(0x38291f, x - 1.91, (top + base) * 0.5, z, 0.129, top - base, 1.825)
  for (const s of sides) k.box(dark, x - 1.02, (top + base) * 0.5, z + 0.864 * s, 2.02, top - base, 0.047)
  for (let d = 1; d <= 5; d++) {
    const y = wellY(d),
      h = wellY(d - 1) - y
    const g = group(root, x, y, z - 0.643)
    const fold = new Craft()
    grille(fold)
    const door = group(g, 0, 0, 0.643)
    fold.bake(door)
    gates[d] = g
    k.box('2', x, y + h * 0.5 + 1.049, z, 0.203, h - 2.098, 1.786)
    k.box('0', x + 0.035, y + 2.152, z, 0.225, 0.104, 1.786)
    k.box(enamel('LIFT No. ' + (index + 1)), x + 0.197, y + 2.182, z, 0.652, 0.126, 0.028, half)
    for (const s of sides) {
      k.box('20', x, y + 1.087, z + s * 0.768, 0.209, 2.176, 0.246)
      k.tube(brass, x + 0.119, y + 1.066, z + s * 0.69, 0.028, 2.13)
      k.tube('0', x + 0.11, y + 1.067, z + s * 0.793, 0.07, 2.143)
      k.box('0', x + 0.123, y + 0.122, z + s * 0.777, 0.171, 0.24, 0.222)
    }
    const b = z + 0.723
    k.box(brass, x + 0.156, y + 1.297, b, 0.083, 0.294, 0.121)
    k.ball(cream, x + 0.218, y + 1.303, b, 0.041)
    k.tube(brass, x + 0.092, y + 2.376, z, 0.18, 0.127, 1, 32, 0, 0, half)
    k.tube(cream, x + 0.162, y + 2.376, z, 0.157, 0.019, 1, 32, 0, 0, half)
    for (let i = 0; i < 5; i++) {
      const a = (i - 2) * 0.734
      k.ball(dark, x + 0.184, y + 2.376 + 0.128 * Math.cos(a), z + 0.128 * Math.sin(a), 0.014)
    }
    const pointer = group(root, x + 0.189, y + 2.376, z)
    const needle = new Craft()
    needle.rod(dark, [0, -0.024, 0], [0, 0.133, 0], 0.011)
    needle.ball(brass, 0.009, 0, 0, 0.027)
    needle.bake(pointer)
    pointers.push(pointer)
  }
  function height(y: number) {
    cabin.position.y = y
    const d = (wellY(1) - y) / (wellY(1) - wellY(5))
    for (const p of pointers) p.rotation.x = (d - 0.5) * 2.936
  }
  height(cabin.position.y)
  return { z, cabin, gates, height }
}

export function lifts(root: Group, k: Craft) {
  const bank = cars.map((_, i) => install(root, k, i))
  return function journey(index: number, f: Floor, dest: number, from: Walker, audio: Sound) {
    const d = deckOnStairs(f.tier),
      car = bank[index]
    if (
      !f.well ||
      !car ||
      dest === d ||
      !(dest >= 1 && dest <= 5) ||
      liftAt(from, f.tier)?.target !== String(index)
    )
      return
    const finish = f.well.get(dest - 1)!
    const initial = car.cabin.position.y,
      a = wellY(d),
      b = wellY(dest)
    const pickup = 0.32 + Math.abs(initial - a) * 0.231
    const begin = pickup + 2.762
    const arrive = begin + 1.44 + Math.abs(a - b) * 0.41
    let time = 0
    const ease = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t))
    const da = Math.atan2(Math.sin(half - from.yaw), Math.cos(half - from.yaw))
    const gate = () => audio.samples?.play('door-02', 0.27, 0, 0.913, 0.03, 0.512)
    const chime = () => {
      audio.tone(869, 862, 0.081, 0.77)
      audio.tone(1304, 1299, 0.049, 0.61)
    }
    chime()
    return (p: Walker, dt: number) => {
      const was = time
      time += dt
      const crossed = (t: number) => was < t && time >= t
      const screen = (d: number, start: number, duration: number) => {
        const open = ease((time - start) / 0.589) - ease((time - start - duration) / 0.589)
        car.gates[d].scale.z = 1 - 0.945 * open
        if (crossed(start) || crossed(start + duration)) gate()
      }
      screen(d, pickup, 2.129)
      screen(dest, arrive, 1.817)
      if (crossed(begin)) {
        audio.samples?.play('engine', 0.162, 0, 1.27, 0.021, arrive - begin)
        audio.tone(42, 62, 0.05, 0.57)
      }
      if (crossed(arrive - 0.225)) chime()
      const rise = ease((time - begin) / (arrive - begin))
      car.height(initial + (a - initial) * ease(time / pickup) + (b - a) * rise)
      const align = ease(time / (pickup + 0.55)),
        enter = ease((time - pickup - 0.523) / 1.044),
        leave = ease((time - arrive - 0.544) / 1.15)
      p.x = from.x + (-5.4 - from.x) * align - 1.8 * enter + 1.946 * leave
      p.z = from.z + (car.z - from.z) * align
      p.yaw = from.yaw + da * align - pi * ease((time - pickup - 1.223) / 1.223)
      p.pitch = from.pitch * (1 - align) - 0.084 * align
      const done = time >= arrive + 2.431
      return { height: a + (b - a) * rise, floor: done ? finish : undefined }
    }
  }
}
