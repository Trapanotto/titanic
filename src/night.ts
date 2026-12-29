import { signalDuration } from './signalTiming.ts'
// Minutes since 23:40, ship's time. Intermediate water levels, trim, access
// restrictions and the two usable boats are illustrative, not measured data.
export const events = [
  { at: 0, title: 'Kollision mit dem Eisberg' },
  { at: 25, title: 'Die Boote werden vorbereitet' },
  { at: 35, title: 'Die Funker senden den Notruf CQD' },
  { at: 65, title: 'Das erste Rettungsboot verlässt das Schiff' },
  { at: 145, title: 'Die letzten Boote werden gefiert' },
  { at: 160, title: 'Die Titanic sinkt' },
]
export const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v))
export function clock(min: number) {
  const m = (1420 + Math.floor(min)) % 1440
  return [Math.floor(m / 60), m % 60].map((n) => String(n).padStart(2, '0')).join(':')
}
export const walkingSpeed = 2.65
export const deck = 3.1
export const trailLength = 14
export const strokeCount = 6
export const strokeSeconds = 1.4
export const beatWindow = 0.8
export const launches = [65, 145]
// Illustrative signal times in the playable section, independent of film time.
export const signalTimes = [65, 76, 88, 100, 112, 121, 130, 140]
export const floor = (z: number) => deck * clamp((-3 - z) / 7)
export const inLibrary = (p: Point) => p.x <= -1.65 && p.z > 1 && p.z < 7
export const area = (z: number, x = 0) =>
  inLibrary({ x, z })
    ? 'Lesesalon · A 22'
    : z > 7
      ? 'Kabine · A-Deck'
      : z > -3
        ? 'Gang · A-Deck'
        : z > -10
          ? 'Aufgang'
          : 'Bootsdeck'
