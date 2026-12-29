import { icon } from './icons.ts'

const modes = [
  {
    key: 'travel',
    icon: 'ticket',
    wish: 'Eine Geschichte erleben',
    name: 'Meine Reise',
    tag: 'Vier Rollen · Acht Kapitel',
    description:
      'Wähle eine Figur und stelle deine Bordkarte aus. Deine Entscheidungen bestimmen, wen du triffst und woran du dich im Epilog erinnerst.',
    start: 'Rolle wählen',
  },
  {
    key: 'tour',
    icon: 'compass',
    wish: 'Frei erkunden',
    name: 'Rundgang',
    tag: 'Ohne Zeitdruck',
    description:
      'Gehe durch die Räume und wechsle die Decks. Öffne den Deckplan, um dein nächstes Ziel selbst auszusuchen.',
    start: 'Rundgang starten',
  },
  {
    key: 'missions',
    icon: 'book',
    wish: 'Aufgaben lösen',
    name: 'Missionen',
    tag: 'Zwölf Aufträge',
    description:
      'Versuche dich im Funkraum oder übernimm den Postdienst. Ein Wegweiser führt dich von Station zu Station.',
    start: 'Auftrag aussuchen',
  },
  {
    key: 'night',
    icon: 'map',
    wish: 'Ein Rettungsboot erreichen',
    name: 'Die letzte Nacht',
    tag: 'Zeitdruck · Eigenes Spieltempo',
    description:
      'Lege die Weste an und finde den Weg aufs Bootsdeck. Mit „Weg folgen“ erreichst du die nächste Aufgabe. Für einen kurzen Einstieg kannst du eine einzelne Szene wählen.',
    start: 'Nachtmenü öffnen',
  },
  {
    key: 'movie',
    icon: 'play',
    wish: 'Zuschauen',
    name: 'Film',
    tag: '80 Sekunden',
    description:
      'Sieh dir den Untergang aus wechselnden Kameraperspektiven an. Du kannst den Film anhalten und zu einem anderen Zeitpunkt springen.',
    start: 'Film ansehen',
  },
]
export function entryGuide() {
  return `<section id="entryGuide"><small>Erste Schritte</small><h2 id="modalTitle">Was möchtest du tun?</h2>
    <div id="entryOptions" role="group" aria-label="Interesse">${modes.map(({ key, icon: glyph, wish }, i) => `<label data-interest="${key}"><input type="radio" name="entryWish" value="${key}" aria-controls="entryPreview" ${i === 0 ? 'checked' : ''}>${icon(glyph)}${wish}</label>`).join('')}</div>
    <div id="entryPreview" aria-live="polite"></div></section>`
}
export function mountEntryGuide() {
  const options = document.getElementById('entryOptions')!
  options.onchange = () => selectEntry(options.querySelector<HTMLInputElement>('input:checked')!.value)
  selectEntry('travel')
  options.querySelector<HTMLInputElement>('input:checked')!.focus({ preventScroll: true })
}
function selectEntry(key: string) {
  const mode = modes.find((item) => item.key === key)
  if (!mode) return
  const action =
    key === 'night'
      ? `<a href="./nacht.html">${mode.start} →</a>`
      : `<button data-action="${mode.key}">${mode.start} →</button>`
  const compact =
    key === 'tour'
      ? '<a href="./bilder.html">Bilderrundgang · Ohne 3D →</a>'
      : key === 'night'
        ? '<a href="./rettung.html">Auf der Karte spielen · Ohne 3D →</a>'
        : ''
  document.getElementById('entryPreview')!.innerHTML =
    `<small>${mode.tag}</small><h3>${mode.name}</h3><p>${mode.description}</p>${action}${compact}`
}
