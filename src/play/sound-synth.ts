/** Buffers made by code: noise, room impulses, struck metal, bowed strings and the murmur of a saloon. */
export type AC = BaseAudioContext
const TAU = Math.PI * 2
export const rnd = (a: number, b: number) => a + Math.random() * (b - a)
export const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

/** Loop without a seam: the end is blended into the beginning. */
export function seamless(ac: AC, b: AudioBuffer, fade: number, from = 0, to = b.duration) {
  const r = b.sampleRate, f = Math.floor(fade * r), a = Math.floor(from * r), n = Math.floor((to - from) * r) - f
  const o = ac.createBuffer(b.numberOfChannels, n, r)
  for (let c = 0; c < b.numberOfChannels; c++) {
    const s = b.getChannelData(c), d = o.getChannelData(c)
    for (let i = 0; i < n; i++) d[i] = i < f ? s[a + i] * Math.sin((i / f) * TAU / 4) + s[a + n + i] * Math.cos((i / f) * TAU / 4) : s[a + i]
  }
  return o
}
/** Coloured noise at -14 dB RMS. */
export function noise(ac: AC, kind: 'white' | 'pink' | 'brown', secs: number, rate = ac.sampleRate) {
  const n = Math.floor((secs + 0.1) * rate), b = ac.createBuffer(1, n, rate), d = b.getChannelData(0)
  let a = 0, e = 0, f = 0
  for (let i = 0; i < n; i++) {
    const w = Math.random() * 2 - 1
    if (kind === 'white') d[i] = w * 0.5
    else if (kind === 'brown') { a = a * 0.985 + w * 0.09; d[i] = a }
    else { a = 0.99765 * a + w * 0.099; e = 0.963 * e + w * 0.2965; f = 0.57 * f + w * 1.0527; d[i] = (a + e + f + w * 0.1848) * 0.12 }
  }
  let q = 0
  for (let i = 0; i < n; i++) q += d[i] * d[i]
  const g = 0.2 / Math.sqrt(q / n)
  for (let i = 0; i < n; i++) d[i] *= g
  return seamless(ac, b, 0.1)
}
/** Slow random curve in -1..1; played at a crawl it moves gains and filters. */
export function drift(ac: AC) {
  const n = 8192, b = ac.createBuffer(1, n, 8000), d = b.getChannelData(0), k = 64, p = Array.from({ length: n / k }, () => rnd(-1, 1))
  for (let i = 0; i < n; i++) { const j = Math.floor(i / k), t = (1 - Math.cos(((i % k) / k) * Math.PI)) / 2; d[i] = p[j] * (1 - t) + p[(j + 1) % p.length] * t }
  return b
}
/** Single pops: glowing coal. */
export function crackle(ac: AC) {
  const r = 24000, n = r * 4, b = ac.createBuffer(1, n, r), d = b.getChannelData(0)
  for (let k = 0; k < 46; k++) {
    const at = Math.floor(Math.random() * (n - 900)), a = rnd(0.1, 1) ** 2.5, l = rnd(0.002, 0.012) * r, w = rnd(0.1, 0.7)
    let y = 0
    for (let i = 0; i < 900; i++) { y += (rnd(-1, 1) - y) * w; d[at + i] += y * a * Math.exp(-i / l) }
  }
  return b
}
/** Room response: a few early reflections, then a tail that darkens. */
export function impulse(ac: AC, secs: number, bright: number, pre = 0.012, channels = 2, rate = ac.sampleRate) {
  const n = Math.floor(secs * rate), b = ac.createBuffer(channels, n, rate), p = Math.floor(pre * rate)
  let e = 0
  for (let c = 0; c < channels; c++) {
    const d = b.getChannelData(c)
    let y = 0
    for (let i = p; i < n; i++) {
      const t = i / n
      y += (Math.random() * 2 - 1 - y) * (bright * (1 - t) ** 1.5 + 0.03)
      d[i] = y * Math.exp(-6.2 * t) * Math.min(1, (i - p) / (0.02 * rate)) * (1 - t)
    }
    for (let k = 0; k < 7; k++) d[Math.floor(p * rnd(1, 4.5))] += rnd(-1, 1) * 0.32 / (k * 0.4 + 1)
    for (let i = 0; i < n; i++) e += d[i] * d[i]
  }
  const g = 1 / Math.sqrt(e / channels)
  for (let c = 0; c < channels; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] *= g }
  return b
}
/** Struck body: partials [Hz, level, decay s] and the click of the hammer. */
export function modal(ac: AC, secs: number, parts: readonly (readonly [number, number, number])[], click = 0.2) {
  const r = ac.sampleRate, n = Math.floor(secs * r), b = ac.createBuffer(1, n, r), d = b.getChannelData(0)
  for (const [f, a, t] of parts) {
    // Rotating phasor instead of one sine per sample.
    const w = (TAU * f) / r, c = Math.cos(w), s = Math.sin(w), k = Math.exp(-1 / (t * r)), ph = Math.random() * TAU
    let x = Math.cos(ph) * a, y = Math.sin(ph) * a
    for (let i = 0; i < n; i++) { d[i] += y; const q = (x * c - y * s) * k; y = (x * s + y * c) * k; x = q }
  }
  let y = 0, m = 0
  const up = 0.0008 * r, off = n * 0.8
  for (let i = 0; i < n; i++) {
    if (i < 0.03 * r) { y += (rnd(-1, 1) - y) * 0.5; d[i] += y * click * Math.exp(-i / (0.004 * r)) }
    d[i] *= Math.min(1, i / up) * (i > off ? 1 - (i - off) / (n - off) : 1)
    m = Math.max(m, Math.abs(d[i]))
  }
  for (let i = 0; i < n; i++) d[i] *= 0.7 / m
  return b
}
/** Discharges of the rotary spark gap: a rough, musical note. */
export function spark(ac: AC) {
  const r = ac.sampleRate, n = r, b = ac.createBuffer(1, n, r), d = b.getChannelData(0), f = 420
  for (let k = 0; k < f; k++) {
    const at = Math.floor(((k + rnd(-0.03, 0.03)) / f) * n), a = rnd(0.6, 1)
    for (let i = 0; i < 70; i++) d[(at + i + n) % n] += (i < 2 ? 1 : rnd(-0.6, 0.6)) * a * Math.exp(-i / 13)
  }
  return b
}
const offline = (ch: number, secs: number, rate: number) => {
  const n = Math.ceil(secs * rate)
  return new OfflineAudioContext(ch, n, rate)
}

