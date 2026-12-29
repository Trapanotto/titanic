import { FrameBudget } from './frameBudget.ts'

export type NightMode = 'auto' | 'eco' | 'sharp'
export function nightMode(raw: unknown): NightMode {
  return raw === 'eco' || raw === 'sharp' ? raw : 'auto'
}

export function nightRatio(dpr: number, mode: NightMode, level: number) {
  const full = Math.min(1.6, dpr)
  if (mode === 'sharp') return full
  if (mode === 'eco') return Math.min(1, full * 0.82)
  return full * (level === 0 ? 1 : level === 1 ? 0.83 : 0.69)
}

export class NightQuality {
  private budget = new FrameBudget()
  private next = 0
  private first = true
  private since = 0
  private frames = 0
  fps = 0
  get simpleSea() {
    return this.mode === 'eco' || (this.mode === 'auto' && this.level === 2)
  }
  mode: NightMode = 'auto'
  level = 0
  resume(mode: NightMode) {
    if (mode !== this.mode) {
      this.budget = new FrameBudget()
      this.level = 0
    }
    this.mode = mode
    this.next = 0
    this.first = true
    this.frames = this.fps = 0
  }
  present(now: number) {
    if (this.mode === 'eco') {
      // Carry fractional time on panels whose refresh rate isn't a multiple of 30.
      if (now + 0.5 < this.next) return false
      const interval = 1000 / 30
      this.next = (this.next && now - this.next < interval ? this.next : now) + interval
    } else if (this.mode === 'auto') {
      if (this.first) this.budget.idle(now)
      this.level = this.budget.update(now, true)
      this.first = false
    }
    if (!this.frames) this.since = now
    this.frames++
    const elapsed = now - this.since
    if (elapsed >= 1000) {
      this.fps = Math.round(((this.frames - 1) * 1000) / elapsed)
      this.since = now
      this.frames = 1
    }
    return true
  }
}
