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
  private stable = 0
  private retry = 8000
  private probe = 0
  private beat = 1
  private last = 0
  private gaps = 0
  // A deliberately skipped picture is neither a slow nor a fast sample.
  idle(now: number) {
    this.last = now
  }
  // `beat` is how much longer than a sixtieth of a second a picture may take,
  // because the visitor asked for fewer of them.
  update(now: number, enabled: boolean, beat = 1) {
    const dt = now - this.last
    this.last = now
    // A sample window must only contain intervals with the same target.
    const changed = this.beat !== beat
    this.beat = beat
    // One long gap is a hitch, or a page that was out of sight. Several in a row
    // are a device that takes this long over every picture.
    this.gaps = dt > 250 && dt < 3000 ? this.gaps + 1 : 0
    if (changed || !enabled || (dt > 250 && this.gaps < 4) || dt <= 0) {
      this.real = this.samples = this.elapsed = this.slow = this.spare = 0
      // A hitch neither proves nor disproves anything about the device.
      this.stable = 0
      if (changed) this.gaps = this.strain = this.probe = 0
      if (!enabled) {
        this.level = this.strain = this.gaps = this.probe = 0
        this.retry = 8000
      }
      return this.level
    }
    this.samples++
    this.elapsed += Math.min(dt, 50 * beat)
    this.real += dt
    if (dt > 19 * beat) this.slow++
    if ((this.elapsed >= 480 && this.samples >= 12) || (this.real >= 1200 && this.samples >= 4)) {
      const ms = this.elapsed / this.samples
      this.strain =
        this.level === 2 && ms > 25 * beat
          ? this.strain + this.real
          : Math.max(0, this.strain - 2 * this.elapsed)
      this.overtaxed ||= this.strain >= 8000
      // At 75 or 144 Hz a perfect 60 fps stream alternates shorter and
      // longer intervals. Allow small variations in the window average.
      const late = ms > 17.45 * beat || (ms > 17.2 * beat && this.slow > this.samples * 0.19)
      if (late) {
        if (this.probe > 0) this.retry = Math.min(64000, this.retry * 2)
        this.probe = this.stable = this.spare = 0
        this.level = Math.min(2, this.level + 1)
      } else {
        if (this.probe > 0 && (this.probe -= this.elapsed) <= 0) this.retry = 8000
        // A capped stream can never beat its target. Try restoring one
        // step after a steady stretch, backing off if it immediately fails.
        this.stable = ms <= 17.2 * beat ? this.stable + this.elapsed : 0
        this.spare = ms < 13.5 * beat && this.slow <= 1 ? this.spare + 1 : 0
        if (this.level && (this.spare >= 5 || this.stable >= this.retry)) {
          this.level--
          this.probe = 2000
          this.spare = this.stable = 0
        }
      }
      this.real = this.elapsed = this.samples = this.slow = 0
    }
    return this.level
  }
}
