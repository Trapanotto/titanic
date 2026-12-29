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
const ring = get('ring')
const back = get('back') as HTMLButtonElement
const hint = get('hint') as HTMLButtonElement
const next = get('next')
let current = 0
const found = new Set<number>()
function show() {
  const [id, deck, title, clue, x, y, story] = stops[current]
  const solved = found.has(current)
  if (image.dataset.id !== id) {
    image.dataset.id = id
    image.src = './rundgang/' + id + '.jpg'
    image.alt = title
  }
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
function solve() {
  found.add(current)
  show()
}
get('view').onclick = (event) => {
  if (found.has(current)) return
  const rect = image.getBoundingClientRect()
  const [, , , clue, x, y] = stops[current]
  const distance = Math.hypot(
    event.clientX - rect.left - (rect.width * x) / 100,
    event.clientY - rect.top - (rect.height * y) / 100,
  )
  if (!event.detail || distance <= Math.max(30, rect.width * 0.105)) solve()
  else get('message').textContent = 'Schau noch einmal. ' + clue
}
hint.onclick = () => {
  if (!ring.hidden) return solve()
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
export {}
