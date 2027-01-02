/** Twelve missions. A step is finished by using a thing, by being there, or by solving a small task at its place. */
import type { Ctx } from '../core/world.ts'
import { rooms } from '../data/manifest.ts'
import { el } from '../ui/ui.ts'
import { about, orders, puzzles } from './mission-text.ts'
import { morseLetter } from './morse.ts'
import { stories } from './stories.ts'

/** Fills a panel and calls `done` when solved. */
export type Play = (root: HTMLElement, done: () => void, ctx: Ctx) => void
export interface Step {
  /** Destination of play/travel.ts. */
  at: string
  name: string
  /** Label of the action that opens the task. */
  act?: string
  play?: Play
  /** Interactions that finish the step. */
  on?: string[]
  /** What to do there, for steps without a task. */
  hint?: string
}
export interface Mission { id: string; title: string; deck: string; text: string; drawing: string; steps: Step[] }

const signs = (s: string) => s.replaceAll('.', '•').replaceAll('-', '−')
const strip = (s: string) => [...s].map(c => signs(morseLetter(c))).join('   ')
const status = () => el('p.dim', { role: 'status' })
const main = (label: string, on: () => void, disabled = false) => el('button.b.main', { onclick: on, disabled }, label)
export const notes = (list: string[]) => list.length ? el('details', {}, el('summary', {}, 'Meine Notizen'), ...list.map(n => el('p.dim', {}, n))) : null

/** A note, a question, a few answers. */
export const quiz = (note: string, question: string, options: string[], answer: number, hint: string, before: string[] = []): Play => (root, done) => {
  const s = status()
  root.append(...([notes(before), note && el('div.paper', {}, note), el('p', {}, question), el('div.rows', {}, ...options.map((o, i) => el('button.b', { onclick: () => { if (i === answer) done(); else s.textContent = hint } }, o))), s].filter(Boolean) as Node[]))
}
/** Turn a value to its target. */
const dial = (text: string, from: number, step: number, goal: number, unit: string, hint: string, before: string[] = []): Play => (root, done) => {
  let v = from
  const out = el('output', { 'aria-live': 'polite' }), ok = main('Übernehmen', done, true), turn = (d: number) => { v += d; out.textContent = v + ' ' + unit; ok.disabled = v !== goal }
  root.append(...([notes(before), el('p', {}, text), el('div.dial', {}, el('button.b', { onclick: () => turn(-step), 'aria-label': 'Weniger' }, '−'), out, el('button.b', { onclick: () => turn(step), 'aria-label': 'Mehr' }, '+')), el('p.dim', {}, hint), ok].filter(Boolean) as Node[]))
  turn(0)
}
/** Choose packages until the sum is right. */
const pack = (o: (typeof orders)[number]): Play => (root, done) => {
  const basket = new Set<number>(), out = el('output', { 'aria-live': 'polite' }), ok = main('Auf den Wagen laden', done, true)
  const show = () => {
    const left = o.target - [...basket].reduce((a, i) => a + o.sizes[i], 0)
    out.textContent = `${o.target - left} / ${o.target} ${o.unit} · ${left === 0 ? 'Genau richtig' : left > 0 ? `Noch ${left}` : `${-left} zu viel`}`
    ok.disabled = left !== 0
  }
  root.append(el('p', {}, `Die Küche braucht genau ${o.target} ${o.unit}. Wähle die Packungen aus.`), el('div.seg', {}, ...o.sizes.map((size, i) => {
    const b = el('button', { 'aria-pressed': 'false' }, `${size} ${o.unit}`)
    b.onclick = () => { if (!basket.delete(i)) basket.add(i); b.setAttribute('aria-pressed', String(basket.has(i))); show() }
    return b
  })), out, ok)
  show()
}
/** Read a call sign, by eye or by ear, or send one. */
const radio = (call: string, ship: string, how: 'read' | 'hear' | 'send'): Play => (root, done, ctx) => {
  let entered = '', partial = ''
  const tape = el('div.paper', {}, how === 'hear' ? '?   ?   ?' : strip(call)), out = el('output', { 'aria-live': 'polite' }), s = status(), ok = main(how === 'send' ? call + ' senden' : 'Weiter', done, true)
  const show = (right = true) => {
    out.textContent = [...entered.padEnd(call.length, '_')].join(' ') + '  ' + signs(partial)
    const all = entered === call
    s.textContent = all ? `${call} · ${ship} ✓` : right ? (how === 'send' ? `Jetzt ${call[entered.length]}   ${strip(call[entered.length])}` : `Buchstabe ${entered.length + 1} von ${call.length}`) : 'Versuch es noch einmal. Deine Zeichen bleiben stehen.'
    ok.disabled = !all
    if (all) ok.focus()
  }
  const key = (k: string) => {
    if (entered === call) return
    const letter = call[entered.length]
    if (how === 'send') {
      const m = morseLetter(letter)
      if (k !== m[partial.length]) return show(false)
      ctx.sound.play('morse', { text: k, volume: 0.6 })
      partial += k; if (partial === m) { partial = ''; entered += letter }
    } else if (k === letter) entered += letter; else return show(false)
    show()
  }
  root.append(el('p', {}, how === 'send' ? `Gib ${call} für die ${ship} ein. Nach jedem Buchstaben geht es weiter.` : 'Entziffere das Rufzeichen. Kurz ist ein Punkt, lang ein Strich.'), tape,
    el('div.seg', {}, el('button', { onclick: () => ctx.sound.play('morse', { text: call }) }, '▶ Anhören'), how === 'hear' && el('button', { onclick: () => { tape.textContent = strip(call) } }, 'Streifen zeigen')), out,
    el('div.seg', {}, ...(how === 'send' ? [['.', '• Punkt'], ['-', '− Strich']] : [...'ACGKMPWY'].map(c => [c, `${c}  ${signs(morseLetter(c))}`])).map(([k, l]) => el('button', { onclick: () => key(k) }, l))), s, ok)
  show()
}

