import type { Zone } from '../core/world.ts'
import { ROOM } from '../core/plan.ts'
export const dining: Zone = {
  id: 'dining', label: 'Speisesaal', bounds: [ROOM.dining], margin: 0, enclosed: true,
  *build(b) {
    const [x0, x1, y0, , z0, z1] = ROOM.dining
    b.lamp((x0 + x1) / 2, y0 + 2.5, 0, 1.5)
    b.use('matte', 0x9a6a3c).face([x0, y0, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1])
    b.floor(x0, x1, z0, z1, y0)
    b.spot('dining', (x0 + x1) / 2, y0, (z0 + z1) / 2, 0)
  },
}
