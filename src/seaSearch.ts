import { cells, columns, seaRoute } from './seaRoute.ts'

const symbols = {
  boat: ['◈', 'Dein Boot'],
  water: ['∼', 'Wasser'],
  ice: ['▲', 'Eis'],
  light: ['✦', 'Hilferuf'],
  ship: ['⚓', 'Schiff'],
}
export function seaSearch(open: HTMLButtonElement) {
  const dialog = document.querySelector<HTMLDialogElement>('#search')!
  const sea = dialog.querySelector<HTMLElement>('#sea')!
  const undo = dialog.querySelector<HTMLButtonElement>('#seaUndo')!
  let route = seaRoute([])
  const tiles = Array.from({ length: cells }, (_, i) => {
    const tile = document.createElement('button')
    tile.onclick = () => row(i)
    sea.append(tile)
    return tile
  })
  function row(index: number) {
    if (!route.canRow(index)) return
    const saved = route.kind(index) === 'light'
    route = seaRoute([...route.path, index])
    draw(saved)
  }
  function draw(saved = false) {
    const { left, arrived, rescued, path } = route
    undo.disabled = !path.length
    dialog.querySelector('#seaStats')!.textContent =
      left + ' Ruderschläge übrig · ' + rescued + ' / 3 gerettet'
    dialog.querySelector('#seaStory')!.textContent = arrived
      ? rescued === 3
        ? 'Alle drei sind sicher an Bord. Die Besatzung reicht euch warme Decken.'
        : 'Am Schiff angekommen. Du hast ' + rescued + ' von 3 Menschen gerettet.'
      : !left
        ? 'Die Kraft reicht nicht bis zum Schiff. Nimm einen Zug zurück.'
        : saved
          ? 'Du ziehst jemanden ins Boot. ' +
            (rescued === 3 ? 'Jetzt zum Schiff!' : 'Weitere Lichter blinken im Eis.')
          : 'Rette möglichst viele Menschen und erreiche das Schiff, bevor deine Kraft nachlässt.'
    tiles.forEach((tile, i) => {
      const kind = route.kind(i)
      tile.dataset.kind = kind
      tile.disabled = !route.canRow(i)
      tile.textContent = symbols[kind][0]
      tile.setAttribute(
        'aria-label',
        symbols[kind][1] + ' · ' + String.fromCharCode(65 + (i % columns)) + (1 + Math.floor(i / columns)),
      )
    })
  }
  dialog.onkeydown = (event) => {
    const step = new Map([
      ['ArrowLeft', -1],
      ['ArrowRight', 1],
      ['ArrowUp', -columns],
      ['ArrowDown', columns],
    ]).get(event.key)
    if (!step) return
    event.preventDefault()
    if (!event.repeat) row(route.boat + step)
  }
  undo.onclick = () => {
    route = seaRoute(route.path.slice(0, -1))
    draw()
  }
  dialog.querySelector<HTMLButtonElement>('#seaReset')!.onclick = () => {
    route = seaRoute([])
    draw()
  }
  dialog.querySelector<HTMLButtonElement>('#seaClose')!.onclick = () => dialog.close()
  open.onclick = () => {
    draw()
    dialog.showModal()
  }
}
