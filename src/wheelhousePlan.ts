import { place } from './catalog.ts'
import { layouts } from './manifest.ts'

// The two forward sliding doors are part of the bridge floor. The two
// after thresholds face different spaces on the officers' deck.
const aft = place('bridge').length / 2 + 3.135
export const wheelPort = { x: -3.53, z: aft, yaw: Math.PI }
export const wheelStarboard = { x: 3.53, z: aft, yaw: Math.PI }
export const navigationRoom = layouts[0].find((c) => c.title === 'Navigationszimmer')!
export const wheelGate = layouts[0].find((c) => c.target === 'bridge')!
export const navigationDoor = {
  x: navigationRoom.x + navigationRoom.w / 2 - 0.25,
  z: navigationRoom.z + 1.48,
  yaw: -Math.PI / 2,
}
