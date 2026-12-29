import { descents, lowering, type End } from './davits.ts'
export function pictureBoat(open: HTMLElement, completeWatch: () => void) {
  const panel = document.querySelector<HTMLDialogElement>('#davits')!
  const get = (id: string) => panel.querySelector<HTMLElement>('#' + id)!
  const button = (id: string) => panel.querySelector<HTMLButtonElement>('#' + id)!
  const ends: End[] = ['bow', 'stern']
  const name = { bow: 'Bug', stern: 'Heck' }
  const status = get('fallStatus')
  let level = 0
  let game = lowering(level, [])
  const key = 'titanic.davits.v1'
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) ?? 'null')
    if (
      Number.isInteger(saved?.level) &&
      descents[saved.level] &&
      Array.isArray(saved.path) &&
      saved.path.length <= 12
    ) {
      const restored = lowering(saved.level, saved.path)
      if (restored.path.length === saved.path.length) {
        level = saved.level
        game = restored
      }
    }
  } catch {
    // Keep the first exercise playable if session storage is unavailable.
  }
  const next = button('fallNext')
  let frame = 0
  let bow = 40,
    stern = 40
  function position(a: number, b: number) {
    bow = a
    stern = b
    get('bowLine').setAttribute('y2', String(a))
    get('sternLine').setAttribute('y2', String(b))
    const angle = (Math.atan2(b - a, 180) * 180) / Math.PI
    get('hull').setAttribute('transform', `translate(0 ${(a + b) / 2}) rotate(${angle} 160 0)`)
  }
  function lower(a: number, b: number) {
    cancelAnimationFrame(frame)
    if (!panel.open || !game.path.length || matchMedia('(prefers-reduced-motion: reduce)').matches)
      return position(a, b)
    const start = performance.now(),
      fromBow = bow,
      fromStern = stern
    function tick(now: number) {
      const t = Math.min(1, Math.max(0, (now - start) / 300))
      const eased = t * t * (3 - 2 * t)
      position(fromBow + (a - fromBow) * eased, fromStern + (b - fromStern) * eased)
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
  }
  function draw() {
    const { depth, total, landed, limit } = game
    try {
      sessionStorage.setItem(key, JSON.stringify({ level, path: game.path }))
    } catch {
      // Continue without persistence.
    }
    if (landed && level === descents.length - 1) completeWatch()
    get('fallTitle').textContent = 'Bootswache · ' + (level + 1) + ' / ' + descents.length
    const y = (end: End) => 40 + (120 * depth[end]) / total
    for (const end of ends) {
      button(end).textContent = name[end] + (game.step(end) ? ' ↓ ' + game.step(end) : ' ✓')
      button(end).setAttribute(
        'aria-label',
        name[end] +
          (game.step(end)
            ? ' um ' + game.step(end) + (game.step(end) === 1 ? ' Stufe' : ' Stufen') + ' senken'
            : ' am Wasser'),
      )
      button(end).disabled = !game.step(end)
      button(end).classList.remove('suggest')
    }
    lower(y('bow'), y('stern'))
    get('fallDepth').textContent =
      'Bug ' + depth.bow + ' / ' + total + ' · Heck ' + depth.stern + ' / ' + total
    status.textContent = landed
      ? 'Das Boot schwimmt! Beide Leinen sind gleich lang.'
      : 'Die Pfeile zeigen den nächsten Zug. Halte Bug und Heck höchstens ' +
        limit +
        (limit === 1 ? ' Stufe' : ' Stufen') +
        ' auseinander.'
    next.hidden = !landed
    next.textContent = level === descents.length - 1 ? 'Noch mal' : 'Weiter'
    button('fallUndo').disabled = !game.path.length
    button('fallTip').hidden = landed
  }
  for (const end of ends)
    button(end).onclick = () => {
      if (!game.safe(end)) {
        status.textContent = 'Das Boot würde kippen. Senke zuerst die andere Seite.'
        return
      }
      const focused = document.activeElement
      game = lowering(level, [...game.path, end])
      draw()
      if (game.landed) next.focus()
      else if (focused === button(end) && button(end).disabled)
        button(end === 'bow' ? 'stern' : 'bow').focus()
    }
  button('fallUndo').onclick = () => {
    game = lowering(level, game.path.slice(0, -1))
    draw()
  }
  button('fallTip').onclick = () => {
    const end = ends.find(game.safe)
    if (!end) return
    button(end).classList.add('suggest')
    status.textContent =
      'Senke jetzt ' +
      (end === 'bow' ? 'den Bug' : 'das Heck') +
      '. Die Zahl am Pfeil zeigt die nächsten Stufen.'
  }
  next.onclick = () => {
    level = (level + 1) % descents.length
    game = lowering(level, [])
    draw()
    button(ends.find(game.safe) ?? 'bow').focus()
  }
  panel.onkeydown = (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      button(e.key === 'ArrowLeft' ? 'bow' : 'stern').click()
    }
  }
  panel.onclose = () => cancelAnimationFrame(frame)
  button('fallClose').onclick = () => panel.close()
  open.onclick = () => {
    draw()
    panel.showModal()
  }
}
