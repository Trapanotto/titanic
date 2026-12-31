import type { Zone } from '../core/world.ts'
import { BOAT, DECK, HOUSE, halfBeam, STERN, BOW } from '../core/plan.ts'
export const deck: Zone = {
  id: 'deck', label: 'Bootsdeck', bounds: [], margin: 0, outdoors: true,
  *build(b) {
    b.chunk = 30
    b.use('paint', 0x15171a)
    for (const s of [1, -1]) {
      const rows = [-8, 0, 6, 12, 15].map(y => Array.from({ length: 60 }, (_, i) => { const x = STERN + (i / 59) * (BOW - STERN); return [x, y, s * halfBeam(x, y)] as const }))
      b.sheet(rows, s < 0)
    }
    yield
    b.use('matte', 0xc9a878).box(BOAT.x0, BOAT.x1, DECK.boat - 0.3, DECK.boat, -14, 14)
    b.floor(BOAT.x0, BOAT.x1, -13.6, 13.6, DECK.boat)
    b.use('paint', 0xf2efe6).box(-60, 60, DECK.boat, DECK.boat + 2.8, -HOUSE.half, HOUSE.half, { solid: true })
    b.spot('boat', 37, DECK.boat, 11, 0)
  },
}
