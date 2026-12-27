import { morseLetter, morsePulses } from './morse.ts'
import { Navigator, type Position } from './navigator.ts'
import { tourStops } from './tourStops.ts'

export const radioDesk = tourStops.find((s) => s.id === 'wireless' && s.name === 'Morsetaste')!
export const lessons = [
  { title: 'Streifen lesen', call: 'MPA', ship: 'Carpathia', hz: 548 },
  { title: 'Nach Gehör', call: 'MKC', ship: 'Olympic', hz: 655 },
  { title: 'Antwort senden', call: 'MGY', ship: 'Titanic', hz: 731 },
]
const signs = (s: string) => s.replaceAll('.', '•').replaceAll('-', '−')
const strip = (s: string) => [...s].map((c) => signs(morseLetter(c))).join('   ')

export class RadioDrill extends Navigator {
  readonly index: number
  entered = ''
  partial = ''
  reveal: boolean
  constructor(index = 0) {
    super(radioDesk.goal, { ...radioDesk, label: `${index + 1}/${lessons.length} · ${lessons[index].title}` })
    this.index = index
    this.reveal = index !== 1
  }
  get lesson() {
    return lessons[this.index]
  }
  get sending() {
    return this.index === lessons.length - 1
  }
  get solved() {
    return this.entered === this.lesson.call
  }
  override reached() {
    return false
  }
  station(id: string, p: Position & { yaw: number }) {
    if (id !== radioDesk.id || Math.hypot(p.x - radioDesk.x, p.z - radioDesk.z) > 0.55) return
    const ready = Math.cos(p.yaw - radioDesk.yaw) > 0.78
    return {
      ready,
      distance: 0,
      toward: { x: p.x - Math.sin(radioDesk.yaw), z: p.z - Math.cos(radioDesk.yaw) },
      label: ready ? 'Funkübung öffnen' : 'Zur Morsetaste drehen',
    }
  }
  input(key: string) {
    if (this.solved) return false
    const letter = this.lesson.call[this.entered.length]
    if (this.sending) {
      const pattern = morseLetter(letter)
      if (key !== pattern[this.partial.length]) return false
      this.partial += key
      if (this.partial !== pattern) return true
      this.partial = ''
    } else if (key !== letter) return false
    this.entered += letter
    return true
  }
  following() {
    if (!this.sending) return new RadioDrill(this.index + 1)
  }
}

export function radioPanel(round: RadioDrill) {
  const { call, title } = round.lesson
  const keyboard = round.sending
    ? '<button data-key=".">• Punkt</button><button data-key="-">− Strich</button>'
    : [...'ACGKMPWY'].map((c) => `<button data-key="${c}">${c}<span>${strip(c)}</span></button>`).join('')
  return `<small>Funkübung · ${round.index + 1} / ${lessons.length}</small><h2 id="modalTitle">${title}</h2>
    <section id="radio-practice">
    <p>${round.sending ? 'Gib MGY für die Titanic ein. Nach jedem vollständigen Buchstaben springt die Taste weiter.' : 'Entziffere das Rufzeichen. Wähle nacheinander drei Buchstaben. Kurz ist ein Punkt, lang ein Strich.'}</p>
    <div class="radio-tape"><span>${strip(call)}</span></div>
    <div class="radio-tools"><button data-listen>▶ Anhören</button>${round.index === 1 ? '<button data-reveal>Streifen zeigen</button>' : ''}</div>
    <output aria-live="polite"></output>
    <div class="radio-pad">${keyboard}</div>
    <p role="status"></p>
    <button data-confirm disabled>${round.sending ? 'MGY senden' : 'Weiter'}</button>
    </section>`
}

export function mountRadio(
  root: HTMLElement,
  round: RadioDrill,
  play: (call: string, hz: number) => void,
  confirm: () => void,
  sound: boolean,
) {
  const { call, ship, hz } = round.lesson
  const tape = root.querySelector<HTMLElement>('.radio-tape span')!
  const hint = root.querySelector<HTMLElement>('[role=status]')!
  const next = root.querySelector<HTMLButtonElement>('[data-confirm]')!
  const show = root.querySelector<HTMLButtonElement>('[data-reveal]')
  const listen = root.querySelector<HTMLButtonElement>('[data-listen]')!
  if (!sound) {
    listen.disabled = true
    listen.textContent = 'Ton aus'
    round.reveal = true
  }
  const refresh = (correct = true) => {
    tape.textContent = round.reveal ? strip(call) : '?   ?   ?'
    if (show) show.textContent = round.reveal ? 'Streifen verdecken' : 'Streifen zeigen'
    root.querySelector('output')!.textContent =
      [...round.entered.padEnd(call.length, '_')].join(' ') + '  ' + signs(round.partial)
    hint.textContent = round.solved
      ? call + ' · ' + ship + ' ✓'
      : !correct
        ? 'Versuch es noch einmal. Deine bisherigen Zeichen bleiben stehen.'
        : round.sending
          ? 'Jetzt ' + call[round.entered.length] + '   ' + strip(call[round.entered.length])
          : 'Buchstabe ' + (round.entered.length + 1) + ' von 3'
    next.disabled = !round.solved
  }
  if (show)
    show.onclick = () => {
      round.reveal = !round.reveal
      refresh()
    }
  listen.onclick = () => {
    play(call, hz)
    const duration = morsePulses(call).at(-1)![1] * 1000
    const track = tape.parentElement!
    track.getAnimations().forEach((a) => a.cancel())
    track.animate([{ backgroundSize: '0% 3px' }, { backgroundSize: '100% 3px' }], duration)
  }
  for (const b of root.querySelectorAll<HTMLButtonElement>('[data-key]')) {
    b.onclick = () => {
      if (round.solved) return
      refresh(round.input(b.dataset.key!))
      if (round.solved) next.focus()
    }
  }
  next.onclick = () => {
    if (round.solved) confirm()
  }
  refresh()
  const first = sound ? listen : root.querySelector<HTMLButtonElement>('[data-key]')!
  first.focus({ preventScroll: true })
}
