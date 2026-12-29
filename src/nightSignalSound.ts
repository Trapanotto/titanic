import { signalTimes, type Night } from './night.ts'
import { climb } from './signalTiming.ts'

export type SignalSound = 'launch' | 'report'

// Track the active shell independently of the camera. Entering the deck or
// resuming a pause must not replay an earlier stage of the signal.
export class SignalSounds {
  private previous: number
  private launch: number | undefined
  constructor(game: Night) {
    this.previous = game.signalAge
    this.launch = signalTimes.findLast((t) => t <= game.minutes)
  }
  update(game: Night) {
    if (!Number.isFinite(game.signalAge)) return
    const launch = signalTimes.findLast((t) => t <= game.minutes)
    const before = launch === this.launch ? this.previous : -1
    this.previous = game.signalAge
    this.launch = launch
    if (launch === undefined || !game.canWatchSignal) return
    const index = signalTimes.indexOf(launch)
    const x = 7 - game.player.x
    const z = -35 - game.player.z
    const travel = Math.hypot(x, z, 3) / 343
    const dx = x + 6 + (index % 3) * 3
    const dz = z - 23
    const report = climb + Math.hypot(dx, dz, 34 + (index % 2) * 4) / 343
    if (before < report && game.signalAge >= report) return { kind: 'report' as const, x: dx, z: dz }
    if (before < travel && game.signalAge >= travel && game.signalAge < climb)
      return { kind: 'launch' as const, x, z }
  }
}

// A dry ignition, a narrowing rush of gas, then a separate low report
// with a short scattering of sparks. No extra media downloads.
export function signalSamples(kind: SignalSound, rate: number) {
  const out = new Float32Array(Math.ceil(rate * 1.8))
  let seed = 1912,
    low = 0,
    high = 0,
    deep = 0
  for (let i = 0; i < out.length; i++) {
    const t = i / rate
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const white = seed / 2147483648 - 1
    const cutoff = kind === 'launch' ? 750 + 2100 * t : 150 + 4400 * Math.exp(-8 * t)
    low += (white - low) * (1 - Math.exp((-2 * Math.PI * cutoff) / rate))
    high += (white - high) * (1 - Math.exp((-2 * Math.PI * 3000) / rate))
    deep += (white - deep) * (1 - Math.exp((-2 * Math.PI * 250) / rate))
    const fade = Math.min(1, t * 500, ((out.length - i) / rate) * 20)
    if (kind === 'launch') {
      out[i] =
        fade *
        (deep * 2.2 * Math.exp(-11 * t) + (low - deep) * Math.min(1, t * 8) * Math.exp(-1.6 * t) * 0.65)
    } else {
      const pop = t > 0.32 ? Math.exp(-115 * ((t - 0.32) % 0.173)) : 0
      const thud = Math.sin(2 * Math.PI * (37 * t + 11 * (1 - Math.exp(-6 * t))))
      out[i] =
        fade * ((low * 0.95 + thud * 0.3) * Math.exp(-4.2 * t) + (white - high) * pop * 0.14 * Math.exp(-t))
    }
  }
  return out
}
