import { icon } from './icons.ts'
import { readLocal, saveLocal } from './local.ts'

let toast = 0
export function notice(msg: string) {
  const status = document.getElementById('status')!
  status.textContent = msg
  status.classList.add('show')
  clearTimeout(toast)
  toast = window.setTimeout(() => status.classList.remove('show'), 3100)
}

// Request fullscreen in the click handler while the browser still grants activation.
export async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    notice('Vollbild wird hier nicht unterstützt.')
  }
}

// Keep the choice for the tour even when browser storage is blocked.
export let coverSound: boolean | undefined
export function coverVolume(button: HTMLButtonElement, toggle = false) {
  const saved = readLocal('settings')
  const settings = saved && typeof saved === 'object' ? saved : {}
  const enabled = coverSound ?? (!('sound' in settings) || settings.sound !== false)
  if (toggle) {
    coverSound = !enabled
    saveLocal('settings', { ...settings, sound: coverSound })
  }
  const sound = coverSound ?? enabled
  button.title = button.ariaLabel = sound ? 'Ton ausschalten' : 'Ton einschalten'
  button.innerHTML = icon(sound ? 'volume' : 'mute')
}
