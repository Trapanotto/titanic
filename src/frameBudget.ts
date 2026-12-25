// Presentation intervals include display quantisation (e.g. 13.9/20.8 ms
// on a 144 Hz panel). React to sustained pressure, not one missed present
// during loading, restoring a tab or grabbing the mouse.
export class FrameBudget {
  level = 0
  // Below forty pictures a second for some eight seconds, with everything already
  // reduced: this device needs the simple picture. Stays set.
  overtaxed = false
  private strain = 0
  private samples = 0
  private elapsed = 0
  private slow = 0
  private spare = 0
  private last = 0
  update(now: number, enabled: boolean) {
    const dt = now - this.last
    this.last = now
    if (!enabled || dt > 250 || dt <= 0) {
      this.samples = this.elapsed = this.slow = this.spare = 0
      // A hitch neither proves nor disproves anything about the device.
      if (!enabled) this.level = this.strain = 0
      return this.level
    }
    this.samples++
    this.elapsed += Math.min(dt, 50)
    if (dt > 19) this.slow++
    if (this.elapsed >= 480 && this.samples >= 12) {
      const ms = this.elapsed / this.samples
      this.strain =
        this.level === 2 && ms > 25 ? this.strain + this.elapsed : Math.max(0, this.strain - 2 * this.elapsed)
      this.overtaxed ||= this.strain >= 8000
      if (ms > 17.45 || (ms > 16.75 && this.slow > this.samples * 0.19)) {
        this.level = Math.min(2, this.level + 1)
        this.spare = 0
      } else if (ms < 13.5 && this.slow <= 1) {
        if (++this.spare >= 5) {
          this.level = Math.max(0, this.level - 1)
          this.spare = 0
        }
      } else this.spare = 0
      this.elapsed = this.samples = this.slow = 0
    }
    return this.level
  }
}
