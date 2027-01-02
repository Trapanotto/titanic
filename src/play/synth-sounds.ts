/**
 * Recipes: how every sound aboard is made. Each returns finished tapes (one or two channels).
 * Names with '#' exist in several takes; the engine picks one, so that nothing repeats like a machine.
 */
import { crack, drift, level, pick, rnd, scale, seamless, space, stage, Tape, vary, type Curve, type Mode } from './synth-dsp.ts'

// ---- materials: modes of things that are struck -----------------------------------
const WOOD: Mode[] = [[96, 1, 0.05], [168, 0.9, 0.036], [262, 0.85, 0.026], [395, 0.8, 0.019], [610, 0.55, 0.012], [980, 0.38, 0.008], [1650, 0.26, 0.005], [2700, 0.16, 0.0035], [4300, 0.09, 0.002]]
const IRON: Mode[] = [[118, 1, 0.16], [205, 0.8, 0.2], [334, 0.75, 0.22], [521, 0.6, 0.2], [846, 0.5, 0.16], [1290, 0.38, 0.13], [2080, 0.3, 0.09], [3170, 0.2, 0.06], [4710, 0.12, 0.035]]
const LATCH: Mode[] = [[1130, 0.5, 0.018], [1870, 0.7, 0.022], [2760, 0.8, 0.018], [4150, 0.5, 0.012], [6300, 0.3, 0.007]]
const CHINA: Mode[] = [[1, 0.8, 0.055], [1.52, 0.6, 0.04], [2.31, 0.9, 0.034], [3.37, 0.7, 0.024], [4.62, 0.5, 0.017], [6.05, 0.35, 0.011]]
const SILVER: Mode[] = [[1, 0.7, 0.07], [2.71, 1, 0.065], [5.15, 0.7, 0.04], [8.1, 0.4, 0.02]]
const COAL: Mode[] = [[1, 1, 0.006], [1.7, 0.8, 0.005], [2.9, 0.5, 0.003], [4.3, 0.3, 0.002]]
const BLADE: Mode[] = [[415, 0.5, 0.11], [742, 0.8, 0.13], [1405, 1, 0.14], [2640, 0.7, 0.1], [3985, 0.45, 0.06], [5900, 0.25, 0.035]]
const LINK: Mode[] = [[1, 0.8, 0.03], [1.83, 1, 0.035], [2.95, 0.8, 0.025], [4.4, 0.5, 0.015]]
const HULL: Mode[] = [[47, 1, 0.3], [71, 0.9, 0.26], [113, 0.8, 0.2], [176, 0.7, 0.16], [271, 0.55, 0.13], [402, 0.4, 0.09], [655, 0.25, 0.06], [1100, 0.12, 0.035]]
const PANEL: Mode[] = [[142, 0.6, 0.016], [238, 1, 0.014], [405, 0.8, 0.01], [630, 0.7, 0.007], [985, 0.8, 0.005], [1510, 0.8, 0.0035], [2180, 0.9, 0.0026], [3240, 0.6, 0.0018], [4900, 0.4, 0.0012], [7400, 0.2, 0.0008]]

const mono = (t: Tape) => [t]
/** A bow wave, a gust, a swell: in, hold, out. */
const hump = (up: number, hold: number, down: number, a = 1): [number, number][] => [[0, 0], [up * 0.5, a * 0.35], [up, a], [up + hold, a * 0.8], [up + hold + down * 0.4, a * 0.25], [up + hold + down, 0]]
const pulse = (a: number, t: number, up = 0.003): [number, number][] => [[0, 0], [up, a], [up + t * 0.3, a * 0.35], [up + t, 0]]

// ---- steps: five takes in a row, 0.42 s each -----------------------------------------
export const STEP = 0.42
function steps(one: (t: Tape, at: number, take: number) => void, rate: number, peak: number, wet = 0, secs = 0.2) {
  const t = new Tape(STEP * 5, rate)
  for (let i = 0; i < 5; i++) {
    const s = new Tape(STEP, rate)
    one(s, 0.004, i)
    if (wet) s.room(wet, secs, 0.5, 3000)
    t.add(s.peak(peak * rnd(0.82, 1), 7).trim(0.001, 0.06), i * STEP)
  }
  return mono(t)
}
const roll = () => rnd(0.07, 0.1)

