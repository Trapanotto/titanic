import { cue } from './clips.ts'
import { clamp, rng } from './scalars.ts'
import { strike } from './bell.ts'
import { fadeAt } from './sequence.ts'
import { rockets } from './signalTiming.ts'
import { bowed, hertz, waltz, type Part } from './strings.ts'
import { blows, bursts, calved } from './impactTiming.ts'

// The sound of the film. What is heard follows the same tables that move the
// picture. Long sounds are levels over film time; blows are single events that
// sound only when the film runs past them, never when somebody drags the slider.
type Kind =
  | 'bell'
  | 'impact'
  | 'ice'
  | 'patter'
  | 'plunge'
  | 'creak'
  | 'groan'
  | 'snap'
  | 'spark'
  | 'crack'
  | 'fuse'
  | 'fall'
  | 'gulp'
  | 'rocket'
  | 'report'
  | 'bow'
export type Cue = [
  at: number,
  kind: Kind,
  force: number,
  pan?: number,
  pitch?: number,
  length?: number,
  part?: Part,
]
const rand = rng(414)
const many = (from: number, to: number, n: number, make: (t: number, i: number) => Cue) =>
  Array.from({ length: n }, (_, i) => make(from + ((i + 0.15 + 0.7 * rand()) * (to - from)) / n, i))

// The ship's band plays on the boat deck. Under the roar of the steam nobody
// hears it; when that dies away it is suddenly there. One after the other the
// players stop, and the last breaks off in the middle of a phrase.
const beat = 0.5,
  bandFrom = 31.4,
  leaves = [53.1, 47.6, 50.6]
const band = waltz
  .map((n): Cue => {
    const at = bandFrom + n.beat * beat * (1 + n.beat * 0.0012)
    // The first bars are only there for whoever knows what to listen for.
    const near = 0.35 + 0.65 * fadeAt(33, 41, at)
    return [
      at,
      'bow',
      0.5 * n.force * near,
      [0.12, 0.02, 0.2][n.part],
      hertz(n.midi),
      n.length * beat,
      n.part,
    ]
  })
  .filter(([at, , , , , , part]) => at < leaves[part!])

const timeline: Cue[] = [
  ...band,
  // The report takes its time over the water.
  ...rockets.flatMap(({ launch, burst }): Cue[] => [
    [launch, 'rocket', 0.5, 0.15],
    [burst + 0.36, 'report', 0.62, 0.15],
  ]),
  // Three strokes from the crow's nest: something ahead.
  [5.15, 'bell', 0.8],
  [5.77, 'bell', 0.8],
  [6.38, 'bell', 1],
  [13.22, 'impact', 1, -0.15],
  ...calved.map(({ strikes, size }): Cue => [strikes, 'plunge', 0.42 * size, -0.3, 1.25]),
  // Lumps that land on the boat deck and burst.
  ...many(16, 20.2, 26, (t, i) => [t, i % 3 ? 'patter' : 'ice', 0.35 + 0.5 * rand(), 0.5 * rand() - 0.1]),
  // The falls of the lifeboat run through their blocks until she is afloat.
  ...many(28.5, 34, 13, (t) => [t, 'creak', 0.4 + 0.4 * rand(), 0.35 * rand() - 0.1, 0.85 + 0.4 * rand()]),
  [34.5, 'plunge', 0.4, 0.1, 1.3],
  // The hull begins to work.
  [37.4, 'groan', 0.5, 0.3, 1],
  [41.1, 'groan', 0.45, -0.2, 1.2],
  [44.3, 'groan', 0.6, 0.1, 0.86],
  [47, 'groan', 0.7, 0.2, 1.1],
  [51.6, 'groan', 0.8, -0.1, 0.8],
  [53.5, 'groan', 1, 0, 0.7],
  // Stays part before a funnel goes over.
  [48.45, 'snap', 0.7, -0.3, 1],
  [48.62, 'snap', 0.9, 0.2, 0.8],
  [51.5, 'snap', 0.7, 0.3, 1.1],
  [51.78, 'snap', 0.6, -0.1, 0.9],
  [55.5, 'snap', 0.8, 0.2, 0.9],
  ...blows.map(([start, , , speed, , strength]): Cue => [
    start,
    'plunge',
    0.5 + (strength * speed) / 90,
    0.1,
    0.72,
  ]),
  [53.31, 'fuse', 0.5],
  [53.89, 'fuse', 1],
  // She breaks.
  [54.94, 'crack', 1, 0, 1],
  [55.3, 'crack', 0.7, 0.3, 1.3],
  [55.72, 'crack', 0.85, -0.3, 0.85],
  [56.1, 'crack', 0.6, 0.1, 1.15],
  ...[55.05, 55.2, 55.42, 55.68, 55.95, 56.2].map((t): Cue => [t, 'spark', 0.6, 0.4 * rand() - 0.2]),
  // The after part drops back on to the sea.
  [56.35, 'plunge', 1.1, 0, 0.55],
  [57.7, 'gulp', 0.7, 0.32],
  [58.7, 'gulp', 0.6, 0.1],
  [59.7, 'plunge', 0.8, 0.1, 0.6],
  // Everything that was not bolted down goes through the stern as it rears.
  ...many(60.6, 66.6, 15, (t) => [t, 'fall', 0.4 + 0.6 * rand(), 0.5 * rand() - 0.25, 0.7 + 0.7 * rand()]),
  [61.6, 'groan', 1, -0.2, 0.75],
  [64.4, 'groan', 0.9, 0.1, 0.62],
  [67.3, 'groan', 0.8, 0, 0.66],
  [70.2, 'groan', 0.5, 0, 0.55],
  ...bursts.map(([, start, , , , speed, strength]): Cue => [start, 'gulp', (speed * strength) / 13, -0.1]),
]
export const cues = timeline.sort((a, b) => a[0] - b[0])

