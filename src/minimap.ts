import { hallDeck, layouts, trunks, deckPortal, aisleWall, passageEnd } from './manifest.ts'
import { deckBays } from './deckBays.ts'
import { deckDoors } from './hull.ts'
import type { Floor } from './walk.ts'

type Point = { x: number; z: number }
type Location = {
  id: string
  view: Point & { yaw: number }
  floor: Floor
  swimming: boolean
}

// Use the active collision map, including the correct landing or machinery gallery.
// Keep ship coordinates parallel to the full plan when turning in place.
export function minimap(button: HTMLButtonElement) {
  const canvas = button.querySelector('canvas')!
  const g = canvas.getContext('2d')!
  const r = canvas.width / 2
  const white = '#fff2d7'
  const gold = '#f1c682'
  let last = -Infinity
  // Reuse the last sample instead of formatting coordinates on every tick.
  let previous:
    | {
        id: string
        floor: Floor
        tier: number
        blocks: number
        x: number
        z: number
        yaw: number
        tx?: number
        tz?: number
      }
    | undefined
  return (s: Location, now: number, toward?: Point) => {
    const { id, floor, view: p } = s
    const hidden = id === 'orbit' || s.swimming
    if (button.hidden !== hidden) button.hidden = hidden
    if (button.hidden || now - last < 32) return
    last = now
    if (
      previous &&
      previous.id === id &&
      previous.floor === floor &&
      previous.tier === floor.tier &&
      previous.blocks === floor.blocks.length &&
      Math.abs(previous.x - p.x) < 0.005 &&
      Math.abs(previous.z - p.z) < 0.005 &&
      Math.abs(previous.yaw - p.yaw) < 0.0005 &&
      previous.tx === toward?.x &&
      previous.tz === toward?.z
    )
      return
    previous = {
      id,
      floor,
      tier: floor.tier,
      blocks: floor.blocks.length,
      x: p.x,
      z: p.z,
      yaw: p.yaw,
      tx: toward?.x,
      tz: toward?.z,
    }
    const d = hallDeck(id)
    const doors = deckDoors(id)
    const metres = doors.length ? 15 : d >= 0 ? 10.6 : 7.8
    const scale = r / metres
    const x = (v: number) => (v - p.x) * scale
    const z = (v: number) => (v - p.z) * scale
    const [l, h, b, t] = floor.region
    g.setTransform(1, 0, 0, 1, r, r)
    g.clearRect(-r, -r, 2 * r, 2 * r)
    g.save()
    g.beginPath()
    g.rect(x(l), z(b), (h - l) * scale, (t - b) * scale)
    g.fillStyle = '#3b5664'
    g.fill()
    g.lineWidth = 3
    g.strokeStyle = '#c5c8b8'
    g.stroke()
    g.clip()
    g.beginPath()
    for (const [a, c, u, v] of floor.blocks) {
      if (a > p.x + metres || c < p.x - metres || u > p.z + metres || v < p.z - metres) continue
      g.rect(x(a), z(u), (c - a) * scale, (v - u) * scale)
    }
    g.fillStyle = '#102437'
    g.fill()
    g.lineWidth = 1.7
    g.strokeStyle = '#abb8bc'
    g.stroke()
    if (d >= 0) {
      for (const c of layouts[d]) {
        if (!c.kind || c.area || Math.abs(c.x - p.x) > metres + 1) continue
        g.fillStyle = c.target ? gold : '#d7d2c2'
        g.fillRect(
          x(c.x - 0.52),
          z(deckPortal(c) ? c.side * (passageEnd - 0.14) : c.z) - 2,
          1.04 * scale,
          c.target ? 6 : 4,
        )
      }
      for (const mid of trunks)
        for (let n = -5; n <= 5; n++) {
          g.fillStyle = '#dfc393'
          g.fillRect(x(mid + n * 0.44), z(-2.4), 2, 4.8 * scale)
        }
    }
    if (id === 'boat' || id === 'promenade') {
      // Continue the near-side plan through the bulkhead. The two scenes
      // share x and differ by a fixed translation along the door normal.
      const side = Math.sign(p.z)
      const deck = id === 'boat' ? 0 : 1
      const wall = doors.find((q) => Math.sign(q.z) === side)?.z
      if (wall !== undefined) {
        const depth = passageEnd - aisleWall
        for (const c of layouts[deck]) {
          if (c.side !== side || c.dir !== side || Math.abs(c.x - p.x) > metres + c.w) continue
          const window = deckBays.find((b) => b.deck === deck && b.side === side && b.x === c.x)
          const open = deckPortal(c) || window?.id === 'hall' + deck
          if (!open && !c.kind) continue
          const left = x(c.x - c.w / 2)
          g.fillStyle = open ? '#3b5664' : '#253c4d'
          g.fillRect(left + 1, z(wall), c.w * scale - 2, -side * depth * scale)
          if (c.kind && !c.target) {
            g.fillStyle = '#d7d2c2'
            g.fillRect(x(c.x - 0.52), z(wall - side * depth) - 1.6, 1.04 * scale, 3.2)
          }
          if (window) {
            g.fillStyle = '#9acfe0'
            g.fillRect(x(c.x - 0.55), z(wall) - 1.5, 1.1 * scale, 3)
          }
        }
      }
    }
    g.fillStyle = gold
    for (const q of doors) {
      g.save()
      g.translate(x(q.x), z(q.z))
      g.rotate(-q.yaw)
      g.fillRect(-0.69 * scale, 0, 1.38 * scale, 7)
      g.restore()
    }
    g.restore()
    if (toward) {
      const dx = x(toward.x),
        dz = z(toward.z)
      const f = Math.min(1, (r - 25) / Math.max(1, Math.hypot(dx, dz)))
      g.beginPath()
      g.moveTo(0, 0)
      g.lineTo(dx * f, dz * f)
      g.lineWidth = 4.5
      g.strokeStyle = gold
      g.setLineDash([8, 6])
      g.stroke()
      g.setLineDash([])
      g.beginPath()
      g.arc(dx * f, dz * f, 7, 0, Math.PI * 2)
      g.fillStyle = gold
      g.fill()
    }
    g.save()
    g.rotate(-p.yaw)
    const cone = g.createRadialGradient(0, 0, 0, 0, 0, r * 0.78)
    cone.addColorStop(0, '#ffe4ab91')
    cone.addColorStop(1, '#ffe4ab00')
    g.fillStyle = cone
    g.beginPath()
    g.moveTo(0, 0)
    g.arc(0, 0, r * 0.78, -Math.PI * 0.7, -Math.PI * 0.3)
    g.fill()
    g.beginPath()
    g.moveTo(0, -20)
    g.lineTo(13, 14)
    g.lineTo(0, 8)
    g.lineTo(-13, 14)
    g.closePath()
    g.lineJoin = 'round'
    g.strokeStyle = '#071321'
    g.lineWidth = 6
    g.stroke()
    g.fillStyle = white
    g.fill()
    g.restore()
    for (let i = 0; i < 32; i++) {
      g.fillStyle = i % 8 ? '#f6e4c89e' : gold
      g.fillRect(-1.6, -r + 3, 3.2, i % 8 ? 5 : 12)
      g.rotate(Math.PI / 16)
    }
    // Only the continuous plans share ship axes. A salon may have a
    // different local rotation, so don't give it a false compass heading.
    if (d >= 0 || id === 'boat' || id === 'promenade') {
      const caption = (word: string, edge: number) => {
        g.save()
        g.font = 'bold 26px Manrope, sans-serif'
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        g.lineJoin = 'round'
        g.lineWidth = 7
        g.strokeStyle = '#081c2b'
        g.fillStyle = white
        const radius = r - 30
        const widths = Array.from(word, (letter) => g.measureText(letter).width + 2)
        let at = -widths.reduce((a, b) => a + b, 0) / 2
        for (const [i, width] of widths.entries()) {
          g.save()
          g.rotate((-edge * (at + width / 2)) / radius)
          g.strokeText(word[i], 0, edge * radius)
          g.fillText(word[i], 0, edge * radius)
          g.restore()
          at += width
        }
        g.restore()
      }
      caption('Bug →', -1)
      caption(Math.abs(p.z) < 0.9 ? 'Mitte' : p.z > 0 ? 'Steuerbord' : 'Backbord', 1)
    }
  }
}
