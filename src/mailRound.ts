import { Navigator, type Position } from './navigator.ts'
import { tourStops } from './tourStops.ts'

// A fictional consignment. All clues travel with the parcel, including
// after a reload, so the visitor never needs to memorise an earlier panel.
const puzzles = [
  {
    note: 'Messrs. Carter & Co.\n36 Broadway\nNew York, N.Y.',
    question: 'Die Adresse ist noch lesbar. In welches Fach gehört die Sendung?',
    options: ['Boston', 'New York', 'Chicago'],
    answer: 1,
    hint: 'Die letzte Zeile auf dem Umschlag nennt den Zielort.',
  },
  {
    note: 'Waage mit Schale   26 oz\nLeere Schale        4 oz',
    question: 'Wie viel wiegt die Sendung allein?',
    options: ['22 oz', '26 oz', '30 oz'],
    answer: 0,
    hint: 'Ziehe das Gewicht der leeren Schale vom Gesamtgewicht ab.',
  },
  {
    note: 'NEW YORK · 22 oz\nAn Carter & Co.',
    question: 'Welcher Eintrag im Paketbuch passt zu Zielort und Gewicht?',
    options: ['41 · Boston · 22 oz', '42 · New York · 26 oz', '43 · New York · 22 oz'],
    answer: 2,
    hint: 'Vergleiche beide Angaben. Auch in Boston gibt es ein Paket mit 22 oz.',
  },
  {
    note: 'Paket Nr. 43 · NEW YORK\nSack A   31–40\nSack B   41–50\nSack C   51–60',
    question: 'Der Postbeamte wartet am Kettenzug. Welchen Sack gibst du ihm?',
    options: ['Sack A', 'Sack B', 'Sack C'],
    answer: 1,
    hint: 'Die Nummer auf dem Paket muss im Nummernbereich des Sacks liegen.',
  },
]

export const mailStops = [
  ['Briefsortierung', 'Adresse lesen'],
  ['Einschreiben und Waage', 'Paket wiegen'],
  ['Paketbuch', 'Eintrag suchen'],
  ['Postsäcke auf Orlop', 'Sack auswählen'],
  ['Kettenzug', 'Postsack heben'],
].map(([name, action]) => ({
  point: tourStops.find((s) => s.id === 'mail' && s.name === name)!,
  action,
}))

export class MailRound extends Navigator {
  readonly index: number
  constructor(index = 0) {
    const { point } = mailStops[index]
    super(point.goal, { ...point, label: `${index + 1}/${mailStops.length} · ${point.name}` })
    this.index = index
  }
  override reached() {
    return false
  }
  station(id: string, p: Position & { yaw: number }) {
    if (id !== 'mail') return
    const { point, action } = mailStops[this.index]
    if (Math.hypot(p.x - point.x, p.z - point.z) > 0.56) return
    const toward = { x: p.x - Math.sin(point.yaw), z: p.z - Math.cos(point.yaw) }
    const ready = Math.cos(p.yaw - point.yaw) > 0.75
    return { toward, distance: 0, label: ready ? action : 'Zum Arbeitsplatz drehen', ready }
  }
  get puzzle(): (typeof puzzles)[number] | undefined {
    return puzzles[this.index]
  }
  following() {
    if (this.index + 1 < mailStops.length) return new MailRound(this.index + 1)
  }
}

export function mailPanel(round: MailRound) {
  const { note, question, options } = round.puzzle!
  return `<small>Postdienst · Aufgabe ${round.index + 1}/${mailStops.length}</small>
    <h2 id="modalTitle">${mailStops[round.index].action}</h2>
    <section class="mail-slip"><div class="mail-head">R.M.S. Titanic <b>Royal Mail</b></div>
    <div class="mail-note">${note}</div></section><p>${question}</p>
    <div class="mail-choices">${options.map((text, i) => `<button data-mail-answer="${i}">${text}</button>`).join('')}</div>
    <p id="mailHint" role="status"></p>`
}
