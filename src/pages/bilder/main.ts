/** Picture walk: five rooms, a clue to find in each, and the small games that belong to them. */
import { $, button, calm, icon, sheet } from '../ui.ts'
import { isInt, store } from '../store.ts'
import { media, offline } from '../offline.ts'
import { stops, type Duty } from './stops.ts'
import { lens } from './zoom.ts'

const disk = store('titanic.bilder.')
const view = $<HTMLButtonElement>('view'), image = $<HTMLImageElement>('scene'), ring = $('ring'), state = $('loadState')
const zoomButton = $<HTMLButtonElement>('zoom'), main = $<HTMLButtonElement>('act'), duty = $<HTMLButtonElement>('duty'), message = $('message')
const back = $<HTMLButtonElement>('back'), ahead = $<HTMLButtonElement>('ahead')
back.innerHTML = icon.back; ahead.innerHTML = icon.next; $('menuOpen').innerHTML = icon.menu

let current = 0
const found = new Set<number>(), stamps = new Set<Duty>()
{
  const saved = disk.read('rundgang', 'titanic.pictureWalk.v1') as { current?: unknown; found?: unknown } | null
  if (Array.isArray(saved?.found)) for (const i of saved.found) if (isInt(i, 0, 4)) found.add(i)
  if (isInt(saved?.current, 0, 4)) current = saved.current
  const pass = disk.read('bordpass', 'titanic.picturePass.v1')
  if (Array.isArray(pass)) for (const s of stops) if (pass.includes(s.duty)) stamps.add(s.duty)
}

// ---- the picture ---------------------------------------------------------------
const move = (by: number) => { const to = current + by; if (to >= 0 && to < stops.length) go(to) }
const zoom = lens(view, $('slide'), zoomButton, move)
const sources = [...document.querySelectorAll<HTMLSourceElement>('#slide source')], sizes = image.sizes
let failed = false, shown = '', from = 0
function load(id: string, retry = false) {
  shown = id; failed = false
  zoom.reset()
  zoomButton.disabled = true
  state.hidden = false; state.textContent = 'Bild wird geladen …'
  image.style.opacity = '0'
  if (offline) { for (const s of sources) s.remove(); image.removeAttribute('srcset'); image.src = media[id]; return }
  const q = retry ? '?' + Date.now() : '', set = (type: string) => [800, 1600].map(w => `./bilder/${id}-${w}.${type}${q} ${w}w`).join(', ')
  for (const s of sources) { s.sizes = sizes; s.srcset = set(s.type.slice(6)) }
  image.sizes = sizes; image.srcset = set('jpg'); image.src = `./bilder/${id}-800.jpg${q}`
}
image.onload = () => {
  zoomButton.disabled = false
  const first = !state.hidden
  state.hidden = true
  image.style.opacity = ''
  if (first && !calm()) image.animate([{ opacity: 0, transform: `translateX(${from * 5}%)` }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'ease-out' })
}
image.onerror = () => { failed = true; state.hidden = false; state.textContent = 'Bild fehlt. Zum erneuten Laden tippen.' }
// The magnifier needs the large file, also on small screens.
zoomButton.addEventListener('click', () => {
  if (!ring.hidden) zoom.reveal(stops[current].x, stops[current].y)
  if (!offline && view.classList.contains('zoomed')) for (const s of [...sources, image]) s.sizes = '1600px'
})

