import * as T from 'three'
import { boiserie } from '../src/boiserie.ts'
import { lightPassage } from '../src/passageLight.ts'

// Read the panel sample before lighting, including the passage override.
// Two wall bays straddle zero, so negative and positive UVs must agree.
export function samplePanels() {
  const renderer = new T.WebGLRenderer()
  const target = new T.WebGLRenderTarget(8, 1)
  const eye = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 4)
  eye.position.z = 1
  const scene = new T.Scene()
  const results = []
  renderer.setRenderTarget(target)
  for (const deck of [1, 2, 3, 4]) {
    const material = boiserie(2, 1)
    const t = material.map
    t.source = new T.Source({
      data: new Uint8Array([91, 111, 121, 255, 198, 209, 222, 64]),
      width: 2,
      height: 1,
    })
    t.offset.x = -1
    t.anisotropy = 1
    t.generateMipmaps = false
    t.magFilter = t.minFilter = T.NearestFilter
    t.needsUpdate = true
    const mesh = new T.InstancedMesh(new T.PlaneGeometry(2, 2), material, 1)
    scene.add(mesh)
    lightPassage(scene, deck)
    const hook = mesh.material.onBeforeCompile
    mesh.material.onBeforeCompile = (shader, r) => {
      hook(shader, r)
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        'gl_FragColor = panel; return;',
      )
    }
    renderer.render(scene, eye)
    const pixels = new Uint8Array(32)
    renderer.readRenderTargetPixels(target, 0, 0, 8, 1, pixels)
    results.push({ deck, pixels: Array.from(pixels) })
    scene.remove(mesh)
  }
  return results
}
