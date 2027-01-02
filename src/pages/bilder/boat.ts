/** Lower a boat evenly: bow and stern take turns, the next steps are known. */
import { calm, count, icon, plain, sheet } from '../ui.ts'
import { isInt, store } from '../store.ts'
import { descents, lowering, type End } from './davits.ts'

let run: (() => void) | undefined
export function open(done: () => void) { (run ??= setup(done))() }
function setup(done: () => void) {
  const disk = store('titanic.bilder.')
  const wave = (y: number) => `M0 ${y}${'q20-7 40 0t40 0'.repeat(4)}V200H0Z`
  const s = sheet('Bootswache', `
<svg id="boatside" class="vis" viewBox="0 0 320 200" aria-hidden="true"><rect width="320" height="200" fill="#1a3048"/><path d="M14 200V44Q14 10 66 10M306 200V44Q306 10 254 10" stroke="#f6f0e4" stroke-opacity=".75" stroke-width="5" fill="none" stroke-linecap="round"/><g stroke="#f3cf8a" stroke-width="2"><line id="bowLine" x1="70" y1="11" x2="70" y2="40"/><line id="sternLine" x1="250" y1="11" x2="250" y2="40"/></g><g id="hull"><path d="M44-4L276-4Q268 24 226 26H98Q58 24 44-4Z" fill="#f6f0e4"/><path d="M44-4H276" stroke="#a9713c" stroke-width="5"/></g><path d="${wave(181)}" fill="#0d1f30" stroke="#6fa9c4"/></svg>
<div><p class="note" id="fallStatus" role="status"></p>
<div class="acts"><button class="b" id="bow"></button><button class="b" id="stern"></button></div>
<div class="acts" style="margin-top:12px"><button class="round" id="fallUndo" aria-label="Zurück">${icon.undo}</button><button class="b" id="fallTip">Tipp</button><button class="b main" id="fallNext"></button></div></div>`, true)
  const ends: End[] = ['bow', 'stern'], name = { bow: 'Bug', stern: 'Heck' }, status = s.get('fallStatus'), next = s.get('fallNext')
  let level = 0, game = lowering(0, []), frame = 0, at = { bow: 40, stern: 40 }
  const old = disk.read('boot', 'titanic.davits.v1') as { level?: unknown; path?: unknown } | null
  if (old && isInt(old.level, 0, descents.length - 1) && Array.isArray(old.path) && old.path.length <= 12) {
    const back = lowering(old.level, old.path as End[])
    if (back.path.length === old.path.length) { level = old.level; game = back }
  }
  function position(bow: number, stern: number) {
    at = { bow, stern }
    s.dialog.querySelector('#bowLine')!.setAttribute('y2', String(bow)); s.dialog.querySelector('#sternLine')!.setAttribute('y2', String(stern))
    s.dialog.querySelector('#hull')!.setAttribute('transform', `translate(0 ${(bow + stern) / 2}) rotate(${(Math.atan2(stern - bow, 180) * 180) / Math.PI} 160 0)`)
  }
  function lower(bow: number, stern: number) {
    cancelAnimationFrame(frame)
    if (!s.dialog.open || !game.path.length || calm()) return position(bow, stern)
    const t0 = performance.now(), was = at
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - t0) / 300)), k = t * t * (3 - 2 * t)
      position(was.bow + (bow - was.bow) * k, was.stern + (stern - was.stern) * k)
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
  }
  function draw() {
    const { depth, total, landed, limit } = game, last = level === descents.length - 1
    disk.write('boot', { level, path: game.path })
    if (landed && last) done()
    s.title(`Bootswache · ${level + 1} / ${descents.length}`)
    for (const end of ends) {
      const b = s.get(end), n = game.step(end)
      b.textContent = name[end] + (n ? ' ↓ ' + n : ' ✓')
      b.setAttribute('aria-label', name[end] + (n ? ` um ${count(n, 'Stufe', 'Stufen')} senken` : ' am Wasser'))
      b.disabled = !n
      b.classList.remove('suggest')
    }
    lower(40 + (126 * depth.bow) / total, 40 + (126 * depth.stern) / total)
    status.textContent = landed ? 'Das Boot schwimmt! Beide Leinen sind gleich lang.'
      : game.path.length ? `Bug ${depth.bow} / ${total} · Heck ${depth.stern} / ${total}. Höchstens ${count(limit, 'Stufe', 'Stufen')} Unterschied.`
        : `Senke Bug und Heck abwechselnd, höchstens ${count(limit, 'Stufe', 'Stufen')} auseinander. Die Zahl zeigt den nächsten Zug.`
    next.hidden = !landed; next.textContent = last ? 'Noch einmal' : 'Weiter'
    s.get('fallUndo').disabled = !game.path.length
    s.get('fallTip').hidden = landed
  }
  for (const end of ends) s.get(end).onclick = () => {
    if (!game.safe(end)) { status.textContent = 'Das Boot würde kippen. Senke zuerst die andere Seite.'; return }
    const mine = document.activeElement === s.get(end)
    game = lowering(level, [...game.path, end])
    draw()
    if (game.landed) next.focus()
    else if (mine && s.get(end).disabled) s.get(end === 'bow' ? 'stern' : 'bow').focus()
  }
  s.get('fallUndo').onclick = () => { game = lowering(level, game.path.slice(0, -1)); draw() }
  s.get('fallTip').onclick = () => {
    const end = ends.find(game.safe)
    if (!end) return
    s.get(end).classList.add('suggest')
    status.textContent = `Senke jetzt ${end === 'bow' ? 'den Bug' : 'das Heck'}.`
  }
  next.onclick = () => { level = (level + 1) % descents.length; game = lowering(level, []); draw(); s.get(ends.find(game.safe) ?? 'bow').focus() }
  s.dialog.onkeydown = e => {
    if (e.repeat || !plain(e) || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return
    e.preventDefault()
    s.get(e.key === 'ArrowLeft' ? 'bow' : 'stern').click()
  }
  s.dialog.onclose = () => cancelAnimationFrame(frame)
  return () => { draw(); s.open() }
}
