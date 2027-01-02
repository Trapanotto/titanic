/**
 * Mixer and ambience.
 *
 *   layers ─ outside bus (muffled indoors) ─┐
 *   layers ─ inside bus ────────────────────┼─ duck ─ master ─ compressor ─ soft clip ─ out
 *   cues, steps ─ place() ── send ─ reverb ─┘
 *
 * All material comes from the workshop (sound-bank.ts): nothing is downloaded. Silent layers are stopped.
 */
import type { Ctx, ZoneId } from '../core/world.ts'
import { shared } from '../core/materials.ts'
import type { Cue, CueOpts, MusicOpts, Piece } from './sound.ts'
import { Bank } from './sound-bank.ts'
import { clips, cue, sparkle } from './sound-cues.ts'
import { Band, Performance } from './sound-music.ts'

const rnd = (a: number, b: number) => a + Math.random() * (b - a)
type LayerId = 'sea' | 'surf' | 'wash' | 'wind' | 'engine' | 'room' | 'crowd' | 'fire' | 'steam' | 'hum' | 'flood' | 'piston' | 'pool' | 'bustle'
interface Mood {
  /** Corner frequency of everything outside, and how much of it gets in. */
  open: number; out: number
  engine: number; room?: number; crowd?: number; fire?: number; steam?: number; hum?: number; piston?: number; pool?: number; bustle?: number
  /** Crockery now and then. */
  clink?: number
  /** Reverb: seconds, brightness, amount. */
  verb: [number, number, number]
}
const MOOD: Record<ZoneId, Mood> = {
  deck: { open: 16000, out: 1, engine: 0.32, verb: [0.5, 0.25, 0.05] },
  stair: { open: 620, out: 0.3, engine: 0.42, room: 0.5, crowd: 0.1, verb: [1.7, 0.42, 0.2] },
  lounge: { open: 420, out: 0.2, engine: 0.42, room: 0.45, crowd: 0.55, verb: [0.9, 0.3, 0.13] },
  dining: { open: 260, out: 0.16, engine: 0.75, room: 0.55, crowd: 1, clink: 1, verb: [1.2, 0.34, 0.15] },
  radio: { open: 700, out: 0.24, engine: 0.36, room: 0.3, hum: 1, verb: [0.4, 0.4, 0.1] },
  bridge: { open: 1900, out: 0.5, engine: 0.3, room: 0.25, verb: [0.5, 0.45, 0.1] },
  boiler: { open: 110, out: 0.1, engine: 1.5, room: 0.5, fire: 1, steam: 1, piston: 0.15, verb: [2.5, 0.5, 0.24] },
}
/** Places behind doors name one of these. */
const MORE: Record<string, Mood> = {
  /** Passages and cabins: ventilation, the ship far below. */
  hall: { open: 240, out: 0.08, engine: 0.6, room: 0.4, verb: [0.8, 0.35, 0.12] },
  salon: { open: 420, out: 0.18, engine: 0.45, room: 0.45, crowd: 0.5, clink: 0.25, verb: [0.9, 0.3, 0.13] },
  /** Galley, pantries, post office, stores. */
  work: { open: 200, out: 0.08, engine: 0.9, room: 0.6, hum: 0.3, bustle: 1, verb: [1.1, 0.5, 0.18] },
  /** Passages between the boiler rooms. */
  hold: { open: 160, out: 0.1, engine: 1.15, room: 0.6, hum: 0.25, piston: 0.3, steam: 0.15, verb: [1.5, 0.45, 0.2] },
  water: { open: 200, out: 0.1, engine: 0.7, room: 0.5, pool: 1, verb: [2.6, 0.6, 0.3] },
  engine: { open: 110, out: 0.08, engine: 1.5, room: 0.6, steam: 0.7, hum: 0.5, piston: 1, verb: [2.5, 0.5, 0.24] },
  veranda: { open: 1700, out: 0.5, engine: 0.35, room: 0.3, crowd: 0.5, clink: 0.6, verb: [0.5, 0.45, 0.1] },
}
/** Where the trio plays: a corner of the lounge, the piano on the after wall of the saloon. */
const TRIO: Partial<Record<ZoneId, [number, number, number]>> = { lounge: [19.4, 16.4, 7.2], dining: [-20.2, 8.2, 0] }