const between = (t: number, a: number, b: number, c: number, d: number) =>
  fadeAt(a, b, t) * (1 - fadeAt(c, d, t))
// Levels of the long sounds.
export function levelsAt(t: number) {
  return {
    // Plates and ice under each other. It judders rather than hisses.
    grind:
      between(t, 13.18, 13.35, 17.4, 20.4) *
      (0.62 + 0.24 * Math.sin(t * 37) * Math.sin(t * 5.3) + 0.14 * Math.sin(t * 71)),
    // Steam roars off once the engines have stopped, until the boats are down.
    steam: between(t, 20.6, 22.4, 30, 41) * (t < 28 || t > 35 ? 1 : 0.62),
    // The sea finds its way in, over the bow, then along the whole ship.
    rush:
      0.3 * between(t, 35, 38, 73.8, 76) +
      0.3 * between(t, 47, 52, 73, 75.4) +
      0.4 * between(t, 54.9, 56.3, 59.4, 61.5) +
      0.42 * between(t, 61, 63, 71, 74.4),
    // Steel giving way, felt more than heard.
    rumble:
      0.22 * between(t, 47, 51, 54, 55) +
      between(t, 54.8, 55, 56.6, 59.4) +
      0.5 * between(t, 60.4, 62.5, 69.4, 73.4),
  }
}

