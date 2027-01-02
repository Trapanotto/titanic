/** Search at sea on three charts, with fog, bearings, course advice and a replay of every voyage. */
import { button, calm, count, icon, plain, sheet } from '../ui.ts'
import { store } from '../store.ts'
import { cells, columns, goldTurns, seaBearing, seaHint, seaRoute } from './seaRoute.ts'
import { seaSignal, signalCaption } from './seaSignal.ts'

type Route = ReturnType<typeof seaRoute>
const CHARTS = [false, true, 'tide'] as const, NAMES = ['Lichter im Eis', 'In der Strömung', 'Treibeis']
const disk = store('titanic.rettung.'), OLD = 'titanic.seaSearch.v1'
const use = (id: string, turn = 0) => `<svg viewBox="0 0 32 32" aria-hidden="true"${turn ? ` style="transform:rotate(${turn}deg)"` : ''}><use href="#s-${id}"/></svg>`
const place = (i: number) => String.fromCharCode(65 + (i % columns)) + (1 + Math.floor(i / columns))
const arrows = new Map([[1, [0, 'rechts']], [-1, [180, 'links']], [columns, [90, 'unten']], [-columns, [270, 'oben']]] as [number, [number, string]][])
const words = { boat: 'Dein Boot', water: 'Wasser', ice: 'Eis', light: 'Hilferuf', ship: 'Schiff' }

const s = sheet('', `<div><div id="sea" class="vis" role="group" aria-label="Seekarte"></div></div>
<div><p id="seaStats" class="gold small" style="margin-top:8px"></p><p class="note" id="seaStory" role="status"></p><p class="dim small" id="legend"></p>
<div id="replayBox" hidden><input id="seaTime" type="range" min="0" value="0" aria-label="Zug im Rückblick"><div class="acts"><button class="round" id="seaPrev" aria-label="Ein Zug zurück">${icon.back}</button><button class="round" id="seaNext" aria-label="Ein Zug vor">${icon.next}</button><button class="b" id="seaReturn">Zur Karte</button><button class="b main" id="seaPlay">Abspielen</button></div></div>
<div class="acts" id="seaActs" style="margin-top:12px"><button class="round" id="seaUndo" aria-label="Zug zurücknehmen">${icon.undo}</button><button class="round" id="seaReset" aria-label="Neu beginnen">${icon.again}</button><button class="b" id="seaFog" aria-pressed="false">Nebel</button><button class="b" id="seaHint">Kurs</button><button class="b" id="seaReplay">Rückblick</button></div>
<div class="acts" id="seaOn" style="margin-top:10px"><button class="b main" id="seaListen">Lauschen</button><button class="b main" id="seaChart"></button></div></div>`, true)
const sea = s.get<HTMLElement>('sea'), story = s.get('seaStory'), stats = s.get('seaStats'), time = s.get<HTMLInputElement>('seaTime'), box = s.get('replayBox'), acts = s.get('seaActs'), on = s.get('seaOn')
const undo = s.get('seaUndo'), fogButton = s.get('seaFog'), hint = s.get('seaHint'), listen = s.get('seaListen'), replay = s.get('seaReplay'), chart = s.get('seaChart'), play = s.get('seaPlay'), prev = s.get('seaPrev'), next = s.get('seaNext')
const signal = seaSignal()

// ---- what is kept: the search after the board game and one voyage per exercise ----------
interface Voyage { route: Route; fog: boolean }
const chartOf = (v: unknown) => (v === true || v === 'tide' ? v : false)
function restore(key: string, old: string, type?: (typeof CHARTS)[number]): Voyage {
  const v = disk.read(key, old) as { path?: unknown; current?: unknown; fog?: unknown } | number[] | null
  const path = Array.isArray(v) ? v : Array.isArray(v?.path) ? v.path : []
  return { route: seaRoute(path, type ?? (Array.isArray(v) ? false : chartOf(v?.current))), fog: !Array.isArray(v) && v?.fog === true }
}
const story0 = restore('suche', OLD), practice = CHARTS.map((c, i) => restore('uebung' + i, `${OLD}.drill${i}`, c))
function best(i: number) {
  const path = disk.read('bestmarke' + i, `${OLD}.best.${i}`)
  if (Array.isArray(path)) { const r = seaRoute(path, CHARTS[i]); if (r.arrived && r.rescued === 3) return r.path.length }
  return Infinity
}
const records = practice.map((_, i) => best(i))
let drill = -1, route = story0.route, fog = story0.fog, playback = 0
function keep() {
  const v = drill < 0 ? story0 : practice[drill]
  v.route = route; v.fog = fog
  disk.write(drill < 0 ? 'suche' : 'uebung' + drill, { path: route.path, current: route.current, fog })
  if (drill >= 0 && route.arrived && route.rescued === 3 && route.path.length < records[drill]) {
    records[drill] = route.path.length
    disk.write('bestmarke' + drill, route.path)
  }
}

