export const distress = '...---...'
const unit = 0.24

export class LampSignal {
  code = ''
  mistake = false
  private elapsed = 0
  private held?: { id: number | 'keyboard'; start: number }
  press(id: number | 'keyboard', start: number) {
    if (this.held || this.ready) return false
    this.held = { id, start }
    return true
  }
  markAt(now: number) {
    if (!this.held) return
    return now - this.held.start >= 400 ? '-' : '.'
  }
  release(id: number | 'keyboard', now?: number) {
    if (this.held?.id !== id) return
    const mark = now === undefined ? undefined : this.markAt(now)
    this.held = undefined
    if (mark) this.enter(mark)
  }
  get ready() {
    return this.code === distress
  }
  enter(mark: '.' | '-') {
    if (this.ready || this.held) return
    this.mistake = mark !== distress[this.code.length]
    if (!this.mistake) this.code += mark
  }
  advance(dt: number) {
    if (this.ready) this.elapsed += dt
    let remaining = this.elapsed
    for (let i = 0; i < this.code.length && this.ready; i++) {
      const duration = distress[i] === '.' ? unit : 3 * unit
      if (remaining < duration + unit) return { index: i, lit: remaining < duration, done: false }
      remaining -= duration + unit
    }
    return { index: this.code.length, lit: false, done: this.ready }
  }
}