// ---- state ----------------------------------------------------------------------
const markers = stops.map((s, i) => {
  const b = button('', () => go(i), 'stop')
  b.title = s.title
  ahead.before(b)
  return b
})
function show() {
  disk.write('rundgang', { current, found: [...found] })
  const s = stops[current], solved = found.has(current)
  markers.forEach((b, i) => {
    const done = found.has(i)
    b.classList.toggle('done', done)
    b.innerHTML = `<i>${done ? '✓' : i + 1}</i>`
    b.setAttribute('aria-label', `${i + 1} · ${stops[i].title} · ${done ? 'gefunden' : 'offen'}`)
    if (i === current) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current')
  })
  if (shown !== s.id) load(s.id)
  image.alt = s.title
  view.setAttribute('aria-label', s.title + (solved ? '' : ' · Detail im Bild finden'))
  ring.style.left = s.x + '%'; ring.style.top = s.y + '%'
  ring.hidden = !solved; ring.classList.toggle('found', solved)
  $('deck').textContent = `${s.deck} · ${found.size} / 5 Spuren`
  $('title').textContent = s.title
  message.textContent = solved ? (found.size === 5 ? 'Alle Spuren gefunden! ' : '') + s.story : s.clue
  back.disabled = current === 0; ahead.disabled = current === stops.length - 1
  duty.textContent = s.game + (stamps.has(s.duty) ? ' ✓' : '')
  main.textContent = !solved ? 'Tipp' : current < 4 ? 'Weiter' : found.size === 5 ? 'Noch einmal' : 'Offene Spur'
}
function go(to: number) { from = Math.sign(to - current); current = to; show() }
function solve() { found.add(current); show() }
view.onclick = e => {
  if (failed) return load(stops[current].id, true)
  if (!state.hidden || found.has(current)) return
  const r = image.getBoundingClientRect(), s = stops[current]
  const far = Math.hypot(e.clientX - r.left - (r.width * s.x) / 100, e.clientY - r.top - (r.height * s.y) / 100)
  // Without a pointer (keyboard, screen reader) the button itself is the answer.
  if (!e.detail || far <= Math.max(30, Math.min(view.clientWidth * 0.15, r.width * 0.105))) solve()
  else message.textContent = 'Schau noch einmal. ' + s.clue
}
main.onclick = () => {
  if (!found.has(current)) {
    if (!ring.hidden) return solve()
    zoom.reveal(stops[current].x, stops[current].y)
    ring.hidden = false
    main.textContent = 'Auflösen'
  } else if (current < 4) go(current + 1)
  else if (found.size < 5) go(stops.findIndex((_, i) => !found.has(i)))
  else { found.clear(); go(0) }
}
back.onclick = () => move(-1)
ahead.onclick = () => move(1)
addEventListener('keydown', e => {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]') || view.classList.contains('zoomed')) return
  if (e.key === 'ArrowLeft') move(-1); else if (e.key === 'ArrowRight') move(1); else return
  e.preventDefault()
})

// ---- games: each is its own small download -----------------------------------------
const stamp = (d: Duty) => () => { if (!stamps.has(d)) { stamps.add(d); disk.write('bordpass', [...stamps]); show() } }
const GAMES: Record<Duty, () => Promise<unknown>> = {
  clock: () => import('./clock.ts').then(m => m.open(stamp('clock'))),
  dining: () => import('./dining.ts').then(m => m.open(stamp('dining'))),
  radio: () => import('./radio.ts').then(m => m.open(stamp('radio'))),
  helm: () => import('./helm.ts').then(m => m.open(stamp('helm'))),
  boat: () => import('./boat.ts').then(m => m.open(stamp('boat'))),
}
const start = (game: () => Promise<unknown>) => void game().catch(e => { console.warn(e); message.textContent = 'Laden fehlgeschlagen. Bitte die Verbindung prüfen und noch einmal tippen.' })
duty.onclick = () => start(GAMES[stops[current].duty])

const pass = () => import('./pass.ts').then(m => m.open({
  found, stamps,
  play(i) { go(i); start(GAMES[stops[i].duty]) },
  merged() { disk.write('bordpass', [...stamps]); show() },
}))
const menu = sheet('Menü', '<div class="rows"></div>')
const rows = menu.dialog.querySelector('.rows')!
const entry = (text: string, game: () => Promise<unknown>) => { const b = button(text, () => { menu.close(); start(game) }); rows.append(b); return b }
const link = (text: string, href: string) => { const a = document.createElement('a'); a.className = 'b'; a.href = href; a.textContent = text; rows.append(a); return a }
const passRow = entry('', pass)
entry('Claras Spur', () => import('./trail.ts').then(m => m.open(go)))
entry('Hörquiz', () => import('./quiz.ts').then(m => m.open()))
entry('Bordecho', () => import('./echo.ts').then(m => m.open()))
const puzzle = entry('Bildpuzzle', () => import('./puzzle.ts').then(m => m.open(image, stops[current])))
if (offline) rows.append(button('Das letzte Boot', () => { menu.close(); dispatchEvent(new Event('rettung')) }))
else {
  link('Das letzte Boot', './rettung.html')
  link('Hauptmenü', './')
  if (import.meta.env.PROD) link('Offline-Datei laden', './Titanic-Offline.html').download = ''
}
$('menuOpen').onclick = () => {
  passRow.textContent = `Bordpass · ${stamps.size} / 5`
  puzzle.disabled = !image.complete || !image.naturalWidth
  menu.open()
}
show()

// A shared link with a travel code opens the pass and only previews what would be added.
const shared = () => { if (/^#reise=\d{6}$/.test(location.hash)) start(() => pass().then(() => import('./pass.ts')).then(m => m.incoming(location.hash.slice(7)))) }
if (!offline) { shared(); addEventListener('hashchange', shared) }
