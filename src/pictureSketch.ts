let initialized = false

export function openSketch() {
  const dialog = document.querySelector<HTMLDialogElement>('#sketchbook')!
  if (!initialized) {
    setup(dialog)
    initialized = true
  }
  dialog.showModal()
}

function setup(dialog: HTMLDialogElement) {
  const canvas = dialog.querySelector('canvas')!
  canvas.width = 960
  canvas.height = 600
  const c = canvas.getContext('2d')!
  const undo = dialog.querySelector<HTMLButtonElement>('#sketchUndo')!
  const pens = Array.from(dialog.querySelectorAll<HTMLButtonElement>('[data-ink]'))
  let ink = ''
  for (const pen of pens) {
    pen.style.setProperty('--ink', pen.dataset.ink!)
    pen.onclick = () => {
      ink = pen.dataset.ink!
      for (const item of pens) item.setAttribute('aria-pressed', String(item === pen))
    }
  }
  pens[0].click()

  function paper() {
    c.fillStyle = '#fff3d7'
    c.fillRect(0, 0, 960, 600)
    const sea = c.createLinearGradient(0, 352, 0, 500)
    sea.addColorStop(0, '#deede4')
    sea.addColorStop(1, '#9dc8cb')
    c.fillStyle = sea
    c.fillRect(28, 352, 904, 148)
    c.strokeStyle = '#54838c'
    c.lineWidth = 3
    c.stroke(
      new Path2D(
        'M28 352H932 M82 390h110m20 0h36 M640 430h70m20 0h136 M300 463h150 M700 115q22 -20 44 0q9 -26 36 -24 M788 154q15 -10 27 1q6 -15 22 -14',
      ),
    )
    c.strokeStyle = '#a67b43'
    c.lineWidth = 4
    c.strokeRect(18, 18, 924, 564)
    c.lineWidth = 2
    c.strokeRect(28, 28, 904, 472)
    c.fillStyle = '#244663'
    c.font = 'italic 34px Georgia'
    c.textAlign = 'center'
    c.fillText('Grüße von der Titanic  ·  April 1912', 480, 552)
  }
  type Stroke = { ink: string; points: number[] }
  const key = 'titanic.postcard.v1'
  const redo = dialog.querySelector<HTMLButtonElement>('#sketchRedo')!
  const undone: Stroke[] = []
  let lines: Stroke[] = []
  try {
    const raw = sessionStorage.getItem(key)
    if (raw && raw.length <= 300000) {
      const saved = JSON.parse(raw)
      if (
        Array.isArray(saved) &&
        saved.every(
          (line) =>
            pens.some((p) => p.dataset.ink === line?.ink) &&
            Array.isArray(line.points) &&
            line.points.length >= 2 &&
            line.points.length % 2 === 0 &&
            line.points.every(Number.isFinite),
        )
      )
        lines = saved
    }
  } catch {
    // The standalone file can run without storage.
  }
  function save() {
    try {
      const raw = JSON.stringify(lines)
      if (lines.length && raw.length <= 300000) sessionStorage.setItem(key, raw)
      else sessionStorage.removeItem(key)
    } catch {
      // The drawing and PNG export still work in memory.
    }
  }

  let pointer: number | undefined
  function controls() {
    undo.disabled = !lines.length
    redo.disabled = !undone.length
  }
  function segment(x: number, y: number, toX: number, toY: number) {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(toX, toY)
    c.stroke()
  }
  function draw(line: Stroke, index: number) {
    const p = line.points
    c.strokeStyle = line.ink
    if (index === 0) segment(p[0], p[1], p[0] + 0.01, p[1])
    else segment(p[index - 2], p[index - 1], p[index], p[index + 1])
  }
  function repaint() {
    c.restore()
    paper()
    c.save()
    c.beginPath()
    c.rect(29, 29, 902, 470)
    c.clip()
    c.lineWidth = 7
    c.lineCap = 'round'
    for (const line of lines) {
      for (let i = 0; i < line.points.length; i += 2) draw(line, i)
    }
    controls()
  }
  repaint()
  function point(e: PointerEvent) {
    const r = canvas.getBoundingClientRect()
    return [
      Math.round(((e.clientX - r.left) * 960) / r.width),
      Math.round(((e.clientY - r.top) * 600) / r.height),
    ]
  }
  canvas.onpointerdown = (e) => {
    if (pointer !== undefined || e.button !== 0) return
    const [x, y] = point(e)
    if (x < 29 || x > 931 || y < 29 || y > 499) return
    canvas.setPointerCapture(e.pointerId)
    pointer = e.pointerId
    const line = { ink, points: [x, y] }
    lines.push(line)
    undone.length = 0
    draw(line, 0)
    controls()
  }
  canvas.onpointermove = (e) => {
    if (pointer !== e.pointerId) return
    const [x, y] = point(e)
    const line = lines[lines.length - 1]
    const i = line.points.length
    if (x === line.points[i - 2] && y === line.points[i - 1]) return
    line.points.push(x, y)
    draw(line, i)
  }
  function finish() {
    if (pointer === undefined) return
    pointer = undefined
    save()
  }
  canvas.onlostpointercapture = (e) => {
    if (pointer === e.pointerId) finish()
  }
  dialog.onclose = finish
  window.addEventListener('pagehide', finish)
  function move(from: Stroke[], to: Stroke[]) {
    if (pointer !== undefined || !from.length) return
    to.push(from.pop()!)
    repaint()
    save()
  }
  undo.onclick = () => move(lines, undone)
  redo.onclick = () => move(undone, lines)
  dialog.querySelector<HTMLButtonElement>('#sketchClose')!.onclick = () => dialog.close()
  dialog.querySelector<HTMLButtonElement>('#sketchSave')!.onclick = () => {
    const link = document.createElement('a')
    link.download = 'Titanic-Postkarte.png'
    link.href = canvas.toDataURL()
    link.click()
  }
}
