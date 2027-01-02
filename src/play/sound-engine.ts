/**
 * Mixer and ambience.
 *
 *   layers ─ outside bus (muffled indoors) ─┐
 *   layers ─ inside bus ────────────────────┼─ duck ─ master ─ compressor ─ soft clip ─ out
 *   cues, steps ─ place() ── send ─ reverb ─┘
 *
 * Everything loops from a few short noise buffers; silent layers are stopped.
 */
import type { Ctx, ZoneId } from '../core/world.ts'
import { shared } from '../core/materials.ts'
import type { Cue, CueOpts, MusicOpts, Piece } from './sound.ts'
import { crackle, drift, impulse, murmur, noise, rnd, seamless } from './sound-synth.ts'
import { cue, struck } from './sound-cues.ts'
import { Band, Performance } from './sound-music.ts'

type Kind = 'white' | 'pink' | 'brown'
type LayerId = 'sea' | 'surf' | 'wash' | 'wind' | 'engine' | 'room' | 'crowd' | 'fire' | 'steam' | 'hum' | 'flood'
interface Mood {
  /** Corner frequency of everything outside, and how much of it gets in. */
  open: number; out: number
  engine: number; room?: number; crowd?: number; fire?: number; steam?: number; hum?: number
  /** Reverb: seconds, brightness, amount. */
  verb: [number, number, number]
}
const MOOD: Record<ZoneId, Mood> = {
  deck: { open: 16000, out: 1, engine: 0.32, verb: [0.5, 0.25, 0.05] },
  stair: { open: 620, out: 0.3, engine: 0.42, room: 0.5, crowd: 0.1, verb: [1.7, 0.42, 0.2] },
  lounge: { open: 420, out: 0.2, engine: 0.42, room: 0.45, crowd: 0.55, verb: [0.9, 0.3, 0.13] },
  dining: { open: 260, out: 0.16, engine: 0.75, room: 0.55, crowd: 1, verb: [1.2, 0.34, 0.15] },
  radio: { open: 700, out: 0.24, engine: 0.36, room: 0.3, hum: 1, verb: [0.4, 0.4, 0.1] },
  bridge: { open: 1900, out: 0.5, engine: 0.3, room: 0.25, verb: [0.5, 0.45, 0.1] },
  boiler: { open: 110, out: 0.1, engine: 1.5, room: 0.5, fire: 1, steam: 1, verb: [2.5, 0.5, 0.24] },
}
/** Places behind doors name one of these. */
const MORE: Record<string, Mood> = {
  hall: { open: 240, out: 0.08, engine: 0.6, room: 0.4, verb: [0.8, 0.35, 0.12] },
  salon: { open: 420, out: 0.18, engine: 0.45, room: 0.45, crowd: 0.45, verb: [0.9, 0.3, 0.13] },
  work: { open: 200, out: 0.08, engine: 0.9, room: 0.6, hum: 0.4, verb: [1.1, 0.5, 0.18] },
  water: { open: 200, out: 0.1, engine: 0.7, room: 0.5, verb: [2.6, 0.6, 0.3] },
  engine: { open: 110, out: 0.08, engine: 1.6, room: 0.6, steam: 0.7, hum: 0.5, verb: [2.6, 0.5, 0.24] },
  veranda: { open: 1700, out: 0.5, engine: 0.35, room: 0.3, crowd: 0.3, verb: [0.5, 0.45, 0.1] },
}
/** Where the trio plays: a corner of the lounge, the piano on the after wall of the saloon. */
const TRIO: Partial<Record<ZoneId, [number, number, number]>> = { lounge: [19.4, 16.4, 7.2], dining: [-20.2, 8.2, 0] }

