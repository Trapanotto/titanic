// Controls for fingers. The left thumb walks with a stick, the right one looks
// around and answers the single action on offer. Everything that is needed
// once in a while waits behind one button, so that the ship fills the screen.
import { icon } from './icons.ts'

export type Stick = { x: number; y: number; run: boolean; crawl: boolean }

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
  ['Springen', 'Doppelpfeil nach oben'],
  ['Kriechen · Aufrichten', 'Doppelpfeil nach unten antippen'],
  ['An der Reling über Bord', 'Springen'],
  ['Ziel im Grundriss wählen', 'Minikarte antippen'],
  ['Außenansicht und Fotomodus zoomen', 'Zwei Finger'],
  ['Kamerahöhe im Fotomodus', 'Doppelpfeil gedrückt halten'],
  ['Deckplan, Wege und Weiteres', 'Menü oben rechts'],
]

export function touchControls(hud: HTMLElement, jump: () => void) {
  const stick: Stick = { x: 0, y: 0, run: false, crawl: false }
  document.documentElement.classList.add('touch')
  hud.insertAdjacentHTML(
    'beforeend',
    '<div id="stick" aria-hidden="true"><i></i></div>' +
      '<button id="crawl" aria-label="Kriechen" aria-pressed="false">' +
      icon('jump') +
      '</button>' +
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
    crawl = find('crawl'),
    leap = find('jump') as HTMLButtonElement,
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
    ring.classList.toggle('run', stick.run && !stick.crawl)
    const shown = far ? (share * reach) / far : 0
    knob.style.transform = `translate(${dx * shown}px,${dy * shown}px)`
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
  // A modal, a change of mode or a hidden tab can interrupt a drag
  // before the browser sends a pointer-up event.
  function releaseStick() {
    if (finger < 0) return
    const id = finger
    finger = -1
    if (ring.hasPointerCapture(id)) ring.releasePointerCapture(id)
    ring.classList.remove('held', 'run')
    stick.x = stick.y = 0
    stick.run = false
    knob.style.transform = ''
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
    ring.addEventListener(type, (e) => {
      if (e.pointerId === finger) releaseStick()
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
  // A toggle leaves both thumbs free for walking and looking around.
  // Releasing the stick alone must not stand the visitor up.
  function crouch(on: boolean) {
    if (stick.crawl === on) return
    stick.crawl = on
    ring.classList.toggle('run', stick.run && !on)
    crawl.setAttribute('aria-pressed', String(on))
    leap.disabled = on
  }
  function reset() {
    releaseStick()
    crouch(false)
  }
  function walking(on: boolean) {
    if (crawl.hidden === !on) return
    crawl.hidden = leap.hidden = !on
    if (!on) crouch(false)
  }
  crawl.addEventListener('click', () => crouch(!stick.crawl))
  leap.addEventListener('click', jump)
  return { stick, reset, walking }
}
