import { morsePulses } from './morse.ts'

// What went through the headphones in the night of 14 to 15 April 1912. The
// call signs and the course of events are documented. The wording is given in
// substance, not as a quotation.
export type Signal = {
  time: string
  from: string
  // What is keyed audibly: call signs and the operators' abbreviations.
  code: string
  // Every spark set had a note of its own.
  hz: number
  // Weak stations are far away.
  force: number
  text: string
  // The visitor's hand is on the key.
  send?: string
}
const own = { hz: 731, force: 0.18 }
export const night: Signal[] = [
  {
    time: '22.55 Uhr',
    from: 'Californian · MWL',
    code: 'MGY DE MWL',
    hz: 412,
    force: 0.2,
    text: 'Hallo, alter Junge. Wir haben gestoppt und sind von Eis umgeben.',
  },
  {
    time: '22.56 Uhr',
    from: 'Titanic · MGY',
    code: 'DDD MWL',
    ...own,
    text: 'Seien Sie still, ich arbeite mit Cape Race! Private Telegramme stapeln sich, die Eiswarnung erreicht die Brücke nicht.',
  },
  {
    time: '0.15 Uhr',
    from: 'Titanic · MGY',
    code: 'CQD MGY',
    ...own,
    send: 'CQD senden',
    text: 'An alle: Hier Titanic. Wir sind mit einem Eisberg zusammengestoßen und brauchen sofort Hilfe. 41° 44′ Nord, 50° 24′ West.',
  },
  {
    time: '0.25 Uhr',
    from: 'Carpathia · MPA',
    code: 'MGY DE MPA',
    hz: 548,
    force: 0.13,
    text: 'Wissen Sie, dass Cape Race Nachrichten für Sie hat? … Eisberg? Wir wenden und kommen, so schnell wir können. 58 Meilen.',
  },
  {
    time: '0.25 Uhr',
    from: 'Titanic · MGY',
    code: 'CQD MGY',
    ...own,
    send: 'Position berichtigen',
    text: 'Berichtigte Position: 41° 46′ Nord, 50° 14′ West. Bitte sofort kommen, wir sind mit einem Eisberg zusammengestoßen.',
  },
  {
    time: '0.45 Uhr',
    from: 'Titanic · MGY',
    code: 'SOS SOS MGY',
    ...own,
    send: 'SOS senden',
    text: 'Das neue Notzeichen, neben dem alten CQD. „Vielleicht ist es die letzte Gelegenheit, es zu benutzen“, soll der zweite Funker gescherzt haben.',
  },
  {
    time: '1.10 Uhr',
    from: 'Olympic · MKC',
    code: 'MGY DE MKC',
    hz: 655,
    force: 0.06,
    text: 'Das Schwesterschiff ist 500 Meilen entfernt: Steuern Sie nach Süden, uns entgegen? – Nein. Wir bringen die Frauen in die Boote.',
  },
  {
    time: '1.45 Uhr',
    from: 'Titanic · MGY',
    code: 'MPA DE MGY',
    ...own,
    send: 'Carpathia rufen',
    text: 'Kommen Sie so schnell wie möglich. Der Maschinenraum läuft voll, bis zu den Kesseln.',
  },
  {
    time: '2.17 Uhr',
    from: 'Virginian · MGN',
    code: 'CQ',
    hz: 731,
    force: 0.035,
    text: 'Nur noch zwei schwache Zeichen, dann bricht der Ruf der Titanic ab. Kein Schiff hört sie wieder.',
  },
]
const gap = 1.1
const letters = 26

export class RadioNight {
  index = -1
  // Seconds since the present signal began.
  private since = 0
  private length = 0
  private waiting = false
  get running() {
    return this.index >= 0
  }
  get signal() {
    return night[this.index] as Signal | undefined
  }
  // What the visitor is asked to do next.
  get prompt() {
    return this.waiting ? night[this.index + 1].send : undefined
  }
  // The text appears as the operator writes it down.
  get written() {
    const s = this.signal
    if (!s) return ''
    return s.text.slice(0, Math.max(0, Math.floor((this.since - 0.5) * letters)))
  }
  start() {
    this.index = -1
    this.waiting = false
    return this.next()
  }
  stop() {
    this.index = -1
    this.waiting = false
  }
  private next(): Signal {
    this.index++
    this.since = 0
    this.waiting = false
    const s = night[this.index]
    this.length =
      Math.max(morsePulses(s.code).at(-1)![1], 0.5 + s.text.length / letters) + s.text.length * 0.022 + gap
    return s
  }
  // Returns the signal that begins now, or 'end' after the last one.
  update(dt: number): Signal | 'end' | undefined {
    if (!this.running || this.waiting) return
    this.since += dt
    if (this.since < this.length) return
    if (this.index === night.length - 1) {
      this.stop()
      return 'end'
    }
    if (night[this.index + 1].send) {
      this.waiting = true
      return
    }
    return this.next()
  }
  press() {
    return this.waiting ? this.next() : undefined
  }
}
