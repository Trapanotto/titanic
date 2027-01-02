/**
 * Instruments.
 *   piano   struck strings: inharmonic partials, hammer and striking point, two strings that drift
 *           apart (fast first decay, long singing rest), knock of the action, soundboard
 *   strings bowed: Helmholtz motion as a sum of partials that vibrato moves through the many
 *           narrow resonances of a wooden body, which is what makes a violin sound alive
 */
import { rnd, space, Tape, drift } from './synth-dsp.ts'
const TAU = Math.PI * 2
export const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

/** Gain of a wooden body over frequency: a few named resonances, then an ever denser field up to the bridge hill. */
function body(named: readonly (readonly [number, number, number])[], hill: number, dense: number) {
  const m: [number, number, number][] = named.map(([f, a, q]) => [f, a, q])
  for (let f = named[named.length - 1][0] * 1.15; f < 9000; f *= 1 + dense * rnd(0.6, 1.5)) m.push([f, rnd(0.45, 1) * (f < hill ? 0.8 + 1.2 * (f / hill) ** 1.5 : 2 * (hill / f) ** 1.8), rnd(8, 16)])
  const n = 1024, t = new Float32Array(n + 2)
  for (let i = 0; i <= n + 1; i++) {
    const f = 30 * 400 ** (i / n)
    let re = 0.1, im = 0
    m.forEach(([c, a, q], j) => { const x = f / c - c / f, d = 1 + q * q * x * x, s = j % 2 ? -1 : 1; re += (s * a) / d; im -= (s * a * q * x) / d })
    // A strong peak must not swallow its neighbours.
    t[i] = Math.hypot(re, im) ** 0.72
  }
  return (f: number) => { const x = Math.max(0, Math.min(n, (Math.log(f / 30) / 5.99146) * n)), i = Math.floor(x); return t[i] + (t[i + 1] - t[i]) * (x - i) }
}
const BODY = {
  violin: [[[275, 0.7, 8], [405, 0.5, 9], [462, 0.7, 10], [548, 0.9, 10], [700, 0.7, 10]], 2700],
  viola: [[[222, 0.7, 8], [345, 0.6, 9], [410, 0.8, 10], [480, 0.8, 10], [630, 0.7, 10]], 2300],
  cello: [[[98, 0.7, 7], [148, 0.6, 8], [184, 0.8, 9], [225, 0.8, 9], [310, 0.7, 9]], 1700],
} as const
export type Bow = 'violin' | 'cello' | 'tutti'

/** One bowed note with a sustain that repeats exactly: `loop` in samples. */
export function bowed(midi: number, kind: Bow, light: boolean): { tape: Tape; loop: [number, number] } {
  const rate = light ? 24000 : 32000, f0 = hz(midi), solo = kind !== 'tutti', wood = solo ? kind : midi < 52 ? 'cello' : midi < 64 ? 'viola' : 'violin'
  // Loop: whole number of periods, of vibrato swings and of every slow movement.
  const L = Math.round(f0 * 2.4) / f0, from = 1.7, n = Math.round((from + L) * rate), out = new Tape(from + L + 0.01, rate), d = out.d
  const players = solo ? 1 : light ? 3 : 5, B = 64
  const wave = (k: number) => { const p = [1, 2, 3, 5].map(q => [q * k, rnd(-0.5, 0.5), rnd(0, TAU)]); return (t: number) => p.reduce((s, [q, a, o]) => s + a * Math.sin((TAU * q * t) / L + o), 0) }
  for (let p = 0; p < players; p++) {
    const H = body(BODY[wood][0], BODY[wood][1], 0.055), f = Math.round(f0 * 2 ** (((solo ? 0 : rnd(-7, 7)) + 0) / 1200) * L) / L
    const top = Math.min(rate * 0.45, (solo ? 6500 : 4600) + f0 * 2), K = Math.min(light ? 34 : 56, Math.floor(top / f)), a = new Float64Array(K + 1), s = new Float64Array(K + 1), sign = Array.from({ length: K + 1 }, () => (rnd(0, 1) < 0.5 ? -1 : 1))
    const vr = Math.round((solo ? rnd(5.3, 5.8) : rnd(4.8, 6)) * L) / L, depth = solo ? (wood === 'cello' ? 13 : 16) : rnd(7, 12), vo = rnd(0, TAU), pitch = wave(1), hand = wave(1), edge = wave(2), lag = solo ? 0.004 : rnd(0, 0.06), vat = rnd(0.14, 0.26)
    let ph = 0
    for (let b = 0; b < n; b += B) {
      const t = (b + B) / rate, on = Math.max(0, t - lag), v = Math.min(1, Math.max(0, on - vat) / 0.4)
      // The bow catches the string slightly flat; the wrist is slower to start than the bow.
      const cents = depth * v * (Math.sin(TAU * vr * t + vo) + 0.12 * Math.sin(2 * TAU * vr * t)) + 2.2 * pitch(t) - 16 * Math.exp(-on / 0.03), fi = f * 2 ** (cents / 1200), w = fi / rate
      const bow = (1 - Math.exp(-on / (solo ? 0.035 : 0.07))) * (1 + 0.1 * hand(t) + 0.03 * v * Math.sin(TAU * vr * t + vo + 1)), press = 0.55 + 0.45 * Math.min(1, on / 0.16) + 0.1 * edge(t)
      for (let k = 1; k <= K; k++) { const x = fi * k, g = (bow * sign[k] * H(x) * Math.exp(-x / (7800 * press))) / k ** 0.85; s[k] = (g * Math.sin(Math.min(1, (K + 1 - k) / 6) * 1.5708) - a[k]) / B }
      for (let i = b, e = Math.min(n, b + B); i < e; i++) {
        ph += w; if (ph >= 1) ph -= 1
        // Clenshaw: the whole sum of sines for the price of one sine.
        const q = TAU * ph, c = 2 * Math.cos(q)
        let b1 = 0, b2 = 0
        for (let k = K; k > 0; k--) { const y = (a[k] += s[k]) + c * b1 - b2; b2 = b1; b1 = y }
        d[i] += b1 * Math.sin(q)
      }
    }
  }
  let e = 0
  const l1 = Math.round((from + L) * rate), l0 = l1 - Math.round(L * rate)
  for (let i = l0; i < l1; i++) e += d[i] * d[i]
  const g = 0.1 / Math.sqrt(e / (l1 - l0))
  for (let i = 0; i < d.length; i++) d[i] *= g
  // Rosin: breath of the bow, strongest when it bites.
  const c = wood === 'cello' ? 1300 : wood === 'viola' ? 1900 : 2500, hiss = new Tape(out.secs, rate), h = drift(6), many = Math.sqrt(players) * 0.7
  hiss.blow(0, 9, { f: c, q: 0.7, a: t => many * (0.0045 + 0.016 * Math.exp(-t / 0.045)) * (1 + 0.3 * h(t)) * Math.min(1, t / 0.01) }).blow(0, 9, { f: c * 2.1, q: 1.2, a: t => many * (0.0018 + 0.006 * Math.exp(-t / 0.05)) * Math.min(1, t / 0.01) })
  const x = Math.floor(0.25 * rate)
  for (let i = 0; i < x; i++) { const u = i / x, z = l1 - x + i; hiss.d[z] = hiss.d[z] * Math.cos((u * TAU) / 4) + hiss.d[l0 - x + i] * Math.sin((u * TAU) / 4) }
  out.add(hiss)
  // A little wood-panelled room belongs to the instrument, even where live reverb is too costly.
  const o = space([out], solo ? 0.3 : 0.4, 0.55, 0.9, 3800, 1)[0], t = new Tape((l1 + 2) / rate, rate)
  t.d.set(o.d.subarray(0, l1))
  // Interpolation reads one sample past the end.
  t.d[l1] = t.d[l0]; t.d[l1 + 1] = t.d[l0 + 1]
  return { tape: t, loop: [l0 / rate, l1 / rate] }
}

