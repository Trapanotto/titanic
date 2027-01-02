/**
 * Tools of the sound workshop: plain arithmetic on Float32Arrays, no Web Audio, so that it runs in a
 * worker. A Tape is a strip of silence on which things are struck, scraped, blown and dripped.
 */
const TAU = Math.PI * 2
let state = 1, w32 = 88675123
/** Every sound has its own seed: the ship sounds the same on every visit. */
export const seed = (name: string) => { state = 2166136261; for (let i = 0; i < name.length; i++) state = Math.imul(state ^ name.charCodeAt(i), 16777619); for (let i = 0; i < 8; i++) random(); w32 = state | 1 }
export function random() {
  state = (state + 0x6d2b79f5) | 0
  let t = Math.imul(state ^ (state >>> 15), 1 | state)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
export const rnd = (a: number, b: number) => a + random() * (b - a)
export const pick = <T>(l: readonly T[]) => l[Math.floor(random() * l.length)]
/** Noise needs speed, not quality. */
const white = () => { w32 ^= w32 << 13; w32 ^= w32 >>> 17; w32 ^= w32 << 5; return w32 * 8.0657e-10 }

/** A value that moves: constant, break points [second, value] or a function of the time since the start. */
export type Curve = number | readonly (readonly [number, number])[] | ((t: number) => number)
export const curve = (c: Curve): ((t: number) => number) => {
  if (typeof c === 'number') return () => c
  if (typeof c === 'function') return c
  return t => {
    if (t <= c[0][0]) return c[0][1]
    for (let i = 1; i < c.length; i++) if (t < c[i][0]) { const u = (t - c[i - 1][0]) / (c[i][0] - c[i - 1][0]); return c[i - 1][1] + (c[i][1] - c[i - 1][1]) * u }
    return c[c.length - 1][1]
  }
}
/** Slow random movement in -1..1 with about `speed` turns per second. */
export function drift(speed: number): (t: number) => number {
  const p = Array.from({ length: 64 }, () => rnd(-1, 1)), at = random() * 64
  return t => { const x = at + t * speed, i = Math.floor(x), u = x - i, k = u * u * (3 - 2 * u); return p[i & 63] * (1 - k) + p[(i + 1) & 63] * k }
}
/** Frequency, level, time in which it falls to 1/e. */
export type Mode = readonly [hz: number, level: number, decay: number]
export const scale = (m: readonly Mode[], f: number, level = 1, decay = 1): Mode[] => m.map(([a, b, c]) => [a * f, b * level, c * decay])
/** The same thing never sounds twice exactly alike. Real bodies have many more modes than one writes down: `more` weak neighbours each. */
export const vary = (m: readonly Mode[], f = 0.03, l = 0.35, more = 2): Mode[] => m.flatMap(([a, b, c]) => {
  const o: Mode[] = [[a * rnd(1 - f, 1 + f), b * rnd(1 - l, 1 + l), c * rnd(0.8, 1.2)]]
  for (let i = 0; i < more; i++) o.push([a * rnd(0.72, 1.42), b * rnd(0.25, 0.75), c * rnd(0.3, 0.75)])
  return o
})
/** A thick cloud of short modes: the crack of hard things meeting. */
export const crack = (lo: number, hi: number, n: number, level: number, decay: number): Mode[] => Array.from({ length: n }, () => { const u = random(); return [lo * (hi / lo) ** u, level * rnd(0.3, 1), decay * rnd(0.5, 1.5) * (1 - u * 0.6)] })

type Filter = 'lp' | 'bp' | 'hp'
interface Blow {
  f: Curve; type?: Filter; q?: number; a: Curve
  pink?: boolean
  /** Second pass through the same filter: steeper. */
  steep?: boolean
}
const BLOCK = 32

export class Tape {
  readonly r: number
  readonly d: Float32Array<ArrayBuffer>
  constructor(secs: number, rate = 32000) { this.r = rate; this.d = new Float32Array(Math.ceil(secs * rate - 1e-4)) }
  get secs() { return this.d.length / this.r }

  /** Noise through a moving filter. Levels are true: a = 1 gives an RMS of 1 whatever the filter does. */
  blow(at: number, dur: number, { f, type = 'bp', q = 0.7, a, pink, steep }: Blow) {
    const { d, r } = this, F = curve(f), A = curve(a), n0 = Math.max(0, Math.floor(at * r)), n1 = Math.min(d.length, Math.floor((at + dur) * r)), top = r * 0.47, k = 1 / q
    let s1 = 0, s2 = 0, s3 = 0, s4 = 0, p0 = 0, p1 = 0, p2 = 0, amp = A(0), a1 = 0, a2 = 0, a3 = 0, lev = 0
    for (let b = n0; b < n1; b += BLOCK) {
      const t = (b - n0) / r, fc = Math.max(15, Math.min(top, F(t))), g = Math.tan((Math.PI * fc) / r)
      a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2
      const wide = type === 'bp' ? (fc / q) * (steep ? 1.05 : 1.57) : type === 'lp' ? fc * 1.2 : r / 2 - fc * 0.9
      lev = pink ? 1 / Math.sqrt(Math.min(1, (type === 'bp' ? 1.3 / q : type === 'lp' ? Math.log(fc / 14) : Math.log(r / 2 / fc) + 0.1) / Math.log(r / 28))) : Math.sqrt(r / 2 / wide)
      const to = A(t + BLOCK / r), step = (to - amp) / BLOCK
      for (let i = b, e = Math.min(n1, b + BLOCK); i < e; i++) {
        let x = white()
        if (pink) { p0 = 0.99765 * p0 + x * 0.099; p1 = 0.963 * p1 + x * 0.2965; p2 = 0.57 * p2 + x * 1.0527; x = (p0 + p1 + p2 + x * 0.1848) * 0.72 }
        for (let pass = steep ? 2 : 1; pass; pass--) {
          const c1 = pass === 2 ? s3 : s1, c2 = pass === 2 ? s4 : s2, v3 = x - c2, v1 = a1 * c1 + a2 * v3, v2 = c2 + a2 * c1 + a3 * v3
          if (pass === 2) { s3 = 2 * v1 - c1; s4 = 2 * v2 - c2 } else { s1 = 2 * v1 - c1; s2 = 2 * v2 - c2 }
          x = type === 'lp' ? v2 : type === 'bp' ? v1 * k : x - k * v1 - v2
        }
        amp += step
        d[i] += x * lev * amp
      }
      amp = to
    }
    return this
  }
  /** Blow of a hammer on a resonating body. `soft` = contact time in ms: the longer, the duller. */
  hit(at: number, modes: readonly Mode[], level = 1, soft = 0.4) {
    const { d, r } = this, n0 = Math.floor(at * r), w = Math.max(1, Math.round((soft / 1000) * r)), push = new Float32Array(w)
    let sum = 0
    for (let i = 0; i < w; i++) sum += push[i] = Math.sin(((i + 0.5) / w) * Math.PI) * (1 + white() * 0.35)
    for (const [f, a, t] of modes) {
      if (f > r * 0.45) continue
      const th = (TAU * f) / r, m = Math.exp(-1 / (t * r)), c = 2 * m * Math.cos(th), mm = m * m, g = ((random() < 0.5 ? -a : a) * level * Math.sin(th)) / sum, end = Math.min(d.length, n0 + w + Math.floor(t * r * 7))
      let y1 = 0, y2 = 0
      for (let i = Math.max(0, n0), j = 0; i < end; i++, j++) { const y = c * y1 - mm * y2 + (j < w ? push[j] * g : 0); y2 = y1; y1 = y; d[i] += y }
    }
    return this
  }
  /** Everything written so far drives a resonating body; `dry` keeps some of the direct sound. */
  body(modes: readonly Mode[], dry = 0) {
    const { d, r } = this, x = d.slice()
    for (let i = 0; i < d.length; i++) d[i] *= dry
    for (const [f, a, t] of modes) {
      if (f > r * 0.45) continue
      const th = (TAU * f) / r, m = Math.exp(-1 / (t * r)), c = 2 * m * Math.cos(th), mm = m * m, g = a * Math.sin(th)
      let y1 = 0, y2 = 0
      for (let i = 0; i < d.length; i++) { const y = c * y1 - mm * y2 + x[i] * g; y2 = y1; y1 = y; d[i] += y }
    }
    return this
  }
  /** Air bubble (Minnaert): a short sine, its pitch rises as the bubble nears the surface. */
  bubble(at: number, f: number, a: number, rise = 0.1, len = 1) {
    const { d, r } = this, tau = len / (0.043 * f + 0.0014 * f ** 1.5), n0 = Math.floor(at * r), n = Math.floor(tau * 6 * r), up = Math.min(0.0025 * r, n / 4), k = Math.exp(-1 / (tau * r))
    let p = random() * TAU, e = a, w = (TAU * f) / r, dw = (w * rise) / (tau * r)
    for (let i = 0; i < n && n0 + i < d.length; i++) { p += w; w += dw; dw *= k; e *= k; d[n0 + i] += Math.sin(p) * e * (i < up ? i / up : 1) }
    return this
  }
  /** Many bubbles; `rate` per second may change, pitches are spread between lo and hi, small ones are more frequent. */
  bubbles(at: number, dur: number, rate: Curve, lo: number, hi: number, a: number) {
    const R = curve(rate)
    for (let t = 0; t < dur; ) {
      const n = R(t)
      if (n < 0.5) { t += 0.02; continue }
      t += -Math.log(1 - random()) / n
      const u = random() ** 0.75, f = lo * (hi / lo) ** u
      this.bubble(at + t, f, a * (1 - u * 0.75) * random() ** 1.6, rnd(0.02, 0.3), rnd(0.7, 1.5))
    }
    return this
  }
  /** Countless tiny cracks: paper, embers, grit, foam, coal. */
  grains(at: number, dur: number, rate: Curve, lo: number, hi: number, a: Curve, len = 1, wild = 2.5) {
    const { d, r } = this, R = curve(rate), A = curve(a)
    for (let t = 0; t < dur; ) {
      const n = R(t)
      if (n < 0.5) { t += 0.02; continue }
      t += -Math.log(1 - random()) / n
      const f = lo * (hi / lo) ** random(), n0 = Math.floor((at + t) * r), tau = (rnd(0.5, 1.6) * len * 1.5) / f, e = Math.exp(-1 / (tau * r)), th = (TAU * f) / r, c = 2 * e * Math.cos(th), g = A(t) * random() ** wild * 0.8
      let y1 = 0, y2 = 0
      for (let i = 0, m = Math.ceil(tau * r * 6); i < m && n0 + i < d.length; i++) { const y = c * y1 - e * e * y2 + (i < 3 ? g * (0.5 + white()) : 0) * Math.sin(th) * 1.5; y2 = y1; y1 = y; d[n0 + i] += y }
    }
    return this
  }
  /** Stick and slip: a train of small jerks with a wandering rate. Meant to be followed by body(). */
  slip(at: number, dur: number, rate: Curve, a: Curve, rough = 0.15, soft = 0.25) {
    const { d, r } = this, R = curve(rate), A = curve(a), w = Math.max(2, Math.round((soft / 1000) * r))
    for (let t = 0; t < dur; t += (1 + rnd(-rough, rough)) / Math.max(1, R(t))) {
      const g = A(t) * rnd(0.55, 1), n0 = Math.floor((at + t) * r)
      for (let i = 0; i < w && n0 + i < d.length; i++) d[n0 + i] += g * Math.sin((i / w) * TAU) * (1 + white() * 0.5)
    }
    return this
  }
  /**
   * Throat: a buzzing source through moving formants [Hz, level, Q]. Talk, bark, mew and gull.
   * `breath` mixes in noise, `growl` breaks up the regular vibration.
   */
  voice(at: number, dur: number, pitch: Curve, a: Curve, formants: readonly (readonly [Curve, number, number])[], breath = 0.08, growl = 0.01, tilt = 0.5) {
    const { d, r } = this, P = curve(pitch), A = curve(a), F = formants.map(([f, l, q]) => ({ f: curve(f), l, k: 1 / q, a1: 0, a2: 0, a3: 0, s1: 0, s2: 0 })), n0 = Math.floor(at * r), n = Math.min(d.length - n0, Math.floor(dur * r))
    let ph = random(), amp = 0, y = 0, kick = 1
    for (let b = 0; b < n; b += BLOCK) {
      const t = b / r, w = (P(t) * kick) / r, to = A(t), step = (to - amp) / BLOCK
      for (const q of F) { const g = Math.tan((Math.PI * Math.min(r * 0.45, q.f(t))) / r); q.a1 = 1 / (1 + g * (g + q.k)); q.a2 = g * q.a1; q.a3 = g * q.a2 }
      for (let i = b, e = Math.min(n, b + BLOCK); i < e; i++) {
        ph += w
        if (ph >= 1) { ph -= 1; kick = 1 + white() * growl }
        // Saw with rounded corner (polyBLEP), then the slope of a soft voice.
        let x = 2 * ph - 1
        if (ph < w) { const u = ph / w; x -= 2 * u - u * u - 1 } else if (ph > 1 - w) { const u = (ph - 1) / w; x -= u * u + 2 * u + 1 }
        y += (x + white() * breath * (0.3 + ph) * 4 - y) * tilt
        amp += step
        const v = y * amp
        let o = 0
        for (const q of F) { const v3 = v - q.s2, v1 = q.a1 * q.s1 + q.a2 * v3, v2 = q.s2 + q.a2 * q.s1 + q.a3 * v3; q.s1 = 2 * v1 - q.s1; q.s2 = 2 * v2 - q.s2; o += v1 * q.k * q.l }
        d[n0 + i] += o
      }
      amp = to
    }
    return this
  }
  /** Sum of sines with a common moving pitch. */
  tone(at: number, dur: number, pitch: Curve, a: Curve, parts: readonly (readonly [number, number])[]) {
    const { d, r } = this, P = curve(pitch), A = curve(a), n0 = Math.floor(at * r), n = Math.min(d.length - n0, Math.floor(dur * r)), ph = parts.map(() => random() * TAU)
    let amp = A(0), w = P(0)
    for (let b = 0; b < n; b += BLOCK) {
      const t = (b + BLOCK) / r, to = A(t), wt = P(t), da = (to - amp) / BLOCK, dw = (wt - w) / BLOCK
      for (let j = 0; j < parts.length; j++) {
        const [k, l] = parts[j]
        let p = ph[j], g = amp, v = w
        if (v * k < r * 0.45) for (let i = b, e = Math.min(n, b + BLOCK); i < e; i++) { g += da; v += dw; p += (TAU * v * k) / r; d[n0 + i] += Math.sin(p) * g * l }
        ph[j] = p % TAU
      }
      amp = to; w = wt
    }
    return this
  }
  add(o: Tape, at = 0, g: Curve = 1) { const G = curve(g), n = Math.floor(at * this.r); for (let i = 0; i < o.d.length && n + i < this.d.length; i += BLOCK) { const v = G(i / this.r); for (let j = i; j < i + BLOCK && j < o.d.length && n + j < this.d.length; j++) this.d[n + j] += o.d[j] * v } return this }
  gain(g: Curve) { const G = curve(g), { d, r } = this; let a = G(0); for (let i = 0; i < d.length; i += BLOCK) { const b = G((i + BLOCK) / r), s = (b - a) / BLOCK; for (let j = i; j < i + BLOCK && j < d.length; j++) { a += s; d[j] *= a } a = b } return this }
  /** One pole at a time; for taking off an edge or a rumble. */
  low(f: number) { const k = 1 - Math.exp((-TAU * f) / this.r), { d } = this; let y = 0; for (let i = 0; i < d.length; i++) d[i] = y += (d[i] - y) * k; return this }
  high(f: number) { const k = 1 - Math.exp((-TAU * f) / this.r), { d } = this; let y = 0; for (let i = 0; i < d.length; i++) { y += (d[i] - y) * k; d[i] -= y } return this }
  /** The space around the thing. Recordings are never dry; a few dense reflections take away the laboratory. */
  room(wet: number, secs: number, size = 1, dull = 4000) {
    const o = space([this], wet, secs, size, dull, 1)[0]
    this.d.set(o.d)
    return this
  }
  /** Bring the loudest point to `peak`; spikes above `knee` times the RMS are rounded first. */
  peak(peak: number, knee = 0) {
    const { d } = this
    if (knee) { let e = 0; for (const v of d) e += v * v; const k = knee * Math.sqrt(e / d.length); for (let i = 0; i < d.length; i++) { const x = Math.abs(d[i]); if (x > k) d[i] = Math.sign(d[i]) * k * (1 + Math.tanh(x / k - 1)) } }
    let m = 1e-9
    for (const v of d) { const x = Math.abs(v); if (x > m) m = x }
    for (let i = 0; i < d.length; i++) d[i] *= peak / m
    return this
  }
  /** No click at either end. */
  trim(start = 0.0005, end = 0.03) { const { d, r } = this, a = Math.ceil(start * r), z = Math.ceil(end * r), n = d.length; for (let i = 0; i < a; i++) d[i] *= i / a; for (let i = 0; i < z; i++) d[n - 1 - i] *= i / z; return this }
}

/** Small reverberator: eight delay lines feeding each other. Mono or stereo in, `out` channels out. */
export function space(inp: Tape[], wet: number, secs: number, size = 1, dull = 4000, out = 2, dry = 1): Tape[] {
  const r = inp[0].r, n = inp[0].d.length, len = [0.0071, 0.0113, 0.0149, 0.0191, 0.0233, 0.0283, 0.0331, 0.0397].map(t => Math.max(8, Math.round(t * size * r))), line = len.map(l => new Float32Array(l)), at = new Int32Array(8), low = new Float32Array(8), fb = len.map(l => 10 ** ((-3 * l) / r / secs)), k = 1 - Math.exp((-TAU * dull) / r)
  const res = Array.from({ length: out }, () => new Tape(n / r, r)), y = new Float32Array(8)
  for (let i = 0; i < n; i++) {
    let sum = 0
    for (let j = 0; j < 8; j++) { const v = line[j][at[j]]; low[j] += (v - low[j]) * k; y[j] = low[j] * fb[j]; sum += y[j] }
    sum *= 0.25
    for (let j = 0; j < 8; j++) { line[j][at[j]] = y[j] - sum + inp[j % inp.length].d[i] * (j & 2 ? -0.5 : 0.5); if (++at[j] === len[j]) at[j] = 0 }
    const a = y[0] - y[2] + y[4] - y[6], b = y[1] - y[3] + y[5] - y[7]
    if (out === 1) res[0].d[i] = inp[0].d[i] * dry + (a + b) * 0.5 * wet
    else { res[0].d[i] = inp[0].d[i] * dry + a * wet * 0.7; res[1].d[i] = inp[inp.length - 1].d[i] * dry + b * wet * 0.7 }
  }
  return res
}
/** Loop without a seam: what runs over the end is blended into the beginning. */
export function seamless(tapes: Tape[], fade: number, skip = 0): Tape[] {
  return tapes.map(t => {
    const f = Math.floor(fade * t.r), a = Math.floor(skip * t.r), n = t.d.length - f - a, o = new Tape(n / t.r, t.r)
    for (let i = 0; i < n; i++) o.d[i] = i < f ? t.d[a + i] * Math.sin((i / f) * TAU / 4) + t.d[a + n + i] * Math.cos((i / f) * TAU / 4) : t.d[a + i]
    return o
  })
}
/** Same factor for all channels: bring them to this RMS. */
export function level(tapes: Tape[], rms: number) {
  let e = 0, n = 0
  for (const t of tapes) { for (const v of t.d) e += v * v; n += t.d.length }
  const g = rms / Math.sqrt(e / n + 1e-12)
  for (const t of tapes) for (let i = 0; i < t.d.length; i++) t.d[i] *= g
  return tapes
}
/** Mono tapes into a stereo picture: [tape, at, pan -1..1, gain]. */
export function stage(secs: number, rate: number) {
  const l = new Tape(secs, rate), r = new Tape(secs, rate)
  return { l, r, put(t: Tape, at: number, pan: number, g = 1) { const a = ((pan + 1) * Math.PI) / 4; l.add(t, at, g * Math.cos(a)); r.add(t, at, g * Math.sin(a)) } }
}
