import { place } from './catalog.ts'
import type { Frame } from './aDoors.ts'
export const scotlandLanding = { x: 0, z: -7.264, yaw: 0 }
export const thirdDeckAt = (p: { x: number; z: number }) =>
  Math.abs(p.x) < 3.048 && p.z < -3.81 && p.z > -7.71 ? 5 : 6
export function thirdDoor(deck: number): Frame {
  return deck === 5 ? scotlandLanding : { x: 0, z: place('third').length / 2 - 0.376, yaw: Math.PI }
}
export const lobbyDepth = 10.78
export const lobbyDoor = place('restaurant').length / 2 + lobbyDepth
export const portBay = 4.08
export const cafeWindow = [-6.48, -2.67, 2.67, 6.48]
