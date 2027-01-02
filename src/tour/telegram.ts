/** A greeting home: written in the writing room, handed in at the purser's, sent by the Marconi operator. */
import type { Interact } from '../core/kit.ts'
import { el } from '../ui/ui.ts'
import { sendMorse } from '../world/radio.ts'
import { here } from './guide.ts'
import { morsePulses } from './morse.ts'
import type { Step } from './missions.ts'
import type { Tour } from './tour.ts'
import { wireCopy } from './wire.ts'

const OFFICE = {
  writing: { at: 'writing/Sekretär', label: 'Schreibzimmer · A-Deck', act: 'Telegramm aufsetzen' },
  purser: { at: 'purser/Auskunftsschalter', label: 'Zahlmeister · C-Deck', act: 'Telegramm abgeben' },
  wireless: { at: 'wireless/Morsetaste', label: 'Funkraum · Bootsdeck', act: 'Telegramm senden lassen' },
}
export class Telegram {
  stage: keyof typeof OFFICE = 'writing'
  text = ''
  task: Interact = { id: 'telegram', x: 0, y: 0, z: 0, r: 1.9, label: '', on: () => this.open(), off: true }
  private tour: Tour
  constructor(tour: Tour) { this.tour = tour }
  /** The way leads on once something is written. */
  step(): Step | null { return this.text ? { at: OFFICE[this.stage].at, name: OFFICE[this.stage].label, act: '', play: () => {} } : null }
  label() { return 'Telegramm · ' + OFFICE[this.stage].label }
  update() {
    const { ctx, quest } = this.tour, o = OFFICE[this.stage], p = here(ctx, o.at), q = ctx.player.pos
    this.task.off = !p || Math.hypot(p.x - q.x, p.z - q.z) > 2 || (quest?.step()?.at === o.at && !!quest.step()?.play)
    if (p) Object.assign(this.task, { x: p.x + Math.cos(p.yaw ?? 0) * 0.5, y: p.y + 1, z: p.z + Math.sin(p.yaw ?? 0) * 0.5, label: o.act })
  }
  private open() {
    const { tour, text } = this, { ctx } = tour, { ui, sound } = ctx
    if (this.stage === 'writing') return void ui.panel('Ein Gruß nach Hause', root => {
      const area = el('textarea', { rows: 3, maxLength: 140, placeholder: 'Ein paar Worte', 'aria-label': 'Nachricht' }), copy = el('div.paper'), s = el('p.dim', { role: 'status' })
      const ok = el('button.b.main', { disabled: true, onclick: () => { this.text = wireCopy(area.value).text; this.stage = 'purser'; ui.leave() } }, 'Zettel falten')
      const check = () => { const { text, warning } = wireCopy(area.value); copy.textContent = text; s.textContent = warning || `${text.length} von 48 Zeichen`; ok.disabled = !!warning }
      area.oninput = check; root.append(area, copy, s, ok); check()
    })
    if (this.stage === 'purser') return void ui.panel('Zahlmeister', root => root.append(el('div.paper', {}, text), el('p', {}, '„Zwölf Schilling sechs Pence für zehn Worte. Der Funker oben übernimmt den Rest.“'), el('button.b.main', { onclick: () => { sound.play('stamp'); this.stage = 'wireless'; ui.leave() } }, 'Abstempeln lassen')))
    const seconds = morsePulses(text).at(-1)![1]
    sendMorse(ctx, '-.-. --.-'); sound.play('morse', { text })
    void ui.say('Funker', 'Ihr Gruß geht hinaus. Hören Sie?', Math.min(12, seconds))
    this.task.off = true
    const sent = text
    this.text = ''; this.stage = 'writing'
    setTimeout(() => { tour.note('', 'telegram'); if (tour.on && !ui.modal) void ui.panel('Durchschlag', root => root.append(el('div.paper', {}, `MARCONIGRAM\nR.M.S. TITANIC · MGY\n\n${sent}`), el('p.dim', {}, 'Der abgestempelte Durchschlag gehört Ihnen.'))) }, Math.min(12, seconds) * 1000)
  }
}
