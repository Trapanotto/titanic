import * as T from 'three'
import { carvePanel } from './carving.ts'

const wide = typeof window !== 'undefined' && window.innerWidth * window.devicePixelRatio >= 1366
const detail = wide ? 2 : 1.5
let panel: ReturnType<typeof carvePanel> | undefined
// Carve beside the downloads. If a browser refuses the worker, the first
// panel that is needed carves it on the spot.
export function carveAhead() {
  return new Promise<void>((done) => {
    try {
      const worker = new Worker(new URL('./carving.worker.ts', import.meta.url), { type: 'module' })
      const finish = () => {
        worker.terminate()
        done()
      }
      worker.onerror = finish
      worker.onmessage = (e: MessageEvent<typeof panel>) => {
        panel = e.data
        finish()
      }
      worker.postMessage(detail)
    } catch {
      done()
    }
  })
}

let carved: T.DataTexture | undefined
function panelMap() {
  if (!carved) {
    const { pixels, width, height } = panel ?? carvePanel(detail)
    panel = undefined
    carved = new T.DataTexture(pixels, width, height)
    carved.name = 'Louis XVI • Gilt laurel and ivory'
    carved.wrapS = carved.wrapT = T.RepeatWrapping
    carved.magFilter = T.LinearFilter
    carved.minFilter = T.LinearMipmapLinearFilter
    carved.anisotropy = 16
    carved.flipY = true
    carved.generateMipmaps = true
    carved.needsUpdate = true
  }
  return carved
}

export function boiserie(horizontal: number, vertical: number) {
  // Repeated bays share one GPU image and alter only the UV transform.
  const map = panelMap().clone()
  map.repeat.set(horizontal, vertical)
  const mat = new T.MeshStandardMaterial({ map, normalMap: map })
  mat.name = 'Boiserie Louis XVI'
  mat.customProgramCacheKey = () => 'boiserie-1'
  mat.userData.finish = 'boiserie'
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <map_fragment>',
        `
        vec4 panel = texture2D( map, vMapUv );
        vec3 paint = vec3( .943, .883, .776 );
        vec3 gilding = vec3( .871, .439, .101 );
        diffuseColor.rgb *= mix( paint, gilding, panel.a ) * panel.b;
      `,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.565, .337, panel.a);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = .51 * panel.a;')
      .replace(
        '#include <normal_fragment_maps>',
        `
        vec2 carve = panel.rg*2.0 - 1.0;
        normal = normalize( tbn * vec3( carve, sqrt(max(.015,1.0-dot(carve,carve))) ) );
      `,
      )
  }
  return mat
}
