// Reuse the decoded scene. The nine canvases together hold one 720 × 486 image.
export function picturePuzzle(open: HTMLButtonElement, image: HTMLImageElement) {
  const dialog = document.querySelector<HTMLDialogElement>('#puzzle')!
  const pieces = document.getElementById('pieces')!
  const info = document.getElementById('puzzleInfo')!
  const button = (name: string) => document.querySelector<HTMLButtonElement>('#puzzle' + name)!
  const preview = button('Preview')
  const undo = button('Undo')
  const slots = Array.from({ length: 9 }, (_, i) => i)
  const games = new Map<string, { order: number[]; moves: [number, number][] }>()
  let game: { order: number[]; moves: [number, number][] }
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
      }
      chosen = -1
    }
    render()
  }
  function createTile(i: number) {
    const tile = document.createElement('button')
    const canvas = document.createElement('canvas')
    canvas.width = 240
    canvas.height = 162
    tile.append(canvas)
    tile.onclick = () => select(i)
    pieces.append(tile)
    return tile
  }
  let tiles: HTMLButtonElement[] = []
  function render() {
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
          ' / 9 richtig · ' +
          moves +
          ' Züge. ' +
          (chosen < 0 ? 'Tippe zwei Teile zum Tauschen an.' : 'Wähle das zweite Teil.')
    const w = image.naturalWidth / 3,
      h = image.naturalHeight / 3
    tiles.forEach((tile, i) => {
      const source = viewing ? i : game.order[i]
      const c = tile.querySelector('canvas')!.getContext('2d')!
      c.drawImage(image, (source % 3) * w, Math.floor(source / 3) * h, w, h, 0, 0, 240, 162)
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
    chosen = -1
    render()
  }
  function start(mix = false) {
    const id = image.dataset.id!
    game = (!mix && games.get(id)) || shuffle()
    games.set(id, game)
    chosen = -1
    viewing = false
    document.getElementById('puzzleTitle')!.textContent = 'Bildpuzzle · ' + image.alt
    render()
  }
  button('Mix').onclick = () => start(true)
  button('Close').onclick = () => dialog.close()
  open.onclick = () => {
    if (!image.complete || !image.naturalWidth) return
    if (!tiles.length) tiles = slots.map(createTile)
    start()
    dialog.showModal()
  }
}