// ---- the chart --------------------------------------------------------------------
const tiles = Array.from({ length: cells }, (_, i) => { const t = button('', () => row(i), ''); sea.append(t); return t })
function paint(r: Route, trail?: Set<number>) {
  tiles.forEach((t, i) => {
    const real = r.kind(i), kind = !trail && fog && real === 'light' && !r.canRow(i) ? 'water' : real
    const turns = r.channel(i), drift = r.drift(i), arrow = drift && arrows.get(drift)
    t.className = trail?.has(i) ? 'trail' : ''
    t.disabled = !!trail || !r.canRow(i)
    t.removeAttribute('aria-keyshortcuts')
    if (kind !== 'boat' && turns !== undefined) {
      t.dataset.kind = turns ? 'channel' : 'blocked'
      t.innerHTML = turns ? String(turns) : use('blocked')
      t.setAttribute('aria-label', `Eispassage · ${place(i)} · ${turns === 0 ? 'jetzt gesperrt' : turns === 1 ? 'nur jetzt offen' : 'zwei Züge offen'}`)
    } else if (kind !== 'boat' && arrow) {
      t.dataset.kind = 'current'
      t.innerHTML = use('current', arrow[0])
      t.setAttribute('aria-label', `Strömung nach ${arrow[1]} · ${place(i)} bis ${place(i + drift)}${i + drift === r.boat ? ' · führt zurück zum Boot' : ''}`)
    } else {
      const wait = kind === 'boat' && !t.disabled
      t.dataset.kind = kind
      t.innerHTML = kind === 'water' ? '' : use(kind)
      t.setAttribute('aria-label', `${words[kind]} · ${place(i)}${wait ? ' · Einen Zug warten (W)' : ''}`)
      if (wait) t.setAttribute('aria-keyshortcuts', 'w')
    }
  })
}
function glide(from: number, via: number, to: number) {
  const icon = tiles[to].querySelector('svg')
  if (from === to || calm() || !icon?.animate) return
  const steps = via === to ? [from, to] : [from, via, to]
  icon.animate(steps.map(i => ({ transform: `translate(${tiles[i].offsetLeft - tiles[to].offsetLeft}px,${tiles[i].offsetTop - tiles[to].offsetTop}px)` })), { duration: steps.length === 3 ? 420 : 200, easing: 'ease-in-out' })
}
function pause() { clearInterval(playback); playback = 0; play.textContent = 'Abspielen' }
function text(saved: boolean) {
  const { left, arrived, rescued, path, current } = route, gold = goldTurns[drill]
  if (arrived) return rescued < 3 ? `Am Schiff angekommen. Du hast ${rescued} von 3 Menschen gerettet.`
    : drill < 0 ? 'Alle drei sind sicher an Bord. Die Besatzung reicht euch warme Decken.'
      : `Alle drei gerettet! ` + (path.length === gold ? `★ Gold mit ${path.length} Zügen.` : `${path.length} Züge · Gold mit ${gold}.`)
  if (!left) return 'Die Kraft reicht nicht bis zum Schiff. Nimm einen Zug zurück.'
  if (saved) return 'Du ziehst jemanden ins Boot. ' + (rescued === 3 ? 'Jetzt zum Schiff!' : fog ? 'Lausche erneut.' : 'Weitere Lichter blinken im Eis.')
  if (rescued === 3) return fog ? 'Alle sind im Boot. Lausche dem Nebelhorn des Schiffs.' : 'Alle sind im Boot. Steuere das Schiff an.'
  if (fog) return 'Im Nebel siehst du nur nahe Lichter. „Lauschen“ zeigt die Richtung zum nächsten Signal.'
  return current === 'tide' ? 'Rette drei Menschen und erreiche das Schiff. Die Eispassagen wechseln mit jedem Zug.'
    : current ? 'Pfeile tragen dich ein Feld weiter, ohne Kraft zu kosten. Rette drei Menschen und erreiche das Schiff.'
      : 'Rette möglichst viele Menschen und erreiche das Schiff, bevor deine Kraft nachlässt.'
}
function draw(saved = false) {
  const { left, arrived, rescued, path, current } = route, end = arrived || !left, tide = current === 'tide'
  keep(); signal.stop(); pause()
  s.title(NAMES[CHARTS.indexOf(current)])
  box.hidden = true; acts.hidden = false
  on.hidden = !arrived && (end || !fog); chart.hidden = !arrived
  chart.textContent = drill >= 0 ? 'Weitere Seeübungen' : tide ? 'Zur ersten Karte' : current ? 'Dritte Suche · Treibeis' : 'Zweite Suche · Strömung'
  replay.hidden = !end; hint.hidden = end; listen.hidden = end || !fog; fogButton.hidden = end
  fogButton.setAttribute('aria-pressed', String(fog))
  undo.disabled = !path.length
  sea.classList.toggle('fog', fog && !end)
  stats.textContent = `${count(left, tide ? 'Zug' : 'Ruderschlag', tide ? 'Züge' : 'Ruderschläge')} übrig · ${rescued} / 3 gerettet`
  story.textContent = text(saved)
  s.get('legend').hidden = end
  s.get('legend').textContent = tide ? 'Zahl: so viele Züge offen. ×: gesperrt. Boot antippen oder W: einen Zug warten.' : 'Tippe auf ein helles Feld oder nutze die Pfeiltasten.'
  paint(route)
}
function row(i: number) {
  if (!route.canRow(i)) return
  const from = route.boat, before = route.rescued
  route = seaRoute([...route.path, i], route.current)
  draw(route.rescued > before)
  if (i === from) {
    if (!route.left) return
    const open = tiles.flatMap((_, k) => (route.channel(k) === 2 && route.canRow(k) ? [place(k)] : []))
    story.textContent = 'Du wartest einen Zug. ' + (open.length ? 'Jetzt offen: ' + open.join(' und ') + '.' : 'Prüfe die neuen Öffnungen im Eis.')
    return
  }
  if (route.boat !== i && route.left && !route.arrived) story.textContent = `Die Strömung trägt dich von ${place(i)} nach ${place(route.boat)}.${route.rescued > before ? ' Eine Person steigt zu.' : ''}`
  glide(from, i, route.boat)
}
hint.onclick = () => {
  signal.stop()
  const a = seaHint(route)
  if (!a) { story.textContent = 'Das Schiff ist zu weit entfernt. Nimm einen Zug zurück.'; return }
  const drift = route.drift(a.next)
  tiles[a.next].classList.add('hint')
  if (drift) tiles[a.next + drift].classList.add('landing')
  story.textContent = `${a.next === route.boat ? 'Warte im Boot' : 'Rudere nach ' + place(a.next) + (drift ? ' → ' + place(a.next + drift) : '')}. Ziel in ${a.distance === 1 ? '1 Zug' : a.distance + ' Zügen'} mit ${a.rescued} von 3 Geretteten.`
}
listen.onclick = () => { const b = seaBearing(route); if (b) { story.textContent = signalCaption(b); signal.play(b) } }
fogButton.onclick = () => { fog = !fog; draw() }
undo.onclick = () => { route = seaRoute(route.path.slice(0, -1), route.current); draw() }
s.get('seaReset').onclick = () => { route = seaRoute([], route.current); draw() }
chart.onclick = () => {
  if (drill >= 0) { s.close(); return drills() }
  route = seaRoute([], CHARTS[(CHARTS.indexOf(route.current) + 1) % 3])
  draw(); s.focus()
}

