// Reuse the decoded scene. All tiles together use about 720 × 486 pixels, regardless of difficulty.
export function picturePuzzle(open: HTMLButtonElement, image: HTMLImageElement) {
  const dialog = document.querySelector<HTMLDialogElement>('#puzzle')!
  const pieces = document.getElementById('pieces')!
  const info = document.getElementById('puzzleInfo')!
  const button = (name: string) => document.querySelector<HTMLButtonElement>('#puzzle' + name)!
  const preview = button('Preview')
  const undo = button('Undo')
  const size = document.querySelector<HTMLSelectElement>('#puzzleSize')!
  let side = 3
  let slots: number[] = []
  let key = ''
  type Game = { order: number[]; moves: [number, number][] }
  function save() {
    try {
      sessionStorage.setItem(key, JSON.stringify(game))
      sessionStorage.setItem('titanic.puzzle.size', String(side))
    } catch {
      // The game is still available for this visit.
    }
  }
  function restore(): Game | undefined {
    try {
      const saved = JSON.parse(sessionStorage.getItem(key) ?? 'null')
      if (
        Array.isArray(saved?.order) &&
        saved.order.length === slots.length &&
        slots.every((i) => saved.order.includes(i)) &&
        Array.isArray(saved.moves) &&
        saved.moves.every(
          (pair: unknown) => Array.isArray(pair) && pair.length === 2 && pair.every((i) => slots.includes(i)),
        )
      )
        return saved
    } catch {
      // Ignore malformed data or blocked storage.
    }
  }
  try {
    const last = sessionStorage.getItem('titanic.puzzle.size')
    if (last && ['2', '3', '4'].includes(last)) size.value = last
  } catch {
    // Default to nine pieces.
  }
  const games = new Map<string, Game>()
  let game: Game
  let chosen = -1
  let viewing = false
  function shuffle() {
    const order = slots.slice()
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * i)
      ;[order[i], order[j]] = [order[j], order[i]]
    }
    return { order, moves: [] as [number, number][] }
  }
  function swap(i: number, j: number) {
    const a = game.order
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  function select(i: number) {
    if (chosen === -1) chosen = i
    else {
      if (chosen !== i) {
        swap(i, chosen)
        game.moves.push([i, chosen])
        save()
      }
      chosen = -1
    }
    render()
  }
  let drag: { id: number; from: number; x: number; y: number; target: number; active: boolean } | undefined
  let skipClick = false
  function removeTarget() {
    const target = drag && tiles[drag.target]
    if (!target) return
    target.classList.remove('drop')
    target.querySelector('canvas')!.style.transform = ''
  }
  function cancelDrag() {
    if (!drag) return
    const tile = tiles[drag.from]
    tile.classList.remove('lift')
    tile.querySelector('canvas')!.style.transform = ''
    removeTarget()
    drag = undefined
  }
  dialog.addEventListener('cancel', (event) => {
    if (!drag) return
    event.preventDefault()
    skipClick = true
    cancelDrag()
  })
  dialog.addEventListener('close', cancelDrag)
  window.addEventListener('resize', cancelDrag)
  window.addEventListener('blur', cancelDrag)
  function createTile(i: number) {
    const tile = document.createElement('button')
    const canvas = document.createElement('canvas')
    canvas.width = 720 / side
    canvas.height = Math.round(486 / side)
    tile.append(canvas)
    tile.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0 || tile.disabled || drag) return
      skipClick = false
      tile.setPointerCapture(e.pointerId)
      drag = { id: e.pointerId, from: i, x: e.clientX, y: e.clientY, target: -1, active: false }
    }
    function track(e: PointerEvent) {
      if (!drag || drag.id !== e.pointerId) return
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y
      if (!drag.active && Math.hypot(dx, dy) < 8) return
      drag.active = skipClick = true
      tile.classList.add('lift')
      canvas.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(.92)'
      const target = tiles.indexOf(document.elementFromPoint(e.clientX, e.clientY) as HTMLButtonElement)
      const destination = target === i ? -1 : target
      if (destination === drag.target) return
      removeTarget()
      drag.target = destination
      if (destination < 0) return
      // Preview the displaced piece in the empty slot without changing the board.
      const other = tiles[destination]
      const x = tile.offsetLeft - other.offsetLeft
      const y = tile.offsetTop - other.offsetTop
      other.classList.add('drop')
      other.querySelector('canvas')!.style.transform = 'translate(' + x + 'px,' + y + 'px)'
    }
    tile.onpointermove = track
    tile.onpointerup = (e) => {
      if (!drag || drag.id !== e.pointerId) return
      track(e)
      const { target } = drag
      cancelDrag()
      if (target >= 0) {
        chosen = i
        select(target)
      }
    }
    tile.onlostpointercapture = tile.onpointercancel = (e) => {
      if (drag?.id === e.pointerId) cancelDrag()
    }
    tile.onclick = (e) => {
      if (drag || (skipClick && e.detail)) return
      select(i)
    }
    tile.onkeydown = (event) => {
      if (event.altKey || event.metaKey || event.ctrlKey) return
      const column = i % side
      const steps: Record<string, number> = {
        ArrowUp: -side,
        ArrowDown: side,
        ArrowLeft: column === 0 ? 0 : -1,
        ArrowRight: column === side - 1 ? 0 : 1,
      }
      const step = steps[event.key]
      if (step === undefined) return
      event.preventDefault()
      tiles[i + step]?.focus()
    }
    pieces.append(tile)
    return tile
  }
  let tiles: HTMLButtonElement[] = []
  function render() {
    cancelDrag()
    const right = slots.filter((i) => game.order[i] === i).length
    const won = right === slots.length
    const moves = game.moves.length
    undo.disabled = !moves || viewing
    preview.disabled = won
    preview.setAttribute('aria-pressed', String(viewing))
    preview.textContent = viewing ? 'Weiter' : 'Vorlage'
    info.textContent = viewing
      ? 'So sieht das vollständige Bild aus.'
      : won
        ? 'Bild vollendet! ' + moves + ' Züge.'
        : right +
          ' / ' +
          slots.length +
          ' richtig · ' +
          moves +
          (moves === 1 ? ' Zug. ' : ' Züge. ') +
          (chosen < 0 ? 'Ziehen oder zwei Teile antippen.' : 'Wähle das zweite Teil.')
    const w = image.naturalWidth / side,
      h = image.naturalHeight / side
    tiles.forEach((tile, i) => {
      const source = viewing ? i : game.order[i]
      const stamp = image.dataset.id + ':' + source
      if (tile.dataset.source !== stamp) {
        const canvas = tile.querySelector('canvas')!
        canvas
          .getContext('2d')!
          .drawImage(
            image,
            (source % side) * w,
            Math.floor(source / side) * h,
            w,
            h,
            0,
            0,
            canvas.width,
            canvas.height,
          )
        tile.dataset.source = stamp
      }
      tile.disabled = viewing || won
      tile.setAttribute('aria-pressed', String(chosen === i && !viewing))
      tile.setAttribute(
        'aria-label',
        'Feld ' + (i + 1) + ' · Teil ' + (source + 1) + (source === i ? ' · richtig' : ''),
      )
    })
  }
  preview.onclick = () => {
    viewing = !viewing
    render()
  }
  undo.onclick = () => {
    const move = game.moves.pop()
    if (move) swap(...move)
    save()
    chosen = -1
    render()
  }
  function start(mix = false) {
    cancelDrag()
    side = Number(size.value)
    if (tiles.length !== side * side) {
      pieces.replaceChildren()
      pieces.style.gridTemplateColumns = 'repeat(' + side + ',minmax(0,1fr))'
      slots = Array.from({ length: side * side }, (_, i) => i)
      tiles = slots.map(createTile)
    }
    key = 'titanic.puzzle.v1.' + image.dataset.id + '.' + side
    game = (!mix && (games.get(key) ?? restore())) || shuffle()
    games.set(key, game)
    save()
    chosen = -1
    viewing = false
    document.getElementById('puzzleTitle')!.textContent = 'Bildpuzzle · ' + image.alt
    render()
  }
  size.onchange = () => start()
  button('Mix').onclick = () => start(true)
  button('Close').onclick = () => dialog.close()
  open.onclick = () => {
    if (!image.complete || !image.naturalWidth) return
    start()
    dialog.showModal()
  }
}
