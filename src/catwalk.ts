import { Craft, brass, dark, cream, half, pi, sides, light, clamp } from './craft.ts'
import { Floor, type Ladder } from './walk.ts'
import type { Walker } from './passages.ts'
import type { Action } from './pilot.ts'
import { enamel } from './yard.ts'

export function catwalks(k: Craft, f: Floor, W: number, L: number, engine: boolean, bank = 8.875, bias = 0) {
  const heights = engine ? [3.71, 6.081, 8.451, 10.821] : [3.67, 5.983]
  const rail = bank + 0.389,
    outer = W - (engine ? 0.688 : 0.142)
  for (const s of sides) {
    let below = f,
      low = 0
    for (const [i, y] of heights.entries()) {
      // Signed levels distinguish the two banks above the same engine room.
      const top = new Floor(1, 1)
      top.tier = s * (i + 1)
      top.region = [s > 0 ? rail : -outer, s > 0 ? outer : -rail, -L + 0.38 + bias, L - 0.38 + bias]
      top.height = () => y
      const z = (i % 2 === 0 ? 1 : -1) * (engine ? 3.137 : 1.663)
      const run = { x: (rail + 0.463) * s, z, side: s }
      below.ladders.push({ ...run, destination: top })
      top.ladders.push({ ...run, destination: below })
      top.spawn = { x: run.x, z, yaw: 0, pitch: -0.179 }
      // The ladder runs on the inboard face of the catwalk. Its opening
      // alternates between landings, preserving the entire length of the path.
      const inner = rail - 0.34
      for (const q of sides) {
        const u = z + q * 0.321
        k.tube(dark, s * inner, (low + y + 1.058) / 2, u, 0.034, y - low + 1.058)
        k.ball(brass, s * inner, y + 1.066, u, 0.047)
        k.rod(brass, [s * inner, y + 1.057, u], [s * rail, y + 1.057, u + q * 0.101], 0.031)
        for (const h of [low + 0.15, y - 0.143]) k.rod(dark, [s * inner, h, u], [s * rail, h, u], 0.028)
      }
      const count = Math.ceil((y - low) / 0.273)
      for (let j = 1; j <= count; j++) {
        const h = low + ((y - low) * j) / count
        k.rod(brass, [inner * s, h, z - 0.324], [inner * s, h, z + 0.324], 0.023, 12)
        k.rod(dark, [inner * s, h, z - 0.207], [inner * s, h, z + 0.207], 0.028, 12)
      }
      const w = W - rail
      k.box('24', s * (rail + w / 2), y - 0.091, bias, w, 0.182, 2 * L - 0.22)
      k.box(0x636467, s * rail, y - 0.085, bias, 0.073, 0.225, 2 * L - 0.22)
      for (let j = -L + bias + 0.32; j < L + bias - 0.28; j += 0.124)
        k.box(0x504f4a, (s * (W + rail - 0.404)) / 2, y + 0.006, j, w - 0.512, 0.019, 0.037)
      const end = L - 0.328 + bias,
        start = -L + 0.328 + bias
      const gap = Math.abs(z)
      const spans =
        i < heights.length - 1
          ? [
              [start, -gap - 0.414],
              [-gap + 0.414, gap - 0.414],
              [gap + 0.414, end],
            ]
          : [
              [start, z - 0.414],
              [z + 0.414, end],
            ]
      for (const [a, b] of spans) {
        for (const h of [0.28, 0.644, 1.056]) {
          const color = h === 1.056 ? brass : dark
          k.rod(color, [s * rail, y + h, a], [s * rail, y + h, b], 0.026)
          if (b === end || a === start) {
            const finish = b === end ? end : start
            k.rod(color, [s * rail, y + h, finish], [s * (W - 0.421), y + h, finish], 0.024)
          }
        }
        const n = Math.ceil((b - a) / 1.227)
        for (let j = 0; j <= n; j++) {
          const u = a + ((b - a) * j) / n
          k.tube(cream, s * rail, y + 0.544, u, 0.029, 1.079)
          k.ball(brass, s * rail, y + 1.061, u, 0.039)
        }
      }
      for (const u of [bias - L * 0.75, bias, bias + L * 0.75]) {
        k.box(dark, s * (W - (engine ? 0.621 : 0.067)), y + 1.436, u, 0.109, 0.41, 0.22)
        k.ball(light, s * (W - (engine ? 0.719 : 0.127)), y + 1.44, u, 0.062, 0.143, 0.068)
        for (const q of sides)
          k.box(brass, s * (W - (engine ? 0.739 : 0.147)), y + 1.44 + 0.126 * q, u, 0.123, 0.03, 0.179)
      }
      k.box(enamel('No. ' + (i + 1)), s * rail, y - 0.096, z, 0.079, 0.169, 0.436)
      below = top
      low = y
    }
  }
}
export function ladderAt(f: Floor, p: Walker): Action | undefined {
  for (const l of f.ladders) {
    const dx = l.side * p.x - Math.abs(l.x) + 0.803
    if (
      dx < 0 ||
      dx > 1.73 ||
      Math.abs(l.z - p.z) > 0.69 ||
      l.side * Math.sin(p.yaw) < (l.label ? 0.85 : 0.536)
    )
      continue
    const up = Math.abs(l.destination.tier) > Math.abs(f.tier)
    return {
      kind: 'ladder',
      ladder: l,
      label: l.label ?? (up ? 'Leiter hinaufsteigen' : 'Leiter hinabsteigen'),
      near: !l.label && dx < 0.859 && Math.abs(l.z - p.z) < 0.41,
    }
  }
}
export function climb(f: Floor, ladder: Ladder, from: Walker) {
  const { destination, x, z, side, other = x } = ladder
  const y0 = f.height(x, z),
    y1 = destination.height(x, z)
  let phase = 0
  const ease = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t))
  const angle = half * side
  const diff = Math.atan2(Math.sin(angle - from.yaw), Math.cos(angle - from.yaw))
  return (p: Walker, dt: number) => {
    phase = clamp(phase + dt / (0.59 + Math.abs(y1 - y0) * (other === x ? 0.407 : 0.33)))
    const align = ease(phase / 0.187)
    const lift = ease((phase - 0.193) / 0.61)
    const settle = ease((phase - 0.811) / 0.189)
    const step = x + (other - x) * lift - side * 0.578
    p.x = from.x + (step - from.x) * align + (other - step) * settle
    p.z = from.z + (z - from.z) * align + 0.016 * Math.sin(phase * 48) * Math.sin(phase * Math.PI)
    p.yaw =
      from.yaw + align * diff + settle * (other === x ? side * (z > 0 ? -1 : 1) * half : other < x ? pi : 0)
    p.pitch = from.pitch * (1 - align) + align * (1 - settle) * (y1 > y0 ? 0.477 : -0.671) - settle * 0.154
    return { height: y0 + lift * (y1 - y0), floor: phase === 1 ? destination : undefined }
  }
}
