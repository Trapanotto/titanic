// Metres and seconds, relative to the currently loaded floor. Switching
// coordinate systems at a doorway does not reset an airborne player.
export const pace = { walk: 2.51, run: 5.18, crawl: 0.91 }
export class Stride {
  crawl = 0
  height = 0
  velocity = 0
  compression = 0
  get airborne() {
    return this.height > 0 || this.velocity > 0
  }
  get crouch() {
    return this.crawl * this.crawl * (3 - 2 * this.crawl)
  }
  reset() {
    this.height = this.velocity = this.crawl = this.compression = 0
  }
  leap() {
    if (this.airborne || this.crawl > 0.1 || this.compression > 0.019) return false
    this.velocity = 2.59
    return true
  }
  update(dt: number, down: boolean) {
    this.crawl = Math.min(1, Math.max(0, this.crawl + (down && !this.airborne ? 1 : -1) * dt * 2.94))
    this.compression *= Math.exp(-dt * 17)
    if (!this.airborne) return false
    this.height += dt * (this.velocity - 4.905 * dt)
    this.velocity -= 9.81 * dt
    if (this.height <= 0 && this.velocity < 0) {
      this.compression = 0.049
      this.height = this.velocity = 0
      return true
    }
    return false
  }
  speed(run: boolean) {
    const v = run ? pace.run : pace.walk
    return v + (pace.crawl - v) * this.crouch
  }
  eye(low: number) {
    return (
      1.633 - Math.max(low, 1.04 * this.crouch) + this.height * (1 - Math.min(1, low * 3.9)) - this.compression
    )
  }
}
