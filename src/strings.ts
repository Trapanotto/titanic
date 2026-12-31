import { rng } from './scalars.ts'

// An original waltz in E flat for two violins and cello, written for this
// project in the manner of a ship's quintet about 1912. It is heard in the
// reception room and, broken off, in the film.
export type Part = 0 | 1 | 2
export type StringNote = { beat: number; length: number; midi: number; part: Part; force: number }
// One bar: bass, the two inner voices, then the tune as [midi, beats].
type Bar = [bass: number, low: number, high: number, tune: [number, number][]]
const verse: Bar[] = [
  [
    51,
    58,
    67,
    [
      [75, 2],
      [74, 0.5],
      [75, 0.5],
    ],
  ],
  [
    46,
    58,
    67,
    [
      [79, 2],
      [75, 1],
    ],
  ],
  [
    53,
    60,
    68,
    [
      [77, 2],
      [72, 1],
    ],
  ],
  [46, 62, 68, [[74, 3]]],
  [
    46,
    62,
    68,
    [
      [77, 2],
      [76, 0.5],
      [77, 0.5],
    ],
  ],
  [
    53,
    62,
    68,
    [
      [80, 2],
      [74, 1],
    ],
  ],
  [
    51,
    58,
    67,
    [
      [79, 1.5],
      [77, 0.5],
      [75, 1],
    ],
  ],
  [43, 58, 67, [[70, 3]]],
  [
    48,
    60,
    67,
    [
      [84, 2],
      [83, 0.5],
      [84, 0.5],
    ],
  ],
  [
    43,
    60,
    67,
    [
      [87, 1.5],
      [84, 0.5],
      [79, 1],
    ],
  ],
  [
    44,
    60,
    68,
    [
      [80, 2],
      [84, 1],
    ],
  ],
  [
    53,
    60,
    68,
    [
      [77, 1],
      [80, 1],
      [72, 1],
    ],
  ],
  [
    46,
    58,
    67,
    [
      [79, 2],
      [70, 1],
    ],
  ],
  [
    46,
    62,
    68,
    [
      [74, 1],
      [77, 1],
      [74, 1],
    ],
  ],
  [51, 58, 67, [[75, 3]]],
  [
    46,
    58,
    62,
    [
      [70, 1],
      [72, 0.5],
      [74, 0.5],
      [77, 1],
    ],
  ],
]
export const bars = verse.length
export const waltz: StringNote[] = verse
  .flatMap(([bass, low, high, tune], bar) => {
    const at = bar * 3,
      // Phrases of four bars swell and fall.
      swell = 0.82 + 0.18 * Math.sin((((bar % 4) + 0.6) / 4) * Math.PI)
    const notes: StringNote[] = [{ beat: at, length: 1.7, midi: bass, part: 2, force: 0.9 * swell }]
    for (const b of [1, 2])
      for (const midi of [low, high])
        notes.push({ beat: at + b, length: 0.62, midi, part: 1, force: 0.42 * swell })
    let beat = at
    for (const [midi, length] of tune) {
      notes.push({ beat, length: length * 0.97, midi, part: 0, force: swell })
      beat += length
    }
    return notes
  })
  .sort((a, b) => a.beat - b.beat)
export const hertz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

// A bowed string: two slightly different saws through the resonances of the
// body, with a vibrato that sets in late. Returns the gain, to stop it early.
const body: Record<Part, [hz: number, q: number, gain: number][]> = {
  0: [
    [290, 2.4, 0.5],
    [470, 3, 0.62],
    [1050, 1.6, 0.5],
    [2420, 1.6, 0.29],
  ],
  1: [
    [250, 2.4, 0.6],
    [440, 3, 0.6],
    [880, 1.8, 0.47],
    [2300, 1.4, 0.2],
  ],
  2: [
    [105, 1.8, 0.9],
    [215, 2.4, 0.8],
    [381, 2.3, 0.54],
    [1300, 1.4, 0.16],
  ],
}
const random = rng(77)
export function bowed(
  c: BaseAudioContext,
  to: AudioNode,
  at: number,
  hz: number,
  length: number,
  gain: number,
  part: Part,
) {
  const out = c.createGain(),
    shake = c.createOscillator(),
    depth = c.createGain(),
    stop = at + length + 0.16
  const attack = Math.min(0.09, 0.3 * length)
  out.gain.setValueAtTime(0.0001, at)
  out.gain.linearRampToValueAtTime(gain * 0.8, at + attack)
  out.gain.linearRampToValueAtTime(gain, at + length * 0.55)
  out.gain.linearRampToValueAtTime(gain * 0.7, at + length)
  out.gain.linearRampToValueAtTime(0.0001, stop)
  shake.frequency.value = 4.9 + 0.8 * random()
  depth.gain.setValueAtTime(0, at)
  depth.gain.linearRampToValueAtTime(length > 0.45 ? hz * 0.0048 : 0, at + Math.min(0.4, length))
  shake.connect(depth)
  const bow = c.createGain()
  bow.gain.value = 0.36
  const nodes: OscillatorNode[] = [shake]
  for (const off of [-1, 1]) {
    const saw = c.createOscillator()
    saw.type = off < 0 ? 'sawtooth' : 'triangle'
    saw.frequency.value = hz * (1 + off * (0.0007 + 0.0009 * random()))
    depth.connect(saw.frequency)
    saw.connect(bow)
    nodes.push(saw)
  }
  for (const [f, q, level] of body[part]) {
    const filter = c.createBiquadFilter(),
      share = c.createGain()
    filter.type = 'bandpass'
    filter.frequency.value = f
    filter.Q.value = q
    share.gain.value = level
    bow.connect(filter).connect(share).connect(out)
  }
  out.connect(to)
  for (const node of nodes) {
    node.start(at)
    node.stop(stop)
  }
  return out
}
