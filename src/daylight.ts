import * as T from 'three'

// The reconstructed rooms have independent local coordinate systems. Aim
// through their glazed side, keeping the shadow texels fixed to the building.
type Light = [x: number, y: number, z: number, radius: number, power: number]
const apertures: Record<string, Light> = {
  lounge: [79, 22, -42, 16, 19],
  writing: [33, 24, -86, 15, 17],
  veranda: [81, 24, -38, 16, 16],
  smoking: [81, 24, -38, 16, 14],
  bridge: [32, 31, -94, 18, 11],
  gym: [-84, 32, -41, 11, 13],
  library: [87, 23, -35, 15, 17],
  second: [87, 23, -35, 18, 15],
  dining: [81, 18, -44, 25, 20],
  reception: [-81, 18, 44, 17, 20],
  restaurant: [87, 20, -42, 24, 16],
  paris: [-87, 25, -37, 13, 15],
  stairs: [31, 89, 25, 12, 6.8],
  pool: [83, 24, -45, 10, 24],
}

export function windowSun(id: string, room: T.Group, sun: T.DirectionalLight, haze: number) {
  const key = apertures[id]
  if (!key || haze === 2) return 0
  const [x, y, z, radius, power] = key
  sun.target.position.copy(room.position)
  sun.position.set(x, y, z).applyQuaternion(room.quaternion).add(sun.target.position)
  sun.intensity = power * (haze ? 0.34 : 1)
  sun.color.set(0xffd398)
  sun.castShadow = true
  return radius
}