// ---- replay: every turn is rebuilt, so looking back never changes the voyage -------------
function review(move = false) {
  const n = time.valueAsNumber, all = route.path, now = seaRoute(all.slice(0, n), route.current), was = seaRoute(all.slice(0, Math.max(0, n - 1)), route.current), to = now.path.at(-1)
  const trail = new Set([seaRoute([], route.current).boat, ...now.path.flatMap(i => [i, i + (route.drift(i) ?? 0)])])
  paint(now, trail)
  prev.disabled = n === 0; next.disabled = n === all.length
  if (move && to !== undefined) glide(was.boat, to, now.boat)
  if (next.disabled) pause()
  time.setAttribute('aria-valuetext', `Zug ${n} von ${all.length}`)
  stats.textContent = `Zug ${n} / ${all.length} · ${now.rescued} / 3 gerettet`
  story.textContent = (to === undefined ? 'Start auf ' + place(now.boat) : was.boat === now.boat ? 'Warten auf ' + place(now.boat) : now.boat !== to ? `Strömung von ${place(to)} nach ${place(now.boat)}` : `${place(was.boat)} → ${place(now.boat)}`)
    + (now.rescued > was.rescued ? ' · Person aufgenommen' : '') + (now.arrived ? ' · Schiff erreicht' : !now.left ? ' · Keine Kraft mehr' : '') + '.'
}
replay.onclick = () => {
  signal.stop()
  acts.hidden = on.hidden = true; box.hidden = false
  sea.classList.remove('fog')
  s.title('Rückblick')
  time.max = String(route.path.length); time.value = '0'
  review(); time.focus()
}
play.onclick = () => {
  if (playback) return pause()
  if (next.disabled) { time.value = '0'; review() }
  play.textContent = 'Pause'
  playback = window.setInterval(() => {
    if (!s.dialog.open || box.hidden || document.hidden) return pause()
    time.stepUp(); review(true)
  }, 900)
}
time.onpointerdown = pause
time.oninput = () => { pause(); review() }
prev.onclick = () => { pause(); time.stepDown(); review() }
next.onclick = () => { pause(); time.stepUp(); review(true) }
s.get('seaReturn').onclick = () => { draw(); replay.focus() }
// A tile under the boat is disabled and loses the focus, so the keys belong to the whole page.
document.addEventListener('keydown', e => {
  if (!s.dialog.open || !box.hidden || !plain(e)) return
  const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns }[e.key], wait = route.current === 'tide' && e.key.toLowerCase() === 'w'
  if (!step && !wait) return
  e.preventDefault()
  if (e.repeat) return
  const to = route.boat + (step ?? 0)
  row(to)
})
s.dialog.onclose = () => { pause(); signal.close() }
addEventListener('pagehide', pause)
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); signal.stop() } })

