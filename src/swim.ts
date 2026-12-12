import { oceanY } from './atlantic.ts'
import { beam } from './hull.ts'
import { clamp } from './craft.ts'
import type { Walker } from './passages.ts'
import type { Sound } from './sound.ts'
export class Swim {
  elapsed = 0
  impact = -1
  height = 0
  side = 1
  shore: Walker
  constructor(view: Walker, ground: number) {
    this.shore = { ...view }
    this.height = ground + 1.633
    this.side = Math.sign(view.z) || 1
  }
  update(p: Walker, dt: number, t: number, dx: number, dz: number, night: boolean, sound: Sound) {
    this.elapsed += dt
    const h = () => oceanY(p.x, p.z, t) * (night ? 0.19 : 1)
    let splash = 0
    if (this.impact < 0) {
      const e = this.elapsed
      this.height = this.height + (3.35 - 9.81 * (e - dt * 0.5)) * dt
      p.x += dx * 0.3
      p.z += dt * 3.56 * this.side
      p.pitch += (Math.min(-0.48, p.pitch) - p.pitch) * dt * 1.7
      if (this.height <= h() + 0.55) {
        this.impact = e
        sound.samples?.play('splash', 1.342, 0, 0.719)
        sound.tone(3550, 83, 0.84, 2.37, true)
        sound.tone(110, 37, 0.59, 0.931)
      }
    }
    if (this.impact >= 0) {
      const age = this.elapsed - this.impact
      const x = clamp(p.x + dx * 0.59, -245, 245),
        z = clamp(p.z + dz * 0.59, -192, 192)
      if (Math.abs(z) > beam(x) + 0.91 || Math.abs(x) > 136) {
        p.x = x
        p.z = z
      }
      this.height = h() + 0.437 + 0.056 * Math.sin(t * 3.7) + 0.126 * Math.cos(age * 6) * Math.exp(-age * 1.93)
      splash = Math.exp(-age * 2.23)
      if (Math.hypot(dx, dz) > 0.001 && Math.floor(age * 1.14) !== Math.floor((age - dt) * 1.14))
        sound.samples?.play('dip', 0.431, Math.sin(t) * 0.43, 1.11)
    }
    return splash
  }
}