/** A large bronze bell: hum, prime, tierce, quint, nominal; every mode split in two, which makes it live. */
function bell() {
  const t = new Tape(5.4, 32000), f = 724, m: Mode[] = []
  for (const [k, a, s] of [[0.5, 0.16, 1.7], [1, 0.5, 1.1], [1.194, 0.42, 0.85], [1.507, 0.25, 0.5], [2, 0.8, 0.62], [2.52, 0.45, 0.4], [2.66, 0.5, 0.36], [3.01, 1.1, 0.34], [4.16, 1.5, 0.27], [4.31, 0.8, 0.22], [5.42, 1, 0.16], [6.79, 0.55, 0.085], [8.2, 0.42, 0.055], [9.9, 0.32, 0.035], [12.3, 0.2, 0.022]]) m.push([f * k * 0.9991, a * 0.62, s], [f * k * 1.0011, a * 0.38, s * 0.86])
  t.hit(0.002, m, 0.5, 0.13).hit(0.002, crack(1500, 11000, 40, 0.12, 0.03), 1, 0.08)
  return mono(t.room(0.12, 1.2, 1.6, 5000).peak(0.72, 12).trim(0.0003, 0.6))
}
/** Three steam chimes on one pipe. The pressure builds first: pitch and brightness rise, then water clears. */
function whistle() {
  const secs = 6.4, t = new Tape(secs, 32000), off = 4.45
  for (const [f, a] of [[233.1, 1], [293.7, 0.85], [349.2, 0.75]]) {
    const w = drift(3), v = drift(9), late = rnd(0, 0.06)
    const p: Curve = s => f * (1 - 0.13 * Math.exp(-(s + 0.02) / 0.085) - (s > off - 0.2 ? Math.min(0.1, (s - off + 0.2) * 0.16) : 0)) * (1 + w(s) * 0.0022)
    const e: Curve = s => Math.min(1, Math.max(0, s - late) / 0.3) * (0.9 + 0.1 * v(s)) * (s > off ? Math.exp(-(s - off) / 0.13) : 1)
    // A stopped pipe: odd harmonics dominate, the even ones come from overblowing.
    t.tone(0.05, secs - 0.1, p, s => e(s) * 0.2 * a, [[1, 1], [2, 0.3], [3, 0.5], [4, 0.12]])
    t.tone(0.05, secs - 0.1, p, s => e(s) ** 2 * 0.2 * a * (0.8 + 0.3 * v(s + 9)), [[5, 0.24], [6, 0.06], [7, 0.13], [9, 0.07], [11, 0.04]])
    for (const k of [1, 3]) t.blow(0.03, secs - 0.1, { f: f * k, q: 14, a: s => e(s) * 0.022 * a })
  }
  const g = drift(7), jet = (s: number) => Math.min(1, s / 0.05) * (s > off ? Math.exp(-(s - off) / 0.3) : 1) * (0.8 + 0.25 * g(s))
  t.blow(0, secs, { f: [[0, 900], [0.2, 2300], [off, 2600], [secs, 1400]], q: 0.5, a: s => jet(s) * (0.045 + 0.1 * Math.exp(-s / 0.14)) })
  // Water thrown out of the cold pipe.
  t.grains(0.02, 0.7, [[0, 900], [0.7, 30]], 700, 5000, 0.07)
  const o = space([t], 0.3, 2.6, 2.4, 2600, 1)[0]
  return mono(o.peak(0.5).trim(0.01, 0.5))
}
/** Ice along the plates: a jolt, a ragged grinding that travels aft, plates that give, glasses that ring. */
function impact() {
  const secs = 13.5, r = 24000, { l, r: right, put } = stage(secs, r), a1 = drift(2.2), a2 = drift(0.9), a3 = drift(11)
  const env = (s: number) => (s < 0.25 ? s / 0.25 : s < 2.6 ? 1 : Math.exp(-(s - 2.6) / 3.1)) * Math.min(1, (secs - s) / 2)
  for (const pan of [-0.7, 0.7]) {
    put(new Tape(secs, r).blow(0, secs, { type: 'lp', f: 92, q: 1.1, pink: true, steep: true, a: s => env(s) * (0.12 + 0.05 * a2(s + (pan > 0 ? 3 : 0))) }), 0, pan)
    put(new Tape(secs, r).blow(0, secs, { f: s => 230 + 60 * a1(s), q: 0.9, pink: true, a: s => env(s) * Math.max(0.01, 0.1 + 0.07 * a1(s) + 0.04 * a3(s)) }), 0, pan)
  }
  // Grinding: thousands of slips drive the hull plates; twice, one a little later and further aft.
  for (const [at, pan, g] of [[0.15, -0.35, 1], [1.4, 0.4, 0.7]]) {
    const b1 = drift(3.5), b2 = drift(1.1)
    put(new Tape(8.5, r).slip(0, 8, s => 46 + 26 * b2(s) + 14 * b1(s), s => Math.min(1, s / 0.3) * Math.exp(-s / 2.8) * Math.max(0.15, 0.55 + 0.5 * b1(s)), 0.4, 0.7).grains(0, 7, s => 650 * Math.exp(-s / 2.5), 500, 3800, s => 0.8 * Math.max(0, 0.5 + 0.6 * b1(s)) * Math.exp(-s / 3), 1.5).body([...vary(HULL), ...vary(scale(HULL, 2.37, 0.7, 0.4)), ...vary(scale(HULL, 5.1, 0.35, 0.2))], 0.12).peak(0.6 * g, 6), at, pan)
  }
  const jolt = new Tape(2, r).hit(0.02, scale(HULL, 0.72, 1, 1.5), 1, 9).hit(0.13, scale(HULL, 0.9), 0.5, 6).peak(0.5)
  put(jolt, 0.02, 0)
  for (let i = 0; i < 9; i++) put(new Tape(1.2, r).hit(0, vary(scale(IRON, rnd(0.4, 0.75), 1, 1.4), 0.08), 1, rnd(1.5, 4)).peak(rnd(0.05, 0.15)), 0.4 + i * rnd(0.5, 0.75), rnd(-0.6, 0.6))
  for (let i = 0; i < 16; i++) put(new Tape(0.5, r).hit(0, vary(scale(CHINA, rnd(1500, 3100))), 1, 0.2).peak(rnd(0.006, 0.02)), 0.3 + rnd(0, 1) ** 1.4 * 5, rnd(-0.9, 0.9))
  const o = space([l, right], 0.3, 2.2, 2.2, 900, 2)
  return level(o.map(t => t.trim(0.003, 1.2)), 0.085)
}
/** Wood or steel under load: single cracks that close up into a groan. */
function creak(wood: boolean) {
  const secs = wood ? rnd(1.5, 2.3) : rnd(2.6, 4), t = new Tape(secs + (wood ? 0.3 : 1.2), 24000), w = drift(3), lo = wood ? rnd(7, 13) : rnd(9, 16), hi = wood ? rnd(48, 84) : rnd(34, 62), turn = rnd(0.3, 0.6), back = rnd(0.25, 0.8)
  const rate: Curve = s => { const u = s / secs; return (u < turn ? lo + (hi - lo) * (u / turn) ** 1.8 : hi * (1 - back * ((u - turn) / (1 - turn)) ** 1.4)) * (1 + 0.14 * w(s)) }
  t.slip(0.02, secs, rate, s => Math.sin(Math.PI * Math.min(1, s / secs) ** 0.7) ** 0.6 * (0.6 + 0.4 * w(s + 5)), 0.09, wood ? 0.35 : 0.8)
  const k = rnd(0.85, 1.2)
  t.body(wood ? [...vary(scale(PANEL, 0.9 * k), 0.05, 0.3, 3), ...vary(scale(PANEL, 0.62 * k, 0.5), 0.05, 0.3, 2)] : [...vary(scale(HULL, 1.5 * k)), ...vary(scale(HULL, 3.6 * k, 0.5, 0.6))], 0.14)
  t.room(wood ? 0.3 : 0.55, wood ? 0.5 : 2.4, wood ? 1 : 2.3, wood ? 3500 : 1500)
  return mono(t.peak(0.5, 6).trim(0.005, wood ? 0.1 : 0.7))
}
function door(take: number) {
  const t = new Tape(1.15, 32000), shut = [0.27, 0.34, 0.3][take], k = [1, 1.18, 0.88][take]
  t.hit(0.012, [...vary(LATCH), ...crack(700, 9000, 24, 0.5, 0.005)], 0.3, 0.12).hit(0.045, vary(scale(LATCH, 0.8)), 0.42, 0.2).hit(0.05, vary(scale(WOOD, 2.1)), 0.14, 0.8)
  if (take < 2) t.add(new Tape(0.3, 32000).slip(0, 0.2, [[0, 90], [0.2, 190]], pulse(0.5, 0.2, 0.06), 0.1, 0.15).body([[620, 0.6, 0.01], [1130, 1, 0.01], [1890, 0.8, 0.007]]).peak(0.035), 0.08)
  t.blow(0.1, 0.3, { f: 320, q: 0.5, a: hump(0.15, 0.02, 0.1, 0.012) })
  // The leaf meets the frame twice, the latch falls in.
  t.hit(shut, vary(scale(WOOD, k)), 1, 1.5).hit(shut, crack(300, 3500, 26, 0.13, 0.008), 1, 0.4).hit(shut + 0.021, vary(scale(WOOD, k * 1.3)), 0.45, 1.4).blow(shut, 0.16, { type: 'lp', f: 420, a: pulse(0.16, 0.13, 0.004) })
  t.hit(shut + 0.055, [...vary(LATCH), ...crack(600, 9000, 24, 0.6, 0.006)], 0.34, 0.14).hit(shut + 0.083, vary(scale(LATCH, 1.25)), 0.14, 0.12)
  return mono(t.room(0.24, 0.42, 1, 2600).peak(0.7, 11).trim(0.001, 0.12))
}
function paper(take: number) {
  const t = new Tape(1.25, 32000)
  for (let i = 0, at = 0.02; i < 4 && at < 0.95; i++) {
    const len = rnd(0.12, 0.34), a = rnd(0.4, 1)
    t.grains(at, len, [[0, 150], [len * 0.35, rnd(1600, 3600)], [len, 90]], 1900, 13000, hump(len * 0.3, 0.02, len * 0.6, a), 0.9, 3.5)
    t.blow(at, len, { f: [[0, 3300], [len * 0.4, rnd(5000, 7000)], [len, 3600]], q: 0.5, a: hump(len * 0.35, 0.01, len * 0.55, 0.05 * a) })
    t.grains(at, len, 30, 500, 1500, 0.2 * a, 1, 2)
    at += len * rnd(0.7, 1.3) + take * 0.02
  }
  return mono(t.room(0.1, 0.2, 0.6, 5000).peak(0.6, 9).trim(0.004, 0.1))
}
/** A leaf is lifted, swings over and lies down. */
function page() {
  const t = new Tape(0.85, 32000), over = rnd(0.3, 0.36)
  t.blow(0.02, over + 0.1, { f: [[0, 1500], [over * 0.8, 4200], [over + 0.08, 2000]], q: 0.55, a: hump(over * 0.8, 0.01, 0.1, 0.07) })
  t.grains(0.01, over, [[0, 500], [over * 0.5, 900], [over, 1700]], 1300, 9000, [[0, 0.5], [over, 0.3]], 1.2, 3.2)
  t.hit(over + 0.04, vary([[190, 0.5, 0.012], [420, 0.6, 0.009], [900, 0.7, 0.006], [2100, 0.5, 0.004]]), 0.28, 1.6).blow(over + 0.03, 0.14, { type: 'lp', f: 2600, a: pulse(0.12, 0.11, 0.006) })
  t.grains(over + 0.06, 0.3, [[0, 700], [0.3, 30]], 1500, 8000, [[0, 0.3], [0.3, 0.1]], 1, 3)
  return mono(t.room(0.1, 0.2, 0.6, 5000).peak(0.42, 9).trim(0.004, 0.08))
}
/** Steam: a broad jet with the whistle of the gap it passes. */
function jet(secs: number, up: number, down: number, peak: number, squeak: boolean) {
  const t = new Tape(secs, 32000), w = drift(5), v = drift(17), at = squeak ? 0.34 : 0.02, len = secs - at, e: Curve = s => Math.min(1, s / up) ** 0.7 * Math.min(1, Math.max(0, len - 0.05 - s) / down) ** 1.5 * (0.88 + 0.12 * w(s) + 0.08 * v(s))
  if (squeak) t.add(new Tape(0.5, 32000).slip(0, 0.3, [[0, 240], [0.15, 420], [0.3, 300]], hump(0.1, 0.05, 0.12), 0.03, 0.1).body([[910, 0.5, 0.02], [1480, 1, 0.025], [2630, 0.7, 0.015]]).peak(0.05), 0.01).hit(0.33, vary(LATCH), 0.16, 0.15)
  t.blow(at, len, { type: 'hp', f: [[0, 1700], [up, 3000], [len, 4200]], q: 0.6, a: s => e(s) * 0.11 })
  for (const [f, q, a] of [[4300, 5, 0.09], [6100, 7, 0.07], [2400, 3, 0.045], [338, 12, 0.02]]) t.blow(at, len, { f: s => f * (1 + 0.03 * w(s + f)), q, a: s => e(s) * a })
  return mono(t.room(0.2, 0.8, 1.4, 6000).peak(peak).trim(0.004, 0.1))
}
function china(take: number) {
  const t = new Tape(1.1, 32000), n = [2, 4, 6, 3][take]
  const cup = vary(scale(CHINA, rnd(1700, 2500))), plate = vary(scale(CHINA, rnd(1050, 1500), 1, 1.3)), fork = vary(scale(SILVER, rnd(1150, 1500), 0.6, 0.8))
  for (let i = 0, at = 0.01; i < n && at < 0.75; i++, at += rnd(0.03, 0.2)) t.hit(at, vary(pick([cup, plate, plate, fork]), 0.006, 0.3), rnd(0.25, 1) * (i ? 0.7 : 1), rnd(0.06, 0.16)).hit(at, crack(800, 11000, 22, 0.34, 0.006), rnd(0.4, 1) * (i ? 0.6 : 1), 0.08)
  return mono(t.room(0.16, 0.45, 0.9, 6000).peak(0.62, 13).trim(0.001, 0.15))
}
function snap() {
  const t = new Tape(1.9, 32000), wire: Mode[] = [[212, 0.8, 0.12], [437, 0.8, 0.14], [871, 0.6, 0.18], [1693, 0.5, 0.12], [3120, 0.4, 0.07], [5230, 0.25, 0.04]]
  t.blow(0.004, 0.25, { type: 'lp', f: [[0, 9000], [0.03, 5000], [0.25, 1500]], a: [[0, 0], [0.0015, 0.5], [0.012, 0.16], [0.09, 0.03], [0.24, 0]] })
  t.hit(0.005, vary(wire), 0.5, 0.15).hit(0.06, vary(scale(wire, 0.55)), 0.3, 0.3).hit(0.012, scale(HULL, 1.2), 0.5, 3)
  // The loose end whips through the air.
  t.blow(0.05, 0.6, { f: [[0, 2600], [0.25, 700], [0.35, 1500], [0.6, 400]], q: 2.2, a: [[0, 0], [0.06, 0.1], [0.22, 0.02], [0.33, 0.07], [0.6, 0]] })
  t.hit(0.62, vary(scale(WOOD, 0.9)), 0.22, 2)
  return mono(t.room(0.25, 1.1, 1.8, 3000).peak(0.75).trim(0.0005, 0.3))
}
/** Rocket leaves its socket / bursts far up and comes back from the water. */
function mortar() {
  const t = new Tape(0.9, 32000)
  t.hit(0.004, scale(HULL, 1.5), 0.7, 5).hit(0.004, IRON, 0.2, 0.5).blow(0.003, 0.7, { type: 'lp', f: [[0, 1400], [0.15, 400], [0.7, 150]], a: [[0, 0], [0.006, 0.45], [0.1, 0.16], [0.65, 0]], pink: true })
  return mono(t.peak(0.8).trim(0.0005, 0.1))
}
function burst() {
  const t = new Tape(3.6, 24000), one = new Tape(2.6, 24000)
  one.blow(0.003, 0.3, { type: 'lp', f: [[0, 7000], [0.05, 2600], [0.3, 600]], a: [[0, 0], [0.002, 1], [0.04, 0.42], [0.28, 0]] })
  one.blow(0.003, 2.5, { type: 'lp', f: [[0, 700], [0.3, 260], [2.5, 110]], q: 0.7, pink: true, a: [[0, 0], [0.008, 0.9], [0.18, 0.38], [0.8, 0.13], [2.4, 0]] })
  t.add(one).add(new Tape(2.6, 24000).add(one).low(500), 0.55, 0.28).add(new Tape(2.6, 24000).add(one).low(260), 1.05, 0.2)
  return mono(t.high(75).room(0.3, 1.8, 2.5, 900).peak(0.9).trim(0.0005, 0.6))
}
/** Something falls into water: slap, the hole closing, foam and drops. */
function splash(size: number, rate = 32000) {
  const secs = 1.3 + size * 1.1, t = new Tape(secs, rate)
  t.blow(0.01, 0.5, { type: 'lp', f: [[0, 4200], [0.06, 2400], [0.5, 900]], a: [[0, 0], [0.006, 0.3], [0.05, 0.14], [0.45, 0]] })
  t.blow(0.03, secs - 0.1, { f: [[0, 1700], [0.4, 1100], [secs, 1900]], q: 0.45, a: [[0, 0], [0.1, 0.14 * size], [0.3 + 0.2 * size, 0.11 * size], [secs * 0.6, 0.025 * size], [secs - 0.15, 0]] })
  for (let i = 0; i < 2 + size * 3; i++) t.bubble(rnd(0.05, 0.22 + size * 0.12), rnd(120, 330) / (0.7 + size * 0.4), rnd(0.15, 0.4) * size, 0.5, 0.8)
  t.bubbles(0.02, secs - 0.25, [[0, 260], [0.25, 420 * size], [secs * 0.5, 150 * size], [secs - 0.3, 14]], 420, 5200, 0.2)
  // Drops come down again.
  t.bubbles(0.35, secs - 0.6, [[0, 8], [0.25, 34], [secs - 0.7, 5]], 900, 4200, 0.2)
  return t
}
/** The blade goes in, pulls and drips on the way back; the loom knocks in its rowlock. */
function oar() {
  const t = new Tape(2.1, 32000)
  t.hit(0.02, vary(scale(WOOD, 1.25)), 0.5, 1.6).hit(0.09, vary(scale(WOOD, 1.6)), 0.18, 1)
  t.add(new Tape(0.5, 32000).slip(0, 0.3, [[0, 50], [0.3, 75]], hump(0.1, 0.05, 0.12), 0.12, 0.3).body(PANEL).peak(0.05), 0.12)
  t.blow(0.12, 0.95, { f: [[0, 1500], [0.2, 700], [0.9, 1100]], q: 0.55, a: hump(0.16, 0.25, 0.5, 0.075) })
  for (let i = 0; i < 6; i++) t.bubble(rnd(0.16, 0.8), rnd(170, 420), rnd(0.08, 0.22), 0.4, 0.9)
  t.bubbles(0.15, 0.95, hump(0.12, 0.35, 0.45, 260), 450, 3600, 0.15).bubbles(1.05, 0.95, [[0, 26], [0.9, 4]], 1100, 3800, 0.16)
  return mono(t.room(0.08, 0.3, 1, 3000).peak(0.5, 8).trim(0.002, 0.1))
}
function swim() {
  const t = new Tape(1.7, 32000), k = rnd(0.9, 1.15)
  t.blow(0.02, 1.5, { f: [[0, 700 * k], [0.25, 1600], [0.6, 800], [1.5, 1300]], q: 0.45, a: [[0, 0], [0.18, 0.1], [0.34, 0.05], [0.62, 0.085], [1.45, 0]] })
  for (let i = 0; i < 9; i++) t.bubble(rnd(0.15, 1), rnd(150, 480), rnd(0.1, 0.3), 0.45, 1)
  t.bubbles(0.05, 1.5, [[0, 60], [0.2, 420], [0.45, 190], [0.65, 380], [1.4, 12]], 380, 4200, 0.17)
  return mono(t.room(0.12, 0.5, 1.2, 4000).peak(0.5, 8).trim(0.01, 0.15))
}
/** In, and for a moment under: the world goes dull while the air rumbles upwards. */
function dive() {
  const t = new Tape(3.3, 32000), under = new Tape(3.3, 32000)
  t.add(splash(1.4).gain([[0, 1], [0.35, 1], [0.6, 0.18], [2.4, 0]])).hit(0.012, scale(HULL, 1.6, 1, 0.4), 0.5, 6)
  for (let i = 0; i < 90; i++) { const u = rnd(0, 1) ** 1.5; under.bubble(0.18 + u * 2.3, rnd(90, 620) * (1 + u), rnd(0.1, 0.6) * (1 - u * 0.7), rnd(0.2, 0.6), 1.2) }
  under.blow(0.15, 2.9, { type: 'lp', f: [[0, 700], [0.6, 260], [2.9, 380]], pink: true, a: [[0, 0], [0.2, 0.22], [1.2, 0.09], [2.8, 0]] })
  return mono(t.add(under.low(1300), 0, 0.9).room(0.16, 0.9, 1.6, 2500).peak(0.75, 7).trim(0.002, 0.3))
}
/** Tap into a basin, 4 s. */
function water() {
  const t = new Tape(4.3, 32000), w = drift(4), e: Curve = s => Math.min(1, s / 0.12) * Math.min(1, Math.max(0, 3.75 - s) / 0.35)
  t.add(new Tape(0.4, 32000).slip(0, 0.12, 330, hump(0.03, 0.03, 0.05), 0.04, 0.1).body([[1220, 1, 0.014], [2350, 0.7, 0.01]]).peak(0.03))
  t.blow(0.08, 3.9, { f: s => 2500 + 400 * w(s), q: 0.5, a: s => 0.05 * e(s) * (0.9 + 0.2 * w(s + 7)) }).blow(0.08, 3.9, { f: 620, q: 1.2, a: s => 0.03 * e(s) * (1 + 0.4 * w(s + 3)) })
  t.bubbles(0.1, 3.8, s => 620 * e(s), 420, 4600, 0.15).bubbles(3.7, 0.45, 16, 900, 2400, 0.17)
  return mono(t.body([[540, 0.02, 0.012], [1180, 0.02, 0.01]], 0.8).room(0.2, 0.6, 0.9, 5000).peak(0.42, 7).trim(0.01, 0.1))
}
/** Shovel into the heap, a swing, and the coal lands in the fire. */
function coal(take: number) {
  const t = new Tape(2.3, 32000), fly = [1.02, 1.12, 0.95][take]
  const dig = new Tape(0.6, 32000).grains(0, 0.42, [[0, 1500], [0.16, 2600], [0.42, 200]], 500, 5200, hump(0.06, 0.16, 0.18, 1), 1.8, 2.2).blow(0, 0.42, { f: [[0, 1500], [0.4, 2500]], q: 0.7, a: hump(0.05, 0.15, 0.2, 0.05) })
  dig.add(new Tape(0.6, 32000).add(dig).body(BLADE), 0, 0.03)
  t.add(dig.peak(0.42, 8), 0.02).hit(0.03, vary(BLADE), 0.26, 0.5).hit(0.06, vary(scale(WOOD, 1.1)), 0.14, 2)
  t.blow(0.6, 0.45, { f: [[0, 500], [0.25, 1300], [0.45, 800]], q: 0.9, a: hump(0.24, 0.02, 0.17, 0.035) })
  for (let i = 0; i < 46; i++) { const u = rnd(0, 1) ** 1.8; t.hit(fly + u * 0.55, vary(scale(COAL, rnd(420, 1500)), 0.1), rnd(0.08, 0.5) * (1 - u * 0.75), rnd(0.2, 0.7)) }
  t.hit(fly + 0.01, vary(scale(IRON, 1.3, 1, 0.5)), 0.2, 1).hit(fly + 0.06, vary(BLADE), 0.16, 0.4).blow(fly, 1, { type: 'lp', f: 300, pink: true, a: [[0, 0], [0.05, 0.14], [0.3, 0.1], [0.95, 0]] })
  return mono(t.room(0.3, 1, 1.7, 2600).peak(0.6, 9).trim(0.002, 0.2))
}
function firedoor() {
  const t = new Tape(2.5, 32000), shut = 1.02
  t.hit(0.01, vary(scale(IRON, 2.4, 1, 0.5)), 0.5, 0.4).hit(0.11, vary(scale(IRON, 1.9, 1, 0.6)), 0.4, 0.5)
  const w = drift(8)
  t.add(new Tape(1, 32000).slip(0, 0.72, s => 210 + 260 * Math.sin(s * 2.6) + 40 * w(s), hump(0.15, 0.3, 0.25), 0.05, 0.15).body([[430, 0.6, 0.03], [870, 1, 0.04], [1390, 0.8, 0.03], [2210, 0.6, 0.02], [3480, 0.3, 0.012]]).peak(0.16), 0.2)
  // The fire breathes in while the door stands open.
  t.blow(0.15, 1.1, { type: 'lp', f: [[0, 200], [0.5, 520], [1.1, 160]], pink: true, a: hump(0.45, 0.2, 0.4, 0.13) })
  t.hit(shut, vary(IRON), 1, 1.4).hit(shut + 0.012, vary(scale(IRON, 1.53)), 0.5, 0.6).hit(shut + 0.09, vary(scale(IRON, 1.2)), 0.35, 1).hit(shut + 0.2, vary(scale(IRON, 2.6, 1, 0.5)), 0.28, 0.3)
  return mono(t.room(0.3, 1.5, 2, 2400).peak(0.75).trim(0.001, 0.3))
}
/** Ink pad, then the letter: a steel date stamp on a solid table. */
function stamp() {
  const t = new Tape(0.75, 32000), hit = 0.26
  t.hit(0.01, vary(scale(WOOD, 1.4)), 0.22, 3).blow(0.008, 0.06, { type: 'lp', f: 900, a: pulse(0.05, 0.05) })
  t.hit(hit, vary(scale(WOOD, 0.95)), 1, 1.5).hit(hit, vary(scale(LATCH, 0.62)), 0.2, 0.25).blow(hit, 0.05, { f: 1900, q: 0.6, a: pulse(0.14, 0.035, 0.001) }).hit(hit + 0.07, vary(scale(WOOD, 1.7)), 0.14, 1)
  return mono(t.room(0.2, 0.35, 0.9, 3000).peak(0.62).trim(0.001, 0.1))
}
/** A few words on an upright machine; the last take ends with bell and carriage. */
function typewriter(take: number) {
  const bellAt = take === 2, t = new Tape(bellAt ? 2.2 : 1.5, 32000)
  let at = 0.015
  for (let i = 0; i < 8; i++) {
    const a = rnd(0.55, 1), space = i === 4
    // Key goes down, type bar strikes the platen, escapement moves on.
    t.hit(at, vary(scale(WOOD, 2.6)), 0.12 * a, 0.9)
    if (!space) t.hit(at + 0.028, vary([[310, 0.5, 0.012], [720, 0.8, 0.009], [1480, 1, 0.008], [2590, 0.9, 0.007], [4300, 0.6, 0.005], [7100, 0.3, 0.003]], 0.05), 0.75 * a, 0.14)
    t.hit(at + rnd(0.05, 0.062), vary(LATCH), 0.16 * a, 0.12).hit(at + 0.085, vary(scale(LATCH, 1.4)), 0.07 * a, 0.1)
    at += rnd(0.1, 0.19)
  }
  if (bellAt) {
    t.hit(at - 0.06, [[2093, 1, 0.3], [2098, 0.6, 0.27], [5650, 0.5, 0.12], [10400, 0.2, 0.05]], 0.3, 0.12)
    for (let i = 0; i < 20; i++) t.hit(at + 0.14 + i * 0.0165, vary(LATCH), 0.1, 0.1)
    t.blow(at + 0.13, 0.36, { f: [[0, 900], [0.36, 1700]], q: 1, a: hump(0.1, 0.15, 0.08, 0.03) }).hit(at + 0.5, vary(scale(IRON, 2.2, 1, 0.3)), 0.4, 0.6)
  }
  return mono(t.room(0.18, 0.35, 0.9, 4500).peak(0.5).trim(0.001, 0.15))
}
function sack() {
  const t = new Tape(1, 32000)
  t.grains(0.01, 0.16, hump(0.1, 0.02, 0.04, 900), 700, 5000, 0.12, 1, 3)
  t.hit(0.16, [[52, 1, 0.07], [81, 0.9, 0.05], [134, 0.6, 0.03], [230, 0.3, 0.018]], 1, 14).blow(0.155, 0.4, { type: 'lp', f: [[0, 1500], [0.1, 500], [0.4, 250]], a: [[0, 0], [0.012, 0.2], [0.08, 0.07], [0.36, 0]] })
  t.grains(0.16, 0.45, [[0, 2600], [0.45, 60]], 500, 4500, [[0, 0.4], [0.45, 0.1]], 1.3, 2.6)
  return mono(t.room(0.18, 0.5, 1.3, 1800).peak(0.7, 8).trim(0.003, 0.15))
}
/** Chain over a ratchet wheel. */
function hoist() {
  const t = new Tape(3, 32000), links = [0, 1, 2, 3].map(() => vary(scale(LINK, rnd(900, 1500)), 0.1))
  for (let at = 0.02, i = 0; at < 2.3; i++) {
    t.hit(at, vary(scale(LATCH, 0.7)), 0.5, 0.2).hit(at, vary(scale(IRON, 2, 1, 0.35)), 0.3, 0.7)
    for (let k = 0; k < 5; k++) t.hit(at + rnd(0.015, 0.11), vary(pick(links), 0.05), rnd(0.05, 0.36), rnd(0.1, 0.3))
    at += 0.118 + rnd(-0.01, 0.012) + (i % 9 === 8 ? 0.11 : 0)
  }
  for (let k = 0; k < 14; k++) t.hit(2.32 + rnd(0, 1) ** 1.6 * 0.4, vary(pick(links)), rnd(0.04, 0.25), 0.2)
  return mono(t.room(0.22, 0.9, 1.5, 3500).peak(0.52).trim(0.001, 0.2))
}
/** Racket, front wall, floor. */
function ball() {
  const t = new Tape(1.25, 32000), rubber: Mode[] = [[330, 1, 0.011], [590, 0.7, 0.009], [1080, 0.45, 0.006], [1900, 0.2, 0.004]]
  t.hit(0.01, vary(rubber), 0.8, 1.6).hit(0.01, vary([[760, 0.7, 0.02], [1240, 0.8, 0.018], [2150, 0.5, 0.01]]), 0.4, 0.5)
  t.hit(0.39, vary(scale(rubber, 0.8)), 1, 2).hit(0.39, scale(WOOD, 0.9), 0.45, 2.4).hit(0.86, vary(scale(rubber, 0.7)), 0.36, 2.6)
  return mono(t.room(0.4, 1, 2.2, 3000).peak(0.68).trim(0.0005, 0.2))
}
/** Gymnasium machines. */
function bike() {
  const t = new Tape(3.4, 32000), v: Curve = [[0, 0.35], [0.8, 0.85], [2.2, 1], [3.3, 0.5]], e = hump(0.5, 1.9, 0.9), V = (s: number) => (v as [number, number][]).reduce((a, [x, y], i, l) => (s >= x && l[i + 1] ? y + ((l[i + 1][1] - y) * (s - x)) / (l[i + 1][0] - x) : a), 0.35)
  t.blow(0, 3.3, { f: s => 260 + 420 * V(s), q: 1.1, a: e.map(([a, b]) => [a, b * 0.05]) }).tone(0, 3.3, s => 46 + 74 * V(s), e.map(([a, b]) => [a, b * 0.035]), [[1, 1], [2, 0.6], [3, 0.35], [5, 0.15]])
  for (let s = 0.05, i = 0; s < 3.1; s += 0.075 / V(s) * rnd(0.97, 1.03), i++) t.hit(s, vary(scale(LATCH, 0.9)), 0.085 * (i % 2 ? 0.7 : 1), 0.12)
  for (let s = 0.2; s < 3; s += 0.52 / V(s)) t.hit(s, vary(scale(WOOD, 1.5)), 0.16, 3).blow(s - 0.1 > 0 ? s - 0.1 : 0, 0.3, { f: 900, q: 1, a: hump(0.12, 0.02, 0.12, 0.014) })
  return mono(t.room(0.18, 0.6, 1.3, 3500).peak(0.42).trim(0.02, 0.3))
}
function rower() {
  const t = new Tape(2.7, 32000)
  const seat = (at: number, len: number, a: number) => { t.blow(at, len, { f: [[0, 380], [len * 0.5, 720], [len, 420]], q: 1.2, a: hump(len * 0.35, len * 0.25, len * 0.35, 0.05 * a) }); for (let s = 0; s < len; s += rnd(0.03, 0.05)) t.hit(at + s, vary(scale(WOOD, 2.4)), 0.05 * a * Math.sin((s / len) * Math.PI), 0.8) }
  seat(0.05, 0.75, 1)
  // Oil brake of the handles.
  t.blow(0.1, 0.85, { f: [[0, 1500], [0.6, 2700], [0.85, 1800]], q: 1.4, a: hump(0.3, 0.25, 0.25, 0.045) }).hit(0.86, vary(scale(IRON, 1.9, 1, 0.3)), 0.24, 1).hit(0.9, vary(WOOD), 0.34, 2.5)
  seat(1.15, 1.05, 0.7)
  t.add(new Tape(0.8, 32000).slip(0, 0.6, [[0, 38], [0.6, 60]], hump(0.2, 0.1, 0.25), 0.12, 0.3).body(PANEL).peak(0.05), 1.3).hit(2.24, vary(scale(WOOD, 1.2)), 0.28, 2.5)
  return mono(t.room(0.18, 0.6, 1.3, 3000).peak(0.45).trim(0.005, 0.2))
}
/** The electric horse: motor, eccentric and saddle at a trot. */
function horse() {
  const t = new Tape(3.6, 32000), e = hump(0.35, 2.4, 0.7), w = drift(4)
  t.tone(0, 3.5, s => 98 * Math.min(1, 0.45 + s * 1.3) * (s > 2.8 ? 1 - (s - 2.8) * 0.5 : 1) * (1 + 0.006 * w(s)), e.map(([a, b]) => [a, b * 0.045]), [[1, 1], [2, 0.8], [3, 0.5], [4, 0.22], [6, 0.16], [9, 0.07]])
  t.blow(0, 3.5, { f: 1500, q: 1.3, a: e.map(([a, b]) => [a, b * 0.014]) })
  for (let s = 0.3, i = 0; s < 3; s += i++ % 2 ? 0.25 : 0.19) t.hit(s, vary(scale(WOOD, i % 2 ? 1.5 : 1.15)), i % 2 ? 0.5 : 0.75, 2.2).hit(s + 0.008, vary(scale(IRON, 2.2, 1, 0.2)), 0.13, 0.8)
  for (let s = 0.4; s < 2.9; s += 0.44) t.add(new Tape(0.3, 32000).slip(0, 0.2, [[0, 60], [0.2, 110]], hump(0.07, 0.03, 0.09), 0.1, 0.25).body(PANEL).peak(0.07), s + rnd(0, 0.04))
  return mono(t.room(0.18, 0.6, 1.3, 3000).peak(0.5).trim(0.02, 0.2))
}
function dog(take: number) {
  const t = new Tape(1.5, 32000), k = [1, 1.08, 0.82][take]
  for (let i = 0, at = 0.02; i < [2, 3, 2][take]; i++, at += rnd(0.3, 0.42)) {
    const a = rnd(0.8, 1), f = 1 + rnd(-0.05, 0.05)
    t.voice(at, 0.24, ([[0, 300], [0.035, 560], [0.09, 500], [0.2, 250]] as [number, number][]).map(([s, v]) => [s, v * k * f]), [[0, 0], [0.012, a], [0.07, a * 0.9], [0.13, a * 0.3], [0.22, 0]], [[[[0, 480], [0.05, 980 * k], [0.18, 560]], 1, 3], [[[0, 1100], [0.05, 1750 * k], [0.2, 1200]], 0.8, 4], [2900, 0.35, 4], [4300, 0.15, 4]], 0.28, 0.12, 0.75)
    t.blow(at, 0.14, { f: 1300, q: 0.8, a: pulse(0.05 * a, 0.12, 0.01) })
  }
  return mono(t.room(0.25, 0.6, 1.3, 3500).peak(0.62).trim(0.002, 0.2))
}
function cat(take: number) {
  const len = [0.82, 0.6][take], t = new Tape(len + 0.45, 32000), k = [1, 1.14][take], w = drift(9), s1 = len
  const P: Curve = s => k * (430 + 250 * Math.sin(Math.PI * Math.min(1, s / s1) ** 0.75)) * (1 + 0.012 * w(s))
  t.voice(0.01, len, P, [[0, 0], [0.09, 0.5], [s1 * 0.4, 1], [s1 * 0.75, 0.6], [s1 - 0.02, 0]], [[[[0, 420], [s1 * 0.35, 1050], [s1, 520]], 1, 5], [[[0, 2400], [s1 * 0.4, 1750], [s1, 1050]], 0.75, 6], [3300, 0.35, 6], [5200, 0.12, 5]], 0.07, 0.015, 0.8)
  return mono(t.room(0.2, 0.5, 1, 4000).peak(0.42).trim(0.01, 0.2))
}
/** Herring gull: the long call, falling "kyow" after a few short ones. */
function gull(take: number) {
  const t = new Tape(3.1, 32000), n = [4, 2, 6][take], k = [1, 0.9, 1.08][take]
  for (let i = 0, at = 0.03; i < n && at < 2.5; i++) {
    const len = (n === 2 ? 0.6 : 0.3) * rnd(0.85, 1.15), top = 1 + rnd(-0.06, 0.06) - i * 0.015, w = drift(20)
    t.voice(at, len, s => { const u = s / len; return k * top * (u < 0.18 ? 720 + 640 * (u / 0.18) : 1360 - 560 * ((u - 0.18) / 0.82) ** 1.3) * (1 + 0.015 * w(s)) }, hump(len * 0.2, len * 0.3, len * 0.45, rnd(0.7, 1)), [[[[0, 1400], [len * 0.3, 2300], [len, 1500]], 1, 3], [3700, 0.6, 4], [5600, 0.25, 4], [1100, 0.4, 3]], 0.12, 0.05, 0.85)
    at += len * rnd(1.15, 1.35)
  }
  return mono(t.room(0.2, 1.3, 2.3, 4000).peak(0.4).trim(0.01, 0.3))
}
/** A wooden top: hum with the turning, then it staggers and falls. */
function top() {
  const t = new Tape(4.6, 32000), turn = (s: number) => 27 * Math.exp(-s / 3.2), fall = 3.75, w = drift(5)
  t.blow(0, 0.18, { f: [[0, 1500], [0.18, 3200]], q: 1.5, a: hump(0.1, 0.01, 0.06, 0.06) })
  const e: Curve = s => Math.min(1, s / 0.1) * (s > fall ? Math.max(0, 1 - (s - fall) * 12) : 1)
  for (const [k, a] of [[7, 1], [14, 0.5], [21, 0.25], [1, 0.4]]) t.tone(0.1, 3.8, s => turn(s) * k, s => e(s) * 0.11 * a * (1 + 0.3 * Math.sin(s * 40 * Math.exp(-s / 5))), [[1, 1]])
  t.blow(0.1, 3.8, { f: s => 700 + 300 * w(s), q: 1.6, a: s => e(s) * 0.045 * (1 + 0.6 * Math.sin(Math.PI * 2 * 27 * 3.2 * (1 - Math.exp(-s / 3.2)))) })
  for (let s = 2.5; s < fall; s += 0.16 * (1 - (s - 2.5) * 0.45)) t.hit(s, vary(scale(PANEL, 1.1)), 0.05 + 0.08 * (s - 2.5), 0.6)
  for (let i = 0, s = fall; i < 9; i++, s += 0.085 * 0.86 ** i + 0.012) t.hit(s, vary(scale(PANEL, rnd(0.9, 1.2))), 0.3 * 0.8 ** i, 0.5)
  t.blow(fall + 0.3, 0.35, { f: 800, q: 1.5, a: hump(0.08, 0.05, 0.2, 0.025) })
  return mono(t.room(0.16, 0.35, 0.9, 4000).peak(0.4).trim(0.005, 0.15))
}
const click = () => mono(new Tape(0.09, 44100).hit(0.001, [[1150, 0.6, 0.006], [1840, 1, 0.007], [3100, 0.4, 0.004]], 1, 0.5).peak(0.3).trim(0.0004, 0.02))
/** Two soft notes of a celesta, a fourth apart. */
function success() {
  const t = new Tape(1.9, 32000)
  for (const [at, f, a] of [[0.005, 783.99, 0.8], [0.16, 1046.5, 1]]) t.hit(at, [[f, 1, 0.42], [f * 1.0015, 0.4, 0.5], [f * 2.003, 0.16, 0.22], [f * 3.99, 0.2, 0.07], [f * 6.7, 0.05, 0.025]], a, 0.9)
  return mono(t.room(0.25, 0.9, 1.3, 4500).peak(0.3).trim(0.001, 0.4))
}

