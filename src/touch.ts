// Controls for fingers. The left thumb walks with a stick, the right one looks
// around and answers the single action on offer. Everything that is needed
// once in a while waits behind one button, so that the ship fills the screen.
import { icon } from './icons.ts'

export type Stick = { x: number; y: number; run: boolean }

const entries = [
  ['map', 'map', 'Deckplan'],
  ['read', 'book', 'Rauminfo'],
  ['prev', 'left', 'Vorige Station'],
  ['next', 'right', 'Nächste Station'],
  ['orbit', 'orbit', 'Außenansicht'],
  ['history', 'book', 'Reisetagebuch'],
  ['day', 'sunset', 'Zum Abend'],
  ['sound', 'volume', 'Ton ausschalten'],
  ['photo', 'camera', 'Fotomodus'],
  ['full', 'expand', 'Vollbild'],
  ['help', 'hand', 'Steuerung'],
  ['settings', 'settings', 'Einstellungen'],
]
export const touchHelp = [
  ['Gehen', 'Linker Daumen · Stick'],
  ['Rennen', 'Stick weit hinausziehen'],
  ['Umsehen', 'Rechts über das Bild wischen'],
  ['Tür · Gespräch · Gegenstand', 'Goldene Taste rechts'],
  ['Springen', 'Pfeiltaste rechts unten'],
  ['An der Reling über Bord', 'Springen'],
  ['Ziel im Grundriss wählen', 'Minikarte antippen'],
  ['Außenansicht zoomen', 'Zwei Finger'],
  ['Deckplan, Wege und Weiteres', 'Menü oben rechts'],
]

export function touchControls(hud: HTMLElement, keys: () => Set<string> | undefined, jump: () => void) {
  const stick: Stick = { x: 0, y: 0, run: false }
  document.documentElement.classList.add('touch')
  hud.insertAdjacentHTML(
    'beforeend',
    '<div id="stick" aria-hidden="true"><i></i></div>' +
      '<button id="jump" aria-label="Springen">' +
      icon('jump') +
      '</button>' +
      '<button id="more" aria-label="Menü" aria-expanded="false" aria-controls="sheet">' +
      icon('menu') +
      '</button>' +
      '<div id="sheet" hidden>' +
      entries
        .map(([action, symbol, label]) => {
          return `<button data-action="${action}" aria-label="${label}">${icon(symbol)}</button>`
        })
        .join('') +
      '</div>',
  )
  const find = (id: string) => hud.querySelector<HTMLElement>('#' + id)!
  const ring = find('stick'),
    knob = ring.firstElementChild as HTMLElement,
    more = find('more'),
    sheet = find('sheet')

  let finger = -1
  function lean(dx: number, dy: number) {
    const reach = ring.clientWidth * 0.36,
      far = Math.hypot(dx, dy),
      share = Math.min(1, far / reach)
    // A small dead zone, then a gentle start: slow steps are easy to place.
    const pace = far ? (Math.max(0, share - 0.12) / 0.88) ** 1.35 / far : 0
    stick.x = dx * pace
    stick.y = -dy * pace
    stick.run = far > reach * 1.55
    ring.classList.toggle('run', stick.run)
    const shown = far ? (share * reach) / far : 0
    knob.style.transform = `translate(${dx * shown}px,${dy * shown}px)`
    // Ladders are climbed with the same two keys as on a keyboard.
    for (const [code, on] of [
      ['ArrowUp', stick.y > 0.4],
      ['ArrowDown', stick.y < -0.4],
    ] as const)
      if (on) keys()?.add(code)
      else keys()?.delete(code)
  }
  const follow = (e: PointerEvent) => {
    if (e.pointerId !== finger) return
    const r = ring.getBoundingClientRect()
    lean(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2)
  }
  ring.addEventListener('pointerdown', (e) => {
    if (finger >= 0) return
    finger = e.pointerId
    ring.setPointerCapture(finger)
    ring.classList.add('held')
    follow(e)
  })
  ring.addEventListener('pointermove', follow)
  ring.addEventListener('lostpointercapture', (e) => {
    if (e.pointerId !== finger) return
    finger = -1
    ring.classList.remove('held')
    lean(0, 0)
  })

  const open = (on: boolean) => {
    sheet.hidden = !on
    more.setAttribute('aria-expanded', String(on))
    more.innerHTML = icon(on ? 'close' : 'menu')
  }
  more.addEventListener('click', () => open(!!sheet.hidden))
  // Choosing an entry or touching the picture puts the menu away.
  document.addEventListener('pointerdown', (e) => {
    if (!sheet.hidden && !(e.target as Element).closest('#sheet,#more')) open(false)
  })
  sheet.addEventListener('click', (e) => {
    if ((e.target as Element).closest('button')) open(false)
  })
  find('jump').addEventListener('click', jump)
  return stick
}
