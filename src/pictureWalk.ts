import { picturePuzzle } from './picturePuzzle.ts'
import { pictureTrail } from './pictureTrail.ts'
import { pictureMedia } from './pictureMedia.ts'
import { picturePass } from './picturePass.ts'
import { pictureBoat } from './pictureBoat.ts'
import { pictureClock } from './pictureClock.ts'
import { pictureDining } from './pictureDining.ts'
import { pictureHelm } from './pictureHelm.ts'
import { pictureRadio } from './pictureRadio.ts'
import { pictureZoom } from './pictureZoom.ts'
import { pictureSounds } from './pictureSounds.ts'
const stops = [
  [
    'stairs',
    'A-Deck',
    'Große Freitreppe',
    'Tippe auf die Uhr über dem Treppenabsatz.',
    50,
    52,
    'Über der Uhr wölbt sich die Glaskuppel. Sie lässt Tageslicht ins Treppenhaus fallen.',
  ],
  [
    'dining',
    'D-Deck',
    'Speisesaal',
    'Finde die gefaltete Serviette ganz vorn rechts.',
    90,
    81,
    'Der Speisesaal der ersten Klasse erstreckt sich über die gesamte Schiffsbreite.',
  ],
  [
    'wireless',
    'Bootsdeck',
    'Funkraum',
    'Suche das runde Messgerät unter dem Rufzeichen MGY.',
    60,
    41,
    'MGY ist das Rufzeichen der Titanic. Hier laufen auch die Eiswarnungen ein.',
  ],
  [
    'bridge',
    'Bootsdeck',
    'Kommandobrücke',
    'Tippe auf die Nabe des Steuerrads.',
    50,
    67,
    'Links steht der Maschinentelegraf. Mit ihm geben die Offiziere Fahrtbefehle an den Maschinenraum weiter.',
  ],
  [
    'boat',
    'Bootsdeck',
    'An der Reling',
    'Wo ist das weiße Rettungsboot am rechten Bildrand?',
    82,
    65,
    'Die gebogenen Davits tragen die Boote und helfen der Besatzung, sie zu Wasser zu lassen.',
  ],
] as const
const get = (id: string) => document.getElementById(id)!
const image = get('scene') as HTMLImageElement
const puzzleOpen = get('puzzleOpen') as HTMLButtonElement
picturePuzzle(puzzleOpen, image)
const ring = get('ring')
const back = get('back') as HTMLButtonElement
const hint = get('hint') as HTMLButtonElement
const next = get('next')
const storageKey = 'titanic.pictureWalk.v1'
const view = get('view')
const loadState = get('loadState')
const zoomButton = get('zoom') as HTMLButtonElement
const zoom = pictureZoom(view, get('slide'), zoomButton)
let failed = false
function loadImage(id: string, title: string) {
  const retry = failed && image.dataset.id === id
  zoom.reset()
  puzzleOpen.disabled = zoomButton.disabled = true
  failed = false
  image.dataset.id = id
  image.alt = title
  loadState.hidden = false
  loadState.textContent = 'Bild wird geladen …'
  view.setAttribute('aria-label', title + ' · Bild wird geladen')
  image.src = pictureMedia[id] ?? './rundgang/' + id + '.jpg' + (retry ? '?retry=' + Date.now() : '')
}
image.onload = () => {
  puzzleOpen.disabled = zoomButton.disabled = false
  loadState.hidden = true
  view.setAttribute('aria-label', image.alt + ' · Detail im Bild finden')
}
image.onerror = () => {
  failed = true
  loadState.textContent = 'Bild fehlt · Zum erneuten Laden tippen'
  view.setAttribute('aria-label', loadState.textContent)
}
let current = 0
const found = new Set<number>()
try {
  const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
  if (Array.isArray(saved?.found)) {
    for (const i of saved.found) if (Number.isInteger(i) && stops[i]) found.add(i)
    if (Number.isInteger(saved.current) && stops[saved.current]) current = saved.current
  }
} catch {
  // Private browsing or damaged data must not block the first picture.
}
const markers = stops.map(([, , title], index) => {
  const marker = document.createElement('button')
  marker.title = title
  marker.onclick = () => {
    current = index
    show()
  }
  get('stops').append(marker)
  return marker
})
function show() {
  markers.forEach((button, index) => {
    const done = found.has(index)
    button.classList.toggle('done', done)
    button.textContent = done ? '✓' : String(index + 1)
    button.setAttribute('aria-label', index + 1 + ' · ' + button.title + (done ? ' · gefunden' : ' · offen'))
    if (current === index) button.setAttribute('aria-current', 'step')
    else button.removeAttribute('aria-current')
  })
  try {
    localStorage.setItem(storageKey, JSON.stringify({ current, found: [...found] }))
  } catch {
    // Keep playing in memory.
  }
  const [id, deck, title, clue, x, y, story] = stops[current]
  get('boatOpen').hidden = id !== 'boat'
  get('clockOpen').hidden = id !== 'stairs'
  get('diningOpen').hidden = id !== 'dining'
  get('helmOpen').hidden = id !== 'bridge'
  get('radioOpen').hidden = id !== 'wireless'
  const solved = found.has(current)
  if (image.dataset.id !== id) loadImage(id, title)
  ring.style.left = x + '%'
  ring.style.top = y + '%'
  ring.hidden = !solved
  get('score').textContent = found.size + ' / 5 Spuren'
  get('deck').textContent = deck + ' · Bild ' + (current + 1)
  document.querySelector('h1')!.textContent = title
  get('message').textContent = solved ? (found.size === 5 ? 'Alle Spuren gefunden! ' : '') + story : clue
  back.disabled = current === 0
  hint.disabled = solved
  hint.textContent = 'Tipp'
  next.textContent = current < 4 ? 'Weiter →' : found.size === 5 ? 'Noch mal' : 'Offene Spur'
}
// A hint or a solved detail can sit outside the centre of the original frame.
zoomButton.addEventListener('click', () => {
  if (!ring.hidden) zoom.reveal(stops[current][4], stops[current][5])
})
function solve() {
  found.add(current)
  show()
}
view.onclick = (event) => {
  if (failed) return loadImage(stops[current][0], stops[current][2])
  if (!loadState.hidden) return
  if (found.has(current)) return
  const rect = image.getBoundingClientRect()
  const [, , , clue, x, y] = stops[current]
  const distance = Math.hypot(
    event.clientX - rect.left - (rect.width * x) / 100,
    event.clientY - rect.top - (rect.height * y) / 100,
  )
  const tolerance = Math.max(30, Math.min(view.clientWidth * 0.15, rect.width * 0.105))
  if (!event.detail || distance <= tolerance) solve()
  else get('message').textContent = 'Schau noch einmal. ' + clue
}
hint.onclick = () => {
  if (!ring.hidden) return solve()
  zoom.reveal(stops[current][4], stops[current][5])
  ring.hidden = false
  hint.textContent = 'Auflösen'
}
back.onclick = () => {
  if (current > 0) current--
  show()
}
next.onclick = () => {
  if (current < 4) current++
  else if (found.size < 5) current = stops.findIndex((_, i) => !found.has(i))
  else {
    found.clear()
    current = 0
  }
  show()
}
show()
function visit(index: number) {
  current = index
  show()
}
pictureTrail(
  visit,
  stops.map((stop) => stop[2]),
)
const stamp = picturePass(visit, found, show)
pictureSounds(get('quiz') as HTMLButtonElement)
pictureRadio(get('radioOpen'), () => stamp('radio'))
pictureHelm(get('helmOpen'), () => stamp('helm'))
pictureDining(get('diningOpen'), () => stamp('dining'))
pictureClock(get('clockOpen'), () => stamp('clock'))
pictureBoat(get('boatOpen'), () => stamp('boat'))
