import * as T from 'three'
import { lamp } from './lampList.ts'

// Three.js writes the number of lamps into every program. One lamp more on the
// next landing, and all that is in sight needs new ones: seconds of standing
// still in the middle of the stairs. Lamps without light fill the number up to
// one of a few steps. The loop in stableShadow.ts passes over them.
const steps = [0, 24, 48, 96]
export const evened = (n: number) => steps.find((step) => step >= n) ?? n

export function evenLamps(renderer: T.WebGLRenderer, scene: T.Scene) {
  const spare: T.PointLight[] = []
  let used = 0
  const show = (n: number) => {
    while (spare.length < n) {
      const dark = lamp(new T.PointLight(0, 0, 0.01))
      dark.name = 'Dark lamp'
      dark.visible = false
      spare.push(dark)
      scene.add(dark)
    }
    for (let i = Math.min(used, n); i < Math.max(used, n); i++) spare[i].visible = i < n
    used = n
  }
  const count = (camera: T.Camera) => {
    let n = 0
    scene.traverseVisible((node) => {
      if ((node as T.PointLight).isPointLight && node.layers.test(camera.layers)) n++
    })
    return n - used
  }
  // A mirror is drawn in the middle of another picture and has its own lamps.
  const within = <R>(root: T.Object3D | null, camera: T.Camera, work: () => R) => {
    if (root !== scene || scene.overrideMaterial) return work()
    const before = used,
      n = count(camera)
    show(evened(n) - n)
    try {
      return work()
    } finally {
      show(before)
    }
  }
  const { render, compile } = renderer
  renderer.render = (root, camera) => within(root, camera, () => render.call(renderer, root, camera))
  renderer.compile = (part, camera, target) =>
    within(target ?? part, camera, () => compile.call(renderer, part, camera, target))
}