const named = (at: string) => at.split('/')[1]
const use = (at: string, on: string[], hint: string): Step => ({ at, name: named(at), on, hint })
const solve = (at: string, act: string, play: Play): Step => ({ at, name: named(at), act, play })
const steps: Record<string, Step[]> = {
  post: [
    ...['mail/Briefsortierung', 'mail/Einschreiben und Waage', 'mail/Paketbuch', 'mail/Postsäcke auf Orlop'].map((at, i) => solve(at, ['Adresse lesen', 'Paket wiegen', 'Eintrag suchen', 'Sack auswählen'][i], quiz(puzzles[i].note, puzzles[i].question, puzzles[i].options, puzzles[i].answer, puzzles[i].hint))),
    use('mail/Kettenzug', ['hoist', 'hoist2'], 'Postsack heben'),
  ],
  wache: [
    use('bridge/Steuerrad', ['wheel'], 'Steuerrad drehen'),
    solve('bridge/Kartentisch', 'Mittagsposition eintragen', quiz('12 Uhr\n43° 02′ Nord\n44° 31′ West', 'Der Offizier diktiert den Mittagsort. Wo setzt du das Kreuz auf der Karte?', ['43° Nord, 44° West', '44° Nord, 43° West', '34° Nord, 44° West'], 0, 'Die Breite steht zuerst.')),
    use('bridge/Maschinentelegraf', ['telegraph', 'telegraph1', 'telegraph2', 'telegraph3', 'telegraph4'], 'Maschinentelegraf bedienen'),
    solve('bridge/Brückennock', 'An Backbord peilen', dial('Ein Licht steht 40 Grad links vom Bug. Stelle die Peilscheibe auf das Licht.', 0, 10, 40, '° Backbord', 'Die Scheibe zählt vom Bug aus.')),
    solve('bridge/Brückennock', 'Lichtsignal senden', radio('K', 'Gegenstation', 'send')),
  ],
  funk: [
    solve('wireless/Morsetaste', 'Streifen lesen', radio('MPA', 'Carpathia', 'read')),
    solve('wireless/Morsetaste', 'Nach Gehör', radio('MKC', 'Olympic', 'hear')),
    solve('wireless/Morsetaste', 'Antwort senden', radio('MGY', 'Titanic', 'send')),
  ],
  proviant: orders.map(o => solve('store/' + o.name, o.goods + ' packen', pack(o))),
  heizer: ['3.1 vorn', '3.4 vorn', '3.4 achtern'].map((n, i) => use('boilers/Feuerstand ' + n, ['furnace' + (i + 1)], 'Mittlere Feuertür öffnen')),
  baeder: [
    { at: 'bath/Trinkbrunnen', name: 'Trinkbrunnen', on: ['fountain'], hint: 'Trinkbrunnen öffnen' },
    { at: 'bath/Dampfbad', name: 'Dampfbad', hint: 'Hineingehen' },
    { at: 'pool/Dusche 2', name: 'Dusche 2', hint: 'Hineingehen' },
    { at: 'pool', name: 'Schwimmbecken', on: ['pool'], hint: 'Ins Becken steigen' },
  ],
  training: [['Fahrrad', 'bike'], ['Mechanisches Kamel', 'camel'], ['Rudergerät', 'row'], ['Mechanisches Pferd', 'horse']].map(([n, k]) => use('gym/' + n, [k], 'Gerät ausprobieren')),
  bruecke: [
    { at: 'bridge/Steuerrad', name: 'Steuerrad' },
    ...['Navigationszimmer', 'Kapitänskajüte', 'Schlafzimmer des Kapitäns', 'Privatbad des Kapitäns', 'Vierter Offizier', 'Offiziersmesse'].map(name => { const key = rooms.find(c => c.deck === 0 && c.side === 1 && c.title === name)!.key; return { at: 'room/' + key, name, on: [key], hint: name + ' öffnen' } }),
    { at: 'boat', name: 'Bootsdeck' }, { at: 'stairs', name: 'Freitreppe · A-Deck' },
  ],
}
for (const [id, s] of Object.entries(stories)) steps[id] = s.steps.map((t, i) => {
  const before = s.steps.slice(0, i).map(x => x.note)
  const play = id === 'maschine' && i === 2 ? dial(t.prompt, 64, 4, 72, 'U/min', t.hint, before) : id === 'service' && i === 2 ? tray(t.prompt, before) : quiz('', t.prompt, t.options, t.answer, t.hint, before)
  return { at: t.at, name: t.name, act: t.action, play }
})
function tray(prompt: string, before: string[]): Play {
  return (root, done) => {
    const on = new Set<string>(), ok = main('Tablett übernehmen', done, true)
    root.append(...([notes(before), el('p', {}, prompt), el('div.seg', {}, ...['Kaffee', 'Tee', 'Wasser', 'Milch'].map(d => { const b = el('button', { 'aria-pressed': 'false' }, d); b.onclick = () => { if (!on.delete(d)) on.add(d); b.setAttribute('aria-pressed', String(on.has(d))); ok.disabled = !(on.size === 2 && on.has('Tee') && on.has('Wasser')) }; return b })), ok].filter(Boolean) as Node[]))
  }
}
const info = (id: string) => about[id] ?? { title: stories[id as keyof typeof stories].title, deck: stories[id as keyof typeof stories].deck, text: stories[id as keyof typeof stories].description, drawing: stories[id as keyof typeof stories].drawing }
export const missions: Mission[] = ['post', 'wache', 'funk', 'proviant', 'heizer', 'baeder', 'training', 'bruecke', 'uhr', 'gepaeck', 'service', 'maschine'].map(id => ({ id, ...info(id), steps: steps[id] }))