// ---- struck things that the cues place themselves ------------------------------------
const struck = (secs: number, modes: readonly Mode[], soft: number, wet = 0.12, room = 0.5, peak = 0.7, rate = 32000) => mono(new Tape(secs, rate).hit(0.001, modes, 1, soft).room(wet, room, 1.1, 4000).peak(peak).trim(0.0004, secs * 0.2))

// ---- loops ------------------------------------------------------------------------
/** Open sea along a moving ship: two swells of different length, foam that fizzes out after each. */
function surf() {
  const secs = 12.5, out: Tape[] = []
  for (let c = 0; c < 2; c++) {
    const t = new Tape(secs, 24000), a = drift(0.45), b = drift(0.8), f = drift(0.3), foam: Curve = s => Math.max(0, a(s + 0.7) * 0.5 + b(s) * 0.5 + 0.2)
    t.blow(0, secs, { f: s => 430 + 160 * a(s), q: 0.4, pink: true, a: s => 0.11 + 0.055 * a(s) }).blow(0, secs, { type: 'lp', f: 170, pink: true, a: s => 0.03 + 0.012 * b(s) })
    t.blow(0, secs, { f: s => 1500 + 700 * f(s), q: 0.45, a: s => 0.028 + 0.05 * foam(s) }).blow(0, secs, { type: 'hp', f: 3600, a: s => 0.02 * foam(s - 0.25 > 0 ? s - 0.25 : 0) })
    t.bubbles(0, secs, s => 60 + 300 * foam(s), 500, 4200, 0.05)
    out.push(t)
  }
  return level(seamless(out, 1.4), 0.08)
}
/** One wave breaking alongside. */
function wave(take: number) {
  const secs = [3.6, 4.4, 3][take], up = secs * 0.3, out: Tape[] = []
  for (let c = 0; c < 2; c++) {
    const t = new Tape(secs, 24000), w = drift(5)
    t.blow(0, secs, { f: [[0, 280], [up, 620], [secs, 420]], q: 0.5, pink: true, a: hump(up, 0.3, secs - up - 0.35, 0.3) })
    t.blow(0, secs, { f: [[0, 900], [up, 1700], [secs, 2600]], q: 0.4, a: s => curve2(s, up, secs) * 0.16 * (1 + 0.3 * w(s)) })
    t.bubbles(up * 0.7, secs - up - 0.3, [[0, 200], [0.3, 620], [secs - up - 0.4, 30]], 450, 4600, 0.14)
    out.push(t.trim(0.02, 0.3))
  }
  return level(out, 0.06)
}
const curve2 = (s: number, up: number, end: number) => (s < up ? (s / up) ** 2 : Math.max(0, 1 - (s - up) / (end - up)) ** 1.6)
/**
 * Four-cylinder triple-expansion engine, four turns at 75 rpm: each crank has a down and an up stroke,
 * valve gear clicks in between and the air pumps sigh. Played faster or slower with the ship.
 */
