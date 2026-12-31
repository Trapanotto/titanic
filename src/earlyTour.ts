// Run before evaluating the room and mission modules. Only a confirmed tour
// selection should start downloads while those modules initialise.
import { onPhone, requestTextures } from './assets.ts'
import { preferences, readLocal } from './userSettings.ts'
import { compactAssets } from './graphicsProfile.ts'
import { limitedTour } from './renderLimits.ts'
import { entersScene, recoveryOnLoad } from './mobileRecovery.ts'

const mobile = onPhone()
export const recovering = mobile && recoveryOnLoad
const modest = limitedTour()
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
export const controls = preferences(readLocal('settings'), reducedMotion.matches, mobile, modest)
const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
export const device = {
  mobile,
  modest,
  recovering,
  get saveData() {
    return !!connection?.saveData
  },
}

// A direct tap can arrive while the application module is still downloading.
// Keep exactly one decision about asset size for both the warm-up and init.
function prepare(cinematic: boolean) {
  const compact = compactAssets(device, controls.adaptive, cinematic)
  const code = import('./voyage.ts')
  requestTextures(compact ? 'mobile' : 'desktop')
  return { code, compact }
}
let pending: ReturnType<typeof prepare> | undefined
export function warmTour(action?: string) {
  if (!entersScene(action) && action !== 'motion') return
  pending ??= prepare(action === 'movie' || action === 'motion')
  // The consumer surfaces the error after the menu has handed over control.
  void pending.code.catch(() => {})
}

export function loadVoyage(cinematic: boolean) {
  const scene = pending ?? prepare(cinematic)
  pending = undefined
  return scene
}