/** One note of a salon grand. */
export function piano(midi: number, secs = 3.4): Tape {
  const r = 32000, f0 = hz(midi), t = new Tape(secs, r), { d } = t, B = 0.00011 * 2 ** (Math.max(0, midi - 42) / 7.5) + (midi < 42 ? 0.00006 : 0), x = (midi - 60) / 12
  const board = body([[62, 0.7, 5], [98, 1, 7], [144, 0.9, 8], [205, 0.9, 8], [290, 0.8, 9]], 900, 0.09), hammer = 900 + 620 * 2 ** (x * 0.6), rise = 0.0042 * 2 ** (-x * 0.5)
  const K = Math.min(44, Math.floor(7500 / f0) + 2), strings = midi < 45 ? 2 : 3, spread = [0, rnd(0.35, 0.7), -rnd(0.3, 0.8)]
  for (let k = 1; k <= K; k++) {
    const f = k * f0 * Math.sqrt(1 + B * k * k)
    if (f > r * 0.44) break
    // Struck at an eighth of its length: every eighth partial is missing. Felt softens the top.
    const a = (Math.abs(Math.sin((k * Math.PI) / 8.2)) + 0.05) * Math.exp(-((f / hammer) ** 0.95)) * (0.5 + 0.6 * Math.min(2, board(f))) * k ** -0.25
    const fast = (0.95 * 2 ** (-x * 0.55)) / (1 + (f / 1500) ** 1.15)
    for (let j = 0; j < strings; j++) {
      const w = (TAU * f * 2 ** (spread[j] / 1200)) / r, c = Math.cos(w), s = Math.sin(w), ph = rnd(-0.4, 0.4), slow = j === 2
      const g = a * (j === 0 ? 1 : j === 1 ? 0.6 : 0.24), q = Math.exp(-1 / (fast * (slow ? 3.6 : j ? 1.25 : 1) * r)), n = Math.min(d.length, Math.floor(fast * (slow ? 3.6 : 1.25) * 8 * r))
      let u = Math.sin(ph) * g, v = Math.cos(ph) * g
      for (let i = 0; i < n; i++) { d[i] += u; const y = (u * c + v * s) * q; v = (v * c - u * s) * q; u = y }
    }
  }
  const up = Math.ceil(rise * r)
  for (let i = 0; i < up; i++) d[i] *= 0.5 - 0.5 * Math.cos((i / up) * Math.PI)
  let m = 0
  for (const v of d) m = Math.max(m, Math.abs(v))
  // Key bed and hammer shank.
  t.hit(0.0005, [[88, 1, 0.05], [131, 0.8, 0.04], [212, 0.7, 0.03], [345, 0.5, 0.02], [620, 0.3, 0.012], [1350, 0.16, 0.006]], m * 0.16, 2.2).blow(0, 0.03, { f: 1900, q: 0.6, a: [[0, 0], [0.002, m * 0.05], [0.025, 0]] })
  return t.room(0.14, 0.7, 1.2, 3000).peak(0.32).trim(0.0004, 0.5)
}