export type Bow = 'violin' | 'cello' | 'tutti'
/** Peaks of the instrument body: [Hz, dB, Q]. */
const BODY = {
  violin: [[285, 4, 2.2], [470, 5, 2.4], [820, -4, 1.4], [1250, 3, 1.6], [2600, 4, 1.1]],
  viola: [[220, 4, 2], [380, 4, 2.2], [700, -3, 1.4], [1100, 2, 1.6], [2100, 3, 1.1]],
  cello: [[100, 3, 1.8], [190, 5, 2], [370, 3, 2], [640, -4, 1.4], [1400, 2, 1.2]],
} as const
export const LOOP = [2, 4.4] as const
/**
 * One bowed note, rendered ahead of time off the main thread. Playing music then costs one buffer
 * source per note on any device. Vibrato moves the partials through the body peaks, which is what
 * makes strings sound alive; every player has his own tuning, vibrato and unsteady hand.
 */
export async function bowed(ac: AC, midi: number, kind: Bow, tier: number) {
  const rate = tier ? 32000 : 24000, len = 4.6, o = offline(1, len, rate), f = hz(midi)
  const body = BODY[kind === 'violin' ? 'violin' : kind === 'cello' ? 'cello' : midi < 55 ? 'cello' : midi < 67 ? 'viola' : 'violin']
  const solo = kind !== 'tutti', players = solo ? 2 : tier ? 5 : 3
  const mix = o.createGain(), lp = o.createBiquadFilter(), hp = o.createBiquadFilter()
  const top = Math.min(rate * 0.42, (solo ? 2000 : 1300) + f * (solo ? 3.6 : 2.7))
  lp.type = 'lowpass'; lp.Q.value = 0.3; lp.frequency.setValueAtTime(top * 0.35, 0); lp.frequency.setTargetAtTime(top, 0.02, 0.11)
  hp.type = 'highpass'; hp.frequency.value = f * 0.6
  const hand = drift(o)
  const wander = (p: AudioParam, amount: number, speed: number) => {
    const s = o.createBufferSource(), g = o.createGain()
    s.buffer = hand; s.loop = true; s.playbackRate.value = speed; g.gain.value = amount
    s.connect(g).connect(p); s.start(0, Math.random())
  }
  for (let i = 0; i < players; i++) {
    const osc = o.createOscillator(), g = o.createGain(), vib = o.createOscillator(), depth = o.createGain()
    osc.type = 'sawtooth'; osc.frequency.value = f
    osc.detune.value = i === 0 && solo ? 0 : rnd(-1, 1) * (solo ? 4 : 8)
    // The bow catches the string slightly flat.
    vib.frequency.value = rnd(4.9, 5.9); depth.gain.setValueAtTime(0, 0)
    depth.gain.setTargetAtTime(solo ? rnd(11, 15) : rnd(7, 12), rnd(0.12, 0.3), 0.28)
    vib.connect(depth).connect(osc.detune); vib.start(rnd(0, 0.15))
    wander(osc.detune, solo ? 3 : 5, rnd(0.03, 0.06))
    const a = solo && i ? 0.35 : 1, at = solo ? 0 : rnd(0, 0.05)
    g.gain.setValueAtTime(0, 0); g.gain.setTargetAtTime(a, at, solo ? 0.05 : 0.09)
    wander(g.gain, 0.13 * a, rnd(0.05, 0.1))
    osc.connect(g).connect(mix); osc.start()
  }
  // Rosin: breath of the bow, strongest at the start of the stroke.
  const w = o.createBufferSource(), bp = o.createBiquadFilter(), wg = o.createGain()
  w.buffer = noise(o, 'white', 1); w.loop = true
  bp.type = 'bandpass'; bp.frequency.value = Math.min(5200, 900 + f * 3); bp.Q.value = 0.8
  wg.gain.setValueAtTime(0, 0); wg.gain.linearRampToValueAtTime(0.16, 0.03); wg.gain.setTargetAtTime(0.045 * Math.sqrt(players), 0.05, 0.09)
  w.connect(bp).connect(wg).connect(mix); w.start()
  let n: AudioNode = mix.connect(hp)
  for (const [q, db, Q] of body) { const p = o.createBiquadFilter(); p.type = 'peaking'; p.frequency.value = q; p.gain.value = db; p.Q.value = Q; n = n.connect(p) }
  n = n.connect(lp)
  // A little wood-panelled room belongs to the instrument, even where live reverb is too costly.
  const dry = o.createGain(), wet = o.createGain(), room = o.createConvolver()
  room.normalize = false; room.buffer = impulse(o, 0.55, 0.4, 0.009, 1)
  dry.gain.value = 0.85; wet.gain.value = 0.42
  n.connect(dry).connect(o.destination); n.connect(room).connect(wet).connect(o.destination)
  const raw = await o.startRendering(), d = raw.getChannelData(0)
  let e = 0, y = 0
  // Players beat against each other; level the slow swings (forward and back, so without delay) but keep the shimmer.
  const env = new Float32Array(d.length), c = 1 - Math.exp(-1 / (0.07 * rate))
  for (let i = 0; i < d.length; i++) env[i] = y += (d[i] * d[i] - y) * c
  y = env[d.length - rate]
  for (let i = d.length - 1; i >= 0; i--) env[i] = y += (env[i] - y) * c
  let mean = 0
  for (let i = rate; i < rate * 4; i++) mean += env[i] / (rate * 3)
  for (let i = 0; i < d.length; i++) d[i] *= 1 + (Math.min(2.2, (mean / (env[i] + mean * 0.02)) ** 0.38) - 1) * Math.min(1, i / (0.3 * rate))
  for (let i = rate; i < rate * 4; i++) e += d[i] * d[i]
  const k = 0.1 / Math.sqrt(e / (rate * 3))
  // Sustain loop: blend the stretch before the loop start into its end.
  const [l0, l1] = LOOP, x = Math.floor(0.7 * rate), a = Math.floor(l0 * rate), z = Math.floor(l1 * rate)
  for (let i = 0; i < x; i++) { const t = i / x; d[z - x + i] = d[z - x + i] * Math.cos((t * TAU) / 4) + d[a - x + i] * Math.sin((t * TAU) / 4) }
  const out = ac.createBuffer(1, z, rate), t = out.getChannelData(0)
  for (let i = 0; i < z; i++) t[i] = d[i] * k
  return out
}

