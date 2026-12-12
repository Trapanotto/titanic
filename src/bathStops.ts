import { bathRooms } from './baths.ts'
import { poolRooms } from './pool.ts'
import { layouts } from './manifest.ts'
import type { Mark } from './navigator.ts'

export type BathStop = Mark & { yaw: number; name: string; index: number }
const pool = layouts[6].find((c) => c.target === 'pool')!
const bath = layouts[6].find((c) => c.target === 'bath')!
// Each destination keeps the parent entrance for long-distance routing.
// On arrival, navigation continues to its own coordinates on the same floor.
export const bathStops: BathStop[] = [
  ...poolRooms.map((r) => ({
    ...r,
    id: 'pool',
    goal: pool,
    yaw: r.kind === 'changing' ? -Math.PI / 2 : Math.PI,
  })),
  ...bathRooms.map((r) => ({ ...r, id: 'bath', goal: bath })),
].map((r, index) => ({ ...r, index, precise: true, tier: 0, label: r.name }))

export function localBathTitle(id: string, p: { x: number; z: number }) {
  if (id !== 'pool' && id !== 'bath') return
  return bathStops.find((r) => r.id === id && Math.hypot(r.x - p.x, r.z - p.z) < (id === 'pool' ? 0.47 : 1.15))
    ?.name
}