export const TURN = 0.8
function pistons() {
  const turns = 5, secs = TURN * turns, r = 24000, { l, r: right, put } = stage(secs, r)
  const crank = [0, 0.29, 0.5, 0.76], wrap = (t: Tape, at: number, pan: number, g: number) => { at %= TURN * 4; put(t, at, pan, g); if (at + t.secs > TURN * 4) put(t, at - TURN * 4, pan, g) }
  const thump = crank.map((_, i) => new Tape(0.7, r).hit(0.01, scale(HULL, 1.25 + i * 0.1, 1, 0.5), 1, 7).blow(0, 0.45, { f: 300, q: 0.5, pink: true, a: hump(0.09, 0.02, 0.28, 0.13) }).peak(0.5))
  const knock = crank.map((_, i) => new Tape(0.5, r).hit(0.002, vary(scale(IRON, 1.1 + i * 0.12, 1, 0.4)), 1, 1).peak(0.2)), sigh = [0, 1].map(i => new Tape(0.5, r).blow(0, 0.45, { f: [[0, 700], [0.2, 1500 + i * 300], [0.45, 800]], q: 0.8, a: hump(0.12, 0.05, 0.25, 0.075) }))
  const tick = new Tape(0.1, r).hit(0.001, scale(LATCH, 0.7), 1, 0.3).peak(0.08)
  for (let n = 0; n < 4; n++) crank.forEach((c, i) => {
    const at = (n + c) * TURN, pan = -0.6 + i * 0.4
    wrap(thump[i], at + rnd(0, 0.006), pan, rnd(0.85, 1)); wrap(thump[i], at + TURN / 2, pan, rnd(0.45, 0.55))
    wrap(knock[i], at + 0.05 + rnd(0, 0.008), pan, rnd(0.5, 1)); wrap(tick, at + 0.19, pan + 0.1, rnd(0.6, 1)); wrap(tick, at + 0.58, pan - 0.1, rnd(0.5, 1))
    if (i % 2) wrap(sigh[i >> 1], at + 0.25, pan, rnd(0.8, 1))
  })
  // The reverberation of the last turn has to run into the first: three rounds through the room, keep one.
  const n = Math.round(TURN * 4 * r), long = [l, right].map(t => { const x = new Tape((2 * n) / r, r); x.d.set(t.d.subarray(0, n)); x.d.set(t.d.subarray(0, n), n); return x })
  return level(space(long, 0.4, 1.3, 2.2, 1100, 2).map(t => { const x = new Tape(TURN * 4, r); x.d.set(t.d.subarray(n, n + x.d.length)); return x }), 0.1)
}
/** Draught and fire behind open doors. */
function furnace() {
  const secs = 8.6, out: Tape[] = []
  for (let c = 0; c < 2; c++) {
    const t = new Tape(secs, 24000), a = drift(6), b = drift(1.4), d = drift(13)
    t.blow(0, secs, { type: 'lp', f: s => 190 + 70 * b(s), pink: true, a: s => 0.13 + 0.04 * a(s) + 0.03 * b(s) }).blow(0, secs, { f: s => 520 + 140 * a(s), q: 0.8, pink: true, a: s => Math.max(0.015, 0.075 + 0.04 * d(s) + 0.02 * b(s)) })
    t.blow(0, secs, { f: 1900, q: 0.6, a: s => Math.max(0, 0.012 + 0.01 * d(s)) })
    t.grains(0, secs, s => 16 + 12 * b(s), 900, 8000, 0.5, 1.1, 3).grains(0, secs, 2.5, 500, 2000, 0.45, 1.3, 2).high(55)
    out.push(t)
  }
  return level(seamless(out, 0.8), 0.12)
}
/** Single embers, for falling rocket stars and glowing coal. */
const embers = () => seamless([new Tape(4.3, 32000).grains(0, 4.3, 24, 900, 8000, 1, 2, 2.6)], 0.2).map(t => t.peak(0.6))
/** A saloon full of people at some distance: melody and rhythm of speech, no words. */
function murmur(light: boolean) {
  const secs = light ? 11.5 : 15.6, rate = 24000, { l, r, put } = stage(secs, rate), men = { f: [92, 138], k: 1 }, women = { f: [172, 238], k: 1.16 }
  const VOWEL = [[310, 2200], [430, 1900], [620, 1700], [760, 1250], [560, 950], [400, 800], [500, 1400]]
  for (let v = 0; v < (light ? 7 : 12); v++) {
    const t = new Tape(secs, rate), s = v % 2 ? women : men, f0 = rnd(s.f[0], s.f[1]), loud = rnd(0.35, 1)
    for (let at = rnd(0.02, 1.8); at < secs - 0.8; at += rnd(0.5, 2.9)) {
      // A phrase: syllables with their own stress, vowels glide into each other, the pitch falls or asks.
      const n = Math.floor(rnd(4, 15)), P: [number, number][] = [], A: [number, number][] = [[0, 0]], F1: [number, number][] = [], F2: [number, number][] = [], ask = rnd(0, 1) < 0.25
      let u = 0.01
      for (let i = 0; i < n && at + u < secs - 0.35; i++) {
        const d = rnd(0.11, 0.25) * (i === n - 1 ? 1.4 : 1), x = i / n, o = pick(VOWEL), str = rnd(0.4, 1) * (1 - x * 0.4)
        P.push([u, f0 * (1.17 - 0.27 * x + rnd(-0.06, 0.1) + (ask && x > 0.8 ? 0.3 : 0))])
        A.push([u + d * 0.22, str], [u + d * 0.62, str * 0.75], [u + d * 0.95, str * 0.06])
        F1.push([u + d * 0.3, o[0] * s.k]); F2.push([u + d * 0.3, o[1] * s.k])
        if (rnd(0, 1) < 0.3) t.blow(at + u - 0.01, 0.09, { f: rnd(2300, 5200), q: 1.3, a: hump(0.03, 0.02, 0.03, str * 0.03) })
        u += d
      }
      if (P.length < 2) break
      A.push([u + 0.03, 0])
      t.voice(at, u + 0.04, P, A, [[F1, 1, 4], [F2, 0.5, 7], [2750 * s.k, 0.2, 7], [3600 * s.k, 0.1, 7]], 0.07, 0.015, 0.3)
      at += u
    }
    put(t, 0, rnd(-0.9, 0.9), loud)
  }
  return level(seamless(space([l, r], 0.85, 0.95, 2, 1900, 2, 0.35).map(t => t.low(3600)), 1.4), 0.1)
}
/** Indoor pool: water laps against tiles, gutters gurgle. */
function pool() {
  const secs = 11.4, rate = 24000, { l, r, put } = stage(secs, rate)
  for (let at = 0.1; at < secs - 1; at += rnd(0.35, 1.1)) {
    const t = new Tape(1.4, rate), a = rnd(0.35, 1), len = rnd(0.5, 1.1)
    t.blow(0, len, { f: [[0, 320], [len * 0.4, 800], [len, 420]], q: 0.8, a: hump(len * 0.4, 0.03, len * 0.5, 0.05 * a) })
    for (let i = 0; i < 5; i++) t.bubble(rnd(0.1, len * 0.8), rnd(190, 620), rnd(0.05, 0.2) * a, 0.35, 1)
    t.bubbles(len * 0.25, len * 0.6, 70 * a, 500, 2200, 0.1)
    put(t, at, rnd(-0.9, 0.9))
  }
  const g = drift(0.7), run = new Tape(secs, rate).bubbles(0, secs, s => 42 + 24 * g(s), 480, 1900, 0.09)
  put(run, 0, 0.6); put(new Tape(secs, rate).blow(0, secs, { f: 900, q: 0.4, pink: true, a: 0.012 }), 0, 0)
  return level(seamless(space([l, r], 0.5, 2.4, 2.6, 2800, 2), 1.5), 0.06)
}
/** Galley and pantry: pans, plates in stacks, a knife on the board, something simmering. */
function bustle(light: boolean) {
  const secs = light ? 11.4 : 15.4, rate = 32000, { l, r, put } = stage(secs, rate)
  const pan = [0, 1, 2].map(() => vary(scale(IRON, rnd(1.5, 3.2), 1, 1.3), 0.12)), plate = [0, 1, 2].map(() => vary(scale(CHINA, rnd(1000, 1900), 1, 0.9)))
  const at = (n: number, f: (t: Tape) => void, len: number, a: number) => { for (let i = 0; i < n; i++) { const t = new Tape(len, rate); f(t); put(t.peak(a * rnd(0.35, 1)), rnd(0, secs - len), rnd(-0.9, 0.9)) } }
  const k = secs / 15
  at(Math.round(13 * k), t => { const p = scale(pick(pan), rnd(0.8, 1.3), 1, 0.45), s = crack(700, 7000, 24, 0.35, 0.02); t.hit(0.002, [...p, ...s], 1, rnd(0.15, 0.6)); if (rnd(0, 1) < 0.5) t.hit(rnd(0.08, 0.3), [...vary(p), ...s], 0.5, 0.3) }, 1.5, 0.2)
  at(Math.round(9 * k), t => { const p = pick(plate); for (let i = 0, s = 0.002; i < 6; i++, s += rnd(0.05, 0.13)) t.hit(s, vary(p, 0.01), rnd(0.3, 1), 0.15) }, 1.1, 0.14)
  at(Math.round(5 * k), t => { const d = rnd(0.13, 0.17); for (let i = 0; i < 9; i++) t.hit(0.002 + i * d * rnd(0.97, 1.03), vary(scale(PANEL, 1.3)), rnd(0.6, 1), 0.8) }, 1.7, 0.09)
  at(Math.round(6 * k), t => { for (let i = 0; i < 4; i++) t.hit(0.002 + rnd(0, 0.3), vary(scale(SILVER, rnd(1000, 1700))), rnd(0.3, 1), 0.15) }, 0.9, 0.07)
  at(Math.round(4 * k), t => t.hit(0.002, vary(WOOD), 1, 3), 0.6, 0.16)
  const g = drift(0.8), fry = new Tape(secs, rate).blow(0, secs, { type: 'hp', f: 3200, a: s => 0.006 + 0.003 * g(s) }).grains(0, secs, 75, 1500, 8000, 0.09, 1, 3)
  put(fry, 0, -0.5)
  return level(seamless(space([l, r], 0.4, 0.9, 1.9, 3200, 2).map(t => t.peak(1, 12)), 1.2), 0.05)
}
/** Rotary spark gap: a musical note made of sparks, each with its own crack. */
function spark() {
  const r = 32000, secs = 1, f = 420, t = new Tape(secs, r), { d } = t
  for (let k = 0; k < f; k++) {
    const at = Math.floor(((k + rnd(-0.025, 0.025)) / f) * r), a = rnd(0.65, 1) * (k % 2 ? 0.85 : 1), e = Math.exp(-1 / 11), c = 2 * e * Math.cos((2 * Math.PI * 2350) / r)
    let y1 = 0, y2 = 0
    for (let i = 0; i < 90; i++) { const y = c * y1 - e * e * y2 + (i < 2 ? a : rnd(-0.16, 0.16) * a * Math.exp(-i / 14)); y2 = y1; y1 = y; d[(at + i + d.length) % d.length] += y }
  }
  return level([t], 0.2)
}
/** Plain noise for everything that is filtered live. */
const noise = (pink: boolean) => level(seamless([new Tape(pink ? 5.3 : 2.4, pink ? 24000 : 44100).blow(0, 9, { type: pink ? 'lp' : 'hp', f: pink ? 11000 : 20, pink, a: 0.2 })], 0.1), 0.2)
/** Slow curve in -1..1 that moves gains and filters: played at a crawl. */
function wander() {
  const t = new Tape(1.024, 8000), n = t.d.length, k = 64, p = Array.from({ length: n / k }, () => rnd(-1, 1))
  for (let i = 0; i < n; i++) { const j = Math.floor(i / k), u = (1 - Math.cos(((i % k) / k) * Math.PI)) / 2; t.d[i] = p[j] * (1 - u) + p[(j + 1) % p.length] * u }
  return mono(t)
}
/** Room response: first reflections from the walls, then a tail in which the treble dies first. */
function verb(secs: number, bright: number, pre: number, rate: number) {
  return level([0, 1].map(() => {
    const t = new Tape(secs, rate), T = secs / 6.9
    for (const [f, q, k] of [[160, 0.6, 1.1], [520, 0.6, 1], [1700, 0.6, 0.55 + bright * 0.5], [5200, 0.5, 0.2 + bright * 0.5]]) t.blow(pre, secs - pre, { f, q, a: s => Math.min(1, s / 0.012) * Math.exp(-s / (T * k)) * (f > 1000 ? bright * 1.2 : 0.7) * Math.min(1, (secs - pre - s) / (secs * 0.2)) * 0.25 })
    for (let k = 0; k < 9; k++) { const at = Math.floor(pre * rnd(0.35, 2.6) * rate), g = (rnd(0, 1) < 0.5 ? -1 : 1) * rnd(1, 2.4) / (1 + k * 0.3); for (let i = 0; i < 24; i++) t.d[at + i] += g * Math.exp(-i / (2 + 6 * (1 - bright))) * 0.4 }
    return t
  }), 1 / Math.sqrt(secs * rate))
}

