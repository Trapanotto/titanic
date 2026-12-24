import * as T from 'three'
import { levels } from './catalog.ts'
import { lightSource } from './insidePane.ts'
import type { Room } from './manifest.ts'
import { snapShadow } from './stableShadow.ts'

// The reconstructed rooms have independent local coordinate systems. Aim
// through their glazed side, keeping the shadow texels fixed to the building.
type Light = [x: number, y: number, z: number, radius: number, power: number]
const apertures: Record<string, Light> = {
  lounge: [79, 22, -42, 16, 19],
  writing: [33, 24, -86, 15, 17],
  veranda: [81, 24, -38, 16, 13.5],
  smoking: [81, 24, -38, 16, 14],
  bridge: [32, 31, -94, 18, 11],
  gym: [-84, 32, -41, 11, 13],
  library: [87, 23, -35, 15, 17],
  second: [87, 23, -35, 18, 15],
  dining: [81, 18, -44, 25, 20],
  // Wide enough for the flight down to E deck. Beyond its shadow map the sun
  // would shine through every wall.
  reception: [-81, 18, 44, 24, 20],
  restaurant: [87, 20, -42, 24, 16],
  paris: [-87, 25, -37, 13, 15],
  stairs: [31, 89, 25, 12, 6.8],
  pool: [83, 24, -45, 10, 24],
  wireless: [-13, 86, 31, 5, 8],
  cabin: [-31, 33, -84, 5, 17],
  berths: [83, 23, -21, 14, 17],
  bath: [83, 28, -30, 15, 16],
  third: [83, 22, -37, 22, 19],
}

// Sea air holds less dust than a carpeted saloon. Two walls of windows would
// otherwise veil the company in front of them.
const dust: Record<string, number> = { veranda: 0.4 }

const lightDir = new T.Vector3()
// Direct sun is confined to glazed decks. Inboard A-deck rooms receive
// borrowed daylight through a short overhead shaft, below the deck above.
export function passageSun(
  sun: T.DirectionalLight,
  deck: number,
  p: { x: number; z: number },
  room: Room | undefined,
  haze: number,
) {
  if (haze === 2 || deck < 0 || deck >= 7) return 0
  const source = room && lightSource(room)
  const side = room?.side ?? (p.z < 0 ? -1 : 1)
  const target = sun.target.position
  sun.castShadow = true
  sun.userData.dust = 1
  sun.color.set(0xffd398)
  const strength = haze ? 0.34 : 1
  if (room && source === 'skylight') {
    target.set(room.x, levels[deck] + 1.38, room.z + room.dir * 3.285)
    sun.position.set(-0.263, 1.855, -0.215 * side).add(target)
    sun.intensity = strength * 8
    return 7
  }
  const radius = 19
  lightDir.set(-0.36, 0.343, side).normalize()
  target.set(p.x, levels[deck] + 1.4, side * 7.2)
  snapShadow(target, lightDir, radius, sun.shadow.mapSize.x)
  sun.position.copy(target).addScaledVector(lightDir, 100)
  sun.intensity = strength * (deck < 2 ? 12.7 : 16)
  return radius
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
  sun.userData.dust = dust[id] ?? 1
  return radius
}
