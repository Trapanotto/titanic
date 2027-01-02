/** Camera: framing while the night stands still, then photograph, postcard or red-cyan picture with depth. */
import * as T from 'three'
import { el } from '../../ui/ui.ts'
import type { Night } from '../night.ts'
import { file, slider } from './logbook.ts'
import { seg } from './papers.ts'
import { keepButton, png } from './album.ts'

/** Draw the scene at once and copy it before the browser clears it. */
function grab(n: Night, cam: T.PerspectiveCamera) {
  const { ctx } = n, src = ctx.renderer.domElement, c = el('canvas')
  ctx.pipeline.render(ctx.scene, cam)
  c.width = src.width; c.height = src.height
  c.getContext('2d')!.drawImage(src, 0, 0)
  return c
}
export function postcard(src: HTMLCanvasElement, c: HTMLCanvasElement, line: string, colour: boolean) {
  const { width: w, height: h } = src, a = c.getContext('2d')!, unit = Math.min(w, h) / 360, edge = 9 * unit, band = 62 * unit
  a.save()
  a.fillStyle = '#f4e5c6'; a.fillRect(0, 0, w, h); a.fillStyle = '#433125'; a.textAlign = 'center'
  a.font = `bold ${19 * unit}px Georgia, serif`; a.fillText('R. M. S.   T I T A N I C', w / 2, 28 * unit)
  a.font = `${13 * unit}px Georgia, serif`; a.fillText(line, w / 2, 48 * unit, w - 4 * edge)
  const W = w - 2 * edge, H = h - band - edge, s = Math.max(W / w, H / h)
  a.strokeStyle = '#976c38'; a.lineWidth = unit; a.strokeRect(edge - 2 * unit, band - 2 * unit, W + 4 * unit, H + 4 * unit)
  a.filter = colour ? 'none' : 'grayscale(1) sepia(0.65) brightness(1.2)'
  a.drawImage(src, (w - W / s) / 2, (h - H / s) / 2, W / s, H / s, edge, band, W, H)
  a.filter = 'none'
  const g = a.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.hypot(w, h) / 2)
  g.addColorStop(0, '#ffdc970c'); g.addColorStop(0.65, '#3723150a'); g.addColorStop(1, '#21130999')
  a.fillStyle = g; a.fillRect(edge, band, W, H); a.restore()
}
/** Red from the left eye, green and blue from the right one; `shift` in pixels moves the plane of the picture. Pure on pixel arrays. */
export function anaglyph(left: Uint8ClampedArray, right: Uint8ClampedArray, out: Uint8ClampedArray, w: number, shift: number) {
  for (let i = 0; i < out.length; i += 4) {
    const x = (i >> 2) % w, l = x + shift, r = x - shift
    const a = l < 0 || l >= w ? i : i + shift * 4, b = r < 0 || r >= w ? i : i - shift * 4
    out[i] = Math.min(255, left[a] * 0.45 + left[a + 1] * 0.45 + left[a + 2] * 0.1); out[i + 1] = right[b + 1]; out[i + 2] = right[b + 2]; out[i + 3] = 255
  }
}

