// Run before evaluating the room and mission modules. Only a confirmed tour
// selection should start downloads while those modules initialise.
import { onPhone, requestMobileTextures } from './assets.ts'
import { markWalk, recoveryMode } from './mobileRecovery.ts'

export const loadVoyage = () => import('./voyage.ts')

export const recovering = onPhone() && recoveryMode()
if (onPhone() && document.getElementById('home')?.dataset.pendingAction === 'tour') {
  markWalk(true)
  // Queue the renderer before the textures fill the connection pool.
  // The browser shares the import with loadShip, which handles failures.
  void loadVoyage().catch(() => {})
  requestMobileTextures()
}
