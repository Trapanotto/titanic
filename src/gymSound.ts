import { rng } from './craft.ts'
import type { Sound } from './sound.ts'

export type Mechanism = 'chain' | 'slide' | 'saddle' | 'cam'
const recipes = {
  chain: { time: 0.131, modes: [907, 2048, 2963], decay: 42, noise: 25 },
  slide: { time: 0.66, modes: [188, 407, 712], decay: 12, noise: 4.8 },
  saddle: { time: 0.327, modes: [94, 246, 471], decay: 17, noise: 12 },
  cam: { time: 0.446, modes: [142, 224, 398], decay: 14, noise: 8 },
}
function makeBeat(ctx: AudioContext, kind: Mechanism) {
  const random = rng(1912)
  const { time, modes, decay, noise } = recipes[kind]
  const b = ctx.createBuffer(1, Math.ceil(time * ctx.sampleRate), ctx.sampleRate)
  const data = b.getChannelData(0)
  let low = 0,
    high = 0
  for (let j = 0; j < data.length; j++) {
    const t = j / ctx.sampleRate
    const white = random() * 2 - 1
    low += (white - low) * 0.073
    high += (white - high) * 0.44
    const rattle = kind === 'slide' ? Math.sin(t * 24 + Math.sin(t * 18)) ** 2 : 0.48
    let pulse = (high - low) * Math.exp(-t * noise) * (0.16 + rattle) * 0.38
    for (let i = 0; i < modes.length; i++) {
      const attack = t - (i === 2 ? 0.019 : 0)
      if (attack > 0)
        pulse +=
          (Math.sin(2 * Math.PI * modes[i] * attack) * Math.exp(-attack * decay * (i + 1)) * 0.29) / (1 + i)
    }
    data[j] = pulse * Math.min(1, t * 4400, (time - t) * 160)
  }
  return b
}
const buffers = new WeakMap<AudioContext, Map<Mechanism, AudioBuffer>>()

// Crossings of the crank, rather than a wall clock, drive each strike. A
// rowing slide reverses twice a stroke. The bicycle has a chain tick train.
export function trainingBeat(audio: Sound, kind: Mechanism, before: number, phase: number, weight: number) {
  const c = audio.ctx,
    mix = audio.effectBus
  if (!audio.enabled || !c || !mix || c.state === 'closed' || weight < 0.11) return
  const count = kind === 'chain' ? 9 : 1
  const index = (p: number) => Math.floor((p * count) / Math.PI + 0.5)
  const beat = index(phase)
  if (index(before) === beat) return
  const bank = buffers.get(c) ?? new Map<Mechanism, AudioBuffer>()
  buffers.set(c, bank)
  const source = c.createBufferSource(),
    gain = c.createGain(),
    pan = c.createStereoPanner()
  const clip = bank.get(kind) ?? makeBeat(c, kind)
  bank.set(kind, clip)
  source.buffer = clip
  source.playbackRate.value = (0.72 + 0.28 * weight) * (1 + 0.044 * Math.sin(beat * 14))
  pan.pan.value = beat % 2 ? 0.18 : -0.18
  gain.gain.value = weight * (kind === 'chain' ? 0.083 : 0.21) * (beat % 2 ? 0.87 : 1)
  source.connect(gain).connect(pan).connect(mix)
  source.onended = () => {
    source.disconnect()
    gain.disconnect()
    pan.disconnect()
  }
  source.start()
  if (kind !== 'chain')
    audio.samples?.play('wood', 0.087 * weight, pan.pan.value, kind === 'slide' ? 1.17 : 0.89, 0.029, 0.234)
}