/** Take a picture: everything of the interface rests except a few buttons at the edge. */
export function camera(n: Night) {
  const { ctx } = n, { player } = ctx, cam = ctx.camera, base = cam.fov, sense = player.sense
  let zoom = 1
  const hud = ['goal', 'say', 'use', 'mark', 'place', 'open', 'stick'].map(id => document.getElementById(id)).filter(Boolean) as HTMLElement[], was = hud.map(h => h.style.visibility)
  for (const h of hud) if (h.id !== 'stick') h.style.visibility = 'hidden'
  const grid = el('div'), bar = el('div')
  grid.style.cssText = 'position:fixed;inset:0;pointer-events:none;display:none;background:linear-gradient(90deg,transparent calc(33.33% - .5px),#fff8 0 calc(33.33% + .5px),transparent 0 calc(66.66% - .5px),#fff8 0 calc(66.66% + .5px),transparent 0),linear-gradient(transparent calc(33.33% - .5px),#fff8 0 calc(33.33% + .5px),transparent 0 calc(66.66% - .5px),#fff8 0 calc(66.66% + .5px),transparent 0)'
  bar.id = 'camera'
  bar.style.cssText = 'position:fixed;left:50%;bottom:max(18px,env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;gap:8px;z-index:5;pointer-events:auto'
  const setZoom = (v: number) => { zoom = v; cam.fov = (Math.atan(Math.tan((base * Math.PI) / 360) / zoom) * 360) / Math.PI; cam.updateProjectionMatrix(); player.sense = sense / zoom; lens.textContent = zoom + '×' }
  const lens = el('button.b', { 'aria-label': 'Zoom', onclick: () => setZoom(zoom === 1 ? 2 : zoom === 2 ? 4 : 1) })
  const end = () => {
    setZoom(1); player.sense = sense; grid.remove(); bar.remove(); hud.forEach((h, i) => { h.style.visibility = was[i] })
    n.still = false; removeEventListener('keydown', keys, true); n.camera = null; player.loose = false
  }
  const shoot = () => {
    // Two eyes six centimetres apart; the right one is also the plain photograph.
    const side = new T.Vector3(1, 0, 0).applyQuaternion(cam.quaternion).multiplyScalar(0.032), l = cam.clone(), r = cam.clone()
    l.position.sub(side); r.position.add(side); l.updateMatrixWorld(); r.updateMatrixWorld()
    const left = grab(n, l), right = grab(n, r), plain = grab(n, cam)
    ctx.sound.play('valve', { volume: 0.2 }); end(); show(n, plain, left, right)
  }
  const keys = (e: KeyboardEvent) => {
    if (document.querySelector('dialog[open]')) return
    if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); e.stopImmediatePropagation(); end() } else if (e.code === 'Enter' || e.code === 'KeyE' || e.code === 'Space') { e.preventDefault(); e.stopImmediatePropagation(); shoot() }
  }
  bar.append(el('button.b.main', { onclick: shoot }, 'Auslösen'), lens, el('button.b', { onclick: () => { grid.style.display = grid.style.display === 'none' ? 'block' : 'none' } }, 'Raster'), el('button.b', { onclick: end, 'aria-label': 'Kamera weglegen' }, '×'))
  document.body.append(grid, bar)
  addEventListener('keydown', keys, true)
  n.still = true; n.camera = end
  // The mouse is needed for the buttons: looking around works by dragging meanwhile.
  player.loose = true
  if (document.pointerLockElement) document.exitPointerLock()
  setZoom(1)
}

function show(n: Night, plain: HTMLCanvasElement, left: HTMLCanvasElement, right: HTMLCanvasElement) {
  const where = n.where(), title = `${where} · ${n.clock()}`
  void n.open('Foto', root => {
    const c = el('canvas'), a = c.getContext('2d', { willReadFrequently: true })!, { width: w, height: h } = plain
    c.width = w; c.height = h; c.style.cssText = 'width:100%;border-radius:8px'
    let kind = 'foto', depth = 4, eyes: [Uint8ClampedArray, Uint8ClampedArray] | null = null
    const tools = el('div.body')
    const draw = () => {
      if (kind === 'foto') a.drawImage(plain, 0, 0)
      else if (kind === 'karte') postcard(plain, c, `${where}   •   ${n.day()} April 1912   •   ${n.clock()}`, n.morning)
      else {
        eyes ??= [left, right].map(s => s.getContext('2d')!.getImageData(0, 0, w, h).data) as [Uint8ClampedArray, Uint8ClampedArray]
        const out = a.createImageData(w, h); anaglyph(eyes[0], eyes[1], out.data, w, Math.round((depth - 4) * w / 1200)); a.putImageData(out, 0, 0)
      }
    }
    const fill = () => {
      draw()
      tools.replaceChildren(...(kind === 'tiefe' ? [el('p.dim', {}, 'Für eine Brille mit rotem Glas links und blaugrünem rechts.'), slider(0, 8, depth, 'Bildebene', v => { depth = v; draw() })] : []),
        keepButton(n, c, title), el('button.b', { onclick: async () => file('Titanic-Nacht.png', await png(c)) }, 'Als Bild sichern'))
    }
    root.append(c, seg([['foto', 'Foto'], ['karte', 'Postkarte'], ['tiefe', 'Rot-Cyan 3D']], kind, v => { kind = v; fill() }), tools)
    fill()
  })
}
