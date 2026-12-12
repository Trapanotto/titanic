import { Craft, dark, brass, sides, half, pi } from './craft.ts'
import { hangingLamp } from './yard.ts'

export function helm(k: Craft, x: number, y: number, z: number, r: number, finish: number | string = '0') {
  k.ring(finish, x, y, z, r, r * 0.068)
  k.ring(brass, x, y, z, r * 0.815, 0.014)
  for (let i = 0; i < 10; i++) {
    const a = (i * 2 * pi) / 10
    k.rod(finish, [x, y, z], [x + Math.sin(a) * r * 1.21, y + Math.cos(a) * r * 1.21, z], r * 0.042)
  }
  k.tube(brass, x, y, z, 0.176 * r, 0.134, 1, 22, 0, half)
}

export function overhead(k: Craft, H: number, W: number, L: number) {
  for (let j = -L + 1; j < L; j += 2.58) {
    k.box(dark, 0, H - 0.073, j, W * 2, 0.152, 0.1)
    k.tube(brass, 0, H - 0.17, j, 0.143, 0.143)
    hangingLamp(k, 0, H - 0.32, j)
  }
  for (const s of sides) k.box(0x675b49, W * s * 0.74, H - 0.225, 0, 0.1, 0.1, L * 2)
}
