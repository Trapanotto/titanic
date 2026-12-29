import { recoveryMode } from './mobileRecovery.ts'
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
let started = false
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
    startTourCode()
  }
}
const mobile = matchMedia('(hover: none) and (pointer: coarse)').matches
if (mobile) {
  if (recoveryMode()) {
    home.querySelector('[data-action="tour"]')!.textContent = 'Rundgang · Sparmodus'
  }
  const quick = home.querySelector<HTMLElement>('.route')!
  quick.classList.add('quickGames')
  quick.setAttribute('role', 'group')
  quick.setAttribute('aria-label', 'Direkt spielen ohne 3D')
  quick.innerHTML = `<a id="pictureWalk" href="./bilder.html">Bilderrundgang</a>
    <a id="quickRescue" href="./rettung.html">Rettungskarte</a>`
  const motion = home.querySelector<HTMLButtonElement>('[data-action="motion"]')!
  motion.dataset.icon = 'play'
  motion.setAttribute('aria-label', 'Animation abspielen')
  initIcons()
  home.classList.add('preparing')
  busy.hidden = true
  document.addEventListener('click', choose)
}
// Returning visitors need their saved destination, options and mission counts.
// New visitors can read the guide or go straight to the night without ever
// fetching the tour's JavaScript, even on a slow connection.
function hasTourData() {
  try {
    return ['view', 'missions', 'settings'].some(
      (key) => localStorage.getItem('titanic.1912.' + key) !== null,
    )
  } catch {
    return false
  }
}
if (!mobile || location.search || hasTourData()) startTourCode()
else home.classList.add('sailing')

function startTourCode() {
  if (started) return
  started = true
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
}
