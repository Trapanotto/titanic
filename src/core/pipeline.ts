import * as T from 'three'
import type { Quality } from './quality.ts'

/** Draws the frame. Compact and Balanced render straight to the canvas. */
export class Pipeline {
  private r: T.WebGLRenderer
  private scale = 1
  q: Quality
  constructor(r: T.WebGLRenderer, q: Quality) { this.r = r; this.q = q; this.resize(1) }
  resize(scale: number) {
    this.scale = scale
    this.r.setPixelRatio(Math.min(devicePixelRatio || 1, this.q.dpr) * this.scale)
    this.r.setSize(innerWidth, innerHeight, false)
  }
  /** Drop the most expensive remaining effect. Returns false when nothing is left. */
  shed() { return false }
  render(scene: T.Scene, cam: T.PerspectiveCamera) { this.r.setRenderTarget(null); this.r.render(scene, cam) }
}