class Layer {
  readonly g: GainNode
  private stopAt = Infinity
  private live: (() => void) | null = null
  private last = 0
  private ac: BaseAudioContext
  private make: (to: GainNode) => AudioScheduledSourceNode[]
  constructor(ac: BaseAudioContext, dest: AudioNode, make: (to: GainNode) => AudioScheduledSourceNode[]) {
    this.ac = ac; this.make = make
    this.g = ac.createGain(); this.g.gain.value = 0; this.g.connect(dest)
  }
  set(v: number, tau = 0.35) {
    const now = this.ac.currentTime
    if (v > 0.002 && !this.live) {
      const hub = this.ac.createGain(), src = this.make(hub)
      hub.connect(this.g)
      this.live = () => { for (const s of src) s.stop(); hub.disconnect() }
    }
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
  private ducker: GainNode
  private outside: BiquadFilterNode
  private inside: GainNode
  private sfx: GainNode
  private send: GainNode
  private rooms = new Map<string, { c: ConvolverNode; g: GainNode; idle: number }>()
  private layers = {} as Record<LayerId, Layer>
  private files = new Map<string, Promise<AudioBuffer | null>>()
  private bufs = new Map<string, AudioBuffer>()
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
  private next = { wave: 1.5, small: 8, groan: 6 }
  private warm: string[] = ['bell', 'impact', 'creak', 'whistle', 'splash']
  private warmAt = 14
  private fetcher: (n: string) => Promise<ArrayBuffer>

  constructor(ac: BaseAudioContext, tier: number, fetcher?: (n: string) => Promise<ArrayBuffer>) {
    this.ac = ac; this.tier = tier
    this.fetcher = fetcher ?? (async n => {
      const r = await fetch(new URL(`audio/${n}.mp3`, document.baseURI))
      if (!r.ok) throw new Error(n)
      return r.arrayBuffer()
    })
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
    this.band = new Band(ac, tier, n => this.file(n))
    this.build()
  }
  fade(v: number) { const g = this.master.gain, t = this.ac.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(v, t, v ? 0.12 : 0.025) }

  // ---- material ------------------------------------------------------------
  made(name: string, make: () => AudioBuffer) { let b = this.bufs.get(name); if (!b) this.bufs.set(name, (b = make())); return b }
  noise(k: Kind) { return this.made(k, () => noise(this.ac, k, k === 'white' ? 2.3 : 5.3, k === 'white' ? this.ac.sampleRate : 24000)) }
  /** Recording, fetched when first needed. A failed download may be tried again later. */
  file(n: string) {
    let p = this.files.get(n)
    if (!p) {
      p = this.fetcher(n).then(a => this.ac.decodeAudioData(a)).catch(() => { setTimeout(() => this.files.delete(n), 15000); return null })
      this.files.set(n, p)
    }
    return p
  }
  /** Slow random movement of a parameter. */
  wobble(p: AudioParam, amount: number, speed: number) {
    const s = this.ac.createBufferSource(), g = this.ac.createGain()
    s.buffer = this.made('drift', () => drift(this.ac)); s.loop = true; s.playbackRate.value = speed * 0.02; g.gain.value = amount
    s.connect(g).connect(p); s.start(0, Math.random())
    return s
  }
  private loop(k: Kind | AudioBuffer, to: AudioNode, rate = 1) {
    const s = this.ac.createBufferSource()
    s.buffer = typeof k === 'string' ? this.noise(k) : k
    s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(0, Math.random() * s.buffer.duration)
    return s
  }
  private build() {
    const ac = this.ac, lush = this.tier > 0
    const f = (type: BiquadFilterType, freq: number, q: number, to: AudioNode) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = freq; n.Q.value = q; n.connect(to); return n }
    const g = (v: number, to: AudioNode | AudioParam) => { const n = ac.createGain(); n.gain.value = v; n.connect(to as AudioNode); return n }
    const pan = (v: number, to: AudioNode) => { const n = ac.createStereoPanner(); n.pan.value = v; n.connect(to); return n }
    /** Recording joins a running layer once it has arrived. */
    const later = (name: string, to: GainNode, src: AudioScheduledSourceNode[], rates: [number, number][], vol: number, seam: number) => {
      let over = false
      const s0 = ac.createConstantSource(), stop = s0.stop.bind(s0)
      s0.start(); s0.stop = () => { over = true; stop() }
      src.push(s0)
      void this.file(name).then(b => {
        if (!b || over) return
        const l = this.made(name + '~', () => seamless(ac, b, seam, 0.06, b.duration - 0.06)), fade = g(0, to)
        fade.gain.setTargetAtTime(vol, ac.currentTime, 1)
        for (const [r, p] of rates) src.push(this.loop(l, pan(p, fade), r))
      })
    }
    const L = (id: LayerId, dest: AudioNode, make: (to: GainNode, src: AudioScheduledSourceNode[]) => void) => { this.layers[id] = new Layer(ac, dest, to => { const src: AudioScheduledSourceNode[] = []; make(to, src); return src }) }

    L('sea', this.outside, (to, s) => {
      for (const side of lush ? [-0.6, 0.6] : [0]) {
        const a = g(0.34, pan(side, to)), b = f('lowpass', 620, 0.2, a)
        s.push(this.loop('pink', b, rnd(0.8, 1)), this.wobble(a.gain, 0.16, 0.7), this.wobble(b.frequency, 240, 0.5))
      }
    })
    // Recorded water, only where the sea is really heard.
    L('surf', this.outside, (to, s) => { if (lush) later('ocean3', to, s, [[0.86, -0.7], [1, 0.7]], 1.5, 0.8) })
    L('wash', this.outside, (to, s) => {
      // Bow wave far below: hiss that comes and goes.
      const a = g(0.13, to), b = f('bandpass', 1500, 0.35, a)
      s.push(this.loop('white', b), this.wobble(a.gain, 0.07, 2.2), this.wobble(b.frequency, 420, 1.1))
    })
    L('wind', this.outside, (to, s) => {
      const a = g(0.4, to), b = f('bandpass', 330, 0.7, a)
      s.push(this.loop('pink', b, 1.1), this.wobble(a.gain, 0.24, 1.1), this.wobble(b.frequency, 130, 0.9))
      if (lush) for (const [q, p] of [[540, -0.4], [710, 0.45]]) {
        // Stays and aerials sing.
        const c = g(0.05, pan(p, to)), d = f('bandpass', q, 22, c)
        s.push(this.loop('pink', d), this.wobble(c.gain, 0.06, 1.3), this.wobble(d.frequency, q * 0.13, 0.8))
      }
    })
    L('engine', this.inside, (to, s) => {
      // Two reciprocating engines at 75 rpm, a hair apart, felt more than heard.
      const deep = g(0.5, to), mid = g(0.16, to)
      s.push(this.loop('brown', f('lowpass', 88, 1.1, deep)), this.loop('brown', f('bandpass', 185, 1.3, mid), 1.2))
      for (const [rate, d] of [[2.5, 0.24], [2.56, 0.18]]) {
        const o = ac.createOscillator(), a = g(d, deep.gain), b = g(d * 0.4, mid.gain)
        o.frequency.value = rate; o.connect(a); o.connect(b); o.start(); s.push(o)
      }
    })
    L('room', this.inside, (to, s) => { s.push(this.loop('pink', f('lowpass', 240, 0.3, g(0.16, to)), 0.8)) })
    L('crowd', this.inside, (to, s) => {
      let over = false
      const s0 = ac.createConstantSource(), stop = s0.stop.bind(s0)
      s0.start(); s0.stop = () => { over = true; stop() }
      s.push(s0)
      void (this.talk ??= murmur(ac, this.tier)).then(b => {
        if (over) return
        const a = g(0, to)
        a.gain.setTargetAtTime(0.3, ac.currentTime, 1.2)
        s.push(this.loop(b, a, 1))
        // A second table, other voices.
        if (lush) s.push(this.loop(b, g(0.5, a), 0.88))
      }).catch(() => {})
    })
    L('fire', this.inside, (to, s) => {
      const a = g(0.75, to), b = f('lowpass', 330, 0.6, a), c = g(0.2, to), d = f('bandpass', 720, 0.6, c)
      s.push(this.loop('brown', b), this.wobble(a.gain, 0.28, 5), this.wobble(b.frequency, 110, 3), this.loop('pink', d), this.wobble(c.gain, 0.12, 7))
      s.push(this.loop(this.made('crackle', () => crackle(ac)), g(0.32, to)))
      if (lush) later('engine', to, s, [[1, 0]], 0.3, 1.2)
    })
    L('steam', this.inside, (to, s) => {
      const a = g(0.03, pan(0.3, to))
      s.push(this.loop('white', f('highpass', 3600, 0.4, a)), this.wobble(a.gain, 0.045, 1.6))
    })
    L('hum', this.inside, (to, s) => {
      // Motor generator behind the wall of the wireless cabin.
      const lp = f('lowpass', 480, 0.6, g(0.013, to))
      for (const [q, t] of [[99.4, 'sawtooth'], [298, 'triangle']] as const) { const o = ac.createOscillator(); o.type = t; o.frequency.value = q; o.connect(lp); o.start(); s.push(o) }
      s.push(this.loop('pink', f('bandpass', 1150, 5, g(0.05, to))))
    })
    L('flood', this.inside, (to, s) => {
      const a = g(0.5, to), b = f('bandpass', 420, 0.4, a)
      s.push(this.loop('brown', b, 1.3), this.wobble(a.gain, 0.2, 3), this.wobble(b.frequency, 150, 2.4))
    })
  }
  private talk: Promise<AudioBuffer> | null = null

