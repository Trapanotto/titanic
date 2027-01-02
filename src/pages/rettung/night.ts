/**
 * The last fifteen minutes on the plan: flooding, ways and tasks. Rules carried over from the night of the
 * previous version, reduced to what the board needs. Water levels, trim and the two boats are illustrative.
 * Times are minutes since 23:40, ship's time. z grows aft (cabin), x to starboard.
 */
const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v))
export function clock(min: number) {
  const m = (1420 + Math.floor(min)) % 1440
  return [Math.floor(m / 60), m % 60].map(n => String(n).padStart(2, '0')).join(':')
}
export const walkingSpeed = 2.65, launches = [65, 145], wadingLimit = 1.12, closedAt = 112
export type Point = { x: number; z: number }
const floor = (z: number) => 3.1 * clamp((-3 - z) / 7)
const inLibrary = (p: Point) => p.x <= -1.65 && p.z > 1 && p.z < 7
export const area = (z: number, x = 0) =>
  inLibrary({ x, z }) ? 'Lesesalon · A 22' : z > 7 ? 'Kabine · A-Deck' : z > -3 ? 'Gang · A-Deck' : z > -10 ? 'Aufgang' : 'Bootsdeck'
// minute, height of A deck at the origin, trim and list in degrees
const frames = [[0, 15.35, 0, 0], [35, 13, 0.9, 2.2], [65, 10, 1.6, 1.4], [100, 6, 3, -1], [120, 2, 4.4, -2.2], [132, -0.18, 5, -3], [145, -1.05, 6, -4], [152, -2.8, 8, -5], [157, -7, 12, -6], [160, -21, 16, -6]]
export function pose(time: number) {
  const t = clamp(time, 0, 160), i = frames.findIndex(f => f[0] >= t), a = frames[Math.max(0, i - 1)], b = frames[i]
  const at = (k: number) => a[k] + ((b[k] - a[k]) * (t - a[0])) / (b[0] - a[0] || 1)
  return { height: at(1), trim: (at(2) * Math.PI) / 180, roll: (at(3) * Math.PI) / 180 }
}
export const altitude = (p: Point, s: ReturnType<typeof pose>) =>
  s.height + Math.sin(s.roll) * p.x + Math.cos(s.roll) * (Math.cos(s.trim) * floor(p.z) + Math.sin(s.trim) * p.z)
