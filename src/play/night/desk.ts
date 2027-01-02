/** The ways to begin: go on, the whole night, the last boat, single scenes, how long it takes. */
import { el, row } from '../../ui/ui.ts'
import type { Night, Begin } from '../night.ts'
import { DURATIONS, Log, span, store, time } from './log.ts'
import { scenes } from './texts.ts'
import { CHAPTERS } from './chapters.ts'
import { seg } from './papers.ts'

export const LENGTH: Record<number, string> = { 10: '10 min', 30: '30 min', 60: '1 Std.', 160: 'Echtzeit' }
export async function desk(n: Night) {
  let how: Begin | null = null
  const go = (b: Begin, close: () => void) => { how = b; close() }
  const main = () => n.open('Die letzte Nacht', (root, close) => {
    const saved = Log.read(store.get('stand')), hand = Log.read(store.get('hand')), now = store.get('dauer')
    let duration = (DURATIONS as readonly unknown[]).includes(now) ? (now as number) : 10
    if (saved) root.append(el('button.b.main', { onclick: () => go({ log: saved }, close) }, `Weiter · ${time(saved.at)} Uhr`), el('p.dim', {}, CHAPTERS[saved.beat] ?? ''))
    const list = el('div.list')
    list.append(
      row('Von Anfang an', '23:38 · Auf dem Weg zur Brücke', () => go({ path: 'nacht', duration }, close)),
      row('Spät in der Nacht', '1:50 · Noch eine Viertelstunde bis zum letzten Boot', () => go({ path: 'boot', duration }, close)),
      row('Das letzte Boot', '1:50 · Sieben Aufgaben gegen die Uhr', () => go({ path: 'boot', duration, race: true }, close), typeof store.get('zeit') === 'number' ? 'Rest ' + span(store.get('zeit') as number) : ''),
      row('Einzelne Szenen', 'Gästebuch, Dampfer, Rettungsboot', () => void single()),
    )
    if (hand) list.append(row('Gesicherter Spielstand', `${time(hand.at)} Uhr · ${CHAPTERS[hand.beat] ?? ''}`, () => go({ log: hand }, close)))
    root.append(list, el('p.dim', {}, 'Dauer der ganzen Nacht'), seg(DURATIONS.map(d => [String(d), LENGTH[d]] as const), String(duration), v => { duration = +v; store.set('dauer', duration) }))
    root.append(row('Fotoalbum', '', () => void import('./album.ts').then(m => m.showAlbum(n, () => void main()))))
  })
  const single = () => n.open('Einzelne Szenen', (root, close) => {
    const done = (store.get('szenen') as string[] | null) ?? [], list = el('div.list')
    for (const s of scenes) list.append(row(s.title, s.sub, () => go({ path: s.id }, close), done.includes(s.id) ? '✓' : ''))
    root.append(list)
  }, () => void main())
  const closed = () => { if (how) n.begin(how); else n.leave() }
  // Panels replace each other; the last one to close decides.
  n.idle = closed
  await main()
}
