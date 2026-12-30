import { limitedHardware } from './renderLimits.ts'
import { onPhone } from './assets.ts'
import { clipUrl, effects } from './clips.ts'
import type { Period } from './routines.ts'
import { ambientTarget } from './ambientTarget.ts'
import { clamp, rng } from './craft.ts'
import { hallDeck } from './manifest.ts'

export type Listener = {
  period?: Period
  fire?: { x: number; y: number; z: number; phase: number }
  section?: number
  listenerY?: number
  x: number
  z: number
  yaw: number
  wet: boolean
  submerged: number
  running: boolean
  crawl?: boolean
  tap: boolean
  cabin: boolean
  gallery: boolean
  breeze: number
  pool: boolean
}
export class Foley {
  buffers = new Map<string, AudioBuffer>()
  wind: GainNode
  motor: GainNode
  waves: GainNode
  filter: BiquadFilterNode
  bass: BiquadFilterNode
  ctx: AudioContext
  mix: GainNode
  step = 0
  stride = 0
  next = 0
  count = 0
  random = rng(73802)
  private blocked?: Promise<void>
  private resume?: () => void
  pauseLoading(paused: boolean) {
    if (paused && !this.blocked) {
      this.blocked = new Promise<void>((resolve) => {
        this.resume = resolve
      })
    } else if (!paused && this.blocked) {
      this.blocked = undefined
      this.resume?.()
      this.resume = undefined
    }
  }
  constructor(c: AudioContext, mix: GainNode, ambience = mix) {
    this.ctx = c
    this.mix = mix
    this.wind = c.createGain()
    this.motor = c.createGain()
    this.waves = c.createGain()
    this.filter = c.createBiquadFilter()
    this.bass = c.createBiquadFilter()
    this.wind.connect(this.filter)
    this.waves.connect(this.filter)
    this.filter.connect(ambience)
    this.motor.connect(this.bass).connect(ambience)
    this.wind.gain.value = this.motor.gain.value = this.waves.gain.value = 0
    this.pauseLoading(document.hidden)
  }
  private limited = onPhone() || limitedHardware()
  private remaining = new Set(effects)
  private queue: string[] = []
  private pending = 0
  private prepared?: boolean
  prepare(film: boolean) {
    // Only FilmSound plays the impact. In turn, the film uses no footsteps,
    // doors or room noises. Both modes share the same sea and engine loops.
    if (this.prepared === film || !this.remaining.size) return
    this.prepared = film
    const first = ['wind', 'engine', 'step1', 'step2', 'step3', 'step4', 'wood']
    const names = !this.limited
      ? effects
      : film
        ? ['wind', 'engine', 'bell', 'impact', 'splash', ...effects.filter((n) => /^(wave|ocean)/.test(n))]
        : [...first, ...effects.filter((n) => n !== 'impact')]
    // Promote new cues ahead of the previous mode's backlog.
    this.queue.unshift(...names.filter((name) => this.remaining.delete(name)))
    // A quick switch can happen while the other mode is still downloading.
    // Reuse active consumers and keep the same concurrency budget.
    const parallel = this.limited ? 3 : effects.length
    while (this.queue.length && this.pending < parallel) void this.consume()
  }
  private async consume() {
    this.pending++
    while (this.queue.length) {
      const name = this.queue.shift()!
      while (this.blocked) await this.blocked
      await this.load(name)
    }
    this.pending--
  }
  async load(name: string) {
    try {
      const res = await fetch(clipUrl(name))
      if (!res.ok) return
      const buf = await this.ctx.decodeAudioData(await res.arrayBuffer())
      this.buffers.set(name, buf)
      if (name === 'wind' || name === 'engine') {
        const s = this.ctx.createBufferSource()
        s.buffer = buf
        s.loop = true
        s.playbackRate.value = name === 'wind' ? 0.96 : 0.92
        s.connect(name === 'wind' ? this.wind : this.motor)
        s.start()
      }
    } catch {
      /* The synthetic ambience also works without a decoder. */
    }
  }
  play(name: string, volume: number, pan = 0, rate = 1, start = 0, length = 0, out = this.mix, low = 18200) {
    const buf = this.buffers.get(name)
    if (!buf) return false
    const c = this.ctx,
      src = c.createBufferSource(),
      g = c.createGain(),
      p = c.createStereoPanner(),
      f = c.createBiquadFilter()
    src.buffer = buf
    src.playbackRate.value = rate
    p.pan.value = clamp(pan, -1, 1)
    f.frequency.value = low
    const span = (length || buf.duration - start) / rate,
      now = c.currentTime
    g.gain.setValueAtTime(0, now)
    g.gain.linearRampToValueAtTime(volume, now + Math.min(0.012, span * 0.16))
    g.gain.setValueAtTime(volume, now + span * 0.79)
    g.gain.linearRampToValueAtTime(0, now + span)
    src.connect(g).connect(f).connect(p).connect(out)
    src.start(now, start, length || buf.duration - start)
    return true
  }
  iron(gain: number, pan: number, rate: number, duration: number) {
    const c = this.ctx,
      now = c.currentTime,
      p = c.createStereoPanner()
    p.pan.value = pan
    p.connect(this.mix)
    const tones = [154, 372, 818, 1270, 2455]
    for (const [i, hz] of tones.entries()) {
      const osc = c.createOscillator(),
        v = c.createGain()
      osc.frequency.value = hz * rate
      osc.connect(v).connect(p)
      v.gain.value = 0.0001
      v.gain.linearRampToValueAtTime(gain / (1 + i * 0.75), now + 0.003)
      v.gain.exponentialRampToValueAtTime(0.0001, now + duration / (1 + i * 0.19))
      osc.start(now)
      osc.stop(now + duration)
    }
  }
  update(id: string, open: boolean, hot: boolean, t: number, paused: boolean, move: boolean, s?: Listener) {
    const now = this.ctx.currentTime
    const wet = s?.wet,
      sub = s?.submerged || 0,
      deck = hallDeck(id)
    const transmission = Math.exp(-(s?.section ?? 0) * 0.217)
    const machinery = deck < 0 ? 0 : (deck / 9) ** 2 * Math.exp(-Math.abs((s?.x || 0) + 23) / 63)
    const quiet = s?.cabin,
      air = s?.breeze ?? 0
    const stop = id === 'film' ? 1 - clamp((t - 12) / 10) : 1
    const wind = (open ? (wet ? 0.56 : 1.13) : 0.032 + 0.592 * air) * (1 + 0.16 * Math.sin(t * 0.44))
    // In the film the night is calm: wind and waves leave room for the ship.
    const calm = id === 'film' ? 0.42 : 1
    ambientTarget(this.wind.gain, paused ? 0 : wind * calm, now, 0.29)
    ambientTarget(
      this.motor.gain,
      paused ? 0 : (hot ? 0.194 * transmission : open ? 0.019 : 0.034 + 0.106 * machinery) * stop,
      now,
      0.32,
    )
    ambientTarget(this.bass.frequency, hot ? 7400 * transmission : 135 + machinery * 1070, now, 0.25)
    ambientTarget(
      this.filter.frequency,
      open ? 14000 - 13790 * sub : quiet ? (s?.gallery ? 691 : 210) + air * 9180 : 522 + air * 8800,
      now,
      0.09,
    )
    ambientTarget(
      this.waves.gain,
      paused
        ? 0
        : wet
          ? 2.27
          : open
            ? 1.14 * calm
            : s?.pool
              ? 0.83
              : quiet
                ? (s?.gallery ? 0.234 : 0.079) + 0.722 * air
                : 0.162 + 0.69 * air,
      now,
      0.19,
    )
    if (paused) return
    if (now >= this.next) {
      const type = this.count++ % 2 ? 'wave' : 'ocean'
      const pan = s ? Math.cos(s.yaw) * 0.47 * Math.sign(s.z) : 0
      this.play(
        type + (1 + Math.floor(this.random() * 4)),
        0.61,
        pan + this.random() * 0.69 - 0.345,
        0.73 + this.random() * 0.35,
        0,
        0,
        this.waves,
      )
      this.next = now + (wet ? 0.74 : 1.21) + this.random() * 0.51
    }
    if (move && now >= this.stride) {
      const i = this.step++ % 4,
        rate = (s?.running ? 1.123 : 0.956) + this.random() * 0.11
      const pan = i % 2 ? 0.123 : -0.123
      if (s?.crawl) this.play('step' + (i + 1), 1.12, pan, rate * 0.82, 0, 0, this.mix, 1550)
      else if (hot) {
        this.play('step' + (i + 1), 2.83, pan, rate * 1.157)
        this.iron(0.026, pan, rate, 0.193)
      } else if (open || s?.gallery || id === 'bridge' || id === 'gym') {
        this.play('wood', s?.gallery ? 0.55 : 0.81, pan, rate, [0.12, 0.619, 1.13, 1.649][i], 0.368)
      } else {
        this.play('step' + (i + 1), quiet ? 1.89 : 3.27, pan, rate, 0, 0, this.mix, deck >= 5 ? 7400 : 2800)
      }
      this.stride = now + (s?.crawl ? 0.574 : s?.running ? 0.254 : 0.407)
    }
  }
}