const frames = [
  // min, height of A deck at the origin, trim and list in degrees
  [0, 15.35, 0, 0],
  [35, 13, 0.9, 2.2],
  [65, 10, 1.6, 1.4],
  [100, 6, 3, -1],
  [120, 2, 4.4, -2.2],
  [132, -0.18, 5, -3],
  [145, -1.05, 6, -4],
  [152, -2.8, 8, -5],
  [157, -7, 12, -6],
  [160, -21, 16, -6],
]
export function pose(time: number) {
  const t = clamp(time, 0, 160)
  const i = frames.findIndex((f) => f[0] >= t)
  const a = frames[Math.max(0, i - 1)],
    b = frames[i]
  const at = (k: number) => a[k] + ((b[k] - a[k]) * (t - a[0])) / (b[0] - a[0] || 1)
  const trim = (at(2) * Math.PI) / 180,
    roll = (at(3) * Math.PI) / 180
  const voltage = t >= 146 ? 0 : t < 130 ? 1 : (0.76 + 0.24 * Math.sin(t * 4)) * clamp((146 - t) / 10)
  return { height: at(1), trim, roll, voltage }
}
export type Point = { x: number; z: number }
export function altitude(p: Point, s: ReturnType<typeof pose>) {
  return (
    s.height +
    Math.sin(s.roll) * p.x +
    Math.cos(s.roll) * (Math.cos(s.trim) * floor(p.z) + Math.sin(s.trim) * p.z)
  )
}
export const depth = (p: Point, t: number) => Math.max(0, -altitude(p, pose(t)))
export const wadingLimit = 1.12
export const closedAt = 112
export function clear(x: number, z: number, t: number) {
  if (z > 13.65 || z < -22.6) return false
  const width = Math.abs(x)
  if (z > 7.3)
    return width < 3.48 && !(x < -1.45 && z > 8.2 && z < 12.75) && !(x > 2.25 && z > 8.05 && z < 12.4)
  if (z > 6.7) return width < 0.96
  if (z > -2.7) {
    if (x <= -1.65) {
      if (x >= -2.4) return Math.abs(z - 4) < 0.49
      return x > -6.94 && z > 1.94 && z < 6.5 && !(x < -3.32 && z > 5.12)
    }
    return width < 1.65
  }
  if (z > -10.3) {
    if (width < 0.29 || width > 1.65) return false
    if (t >= closedAt && x > 0 && Math.abs(z + 4) < 0.4) return false
    return true
  }
  return width < 9.18 && !(width < 2.55 && z < -20.1)
}
export const sketches = [
  {
    key: 'harbour',
    x: 2.95,
    z: 11.26,
    y: 0.945,
    title: 'Der Hafen',
    hint: 'Auf der Truhe in der Kabine',
    note: 'Mutter winkt mit beiden Händen. Ich habe ihr ein drittes Taschentuch gezeichnet, damit man sie vom Schiff aus erkennt.',
  },
  {
    key: 'passage',
    x: -1.806,
    z: 0,
    y: 1.34,
    title: 'Der lange Gang',
    hint: 'Neben der Tür A 18 im Gang',
    note: 'Zwölf Schritte von der Glocke bis zur Treppe. Paul sagt, es sind nur acht. Er macht aber auch viel größere Schritte.',
  },
  {
    key: 'horizon',
    x: 3.9,
    z: -22.87,
    y: 1.058,
    title: 'Der Horizont',
    hint: 'Vorn an der Reling, rechts vom Mast',
    note: 'Heute durfte ich bis an die Reling. Das Meer reicht bis zum Rand des Blattes. Für morgen brauche ich ein größeres.',
  },
] as const
export const memories = {
  trunk: 'In der Reisekiste Pauls Hafenbild entdeckt',
  harbour: 'Skizze gefunden · Der Hafen',
  passage: 'Skizze gefunden · Der lange Gang',
  horizon: 'Skizze gefunden · Der Horizont',
  start: 'In der Kabine aufgewacht',
  rescue: 'Aufbruch zum letzten Boot mit zwei Aufträgen',
  resumed: 'Logbuch ab diesem Spielstand geführt',
  jacket: 'Schwimmweste angelegt',
  letter: 'Claras Brief eingesteckt',
  nora: 'Nora vor Kabine A 20 abgeholt',
  reunion: 'Nora am Sammelpunkt zu ihrem Bruder gebracht',
  bell: 'Die Nachbarn mit der Glocke gewarnt',
  readers: 'Im Lesesalon die drei Lesezeichen zugeordnet',
  library: 'Den Lesesalon A 22 betreten',
  deck: 'Das Bootsdeck erreicht',
  rowed: 'Gemeinsam vom Schiff weggerudert',
  sos: 'Mit der Handlampe SOS zum unbekannten Dampfer gesendet',
  sail: 'Ein Segelboot aus sieben Sternen nachgezeichnet',
  whale: 'Einen Wal aus neun Sternen nachgezeichnet',
  kite: 'Linas Papierdrachen aus fünf Sternen nachgezeichnet',
  steamer: 'Im Fernglas die Lichter eines unbekannten Dampfers entdeckt',
  signal: 'Eine weiße Notrakete beobachtet',
  muster: 'Die Gruppe am Sammelpunkt angemeldet',
  delivery: 'Den Brief dem Steward anvertraut',
  port: 'An Backbord ins Rettungsboot gestiegen',
  starboard: 'An Steuerbord ins Rettungsboot gestiegen',
}
export type Memory = { at: number; key: keyof typeof memories }
export class Night {
  journal: Memory[] = []
  sketchHunt = false
  get atTrunk() {
    return (
      !this.ended &&
      this.aboard < 0 &&
      Math.hypot(this.player.x - 2.43, this.player.z - 11.26) < 1.65 &&
      depth({ x: 2.43, z: 11.26 }, this.minutes) < 0.68
    )
  }
  get trunkOpen() {
    return this.journal.some((entry) => entry.key === 'trunk')
  }
  unlockTrunk(dials: number[]) {
    if (
      !this.atTrunk ||
      this.trunkOpen ||
      dials.length !== 3 ||
      dials[0] !== 2 ||
      dials[1] !== 1 ||
      dials[2] !== 3
    )
      return false
    this.remember('trunk')
    return true
  }
  get atBook() {
    return (
      !this.ended &&
      this.aboard < 0 &&
      inLibrary(this.player) &&
      Math.hypot(this.player.x + 4.96, this.player.z - 5.96) < 2.15 &&
      depth({ x: -4.96, z: 5.96 }, this.minutes) < 0.68
    )
  }
  get bookSolved() {
    return this.journal.some((entry) => entry.key === 'readers')
  }
  matchBookmarks(names: string[]) {
    if (
      !this.atBook ||
      this.bookSolved ||
      names.length !== 3 ||
      names[0] !== 'Nora' ||
      names[1] !== 'Paul' ||
      names[2] !== 'Lina'
    )
      return false
    this.remember('readers')
    return true
  }
  get nearbySketch() {
    if (!this.sketchHunt || this.ended || this.aboard >= 0) return
    return sketches.find(
      (item) =>
        !this.journal.some((entry) => entry.key === item.key) &&
        Math.hypot(this.player.x - item.x, this.player.z - item.z) < 1.85 &&
        depth(item, this.minutes) < item.y,
    )
  }
  collectSketch() {
    const item = this.nearbySketch
    if (item) this.remember(item.key)
    return item
  }
  minutes = 0
  signalAge = Infinity
  get canWatchSignal() {
    return this.signalAge < signalDuration && (this.aboard >= 0 || this.player.z <= -10.3)
  }
  duration = 10
  player = { x: 0, z: 11.2 }
  letter: 'off' | 'desk' | 'carried' | 'delivered' = 'off'
  postscript: 'none' | 'song' | 'garden' = 'none'
  trail: Point[] = []
  escort: 'off' | 'waiting' | 'together' | 'reunited' = 'off'
  jacket = false
  bell = false
  alarmAge = 0
  mustered = false
  preferStarboard = false
  aboard = -1
  rowing = false
  strokes = 0
  strokeAge = strokeSeconds
  beatLeft = 0
  onBeat = 0
  get nora(): Point | undefined {
    switch (this.escort) {
      case 'waiting':
        return { x: -1.42, z: 2 }
      case 'together':
        return this.trail[0] ?? this.player
      case 'reunited':
        return { x: -0.32, z: -17 }
    }
  }
  get afloat() {
    return this.aboard >= 0 && this.minutes >= launches[this.aboard] + 3
  }
  get rowDistance() {
    return this.strokes ? 3 * (this.strokes - (1 - this.strokeAge / strokeSeconds) ** 2) : 0
  }
  get boatEnd() {
    return launches[this.aboard] + (this.rowing ? 12 : 4)
  }
  ended = ''
  constructor(duration = 10, late = false) {
    this.duration = duration
    if (late) this.minutes = 130
    this.remember('start')
  }
  remember(key: Memory['key']) {
    if (!this.journal.some((entry) => entry.key === key)) this.journal.push({ at: this.minutes, key })
  }
  get logbook() {
    const rows = this.journal.map(({ at, key }) => ({ at, text: memories[key] }))
    if (this.ended)
      rows.push({
        at: this.minutes,
        text: this.ended === '02:20 · Ende der Überfahrt' ? 'Ende der Überfahrt' : this.ended,
      })
    return rows
  }
  get event() {
    return events.findLast((e) => e.at <= this.minutes)!
  }
  get rescue() {
    return this.journal.some((entry) => entry.key === 'rescue')
  }
  get canSwitchBoat() {
    return (
      !this.ended &&
      this.aboard < 0 &&
      this.mustered &&
      this.player.z <= -10.3 &&
      this.letter !== 'carried' &&
      this.minutes < launches[0]
    )
  }
  switchBoat() {
    if (!this.canSwitchBoat) return false
    this.preferStarboard = !this.preferStarboard
    return true
  }
  get boat() {
    if (this.preferStarboard && this.minutes < launches[1]) return 1
    return launches.findIndex((t) => t > this.minutes)
  }
  get water() {
    return this.aboard >= 0 ? 0 : depth(this.player, this.minutes)
  }
  get boatSide() {
    return this.boat === 0 ? -1 : 1
  }
  get scene() {
    return pose(this.minutes)
  }
  advance(seconds: number) {
    if (this.ended) return
    this.advanceTo(this.minutes + (seconds * 160) / (60 * this.duration), seconds)
  }
  advanceTo(at: number, elapsed = Infinity) {
    if (this.ended) return
    const before = this.minutes
    this.minutes = clamp(at, this.minutes, 160)
    if (this.minutes > before) {
      const launch = signalTimes.findLast((t) => t <= this.minutes)
      this.signalAge =
        launch !== undefined && launch > before
          ? ((this.minutes - launch) * 60 * this.duration) / 160
          : this.signalAge + elapsed
      if (this.signalAge >= signalDuration) this.signalAge = Infinity
    }
    // Keep a traveller already crossing the gate on the nearer side when it closes.
    if (this.minutes >= closedAt && this.player.x > 0 && Math.abs(this.player.z + 4) < 0.4)
      this.player.z = this.player.z <= -4 ? -4.41 : -3.59
    const readyTime = Math.max(0, elapsed - (strokeSeconds - this.strokeAge))
    this.beatLeft = Math.max(0, this.beatLeft - readyTime)
    this.strokeAge = Math.min(strokeSeconds, this.strokeAge + elapsed)
    const finished = this.strokes === strokeCount && this.strokeAge >= strokeSeconds
    if (finished) this.remember('rowed')
    if (this.aboard >= 0 && (this.minutes >= this.boatEnd || finished)) this.ended = 'Im Rettungsboot'
    else if (this.aboard < 0 && this.minutes >= launches[1] && this.rescue)
      this.ended = 'Das letzte Boot hat abgelegt'
    else if (this.minutes >= 160) this.ended = '02:20 · Ende der Überfahrt'
    else if (this.aboard < 0 && this.water >= 1.48) this.ended = 'Der Weg steht unter Wasser'
  }
  // Sample the route by distance rather than frame count so Nora stays about
  // one stride behind on slow phones and high-refresh displays alike.
  private follow() {
    const last = this.trail.at(-1)
    if (!last) {
      this.trail.push({ ...this.player })
      return
    }
    const dx = this.player.x - last.x,
      dz = this.player.z - last.z
    const distance = Math.hypot(dx, dz)
    for (let at = 0.1; at <= distance; at += 0.1) {
      this.trail.push({ x: last.x + (dx * at) / distance, z: last.z + (dz * at) / distance })
      if (this.trail.length > trailLength) this.trail.shift()
    }
  }
  move(dx: number, dz: number) {
    if (this.ended || this.aboard >= 0) return
    const p = this.player
    const startedBelow = p.z > -10.3
    const parts = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.075))
    for (let i = 0; i < parts; i++) {
      const { x, z } = p
      const pass = (xx: number, zz: number) =>
        clear(xx, zz, this.minutes) &&
        depth({ x: xx, z: zz }, this.minutes) <= Math.max(wadingLimit, this.water + 0.0001)
      if (pass(x + dx / parts, z)) p.x += dx / parts
      if (pass(p.x, z + dz / parts)) p.z += dz / parts
      if (this.escort === 'together') this.follow()
    }
    if (inLibrary(p) && p.x < -2.4) this.remember('library')
    if (startedBelow && p.z <= -10.3) this.remember('deck')
  }
  // Both the live guide and the paused chart use these steering constraints.
  guidance() {
    const p = this.player,
      goal = this.target
    let dx = goal.x - p.x
    let dz = goal.z - p.z
    if (inLibrary(p)) {
      if (Math.abs(p.z - 4) > 0.32) return { dx: 0, dz: 4 - p.z }
      return { dx: 1, dz: 4 - p.z }
    }
    // Approach the jacket from the aisle if the bed is in the way.
    if (!this.jacket && p.z >= 12.75) dx = -1 - p.x
    if (this.letter === 'desk' && this.jacket && p.z >= 12.4 && p.x > 2.2) dx = 1.8 - p.x
    if (goal.x === 0 && Math.abs(p.z - 7) < 1.3 && Math.abs(p.x) > 0.86) dz = 0
    if (p.z > -2.7 && p.z < -1.6 && p.x * goal.x < 0.38 && dz < 0) dz = 0
    if (p.z <= -10.3 && goal.z === -10 && Math.abs(p.x + 1) > 0.6) {
      // Clear the forward deckhouse before crossing to the port stair.
      if (p.z < -20.1) dx = 0
      else dz = 0
    }
    return { dx, dz }
  }
  get target() {
    const { x, z } = this.player
    const near = (a: number, b: number, d = 2.1) => Math.hypot(x - a, z - b) < d
    const goal = (x: number, z: number, text: string, action = '') => ({ x, z, text, action })
    if (this.rowing && this.afloat)
      return goal(
        x,
        z,
        'Vom Schiff wegrudern · ' + this.strokes + ' / ' + strokeCount,
        this.strokeAge >= strokeSeconds && this.strokes < strokeCount ? 'Rudern' : '',
      )
    if (this.aboard >= 0)
      return goal(
        x,
        z,
        this.minutes < launches[this.aboard]
          ? 'An Bord · Ablegen um ' + clock(launches[this.aboard])
          : 'Das Boot wird gefiert',
      )
    if (this.boat < 0) return goal(0, -16, 'Alle Boote abgelegt · Chronik ansehen')
    if (inLibrary(this.player)) return goal(0, 4, 'Durch die Tür zurück in den Gang')
    const collect = this.escort === 'waiting' && this.jacket && this.letter !== 'desk'
    if (!this.jacket || this.letter === 'desk' || (collect && z <= -2.7)) {
      if (z <= -10.3) return goal(-1, -10, 'Zurück zum Aufgang')
      if (z <= -2.7 && x > 0 && this.minutes >= closedAt && z < -4)
        return goal(1, -11, 'Über das Bootsdeck zur linken Treppe')
      if (z <= -2.7) return goal(x > 0 ? 1 : -1, -2, 'Hinunter zum Gang')
      if (z < 7.35) return goal(0, 7.6, 'Zur Kabine zurück')
      if (this.jacket)
        return goal(2.82, 8.55, 'Brief auf dem Schreibtisch', near(2.82, 8.55, 1.65) ? 'Brief mitnehmen' : '')
      return goal(-1.86, 10.2, 'Schwimmweste am Bett', near(-1.86, 10.2, 2.45) ? 'Weste anlegen' : '')
    }
    if (z > 6.8) return goal(0, 6.3, 'Durch die Kabinentür')
    if (collect && this.bell)
      return goal(-1.4, 2, 'Nora wartet vor A 20', near(-1.4, 2, 1.5) ? 'Nora begleiten' : '')
    if (!this.bell && (z > -1.2 || collect))
      return goal(1.67, 2, 'Nachbarkabinen warnen', near(1.67, 2, 2.35) ? 'Glocke läuten' : '')
    if (z > -2.7) {
      const side = x > 0.3 && this.minutes < closedAt ? 1 : -1
      return goal(side, -3.25, this.minutes >= closedAt ? 'Rechts gesperrt · linke Treppe' : 'Zum Aufgang')
    }
    if (z > -10.3) {
      if (x > 0 && z > -4 && this.minutes >= closedAt) return goal(1, -2.2, 'Zurück · linke Treppe nehmen')
      return goal(Math.sign(x), -10.8, 'Hinauf zum Bootsdeck')
    }
    if (!this.mustered) {
      const together = this.escort === 'together'
      return goal(
        0,
        -16,
        together ? 'Mit Nora zum Sammelpunkt' : 'Am Sammelpunkt melden',
        near(0, -16) ? (together ? 'Nora zum Bruder bringen' : 'Gruppe anmelden') : '',
      )
    }
    if (this.letter === 'carried')
      return goal(-8, -17.8, 'Steward an Backbord', near(-8, -17.8, 1.8) ? 'Brief übergeben' : '')
    const side = this.boatSide
    return goal(
      8.85 * side,
      -16,
      'Boot ' + (side < 0 ? 'Backbord' : 'Steuerbord') + ' · ' + clock(launches[this.boat]),
      near(side * 8.85, -16) ? 'Ins Boot steigen' : '',
    )
  }
  act() {
    if (!this.target.action || this.ended) return
    if (this.aboard >= 0) {
      if (this.beatLeft > 0) this.onBeat++
      this.strokes++
      this.beatLeft = this.strokes < strokeCount ? beatWindow : 0
      this.strokeAge = 0
      return
    }
    if (!this.jacket) {
      this.jacket = true
      this.remember('jacket')
    } else if (this.letter === 'desk') {
      this.letter = 'carried'
      this.remember('letter')
    } else if (this.escort === 'waiting' && this.bell) {
      this.escort = 'together'
      this.trail = [{ x: -1.42, z: 2 }]
      this.follow()
      this.remember('nora')
    } else if (!this.bell && this.player.z > -1.2) {
      this.bell = true
      this.remember('bell')
    } else if (!this.mustered) {
      if (this.escort === 'together') {
        this.escort = 'reunited'
        this.trail = []
        this.remember('reunion')
      }
      this.mustered = true
      this.remember('muster')
    } else if (this.letter === 'carried') {
      this.letter = 'delivered'
      this.remember('delivery')
    } else {
      this.aboard = this.boat
      this.remember(this.aboard === 0 ? 'port' : 'starboard')
    }
  }
}
