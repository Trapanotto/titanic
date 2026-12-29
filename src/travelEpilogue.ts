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

export function travelEpilogue(role: Role, choices: number[]) {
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
  return `<p class="travel-ending">${ending} ${object}</p>
  <details class="travel-keepsake">
    <summary>${book ? 'Das Notizbuch aufschlagen' : 'Das Familienfoto umdrehen'}</summary>
    <div class="memory-paper ${book ? 'ruled' : 'print-back'}">
      <strong>${book ? 'Aus meinem Heft' : 'Auf der Rückseite'}</strong>
      ${pages.map(([date, text]) => `<p><b>${date}</b>${text}</p>`).join('')}
    </div>
  </details>`
}