export const depth = (p: Point, t: number) => Math.max(0, -altitude(p, pose(t)))
export function clear(x: number, z: number, t: number) {
  if (z > 13.65 || z < -22.6) return false
  const width = Math.abs(x)
  if (z > 7.3) return width < 3.48 && !(x < -1.45 && z > 8.2 && z < 12.75) && !(x > 2.25 && z > 8.05 && z < 12.4)
  if (z > 6.7) return width < 0.96
  if (z > -2.7) {
    if (x <= -1.65) {
      if (x >= -2.4) return Math.abs(z - 4) < 0.49
      return x > -6.94 && z > 1.94 && z < 6.5 && !(x < -3.32 && z > 5.12)
    }
    return width < 1.65
  }
  if (z > -10.3) return !(width < 0.29 || width > 1.65) && !(t >= closedAt && x > 0 && Math.abs(z + 4) < 0.4)
  return width < 9.18 && !(width < 2.55 && z < -20.1)
}
const memories = {
  start: 'In der Kabine aufgewacht',
  rescue: 'Aufbruch zum letzten Boot mit zwei Aufträgen',
  jacket: 'Schwimmweste angelegt',
  letter: 'Claras Brief eingesteckt',
  nora: 'Nora vor Kabine A 20 abgeholt',
  reunion: 'Nora am Sammelpunkt zu ihrem Bruder gebracht',
  bell: 'Die Nachbarn mit der Glocke gewarnt',
  deck: 'Das Bootsdeck erreicht',
  muster: 'Die Gruppe am Sammelpunkt angemeldet',
  delivery: 'Den Brief dem Steward anvertraut',
  port: 'An Backbord ins Rettungsboot gestiegen',
  starboard: 'An Steuerbord ins Rettungsboot gestiegen',
}
type Key = keyof typeof memories
export class Night {
  journal: { at: number; key: Key }[] = []
  minutes = 130
  duration: number
  player: Point = { x: 0, z: 11.2 }
  letter: 'off' | 'desk' | 'carried' | 'delivered' = 'desk'
  escort: 'off' | 'waiting' | 'together' | 'reunited' = 'waiting'
  trail: Point[] = []
  jacket = false
  bell = false
  mustered = false
  aboard = -1
  ended = ''
  /** `duration`: minutes of walking for the 160 minutes of the night. */
  constructor(duration = 6) { this.duration = duration; this.remember('start'); this.remember('rescue') }
  copy() {
    return Object.assign(new Night(), this, { player: { ...this.player }, journal: [...this.journal], trail: [...this.trail] })
  }
  get nora(): Point | undefined {
    return this.escort === 'waiting' ? { x: -1.42, z: 2 } : this.escort === 'together' ? (this.trail[0] ?? this.player) : this.escort === 'reunited' ? { x: -0.32, z: -17 } : undefined
  }
  remember(key: Key) { if (!this.journal.some(e => e.key === key)) this.journal.push({ at: this.minutes, key }) }
  get logbook() {
    const rows = this.journal.map(({ at, key }) => ({ at, text: memories[key] }))
    if (this.ended) rows.push({ at: this.minutes, text: this.ended })
    return rows
  }
  get boat() { return launches.findIndex(t => t > this.minutes) }
  get water() { return this.aboard >= 0 ? 0 : depth(this.player, this.minutes) }
  advance(seconds: number) { this.advanceTo(this.minutes + (seconds * 160) / (60 * this.duration)) }
  advanceTo(at: number) {
    if (this.ended) return
    this.minutes = clamp(at, this.minutes, 160)
    // Somebody crossing the gate while it closes stays on the nearer side.
    if (this.minutes >= closedAt && this.player.x > 0 && Math.abs(this.player.z + 4) < 0.4) this.player.z = this.player.z <= -4 ? -4.41 : -3.59
    if (this.aboard >= 0) return
    if (this.minutes >= launches[1]) this.ended = 'Das letzte Boot hat abgelegt'
    else if (this.water >= 1.48) this.ended = 'Der Weg steht unter Wasser'
  }
  /** Nora walks one stride behind, sampled by distance. */
  private follow() {
    const last = this.trail.at(-1)
    if (!last) { this.trail.push({ ...this.player }); return }
    const dx = this.player.x - last.x, dz = this.player.z - last.z, d = Math.hypot(dx, dz)
    for (let at = 0.1; at <= d; at += 0.1) {
      this.trail.push({ x: last.x + (dx * at) / d, z: last.z + (dz * at) / d })
      if (this.trail.length > 14) this.trail.shift()
    }
  }
  move(dx: number, dz: number) {
    if (this.ended || this.aboard >= 0) return
    const p = this.player, below = p.z > -10.3, parts = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.075))
    const pass = (x: number, z: number) => clear(x, z, this.minutes) && depth({ x, z }, this.minutes) <= Math.max(wadingLimit, this.water + 0.0001)
    for (let i = 0; i < parts; i++) {
      const { x, z } = p
      if (pass(x + dx / parts, z)) p.x += dx / parts
      if (pass(p.x, z + dz / parts)) p.z += dz / parts
      if (this.escort === 'together') this.follow()
    }
    if (below && p.z <= -10.3) this.remember('deck')
  }
  guidance() {
    const p = this.player, goal = this.target
    let dx = goal.x - p.x, dz = goal.z - p.z
    if (inLibrary(p)) return Math.abs(p.z - 4) > 0.32 ? { dx: 0, dz: 4 - p.z } : { dx: 1, dz: 4 - p.z }
    // Around the bed to the jacket, around the desk to the letter.
    if (!this.jacket && p.z >= 12.75) dx = -1 - p.x
    if (this.letter === 'desk' && this.jacket && p.z >= 12.4 && p.x > 2.2) dx = 1.8 - p.x
    if (goal.x === 0 && Math.abs(p.z - 7) < 1.3 && Math.abs(p.x) > 0.86) dz = 0
    if (p.z > -2.7 && p.z < -1.6 && p.x * goal.x < 0.38 && dz < 0) dz = 0
    if (p.z <= -10.3 && goal.z === -10 && Math.abs(p.x + 1) > 0.6) { if (p.z < -20.1) dx = 0; else dz = 0 }
    return { dx, dz }
  }
  get target() {
    const { x, z } = this.player
    const near = (a: number, b: number, d = 2.1) => Math.hypot(x - a, z - b) < d
    const goal = (x: number, z: number, text: string, action = '') => ({ x, z, text, action })
    if (this.aboard >= 0) return goal(x, z, 'An Bord · Ablegen um ' + clock(launches[this.aboard]))
    if (this.boat < 0) return goal(0, -16, 'Alle Boote abgelegt')
    if (inLibrary(this.player)) return goal(0, 4, 'Durch die Tür zurück in den Gang')
    const collect = this.escort === 'waiting' && this.jacket && this.letter !== 'desk'
    if (!this.jacket || this.letter === 'desk' || (collect && z <= -2.7)) {
      if (z <= -10.3) return goal(-1, -10, 'Zurück zum Aufgang')
      if (z <= -2.7 && x > 0 && this.minutes >= closedAt && z < -4) return goal(1, -11, 'Über das Bootsdeck zur linken Treppe')
      if (z <= -2.7) return goal(x > 0 ? 1 : -1, -2, 'Hinunter zum Gang')
      if (z < 7.35) return goal(0, 7.6, 'Zur Kabine zurück')
      if (this.jacket) return goal(2.82, 8.55, 'Brief auf dem Schreibtisch', near(2.82, 8.55, 1.65) ? 'Brief mitnehmen' : '')
      return goal(-1.86, 10.2, 'Schwimmweste am Bett', near(-1.86, 10.2, 2.45) ? 'Weste anlegen' : '')
    }
    if (z > 6.8) return goal(0, 6.3, 'Durch die Kabinentür')
    if (collect && this.bell) return goal(-1.4, 2, 'Nora wartet vor A 20', near(-1.4, 2, 1.5) ? 'Nora begleiten' : '')
    if (!this.bell && (z > -1.2 || collect)) return goal(1.67, 2, 'Nachbarkabinen warnen', near(1.67, 2, 2.35) ? 'Glocke läuten' : '')
    if (z > -2.7) return goal(x > 0.3 && this.minutes < closedAt ? 1 : -1, -3.25, this.minutes >= closedAt ? 'Rechts gesperrt · linke Treppe' : 'Zum Aufgang')
    if (z > -10.3) {
      if (x > 0 && z > -4 && this.minutes >= closedAt) return goal(1, -2.2, 'Zurück · linke Treppe nehmen')
      return goal(Math.sign(x), -10.8, 'Hinauf zum Bootsdeck')
    }
    if (!this.mustered) {
      const both = this.escort === 'together'
      return goal(0, -16, both ? 'Mit Nora zum Sammelpunkt' : 'Am Sammelpunkt melden', near(0, -16) ? (both ? 'Nora zum Bruder bringen' : 'Gruppe anmelden') : '')
    }
    if (this.letter === 'carried') return goal(-8, -17.8, 'Steward an Backbord', near(-8, -17.8, 1.8) ? 'Brief übergeben' : '')
    const side = this.boat === 0 ? -1 : 1
    return goal(8.85 * side, -16, 'Boot ' + (side < 0 ? 'Backbord' : 'Steuerbord') + ' · ' + clock(launches[this.boat]), near(side * 8.85, -16) ? 'Ins Boot steigen' : '')
  }
  act() {
    if (!this.target.action || this.ended || this.aboard >= 0) return
    if (!this.jacket) { this.jacket = true; this.remember('jacket') }
    else if (this.letter === 'desk') { this.letter = 'carried'; this.remember('letter') }
    else if (this.escort === 'waiting' && this.bell) { this.escort = 'together'; this.trail = [{ x: -1.42, z: 2 }]; this.follow(); this.remember('nora') }
    else if (!this.bell && this.player.z > -1.2) { this.bell = true; this.remember('bell') }
    else if (!this.mustered) {
      if (this.escort === 'together') { this.escort = 'reunited'; this.trail = []; this.remember('reunion') }
      this.mustered = true; this.remember('muster')
    } else if (this.letter === 'carried') { this.letter = 'delivered'; this.remember('delivery') }
    else { this.aboard = this.boat; this.remember(this.aboard === 0 ? 'port' : 'starboard') }
  }
}