/** Many people talking at the far end of a carpeted room: rhythm and melody of speech, no words. */
export async function murmur(ac: AC, tier: number) {
  const rate = 24000, len = tier ? 15 : 11, o = offline(2, len, rate), sum = o.createGain(), hiss = noise(o, 'white', 1)
  const lp = o.createBiquadFilter(), room = o.createConvolver(), dry = o.createGain()
  lp.type = 'lowpass'; lp.frequency.value = 1700; lp.Q.value = 0.2
  room.normalize = false; room.buffer = impulse(o, 1.1, 0.35, 0.02); dry.gain.value = 0.3
  sum.connect(lp); lp.connect(dry).connect(o.destination); lp.connect(room).connect(o.destination)
  for (let v = 0; v < (tier ? 11 : 6); v++) {
    const woman = v % 2 === 1, f0 = woman ? rnd(170, 235) : rnd(92, 135), osc = o.createOscillator(), g = o.createGain(), pan = o.createStereoPanner()
    const f1 = o.createBiquadFilter(), f2 = o.createBiquadFilter(), g2 = o.createGain(), s = o.createBufferSource(), sg = o.createGain(), sf = o.createBiquadFilter()
    osc.type = 'sawtooth'; osc.frequency.value = f0; g.gain.value = 0; sg.gain.value = 0; g2.gain.value = 0.5
    f1.type = f2.type = sf.type = 'bandpass'; f1.Q.value = 4; f2.Q.value = 7; sf.frequency.value = 2600
    s.buffer = hiss; s.loop = true
    pan.pan.value = rnd(-0.9, 0.9)
    osc.connect(g); g.connect(f1).connect(pan); g.connect(f2).connect(g2).connect(pan); s.connect(sf).connect(sg).connect(pan); pan.connect(sum)
    osc.start(); s.start()
    const loud = rnd(0.3, 1)
    let t = rnd(0, 2)
    while (t < len - 0.4) {
      const words = Math.floor(rnd(5, 17)), rise = Math.random() < 0.25
      for (let i = 0; i < words && t < len - 0.3; i++) {
        const d = rnd(0.11, 0.26), u = i / words, a = loud * rnd(0.45, 1) * (1 - u * 0.4)
        osc.frequency.setTargetAtTime(f0 * (1.16 - 0.26 * u + rnd(-0.07, 0.09) + (rise && u > 0.8 ? 0.35 : 0)), t, 0.05)
        const k = woman ? 1.16 : 1
        f1.frequency.setTargetAtTime(rnd(300, 760) * k, t, 0.03); f2.frequency.setTargetAtTime(rnd(850, 2100) * k, t, 0.035)
        g.gain.setTargetAtTime(a, t, 0.022); g.gain.setTargetAtTime(a * 0.08, t + d * 0.68, 0.03)
        if (Math.random() < 0.3) { sg.gain.setTargetAtTime(a * 0.12, t - 0.04 > 0 ? t - 0.04 : 0, 0.012); sg.gain.setTargetAtTime(0, t + 0.03, 0.015) }
        t += d
      }
      g.gain.setTargetAtTime(0, t, 0.05)
      t += rnd(0.4, 2.8)
    }
  }
  const r = await o.startRendering()
  let e = 0
  const d = r.getChannelData(0)
  for (let i = 0; i < d.length; i++) e += d[i] * d[i]
  const k = 0.1 / Math.sqrt(e / d.length)
  for (let c = 0; c < 2; c++) { const x = r.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] *= k }
  return seamless(ac, r, 1.6)
}
