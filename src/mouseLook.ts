// A lock is requested only during a user gesture. Browsers can refuse it
// (for example right after Escape), so dragging must also work without one.
export function mouseLook(
  canvas: HTMLCanvasElement,
  hud: HTMLElement,
  walking: () => boolean,
  look: (dx: number, dy: number, touch: boolean) => void,
  released: () => void,
  canZoom: () => boolean,
  zoom: (ratio: number) => void,
) {
  let drag = -1,
    x = 0,
    y = 0,
    pending = false
  let second: PointerEvent | undefined
  let touchDrag = false
  let lastPointer = ''
  const locked = () => document.pointerLockElement === canvas
  const available = () =>
    lastPointer !== 'touch' &&
    lastPointer !== 'pen' &&
    matchMedia('(any-pointer: fine)').matches &&
    !!canvas.requestPointerLock
  document.addEventListener(
    'pointerdown',
    (e) => {
      lastPointer = e.pointerType
    },
    true,
  )
  function capture() {
    if (!walking() || locked() || pending || !available()) return
    pending = true
    try {
      canvas.requestPointerLock()?.catch(() => {
        pending = false
      })
    } catch {
      pending = false
    }
  }
  function release() {
    drag = -1
    second = undefined
    if (locked()) document.exitPointerLock()
  }
  document.addEventListener('pointerlockerror', () => {
    pending = false
  })
  document.addEventListener('pointerlockchange', () => {
    pending = false
    drag = -1
    second = undefined
    if (locked() && !walking()) return release()
    if (!locked() && hud.classList.contains('captured') && walking()) released()
    hud.classList.toggle('captured', locked())
  })
  document.addEventListener('mousemove', (e) => {
    if (locked() && walking()) look(e.movementX, e.movementY, false)
  })
  function startDrag(e: PointerEvent) {
    touchDrag = e.pointerType === 'touch'
    drag = e.pointerId
    x = e.clientX
    y = e.clientY
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (locked() || e.button !== 0) return
    if (drag >= 0) {
      if (!touchDrag || second || e.pointerType !== 'touch' || !canZoom()) return
      second = e
    } else {
      // The primary finger may already be on the walking stick.
      if (!e.isPrimary && e.pointerType !== 'touch') return
      startDrag(e)
    }
    canvas.setPointerCapture(e.pointerId)
    if (e.pointerType === 'mouse') capture()
  })
  const finish = (e: PointerEvent) => {
    if (e.pointerId === drag) {
      // Hand off at the last known position so the camera never jumps.
      if (second) startDrag(second)
      else drag = -1
      second = undefined
    } else if (e.pointerId === second?.pointerId) second = undefined
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
    canvas.addEventListener(type, finish)
  const span = (other: PointerEvent) => Math.max(20, Math.hypot(x - other.clientX, y - other.clientY))
  canvas.addEventListener('pointermove', (e) => {
    if (locked()) return
    if (second) {
      const before = span(second)
      if (e.pointerId === drag) startDrag(e)
      else if (e.pointerId === second.pointerId) second = e
      else return
      zoom(span(second) / before)
    } else if (e.pointerId === drag) {
      look(e.clientX - x, e.clientY - y, e.pointerType !== 'mouse')
      startDrag(e)
    }
  })
  return { capture, release, locked, available }
}
