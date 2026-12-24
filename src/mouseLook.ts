// A lock is requested only during a user gesture. Browsers can refuse it
// (for example right after Escape), so dragging must also work without one.
export function mouseLook(
  canvas: HTMLCanvasElement,
  hud: HTMLElement,
  walking: () => boolean,
  look: (dx: number, dy: number, touch: boolean) => void,
  released: () => void,
) {
  let drag = -1,
    x = 0,
    y = 0,
    pending = false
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
    if (locked()) document.exitPointerLock()
  }
  document.addEventListener('pointerlockerror', () => {
    pending = false
  })
  document.addEventListener('pointerlockchange', () => {
    pending = false
    drag = -1
    if (locked() && !walking()) return release()
    if (!locked() && hud.classList.contains('captured') && walking()) released()
    hud.classList.toggle('captured', locked())
  })
  document.addEventListener('mousemove', (e) => {
    if (locked() && walking()) look(e.movementX, e.movementY, false)
  })
  canvas.addEventListener('pointerdown', (e) => {
    // One finger may hold the walking stick while another looks around.
    const second = e.pointerType === 'touch' && drag < 0
    if (locked() || !(e.isPrimary || second) || e.button !== 0) return
    drag = e.pointerId
    x = e.clientX
    y = e.clientY
    canvas.setPointerCapture(drag)
    if (e.pointerType === 'mouse') capture()
  })
  canvas.addEventListener('lostpointercapture', (e) => {
    if (e.pointerId === drag) drag = -1
  })
  canvas.addEventListener('pointermove', (e) => {
    if (locked() || e.pointerId !== drag) return
    look(e.clientX - x, e.clientY - y, e.pointerType !== 'mouse')
    x = e.clientX
    y = e.clientY
  })
  return { capture, release, locked, available }
}
