import { descents, lowering, type End } from './davits.ts'
export function pictureBoat(open: HTMLElement) {
  const panel = document.querySelector<HTMLDialogElement>('#davits')!
  const get = (id: string) => panel.querySelector<HTMLElement>('#' + id)!
  const button = (id: string) => panel.querySelector<HTMLButtonElement>('#' + id)!
  const ends: End[] = ['bow', 'stern']
  const name = { bow: 'Bug', stern: 'Heck' }
  const status = get('fallStatus')
  let level = 0
  let game = lowering(level, [])
  const next = button('fallNext')
  function draw() {
    const { depth, total, landed, limit } = game
    get('fallTitle').textContent = 'Bootswache · ' + (level + 1) + ' / ' + descents.length
    const y = (end: End) => 40 + (120 * depth[end]) / total
    for (const end of ends) {
      get(end + 'Line').setAttribute('y2', String(y(end)))
      button(end).textContent = name[end] + (game.step(end) ? ' ↓ ' + game.step(end) : ' ✓')
      button(end).disabled = !game.step(end)
      button(end).classList.remove('suggest')
    }
    const angle = (Math.atan2(y('stern') - y('bow'), 180) * 180) / Math.PI
    get('hull').setAttribute(
      'transform',
      'translate(0 ' + (y('bow') + y('stern')) / 2 + ') rotate(' + angle + ' 160 0)',
    )
    get('fallDepth').textContent =
      'Bug ' + depth.bow + ' / ' + total + ' · Heck ' + depth.stern + ' / ' + total
    status.textContent = landed
      ? 'Das Boot schwimmt! Beide Leinen sind gleich lang.'
      : 'Senke beide Seiten bis zum Wasser. Maximaler Unterschied · ' +
        limit +
        (limit === 1 ? ' Stufe.' : ' Stufen.')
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
      game = lowering(level, [...game.path, end])
      draw()
      if (game.landed) next.focus()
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
    button('bow').focus()
  }
  button('fallClose').onclick = () => panel.close()
  open.onclick = () => {
    draw()
    panel.showModal()
  }
}
