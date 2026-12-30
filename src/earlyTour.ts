// Run before evaluating the room and mission modules. Only a confirmed tour
// selection should start downloads while those modules initialise.
import { onPhone, requestMobileTextures } from './assets.ts'
import { preloadDesktopTextures } from './preloadTextures.ts'
import { limitedHardware } from './renderLimits.ts'
import { markWalk, recoveryMode } from './mobileRecovery.ts'

export const loadVoyage = () => import('./voyage.ts')

const mobile = onPhone()
export const recovering = mobile && recoveryMode()
if ((mobile || limitedHardware()) && document.getElementById('home')?.dataset.pendingAction === 'tour') {
  if (mobile) markWalk(true)
  // Queue the renderer before the textures fill the connection pool.
  // The browser shares the import with loadShip, which handles failures.
  void loadVoyage().catch(() => {})
  if (mobile) requestMobileTextures()
  else preloadDesktopTextures()
}
