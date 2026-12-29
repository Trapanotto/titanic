// Pan the existing photo and its answer ring together. The centre is stored
// in image coordinates so that rotating the device keeps the same detail.
export function pictureZoom(view: HTMLElement, slide: HTMLElement, toggle: HTMLButtonElement) {
  let magnified = false
  let x = 50,
    y = 50
  let drag: { id: number; left: number; top: number; x: number; y: number } | undefined
  let moved = false
  function centre(a: number, b: number) {
    x = Math.max(20, Math.min(80, a))
    y = Math.max(20, Math.min(80, b))
    slide.style.transform = magnified ? `translate(${(50 - x) * 2.5}%, ${(50 - y) * 2.5}%) scale(2.5)` : ''
  }
  function zoom(on: boolean) {
    magnified = on
    drag = undefined
    moved = false
    toggle.setAttribute('aria-pressed', String(on))
    toggle.textContent = on ? 'Übersicht' : 'Lupe 2,5×'
    view.classList.toggle('zoomed', on)
    centre(50, 50)
  }
  toggle.onclick = () => zoom(!magnified)
  view.onpointerdown = (e) => {
    moved = false
    if (!magnified || !e.isPrimary || e.button !== 0) return
    view.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, left: e.clientX, top: e.clientY, x, y }
  }
  view.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return
    const dx = e.clientX - drag.left,
      dy = e.clientY - drag.top
    if (!moved && Math.hypot(dx, dy) < 6) return
    moved = true
    centre(drag.x - (40 * dx) / view.clientWidth, drag.y - (40 * dy) / view.clientHeight)
  }
  view.onlostpointercapture = (e) => {
    if (drag?.id === e.pointerId) drag = undefined
  }
  view.addEventListener(
    'click',
    (e) => {
      if (moved && e.detail) e.stopImmediatePropagation()
      moved = false
    },
    true,
  )
  view.onkeydown = (e) => {
    if (!magnified) return
    if (e.key === 'Escape') zoom(false)
    else if (e.key === 'ArrowLeft') centre(x - 8, y)
    else if (e.key === 'ArrowRight') centre(x + 8, y)
    else if (e.key === 'ArrowUp') centre(x, y - 8)
    else if (e.key === 'ArrowDown') centre(x, y + 8)
    else return
    e.preventDefault()
  }
  return {
    reset: () => zoom(false),
    reveal: (a: number, b: number) => {
      if (magnified) centre(a, b)
    },
  }
}
