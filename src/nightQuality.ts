import { sceneRatio } from './renderLimits.ts'
import { Pace } from './sharpness.ts'
import { FrameBudget } from './frameBudget.ts'

export type NightMode = 'auto' | 'eco' | 'sharp'
export function nightMode(raw: unknown): NightMode {
  return raw === 'eco' || raw === 'sharp' ? raw : 'auto'
}

export function nightRatio(
  dpr: number,
  mode: NightMode,
  level: number,
  width = 1,
  height = 1,
  mobile = false,
) {
  const full = Math.min(1.6, dpr)
  if (mode === 'sharp') return full
  if (mode === 'eco') return Math.min(1, full * 0.82, Math.sqrt(921600 / Math.max(1, width * height)))
  return sceneRatio(full, width, height, mobile, level)
}

export class NightQuality {
  private budget = new FrameBudget()
  private pace = new Pace()
  private readonly modest: boolean
  constructor(modest = false) {
    this.modest = modest
  }
  // Desktop can spend sustained spare time on native resolution. A failed
  // trial doubles the wait, preventing repeated reallocations on borderline GPUs.
  private steady = 0
  private retry = 300
  private boosted = false
  private first = true
  private since = 0
  private frames = 0
  fps = 0
  get simpleSea() {
    return this.mode === 'eco' || (this.mode === 'auto' && this.level >= (this.modest ? 1 : 2))
  }
  ratio(dpr: number, width: number, height: number, mobile: boolean, photo: boolean) {
    const mode = photo ? 'sharp' : this.mode
    if (!mobile && (mode === 'sharp' || (mode === 'auto' && this.boosted)))
      return Math.min(dpr, 2, Math.sqrt(8294400 / Math.max(1, width * height)))
    return nightRatio(dpr, mode, this.level, width, height, mobile)
  }
  mode: NightMode = 'auto'
  level = 0
  resume(mode: NightMode) {
    if (mode !== this.mode) {
      this.budget = new FrameBudget()
      this.level = 0
      this.boosted = false
      this.retry = 300
    }
    this.mode = mode
    this.pace = new Pace()
    this.steady = 0
    this.first = true
    this.frames = this.fps = 0
  }
  present(now: number) {
    const rate = this.mode === 'eco' || (this.mode === 'auto' && this.modest) ? 30 : 60
    if (!this.pace.ready(now, rate)) return false
    if (this.mode === 'auto') {
      if (this.first) this.budget.idle(now)
      this.level = this.budget.update(now, true, 60 / rate)
      this.first = false
      if (this.level) {
        if (this.boosted) this.retry = Math.min(3600, this.retry * 2)
        this.steady = 0
        this.boosted = false
      } else if (!this.modest && !this.boosted && ++this.steady >= this.retry) {
        this.boosted = true
      }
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
