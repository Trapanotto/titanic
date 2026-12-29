type Point = { x: number; y: number }
type Stroke = { color: string; points: Point[]; stamp?: number }

const motifs = [
  { name: 'Möwe', x: 105, y: 55, path: 'M-28 -6 Q-13 -12 0 4 Q9 -14 28 -9 Q12 -7 2 9 L-2 9 Q-11 -4 -28 -6Z' },
  {
    name: 'Segelboot',
    x: 233,
    y: 114,
    path: 'M-31 0 Q-2 3 31 0 L20 10 L-20 10Z M-2 -1 V-49 M-6 -43 L-24 -5 L-6 -5 Z M3 -37 Q19 -26 24 -6 H3 Z M-2 -49 l15 4 -15 4 M-34 15 q10 -4 16 0 t16 0 t16 0 t16 0',
  },
  {
    name: 'Sonne',
    x: 266,
    y: 43,
    path: 'M-13 0 a13 13 0 1 0 26 0 a13 13 0 1 0 -26 0 M0 -19 v-8 M0 19 v8 M19 0 h8 M-19 0 h-8 M14 14 l5 5 M-14 14 l-5 5 M14 -14 l5 -5 M-14 -14 l-5 -5',
  },
]

export function claraDrawing(store: (image: HTMLCanvasElement, title: string) => Promise<void>) {
  const panel = document.createElement('details')
  panel.id = 'claraDrawing'
  panel.innerHTML = `<summary>Mit Clara das Meer fertig zeichnen</summary>
  <p>Emilie hat drei blaue Linien hinterlassen. Wähle einen Stift und zeichne mit dem Finger oder der Maus weiter.</p>
  <div id="claraPens" role="group" aria-label="Buntstifte"></div>
  <div id="claraTools">
    <select aria-label="Zeichenwerkzeug"><option>Freihand</option></select>
    <button id="claraPlace" hidden>Einsetzen</button>
  </div>
  <canvas width="1080" height="648" aria-label="Emilies Meer zum Weiterzeichnen"></canvas>
  <button id="claraUndo" disabled>Rückgängig</button>
  <button id="claraRedo" disabled>Wiederholen</button>
  <button id="claraKeep" disabled>Ins Album</button>
  <p role="status"></p>`
  const paper = panel.querySelector('canvas')!
  const pens = panel.querySelector('#claraPens')!
  const undo = panel.querySelector<HTMLButtonElement>('#claraUndo')!
  const keep = panel.querySelector<HTMLButtonElement>('#claraKeep')!
  const status = panel.querySelector('[role=status]')!
  const strokes: Stroke[] = []
  const future: Stroke[] = []
  const redo = panel.querySelector<HTMLButtonElement>('#claraRedo')!
  const tool = panel.querySelector('select')!
  const place = panel.querySelector<HTMLButtonElement>('#claraPlace')!
  for (const motif of motifs) tool.add(new Option(motif.name))
  tool.onchange = () => {
    place.hidden = tool.selectedIndex === 0
    status.textContent = place.hidden
      ? ''
      : 'Tippe ins Bild oder wähle „Einsetzen“ für einen passenden Platz.'
  }
  const ctx = paper.getContext('2d')!
  let selected = '#325b88'
  for (const [name, color] of Object.entries({
    Meerblau: selected,
    Tannengrün: '#256559',
    Ziegelrot: '#ae4837',
    Ocker: '#bb7923',
    Graphit: '#39333a',
  })) {
    const pen = document.createElement('button')
    pen.style.setProperty('--ink', color)
    pen.setAttribute('aria-label', name)
    pen.title = name
    pen.setAttribute('aria-pressed', String(color === selected))
    pen.onclick = () => {
      selected = color
      for (const button of pens.children) button.setAttribute('aria-pressed', String(button === pen))
    }
    pens.append(pen)
  }
  ctx.scale(3, 3)
  ctx.lineCap = ctx.lineJoin = 'round'
  function segment(a: Point, b: Point, color: string) {
    if (a === b) {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(a.x, a.y, 1.05, 0, Math.PI * 2)
      ctx.fill()
      return
    }
    ctx.strokeStyle = color
    ctx.lineWidth = 2.1
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
    ctx.stroke()
  }
  function paint() {
    const wash = ctx.createLinearGradient(0, 0, 360, 216)
    wash.addColorStop(0, '#ecd7ad')
    wash.addColorStop(0.55, '#fff5da')
    wash.addColorStop(1, '#efdcb7')
    ctx.fillStyle = wash
    ctx.fillRect(0, 0, 360, 216)
    ctx.strokeStyle = '#926a3c'
    ctx.lineWidth = 0.8
    ctx.strokeRect(6, 6, 348, 204)
    ctx.fillStyle = '#513d2a'
    ctx.font = 'italic 14px Georgia,serif'
    ctx.textAlign = 'center'
    ctx.fillText('Emilie & Clara  ·  Unser Meer', 180, 200)
    ctx.save()
    ctx.translate(20, 103)
    ctx.strokeStyle = '#335a89'
    ctx.lineWidth = 1.6
    for (const path of document.querySelectorAll('#letterSheet .sketch path')) {
      ctx.globalAlpha = Number(path.getAttribute('opacity') ?? 1)
      ctx.stroke(new Path2D(path.getAttribute('d')!))
    }
    ctx.restore()
    for (const stroke of strokes) {
      if (stroke.stamp !== undefined) {
        ctx.save()
        ctx.translate(stroke.points[0].x, stroke.points[0].y)
        ctx.strokeStyle = stroke.color
        ctx.lineWidth = 1.9
        ctx.stroke(new Path2D(motifs[stroke.stamp].path))
        ctx.restore()
        continue
      }
      stroke.points.forEach((p, i) => segment(stroke.points[i - 1] ?? p, p, stroke.color))
    }
  }
  let pointer: number | undefined
  let version = 0
  function changed() {
    version++
    redo.disabled = !future.length
    undo.disabled = keep.disabled = !strokes.length
    status.textContent = ''
  }
  function stamp(point: Point) {
    future.length = 0
    strokes.push({ color: selected, points: [point], stamp: tool.selectedIndex - 1 })
    paint()
    changed()
  }
  place.onclick = () => {
    const motif = motifs[tool.selectedIndex - 1]
    if (motif && pointer === undefined) stamp({ x: motif.x, y: motif.y })
  }
  function add(e: PointerEvent) {
    const bounds = paper.getBoundingClientRect()
    const point = {
      x: ((e.clientX - bounds.left) * 360) / bounds.width,
      y: ((e.clientY - bounds.top) * 216) / bounds.height,
    }
    if (tool.selectedIndex > 0 && pointer === undefined) return stamp(point)
    const stroke = strokes.at(-1)!
    const last = stroke.points.at(-1)
    if (last && Math.hypot(last.x - point.x, last.y - point.y) < 0.5) return
    stroke.points.push(point)
    segment(last ?? point, point, stroke.color)
  }
  paper.onpointerdown = (e) => {
    if (pointer !== undefined || e.button !== 0) return
    if (tool.selectedIndex > 0) return add(e)
    future.length = 0
    pointer = e.pointerId
    paper.setPointerCapture(pointer)
    strokes.push({ color: selected, points: [] })
    add(e)
    changed()
  }
  paper.onpointermove = (e) => {
    if (pointer === e.pointerId) add(e)
  }
  paper.onlostpointercapture = (e) => {
    if (pointer === e.pointerId) pointer = undefined
  }
  undo.onclick = () => {
    if (pointer !== undefined) return
    future.push(strokes.pop()!)
    paint()
    changed()
  }
  redo.onclick = () => {
    if (pointer !== undefined || !future.length) return
    strokes.push(future.pop()!)
    paint()
    changed()
  }
  keep.onclick = async () => {
    if (pointer !== undefined || keep.disabled) return
    const revision = version
    keep.disabled = true
    try {
      await store(paper, 'Emilie & Clara · Unser Meer')
      if (revision === version) status.textContent = 'Im Fotoalbum gespeichert.'
    } catch {
      if (revision === version) {
        status.textContent = 'Fotoalbum nicht verfügbar.'
        keep.disabled = false
      }
    }
  }
  paint()
  return panel
}
