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
  private real = 0
  private elapsed = 0
  private slow = 0
  private spare = 0
  private last = 0
  private gaps = 0
  // `beat` is how much longer than a sixtieth of a second a picture may take,
  // because the visitor asked for fewer of them.
  update(now: number, enabled: boolean, beat = 1) {
    const dt = now - this.last
    this.last = now
    // One long gap is a hitch, or a page that was out of sight. Several in a row
    // are a device that takes this long over every picture.
    this.gaps = dt > 250 && dt < 3000 ? this.gaps + 1 : 0
    if (!enabled || (dt > 250 && this.gaps < 4) || dt <= 0) {
      this.real = this.samples = this.elapsed = this.slow = this.spare = 0
      // A hitch neither proves nor disproves anything about the device.
      if (!enabled) this.level = this.strain = this.gaps = 0
      return this.level
    }
    this.samples++
    this.elapsed += Math.min(dt, 50 * beat)
    this.real += dt
    if (dt > 19 * beat) this.slow++
    if ((this.elapsed >= 480 && this.samples >= 12) || (this.real >= 1200 && this.samples >= 4)) {
      const ms = this.elapsed / this.samples
      this.strain =
        this.level === 2 && ms > 25 * beat ? this.strain + this.real : Math.max(0, this.strain - 2 * this.elapsed)
      this.overtaxed ||= this.strain >= 8000
      if (ms > 17.45 * beat || (ms > 16.75 * beat && this.slow > this.samples * 0.19)) {
        this.level = Math.min(2, this.level + 1)
        this.spare = 0
      } else if (ms < 13.5 * beat && this.slow <= 1) {
        if (++this.spare >= 5) {
          this.level = Math.max(0, this.level - 1)
          this.spare = 0
        }
      } else this.spare = 0
      this.real = this.elapsed = this.samples = this.slow = 0
    }
    return this.level
  }
}
