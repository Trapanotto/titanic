import { rng } from './craft.ts'
import { bars, bowed, hertz, waltz, type Part } from './strings.ts'
import type { Sound } from './sound.ts'

// The trio in the reception room. One clock leads the sound and the bows. With
// sound it is the clock of the sound card, otherwise the pictures count.
const beat = 0.47
const loop = bars * 3 * beat
const rest = 7
const ahead = 0.28

export class Band {
  // Seconds into the piece; past `loop` the players turn the page.
  time = 2.5
  private began = NaN
  private planned = 0
  private round = 0
  private last = 0
  private bus?: { gain: GainNode; air: BiquadFilterNode; pan: StereoPannerNode }
  private card?: AudioContext
  private playing: GainNode[] = []
  get resting() {
    return this.time >= loop
  }
  private stage(c: AudioContext, out: AudioNode) {
    if (this.bus && this.card === c) return this.bus
    this.card = c
    const gain = c.createGain(),
      air = c.createBiquadFilter(),
      pan = c.createStereoPanner(),
      wet = c.createGain(),
      room = c.createConvolver()
    air.type = 'lowpass'
    air.Q.value = 0.3
    gain.gain.value = 0
    // A low, carpeted room answers briefly and without brilliance.
    const tail = c.createBuffer(2, Math.floor(c.sampleRate * 0.9), c.sampleRate),
      random = rng(41)
    for (const side of [0, 1]) {
      const data = tail.getChannelData(side)
      let soft = 0
      for (let i = 0; i < data.length; i++) {
        const age = i / data.length
        soft += (2 * random() - 1 - soft) * (0.55 - 0.4 * age)
        data[i] = soft * Math.exp(-age * 6.5)
      }
    }
    room.buffer = tail
    wet.gain.value = 0.42
    gain.connect(air).connect(pan).connect(out)
    air.connect(room).connect(wet).connect(out)
    return (this.bus = { gain, air, pan })
  }
  // `level` is the loudness at the ear, `clear` how much of the brilliance is
  // left, `side` where it comes from.
  update(dt: number, sound: Sound, level: number, clear = 1, side = 0) {
    const c = sound.ctx,
      running = c?.state === 'running' && sound.enabled && !!sound.ambientBus
    if (!running) {
      this.began = NaN
      this.time += dt
    } else {
      // After a menu the piece goes on where it stopped.
      if (c.currentTime - this.last > 0.5 || Number.isNaN(this.began)) {
        this.began = c.currentTime - this.time
        this.planned = this.time
      }
      this.time = c.currentTime - this.began
      this.last = c.currentTime
    }
    if (this.time > loop + rest) {
      this.time -= loop + rest
      this.began += loop + rest
      this.planned -= loop + rest
      this.round++
    }
    if (!running) return
    const { gain, air, pan } = this.stage(c, sound.ambientBus!)
    gain.gain.setTargetAtTime(level, c.currentTime, 0.18)
    air.frequency.setTargetAtTime(420 + 7000 * clear * clear, c.currentTime, 0.2)
    pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, side)), c.currentTime, 0.12)
    const until = this.time + ahead
    if (level > 0.002)
      for (const n of waltz) {
        const at = n.beat * beat
        if (at < this.planned || at >= until) continue
        // Three people never play quite together.
        const loose = 0.011 * Math.sin(n.beat * 7.3 + n.part * 2 + this.round)
        const voice = bowed(
          c,
          gain,
          Math.max(c.currentTime, this.began + at + loose),
          hertz(n.midi),
          n.length * beat,
          n.force * [0.3, 0.2, 0.34][n.part],
          n.part,
        )
        this.playing.push(voice)
        if (this.playing.length > 24) this.playing.shift()
      }
    this.planned = Math.max(this.planned, Math.min(until, loop + rest))
  }
  // Breaks off when somebody sits down at the piano, or the visitor leaves.
  hush() {
    const c = this.card
    if (c && this.bus) {
      this.bus.gain.gain.setTargetAtTime(0, c.currentTime, 0.12)
      for (const voice of this.playing) {
        voice.gain.cancelScheduledValues(c.currentTime + 0.3)
        voice.gain.setTargetAtTime(0, c.currentTime + 0.3, 0.05)
      }
      this.playing.length = 0
    }
    this.began = NaN
  }
  // The stroke that is being played: how far through it the bow is, its
  // direction, and the note under the left hand.
  stroke(part: Part) {
    const at = this.time / beat,
      list = strokes[part]
    let i = list.findIndex((s) => s.beat > at) - 1
    if (i < -1) i = list.length - 1
    const s = list[Math.max(0, i)]
    const done = Math.min(1, Math.max(0, (at - s.beat) / s.length))
    return { done: this.resting ? 1 : done, down: i % 2 === 0, midi: s.midi, length: s.length }
  }
}
const strokes = ([0, 1, 2] as Part[]).map((part) =>
  waltz.filter(
    (n, i) => n.part === part && !(i && waltz[i - 1].part === part && waltz[i - 1].beat === n.beat),
  ),
)
export const band = new Band()
