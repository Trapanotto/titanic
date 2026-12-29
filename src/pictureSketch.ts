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
  type Stroke = { ink: string; path: Path2D }
  const lines: Stroke[] = []
  let pointer: number | undefined
  function repaint() {
    paper()
    c.lineWidth = 7
    c.lineCap = c.lineJoin = 'round'
    for (const line of lines) {
      c.strokeStyle = line.ink
      c.stroke(line.path)
    }
    undo.disabled = !lines.length
  }
  repaint()
  function point(e: PointerEvent) {
    const r = canvas.getBoundingClientRect()
    return { x: ((e.clientX - r.left) * 960) / r.width, y: ((e.clientY - r.top) * 600) / r.height }
  }
  canvas.onpointerdown = (e) => {
    if (pointer !== undefined || e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    pointer = e.pointerId
    const { x, y } = point(e)
    const path = new Path2D()
    path.moveTo(x, y)
    path.lineTo(x + 0.01, y)
    lines.push({ ink, path })
    repaint()
  }
  canvas.onpointermove = (e) => {
    if (pointer !== e.pointerId) return
    const { x, y } = point(e)
    const line = lines[lines.length - 1]
    line.path.lineTo(x, y)
    c.strokeStyle = line.ink
    c.stroke(line.path)
  }
  canvas.onlostpointercapture = () => {
    pointer = undefined
  }
  dialog.onclose = () => {
    pointer = undefined
  }
  undo.onclick = () => {
    if (pointer !== undefined) return
    lines.pop()
    repaint()
  }
  dialog.querySelector<HTMLButtonElement>('#sketchClose')!.onclick = () => dialog.close()
  dialog.querySelector<HTMLButtonElement>('#sketchSave')!.onclick = () => {
    const link = document.createElement('a')
    link.download = 'Titanic-Postkarte.png'
    link.href = canvas.toDataURL()
    link.click()
  }
}
