/** Panels of paper: missions, boarding pass, journal, journey, saved games. */
import { travel } from '../play/travel.ts'
import { el, row } from '../ui/ui.ts'
import { experiences } from './journal.ts'
import { missions, type Mission } from './missions.ts'
import { cleanName, placeOf, restoreTravels, roles, titles, type Role } from './roles.ts'
import { recollections } from './epilogue.ts'
import { savePass, ticket } from './pass.ts'
import { KEYS, download, load, save } from './store.ts'
import type { Tour } from './tour.ts'

export function open(t: Tour, what: 'missions' | 'pass' | 'journal' | 'roles' | 'epilogue' | 'saves', role?: Role, back?: () => void) {
  const { ui, player } = t.ctx
  const go = (f: () => void) => ui.leave(() => { f(); player.lock() })
  const list = () => void ui.panel('Missionen', root => {
    const done = t.finished
    root.append(el('div.list', {}, row('Mein Bordpass', `${done.size} von ${missions.length} Stempeln`, pass, '›'), ...missions.map(m => {
      const p = t.progress[m.id]
      return row(m.title, m.deck, () => detail(m), t.active === m.id ? 'Aktiv' : p?.index ? `${p.index}/${m.steps.length}` : p?.done ? '✓' : '')
    })))
  }, back)
  const detail = (m: Mission) => void ui.panel(m.title, root => {
    const p = t.progress[m.id], run = !!p?.index, s = m.steps[p?.index ?? 0]
    root.append(el('p', {}, m.text), el('p.dim', {}, `${m.steps.length} Stationen · ${run ? 'weiter bei' : 'Beginn'}: ${s.name}`), el('div.rows', {},
      el('button.b.main', { onclick: () => go(() => t.mission(m)) }, run ? 'Fortsetzen' : p?.done ? 'Noch einmal' : 'Zu Fuß beginnen'),
      el('button.b', { onclick: () => ui.leave(() => void travel(t.ctx, s.at).then(() => { t.mission(m); player.lock() })) }, 'Direkt zur Station'),
      run && el('button.b', { onclick: () => go(() => t.mission(m, true)) }, 'Von vorn'),
      t.active === m.id && el('button.b', { onclick: () => go(() => t.cancel()) }, 'Pausieren')))
  }, list)
  const pass = () => void ui.panel('Mein Bordpass', root => {
    const art = el('div.pass'); art.innerHTML = ticket(t.finished, t.journal.done.length, experiences.length)
    const svg = art.querySelector('svg')!, name = el('input', { type: 'text', maxLength: 28, placeholder: 'Name auf dem Bild', autocomplete: 'off', 'aria-label': 'Name auf dem Bild' })
    name.oninput = () => { svg.querySelector('#pass-name')!.textContent = name.value.trim() || 'Mein Bordpass' }
    root.append(art, name, el('button.b.main', { onclick: () => void savePass(svg) }, 'Als Bild speichern'))
  }, list)
  const journal = () => void ui.panel('Reisetagebuch', root => {
    const { done } = t.journal
    root.append(el('p.dim', {}, `${done.length} von ${experiences.length} Erlebnissen`),
      ...t.journal.written().reverse().map(e => el('div.paper', {}, el('b', {}, e.title), '\n' + e.entry)),
      el('div.list', {}, ...t.journal.open().map(e => {
        const to = e.target ?? STOPS[e.key]
        return row(e.title, e.hint, () => { if (to) go(() => t.go(to, e.title)) }, to ? '›' : '')
      })))
  }, back)

  const desk = () => void ui.panel('Meine Reise', root => root.append(el('p.dim', {}, 'Vier erfundene Lebenswege in acht Kapiteln.'), el('div.list', {}, ...roles.map(r => {
    const e = t.travels[r.id]
    return row(`${r.trade} · ${r.title}`, e ? e.name : r.name, () => e ? (e.choices.length === 7 ? epilogue(r) : card(r)) : sign(r), e ? (e.choices.length === 7 ? 'Epilog' : `${e.choices.length + 1}/8`) : '›')
  }))), back)
  const sign = (r: Role) => void ui.panel(r.trade, root => {
    const name = el('input', { type: 'text', maxLength: 28, value: r.name, 'aria-label': 'Name auf der Bordkarte', autocomplete: 'off' })
    root.append(el('p', {}, r.purpose), name, el('button.b.main', { onclick: () => { t.travels[r.id] = { name: cleanName(name.value) || r.name, choices: [] }; save('travels', t.travels); void ui.panel(titles[0], b => t.chapter(r, b), desk) } }, 'Bordkarte ausstellen'))
  }, desk)
  const card = (r: Role) => void ui.panel(t.travels[r.id]!.name, root => {
    const e = t.travels[r.id]!, n = e.choices.length
    root.append(el('div.paper', {}, el('b', {}, `${r.title} · ${r.cabin}`), `\n${r.trade}\nSouthampton → New York\n№ ${r.ticket}`), ...t.log(r).map((l, i) => el('p.dim', {}, `${titles[i]} · ${l}`)),
      n === 0 ? el('button.b.main', { onclick: () => void ui.panel(titles[0], b => t.chapter(r, b), desk) }, titles[0])
        : el('div.rows', {}, el('button.b.main', { onclick: () => go(() => t.journey(r)) }, 'Weiter: ' + titles[n]),
          el('button.b', { onclick: () => ui.leave(() => void travel(t.ctx, placeOf(r, e.choices).at).then(() => { t.journey(r); player.lock() })) }, 'Direkt zum Kapitel')),
      el('button.b', { onclick: () => void savePng(r, e.name) }, 'Bordkarte speichern'), el('button.b', { onclick: () => sign(r) }, 'Neu beginnen'))
  }, desk)
  const epilogue = (r: Role) => void ui.panel('Epilog', root => {
    const e = t.travels[r.id]!, { pages, ending, object } = recollections(r, e.choices)
    root.append(el('p', {}, `${ending} ${object}`), ...pages.map(([d, x]) => el('div.paper', {}, el('b', {}, d), '\n' + x)), el('div.rows', {},
      el('button.b.main', { onclick: () => download(`Titanic-Erinnerungen-${r.id}.txt`, new Blob([['R.M.S. Titanic · Fiktive Reise im April 1912', `${e.name} · ${r.trade} · ${r.cabin}`, ...pages.map(([d, x]) => d + '\n' + x), 'Was bleibt\n' + ending + ' ' + object].join('\n\n')], { type: 'text/plain;charset=utf-8' })) }, 'Erinnerungen speichern'),
      el('button.b', { onclick: () => sign(r) }, 'Noch einmal reisen')))
  }, desk)

  const saves = () => void ui.panel('Spielstand', root => {
    const s = el('p.dim', { role: 'status' }), file = el('input', { type: 'file', accept: '.json,application/json', hidden: true })
    file.onchange = async () => {
      try {
        const text = await file.files![0].text(), raw = text.length < 2e6 ? JSON.parse(text) : null
        if (raw?.format !== 'titanic.1912' || !raw.data) throw new Error()
        for (const k of KEYS) if (k in raw.data) save(k, k === 'travels' ? restoreTravels(raw.data[k]) : raw.version === 4 ? raw.data[k] : convert(k, raw.data[k]))
        if (raw.version === 4 && raw.night) (await import('../play/night.ts') as unknown as { restore?: (d: unknown) => void }).restore?.(raw.night)
        s.textContent = 'Spielstand übernommen. Das Schiff wird neu geladen.'; t.on = false
        setTimeout(() => location.reload(), 900)
      } catch { s.textContent = 'Diese Datei ist kein Spielstand der Titanic.' }
    }
    root.append(el('p', {}, 'Missionen, Reisen, Tagebuch und die letzte Nacht in einer Datei.'), el('div.rows', {}, el('button.b.main', {
      onclick: async () => {
        t.keep()
        const night = await import('../play/night.ts').then(m => (m as unknown as { save?: () => unknown }).save?.()).catch(() => null)
        download('Titanic-Spielstand.json', new Blob([JSON.stringify({ format: 'titanic.1912', version: 4, data: Object.fromEntries(KEYS.map(k => [k, load(k, null)])), night })], { type: 'application/json' }))
      },
    }, 'Herunterladen'), el('button.b', { onclick: () => file.click() }, 'Datei öffnen')), file, s)
  }, back)
  ;({ missions: list, pass, journal, roles: desk, epilogue: () => epilogue(role!), saves })[what]()
}
/** Files of version 1 carry missions with positions and a place of the old ship. */
function convert(k: string, v: unknown) {
  if (k === 'view') return null
  if (k === 'pins') return []
  if (k === 'missions' && v && typeof v === 'object') return Object.fromEntries(Object.entries(v as Record<string, { done?: boolean; index?: number }>).filter(([id]) => missions.some(m => m.id === id)).map(([id, p]) => [id, { done: !!p?.done, index: Number.isInteger(p?.index) ? p.index : undefined }]))
  return v
}
const STOPS: Record<string, string> = { keepsake: 'room/3-237', helm: 'bridge/Steuerrad', whistle: 'bridge/Dampfpfeife', gym: 'gym/Mechanisches Kamel', night: 'wireless/Morsetaste', telegram: 'writing/Sekretär', dispatch: 'purser/Rohrpost', piano: 'reception/Flügel im Empfangssalon', menu: 'dining/Speisekarte am Buffet', book: 'library/Lesepult', bunk: 'cabin', fountain: 'bath/Kühlraum', furnace: 'boilers/Feuerstand 3.1 vorn', dog: 'promenade/Hund an Backbord', top: 'promenade/Kreisel an Steuerbord', 'mail-round': 'mail/Briefsortierung', cat: 'mail/Katze am Sortiertisch' }
async function savePng(r: Role, name: string) {
  const c = document.createElement('canvas'), p = c.getContext('2d')!
  c.width = 1400; c.height = 560
  p.fillStyle = '#f3e8cf'; p.fillRect(0, 0, 1400, 560); p.strokeStyle = '#193349'; p.lineWidth = 6; p.strokeRect(22, 22, 1356, 516); p.beginPath(); p.moveTo(1010, 22); p.lineTo(1010, 538); p.stroke()
  p.fillStyle = '#193349'; p.font = '600 40px Georgia'; p.fillText('WHITE STAR LINE · R.M.S. TITANIC', 82, 110); p.font = 'bold 66px Georgia'; p.fillText(name, 82, 250, 880)
  p.font = '42px Georgia'; p.fillText(r.title + ' · ' + r.trade, 82, 330); p.fillText('Southampton  →  New York', 82, 430); p.font = '28px Georgia'; p.fillText('10. April 1912  ·  Fiktive Reise', 82, 495)
  p.textAlign = 'center'; p.fillText(r.id === 'crew' ? 'QUARTIER' : 'KABINE', 1195, 180); p.font = 'bold 90px Georgia'; p.fillText(r.cabin, 1195, 310, 330); p.font = '35px Georgia'; p.fillText('№ ' + r.ticket, 1195, 420)
  c.toBlob(b => b && download(`Titanic-Bordkarte-${r.id}.png`, b), 'image/png')
}
