import {
  InstancedMesh,
  Mesh,
  MeshDepthMaterial,
  ShaderChunk,
  SkinnedMesh,
  Vector3,
  type DirectionalLight,
  type Object3D,
} from 'three'

// Three copies each colour map onto its shared depth material before this
// callback. Fully opaque silhouettes never need it. Keep cutouts untouched,
// including the fine perforations in the Turkish baths and wicker backs.
export const solidShadow: Object3D['onBeforeShadow'] = (
  _renderer,
  _scene,
  _eye,
  _light,
  _geometry,
  depth,
) => {
  if (depth instanceof MeshDepthMaterial && !depth.alphaTest && !depth.alphaHash) {
    depth.map = null
    depth.alphaMap = null
  }
}

// By default every shadow in the scene is drawn with one material. Three looks
// its program up anew whenever a batch follows a single mesh or a jointed
// figure, thousands of times per picture. One material per kind never changes.
const kinds = new Map<string, MeshDepthMaterial>()
export function castSolid(mesh: Mesh) {
  if (mesh.customDepthMaterial) return
  mesh.onBeforeShadow = solidShadow
  const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
  if (
    list.some(
      (m) =>
        m.alphaTest > 0 || m.alphaHash || m.alphaToCoverage || ('displacementMap' in m && m.displacementMap),
    )
  )
    return
  const kind =
    (mesh instanceof InstancedMesh ? 'batch' : mesh instanceof SkinnedMesh ? 'jointed' : 'single') +
    (mesh.geometry.morphAttributes.position?.length ?? 0)
  let depth = kinds.get(kind)
  if (!depth) kinds.set(kind, (depth = new MeshDepthMaterial()))
  mesh.customDepthMaterial = depth
}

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

// Three normally emits a separate copy of the physically based lighting
// model per bulb. Connected rooms can have dozens of bulbs. With no point
// shadow samplers the same light array can be indexed in a single loop.
// The original unrolled path remains available for shadowed point lights.
export function cabinLamps() {
  const chunk = ShaderChunk.lights_fragment_begin
  if (chunk.includes('int lampIndex')) return
  const loop =
    /#pragma unroll_loop_start\s*for \( int i = 0; i < NUM_POINT_LIGHTS; i \+\+ \) \{[\s\S]+?#pragma unroll_loop_end/
  ShaderChunk.lights_fragment_begin = chunk.replace(
    loop,
    (source) => `
    #if NUM_POINT_LIGHT_SHADOWS == 0 && NUM_POINT_LIGHTS > 3
      for (int lampIndex = 0; lampIndex < NUM_POINT_LIGHTS; ++lampIndex) {
        pointLight = pointLights[lampIndex];
        // Switched off, or there to keep the number even, see evenLamps.ts.
        if (pointLight.color.r == 0.) continue;
        getPointLightInfo(pointLight, geometryPosition, directLight);
        if (directLight.visible) {
          RE_Direct(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
        }
      }
    #else
      ${source}
    #endif
  `,
  )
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

// A little higher than the sun in the picture, or every rail post would throw
// its shadow the length of the ship.
const evening = new Vector3(0.8246, 0.2, 0.5616).normalize()
export function deckSun(
  sun: DirectionalLight,
  eye: Vector3,
  night: boolean,
  haze: number,
  shadows: boolean,
  dusk = false,
) {
  const from = dusk ? evening : daylight
  const target = sun.target.position
  target.set(eye.x, 10, eye.z)
  if (shadows) snapShadow(target, from, 32, sun.shadow.mapSize.x)
  sun.position.copy(target).addScaledVector(from, 100)
  sun.color.set(dusk ? 0xff8a45 : night ? 0x94bafe : 0xffd399)
  sun.intensity = dusk ? 2.05 - haze * 0.8 : night ? 0.52 : 5.85 - haze * 1.96
  sun.castShadow = shadows
  sun.userData.dust = 1
}

// Portal passes use the very same directional light. Restore all parameters
// before the main render rebuilds its shadow map in the original space.
export function saveSun(sun: DirectionalLight) {
  const target = sun.target.position.clone()
  const position = sun.position.clone()
  const color = sun.color.clone()
  const radius = sun.shadow.camera.right
  const { intensity, castShadow } = sun,
    { dust } = sun.userData
  return () => {
    sun.target.position.copy(target)
    sun.position.copy(position)
    sun.color.copy(color)
    sun.intensity = intensity
    sun.castShadow = castShadow
    sun.userData.dust = dust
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
  return (id: string, time: number, limit: boolean, interval = 0.031) => {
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
      time - stamp >= interval ||
      centre.distanceToSquared(sun.target.position) > 1
    ) {
      map.needsUpdate = true
      centre.copy(sun.target.position)
      stamp = time
      deck = id
    }
  }
}
