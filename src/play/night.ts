import type { Ctx } from '../core/world.ts'
/** The last night: a guided story of about seven minutes. */
export class Night {
  active = false
  start(_ctx: Ctx, _done: () => void) {}
  stop() {}
  update(_dt: number, _ctx: Ctx) {}
}
