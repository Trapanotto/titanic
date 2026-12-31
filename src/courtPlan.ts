export const squashExitZ = 8.06
export function squashEntrance(deck: number) {
  const upper = deck === 6
  return { x: upper ? 2.28 : -2.28, z: 7.16, yaw: 0, pitch: upper ? -0.18 : -0.04 }
}
