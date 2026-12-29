import { Vector4 } from 'three'
import { clamp, type Night } from './night.ts'

// Each ripple keeps its contact point in ship coordinates as the deck tilts.
// Pack x, z, birth time and strength into a small reusable uniform array.
export class FootWake {
  readonly rings = Array.from({ length: 4 }, () => new Vector4(0, 0, -10, 0))
  private previous?: Night
  private step = 0
  private time = 0
  private minute = 0
  private latest = -10
  update(game: Night, t: number, walk: number, yaw: number) {
    const step = Math.floor(walk / Math.PI)
    const reset =
      this.previous !== game ||
      t < this.time ||
      game.minutes - this.minute > 1 ||
      game.minutes < this.minute ||
      game.aboard >= 0
    if (reset) {
      if (this.latest >= 0) for (const ring of this.rings) ring.w = 0
      this.latest = -10
    } else if (step > this.step) {
      const water = game.water
      if (water > 0.035) {
        const { x, z } = game.player
        const side = step % 2 ? 0.135 : -0.135
        const ahead = 0.21
        this.rings[step % this.rings.length].set(
          x + side * Math.cos(yaw) - ahead * Math.sin(yaw),
          z - side * Math.sin(yaw) - ahead * Math.cos(yaw),
          t,
          clamp((water - 0.035) / 0.19),
        )
        this.latest = t
      }
    }
    this.step = step
    this.previous = game
    this.time = t
    this.minute = game.minutes
    return t - this.latest < 1.65
  }
}
