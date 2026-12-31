import * as T from 'three'
import type { Ctx } from '../core/world.ts'
import { shared } from '../core/materials.ts'

export type TimeOfDay = 'day' | 'dusk' | 'night'
/** Sky dome, sun or starlight, fog, exposure and the reflection environment. */
export class Sky {
  group = new T.Group()
  sun = new T.DirectionalLight(0xffffff, 3)
  hemi = new T.HemisphereLight(0xbfd8ff, 0x8a7f70, 1)
  time: TimeOfDay = 'dusk'
  private ctx!: Ctx
  init(ctx: Ctx) {
    this.ctx = ctx
    this.group.add(this.sun, this.sun.target, this.hemi)
    this.sun.position.set(80, 60, 60)
    ctx.scene.add(this.group)
    ctx.scene.background = new T.Color(0x8fb2cc)
    this.set('day')
  }
  set visible(_v: boolean) {}
  set(t: TimeOfDay) { this.time = t; shared.uPower.value = t === 'day' ? 0.35 : 1; void this.ctx }
  update(_dt: number, _ctx: Ctx) {}
}
