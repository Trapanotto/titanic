import { preloadDesktopTextures } from './preloadTextures.ts'
import { modest, warmTour } from './earlyTour.ts'
import { entersScene, markWalk, recoveryOnLoad } from './mobileRecovery.ts'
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
import { coverVolume, toggleFullscreen } from './menuControls.ts'
import { initIcons } from './icons.ts'
import { entryGuide, mountEntryGuide } from './entryGuide.ts'

// Let visitors explore the guide or open the independent night scene
// before the tour code has even reached the device.
const home = document.getElementById('home')!
const busy = document.getElementById('busy')!
const dialog = document.querySelector('dialog')!
let started = false
function choose(event: MouseEvent) {
  const button = (event.target as Element).closest<HTMLButtonElement>('button[data-action]')
  const action = button?.dataset.action
  if (!action) return
  if (action === 'full') return void toggleFullscreen()
  if (action === 'sound' && button) return coverVolume(button, true)
  if (action === 'entry') {
    document.getElementById('inner')!.innerHTML = entryGuide()
    dialog.showModal()
    mountEntryGuide()
  } else if (action === 'close') dialog.close()
  else {
    home.dataset.pendingAction = action
    dialog.close()
    busy.hidden = false
    document.getElementById('loadingStage')!.textContent = 'Auswahl wird geöffnet …'
    document.getElementById('progress')!.removeAttribute('value')
    document.getElementById('percent')!.hidden = true
    // iOS can discard the page while parsing the main module itself.
    if (mobile && entersScene(action)) markWalk(true)
    startTourCode()
    warmTour(action)
  }
}
function refreshQuickGames() {
  const pictures = document.querySelector<HTMLElement>('#pictureWalk em')!
  const rescue = document.querySelector<HTMLElement>('#quickRescue em')!
  pictures.textContent = rescue.textContent = 'Ohne 3D'
  try {
    const saved = JSON.parse(localStorage.getItem('titanic.pictureWalk.v1') ?? 'null')
    if (Array.isArray(saved?.found)) {
      const count = new Set(
        saved.found.filter((i: unknown) => typeof i === 'number' && Number.isInteger(i) && i >= 0 && i < 5),
      ).size
      if (count) pictures.textContent = count + '/5 Spuren'
    }
  } catch {
    // Keep the shortcuts usable even with blocked or damaged storage.
  }
  try {
    const moves = JSON.parse(sessionStorage.getItem('titanic.rescueBoard.v1') ?? 'null')
    if (
      Array.isArray(moves) &&
      moves.length > 0 &&
      moves.length <= 9 &&
      moves.every((move) => ['act', 'rush', 'skip'].includes(move))
    ) {
      rescue.textContent = moves.length + (moves.length === 1 ? ' Zug' : ' Züge')
    }
  } catch {
    // Session and local storage may be available independently.
  }
}
const mobile = matchMedia('(hover: none) and (pointer: coarse)').matches
const staticCover = mobile || modest
if (!staticCover) preloadDesktopTextures()
if (mobile) {
  if (recoveryOnLoad) {
    home.querySelector('[data-action="tour"]')!.textContent = 'Rundgang · Sparmodus'
  }
  const quick = home.querySelector<HTMLElement>('.route')!
  quick.classList.add('quickGames')
  quick.setAttribute('role', 'group')
  quick.setAttribute('aria-label', 'Direkt spielen ohne 3D')
  quick.innerHTML = `<a id="pictureWalk" href="./bilder.html">Bilderrundgang<em></em></a>
    <a id="quickRescue" href="./rettung.html">Rettungskarte<em></em></a>`
  refreshQuickGames()
  window.addEventListener('pageshow', refreshQuickGames)
  window.addEventListener('storage', refreshQuickGames)
}
if (staticCover) {
  const motion = home.querySelector<HTMLButtonElement>('[data-action="motion"]')!
  motion.dataset.icon = 'play'
  motion.setAttribute('aria-label', 'Animation abspielen')
  coverVolume(home.querySelector<HTMLButtonElement>('[data-action="sound"]')!)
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
const params = new URLSearchParams(location.search)
const directEntry = ['reise', 'weg', 'raum', 'treppe', 'rundgang', 'blick', 'ziel', 'test'].some((key) =>
  params.has(key),
)
if (!staticCover || directEntry) startTourCode()
else {
  home.classList.add('sailing')
  if (hasTourData()) {
    void import('./returnMenu.ts')
      .then(({ returnMenu }) => {
        // A tap during this download hands control to the full tour.
        if (started) return
        const { label, count } = returnMenu()
        if (label !== undefined) {
          const resume = document.getElementById('continue')!
          resume.textContent = 'Fortsetzen · ' + label
          resume.hidden = false
        }
        document.getElementById('mission-count')!.textContent = count
      })
      .catch(() => startTourCode())
  }
}

function startTourCode() {
  if (started) return
  started = true
  import('./main.ts')
    .then(({ act }) => {
      document.removeEventListener('click', choose)
      const pending = home.dataset.pendingAction
      delete home.dataset.pendingAction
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
      const fallback = document.createElement('nav')
      fallback.id = 'quickFallback'
      fallback.setAttribute('aria-label', 'Ohne 3D spielen')
      fallback.innerHTML =
        '<a href="./bilder.html">Bilderrundgang ohne 3D</a><a href="./rettung.html">Rettungskarte ohne 3D</a>'
      busy.append(fallback)
    })
}
