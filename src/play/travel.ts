import type { Ctx } from '../core/world.ts'
/** Fade to a named spot (lift rides, place list). */
export async function travel(ctx: Ctx, spot: string, between?: () => Promise<void> | void) {
  const { player, ui, world } = ctx
  player.freeze(true)
  await ui.fade(true)
  await between?.()
  player.place(world.spot(spot))
  world.cull(player.pos, ctx)
  await new Promise(r => setTimeout(r, 120))
  await ui.fade(false)
  player.freeze(false)
}
