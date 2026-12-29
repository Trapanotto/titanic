import { clamp, inLibrary, type Night } from './night.ts'

// Positive stereo pan points along the camera's right axis. Give each
// source a finite width so crossing its centre never snaps between ears.
export function bearing(x: number, z: number, yaw: number, width = 2) {
  return (x * Math.cos(yaw) - z * Math.sin(yaw)) / Math.hypot(x, z, width)
}

export function stereoField(name: string, game: Night, yaw: number, dawn = false) {
  const { x, z } = game.player
  const outside = dawn || game.aboard >= 0 ? 1 : clamp((-z - 1) / 10)
  const cabin = inLibrary(game.player) || z > 7
  const cutoff = (cabin ? 1050 : 2400) + outside * 14500
  switch (name) {
    case 'bell':
      return { pan: 0.9 * bearing(1.7 - x, 2 - z, yaw, 0.75), hz: Math.abs(z - 2) > 5 ? 2400 : 17000 }
    case 'wind':
      return { pan: 0.56 * bearing(4, -10, yaw), hz: cutoff }
    case 'engine':
      return { pan: 0.47 * bearing(-x, 24 - z, yaw), hz: 1800 }
    case 'ocean1':
      return { pan: 0.45 * bearing(-12, -5, yaw), hz: cutoff }
    case 'ocean3':
      return { pan: 0.62 * bearing(9, 4, yaw), hz: cutoff }
    case 'creak':
      return { pan: 0.66 * bearing(game.aboard === 0 ? -1 : 1, -1, yaw, 1), hz: 12000 }
    default:
      if (name.startsWith('wave'))
        return { pan: 0.78 * bearing(Number(name.slice(-1)) % 2 ? -9 : 9, -4, yaw), hz: cutoff }
      return
  }
}

type Channel = { name: string; pan: StereoPannerNode; filter: BiquadFilterNode }
export class NightStereo {
  private context?: AudioContext
  private channels = new Map<HTMLAudioElement, Channel>()
  private enabled = false
  private next = 0
  start(enabled: boolean) {
    this.enabled = enabled
    this.next = 0
    if (!enabled && !this.context) return
    try {
      const ctx = (this.context ??= new AudioContext())
      if (ctx.state !== 'running') void ctx.resume().catch(() => {})
      if (!enabled)
        for (const { pan, filter } of this.channels.values()) {
          pan.pan.cancelScheduledValues(0)
          filter.frequency.cancelScheduledValues(0)
          pan.pan.value = 0
          filter.frequency.value = ctx.sampleRate / 2
        }
    } catch {
      this.enabled = false
    }
  }
  attach(audio: HTMLAudioElement, name: string, game: Night, yaw: number) {
    const ctx = this.context
    if (!ctx || !this.enabled || this.channels.has(audio)) return
    const field = stereoField(name, game, yaw)
    if (!field) return
    try {
      const pan = ctx.createStereoPanner(),
        filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.Q.value = -3
      filter.frequency.value = field.hz
      pan.pan.value = field.pan
      filter.connect(pan).connect(ctx.destination)
      ctx.createMediaElementSource(audio).connect(filter)
      this.channels.set(audio, { name, pan, filter })
    } catch {
      // Unsupported media elements continue through their normal output.
    }
  }
  update(game: Night, yaw: number, dawn = false) {
    const ctx = this.context
    if (!ctx || !this.enabled || ctx.currentTime < this.next) return
    this.next = ctx.currentTime + 0.04
    for (const [audio, { name, pan, filter }] of this.channels) {
      if (audio.paused) continue
      const field = stereoField(name, game, yaw, dawn)!
      pan.pan.setTargetAtTime(field.pan, ctx.currentTime, 0.045)
      filter.frequency.setTargetAtTime(field.hz, ctx.currentTime, 0.075)
    }
  }
  pause() {
    if (this.context?.state === 'running') void this.context.suspend().catch(() => {})
  }
}
