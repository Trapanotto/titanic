import { morsePulses } from './morse.ts'
import { tourStops } from './tourStops.ts'

const station = (id: string, name: string, label: string) => ({
  ...tourStops.find((s) => s.id === id && s.name === name)!,
  label,
})
export const offices = {
  writing: station('writing', 'Sekretär', 'Schreibtisch · A-Deck'),
  purser: station('purser', 'Auskunftsschalter', 'Zahlmeister · C-Deck'),
  wireless: station('wireless', 'Morsetaste', 'Funkstation · Bootsdeck'),
}

// The player can see the exact spelling before folding the paper. Never
// silently truncate a letter or carry text the key cannot reproduce.
export function wireCopy(note: string) {
  const text = note
    .normalize('NFC')
    .toUpperCase()
    .replace(/Ä/g, 'AE')
    .replace(/Ö/g, 'OE')
    .replace(/Ü/g, 'UE')
    .replace(/ẞ/g, 'SS')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[.!?]+/g, ' STOP ')
    .replace(/[,;:’'“”„"–—-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  const warning = !/[\p{L}\p{N}]/u.test(note)
    ? 'Für ein Telegramm genügen ein paar Worte.'
    : /[^A-Z0-9 ]/.test(text)
      ? 'Bitte nur Buchstaben, Zahlen und einfache Satzzeichen verwenden.'
      : text.length > 48
        ? 'Für ein Telegramm bitte auf 48 Zeichen kürzen. Der Brief darf länger sein.'
        : ''
  return { text, warning }
}

export function atCounter(p: { x: number; z: number; yaw: number }) {
  // Public side of the enquiry counter, beside the pneumatic tube.
  return p.x > -0.86 && p.x < 1.48 && p.z > 0.82 && p.z < 3.12 && Math.cos(p.yaw) > 0.48
}

export class Telegram {
  stage: keyof typeof offices | 'sending' | 'receipt' = 'writing'
  text = ''
  private end = 0
  get next() {
    return this.stage === 'sending' || this.stage === 'receipt' ? undefined : offices[this.stage]
  }
  take(note: string) {
    const { text, warning } = wireCopy(note)
    if (warning || this.stage !== 'writing') return false
    this.text = text
    this.stage = 'purser'
    return true
  }
  stamp() {
    if (this.stage !== 'purser') return false
    this.stage = 'wireless'
    return true
  }
  start(now: number) {
    if (this.stage !== 'wireless') return false
    this.end = now + 1000 * morsePulses(this.text).at(-1)![1]
    this.stage = 'sending'
    return true
  }
  remaining(now: number) {
    return Math.ceil(Math.max(0, this.end - now) / 1000)
  }
  acknowledge(now: number) {
    if (this.stage !== 'sending' || now < this.end) return false
    this.stage = 'receipt'
    return true
  }
  interrupt() {
    if (this.stage === 'sending') this.stage = 'wireless'
  }
  clear() {
    this.stage = 'writing'
    this.text = ''
  }
}