// ---- entrances -----------------------------------------------------------------------
function enter(d: number) {
  drill = d
  const v = d < 0 ? story0 : practice[d]
  route = v.route; fog = v.fog
  draw(); s.open()
}
export const campaign = () => enter(-1)
/** The board game begins again: so does its search. */
export function forget() { story0.route = seaRoute([]); disk.write('suche', { path: [], current: false, fog: story0.fog }) }
const list = sheet('Seeübungen', '<p class="dim" style="margin-bottom:12px">Wähle eine Karte und rette drei Menschen.</p><div class="rows drills" id="drillRows"></div>')
const rows = NAMES.map((name, i) => {
  const b = button('', () => { list.close(); enter(i) })
  b.innerHTML = `<b>${name}</b><span class="small"></span><span class="small gold"></span>`
  list.get('drillRows').append(b)
  return b
})
export function drills() {
  rows.forEach((b, i) => {
    const { arrived, left, path, rescued } = practice[i].route, gold = records[i] === goldTurns[i], [state, record] = b.querySelectorAll('span')
    b.classList.toggle('best', gold)
    state.textContent = arrived ? `${rescued} / 3 gerettet · ${count(path.length, 'Zug', 'Züge')}` : !left ? 'Erschöpft · Rückblick' : `${path.length ? 'Fortsetzen' : 'Start'} · ${count(left, 'Zug', 'Züge')}`
    record.textContent = gold ? `★ Gold · ${records[i]} Züge` : records[i] < Infinity ? `Bestmarke ${records[i]} · Gold mit ${goldTurns[i]}` : `Gold mit ${goldTurns[i]} Zügen`
  })
  list.open()
}
