/** The current picture as a puzzle with 4, 9 or 16 pieces. Drag, tap two pieces, or use the keyboard. */
import { count, icon, sheet } from '../ui.ts'
import { store } from '../store.ts'
import type { Stop } from './stops.ts'

const W = 960, H = 720
type Game = { order: number[]; moves: [number, number][] }
let run: ((image: HTMLImageElement, stop: Stop) => void) | undefined
export async function open(shown: HTMLImageElement, stop: Stop) {
  // The file itself: an image chosen from a srcset reports its size on the page, not its pixels.
  const image = new Image()
  image.src = shown.currentSrc || shown.src
  await image.decode()
  ;(run ??= setup())(image, stop)
}
function setup() {
  const disk = store('titanic.bilder.')
  const s = sheet('Bildpuzzle', `<div id="pieces" class="vis" role="group" aria-label="Puzzleteile"></div>
<div><p class="note" id="puzzleInfo" role="status"></p>
<div class="seg" role="group" aria-label="Anzahl der Teile" style="margin-bottom:12px"><button data-side="2">4 Teile</button><button data-side="3">9 Teile</button><button data-side="4">16 Teile</button></div>
<div class="acts"><button class="round" id="puzzleUndo" aria-label="Rückgängig">${icon.undo}</button><button class="round" id="puzzleMix" aria-label="Neu mischen">${icon.again}</button><button class="b" id="puzzlePreview" aria-pressed="false">Vorlage</button></div></div>`, true)
  const pieces = s.get<HTMLElement>('pieces'), info = s.get('puzzleInfo'), undo = s.get('puzzleUndo'), preview = s.get('puzzlePreview')
  const sizes = [...s.dialog.querySelectorAll<HTMLButtonElement>('[data-side]')], games = new Map<string, Game>()
  let image: HTMLImageElement, stop: Stop, side = 3, slots: number[] = [], tiles: HTMLButtonElement[] = [], key = '', game: Game, chosen = -1, viewing = false
  const last = disk.read('puzzle.teile', 'titanic.puzzle.size')
  if ([2, 3, 4].includes(Number(last))) side = Number(last)
  function restore() {
    const g = disk.read(key, `titanic.puzzle.v1.${stop.id}.${side}`) as Game | null
    if (Array.isArray(g?.order) && g.order.length === slots.length && slots.every(i => g.order.includes(i)) && Array.isArray(g.moves) && g.moves.every(m => Array.isArray(m) && m.length === 2 && m.every(i => slots.includes(i)))) return g
  }
  function shuffle(): Game {
    const order = [...slots]
    // Never leaves a piece where it was.
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * i); [order[i], order[j]] = [order[j], order[i]] }
    return { order, moves: [] }
  }
  const swap = (i: number, j: number) => { const a = game.order; [a[i], a[j]] = [a[j], a[i]] }
  function select(i: number) {
    if (chosen === -1) chosen = i
    else {
      if (chosen !== i) { swap(i, chosen); game.moves.push([i, chosen]); disk.write(key, game) }
      chosen = -1
    }
    render()
  }
  // ---- dragging ------------------------------------------------------------------
  let drag: { id: number; from: number; x: number; y: number; target: number; active: boolean } | undefined, skip = false
  const face = (t: HTMLElement) => t.querySelector('canvas')!
  function leave() { const t = drag && tiles[drag.target]; if (t) { t.classList.remove('drop'); face(t).style.transform = '' } }
  function cancel() {
    if (!drag) return
    const t = tiles[drag.from]
    t.classList.remove('lift'); face(t).style.transform = ''
    leave()
    drag = undefined
  }
  s.dialog.addEventListener('cancel', e => { if (drag) { e.preventDefault(); skip = true; cancel() } })
  s.dialog.addEventListener('close', cancel)
  addEventListener('resize', cancel); addEventListener('blur', cancel)
  function tile(i: number) {
    const t = document.createElement('button'), c = document.createElement('canvas')
    c.width = W / side; c.height = H / side
    t.append(c)
    t.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0 || t.disabled || drag) return
      skip = false
      t.setPointerCapture(e.pointerId)
      drag = { id: e.pointerId, from: i, x: e.clientX, y: e.clientY, target: -1, active: false }
    }
    const track = (e: PointerEvent) => {
      if (!drag || drag.id !== e.pointerId) return
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y
      if (!drag.active && Math.hypot(dx, dy) < 8) return
      drag.active = skip = true
      t.classList.add('lift')
      c.style.transform = `translate(${dx}px,${dy}px) scale(.94)`
      const over = tiles.indexOf(document.elementFromPoint(e.clientX, e.clientY) as HTMLButtonElement), to = over === i ? -1 : over
      if (to === drag.target) return
      leave()
      drag.target = to
      if (to < 0) return
      // The piece that would be displaced already shows itself in the gap.
      const o = tiles[to]
      o.classList.add('drop')
      face(o).style.transform = `translate(${t.offsetLeft - o.offsetLeft}px,${t.offsetTop - o.offsetTop}px)`
    }
    t.onpointermove = track
    t.onpointerup = e => {
      if (!drag || drag.id !== e.pointerId) return
      track(e)
      const { target } = drag
      cancel()
      if (target >= 0) { chosen = i; select(target) }
    }
    t.onlostpointercapture = t.onpointercancel = e => { if (drag?.id === e.pointerId) cancel() }
    t.onclick = e => { if (!drag && !(skip && e.detail)) select(i) }
    t.onkeydown = e => {
      if (e.altKey || e.metaKey || e.ctrlKey) return
      const col = i % side, step = { ArrowUp: -side, ArrowDown: side, ArrowLeft: col ? -1 : 0, ArrowRight: col < side - 1 ? 1 : 0 }[e.key]
      if (step === undefined) return
      e.preventDefault()
      tiles[i + step]?.focus()
    }
    pieces.append(t)
    return t
  }
  function render() {
    cancel()
    const right = slots.filter(i => game.order[i] === i).length, won = right === slots.length, n = game.moves.length
    undo.disabled = !n || viewing
    preview.disabled = won
    preview.setAttribute('aria-pressed', String(viewing))
    info.textContent = viewing ? 'So sieht das vollständige Bild aus.' : won ? `Bild vollendet! ${count(n, 'Zug', 'Züge')}.`
      : `${right} / ${slots.length} richtig · ${count(n, 'Zug', 'Züge')}. ${chosen < 0 ? 'Ziehe ein Teil oder tippe zwei an.' : 'Wähle das zweite Teil.'}`
    const w = image.naturalWidth / side, h = image.naturalHeight / side
    tiles.forEach((t, i) => {
      const from = viewing ? i : game.order[i], mark = stop.id + from
      if (t.dataset.source !== mark) {
        const c = face(t)
        c.getContext('2d')!.drawImage(image, (from % side) * w, Math.floor(from / side) * h, w, h, 0, 0, c.width, c.height)
        t.dataset.source = mark
      }
      t.disabled = viewing || won
      t.setAttribute('aria-pressed', String(chosen === i && !viewing))
      t.setAttribute('aria-label', `Feld ${i + 1} · Teil ${from + 1}${from === i ? ' · richtig' : ''}`)
    })
  }
  function start(mix = false) {
    cancel()
    if (tiles.length !== side * side) {
      pieces.replaceChildren()
      pieces.style.gridTemplateColumns = `repeat(${side},minmax(0,1fr))`
      slots = Array.from({ length: side * side }, (_, i) => i)
      tiles = slots.map(tile)
    }
    for (const b of sizes) b.setAttribute('aria-pressed', String(Number(b.dataset.side) === side))
    key = `puzzle.${stop.id}.${side}`
    game = (!mix && (games.get(key) ?? restore())) || shuffle()
    games.set(key, game)
    disk.write(key, game); disk.write('puzzle.teile', side)
    chosen = -1; viewing = false
    s.title('Puzzle · ' + stop.title)
    render()
  }
  for (const b of sizes) b.onclick = () => { side = Number(b.dataset.side); start() }
  preview.onclick = () => { viewing = !viewing; render() }
  undo.onclick = () => { const m = game.moves.pop(); if (m) swap(...m); disk.write(key, game); chosen = -1; render() }
  s.get('puzzleMix').onclick = () => start(true)
  return (i: HTMLImageElement, p: Stop) => { image = i; stop = p; start(); s.open() }
}
