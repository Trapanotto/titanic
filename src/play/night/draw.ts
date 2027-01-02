/** Emilie's unfinished sea: pens, three motifs, undo and redo. */
import { el } from '../../ui/ui.ts'
import type { Night } from '../night.ts'
import { keepButton } from './album.ts'
import { EMILIE, seg } from './papers.ts'

type P = { x: number; y: number }
interface Stroke { color: string; points: P[]; stamp?: number }
const MOTIFS = [
  { name: 'Möwe', path: 'M-28 -6 Q-13 -12 0 4 Q9 -14 28 -9 Q12 -7 2 9 L-2 9 Q-11 -4 -28 -6Z' },
  { name: 'Segelboot', path: 'M-31 0 Q-2 3 31 0 L20 10 L-20 10Z M-2 -1 V-49 M-6 -43 L-24 -5 L-6 -5 Z M3 -37 Q19 -26 24 -6 H3 Z M-2 -49 l15 4 -15 4 M-34 15 q10 -4 16 0 t16 0 t16 0 t16 0' },
  { name: 'Sonne', path: 'M-13 0 a13 13 0 1 0 26 0 a13 13 0 1 0 -26 0 M0 -19 v-8 M0 19 v8 M19 0 h8 M-19 0 h-8 M14 14 l5 5 M-14 14 l-5 5 M14 -14 l5 -5 M-14 -14 l-5 -5' },
]
const PENS = [['#325b88', 'Meerblau'], ['#256559', 'Tannengrün'], ['#ae4837', 'Ziegelrot'], ['#bb7923', 'Ocker'], ['#39333a', 'Graphit']] as const

export function showDrawing(n: Night, back?: () => void) {
  return n.open('Emilie und Marie · Unser Meer', root => {
    const c = el('canvas', { width: 1080, height: 648, 'aria-label': 'Emilies Meer zum Weiterzeichnen' }), a = c.getContext('2d')!, done: Stroke[] = [], future: Stroke[] = []
    c.style.cssText = 'width:100%;border-radius:8px;touch-action:none;cursor:crosshair'
    let ink: string = PENS[0][0], tool = -1, id = -1
    a.scale(3, 3); a.lineCap = a.lineJoin = 'round'
    const line = (s: Stroke, from = 0) => {
      a.strokeStyle = a.fillStyle = s.color; a.lineWidth = 2.1
      if (s.stamp !== undefined) { a.save(); a.translate(s.points[0].x, s.points[0].y); a.stroke(new Path2D(MOTIFS[s.stamp].path)); a.restore(); return }
      a.beginPath(); s.points.slice(from).forEach((p, i) => (i ? a.lineTo(p.x, p.y) : a.moveTo(p.x, p.y)))
      if (s.points.length === 1) { a.arc(s.points[0].x, s.points[0].y, 1.05, 0, 7); a.fill() } else a.stroke()
    }
    const paint = () => {
      const g = a.createLinearGradient(0, 0, 360, 216); g.addColorStop(0, '#ecd7ad'); g.addColorStop(0.55, '#fff5da'); g.addColorStop(1, '#efdcb7')
      a.fillStyle = g; a.fillRect(0, 0, 360, 216); a.strokeStyle = '#926a3c'; a.lineWidth = 0.8; a.strokeRect(6, 6, 348, 204)
      a.fillStyle = '#513d2a'; a.font = 'italic 14px Georgia,serif'; a.textAlign = 'center'; a.fillText('Emilie & Marie  ·  Unser Meer', 180, 200)
      a.save(); a.translate(20, 103); a.strokeStyle = '#335a89'; a.lineWidth = 1.6
      EMILIE.forEach((d, i) => { a.globalAlpha = 0.76 - i * 0.2; a.stroke(new Path2D(d)) }); a.restore()
      for (const s of done) line(s)
      undo.disabled = !done.length; redo.disabled = !future.length
    }
    const undo = el('button', { onclick: () => { future.push(done.pop()!); paint() } }, 'Zurück'), redo = el('button', { onclick: () => { done.push(future.pop()!); paint() } }, 'Wieder')
    const at = (e: PointerEvent) => { const r = c.getBoundingClientRect(); return { x: ((e.clientX - r.left) * 360) / r.width, y: ((e.clientY - r.top) * 216) / r.height } }
    c.onpointerdown = e => {
      if (id >= 0 || e.button) return
      future.length = 0; fresh()
      if (tool >= 0) { done.push({ color: ink, points: [at(e)], stamp: tool }); paint(); return }
      id = e.pointerId; c.setPointerCapture(id); done.push({ color: ink, points: [at(e)] }); line(done.at(-1)!)
    }
    c.onpointermove = e => { if (e.pointerId !== id) return; const s = done.at(-1)!, p = at(e), l = s.points.at(-1)!; if (Math.hypot(p.x - l.x, p.y - l.y) < 0.5) return; s.points.push(p); line(s, s.points.length - 2) }
    c.onlostpointercapture = e => { if (e.pointerId === id) { id = -1; paint() } }
    // Changed again: it may be put into the album once more.
    let save = keepButton(n, c, 'Emilie und Marie · Unser Meer')
    const fresh = () => { const b = keepButton(n, c, 'Emilie und Marie · Unser Meer'); save.replaceWith(b); save = b }
    root.append(el('p.dim', {}, 'Drei blaue Linien sind schon da.'), c, seg(PENS.map(([v, l]) => [v, l] as const), ink, v => { ink = v }), seg([['-1', 'Freihand'], ...MOTIFS.map((m, i) => [String(i), m.name] as const)], '-1', v => { tool = +v }), el('div.seg', {}, undo, redo), save)
    paint()
  }, back)
}