/** Level and share of reverberation by surface. */
const STEPS: Record<string, [number, number]> = { wood: [1.05, 1.2], carpet: [1, 0.3], iron: [1.1, 1.3], tile: [1, 1.5], water: [0.9, 1.2] }

class Layer {
  readonly g: GainNode
  private stopAt = Infinity
  private live: (() => void) | null = null
  private last = 0
  private ac: BaseAudioContext
  private bank: Bank
  private needs: string[]
  private make: (to: GainNode) => AudioScheduledSourceNode[]
  constructor(bank: Bank, ac: BaseAudioContext, dest: AudioNode, needs: string[], make: (to: GainNode) => AudioScheduledSourceNode[]) {
    this.ac = ac; this.make = make; this.bank = bank; this.needs = needs
    this.g = ac.createGain(); this.g.gain.value = 0; this.g.connect(dest)
  }
  set(v: number, tau = 0.35) {
    const now = this.ac.currentTime
    // Until its material is made, the layer waits; then it joins softly.
    if (v > 0.002 && !this.live) { if (this.needs.some(n => !this.bank.peek(n))) this.bank.want(this.needs); else {
      const hub = this.ac.createGain(), src = this.make(hub)
      hub.gain.setValueAtTime(0, now); hub.gain.linearRampToValueAtTime(1, now + 0.8); hub.connect(this.g)
      this.live = () => { for (const s of src) s.stop(); hub.disconnect() }
    } }
    if (Math.abs(v - this.last) > 0.004 || (v === 0 && this.last)) { this.g.gain.setTargetAtTime(v, now, tau); this.last = v }
    if (v > 0.002) this.stopAt = Infinity
    else if (this.live) {
      if (this.stopAt === Infinity) this.stopAt = now + tau * 7
      else if (now > this.stopAt) { this.live(); this.live = null; this.stopAt = Infinity }
    }
  }
}

export class Engine {
  readonly ac: BaseAudioContext
  readonly tier: number
  readonly master: GainNode
  readonly bank: Bank
  private ducker: GainNode
  private outside: BiquadFilterNode
  private inside: GainNode
  private sfx: GainNode
  private send: GainNode
  private rooms = new Map<string, { c: ConvolverNode; g: GainNode; idle: number }>()
  private layers = {} as Record<LayerId, Layer>
  private zone: ZoneId | null = null
  private ctx: Ctx | null = null
  private band: Band
  private acts: Performance[] = []
  private wish: { m: Piece | null; o?: MusicOpts } = { m: null }
  private resume = 0
  private ear = { x: 0, y: 0, z: 0, rx: 0, rz: 1 }
  private shots = 0
  private foot = 1
  private tick = 0
  private next = { wave: 1.5, small: 8, groan: 6, gull: 5, clink: 3 }
  /** Seconds of quiet before the next piece of preparation. */
  private calm = 6
  private plan: string[] = []
  private last = new Map<string, number>()
  private turning: { piston: AudioBufferSourceNode | null; beat: [OscillatorNode, number][] } = { piston: null, beat: [] }

