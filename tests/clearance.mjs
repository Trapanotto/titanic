// Cut a vertical strip at each collision edge after expanding obstacles
// by the visitor radius. Two free intervals on consecutive strips are
// connected exactly when they overlap over a positive length. This also
// catches gaps too small to be sampled on the navigation grid.
export function components(f) {
  const r = 0.246,
    e = 1e-7,
    lo = f.region[0] + r,
    hi = f.region[1] - r,
    bot = f.region[2] + r,
    top = f.region[3] - r
  const boxes = f.blocks
    .map(([a, b, c, d]) => [
      Math.max(lo, a - r),
      Math.min(hi, b + r),
      Math.max(bot, c - r),
      Math.min(top, d + r),
    ])
    .filter(([a, b, c, d]) => b - a > e && d - c > e)
    .sort((a, b) => a[2] - b[2])
  const cuts = [...new Set([lo, hi, ...boxes.flatMap(([a, b]) => [a, b])])].sort((a, b) => a - b)
  let prev = []
  const cells = []
  for (let k = 1; k < cuts.length; k++) {
    const a = cuts[k - 1],
      b = cuts[k]
    if (b - a < e) continue
    let z = bot
    const column = []
    function add(d) {
      if (d - z < e) return
      const cell = { a, b, c: z, d, links: [] }
      for (const p of prev)
        if (Math.min(d, p.d) - Math.max(z, p.c) > e) {
          cell.links.push(p)
          p.links.push(cell)
        }
      cells.push(cell)
      column.push(cell)
    }
    for (const [l, h, c, d] of boxes) {
      if (l >= b - e || h <= a + e) continue
      add(c)
      z = Math.max(z, d)
    }
    add(top)
    prev = column
  }
  const groups = []
  for (const cell of cells)
    if (!cell.seen) {
      let area = 0,
        bounds = [cell.a, cell.b, cell.c, cell.d]
      const queue = [cell]
      cell.seen = true
      for (const q of queue) {
        area += (q.b - q.a) * (q.d - q.c)
        bounds = [
          Math.min(bounds[0], q.a),
          Math.max(bounds[1], q.b),
          Math.min(bounds[2], q.c),
          Math.max(bounds[3], q.d),
        ]
        for (const n of q.links)
          if (!n.seen) {
            n.seen = true
            queue.push(n)
          }
      }
      groups.push([+area.toFixed(3), ...bounds.map((x) => +x.toFixed(2))])
    }
  return groups.sort((a, b) => b[0] - a[0])
}
