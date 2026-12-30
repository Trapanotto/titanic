// Run before evaluating the room and mission modules. Only a confirmed tour
// selection should start downloads while those modules initialise.
import { onPhone, requestTextures } from './assets.ts'
import { limitedHardware } from './renderLimits.ts'
import { entersScene, recoveryOnLoad } from './mobileRecovery.ts'

export const loadVoyage = () => import('./voyage.ts')

const mobile = onPhone()
export const recovering = mobile && recoveryOnLoad
if ((mobile || limitedHardware()) && entersScene(document.getElementById('home')?.dataset.pendingAction)) {
  // Queue the renderer before the textures fill the connection pool.
  // The browser shares the import with loadShip, which handles failures.
  void loadVoyage().catch(() => {})
  requestTextures(mobile ? 'mobile' : 'desktop')
}
