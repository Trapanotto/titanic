import * as T from 'three'
import { levels } from './catalog.ts'
import { lit, dayglass } from './craft.ts'
import { deskOffset, roomSide } from './fitout.ts'
import { lightSource } from './insidePane.ts'
import { depthScale, type Room } from './manifest.ts'
import { captainLink } from './captainDoors.ts'

// The same luminaires are used in the full-size corridor and in the local
// room viewed through a window. No light depends on the observer's distance.
export function cabinLight(root: T.Group, remote = false, off?: ReadonlySet<string>) {
  const sky = lit(root, 0, 0, 0, 0)
  const reading = lit(root, 0, 0, 0, 0)
  const sideLamp = lit(root, 0, 0, 0, 0, 1.74, 0xffc17d)
  const bounce = lit(root, 0, 0, 0, 0)
  const bulb = new T.SpotLight(0xffd3a1, 0, 3.48, 1.375, 0.53)
  root.add(bulb, bulb.target)
  bulb.castShadow = !remote
  bulb.shadow.mapSize.set(512, 512)
  bulb.shadow.camera.near = 0.072
  bulb.shadow.bias = -0.00021
  bulb.shadow.normalBias = 0.009
  bulb.shadow.radius = 1.8
  bulb.target.position.y = -1
  let previous: Room | undefined
  let powered = false
  return (c: Room | undefined, on: boolean, moving = false) => {
    // Anchor the shadow camera to the same fixture throughout both rooms.
    // Reuse the two reading lights for the other room's bulb and skylight.
    const adjoining = remote ? undefined : captainLink(c)
    if (adjoining) {
      c = adjoining.rooms[1]
      on = !off?.has(c.key)
    }
    // Allocate one spot map for the entire network, even across door swings.
    // Only draw the extra shadow pass while a furnished cabin is lit.
    bulb.shadow.autoUpdate = false
    if (!bulb.shadow.map || (on && (c !== previous || !powered || moving))) bulb.shadow.needsUpdate = true
    previous = c
    powered = on
    sideLamp.intensity = 0
    if (!c) {
      sky.intensity = bulb.intensity = reading.intensity = bounce.intensity = 0
      return
    }
    const x = remote ? 0 : c.x,
      y = remote ? 0 : levels[c.deck],
      z = remote ? 0 : c.z
    const dir = remote ? -1 : c.dir
    const day = !dayglass.uniforms.night.value
    sky.color.set(day ? 0xc6dfff : 0x789bda)
    if (c.area) {
      const gallery = c.area === 'gallery'
      const depth = Math.abs(c.z) + c.depth! / 2
      bulb.position.set(x, y + 2.12, c.side * depth)
      bulb.distance = 5
      bulb.intensity = !on ? 0 : c.depth! < 2.5 ? 1.55 : 5
      sky.position.set(x, y + 1.76, c.side * (gallery ? 13.45 : c.deck === 3 ? 13.015 : 9.11))
      sky.distance = 6
      sky.intensity = !day ? 0.09 : gallery ? 3.7 : c.deck === 3 ? 1.34 : 1.78
      reading.position.set(x + (gallery ? 4 : -0.93), y + 2.08, c.side * (depth - 0.67))
      bounce.position.set(x + (gallery ? -4 : 0.93), y + 2.08, c.side * (depth + 0.62))
      reading.color.set(0xffbd76)
      bounce.color.set(0xffbd76)
      reading.distance = bounce.distance = 6
      reading.intensity = bounce.intensity = on ? (gallery ? 2.65 : 1.53) : 0.14
    } else {
      const source = lightSource(c),
        top = source === 'skylight'
      const first = c.kind === 'class1' || c.kind === 'officers'
      // Sky fill enters the actual opening even with the cabin switch off.
      sky.position.set(x, y + (top ? 2.25 : 1.67), z + dir * (top ? 3.285 : 4.03))
      sky.distance = 3.88
      sky.intensity = !source ? 0 : (source === 'window' ? 2.93 : 1.42) * (day ? 1 : 0.085)
      const lampZ = z + dir * 2.15 * depthScale(c)
      bulb.position.set(x, y + 2.085, lampZ)
      bulb.distance = 3.48
      bulb.intensity = on ? 6.58 : 0
      // Diffuse bounce onto the ceiling and the shade above the writing desk.
      bounce.color.set(0xffd5aa)
      bounce.position.set(x, y + 2.128, lampZ)
      bounce.distance = 3.17
      bounce.intensity = on ? 2.94 : 0
      reading.color.set(0xffc47a)
      reading.position.set(x + (0.63 - (first ? deskOffset(c) : 0)) * dir, y + 1.132, z + dir * 3.97)
      reading.distance = 2.15
      reading.intensity = on && (first || c.kind === 'office') ? 0.245 : 0
      if (adjoining) {
        const second = adjoining.rooms[0]
        reading.position.set(second.x, y + 2.087, lampZ)
        reading.distance = 3.68
        reading.color.set(0xffd3a1)
        reading.intensity = off?.has(second.key) ? 0 : 6.85
        sideLamp.position.set(second.x, y + 1.67, z + dir * 4.03)
        sideLamp.color.copy(sky.color)
        sideLamp.distance = 3.88
        const source = lightSource(second)
        sideLamp.intensity = !source ? 0 : (source === 'window' ? 2.93 : 1.42) * (day ? 1 : 0.085)
      } else if (first && on) {
        sideLamp.color.set(0xffc17d)
        sideLamp.distance = 1.74
        sideLamp.position.set(x + dir * roomSide(c) * (c.w / 2 - 0.335), y + 1.584, z + dir * 2.19)
        sideLamp.intensity = 0.36
      }
    }
    bulb.target.position.copy(bulb.position)
    bulb.target.position.y = y
  }
}
