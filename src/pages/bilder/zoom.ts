/**
 * Magnifier of the picture: drag, two fingers, + and −, arrow keys. The focal point is kept in picture
 * coordinates so that it survives a rotation of the device. Without the magnifier a swipe changes the room.
 */
import { plain } from '../ui.ts'
export function lens(view: HTMLElement, slide: HTMLElement, toggle: HTMLButtonElement, swipe: (by: number) => void) {
  const fingers = new Map<number, { x: number; y: number }>()
  let scale = 1, x = 50, y = 50, moved = false
  let origin: ReturnType<typeof gesture> | undefined
  const glass = (d: string) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21${d}"/></svg>`
  function centre(a: number, b: number) {
    const edge = 50 / scale
    x = Math.max(edge, Math.min(100 - edge, a)); y = Math.max(edge, Math.min(100 - edge, b))
    slide.style.transform = scale > 1 ? `translate(${(50 - x) * scale}%,${(50 - y) * scale}%) scale(${scale})` : ''
  }
  function zoom(on: boolean) {
    scale = on ? 2.5 : 1
    fingers.clear(); origin = undefined; moved = false
    toggle.setAttribute('aria-pressed', String(on))
    toggle.setAttribute('aria-label', on ? 'Übersicht' : 'Lupe')
    toggle.innerHTML = glass(on ? 'M7.5 10.5h6' : 'M7.5 10.5h6M10.5 7.5v6')
    view.classList.toggle('zoomed', on)
    centre(50, 50)
  }
  function gesture() {
    const [a, b = a] = fingers.values()
    return { left: (a.x + b.x) / 2, top: (a.y + b.y) / 2, distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), scale, x, y }
  }
  toggle.onclick = e => { zoom(scale === 1); if (scale > 1 && !e.detail) view.focus({ preventScroll: true }) }
  view.onpointerdown = e => {
    if (fingers.size >= 2 || e.button !== 0) return
    if (scale > 1) view.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    moved = fingers.size > 1
    origin = gesture()
  }
  view.onpointermove = e => {
    if (!origin || !fingers.has(e.pointerId)) return
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const now = gesture()
    if (!moved && Math.hypot(now.left - origin.left, now.top - origin.top) < (scale > 1 ? 6 : 24)) return
    moved = true
    if (scale === 1) return
    if (fingers.size === 2) scale = Math.max(1.25, Math.min(4, (origin.scale * now.distance) / origin.distance))
    // The point under the fingers stays under them while their middle moves.
    const r = view.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2
    centre(
      origin.x + (100 * ((origin.left - cx) / origin.scale - (now.left - cx) / scale)) / slide.clientWidth,
      origin.y + (100 * ((origin.top - cy) / origin.scale - (now.top - cy) / scale)) / slide.clientHeight,
    )
  }
  const release = (e: PointerEvent) => { if (fingers.delete(e.pointerId)) origin = fingers.size ? gesture() : undefined }
  view.onpointerup = e => {
    if (scale === 1 && fingers.size === 1 && origin && e.type === 'pointerup') {
      const dx = e.clientX - origin.left, dy = e.clientY - origin.top
      if (Math.abs(dx) > 48 && Math.abs(dx) > 1.5 * Math.abs(dy)) { moved = true; release(e); return swipe(dx < 0 ? 1 : -1) }
    }
    release(e)
  }
  view.onpointercancel = view.onlostpointercapture = view.onpointerleave = release
  view.addEventListener('click', e => { if (moved && e.detail) e.stopImmediatePropagation(); moved = false }, true)
  view.onkeydown = e => {
    if (scale === 1 || !plain(e)) return
    const step = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key]
    if (e.key === 'Escape') zoom(false)
    else if (e.key === '+' || e.key === '-' || e.key === '=') { scale = Math.min(4, Math.max(1.25, scale + (e.key === '-' ? -0.5 : 0.5))); centre(x, y) }
    else if (step) centre(x + step[0], y + step[1])
    else return
    e.preventDefault()
  }
  zoom(false)
  return { reset: () => zoom(false), reveal: (a: number, b: number) => { if (scale > 1) centre(a, b) } }
}
