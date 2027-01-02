/** What the entries of the pause sheet and the keys open. */
import { el, row } from '../../ui/ui.ts'
import type { Night } from '../night.ts'
import { TASKS, pace, store, time } from './log.ts'
import { seg, showLetter, showSketchbook } from './papers.ts'
import { showLogbook, showChapters } from './logbook.ts'
import { LENGTH } from './desk.ts'

export const logbook = (n: Night, back?: () => void) => showLogbook(n, back)
export const plan = (n: Night, back?: () => void) => import('./plan.ts').then(m => m.showPlan(n, back))
export const photo = (n: Night) => import('./photo.ts').then(m => { if (n.active && !n.still) m.camera(n) })

export function key(n: Night, what: string) {
  const t = n.kit
  switch (what) {
    case 'log': return logbook(n)
    case 'plan': return plan(n)
    case 'photo': return photo(n)
    case 'glasses': return t?.glasses()
    case 'stars': return t?.sky()
    case 'signal': return t?.lampSignal()
    case 'lamp': return t?.light()
    case 'behind': return t?.third()
    case 'where': return n.stage && t?.voice.where(n.stage)
    case 'ahead': return n.ahead()
  }
}
export function more(n: Night) {
  const back = () => void more(n)
  return n.open('Die letzte Nacht', root => {
    const list = el('div.list'), t = n.kit, { log } = n, go = (fn: () => unknown) => () => n.after(() => void fn())
    if (n.stage?.target) list.append(row('Weg folgen', 'Geht von selbst bis zum Ziel', go(() => { n.stage!.auto = true })), row('Wohin jetzt?', 'Ziel und Richtung in Worten', go(() => t?.voice.where(n.stage!))))
    if (t?.outside && !n.morning) list.append(row('Sterne', 'Drei Sternbilder nachzeichnen', go(() => t.sky())), row('Signallampe', 'SOS zum Licht am Horizont', go(() => t.lampSignal())))
    if (t) list.append(row('Handlampe', '', go(() => t.light()), t.lit ? 'An' : 'Aus'))
    if (t && !(n.ctx.player.camera && !t.following)) list.append(row('Ansicht von hinten', '', go(() => t.third()), t.following ? 'An' : 'Aus'))
    if (log.letter !== 'off') list.append(row('Brief an Marie', log.letter === 'carried' ? 'Eingesteckt' : 'Beim Steward', () => void showLetter(n)))
    if (log.sketches) list.append(row('Skizzenbuch', `${log.sketches} von 3 Blättern`, () => void showSketchbook(n, back)))
    list.append(row('Fotoalbum', '', () => void import('./album.ts').then(m => m.showAlbum(n, back))), row('Früherer Abschnitt', '', () => void showChapters(n, back)))
    const save = row('Spielstand sichern', 'Zusätzlich zum automatischen', () => { save.lastElementChild!.textContent = n.keep('hand') ? 'Gesichert' : 'Nicht möglich' }, ' ')
    list.append(save, row('Hilfen für Auge und Ohr', '', () => void aids(n, back)))
    root.append(list)
    if (log.path === 'nacht') root.append(el('p.dim', {}, 'Dauer der ganzen Nacht'), seg(Object.entries(LENGTH), String(log.duration), v => { log.duration = +v; store.set('dauer', +v); const s = n.stage!; s.steady = +v > 10; s.pace = s.steady ? pace(+v) : 0.025; n.keep() }))
  })
}
export function aids(n: Night, back?: () => void) {
  const t = n.kit
  return n.open('Hilfen', root => {
    if (!t) return
    const on = (label: string, sub: string, k: 'stimme' | 'klicks' | 'worte' | 'tippen') => { const r = row(label, sub, () => { t.setAid(k, !t.aids[k]); r.lastElementChild!.textContent = t.aids[k] ? 'An' : 'Aus' }, t.aids[k] ? 'An' : 'Aus'); return r }
    const voice = on('Ziele vorlesen', t.voice.able ? 'Mit einer Stimme dieses Geräts' : 'Auf diesem Gerät ist keine deutsche Stimme', 'stimme')
    voice.disabled = !t.voice.able
    root.append(el('div.list', {}, voice, on('Wegweiser im Ohr', 'Leises Klicken aus der Richtung des Ziels, am besten mit Kopfhörern', 'klicks'), on('Geräusche in Worten', '', 'worte'), on('Antippen zum Gehen', 'Ein Tipp auf den Boden führt dorthin', 'tippen')))
    const probe = el('div.seg')
    for (const [label, x] of [['Links', -4], ['Mitte', 0], ['Rechts', 4]] as const) probe.append(el('button', { onclick: () => { const p = n.ctx.player; n.ctx.sound.play('bell', { volume: 0.4, x: p.pos.x - Math.sin(p.yaw) * x + Math.cos(p.yaw) * 2, y: p.pos.y + 1.6, z: p.pos.z + Math.cos(p.yaw) * x + Math.sin(p.yaw) * 2 }) } }, label))
    root.append(el('p.dim', {}, 'Tonprobe'), probe)
  }, back)
}
/** What was done in time before the last boat went. */
export function missed(n: Night, root: HTMLElement, done: (again: boolean) => void) {
  const list = el('div.list')
  for (const [k, text] of TASKS) { const e = n.log.journal.find(j => j.key === k); list.append(row((e ? '✓ ' : '○ ') + text, '', () => {}, e ? time(e.at) : '')) }
  root.append(el('p', {}, 'Es ist 2:05 Uhr. Du bist noch an Bord.'), list, el('button.b.main', { onclick: () => done(true) }, 'Noch einmal · 1:50'), el('button.b', { onclick: () => done(false) }, 'An Bord weiterhelfen'))
}
