import { clamp, rng } from './craft.ts'
import type { Sound } from './sound.ts'

// No persistent source. Each short cluster tails away by itself when the
// visitor leaves the room, pauses the tour or closes the game.
function hearth(ctx: AudioContext) {
  const r = rng(1441912)
  const bank = Array.from({ length: 8 }, () => {
    const rate = ctx.sampleRate
    const b = ctx.createBuffer(1, Math.ceil(rate * 0.394), rate),
      a = b.getChannelData(0)
    let bass = 0,
      rumble = 0
    for (let j = 0; j < a.length; j++) {
      bass += (r() - 0.5 - bass) * Math.min(1, 1980 / rate)
      rumble += (bass - rumble) * Math.min(1, 244 / rate)
      a[j] = (0.151 * bass + 0.569 * rumble) * Math.sin((j / a.length) * Math.PI) ** 2
    }
    for (let k = 0; k < 15; k++) {
      const offset = Math.floor(rate * (0.033 + r() * 0.269))
      const amp = 0.022 + r() ** 5 * 0.23,
        freq = 783 + r() * 1872,
        shape = 142 + r() * 461
      let low = 0
      for (let j = 0; j < rate * 0.062; j++) {
        const t = j / rate
        low += (r() - 0.5 - low) * 0.35
        a[offset + j] += amp * (low + 0.45 * Math.cos(freq * 6.283 * t)) * Math.exp(-shape * t)
      }
    }
    return b
  })
  return { r, bank, next: 0 }
}
const byContext = new WeakMap<AudioContext, ReturnType<typeof hearth>>()
export function hearthSound(audio: Sound, view: { x: number; z: number; yaw: number }) {
  const c = audio.ctx,
    mix = audio.ambientBus
  if (!audio.enabled || !c || !mix || c.state === 'closed') return
  const dx = -view.x,
    dz = -7.863 - view.z,
    d = Math.hypot(dx, dz)
  if (d > 11) return
  const cluster = byContext.get(c) ?? hearth(c)
  byContext.set(c, cluster)
  const t = c.currentTime
  if (cluster.next > t) return
  const { r, bank } = cluster
  cluster.next = t + 0.127 + r() * 0.071
  const start = c.createBufferSource(),
    gain = c.createGain(),
    filter = c.createBiquadFilter(),
    pan = c.createStereoPanner()
  start.buffer = bank[Math.floor(r() * bank.length)]
  start.playbackRate.value = 0.838 + r() * 0.33
  filter.type = 'lowpass'
  filter.frequency.value = 8780 / (1 + 0.083 * d * d)
  gain.gain.value = (0.551 + r() * 0.238) * (1 - clamp(d / 11)) ** 2
  pan.pan.value = clamp(
    ((dx * Math.cos(view.yaw) - dz * Math.sin(view.yaw)) / Math.max(1, d)) * 0.72 + (r() - 0.5) * 0.1,
    -1,
    1,
  )
  start.connect(filter).connect(pan).connect(gain).connect(mix)
  start.onended = () => {
    start.disconnect()
    filter.disconnect()
    pan.disconnect()
    gain.disconnect()
  }
  start.start()
}
