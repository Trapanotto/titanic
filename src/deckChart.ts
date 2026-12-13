import { type Room, layouts, nameOf, code } from './manifest.ts'
import type { Walker } from './passages.ts'

// The close-up and the deck overview both come from the actual spatial
// inventory. The long axis points towards the bow, outboard is at the top.
export function apartmentChart(c: Room, visitor: Walker) {
  const spaces = layouts[c.deck].filter((r) => r.side === c.side && !!r.area)
  const minX = Math.min(...spaces.map((r) => r.x - r.w / 2)),
    maxX = Math.max(...spaces.map((r) => r.x + r.w / 2))
  const minZ = Math.min(...spaces.map((r) => Math.abs(r.z))),
    maxZ = Math.max(...spaces.map((r) => Math.abs(r.z) + r.depth!))
  const px = (x: number) => ((x - minX) * 100) / (maxX - minX)
  const pz = (z: number) => ((maxZ - Math.abs(z)) * 100) / (maxZ - minZ)
  const side = c.side === 1 ? 'Steuerbord' : 'Backbord'
  const labels: Record<string, string> = {
    boarding: 'Einstieg',
    passage: 'Gang',
    closet: 'A',
    dresser: 'A',
    wc: 'WC',
    bath: 'Bad',
    gallery: 'Privatpromenade',
  }
  const cells = spaces
    .map((r) => {
      const title = nameOf(r)
      const label = r.number ? code(r) : (labels[r.area!] ?? r.title)
      const style =
        'left:' +
        px(r.x - r.w / 2) +
        '%;top:' +
        pz(Math.abs(r.z) + r.depth!) +
        '%;width:' +
        (r.w * 100) / (maxX - minX) +
        '%;height:' +
        (r.depth! * 100) / (maxZ - minZ) +
        '%'
      return (
        '<button class="zone ' +
        r.area +
        '" data-room="' +
        r.key +
        '" aria-label="' +
        title +
        '" title="' +
        title +
        '" aria-current="' +
        (c === r) +
        '" style="' +
        style +
        '">' +
        label +
        (r.number ? '<small>' + (r.area === 'salon' ? 'Salon' : 'Schlafzimmer') + '</small>' : '') +
        '</button>'
      )
    })
    .join('')
  const marker = '<i style="left:' + px(visitor.x) + '%;top:' + pz(visitor.z) + '%"></i>'
  return (
    '<section class="apartment"><span class="suite-title"><strong>Parlour Suite · ' +
    side +
    '</strong><span>Zum Bug →</span></span><div>' +
    cells +
    marker +
    '</div><span class="legend"><span>A · Ankleide</span><span>● Standort</span></span></section>'
  )
}
