/** Draw on a postcard with three pens, undo, redo, and keep it as a PNG. */
import { icon, save, sheet } from '../ui.ts'
import { store } from '../store.ts'

const W = 960, H = 600, LIMIT = 300000
const inks = [['#b32c22', 'Rot'], ['#175684', 'Blau'], ['#282824', 'Grafit']]
type Stroke = { ink: string; points: number[] }
let run: (() => void) | undefined
export function open() { (run ??= setup())() }
function setup() {
  const disk = store('titanic.bilder.')
  const s = sheet('Claras Skizzenbuch', `<canvas id="sketch" class="vis" width="${W}" height="${H}" role="img" aria-label="Zeichenfläche für deine Postkarte"></canvas>
<div><div class="seg pens" role="group" aria-label="Stift" style="margin:12px 0">${inks.map(([c, n]) => `<button data-ink="${c}"><i style="background:${c}"></i>${n}</button>`).join('')}</div>
<div class="acts"><button class="round" id="sketchUndo" aria-label="Rückgängig">${icon.undo}</button><button class="round" id="sketchRedo" aria-label="Wiederholen">${icon.redo}</button><button class="b main" id="sketchSave">Bild sichern</button></div></div>`, true)
  const canvas = s.get<HTMLCanvasElement>('sketch'), c = canvas.getContext('2d')!, undo = s.get('sketchUndo'), redo = s.get('sketchRedo')
  const pens = [...s.dialog.querySelectorAll<HTMLButtonElement>('[data-ink]')]
  let ink = inks[0][0], lines: Stroke[] = [], pointer = -1
  const undone: Stroke[] = []
  for (const p of pens) p.onclick = () => { ink = p.dataset.ink!; for (const o of pens) o.setAttribute('aria-pressed', String(o === p)) }
  pens[0].click()
  const old = disk.read('postkarte', 'titanic.postcard.v1')
  if (Array.isArray(old) && old.every(l => inks.some(([k]) => k === l?.ink) && Array.isArray(l.points) && l.points.length >= 2 && l.points.length % 2 === 0 && l.points.every(Number.isFinite))) lines = old
  const keep = () => disk.write('postkarte', JSON.stringify(lines).length <= LIMIT ? lines : [])

  function paper() {
    c.fillStyle = '#f6f0e4'; c.fillRect(0, 0, W, H)
    const sea = c.createLinearGradient(0, 340, 0, 500)
    sea.addColorStop(0, '#dbe6e6'); sea.addColorStop(1, '#a9c6d0')
    c.fillStyle = sea; c.fillRect(0, 340, W, 160)
    c.strokeStyle = '#5f8796'; c.lineWidth = 2
    c.stroke(new Path2D('M0 340H960M80 384h120M620 420h150M280 462h170M700 112q22-20 44 0M762 138q16-14 32 0'))
    c.fillStyle = '#f6f0e4'; c.fillRect(0, 500, W, 100)
    c.fillStyle = '#0d1724'; c.font = '500 38px Title,Georgia,serif'; c.textAlign = 'center'
    c.fillText('Grüße von der Titanic · April 1912', W / 2, 562)
  }
  function draw({ ink, points: p }: Stroke, i: number) {
    c.strokeStyle = ink
    c.beginPath()
    c.moveTo(p[Math.max(0, i - 2)], p[Math.max(1, i - 1)])
    c.lineTo(p[i] + (i ? 0 : 0.01), p[i + 1])
    c.stroke()
  }
  function repaint() {
    c.restore(); paper(); c.save()
    c.beginPath(); c.rect(0, 0, W, 500); c.clip()
    c.lineWidth = 7; c.lineCap = 'round'
    for (const l of lines) for (let i = 0; i < l.points.length; i += 2) draw(l, i)
    controls()
  }
  function controls() { undo.disabled = !lines.length; redo.disabled = !undone.length }
  function at(e: PointerEvent) { const r = canvas.getBoundingClientRect(); return [Math.round(((e.clientX - r.left) * W) / r.width), Math.round(((e.clientY - r.top) * H) / r.height)] }
  canvas.onpointerdown = e => {
    const [x, y] = at(e)
    if (pointer !== -1 || e.button !== 0 || y > 499) return
    canvas.setPointerCapture(e.pointerId)
    pointer = e.pointerId
    lines.push({ ink, points: [x, y] })
    undone.length = 0
    draw(lines.at(-1)!, 0); controls()
  }
  canvas.onpointermove = e => {
    if (pointer !== e.pointerId) return
    const [x, y] = at(e), l = lines.at(-1)!, i = l.points.length
    if (x === l.points[i - 2] && y === l.points[i - 1]) return
    l.points.push(x, y)
    draw(l, i)
  }
  const finish = () => { if (pointer !== -1) { pointer = -1; keep() } }
  canvas.onlostpointercapture = e => { if (pointer === e.pointerId) finish() }
  s.dialog.onclose = finish
  addEventListener('pagehide', finish)
  const move = (a: Stroke[], b: Stroke[]) => { if (pointer === -1 && a.length) { b.push(a.pop()!); repaint(); keep() } }
  undo.onclick = () => move(lines, undone)
  redo.onclick = () => move(undone, lines)
  s.get('sketchSave').onclick = () => save('Titanic-Postkarte.png', canvas.toDataURL())
  repaint()
  return () => s.open()
}
