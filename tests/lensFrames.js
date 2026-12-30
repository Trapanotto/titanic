import * as T from 'three'
import { optics, simpleOutput } from '../src/lens.ts'

// Run in the browser so the check sees WebGL handles even after Three
// removes a disposed target from its own bookkeeping.
export function cycleFrames() {
  const renderer = new T.WebGLRenderer()
  renderer.setSize(320, 180)
  const gl = renderer.getContext()
  const scene = new T.Scene()
  scene.background = new T.Color(0.25, 0.1, 0.3)
  const eye = new T.PerspectiveCamera(60, 16 / 9, 0.1, 200)
  const grade = optics(renderer)
  const simple = simpleOutput(renderer, 2)
  const render = renderer.render.bind(renderer)
  const passes = new Set()
  const setTarget = renderer.setRenderTarget.bind(renderer)
  renderer.setRenderTarget = (target, ...args) => {
    setTarget(target, ...args)
    if (target && target.width * target.height > 1)
      passes.add(renderer.properties.get(target.texture).__webglTexture)
  }
  const colors = new Set()
  const depths = new Set()
  let samples
  renderer.render = (object, camera) => {
    render(object, camera)
    if (object !== scene) return
    const target = renderer.getRenderTarget()
    samples = target.samples
    const handle = (texture) => renderer.properties.get(texture).__webglTexture
    colors.add(handle(target.texture))
    if (target.depthTexture) depths.add(handle(target.depthTexture))
  }
  const live = (handles) => [...handles].filter((h) => gl.isTexture(h)).length
  const results = []
  for (const level of [0, 1, 2, 0, 'simple', 1, 0, 'simple', 0]) {
    if (level === 'simple') {
      grade.release()
      simple(scene, eye)
    } else {
      simple.release()
      grade(scene, eye, false, undefined, undefined, false, level)
    }
    results.push({
      level,
      samples,
      passes: live(passes),
      colors: live(colors),
      depths: live(depths),
      error: gl.getError(),
    })
  }
  renderer.dispose()
  return results
}
