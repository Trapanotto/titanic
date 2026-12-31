import type { WebGLRenderer, WebGLRenderTarget } from 'three'
import { skyPicture } from './assets.ts'
import { refineMaterials } from './craft.ts'
import { allowRefinement, type Device, type Display } from './graphicsProfile.ts'
import { unpackSky } from './unpackSky.ts'

// Only a finished frame can release a job. No polling or uploads while
// loading a room, in a menu, taking pictures or in a background tab.
export function sceneDetail(
  renderer: WebGLRenderer,
  sky: WebGLRenderTarget,
  device: Device,
  compact: boolean,
) {
  let next = 0
  let release: (() => void) | undefined
  let complete = !compact
  let panorama: ImageBitmap | undefined
  let requested = false

  // refineMaterials waits for a turn before each download, decode and tile.
  const turn = () =>
    new Promise<void>((resolve) => {
      release = resolve
    })

  return (now: number, state: Display & { loadLevel: number }, walking: boolean, outside: boolean) => {
    if (device.saveData || device.recovering || document.hidden) return
    if (
      outside &&
      !requested &&
      (state.high || (complete && compact && state.adaptive && state.loadLevel < 2))
    ) {
      requested = true
      skyPicture(device.mobile || !state.high ? 'small' : 'full').then(
        (image) => {
          panorama = image
        },
        () => {}, // The original HDR sky remains usable.
      )
    }
    if (outside && panorama) {
      unpackSky(renderer, panorama, sky)
      panorama = undefined
      return
    }
    if (!walking || complete || now < next || !allowRefinement(device, state, state.loadLevel)) return
    if (!next) {
      next = now + (state.high && !device.mobile ? 500 : 2200)
      void refineMaterials(turn).then(() => {
        complete = true
      })
      return
    }
    if (!release || renderer.getContext().isContextLost()) return
    next = now + (state.loadLevel ? 200 : state.high && !device.mobile ? 32 : 100)
    const resume = release
    release = undefined
    resume()
  }
}
