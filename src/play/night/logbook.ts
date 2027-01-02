/** Logbook with the ship in profile, playback, earlier chapters and the text file. */
import { el, row } from '../../ui/ui.ts'
import type { Night } from '../night.ts'
import { attitude, height } from './flood.ts'
import { LAUNCH, TASKS, time, span } from './log.ts'
import { figure } from './papers.ts'
import { CHAPTERS } from './chapters.ts'

/** Profile of the ship at the waterline y = 115; the same timetable as the walk-through. */
export function profile() {
  const windows = Array.from({ length: 4 }, (_, i) => `<path d="M${-148 + i * 6} ${-4 + i * 6}h${296 - i * 12}" stroke-dasharray="2.5 3.5"/>`).join('')
  const funnels = [-85, -31, 23, 77].map(x => `<g transform="translate(${x} -19) skewX(8)"><path fill="#be8047" d="M-8 0v-29h16V0Z"/><path fill="#101825" d="M-8-29h16v8H-8Z"/></g>`).join('')
  const box = figure(`<svg viewBox="0 0 430 150" role="img"><defs><linearGradient id="nlog" x2="0" y2="1"><stop stop-color="#071327"/><stop offset="1" stop-color="#2c4c63"/></linearGradient></defs>
<rect width="430" height="150" fill="url(#nlog)"/><path d="M12 21h394M35 44h370M23 11h389" stroke="#d4e6ef" stroke-dasharray="1 29 1 49 1 15" opacity=".65"/>
<g data-hull><path d="M-193 1H192l-10 33H-165Z" fill="#091526" stroke="#73919f"/><path d="M-193 0h385" stroke="#ebba74" stroke-width="2"/><path d="M-155 0v-9h21v-10h253v10h36V0" fill="#94a9af"/>
<path d="M-148 0v-55M145 0v-55M-190 0l42-55h293l44 55M-148-55l34 36M145-55l-32 36" fill="none" stroke="#96aabb"/>${funnels}<g stroke="#ffda85" stroke-width="2.5" data-lights>${windows}<path d="M-128-14h241" stroke-dasharray="5 3"/></g><circle data-me r="4.5" fill="#fff" stroke="#07192a" stroke-width="2"/></g>
<path d="M0 115h430v35H0Z" fill="#08243b" opacity=".93"/><path d="M0 115h430M20 129h390M2 143h412" stroke="#5f93aa" stroke-dasharray="30 8 11 16 22 7"/>
<g data-boat="0"><path d="M-14-4h28l-5 6H-9Z" fill="#dfbe86"/></g><g data-boat="1"><path d="M-14-4h28l-5 6H-9Z" fill="#dfbe86"/></g></svg>`)
  const q = <E extends Element>(s: string) => box.querySelector<E & SVGElement>(s)!
  const hull = q('[data-hull]'), lights = q('[data-lights]'), me = q('[data-me]'), boats = [q('[data-boat="0"]'), q('[data-boat="1"]')], k = 1.44
  /** The bow points to the right. `p` = where the player stands. */
  const show = (m: number, p?: { x: number; y: number } | null) => {
    const [trim, , sink] = attitude(m), last = Math.max(0, m - 198) * 20, angle = trim + Math.max(0, m - 196) * 1.5
    hull.setAttribute('transform', `translate(215 ${(115 - 18 + sink * k + last).toFixed(1)}) rotate(${angle.toFixed(2)})`)
    lights.setAttribute('opacity', m >= 198 ? '0' : '1')
    me.setAttribute('visibility', p ? 'visible' : 'hidden')
    if (p) { me.setAttribute('cx', String(p.x * k)); me.setAttribute('cy', String(8 - p.y * k)) }
    ;[LAUNCH.seven, LAUNCH.d].forEach((at, i) => { boats[i].setAttribute('visibility', m >= at ? 'visible' : 'hidden'); boats[i].setAttribute('transform', `translate(${215 + (i ? 1 : -1) * (50 + Math.min(120, Math.max(0, m - at) * 3))} ${124 + i * 12})`) })
    box.firstElementChild!.setAttribute('aria-label', `Schiffsprofil um ${time(m)} Uhr, ${trim.toFixed(1).replace('.', ',')} Grad zum Bug geneigt. ${m >= 198 ? 'Das Licht ist aus.' : 'Das Licht brennt.'}`)
  }
  return { box, show }
}
export const slider = (min: number, max: number, value: number, label: string, on: (v: number) => void, step = 1) => {
  const s = el('input', { type: 'range', min: String(min), max: String(max), step: String(step), 'aria-label': label, oninput: () => on(+s.value) })
  s.value = String(value); s.style.cssText = 'width:100%;height:44px;accent-color:#f3cf8a'
  return s
}
export function file(name: string, blob: Blob) { const a = el('a', { href: URL.createObjectURL(blob), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000) }

export function showLogbook(n: Night, back?: () => void) {
  const { log } = n, now = Math.max(40, Math.min(200, n.minutes))
  let timer = 0
  return n.open('Logbuch', root => {
    const p = profile(), line = el('p.dim', { role: 'status' }), rows = log.rows(n.minutes)
    const show = (m: number) => { p.show(m); line.textContent = time(m) + ' Uhr · ' + ([...rows].reverse().find(r => r.at <= m + 0.5)?.text ?? 'Ruhige See') }
    const s = slider(38, now, now, 'Zeit', show)
    const halt = () => { clearInterval(timer); timer = 0; play.textContent = 'Abspielen' }
    const play = el('button.b', { onclick: () => {
      if (timer) return halt()
      let m = +s.value >= now ? 38 : +s.value
      play.textContent = 'Anhalten'
      timer = window.setInterval(() => { m = Math.min(now, m + 1); s.value = String(m); show(m); if (m >= now || !root.isConnected) halt() }, 110)
    } }, 'Abspielen')
    s.addEventListener('pointerdown', halt)
    const list = el('div.list')
    for (const r of rows) { const e = row(r.text, '', () => { halt(); s.value = String(Math.round(r.at)); show(r.at) }, time(r.at)); if (!r.own) e.style.opacity = '.66'; list.append(e) }
    root.append(p.box, line, s, play, list)
    if (log.race || log.path === 'boot') {
      root.append(el('p.dim', {}, `Das letzte Boot · ${log.tasks} von ${TASKS.length} Aufgaben`))
      const t = el('div.list'); for (const [k, text] of TASKS) { const e = log.journal.find(j => j.key === k); t.append(row((e ? '✓ ' : '○ ') + text, '', () => {}, e ? 'noch ' + span(LAUNCH.d - e.at) : '')) }
      root.append(t)
    }
    root.append(el('button.b', { onclick: () => showChapters(n, () => void showLogbook(n, back)) }, 'Früheren Abschnitt spielen'))
    root.append(el('button.b', { onclick: () => file('Titanic-Logbuch.txt', new Blob(['\ufeff' + log.text(n.minutes)], { type: 'text/plain;charset=utf-8' })) }, 'Als Textdatei sichern'))
    show(now)
  }, back).finally(() => clearInterval(timer))
}

/** Every chapter of this round can be played again; what came later is dropped, the own save stays. */
export function showChapters(n: Night, back?: () => void) {
  return n.open('Früherer Abschnitt', root => {
    root.append(el('p.dim', {}, 'Spätere Schritte dieser Runde entfallen. Der von Hand gesicherte Spielstand bleibt.'))
    const last = n.log.lastChance, gone = n.minutes >= LAUNCH.d && !n.log.boat
    if (gone && last >= 0) root.append(el('button.b.main', { onclick: () => n.replay(last) }, 'Letzte Gelegenheit, ein Boot zu erreichen'))
    const list = el('div.list')
    n.log.chapters.forEach((c, i) => list.append(row(CHAPTERS[c.beat] ?? c.beat, [c.letter === 'carried' ? 'Brief eingesteckt' : '', c.boat ? 'im Boot' : ''].filter(Boolean).join(' · '), () => n.replay(i), time(c.at))))
    root.append(list)
  }, back)
}
/** Is a place above the sea at a time? */
export const above = (p: { x: number; y: number; z: number }, m: number) => height(p, m) > 0