  constructor(ac: BaseAudioContext, tier: number, bank = new Bank(ac, tier)) {
    this.ac = ac; this.tier = tier; this.bank = bank
    // First what is heard at once, then steps and the small things everybody does.
    this.bank.want(['wander', 'pink', 'step-wood', 'white'])
    this.bank.want(['step-carpet', 'step-iron', 'step-tile', ...clips('door'), ...clips('click'), ...clips('page'), 'step-water'], 0)
    const comp = ac.createDynamicsCompressor(), clip = ac.createWaveShaper(), trim = ac.createGain()
    this.master = ac.createGain(); this.master.gain.value = 0
    comp.threshold.value = -12; comp.knee.value = 8; comp.ratio.value = 10; comp.attack.value = 0.004; comp.release.value = 0.22
    trim.gain.value = 0.55
    // Straight up to 0.7, then bends towards 0.97: nothing can clip.
    const curve = new Float32Array(2049)
    for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1, a = Math.abs(x); curve[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.27 * Math.tanh((a - 0.7) / 0.27)) }
    clip.curve = curve
    // Rumble below hearing only costs headroom.
    const sub = ac.createBiquadFilter()
    sub.type = 'highpass'; sub.frequency.value = 28; sub.Q.value = 0.6
    this.master.connect(sub).connect(comp).connect(trim).connect(clip).connect(ac.destination)
    this.ducker = ac.createGain(); this.ducker.connect(this.master)
    this.outside = ac.createBiquadFilter(); this.outside.type = 'lowpass'; this.outside.frequency.value = 16000; this.outside.Q.value = 0.1
    this.outside.connect(this.ducker)
    this.inside = ac.createGain(); this.inside.connect(this.ducker)
    this.sfx = ac.createGain(); this.sfx.connect(this.master)
    this.send = ac.createGain()
    this.band = new Band(ac, tier, this.bank)
    this.build()
  }
  fade(v: number) { const g = this.master.gain, t = this.ac.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(v, t, v ? 0.12 : 0.025) }

  // ---- material ------------------------------------------------------------
  private buf(n: string) { return this.bank.peek(n)!.buf }
  /** Do something as soon as these sounds are there, unless the moment has passed by then. */
  when(names: string[], late: number, then: () => void) {
    const ready = () => names.every(n => this.bank.peek(n))
    if (ready()) { then(); return }
    const t = this.ac.currentTime
    void Promise.all(names.map(n => this.bank.get(n))).then(() => { if (ready() && this.ac.currentTime - t < late) then() })
  }
  /** One of several takes, never the same twice running; what is ready goes first. */
  take(name: string, n: number) {
    const was = this.last.get(name) ?? -1, all = Array.from({ length: n }, (_, i) => i), ready = all.filter(i => i !== was && this.bank.peek(`${name}#${i}`)), from = ready.length ? ready : all.filter(i => i !== was)
    const i = from[Math.floor(Math.random() * from.length)]
    this.last.set(name, i)
    this.bank.want(all.map(k => `${name}#${k}`).filter(k => k !== `${name}#${i}`), 0)
    return `${name}#${i}`
  }
  /** Slow random movement of a parameter. */
  wobble(p: AudioParam, amount: number, speed: number) {
    const s = this.ac.createBufferSource(), g = this.ac.createGain()
    s.buffer = this.buf('wander'); s.loop = true; s.playbackRate.value = speed * 0.02; g.gain.value = amount
    s.connect(g).connect(p); s.start(0, Math.random())
    return s
  }
  private loop(k: string, to: AudioNode, rate = 1) {
    const s = this.ac.createBufferSource()
    s.buffer = this.buf(k)
    s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(0, Math.random() * s.buffer.duration)
    return s
  }
  private build() {
    const ac = this.ac, lush = this.tier > 0
    const f = (type: BiquadFilterType, freq: number, q: number, to: AudioNode) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = freq; n.Q.value = q; n.connect(to); return n }
    const g = (v: number, to: AudioNode | AudioParam) => { const n = ac.createGain(); n.gain.value = v; n.connect(to as AudioNode); return n }
    const pan = (v: number, to: AudioNode) => { const n = ac.createStereoPanner(); n.pan.value = v; n.connect(to); return n }
    const L = (id: LayerId, dest: AudioNode, needs: string[], make: (to: GainNode, src: AudioScheduledSourceNode[]) => void) => { this.layers[id] = new Layer(this.bank, ac, dest, needs, to => { const src: AudioScheduledSourceNode[] = []; make(to, src); return src }) }
    const noises = ['pink', 'white', 'wander']

    L('sea', this.outside, noises, (to, s) => {
      for (const side of lush ? [-0.6, 0.6] : [0]) {
        const a = g(0.34, pan(side, to)), b = f('lowpass', 620, 0.2, a)
        s.push(this.loop('pink', b, rnd(0.8, 1)), this.wobble(a.gain, 0.16, 0.7), this.wobble(b.frequency, 240, 0.5))
      }
    })
    // Swell and foam, only where the sea is really heard.
    L('surf', this.outside, ['surf'], (to, s) => { s.push(this.loop('surf', g(0.5, to))) })
    L('wash', this.outside, noises, (to, s) => {
      // Bow wave far below: hiss that comes and goes.
      const a = g(0.13, to), b = f('bandpass', 1500, 0.35, a)
      s.push(this.loop('white', b), this.wobble(a.gain, 0.07, 2.2), this.wobble(b.frequency, 420, 1.1))
    })
    L('wind', this.outside, noises, (to, s) => {
      const a = g(0.4, to), b = f('bandpass', 330, 0.7, a)
      s.push(this.loop('pink', b, 1.1), this.wobble(a.gain, 0.24, 1.1), this.wobble(b.frequency, 130, 0.9))
      if (lush) for (const [q, p] of [[540, -0.4], [710, 0.45]]) {
        // Stays and aerials sing.
        const c = g(0.05, pan(p, to)), d = f('bandpass', q, 22, c)
        s.push(this.loop('pink', d), this.wobble(c.gain, 0.06, 1.3), this.wobble(d.frequency, q * 0.13, 0.8))
      }
    })
    L('engine', this.inside, noises, (to, s) => {
      // Two reciprocating engines at 75 rpm, a hair apart, felt more than heard.
      const deep = g(0.8, to), mid = g(0.1, to)
      s.push(this.loop('pink', f('lowpass', 88, 1.1, deep)), this.loop('pink', f('bandpass', 185, 1.3, mid), 1.2))
      this.turning.beat = []
      for (const [rate, d] of [[2.5, 0.38], [2.56, 0.28]]) {
        const o = ac.createOscillator(), a = g(d, deep.gain), b = g(d * 0.25, mid.gain)
        o.frequency.value = rate; o.connect(a); o.connect(b); o.start(); s.push(o); this.turning.beat.push([o, rate])
      }
    })
    // Cranks, valve gear and air pumps, near enough to count the turns.
    L('piston', this.inside, ['pistons'], (to, s) => { s.push((this.turning.piston = this.loop('pistons', to))) })
    L('pool', this.inside, ['pool'], (to, s) => { s.push(this.loop('pool', to)) })
    L('bustle', this.inside, ['bustle'], (to, s) => { s.push(this.loop('bustle', to)) })
    L('room', this.inside, ['pink'], (to, s) => { s.push(this.loop('pink', f('lowpass', 240, 0.3, g(0.16, to)), 0.8)) })
    L('crowd', this.inside, ['murmur'], (to, s) => {
      s.push(this.loop('murmur', g(0.3, to)))
      // A second table, other voices.
      if (lush) s.push(this.loop('murmur', g(0.15, to), 0.88))
    })
    L('fire', this.inside, ['furnace'], (to, s) => {
      s.push(this.loop('furnace', g(1, to)))
      // The next furnace along.
      if (lush) s.push(this.loop('furnace', f('lowpass', 420, 0.3, g(0.6, to)), 0.79))
    })
    L('steam', this.inside, noises, (to, s) => {
      const a = g(0.03, pan(0.3, to))
      s.push(this.loop('white', f('highpass', 3600, 0.4, a)), this.wobble(a.gain, 0.045, 1.6))
    })
    L('hum', this.inside, ['pink'], (to, s) => {
      // Motor generator behind the wall of the wireless cabin.
      const lp = f('lowpass', 480, 0.6, g(0.013, to))
      for (const [q, t] of [[99.4, 'sawtooth'], [298, 'triangle']] as const) { const o = ac.createOscillator(); o.type = t; o.frequency.value = q; o.connect(lp); o.start(); s.push(o) }
      s.push(this.loop('pink', f('bandpass', 1150, 5, g(0.05, to))))
    })
    L('flood', this.inside, [...noises, 'pool'], (to, s) => {
      const a = g(0.5, to), b = f('bandpass', 420, 0.4, a)
      s.push(this.loop('pink', b, 0.8), this.wobble(a.gain, 0.2, 3), this.wobble(b.frequency, 150, 2.4), this.loop('pool', g(1.6, to), 0.8))
    })
  }

  // ---- one-shots -------------------------------------------------------------
  /** Entry point for a sound at a ship-local position: distance, direction, walls between (unless the hull itself carries it). */
  place(o: { x?: number; y?: number; z?: number }, reach: number, hull = false, dry = false): AudioNode {
    const ac = this.ac, g = ac.createGain(), s = ac.createGain()
    let far = 0
    if (!dry) s.connect(this.send)
    if (o.x === undefined || o.z === undefined) { g.connect(this.sfx); s.gain.value = 1; g.connect(s); return g }
    const e = this.ear, dx = o.x - e.x, dy = (o.y ?? e.y) - e.y, dz = o.z - e.z, d = Math.hypot(dx, dy, dz), p = ac.createStereoPanner(), lp = ac.createBiquadFilter()
    far = d / reach
    const w = this.ctx?.world, there = w && o.y !== undefined ? w.zoneAt({ x: o.x, y: o.y, z: o.z }) : this.zone, wall = !!w && !hull && there !== this.zone && !(this.mood(there!).out >= 0.5 && this.mood(this.zone!).out >= 0.5)
    p.pan.value = d < 0.3 ? 0 : (0.8 * (dx * e.rx + dz * e.rz)) / Math.max(d, 1.5)
    lp.type = 'lowpass'; lp.Q.value = 0.2; lp.frequency.value = Math.max(300, (wall ? 900 : 15000) / (1 + far * 0.8))
    g.gain.value = (wall ? 0.45 : 1) / (1 + far * far * 0.6 + far * 0.4)
    s.gain.value = 1 + Math.min(2, far)
    g.connect(lp).connect(p).connect(this.sfx); p.connect(s)
    return g
  }
  shot(b: AudioBuffer, to: AudioNode, o: { when?: number; dur?: number; rate?: number; loop?: boolean; offset?: number } = {}) {
    if (this.shots > (this.tier ? 60 : 36)) return
    const s = this.ac.createBufferSource(), t = o.when ?? this.ac.currentTime
    s.buffer = b; s.loop = !!o.loop; s.playbackRate.value = o.rate ?? 1; s.connect(to)
    this.shots++
    s.onended = () => { this.shots--; s.disconnect() }
    s.start(t, o.offset ?? 0)
    if (o.dur) s.stop(t + o.dur)
  }
  /** Play a finished sound; if it is made later than `late` seconds from now the moment has passed. */
  sample(name: string, to: AudioNode, rate = 1, late = 1.2) { this.when([name], late, () => this.shot(this.buf(name), to, { rate })) }
  /** Push the ambience back for a moment. */
  duck(to: number, secs: number) { const g = this.ducker.gain, t = this.ac.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(to, t, 0.08); g.setTargetAtTime(1, t + secs, 1.2) }
  play(c: Cue, o: CueOpts = {}) { cue(this, c, o) }

  step(surface: string) {
    const kind = surface === 'metal' ? 'iron' : surface === 'stone' ? 'tile' : surface, name = 'step-' + (kind in STEPS ? kind : 'wood'), clip = this.bank.peek(name)
    // A step that comes late is a stumble.
    if (!clip) { this.bank.want([name], 2); return }
    const ac = this.ac, p = ac.createStereoPanner(), g = ac.createGain(), s = ac.createGain(), [level, wet] = STEPS[name.slice(5)]
    this.foot = -this.foot
    p.pan.value = this.foot * 0.09
    g.gain.value = level * (this.tier ? 1 : 1.25) * rnd(0.75, 1.05); s.gain.value = wet
    g.connect(p).connect(this.sfx); g.connect(s).connect(this.send)
    // Five takes lie one after the other.
    const n = 5, was = this.last.get(name) ?? 0, i = (was + 1 + Math.floor(Math.random() * (n - 1))) % n, len = clip.buf.duration / n, rate = rnd(0.94, 1.06)
    this.last.set(name, i)
    this.shot(clip.buf, g, { rate, offset: i * len, dur: (len - 0.005) / rate })
  }
  /** Morse key: the spark sounds as long as it is held down. */
  tone(on: boolean, o: CueOpts = {}) {
    this.held = on
    if (!on) { this.key?.(); this.key = null; return }
    if (this.key) return
    this.when(['spark'], 0.5, () => {
      if (!this.held || this.key) return
      const ac = this.ac, t = ac.currentTime, g = ac.createGain(), stop = sparkle(this, g, t)
      g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(0.25 * (o.volume ?? 1), t, 0.003); g.connect(this.place(o, 5))
      this.key = () => { const now = ac.currentTime; g.gain.cancelScheduledValues(now); g.gain.setTargetAtTime(0, now, 0.004); setTimeout(() => { stop(); g.disconnect() }, 120) }
    })
  }
  private held = false
  private key: (() => void) | null = null

  // ---- music -----------------------------------------------------------------
  music(m: Piece | null, o?: MusicOpts) {
    this.wish = { m, o }
    this.perform(m, o)
  }
  private perform(m: Piece | null, o?: MusicOpts) {
    const now = this.acts.find(a => !a.gone && a === this.act)
    if ((now?.piece ?? null) === m) return
    if (now) { if (now.piece === 'waltz') this.resume = now.at; now.stop() }
    // The last piece of the night follows the hymn.
    if (m === 'hymn') this.band.warm('elegy')
    this.act = m ? new Performance(this.band, m, this.master, o?.volume ?? 1, m === 'waltz' ? this.resume : 0) : null
    if (this.act) { this.acts.push(this.act); this.follow(this.act, o, true) }
  }
  private act: Performance | null = null
  /** Keep a band where it plays while the listener walks. */
  private follow(a: Performance, o?: MusicOpts, now = false) {
    const c = a.piece === 'waltz' && o?.x === undefined && this.zone ? TRIO[this.zone] : undefined
    const x = o?.x ?? c?.[0], y = o?.y ?? c?.[1] ?? this.ear.y, z = o?.z ?? c?.[2]
    let v = a.piece === 'waltz' ? 0.8 : 1, pan = 0
    if (x !== undefined && z !== undefined) {
      const e = this.ear, dx = x - e.x, dz = z - e.z, d = Math.hypot(dx, y - e.y, dz)
      v *= 1 / (1 + (d / 13) ** 1.6); pan = (0.65 * (dx * e.rx + dz * e.rz)) / Math.max(d, 2.5)
    }
    const t = this.ac.currentTime
    if (now) { a.place.gain.value = v; a.pan.pan.value = pan } else { a.place.gain.setTargetAtTime(v, t, 0.15); a.pan.pan.setTargetAtTime(pan, t, 0.12) }
  }

  // ---- every frame -------------------------------------------------------------
  update(dt: number, ctx: Ctx, auto: boolean) {
    this.ctx = ctx
    this.listen(ctx)
    this.tick -= dt
    const w = ctx.world, staged = !!ctx.player.camera
    const zone = staged ? (w.only?.length === 1 ? w.only[0] : w.zoneAt(this.ear)) : w.current, fresh = zone !== this.zone
    if (fresh) { this.enter(zone); this.tick = 0 }
    if (this.tick <= 0) { this.tick = 0.12; this.balance(ctx) }
    if (auto) this.perform(!ctx.player.frozen || this.act ? (TRIO[zone] ? 'waltz' : null) : null)
    else if (this.wish.m !== (this.act?.piece ?? null)) this.perform(this.wish.m, this.wish.o)
    for (const a of this.acts) a.update()
    if (this.acts.some(a => a.gone)) { this.acts = this.acts.filter(a => !a.gone); if (this.act?.gone) this.act = null }
    this.chance(dt, ctx)
    this.prepare(dt, auto)
  }
  /** While nothing happens: make what this place or the story will ask for. */
  private prepare(dt: number, auto: boolean) {
    if ((this.calm -= dt) > 0) return
    this.calm = 1
    if (!this.plan.length) {
      this.calm = 15
      if (!auto) this.plan = [...clips('creak'), ...clips('bell'), ...clips('impact'), ...clips('telegraph'), ...clips('splash'), ...clips('morse'), ...clips('rocket'), ...clips('snap'), ...clips('china')]
      else if (this.zone === 'stair' || this.tier > 1) { this.band.warm('waltz'); this.plan = [...clips('lift'), ...clips('paper'), ...clips('china')] }
      this.plan = this.plan.filter(n => !this.bank.peek(n))
      if (!auto && !this.plan.length && !this.ready) { this.ready = true; this.band.warm('hymn') }
      return
    }
    this.bank.want([this.plan.shift()!], 0)
  }
  private ready = false
  /** Ear in ship-local coordinates, taken from the camera so that it also fits staged views. */
  private listen(ctx: Ctx) {
    const c = ctx.camera.matrixWorld.elements, m = ctx.world.ship.matrixWorld.elements, e = this.ear
    const x = c[12] - m[12], y = c[13] - m[13], z = c[14] - m[14]
    e.x = x * m[0] + y * m[1] + z * m[2]; e.y = x * m[4] + y * m[5] + z * m[6]; e.z = x * m[8] + y * m[9] + z * m[10]
    e.rx = c[0] * m[0] + c[1] * m[1] + c[2] * m[2]; e.rz = c[0] * m[8] + c[1] * m[9] + c[2] * m[10]
  }
  private mood(z: ZoneId): Mood {
    if (MOOD[z]) return MOOD[z]
    const a = this.ctx?.world.annex
    return (a?.mood === 'work' && a.id.startsWith('hall') ? MORE.hold : MORE[a?.mood ?? 'hall']) ?? MORE.hall
  }
  private enter(z: ZoneId) {
    const t = this.ac.currentTime, m = this.mood(z)
    this.zone = z
    this.outside.frequency.cancelScheduledValues(t)
    this.outside.frequency.setTargetAtTime(m.open, t, 0.28)
    if (this.tier < 1) return
    for (const r of this.rooms.values()) if (!r.idle) { r.g.gain.setTargetAtTime(0, t, 0.35); r.idle = t + 4 }
    // Each length of reverberation exists once; the amount belongs to the room.
    const [s, bright, v] = m.verb, k = `verb:${(s * (this.tier > 1 ? 1 : 0.75)).toFixed(2)},${bright},0.012,${this.ac.sampleRate}`
    this.when([k], 60, () => {
      if (this.zone !== z) return
      const t = this.ac.currentTime
      let r = this.rooms.get(k)
      if (!r) {
        const c = this.ac.createConvolver(), g = this.ac.createGain()
        c.normalize = false
        c.buffer = this.buf(k)
        g.gain.value = 0; this.send.connect(c); c.connect(g).connect(this.sfx)
        this.rooms.set(k, (r = { c, g, idle: 0 }))
      }
      r.idle = 0
      r.g.gain.cancelScheduledValues(t); r.g.gain.setTargetAtTime(v, t, 0.3)
    })
  }
  private balance(ctx: Ctx) {
    const m = this.mood(this.zone!), l = this.layers, now = this.ac.currentTime
    const speed = Math.max(0, Math.min(1, ctx.sea.speed)), night = ctx.sky.time === 'night', power = Math.min(1, shared.uPower.value as number), list = Math.min(1, Math.max(0, (ctx.world.pose.trim - 0.01) / 0.12))
    // The Atlantic was dead calm that night: once the engines stop, there is almost nothing left.
    const calm = night ? 0.6 : 1
    const sea = (this.tier ? 1 : 1.4) * m.out * (0.12 + 0.26 * calm) * (0.7 + 0.3 * speed)
    l.sea.set(sea); l.surf.set(m.out < 0.5 ? 0 : sea); l.wash.set(m.out * 0.5 * speed); l.wind.set(m.out * (0.06 + 0.36 * speed))
    l.engine.set(m.engine * 0.34 * speed, 0.8)
    l.room.set((m.room ?? 0) * 0.5); l.hum.set((m.hum ?? 0) * power)
    l.crowd.set((m.crowd ?? 0) * 0.2 * power * (1 - list), 0.5)
    l.fire.set((m.fire ?? 0) * 0.42); l.steam.set((m.steam ?? 0) * 0.5)
    l.pool.set((m.pool ?? 0) * 0.28); l.bustle.set((m.bustle ?? 0) * 0.3 * (1 - list), 0.5)
    // The engines turn as fast as the ship goes; running down they grow duller and softer by themselves.
    l.piston.set(speed > 0.03 ? (m.piston ?? 0) * 0.5 * (0.5 + 0.5 * speed) : 0, 0.8)
    this.turning.piston?.playbackRate.setTargetAtTime(0.25 + 0.75 * speed, now, 0.6)
    for (const [o, f] of this.turning.beat) o.frequency.setTargetAtTime(f * (0.25 + 0.75 * speed), now, 0.6)
    l.flood.set(list * 0.16, 1.5)
    for (const [k, r] of this.rooms) if (r.idle && now > r.idle) { this.send.disconnect(r.c); r.c.disconnect(); r.g.disconnect(); this.rooms.delete(k) }
  }
  /** Small things that happen by themselves. */
  private chance(dt: number, ctx: Ctx) {
    const n = this.next, z = this.zone!, m = this.mood(z), ac = this.ac
    if (m.out >= 0.5 && ctx.sea.speed > 0.05 && (n.wave -= dt) < 0) {
      n.wave = rnd(3.5, 8)
      const g = ac.createGain(), p = ac.createStereoPanner()
      g.gain.value = rnd(0.1, 0.28) * (ctx.sky.time === 'night' ? 0.55 : 1); p.pan.value = rnd(-0.85, 0.85)
      g.connect(p).connect(this.outside)
      this.sample(this.take('wave', this.tier ? 3 : 2), g, rnd(0.72, 1.05), 4)
    }
    if ((n.small -= dt) < 0) {
      n.small = rnd(7, 19)
      const x = this.ear.x + rnd(-9, 9), y = this.ear.y, zz = this.ear.z + rnd(-6, 6), quiet = ctx.world.pose.trim > 0.02
      if (z === 'boiler') {
        n.small = rnd(3.5, 10)
        const u = Math.random(), at = { x, y, z: zz }
        if (u < 0.2) cue(this, 'valve', { ...at, volume: 0.35 }); else if (u < 0.3) cue(this, 'firedoor', { ...at, volume: 0.3 }); else if (!quiet) cue(this, 'coal', { ...at, volume: rnd(0.2, 0.4) })
      } else if (m.piston === 1) {
        n.small = rnd(6, 16)
        cue(this, Math.random() < 0.6 ? 'steamhiss' : 'valve', { x, y, z: zz, volume: rnd(0.12, 0.25) })
      } else if ((z === 'lounge' || z === 'stair' || m === MORE.hall || m === MORE.salon) && Math.random() < 0.5) cue(this, 'creak', { x, y: y + 2, z: zz, volume: rnd(0.05, 0.12) })
    }
    if (m.clink && ctx.world.pose.trim < 0.02 && (n.clink -= dt) < 0) { n.clink = rnd(2.5, 9) / m.clink; cue(this, 'china', { x: this.ear.x + rnd(-9, 9), y: this.ear.y, z: this.ear.z + rnd(-6, 6), volume: rnd(0.2, 0.5) }) }
    // Gulls keep the ship company by day.
    if (m.out >= 0.5 && ctx.sky.time !== 'night' && (n.gull -= dt) < 0) { n.gull = rnd(10, 32) * (ctx.sky.time === 'day' ? 1 : 2.5); cue(this, 'gull', { x: this.ear.x + rnd(-35, 35), y: this.ear.y + rnd(8, 20), z: this.ear.z + rnd(-30, 30), volume: rnd(0.25, 0.6) }) }
    // The hull complains more and more as the bow goes down.
    const strain = Math.min(1, ctx.world.pose.trim / 0.2)
    if (strain > 0.08 && (n.groan -= dt) < 0) { n.groan = rnd(5, 14) * (1.25 - strain); const v = rnd(0.15, 0.4) * (0.4 + strain); if (Math.random() < 0.6) { const g = ac.createGain(); g.gain.value = v; g.connect(this.place({}, 100, true)); this.sample(this.take('groan', 3), g, rnd(0.8, 1.15), 3) } else cue(this, 'creak', { volume: v }) }
  }
}
