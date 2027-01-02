/** Deck plan with search: every room of the directory, own walks, pins, links. */
import { decks, places } from '../data/catalog.ts'
import { compareRooms, destinationId, searchDirectory, type Destination } from '../data/directory.ts'
import { footprint, halfLength, layouts, nameOf, type Room } from '../data/manifest.ts'
import { tourStops } from '../data/tourStops.ts'
import { travel } from '../play/travel.ts'
import { el, row } from '../ui/ui.ts'
import { load, save } from './store.ts'
import { destination, type Tour } from './tour.ts'

const COLOR: Record<string, string> = { gate: '#e0b66a', class1: '#8c6f4f', class2: '#5f7d78', class3: '#6b7590', suite: '#a07c4e', parlour: '#a07c4e' }
const textOf = (d: Destination) => places.find(p => p.id === (d.point?.id ?? d.goal.target))?.description ?? ''
let shown = -1

export function open(t: Tour, back?: () => void) {
  const { ctx } = t, { ui, player, world } = ctx
  if (shown < 0 || world.annex?.id.startsWith('hall')) shown = world.annex?.id.startsWith('hall') ? +world.annex.id[4] : Math.max(0, shown)
  const pins: string[] = load('pins', [])
  const again = () => open(t, back)

  const detail = (d: Destination) => void ui.panel(d.name, root => {
    const to = destination(d), id = destinationId(d), stops = tourStops.filter(s => !d.point && s.id === d.goal.target)
    const walk = el('button.b.main', { onclick: () => ui.leave(() => { t.go(to, d.name); player.lock() }) }, 'Zu Fuß hingehen')
    const jump = el('button.b', { onclick: () => ui.leave(() => void travel(ctx, to).then(() => player.lock())) }, 'Direkt dorthin')
    const add = el('button', { onclick: () => { t.draft.push(d); save('draft', t.draft.map(destinationId)); add.textContent = `Im Rundgang · ${t.draft.length}` } }, '+ Rundgang')
    const pin = el('button', { 'aria-pressed': String(pins.includes(id)), onclick: () => { const i = pins.indexOf(id); if (i < 0) pins.push(id); else pins.splice(i, 1); save('pins', pins); pin.setAttribute('aria-pressed', String(i < 0)) } }, 'Merken')
    root.append(...([el('p.dim', {}, decks[d.goal.deck]), textOf(d) && el('p', {}, textOf(d)), el('div.rows', {}, walk, jump), el('div.seg', {}, add, pin),
      stops.length ? el('div.list', {}, ...stops.map(s => row(s.name, '', () => detail({ goal: s.goal ?? d.goal, point: s, name: s.name })))) : null].filter(Boolean) as Node[]))
  }, again)

  const draft = () => void ui.panel('Mein Rundgang', root => {
    const draw = () => {
      root.textContent = ''
      const keep = () => { save('draft', t.draft.map(destinationId)); draw() }
      root.append(el('div.list', {}, ...t.draft.map((d, i) => el('div.row', {}, el('span', {}, `${i + 1}. ${d.name}`, el('small', {}, decks[d.goal.deck])),
        i ? el('button.icon', { 'aria-label': 'Nach oben', onclick: () => { [t.draft[i - 1], t.draft[i]] = [t.draft[i], t.draft[i - 1]]; keep() } }, '↑') : null,
        el('button.icon', { 'aria-label': 'Entfernen', onclick: () => { t.draft.splice(i, 1); keep() } }, '×')))))
      if (!t.draft.length) { root.append(el('p.dim', {}, 'Füge im Deckplan Orte hinzu.')); return }
      const share = el('button.b', {
        onclick: async () => {
          const u = new URL(location.href); u.search = u.hash = ''
          for (const d of t.draft) u.searchParams.append('rundgang', destinationId(d))
          try { await navigator.clipboard.writeText(u.href); share.textContent = 'Link kopiert' } catch { const i = el('input', { type: 'text', readOnly: true, value: u.href, 'aria-label': 'Link' }); share.replaceWith(i); i.select() }
        },
      }, 'Link kopieren')
      root.append(el('div.rows', {}, el('button.b.main', { onclick: () => ui.leave(() => { t.walkPlan(t.draft.slice()); player.lock() }) }, 'Rundgang starten'), share))
    }
    draw()
  }, again)

  void ui.panel('Deckplan', root => {
    const find = el('input', { type: 'search', placeholder: 'Raum, Kabine oder Ort', 'aria-label': 'Suchen', autocomplete: 'off' }), list = el('div.list')
    const tabs = el('div.seg.tabs', {}, ...decks.map((d, i) => el('button', { 'aria-pressed': 'false', onclick: () => { shown = i; find.value = ''; draw() }, title: d, 'aria-label': d }, i === 0 ? 'Boot' : i === 8 ? 'Orlop' : i === 9 ? 'Tank' : d[0]))), cv = el('canvas.plan', { role: 'img', 'aria-label': 'Grundriss des Decks' })
    const entry = (d: Destination) => row(d.name, decks[d.goal.deck] + (d.point ? ' · ' + (places.find(p => p.id === d.point!.id)?.title ?? '') : ''), () => detail(d))
    const wholeDeck = () => {
      const seen = new Set<string>(), cells = layouts[shown].filter(c => c.kind && c.kind !== 'casing').sort(compareRooms)
      const named = cells.filter(c => !c.number && !seen.has(c.title) && seen.add(c.title)), cabins = cells.filter(c => c.number)
      return [...named, ...cabins].map(c => ({ goal: c, name: nameOf(c) }))
    }
    const draw = () => {
      ;[...tabs.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === shown)))
      const hits = find.value.trim() ? searchDirectory(find.value) ?? [] : null
      cv.hidden = !!hits; tabs.hidden = !!hits
      list.textContent = ''
      const all: Destination[] = hits ?? wholeDeck(), pinned = hits ? [] : pins.map(id => all.find(d => destinationId(d) === id) ?? findId(id)).filter(Boolean) as Destination[]
      if (!hits && t.draft.length) list.append(row('Mein Rundgang', `${t.draft.length} Orte`, draft))
      for (const d of pinned) list.append(row(d.name, 'Gemerkt', () => detail(d), '★'))
      for (const d of all.slice(0, 60)) list.append(entry(d))
      if (all.length > 60) { const more = el('button.b', { onclick: () => { more.remove(); for (const d of all.slice(60)) list.append(entry(d)) } }, `Alle ${all.length} zeigen`); list.append(more) }
      if (!all.length) list.append(el('p.dim', {}, 'Nichts gefunden.'))
      if (!hits) requestAnimationFrame(() => paint(cv, t))
    }
    cv.onclick = e => {
      const r = cv.getBoundingClientRect(), { x, z } = unmap(cv, e.clientX - r.left, e.clientY - r.top, r.width, r.height)
      const c = hit(x, z); if (c) detail({ goal: c, name: nameOf(c) })
    }
    find.oninput = draw
    root.append(find, tabs, cv, list); draw()
  }, back)
}
const findId = (id: string) => (searchDirectory(id.split('/').pop()!) ?? []).find(d => destinationId(d) === id)
const hit = (x: number, z: number): Room | undefined => layouts[shown].filter(c => c.kind && c.kind !== 'casing').find(c => { const f = footprint(c); return x >= f.left && x <= f.right && z >= f.low && z <= f.high })
const H = 14.5
/** Bow at the top on narrow screens would need a long picture: the plan lies on its side, bow to the right. */
const map = (w: number, h: number) => ({ sx: w / (halfLength[shown] * 2 + 4), sz: h / (2 * H) })
const unmap = (_: HTMLCanvasElement, px: number, py: number, w: number, h: number) => { const { sx, sz } = map(w, h); return { x: (px - w / 2) / sx, z: (py - h / 2) / sz } }
function paint(cv: HTMLCanvasElement, t: Tour) {
  const w = cv.clientWidth, h = cv.clientHeight, k = Math.min(2, devicePixelRatio), g = cv.getContext('2d')!
  if (!w) return
  cv.width = w * k; cv.height = h * k; g.scale(k, k); g.translate(w / 2, h / 2)
  const { sx, sz } = map(w, h)
  for (const c of layouts[shown]) { if (!c.kind || c.kind === 'casing') continue; const f = footprint(c); g.fillStyle = COLOR[c.kind] ?? '#56636f'; g.fillRect(f.left * sx + 0.4, f.low * sz + 0.4, (f.right - f.left) * sx - 0.8, (f.high - f.low) * sz - 0.8) }
  const a = t.ctx.world.annex, p = t.ctx.player.pos
  if (a?.id === 'hall' + shown || (!a && ((shown === 0 && p.y > 17) || (shown === 1 && p.y > 14 && p.y < 17)))) { g.fillStyle = '#fff'; g.strokeStyle = '#0d1724'; g.lineWidth = 2; g.beginPath(); g.arc(p.x * sx, p.z * sz, 5, 0, 7); g.fill(); g.stroke() }
}