/** Everything the workshop can make, by name. `arg` after ':' , take after '#'. */
const BOOK: Record<string, (take: number, arg: number[], light: boolean) => Tape[]> = {
  bell, whistle, impact, snap, mortar, burst, oar, dive, water, firedoor, stamp, sack, hoist, ball, bike, rower, horse, top, click, success, surf, pistons, furnace, embers, pool, spark, wander,
  creak: () => creak(true), groan: () => creak(false), door, paper, page, china, coal, typewriter, dog, cat, gull, wave, swim,
  valve: () => jet(3.1, 0.7, 0.9, 0.5, true), steamhiss: () => jet(1.9, 0.06, 1.3, 0.5, false),
  splash: take => mono(splash(take ? 0.75 : 1).room(0.1, 0.5, 1.4, 3500).peak(0.62, 7).trim(0.002, 0.2)),
  murmur: (_, __, light) => murmur(light), bustle: (_, __, light) => bustle(light),
  white: () => noise(false), pink: () => noise(true),
  verb: (_, [secs, bright, pre, rate]) => verb(secs, bright, pre, rate),
  gong: () => struck(1.8, [[1176, 1, 0.34], [1183, 0.7, 0.31], [2790, 0.55, 0.17], [4630, 0.35, 0.09], [6900, 0.2, 0.05]], 0.2, 0.15, 0.8),
  tick: () => struck(0.14, LATCH, 0.2), clunk: () => struck(0.6, vary(scale(IRON, 0.85, 1, 0.45)), 1.6, 0.2, 0.5),
  gate: () => struck(0.3, [[1630, 0.6, 0.03], [2480, 0.8, 0.035], [3710, 0.6, 0.02], [5200, 0.5, 0.015]], 0.3),
  clock: () => struck(3.6, [[523.3, 1, 0.85], [524.3, 0.6, 0.8], [1312, 0.34, 0.4], [1317, 0.2, 0.36], [2380, 0.14, 0.2], [3720, 0.08, 0.1], [261, 0.22, 0.7]], 0.9, 0.15, 0.7, 0.7, 24000),
  'step-wood': () => steps((t, at) => { const k = rnd(0.9, 1.14), b = at + roll(); t.hit(at, vary(scale(WOOD, 1.5 * k), 0.06, 0.35, 4), 1, 1.3).hit(at, vary(scale(PANEL, 1.25), 0.05, 0.3, 3), 0.42, 0.6).hit(b, vary(scale(WOOD, 1.9 * k), 0.06, 0.35, 4), 0.5, 1.1).hit(b, vary(PANEL), 0.14, 0.7).blow(at, 0.06, { type: 'lp', f: 900, a: pulse(0.06, 0.05) }).grains(b - 0.01, 0.07, 350, 1400, 5000, 0.14) }, 24000, 0.3, 0.16, 0.25),
  'step-carpet': () => steps((t, at) => { const b = at + roll(); t.hit(at, vary([[86, 1, 0.032], [142, 0.9, 0.022], [226, 0.6, 0.015], [370, 0.3, 0.01]], 0.08), 1, 6).blow(at, 0.12, { type: 'lp', f: 620, a: pulse(0.12, 0.1, 0.012) }).hit(b, [[120, 0.5, 0.02], [210, 0.3, 0.014]], 0.4, 7).blow(b - 0.02, 0.13, { f: 850, q: 0.6, a: hump(0.05, 0.01, 0.06, 0.035) }) }, 24000, 0.18),
  'step-iron': () => steps((t, at) => { const k = rnd(0.88, 1.15), b = at + roll(), p = [...vary(scale(IRON, 1.35 * k, 1, 0.3), 0.07, 0.35, 5), ...crack(500, 6000, 24, 0.4, 0.008)]; t.hit(at, p, 0.8, 0.7).hit(at, scale(WOOD, 0.9), 0.55, 3).hit(b, p, 0.32, 0.9).hit(b + 0.012, vary(scale(LINK, 1900)), 0.05, 0.2).grains(b, 0.05, 500, 1800, 6000, 0.18) }, 32000, 0.28, 0.2, 0.5),
  'step-tile': () => steps((t, at) => { const k = rnd(0.9, 1.1), b = at + roll(), h: Mode[] = [[310, 0.6, 0.011], [820, 0.9, 0.008], [1540, 1, 0.006], [2650, 0.8, 0.0045], [4300, 0.45, 0.003]]; t.hit(at, vary(scale(h, k)), 1, 0.45).hit(at, scale(WOOD, 1.3, 1, 0.5), 0.5, 3).hit(b, vary(scale(h, k * 1.15)), 0.42, 0.5).grains(b, 0.06, 500, 2000, 7000, 0.14) }, 32000, 0.26, 0.22, 0.45),
  'step-water': () => steps((t, at) => { const s = splash(0.42, 32000); t.add(s, at, rnd(0.7, 1)).hit(at, [[90, 0.4, 0.03], [170, 0.3, 0.02]], 0.3, 8); for (let i = 0; i < 3; i++) t.bubble(at + rnd(0.03, 0.14), rnd(260, 620), rnd(0.15, 0.3), 0.4, 1.6) }, 32000, 0.3),
}
export const known = (name: string) => name.split(/[:#]/)[0] in BOOK
export function make(name: string, light: boolean) {
  const [, base, , take, , arg] = /^([^:#]+)(#(\d+))?(:(.+))?$/.exec(name)!
  return BOOK[base](+(take ?? 0), (arg ?? '').split(',').map(Number), light)
}
