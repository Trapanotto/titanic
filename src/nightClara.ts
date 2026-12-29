type Point = { x: number; y: number }
type Stroke = { color: string; points: Point[] }

export function claraDrawing(store: (image: HTMLCanvasElement, title: string) => Promise<void>) {
  const panel = document.createElement('details')
  panel.id = 'claraDrawing'
  panel.innerHTML = `<summary>Mit Clara das Meer fertig zeichnen</summary>
  <p>Emilie hat drei blaue Linien hinterlassen. Wähle einen Stift und zeichne mit dem Finger oder der Maus weiter.</p>
  <div id="claraPens" role="group" aria-label="Buntstifte"></div>
  <canvas width="1080" height="648" aria-label="Emilies Meer zum Weiterzeichnen"></canvas>
  <button id="claraUndo" disabled>Rückgängig</button>
  <button id="claraKeep" disabled>Ins Album</button>
  <p role="status"></p>`
  const paper = panel.querySelector('canvas')!
  const pens = panel.querySelector('#claraPens')!
  const undo = panel.querySelector<HTMLButtonElement>('#claraUndo')!
  const keep = panel.querySelector<HTMLButtonElement>('#claraKeep')!
  const status = panel.querySelector('[role=status]')!
  const strokes: Stroke[] = []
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
      stroke.points.forEach((p, i) => segment(stroke.points[i - 1] ?? p, p, stroke.color))
    }
  }
  let pointer: number | undefined
  let version = 0
  function changed() {
    version++
    undo.disabled = keep.disabled = !strokes.length
    status.textContent = ''
  }
  function add(e: PointerEvent) {
    const bounds = paper.getBoundingClientRect()
    const point = {
      x: ((e.clientX - bounds.left) * 360) / bounds.width,
      y: ((e.clientY - bounds.top) * 216) / bounds.height,
    }
    const stroke = strokes.at(-1)!
    const last = stroke.points.at(-1)
    if (last && Math.hypot(last.x - point.x, last.y - point.y) < 0.5) return
    stroke.points.push(point)
    segment(last ?? point, point, stroke.color)
  }
  paper.onpointerdown = (e) => {
    if (pointer !== undefined || e.button !== 0) return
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
    strokes.pop()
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
