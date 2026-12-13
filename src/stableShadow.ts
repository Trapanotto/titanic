import { ShaderChunk, Vector3, type DirectionalLight } from 'three'

export const daylight = new Vector3(84, 34, 48).normalize()

const right = new Vector3()
const up = new Vector3()

// Three r187 rotates its five PCF samples using the screen pixel. That noise
// travels across handrails and window trim with the camera. Use a fixed,
// symmetric tent around the bilinearly filtered centre instead. Limit the
// change to the directional / spot PCF kernel, before compiling any material.
export function stablePCF() {
  const pattern = ['vec2(0.)', 'vec2(.62,.62)', 'vec2(-.62,.62)', 'vec2(.62,-.62)', 'vec2(-.62,-.62)']
  const source = ShaderChunk.shadowmap_pars_fragment
  const samples = /vogelDiskSample\( (\d), 5, phi \)/g
  if (source.match(samples)?.length !== pattern.length) return
  ShaderChunk.shadowmap_pars_fragment = source.replace(samples, (_, i) => pattern[Number(i)])
}

// Use the same basis as the orthographic shadow camera looking at its target.
// Snap in light space so the ship never slides across a fractional shadow texel.
export function snapShadow(aim: Vector3, direction: Vector3, radius: number, resolution: number) {
  right.set(direction.z, 0, -direction.x)
  if (right.lengthSq() < 1e-12) right.set(1, 0, 0)
  right.normalize()
  up.crossVectors(direction, right).normalize()
  const texel = (2 * radius) / resolution
  const x = aim.dot(right)
  const y = aim.dot(up)
  const depth = aim.dot(direction)
  return aim
    .addScaledVector(right, Math.round(x / texel) * texel - x)
    .addScaledVector(up, Math.round(y / texel) * texel - y)
    .addScaledVector(direction, Math.round(depth) - depth)
}

export function shadowSpan(sun: DirectionalLight, radius: number) {
  const { camera } = sun.shadow
  if (camera.right === radius) return
  Object.assign(camera, {
    left: -radius,
    right: radius,
    top: radius,
    bottom: -radius,
  })
  camera.updateProjectionMatrix()
  sun.shadow.normalBias = radius < 32 ? 0.005 : 0.022
  sun.shadow.bias = radius < 32 ? -0.000025 : -0.00017
}

export function deckSun(sun: DirectionalLight, eye: Vector3, night: boolean, haze: number, shadows: boolean) {
  const target = sun.target.position
  target.set(eye.x, 10, eye.z)
  if (shadows) snapShadow(target, daylight, 32, sun.shadow.mapSize.x)
  sun.position.copy(target).addScaledVector(daylight, 100)
  sun.color.set(night ? 0x94bafe : 0xffd399)
  sun.intensity = night ? 0.52 : 5.85 - haze * 1.96
  sun.castShadow = shadows
}

// Portal passes use the very same directional light. Restore all parameters
// before the main render rebuilds its shadow map in the original space.
export function saveSun(sun: DirectionalLight) {
  const target = sun.target.position.clone()
  const position = sun.position.clone()
  const color = sun.color.clone()
  const radius = sun.shadow.camera.right
  const { intensity, castShadow } = sun
  return () => {
    sun.target.position.copy(target)
    sun.position.copy(position)
    sun.color.copy(color)
    sun.intensity = intensity
    sun.castShadow = castShadow
    shadowSpan(sun, radius)
  }
}

// A door or window can see the sun from a different coordinate system.
// Keep that depth texture separate so a secondary view never overwrites
// the main shadow map. A small eye translation does not move the sun.
export function auxiliaryShadow(sun: DirectionalLight) {
  const shadow = sun.shadow.clone()
  shadow.mapSize.set(1024, 1024)
  shadow.autoUpdate = false
  const centre = new Vector3()
  let key = '',
    stamp = -Infinity
  return (id: string, time: number, dynamic = false) => {
    const previous = sun.shadow
    sun.shadow = shadow
    shadowSpan(sun, previous.camera.right)
    if (
      sun.castShadow &&
      (!shadow.map ||
        key !== id ||
        centre.distanceToSquared(sun.target.position) > 1 ||
        time < stamp ||
        time - stamp > (dynamic ? 0.031 : 0.091))
    ) {
      shadow.needsUpdate = true
      centre.copy(sun.target.position)
      stamp = time
      key = id
    }
    return () => {
      sun.shadow = previous
    }
  }
}

// In daylight the deck and sun are fixed relative to one another. Keep the
// previous light matrix paired with its map between updates. Force updates
// during a door swing, on a change of scene and after a large move.
export function deckShadow(sun: DirectionalLight) {
  const centre = new Vector3()
  let stamp = -Infinity,
    deck = ''
  return (id: string, time: number, limit: boolean) => {
    const map = sun.shadow
    map.autoUpdate = !limit
    if (!limit || !sun.castShadow) {
      deck = ''
      return
    }
    if (
      deck !== id ||
      !map.map ||
      time < stamp ||
      time - stamp >= 0.031 ||
      centre.distanceToSquared(sun.target.position) > 1
    ) {
      map.needsUpdate = true
      centre.copy(sun.target.position)
      stamp = time
      deck = id
    }
  }
}
