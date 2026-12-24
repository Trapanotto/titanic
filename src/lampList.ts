import * as T from 'three'

// Three.js hands every lamp to every program piece by piece. In a room with
// twenty lamps that is most of what a phone's processor does for a picture.
// Here all lamps go over in one list. The light itself is the same.
const most = 128
const list = new Float32Array(most * 8)
const known = new Set<WeakRef<T.PointLight>>()

export function lamp(light: T.PointLight) {
  known.add(new WeakRef(light))
  return light
}

const at = new T.Vector3()
function shines(light: T.PointLight, scene: T.Object3D, camera: T.Camera) {
  if (!light.layers.test(camera.layers)) return false
  let node: T.Object3D | null = light
  while (node && node !== scene) {
    if (!node.visible) return false
    node = node.parent
  }
  return !!node && node.visible
}
export function listLamps(scene: T.Object3D, camera: T.Camera, into = list) {
  let n = 0
  for (const ref of known) {
    const light = ref.deref()
    if (!light) known.delete(ref)
    else if (n < most && shines(light, scene, camera)) {
      const { color, intensity } = light
      at.setFromMatrixPosition(light.matrixWorld)
        .applyMatrix4(camera.matrixWorldInverse)
        .toArray(into, n * 8)
      into[n * 8 + 3] = light.distance
      into[n * 8 + 4] = color.r * intensity
      into[n * 8 + 5] = color.g * intensity
      into[n * 8 + 6] = color.b * intensity
      into[n * 8 + 7] = light.decay
      n++
    }
  }
  return n
}

// Call after cabinLamps() and before any material is compiled.
export function lampList(renderer: T.WebGLRenderer) {
  const c = T.ShaderChunk,
    single = 'pointLight = pointLights[lampIndex];'
  if (!c.lights_fragment_begin.includes(single)) throw Error('Unexpected light loop')
  c.lights_fragment_begin = c.lights_fragment_begin.replace(
    single,
    `vec4 lampPlace = lampList[lampIndex * 2], lampGlow = lampList[lampIndex * 2 + 1];
        pointLight = PointLight(lampPlace.xyz, lampGlow.rgb, lampPlace.w, lampGlow.w);`,
  )
  c.lights_pars_begin += `
#if NUM_POINT_LIGHTS > 0
  uniform vec4 lampList[NUM_POINT_LIGHTS * 2];
#endif
`
  for (const id of ['standard', 'physical', 'lambert', 'phong', 'toon'] as const)
    Object.assign(T.ShaderLib[id].uniforms, { lampList: { value: list } })

  // A mirror is drawn in the middle of another picture and has its own view.
  const waiting: Float32Array[] = []
  const hooked = new WeakSet<T.Object3D>()
  const render = renderer.render
  renderer.render = (scene, camera) => {
    if (scene instanceof T.Scene && !hooked.has(scene)) {
      hooked.add(scene)
      const { onBeforeRender, onAfterRender } = scene
      scene.onBeforeRender = function (...a) {
        onBeforeRender.apply(this, a)
        waiting.push(list.slice())
        listLamps(scene, a[2] as T.Camera)
      }
      scene.onAfterRender = function (...a) {
        onAfterRender.apply(this, a)
        list.set(waiting.pop()!)
      }
    }
    render.call(renderer, scene, camera)
  }
}
