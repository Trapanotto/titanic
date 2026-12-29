import type { Role } from './travel.ts'

const memories = {
  first: 'Beim Porträt am Fenster rutschte Ada eine Locke in die Stirn. Genau da habe ich abgedrückt.',
  second:
    'Oskar kannte den Schluss der Geschichte schon auswendig. Den letzten Satz haben wir im Chor gelesen.',
  third:
    'Rosa zog den letzten Stich selbst fest. Jetzt sieht man nur noch von innen, wo der Ärmel eingerissen war.',
  crew: 'Als ich Theo bei der Ausgabe ablöste, hatte ich die Reihenfolge der Tische vergessen. Er zeichnete mir mit dem Finger einen Weg auf die Tischdecke.',
}
const messages = {
  first:
    'Ada und ich schrieben meinem Bruder, welche Farbe das Wasser kurz vor Sonnenuntergang hat. Wir einigten uns auf Pflaumenblau.',
  second:
    'Oskar und ich haben für meine neue Klasse eine Frage aufgeschrieben. Wie viele Geschichten passen auf ein Schiff?',
  third:
    'Für meine Schwester haben Rosa und ich eine kleine Zeichnung auf die Nachricht gesetzt. Zwei Nähnadeln wie die Zeiger einer Uhr.',
  crew: 'Theo und ich schrieben nach Hause, wie viele Schritte es von der Küche bis zum letzten Tisch sind. Beim Nachzählen kamen wir beide auf eine andere Zahl.',
}

const ink = {
  first:
    'M5 15H59V46H5Z M11 15V9H22V15 M25 15L29 8H40L44 15 M7 20H57 M7 41H57 M45 30A12 12 0 1 1 21 30A12 12 0 1 1 45 30 M41 30A8 8 0 1 1 25 30A8 8 0 1 1 41 30',
  second:
    'M32 15Q21 6 5 10V41Q18 37 32 46Q46 37 59 41V10Q43 6 32 15V46 M11 18Q19 16 26 20 M11 25Q19 23 26 27 M11 32Q19 30 26 34 M38 20Q45 16 53 18 M38 27Q45 23 53 25 M38 34Q45 30 53 32',
  third: 'M6 44L44 9Q58 0 49 14Z M43 15L48 10 M46 12C76 3 50 50 26 42S11 4 31 14S19 36 14 21',
  crew: 'M4 34H60L52 40H12Z M9 34A23 23 0 0 1 55 34 M32 11V6 M28 6H36 M17 26Q20 19 27 18 M5 45H59',
}

function recollections(role: Role, choices: number[]) {
  const [book, spot, listened, message, stairs, steward, stay] = choices
  const friend = role.friend
  const ending =
    stay === 0
      ? 'Du gibst die Namen weiter. Als der Wind eine Stimme verschluckt, wiederholt ' +
        friend +
        ' den letzten Namen.'
      : 'Du bleibst bei den Wartenden. ' + friend + ' beginnt leise von der Begegnung am Kai zu erzählen.'
  const object = book
    ? 'Das kleine Notizbuch steckt in deiner Tasche.'
    : 'Das Familienfoto steckt unter deiner Weste.'
  const first = listened
    ? 'Ich ließ ' + friend + ' ausreden. An diesen Satz erinnere ich mich noch genau. „' + role.voice + '“'
    : book
      ? 'Ich schlug das Heft auf. Auf der ersten freien Seite steht jetzt ein Name in einer anderen Handschrift. ' +
        friend +
        '.'
      : 'Als ich das Foto zeigte, erzählte ich ' + friend + ' von zu Hause. Sogar vom Knarren der Haustür.'
  const meeting = stairs
    ? 'Am Treppenaufgang wartete ' + friend + ' schon auf mich.'
    : 'Erst oben auf dem Bootsdeck entdeckte ich ' + friend + ' wieder.'
  const group = steward
    ? 'Der Steward brachte die Gruppe zu uns.'
    : 'Den Weg nach oben gingen wir mit der Gruppe zusammen.'
  const pages = [
    ['11. April · ' + role.places[spot], first],
    [
      '13. April · ' + (message ? 'Nachricht nach Hause' : role.friend),
      message ? messages[role.id] : memories[role.id],
    ],
    ['15. April · Bootsdeck', meeting + ' ' + group],
  ]
  return { pages, ending, object, book }
}

export function travelEpilogue(role: Role, choices: number[]) {
  const { pages, ending, object, book } = recollections(role, choices)
  return `<p class="travel-ending">${ending} ${object}</p>
  <details class="travel-keepsake">
    <summary>${book ? 'Das Notizbuch aufschlagen' : 'Das Familienfoto umdrehen'}</summary>
    <div class="memory-paper ${book ? 'ruled' : 'print-back'}">
      <svg width="54" height="44" viewBox="0 0 64 52" aria-hidden="true"><path d="${ink[role.id]}" stroke="#713c35" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" fill="none"/></svg>
      <strong>${book ? 'Aus meinem Heft' : 'Auf der Rückseite'}</strong>
      ${pages.map(([date, text]) => `<p><b>${date}</b>${text}</p>`).join('')}
    </div>
    <button data-trip="memories" type="button">Erinnerungen als Text speichern ↓</button>
  </details>`
}

export function downloadMemories(role: Role, choices: number[], name: string) {
  const { pages, ending, object } = recollections(role, choices)
  const text = [
    'R.M.S. Titanic · Fiktive Reise im April 1912',
    name + ' · ' + role.trade + ' · ' + role.cabin,
    ...pages.map(([date, note]) => date + '\n' + note),
    'Was bleibt\n' + ending + ' ' + object,
  ].join('\n\n')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
  link.download = 'Titanic-Erinnerungen-' + role.id + '.txt'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10000)
}