  // ---- one-shots -------------------------------------------------------------
  /** Entry point for a sound at a ship-local position: distance, direction, walls between (unless the hull itself carries it). */
  place(o: { x?: number; y?: number; z?: number }, reach: number, hull = false): AudioNode {
    const ac = this.ac, g = ac.createGain(), s = ac.createGain()
    let far = 0
    s.connect(this.send)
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
  /** Play a recording; if it arrives later than `late` seconds the moment has passed. */
  sample(name: string, to: AudioNode, rate = 1, late = 1.2) {
    const t = this.ac.currentTime
    void this.file(name).then(b => { if (b && this.ac.currentTime - t < late) this.shot(b, to, { rate }) })
  }
  /** Push the ambience back for a moment. */
  duck(to: number, secs: number) { const g = this.ducker.gain, t = this.ac.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(to, t, 0.08); g.setTargetAtTime(1, t + secs, 1.2) }
  play(c: Cue, o: CueOpts = {}) { cue(this, c, o) }

  step(surface: string) {
    const ac = this.ac, t = ac.currentTime + 0.003, p = ac.createStereoPanner(), lp = ac.createBiquadFilter(), g = ac.createGain(), s = ac.createGain()
    const soft = surface === 'carpet', metal = surface === 'metal', tile = surface === 'tile'
    this.foot = -this.foot
    p.pan.value = this.foot * 0.09
    lp.type = 'lowpass'; lp.Q.value = metal ? 1 : 0.4; lp.frequency.value = (soft ? 420 : metal ? 2600 : tile ? 6500 : 2300) * rnd(0.85, 1.15)
    g.gain.value = (soft ? 1.5 : metal ? 1.5 : tile ? 2.1 : 2.5) * (this.tier ? 1 : 1.3) * rnd(0.75, 1.05)
    s.gain.value = soft ? 0.3 : 1.2
    lp.connect(g).connect(p).connect(this.sfx); g.connect(s).connect(this.send)
    this.sample('step' + (1 + Math.floor(Math.random() * 4)), lp, (soft ? 0.82 : tile ? 1.3 : metal ? 1.05 : 0.95) * rnd(0.93, 1.07), 0.15)
    const add = (b: AudioBuffer, v: number, rate: number, f?: BiquadFilterNode, dur?: number, when = t) => {
      const a = ac.createGain()
      a.gain.setValueAtTime(v, when); if (dur) a.gain.setTargetAtTime(0, when, dur / 4)
      if (f) { f.connect(a); this.shot(b, f, { when, rate, dur, offset: Math.random() }) } else this.shot(b, a, { when, rate, dur })
      a.connect(p); a.connect(s)
    }
    const flt = (type: BiquadFilterType, f: number, q: number) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n }
    if (metal) add(struck(this, 'plate'), rnd(0.07, 0.12), rnd(0.85, 1.2))
    else if (soft) add(this.noise('pink'), 0.09, 1, flt('bandpass', rnd(500, 750), 0.6), 0.11)
    else if (tile) add(this.noise('white'), 0.12, 1, flt('bandpass', rnd(2300, 3100), 1.2), 0.035)
    // Grit under the sole on the planks.
    else add(this.noise('white'), 0.035, 1, flt('bandpass', rnd(1700, 2600), 0.7), 0.07, t + 0.02)
  }

