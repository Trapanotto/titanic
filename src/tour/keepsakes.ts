/** Fictional keepsakes on the desks of the first class. Texts of version 1. */
import type { Room } from '../data/manifest.ts'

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
const deskStyle = (c: Room) => (c.number * 5 + c.deck) % desks.length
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
  return { name, turn, front, back, author, line }
}
