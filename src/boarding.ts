import './travel.css'
import './life.css'
import './backup.css'
import './boardingPass.css'
import './radioDrill.css'
import './provisions.css'
import './missions.css'
import './mailRound.css'
import './telegram.css'
import './touch.css'
import { initIcons } from './icons.ts'
import { entryGuide, mountEntryGuide } from './entryGuide.ts'

// Let visitors explore the guide or open the independent night scene
// before the tour code has even reached the device.
const home = document.getElementById('home')!
const busy = document.getElementById('busy')!
const dialog = document.querySelector('dialog')!
let pending: string | undefined
function choose(event: MouseEvent) {
  const button = (event.target as Element).closest<HTMLButtonElement>('button[data-action]')
  const action = button?.dataset.action
  if (!action) return
  if (action === 'entry') {
    document.getElementById('inner')!.innerHTML = entryGuide()
    dialog.showModal()
    mountEntryGuide()
  } else if (action === 'close') dialog.close()
  else {
    pending = action
    dialog.close()
    busy.hidden = false
    document.getElementById('loadingStage')!.textContent = 'Auswahl wird geöffnet …'
    document.getElementById('progress')!.removeAttribute('value')
    document.getElementById('percent')!.hidden = true
  }
}
if (matchMedia('(hover: none) and (pointer: coarse)').matches) {
  const motion = home.querySelector<HTMLButtonElement>('[data-action="motion"]')!
  motion.dataset.icon = 'play'
  motion.setAttribute('aria-label', 'Animation abspielen')
  initIcons()
  home.classList.add('preparing')
  busy.hidden = true
  document.addEventListener('click', choose)
}
import('./main.ts')
  .then(({ act }) => {
    document.removeEventListener('click', choose)
    if (pending) {
      document.getElementById('percent')!.hidden = false
      document.getElementById('progress')!.setAttribute('value', '0')
      act(pending)
    }
  })
  .catch(() => {
    document.removeEventListener('click', choose)
    busy.hidden = false
    busy.textContent = 'Die Reise konnte nicht geladen werden. '
    const retry = document.createElement('button')
    retry.textContent = 'Erneut versuchen'
    retry.onclick = () => location.reload()
    busy.append(retry)
  })