  // ---- music -----------------------------------------------------------------
  music(m: Piece | null, o?: MusicOpts) {
    this.wish = { m, o }
    this.perform(m, o)
  }
  private perform(m: Piece | null, o?: MusicOpts) {
    const now = this.acts.find(a => !a.gone && a === this.act)
    if ((now?.piece ?? null) === m) return
    if (now) { if (now.piece === 'waltz') this.resume = now.at; now.stop() }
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
    // The story will need these: fetch them one by one while nothing happens.
    if (!auto && this.warm.length && (this.warmAt -= dt) < 0) { this.warmAt = 3; void this.file(this.warm.shift()!) }
  }
  /** Ear in ship-local coordinates, taken from the camera so that it also fits staged views. */
  private listen(ctx: Ctx) {
    const c = ctx.camera.matrixWorld.elements, m = ctx.world.ship.matrixWorld.elements, e = this.ear
    const x = c[12] - m[12], y = c[13] - m[13], z = c[14] - m[14]
    e.x = x * m[0] + y * m[1] + z * m[2]; e.y = x * m[4] + y * m[5] + z * m[6]; e.z = x * m[8] + y * m[9] + z * m[10]
    e.rx = c[0] * m[0] + c[1] * m[1] + c[2] * m[2]; e.rz = c[0] * m[8] + c[1] * m[9] + c[2] * m[10]
  }
  private mood(z: ZoneId): Mood { return MOOD[z] ?? MORE[this.ctx?.world.annex?.mood ?? 'hall'] ?? MORE.hall }
  private enter(z: ZoneId) {
    const t = this.ac.currentTime, m = this.mood(z)
    this.zone = z
    this.outside.frequency.cancelScheduledValues(t)
    this.outside.frequency.setTargetAtTime(m.open, t, 0.28)
    if (this.tier < 1) return
    for (const r of this.rooms.values()) if (!r.idle) { r.g.gain.setTargetAtTime(0, t, 0.35); r.idle = t + 4 }
    const [s, bright, v] = m.verb, k = `${s}`
    let r = this.rooms.get(k)
    if (!r) {
      const c = this.ac.createConvolver(), g = this.ac.createGain()
      c.normalize = false
      c.buffer = this.made('verb' + k, () => impulse(this.ac, s * (this.tier > 1 ? 1 : 0.75), bright))
      g.gain.value = 0; this.send.connect(c); c.connect(g).connect(this.sfx)
      this.rooms.set(k, (r = { c, g, idle: 0 }))
    }
    r.idle = 0
    r.g.gain.cancelScheduledValues(t); r.g.gain.setTargetAtTime(v, t, 0.3)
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
    l.flood.set(list * 0.16, 1.5)
    for (const [k, r] of this.rooms) if (r.idle && now > r.idle) { this.send.disconnect(r.c); r.c.disconnect(); r.g.disconnect(); this.rooms.delete(k) }
  }
  /** Small things that happen by themselves. */
  private chance(dt: number, ctx: Ctx) {
    const n = this.next, z = this.zone!, m = this.mood(z), ac = this.ac
    if (m.out >= 0.5 && ctx.sea.speed > 0.05 && (n.wave -= dt) < 0) {
      n.wave = rnd(3.5, 8)
      const g = ac.createGain(), p = ac.createStereoPanner()
      g.gain.value = rnd(0.12, 0.34) * (ctx.sky.time === 'night' ? 0.55 : 1); p.pan.value = rnd(-0.85, 0.85)
      g.connect(p).connect(this.outside)
      this.sample('wave1', g, rnd(0.62, 1.02), 4)
    }
    if ((n.small -= dt) < 0) {
      n.small = rnd(7, 19)
      const x = this.ear.x + rnd(-9, 9), y = this.ear.y, zz = this.ear.z + rnd(-6, 6), quiet = ctx.world.pose.trim > 0.02
      if (z === 'dining' && !quiet) { cue(this, 'china', { x, y, z: zz, volume: rnd(0.2, 0.5) }); n.small = rnd(2.5, 9) }
      else if (z === 'boiler') {
        const at = this.place({ x, y, z: zz }, 9), g = ac.createGain()
        n.small = rnd(3, 9)
        if (Math.random() < 0.3) cue(this, 'valve', { x, y, z: zz, volume: 0.35 })
        else { g.gain.value = rnd(0.12, 0.3); g.connect(at); this.shot(struck(this, 'shovel'), g, { rate: rnd(0.7, 1.1) }); this.shot(this.noise('pink'), g, { when: ac.currentTime + 0.12, dur: 0.35, offset: Math.random() }) }
      } else if ((z === 'lounge' || z === 'stair') && Math.random() < 0.5) cue(this, 'creak', { x, y: y + 2, z: zz, volume: rnd(0.05, 0.12) })
    }
    // The hull complains more and more as the bow goes down.
    const strain = Math.min(1, ctx.world.pose.trim / 0.2)
    if (strain > 0.08 && (n.groan -= dt) < 0) { n.groan = rnd(5, 14) * (1.25 - strain); cue(this, 'creak', { volume: rnd(0.15, 0.4) * (0.4 + strain) }) }
  }
}
