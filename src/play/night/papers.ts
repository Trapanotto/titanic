/** Things to read and to solve: letter, guest book, trunk, sketchbook. */
import { el, row } from '../../ui/ui.ts'
import type { Night } from '../night.ts'
import { SKETCH_END, book, letter, postscripts, sketches, trunk, type Postscript, type Sketch } from './texts.ts'
import { sketchArt } from './sketch.ts'
import { harbourNotes, harbourPrint } from './harbour.ts'

export const EMILIE = ['M6 13Q42 11 74 13T158 12Q212 9 247 12L301 11', 'M33 22q18 4 36 0t35 1q12 3 30-1t35 0l24-1', 'M4 34q11 4 22 1t19-2q9 5 18 2t22-1']
export const figure = (svg: string, style = '') => { const d = el('div'); d.innerHTML = svg; d.style.cssText = 'border-radius:8px;overflow:hidden;line-height:0;' + style; return d }
const drawing = () => figure(`<svg viewBox="0 0 320 48" role="img" aria-label="Drei blaue Buntstiftstriche"><g stroke="#335a89" fill="none" stroke-width="1.6" stroke-linecap="round">${EMILIE.map((d, i) => `<path d="${d}" opacity="${0.76 - i * 0.2}"/>`).join('')}</g></svg>`)
/** Buttons of which one is chosen. */
export function seg(options: readonly (readonly [string, string])[], value: string, pick: (v: string) => void) {
  const s = el('div.seg')
  for (const [v, label] of options) s.append(el('button', { 'aria-pressed': String(v === value), onclick: (e: Event) => { for (const b of s.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); pick(v) } }, label))
  return s
}
const status = (text = '') => el('p.dim', { role: 'status' }, text)

/** Read the letter; on the desk it can be taken along, later the postscript can still be changed. */
export function showLetter(n: Night) {
  const { log } = n
  return n.open('Brief an Marie', (root, close) => {
    const ps = el('p', {}, postscripts[log.postscript].text)
    ps.style.margin = '12px 0 0'
    root.append(el('div.paper', {}, letter, '\n', drawing(), ps))
    if (log.letter === 'delivered') { root.append(el('p.dim', {}, 'Der Brief ist beim Steward.')); return }
    root.append(el('p.dim', {}, 'Ein Nachsatz?'), seg(Object.entries(postscripts).map(([k, p]) => [k, p.label] as const), log.postscript, v => { log.postscript = v as Postscript; ps.textContent = postscripts[log.postscript].text; n.keep() }))
    root.append(el('button.b.main', { onclick: () => { if (log.letter === 'off') { log.letter = 'carried'; n.note('letter') } n.keep(); close() } }, log.letter === 'off' ? 'Brief einstecken' : 'Zusammenfalten'))
  })
}

export function showTrunk(n: Night) {
  return n.open('Pauls Reisekiste', root => {
    const opened = () => {
      const note = status('Tippe auf eine der drei Stellen.')
      root.replaceChildren(el('p', {}, trunk.open), figure(harbourPrint), seg(harbourNotes.map((_, i) => [String(i), ['Hinter den Kisten', 'Der Schlepper', 'Am Kran'][i]] as const), '', v => { note.textContent = harbourNotes[+v] }), note)
    }
    if (n.log.has('trunk')) return opened()
    const dials = [0, 0, 0], hint = status(), line = el('div.seg')
    dials.forEach((_, i) => {
      const b = el('button', { onclick: () => { dials[i] = (dials[i] + 1) % 4; draw() } })
      const draw = () => { const [s, name] = trunk.signs[dials[i]]; b.textContent = s; b.setAttribute('aria-label', `Scheibe ${i + 1}: ${name}`) }
      b.style.cssText = 'font-size:34px;min-height:72px'; draw(); line.append(b)
    })
    const text = el('p', {}, trunk.text); text.style.whiteSpace = 'pre-line'
    root.append(text, line, el('button.b.main', { onclick: () => {
      if (dials.every((d, i) => d === trunk.code[i])) { n.note('trunk'); n.ctx.sound.play('valve', { volume: 0.4 }); opened() } else hint.textContent = 'Das Schloss bleibt zu. Lies die Zeilen noch einmal, von links nach rechts.'
    } }, 'Schloss öffnen'), hint)
  })
}

export function showBook(n: Night) {
  return n.open('Gästebuch · 14. April 1912', root => {
    const done = () => root.replaceChildren(el('div.paper', {}, book.open))
    if (n.log.has('readers')) return done()
    const pick = ['', '', ''], hint = status()
    root.append(el('p', {}, book.text), el('div.paper', {}, book.entries.map(([w, t]) => `${w}: ${t}`).join('\n\n')))
    book.marks.forEach(([m], i) => root.append(el('p.dim', {}, m), seg(book.names.map(x => [x, x] as const), '', v => { pick[i] = v })))
    root.append(el('button.b.main', { onclick: () => {
      if (book.marks.every(([, who], i) => pick[i] === who)) { n.note('readers'); n.ctx.sound.play('paper'); done() } else hint.textContent = pick.includes('') ? 'Jedes Lesezeichen gehört jemandem.' : 'Das passt noch nicht. Lies die beiden Einträge genau.'
    } }, 'Zuordnung prüfen'), hint)
  })
}

export function showSketch(n: Night, key: Sketch) {
  const s = sketches.find(x => x.key === key)!
  return n.open(s.title, root => {
    root.append(figure(sketchArt(key), 'background:#f3e8cf;padding:12px'), el('div.paper', {}, s.note))
    root.append(el('p.dim', {}, n.log.sketches === 3 ? SKETCH_END : `Blatt ${n.log.sketches} von 3 aus einem Skizzenbuch.`))
  })
}
export function showSketchbook(n: Night, back?: () => void) {
  return n.open('Skizzenbuch', root => {
    for (const s of sketches) {
      if (n.log.has(s.key)) root.append(figure(sketchArt(s.key), 'background:#f3e8cf;padding:12px'), el('p', {}, s.note))
      else root.append(row(s.title, 'Fehlt noch. ' + s.hint, () => {}))
    }
    if (n.log.sketches === 3) root.append(el('div.paper', {}, SKETCH_END))
  }, back)
}
