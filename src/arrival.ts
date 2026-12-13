import type { PerspectiveCamera } from 'three'

// A tracking shot aft from the starboard bow. The three movements use different
// periods so there is no abrupt reset, even after several minutes on the menu.
export function approachAtSea(camera: PerspectiveCamera, t: number) {
  const a = camera.aspect
  const portrait = (innerWidth <= 760 || a <= 0.8) && !(innerHeight <= 540 && innerWidth > innerHeight)
  const pan = Math.sin(t * 0.084)

  const d = portrait ? 1.33 : Math.max(0.91, 1.63 / a)
  const x = 134 + (91 - 12.6 * pan) * d
  const z = (92 + 9.8 * Math.sin(t * 0.113 + 0.47)) * d
  const y = 9 + 1.34 * Math.cos(t * 0.166) + 0.27 * Math.sin(t * 0.733)
  camera.position.set(x, y, z)
  camera.near = 0.34
  camera.fov = portrait ? (2 * Math.atan(0.333 / Math.min(1, a)) * 180) / Math.PI : 31
  const bow = Math.atan2(x - 134.57, z)
  const centre = bow + Math.atan((portrait ? 0.884 : 0.9) * a * Math.tan((camera.fov * Math.PI) / 360))
  camera.lookAt(
    x - 100 * Math.sin(centre),
    y + (portrait ? 1.1 : 4.05) + 0.29 * Math.sin(t * 0.27),
    z - 100 * Math.cos(centre),
  )
  camera.setViewOffset(innerWidth, innerHeight, 0, portrait ? innerHeight * 0.212 : 0, innerWidth, innerHeight)
  camera.rotation.z += 0.00153 * Math.sin(t * 0.466)
}