export class FilmSound {
  private readonly c: BaseAudioContext
  private readonly noise: AudioBuffer
  private readonly dry: GainNode
  private readonly far: GainNode
  private readonly out: GainNode
  private readonly long: Record<keyof ReturnType<typeof levelsAt>, GainNode>
  private last = NaN
  private n = 0
  private readonly samples?: ReadonlyMap<string, AudioBuffer>
  constructor(
    c: BaseAudioContext,
    noise: AudioBuffer,
    bus: AudioNode,
    samples?: ReadonlyMap<string, AudioBuffer>,
  ) {
    this.samples = samples
    this.c = c
    this.noise = noise
    this.out = c.createGain()
    this.out.connect(bus)
    this.dry = c.createGain()
    this.dry.connect(this.out)
    // Over open water a blow rolls away for some seconds.
    const tail = c.createBuffer(2, Math.floor(c.sampleRate * 2.8), c.sampleRate),
      random = rng(1404)
    for (const channel of [0, 1]) {
      const data = tail.getChannelData(channel)
      let soft = 0
      for (let i = 0; i < data.length; i++) {
        const age = i / data.length
        // High notes die first.
        soft += (2 * random() - 1 - soft) * (0.5 - 0.42 * age)
        data[i] = soft * Math.exp(-age * 5.2) * Math.min(1, i / (c.sampleRate * 0.03))
      }
    }
    const echo = c.createConvolver()
    echo.buffer = tail
    this.far = c.createGain()
    this.far.gain.value = 0.37
    this.far.connect(echo).connect(this.out)
    this.long = {
      grind: this.layer([
        ['bandpass', 170, 1.6, 2.6],
        ['bandpass', 420, 2.4, 1.5],
        ['bandpass', 1150, 2, 0.5],
      ]),
      steam: this.layer([
        ['bandpass', 1500, 0.6, 0.52],
        ['bandpass', 3600, 0.7, 0.32],
      ]),
      rush: this.layer([
        ['lowpass', 380, 0.3, 0.8],
        ['bandpass', 1100, 0.6, 0.3],
      ]),
      rumble: this.layer([
        ['lowpass', 72, 0.8, 4.2],
        ['bandpass', 190, 1.4, 1],
      ]),
    }
  }
  private layer(bands: [BiquadFilterType, number, number, number][]) {
    const { c } = this
    const volume = c.createGain()
    volume.gain.value = 0
    for (const [i, [type, hz, q, gain]] of bands.entries()) {
      const src = c.createBufferSource(),
        filter = c.createBiquadFilter(),
        part = c.createGain()
      src.buffer = this.noise
      src.loop = true
      filter.type = type
      filter.frequency.value = hz
      filter.Q.value = q
      part.gain.value = gain
      src.connect(filter).connect(part).connect(volume)
      src.start(0, i * 1.7)
    }
    volume.connect(this.dry)
    return volume
  }
  // Music from somewhere on board: the wind takes the high notes, and more comes
  // back from the water than straight from the players.
  private stage?: AudioNode
  private deck() {
    if (this.stage) return this.stage
    const { c } = this,
      air = c.createBiquadFilter(),
      straight = c.createGain(),
      wide = c.createGain()
    air.type = 'lowpass'
    air.frequency.value = 2100
    air.Q.value = 0.4
    straight.gain.value = 0.42
    wide.gain.value = 0.5
    air.connect(straight).connect(this.dry)
    air.connect(wide).connect(this.far)
    return (this.stage = air)
  }
  // `t` is film time, `when` the time of the sound card.
  update(t: number, when: number, paused: boolean) {
    this.out.gain.setTargetAtTime(paused ? 0 : 1, when, 0.05)
    const now = levelsAt(t)
    for (const key of Object.keys(now) as (keyof typeof now)[])
      this.long[key].gain.setTargetAtTime(paused ? 0 : now[key] * 0.3, when, key === 'grind' ? 0.012 : 0.12)
    if (paused) return
    // A slow computer may skip a few pictures. A larger step is the slider.
    if (t > this.last && t - this.last < 0.5)
      for (const cue of cues)
        if (cue[0] > this.last && cue[0] <= t)
          // Music keeps its own beat, whatever the pictures do: a tenth of a second
          // late, but always the same.
          this.sound(cue, cue[1] === 'bow' ? when + 0.1 + Math.max(-0.1, cue[0] - t) : when)
    this.last = t
  }
  leave(when: number) {
    this.last = NaN
    this.out.gain.setTargetAtTime(0, when, 0.08)
  }
  // Noise through a filter that glides, with a sharp or a soft beginning.
  private burst(
    to: AudioNode,
    at: number,
    gain: number,
    [type, from, end, q]: [BiquadFilterType, number, number, number],
    attack: number,
    length: number,
  ) {
    const { c } = this
    const src = c.createBufferSource(),
      filter = c.createBiquadFilter(),
      v = c.createGain()
    src.buffer = this.noise
    filter.type = type
    filter.Q.value = q
    filter.frequency.setValueAtTime(from, at)
    filter.frequency.exponentialRampToValueAtTime(end, at + length)
    v.gain.setValueAtTime(0.0001, at)
    v.gain.linearRampToValueAtTime(gain, at + attack)
    v.gain.exponentialRampToValueAtTime(0.0001, at + length)
    src.connect(filter).connect(v).connect(to)
    src.start(at, (this.n++ * 0.77) % 4)
    src.stop(at + length)
  }
  private ring(
    to: AudioNode,
    at: number,
    gain: number,
    from: number,
    end: number,
    attack: number,
    length: number,
    type: OscillatorType = 'sine',
  ) {
    const { c } = this
    const osc = c.createOscillator(),
      v = c.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(from, at)
    osc.frequency.exponentialRampToValueAtTime(end, at + length)
    v.gain.setValueAtTime(0.0001, at)
    v.gain.linearRampToValueAtTime(gain, at + attack)
    v.gain.exponentialRampToValueAtTime(0.0001, at + length)
    osc.connect(v).connect(to)
    osc.start(at)
    osc.stop(at + length)
  }
  private sound([, kind, force, pan = 0, pitch = 1, length = 1, part = 0]: Cue, at: number) {
    const { c } = this
    if (kind === 'bow') return void bowed(c, this.deck(), at, pitch, length, force, part)
    const to = c.createStereoPanner()
    to.pan.value = clamp(pan, -1, 1)
    to.connect(this.dry)
    to.connect(this.far)
    const p = pitch,
      f = force
    if (kind === 'bell') {
      if (!cue(c, to, this.samples?.get('bell'), at, f * 0.74)) strike(c, to, at, f)
    } else if (kind === 'impact') {
      if (cue(c, to, this.samples?.get('impact'), at, f * 0.86, p)) return
      this.ring(to, at, 0.6 * f, 74, 27, 0.02, 2.4)
      this.burst(to, at, 1.1 * f, ['lowpass', 900, 70, 0.7], 0.012, 2.1)
      this.burst(to, at, 0.5 * f, ['bandpass', 2300, 500, 1.2], 0.004, 0.55)
    } else if (kind === 'ice') {
      this.burst(to, at, 0.5 * f, ['bandpass', 640, 260, 1.8], 0.002, 0.16)
      for (let i = 0; i < 4; i++)
        this.burst(
          to,
          at + 0.03 + i * 0.047,
          0.22 * f,
          ['bandpass', 3100 + 700 * (i % 3), 2600, 5],
          0.001,
          0.07,
        )
    } else if (kind === 'patter')
      this.burst(to, at, 0.32 * f, ['bandpass', 2300 + 1900 * f, 1900, 4], 0.001, 0.09)
    else if (kind === 'plunge') {
      cue(c, to, this.samples?.get('splash'), at, f * 0.42, p * 0.84)
      // First the slap, then the water that comes down again.
      this.ring(to, at, 0.42 * f, 92 * p, 30 * p, 0.012, 1.1 + 0.9 * f)
      this.burst(to, at, 0.95 * f, ['lowpass', 2600 * p, 180 * p, 0.5], 0.016, 1 + 1.3 * f)
      this.burst(to, at + 0.18, 0.4 * f, ['bandpass', 3400 * p, 900 * p, 0.5], 0.35, 1.3 + 1.9 * f)
    } else if (kind === 'creak') {
      // Rope and block: a string of short catches.
      const beats = 7 + Math.floor(6 * f)
      for (let i = 0; i < beats; i++)
        this.burst(
          to,
          at + i * 0.031 * (1 + i * 0.05),
          0.55 * f,
          ['bandpass', (560 + 26 * i) * p, 520 * p, 9],
          0.002,
          0.045,
        )
    } else if (kind === 'groan') {
      // A long plate under load sings through its own resonances and slides.
      const length = 2.4 + 0.8 * f
      const wave = c.createOscillator(),
        shake = c.createOscillator(),
        depth = c.createGain(),
        v = c.createGain()
      wave.type = 'sawtooth'
      wave.frequency.setValueAtTime(58 * p, at)
      wave.frequency.linearRampToValueAtTime(83 * p, at + length * 0.42)
      wave.frequency.linearRampToValueAtTime(47 * p, at + length)
      shake.frequency.value = 5.7 * p
      depth.gain.value = 3.4
      shake.connect(depth).connect(wave.frequency)
      v.gain.setValueAtTime(0.0001, at)
      v.gain.linearRampToValueAtTime(0.72 * f, at + length * 0.35)
      v.gain.linearRampToValueAtTime(0.0001, at + length)
      for (const [hz, q, gain] of [
        [165, 7, 1],
        [317, 11, 0.8],
        [540, 13, 0.36],
        [905, 15, 0.14],
      ]) {
        const body = c.createBiquadFilter(),
          part = c.createGain()
        body.type = 'bandpass'
        body.Q.value = q
        body.frequency.setValueAtTime(hz * p, at)
        body.frequency.linearRampToValueAtTime(hz * p * 1.17, at + length)
        part.gain.value = gain
        wave.connect(body).connect(part).connect(v)
      }
      v.connect(to)
      for (const node of [wave, shake]) {
        node.start(at)
        node.stop(at + length)
      }
    } else if (kind === 'snap') {
      this.burst(to, at, 1.1 * f, ['bandpass', 2900 * p, 900 * p, 0.9], 0.001, 0.14)
      // The free end of the wire whips past.
      this.ring(to, at, 0.12 * f, 880 * p, 196 * p, 0.002, 0.5, 'triangle')
    } else if (kind === 'spark') {
      for (let i = 0; i < 6; i++)
        this.burst(
          to,
          at + i * 0.024 + 0.011 * (i % 2),
          0.32 * f,
          ['highpass', 2600, 4200, 0.7],
          0.001,
          0.028,
        )
      this.ring(to, at, 0.05 * f, 100, 98, 0.004, 0.22, 'sawtooth')
    } else if (kind === 'crack') {
      this.burst(to, at, 1.2 * f, ['bandpass', 1500 * p, 260 * p, 0.6], 0.002, 0.5)
      this.burst(to, at + 0.05, 1.1 * f, ['lowpass', 620 * p, 60, 0.8], 0.02, 2.6)
      this.ring(to, at, 0.5 * f, 66 * p, 25, 0.01, 2.2)
      // Rivets let go one after the other along the seam.
      for (let i = 0; i < 9; i++)
        this.burst(
          to,
          at + 0.07 + i * i * 0.0085,
          0.42 * f,
          ['bandpass', (1900 + 230 * (i % 4)) * p, 1100, 6],
          0.001,
          0.06,
        )
    } else if (kind === 'fuse') {
      this.burst(to, at, 0.4 * f, ['bandpass', 1300, 500, 1.5], 0.002, 0.12)
      // The dynamos run down.
      if (f > 0.9) this.ring(to, at, 0.05, 212, 34, 0.03, 2.2, 'triangle')
    } else if (kind === 'fall') {
      this.burst(to, at, 0.95 * f, ['bandpass', 330 * p, 120 * p, 1.3], 0.004, 0.45)
      for (const hz of [231, 517, 868]) this.ring(to, at, (38 / hz) * f, hz * p, hz * p * 0.985, 0.002, 0.42)
    } else if (kind === 'rocket') {
      this.burst(to, at, 0.5 * f, ['bandpass', 700, 3800, 0.7], 0.05, 1.7)
      this.burst(to, at, 0.7 * f, ['lowpass', 900, 200, 0.6], 0.01, 0.35)
    } else if (kind === 'report') {
      this.burst(to, at, 1.2 * f, ['lowpass', 3400, 110, 0.5], 0.002, 1.5)
      this.ring(to, at, 0.5 * f, 105, 32, 0.004, 0.8)
      // The stars crackle as they sink.
      for (let i = 0; i < 9; i++)
        this.burst(
          to,
          at + 0.35 + i * 0.13 + 0.05 * (i % 3),
          0.06 * f,
          ['highpass', 2800, 3600, 0.6],
          0.002,
          0.05,
        )
    } else {
      // Air that comes up from below.
      this.burst(to, at, 1.1 * f, ['lowpass', 260, 900, 1], 0.22, 1.7)
      for (let i = 0; i < 5; i++)
        this.ring(to, at + 0.1 + i * 0.13, 0.11 * f, 74 + 17 * ((i * 3) % 5), 150 + 30 * i, 0.03, 0.2)
    }
  }
}
