import { code, depthScale, type Room } from './manifest.ts'
import type { Walker } from './passages.ts'

const desks = [
  [
    'Bücherstapel',
    'Lesezeichen herausziehen',
    'Ein Band mit ausgefranster grüner Seide. Auf Seite 84 hat jemand den Rand mit winzigen Schiffen gefüllt.',
    'Auf der Rückseite steht eine Wette. Wer zuerst Land sieht, bekommt das Buch.',
  ],
  [
    'Familienfotografie',
    'Fotografie umdrehen',
    'Drei Kinder sitzen auf einer Mauer. Das jüngste hat während der Aufnahme den Kopf gedreht.',
    '„Für Papa. Die Zahnlücke ist schon wieder zu, bis du zurückkommst.“',
  ],
  [
    'Kassenbuch',
    'Kassenbuch aufschlagen',
    'Eine lange Spalte Zahlen in schwarzer Tinte. Eine einzige Zeile ist mit Rot unterstrichen.',
    '„Erster Verdienst drüben – davon kaufe ich Mutter eine Brille.“',
  ],
  [
    'Reisehut',
    'Hutband anheben',
    'Unter dem blauen Band raschelt Papier. Es ist ein fein gefalteter Stadtplan.',
    'Ein Bleistiftstrich führt vom Pier zu einer Bäckerei. Daneben steht „Hier fragt man nach Lina“.',
  ],
]
export const deskStyle = (c: Room) => (c.number * 5 + c.deck) % desks.length
export function byDesk(c: Room, p: Pick<Walker, 'z' | 'yaw'>) {
  return (
    c.kind === 'class1' &&
    c.number > 0 &&
    (p.z - c.z) * c.dir > 1.85 * depthScale(c) &&
    Math.cos(p.yaw) * c.dir < -0.86
  )
}
export function deskLabel(c: Room) {
  return desks[deskStyle(c)][0] + ' ansehen'
}
export function keepsake(c: Room) {
  const [name, turn, front, back] = desks[deskStyle(c)]
  const notes = [
    ['Marta', 'Ich nehme das Brot mit an Deck. Hier unten schwankt die Tasse im Unterteller.'],
    ['Paul', 'Heute habe ich im Gang endlich den Mann getroffen, der jeden Morgen so laut niest.'],
    ['Elise', 'Die Luft schmeckt nach Salz. Ich habe ein Stück vom blauen Band für dich aufgehoben.'],
    ['Friedrich', 'Beim nächsten Halt sind wir es, die am Kai nach einem vertrauten Gesicht suchen.'],
    ['Ruth', 'In der Tasche meines Mantels ist noch Sand von unserem letzten Spaziergang.'],
  ]
  const [author, line] = notes[(c.number + c.deck * 2) % notes.length]
  return `<small>Kabine ${code(c)} · Fiktive Erinnerung</small><h2 id="modalTitle">${name}</h2>
 <section class="ship-story"><div class="keepsake">${front}</div>
 <details><summary>${turn}</summary><p>${back}</p></details>
 <details><summary>Brief aus ${code(c)} öffnen</summary><p>Meine Liebe,</p><p>${line}</p><p>Bis bald, <em>${author}</em></p></details></section>`
}
