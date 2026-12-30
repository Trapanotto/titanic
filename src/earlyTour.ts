// Run before evaluating the room and mission modules. Only a confirmed tour
// selection should start downloads while those modules initialise.
import { onPhone, requestTextures } from './assets.ts'
import { preferences, readLocal } from './userSettings.ts'
import { limitedTour } from './renderLimits.ts'
import { entersScene, recoveryOnLoad } from './mobileRecovery.ts'

export const loadVoyage = () => import('./voyage.ts')

const mobile = onPhone()
export const recovering = mobile && recoveryOnLoad
export const modest = limitedTour()
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
export const controls = preferences(readLocal('settings'), reducedMotion.matches, mobile, modest)
// Keep touch controls independent from the texture size. A manual desktop
// preset always uses the desktop assets, including the light head meshes.
export const compactStart = () => mobile || (modest && controls.adaptive)

export function warmTour(action?: string) {
  if (!(mobile || modest) || !entersScene(action)) return
  // Queue the renderer before the textures fill the connection pool.
  // The browser shares the import with loadShip, which handles failures.
  void loadVoyage().catch(() => {})
  requestTextures(compactStart() ? 'mobile' : 'desktop')
}
