// Keep the focal point in picture coordinates so rotation preserves it.
// Only capture touch gestures once the visitor explicitly enables the lens.
export function pictureZoom(view: HTMLElement, slide: HTMLElement, toggle: HTMLButtonElement) {
  type Point = { x: number; y: number }
  const fingers = new Map<number, Point>()
  let scale = 1
  let x = 50,
    y = 50
  let moved = false
  let origin: ReturnType<typeof gesture> | undefined
  function centre(a: number, b: number) {
    const edge = 50 / scale
    x = Math.max(edge, Math.min(100 - edge, a))
    y = Math.max(edge, Math.min(100 - edge, b))
    slide.style.transform =
      scale > 1 ? `translate(${(50 - x) * scale}%, ${(50 - y) * scale}%) scale(${scale})` : ''
    view.dataset.factor = scale.toFixed(1).replace('.', ',') + '×'
  }
  function zoom(on: boolean) {
    scale = on ? 2.5 : 1
    fingers.clear()
    origin = undefined
    moved = false
    toggle.setAttribute('aria-pressed', String(on))
    toggle.textContent = on ? 'Übersicht' : 'Lupe 2,5×'
    view.classList.toggle('zoomed', on)
    view.classList.remove('panned')
    centre(50, 50)
  }
  function gesture() {
    const [a, b = a] = fingers.values()
    return {
      left: (a.x + b.x) / 2,
      top: (a.y + b.y) / 2,
      distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
      scale,
      x,
      y,
    }
  }
  toggle.onclick = (event) => {
    zoom(scale === 1)
    if (scale > 1 && !event.detail) view.focus({ preventScroll: true })
  }
  view.onpointerdown = (e) => {
    if (scale === 1 || fingers.size >= 2 || e.button !== 0) return
    view.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    moved = fingers.size > 1
    origin = gesture()
  }
  view.onpointermove = (e) => {
    if (!origin || !fingers.has(e.pointerId)) return
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const now = gesture()
    if (!moved && Math.hypot(now.left - origin.left, now.top - origin.top) < 6) return
    moved = true
    view.classList.add('panned')
    if (fingers.size === 2)
      scale = Math.max(1.25, Math.min(4, (origin.scale * now.distance) / origin.distance))
    // Anchor the point under the fingers even as the midpoint moves.
    const rect = view.getBoundingClientRect()
    const cx = rect.left + rect.width / 2,
      cy = rect.top + rect.height / 2
    centre(
      origin.x + (100 * ((origin.left - cx) / origin.scale - (now.left - cx) / scale)) / view.clientWidth,
      origin.y + (100 * ((origin.top - cy) / origin.scale - (now.top - cy) / scale)) / view.clientHeight,
    )
  }
  function release(e: PointerEvent) {
    if (fingers.delete(e.pointerId)) origin = fingers.size ? gesture() : undefined
  }
  view.onpointerup = view.onpointercancel = view.onlostpointercapture = release
  view.addEventListener(
    'click',
    (e) => {
      if (moved && e.detail) e.stopImmediatePropagation()
    },
    true,
  )
  view.onkeydown = (e) => {
    if (scale === 1 || e.ctrlKey || e.metaKey || e.altKey) return
    if (e.key === 'Escape') zoom(false)
    else if (e.key === '+' || e.key === '-' || e.key === '=') {
      scale = Math.min(4, Math.max(1.25, scale + (e.key === '-' ? -0.5 : 0.5)))
      centre(x, y)
    } else if (e.key === 'ArrowLeft') centre(x - 8, y)
    else if (e.key === 'ArrowRight') centre(x + 8, y)
    else if (e.key === 'ArrowUp') centre(x, y - 8)
    else if (e.key === 'ArrowDown') centre(x, y + 8)
    else return
    e.preventDefault()
  }
  return {
    reset: () => zoom(false),
    reveal: (a: number, b: number) => {
      if (scale > 1) centre(a, b)
    },
  }
}
