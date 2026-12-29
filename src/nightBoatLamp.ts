import { lampHalo } from './nightSteamer.ts'
import * as T from 'three'
import { Craft, brass, dark, half } from './craft.ts'
import { clamp } from './night.ts'

// Suspended on the ship-facing gunwale, clear of the working rowlock.
export function boatLamp(boat: T.Group, body: Craft, side: number) {
  const z = -side * 1.25
  body.rod(dark, [1.37, 0.77, z], [1.37, 1.74, z], 0.022)
  body.rod(brass, [1.37, 1.74, z], [1.02, 1.74, z], 0.017)
  body.rod(dark, [1.37, 1.53, z], [1.17, 1.74, z], 0.012)
  const pivot = new T.Group()
  pivot.position.set(1.05, 1.74, z)
  boat.add(pivot)
  const housing = new Craft()
  housing.ring(brass, 0, -0.07, 0, 0.074, 0.007)
  housing.tube(dark, 0, -0.16, 0, 0.058, 0.06)
  housing.tube(brass, 0, -0.206, 0, 0.116, 0.044, 0.5)
  housing.tube(brass, 0, -0.433, 0, 0.104, 0.055, 1.12)
  housing.tube(dark, 0, -0.48, 0, 0.087, 0.05, 1.16)
  for (let i = 0; i < 4; i++) {
    const a = i * half + 0.45
    housing.tube(dark, 0.099 * Math.cos(a), -0.316, 0.099 * Math.sin(a), 0.006, 0.19, 1, 6)
  }
  housing.ring(brass, 0, -0.32, 0, 0.097, 0.005, half)
  housing.bake(pivot)
  const globe = new T.Mesh(new T.SphereGeometry(1, 16, 12), new T.MeshBasicMaterial())
  globe.scale.set(0.091, 0.127, 0.091)
  globe.position.y = -0.318
  pivot.add(globe)
  const halo = lampHalo()
  halo.position.copy(globe.position)
  halo.scale.setScalar(0.89)
  // The transparent light spill must never block a binocular sighting.
  halo.raycast = () => {}
  pivot.add(halo)
  const glow = new T.PointLight(0xffad58, 0, 4.8, 1.7)
  globe.add(glow)
  const warm = new T.Color(0xffdf92),
    cold = new T.Color(0x665848)
  const world = new T.Vector3()
  return (time: number, dawn: number, subdued: boolean, reflection: T.Vector4) => {
    const t = subdued ? 0 : time
    const strength = 1 - clamp(dawn * 2.8)
    pivot.rotation.x = subdued ? 0 : 0.075 * Math.sin(1.74 * t + side)
    pivot.rotation.z = subdued ? 0 : 0.047 * Math.sin(t * 1.38 + 0.5)
    globe.material.color.copy(cold).lerp(warm, strength)
    glow.intensity = strength * (1.65 + 0.075 * Math.sin(t * 4.3) + 0.042 * Math.sin(t * 7.8))
    halo.visible = strength > 0
    halo.material.opacity = glow.intensity * 0.25
    globe.getWorldPosition(world)
    reflection.set(world.x, world.y, world.z, glow.intensity)
  }
}
