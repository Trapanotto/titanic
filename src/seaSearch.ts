import { cells, columns, seaHint, seaRoute } from './seaRoute.ts'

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
  const hint = dialog.querySelector<HTMLButtonElement>('#seaHint')!
  const storageKey = 'titanic.seaSearch.v1'
  let route = seaRoute([])
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey) ?? '[]')
    if (Array.isArray(saved)) route = seaRoute(saved)
  } catch {
    // The search works without storage.
  }
  const coordinate = (i: number) => String.fromCharCode(65 + (i % columns)) + (1 + Math.floor(i / columns))
  hint.onclick = () => {
    const advice = seaHint(route)
    const story = dialog.querySelector('#seaStory')!
    if (!advice) {
      story.textContent = 'Das Schiff ist zu weit entfernt. Nimm einen Zug zurück.'
      return
    }
    tiles[advice.next].classList.add('hint')
    story.textContent =
      'Rudere nach ' +
      coordinate(advice.next) +
      '. Ziel in ' +
      advice.distance +
      (advice.distance === 1 ? ' Zug' : ' Zügen') +
      ' mit ' +
      advice.rescued +
      ' von 3 Geretteten.'
  }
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
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(path))
    } catch {
      // Keep in-memory undo available.
    }
    hint.disabled = arrived || !left
    undo.disabled = !path.length
    dialog.querySelector('#seaStats')!.textContent =
      left + (left === 1 ? ' Ruderschlag übrig · ' : ' Ruderschläge übrig · ') + rescued + ' / 3 gerettet'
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
      tile.classList.remove('hint')
      tile.dataset.kind = kind
      tile.disabled = !route.canRow(i)
      if (kind === 'boat' || kind === 'ship') {
        tile.innerHTML = `<svg aria-hidden="true" viewBox="0 0 32 32"><use href="#icon-${kind}"/></svg>`
      } else tile.textContent = symbols[kind][0]
      tile.setAttribute('aria-label', symbols[kind][1] + ' · ' + coordinate(i))
    })
  }
  // An occupied tile becomes disabled and Chromium can move focus to body.
  document.addEventListener('keydown', (event) => {
    if (!dialog.open || event.altKey || event.metaKey || event.ctrlKey) return
    const step = new Map([
      ['ArrowLeft', -1],
      ['ArrowRight', 1],
      ['ArrowUp', -columns],
      ['ArrowDown', columns],
    ]).get(event.key)
    if (!step) return
    event.preventDefault()
    if (!event.repeat) row(route.boat + step)
  })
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
  return () => {
    route = seaRoute([])
    draw()
  }
}
