/** 0 compact · 1 balanced · 2 high · 3 ultra */
export type Tier = 0 | 1 | 2 | 3
export interface Quality {
  tier: Tier
  /** Geometry detail multiplier for segment counts: 0.5, 0.75, 1, 1.4 */
  detail: number
  /** Edge length in px of GPU-baked material textures. */
  tex: number
  aniso: number
  /** Upper bound of the device pixel ratio and lower bound of the adaptive scale. */
  dpr: number
  minScale: number
  /** Physically based shading (false: Lambert). */
  pbr: boolean
  /** Shadow map edge, 0 = off. */
  shadow: number
  post: boolean
  ao: boolean
  /** Edge of the planar water reflection, 0 = off. */
  mirror: number
  msaa: number
}
const TABLE: Omit<Quality, 'tier'>[] = [
  { detail: 0.5, tex: 256, aniso: 2, dpr: 1.25, minScale: 0.5, pbr: false, shadow: 0, post: false, ao: false, mirror: 0, msaa: 0 },
  { detail: 0.75, tex: 512, aniso: 4, dpr: 1.6, minScale: 0.55, pbr: true, shadow: 1024, post: false, ao: false, mirror: 0, msaa: 0 },
  { detail: 1, tex: 1024, aniso: 8, dpr: 1.75, minScale: 0.6, pbr: true, shadow: 2048, post: true, ao: false, mirror: 512, msaa: 4 },
  { detail: 1.4, tex: 2048, aniso: 16, dpr: 2, minScale: 0.6, pbr: true, shadow: 4096, post: true, ao: true, mirror: 1024, msaa: 4 },
]
export const makeQuality = (tier: Tier): Quality => ({ tier, ...TABLE[tier] })
export const isTouch = () => matchMedia('(pointer:coarse)').matches

/** Classify a device from its GPU name and basic hardware hints. Pure, so it can be tested. */
export function classify(gpu: string, h: { touch: boolean; cores: number; memory: number }): Tier {
  const g = gpu.toLowerCase()
  if (/swiftshader|llvmpipe|software|basic render/.test(g)) return 0
  if (h.touch) {
    if (/adreno.*\b(4|5)\d\d\b|adreno.*\b6[01]\d\b|mali-[t4]|mali-g[35]\d\b|powervr|videocore|tegra/.test(g)) return 0
    if (h.memory <= 3 || h.cores <= 4) return /apple/.test(g) ? 1 : 0
    // Tablets with an M chip report the same name as phones; stay modest and let the user raise it.
    return 1
  }
  if (/rtx|radeon rx [6-9]\d{3}|rx 9\d{3}|arc\(?.*[ab]\d{3}|apple m\d+ (pro|max|ultra)/.test(g)) return 3
  if (/apple|gtx|radeon (rx|pro)|quadro/.test(g)) return 2
  if (/intel.*(hd|uhd) graphics|mali|adreno|videocore/.test(g)) return h.cores <= 4 ? 0 : 1
  if (h.memory <= 4 || h.cores <= 4) return 0
  return 1
}
export function detect(gl: WebGL2RenderingContext): Tier {
  const ext = gl.getExtension('WEBGL_debug_renderer_info')
  const gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? '')
  const n = navigator as Navigator & { deviceMemory?: number }
  return classify(gpu, { touch: isTouch(), cores: n.hardwareConcurrency || 4, memory: n.deviceMemory ?? 8 })
}

/**
 * Keeps the frame rate by adapting render resolution. When even the lowest scale is too slow,
 * `shed` is called to drop one costly feature.
 */
export class Governor {
  scale = 1
  private acc = 0
  private n = 0
  private good = 0
  private bad = 0
  private skip = 30
  /** Scale and frame time when the current descent began. */
  private top = 0
  private was = 0
  /** Frame time of a cap that no resolution can beat. */
  private held = 0
  /** Scale before the last climb, until it has proved itself, and the good windows before the next one. */
  private prev = 0
  private wait = 12
  private min: number
  private shed: () => void
  constructor(min: number, shed: () => void) { this.min = min; this.shed = shed }
  /** Ignore the next frames (loading, teleports). */
  pause(frames = 30) { this.skip = frames; this.acc = this.n = 0 }
  /** Returns true when the scale changed. */
  frame(ms: number) {
    if (this.skip > 0) { this.skip--; return false }
    if (ms > 250) return false
    this.acc += ms
    if (++this.n < 24) return false
    const avg = this.acc / this.n
    this.acc = this.n = 0
    if (this.held) {
      if (avg > this.held * 0.8 && avg < this.held * 1.15) return false
      this.held = 0
    }
    if (avg > 21) {
      this.good = 0
      if (this.prev) {
        // The climb failed: back at once, and longer until the next attempt.
        this.scale = this.prev; this.prev = 0; this.wait = Math.min(200, this.wait * 3); this.skip = 6
        return true
      }
      if (this.scale > this.min + 0.01) {
        if (!this.top) { this.top = this.scale; this.was = avg }
        this.scale = Math.max(this.min, this.scale * Math.max(0.72, Math.sqrt(17 / avg)))
        this.skip = 6
        return true
      }
      // Steady 30 Hz at every resolution: a cap (battery saver) or the processor, not the pixels.
      if (this.top && Math.abs(avg - 33.3) < 1 && Math.abs(this.was - 33.3) < 1) { this.scale = this.top; this.top = 0; this.held = avg; return true }
      if (avg > 26 && ++this.bad >= 3) { this.bad = 0; this.skip = 40; this.shed() }
    } else if (avg < 17.6 || Math.abs(avg - 20) < 0.4) {
      // Full speed, at 60 Hz and more or on a 50 Hz screen.
      this.bad = this.top = 0
      // Three good windows prove a climb.
      if (++this.good > 2 && this.prev) { this.prev = 0; this.wait = 12 }
      // Climb slowly: a jump back up that fails costs more than a slightly softer picture.
      if (this.scale < 1 && this.good >= this.wait) { this.good = 0; this.prev = this.scale; this.scale = Math.min(1, this.scale * 1.12); return true }
    }
    return false
  }
}
