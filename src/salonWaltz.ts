import {clipUrl} from './clips.ts'
import * as T from 'three'
import { Craft, clamp, group, type Tick } from './craft.ts'
import type { Walker } from './passages.ts'
import type { Sound } from './sound.ts'

type Note = { beat: number; midi: number; at: number; duration: number; velocity: number }
const bank = [
  [48, 'C3'],
  [57, 'A3'],
  [63, 'Ds4'],
  [69, 'A4'],
  [75, 'Ds5'],
] as const
const samples = new WeakMap<AudioContext, Promise<AudioBuffer[]>>()
function load(ctx: AudioContext) {
  let pending = samples.get(ctx)
  if (!pending) {
    pending = Promise.all(
      bank.map(async ([, name]) => {
        const response = await fetch(clipUrl('piano-'+name))
        if (!response.ok) throw Error(response.statusText)
        return ctx.decodeAudioData(await response.arrayBuffer())
      }),
    )
    samples.set(ctx, pending)
    pending.catch(() => samples.delete(ctx))
  }
  return pending
}

// Two original four-bar salon waltz cadences in E flat. Resolve to the tonic
// after a shortened second beat and a slight ritardando into the final chord.
export function salonWaltz(variation: number) {
  const notes: Note[] = []
  const speed = variation % 2 ? 0.399 : 0.379
  const add = (midi: number, beat: number, length: number, velocity: number, delay = 0) => {
    const at = beat * speed + 0.087 * Math.max(0, beat - 7) + delay
    notes.push({ beat: Math.round(beat * 2) / 2, midi, at, duration: length * speed, velocity })
  }
  for (const [beat, bass, third, fifth] of [
    [0, 51, 58, 63],
    [3, 44, 60, 63],
    [6, 46, 56, 62],
  ]) {
    add(bass, beat, 1.17, 0.66)
    for (const b of [1.024, 1.982]) {
      add(third, beat + b, 0.75, 0.368)
      add(fifth, beat + b, 0.76, 0.303, 0.014)
    }
  }
  const tune =
    variation % 2 ? [70, 75, 77, 79, 80, 79, 75, 74, 72, 70] : [67, 70, 75, 77, 75, 72, 70, 68, 65, 62]
  for (const [i, time] of [0, 0.523, 1.025, 2.04, 3.04, 4.024, 5.006, 6.014, 7.032, 8.037].entries()) {
    add(tune[i], time, i < 2 ? 0.467 : 0.857, 0.799 + 0.084 * Math.sin(2.66 * i), 0.008)
  }
  for (const [j, midi] of [39, 51, 58, 63, 67, variation % 2 ? 75 : 70].entries())
    add(midi, 9, 2.21, 0.449 + 0.043 * j, 0.017 * j)
  return notes
}

function play(sound: Sound, buffers: AudioBuffer[], notes: Note[], start: number) {
  const ctx = sound.ctx!,
    mix = ctx.createGain()
  mix.connect(sound.effectBus!)
  const sources = notes.map((note) => {
    const src = ctx.createBufferSource(),
      fader = ctx.createGain()
    let slot = 0
    for (let i = 1; i < bank.length; i++) {
      if (Math.abs(bank[i][0] - note.midi) < Math.abs(bank[slot][0] - note.midi)) slot = i
    }
    src.buffer = buffers[slot]
    src.playbackRate.value = 2 ** ((note.midi - bank[slot][0]) / 12)
    const t = start + note.at
    fader.gain.setValueAtTime(0.578 * note.velocity, t)
    fader.gain.setTargetAtTime(0, t + note.duration, note.at > 3.53 ? 0.215 : 0.081)
    src.connect(fader).connect(mix)
    src.start(t)
    src.stop(t + note.duration + 1.25)
    return src
  })
  return () => {
    mix.gain.setTargetAtTime(0, ctx.currentTime, 0.022)
    for (const source of sources) source.stop(ctx.currentTime + 0.133)
  }
}

export function keyboard(
  root: T.Group,
  ticks: Tick[],
  x: number,
  z: number,
  ebony: T.Material,
  natural: number,
  yaw = 0,
) {
  const keys = new Craft(),
    holder = group(root, x, 0, z)
  holder.rotation.y = yaw
  const numbers = [[], []] as number[][]
  for (let i = 0; i < 52; i++) {
    const u = (i - 25.5) * 0.024
    const midi = 21 + 12 * Math.floor(i / 7) + [0, 2, 3, 5, 7, 8, 10][i % 7]
    keys.box(natural, u, 0.758, 0.582, 0.023, 0.038, 0.181)
    numbers[0].push(midi)
    if (i !== 51 && [0, 2, 3, 5, 6].includes(i % 7)) {
      keys.box(ebony, u + 0.012, 0.784, 0.546, 0.014, 0.044, 0.11)
      numbers[1].push(midi + 1)
    }
  }
  keys.bake(holder)
  const pose = new Map<number, { m: T.InstancedMesh; idx: number; key: T.Matrix4 }>()
  for (const m of holder.children) {
    if (!(m instanceof T.InstancedMesh)) continue
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    const black = m.material === ebony
    m.name = black ? 'Obertasten' : 'Untertasten'
    numbers[black ? 1 : 0].forEach((midi, idx) => {
      const key = new T.Matrix4()
      m.getMatrixAt(idx, key)
      pose.set(midi, { m, idx, key })
    })
  }
  const stroke = new T.Matrix4()
  function depress(midi: number, amount: number) {
    const key = pose.get(midi)!
    stroke.copy(key.key)
    stroke.elements[13] -= amount * 0.009
    key.m.setMatrixAt(key.idx, stroke)
    key.m.instanceMatrix.needsUpdate = true
  }
  let variation = 0,
    request = 0,
    active: Note[] = [],
    started = 0
  let cancel: (() => void) | undefined, ctx: AudioContext | undefined
  const reset = () => {
    request++
    for (const n of active) depress(n.midi, 0)
    active = []
    cancel?.()
    cancel = ctx = undefined
  }
  root.addEventListener('removed', reset)
  const stool = (seat: { x: number; z: number }) =>
    Math.hypot(seat.x - x - Math.sin(yaw) * 1.095, seat.z - z - Math.cos(yaw) * 1.095) <= 0.044
  root.userData.pianoStool = stool
  root.userData.piano = async (seat: Walker | undefined, sound: Sound) => {
    reset()
    if (!seat || !stool(seat) || !sound.enabled) return
    sound.wake()
    if (!sound.ctx || !sound.mix) return
    const id = request
    const recordings = await load(sound.ctx).catch(() => undefined)
    if (!recordings || request !== id || !sound.enabled) return
    ctx = sound.ctx
    active = salonWaltz(variation++)
    started = ctx.currentTime + 0.065
    cancel = play(sound, recordings, active, started)
  }
  ticks.push(() => {
    if (!ctx || !active.length) return
    const time = ctx.currentTime - started
    for (let j = active.length - 1; j >= 0; j--) {
      const n = active[j],
        t = time - n.at
      if (t < -0.032) continue
      depress(n.midi, clamp((t + 0.032) / 0.039) * clamp((n.duration - t) / 0.061))
      if (t >= n.duration) active.splice(j, 1)
    }
  })
}
