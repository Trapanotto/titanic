import { signalSamples, type SignalSound } from './nightSignalSound.ts'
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

export function guideCue(angle: number, distance: number) {
  const pan = Math.sin(angle)
  const forward = Math.cos(angle)
  const behind = forward < -1e-6
  const text =
    Math.abs(pan) < 0.22
      ? behind
        ? 'Hinter dir'
        : 'Geradeaus'
      : Math.abs(forward) <= 1e-6
        ? pan < 0
          ? 'Links'
          : 'Rechts'
        : (behind ? 'Hinten ' : 'Vorne ') + (pan < 0 ? 'links' : 'rechts')
  return { pan, behind, text, interval: 0.65 + clamp(distance / 12) * 1.35 }
}

type Channel = { name: string; pan: StereoPannerNode; filter: BiquadFilterNode }
export class NightStereo {
  private context?: AudioContext
  private channels = new Map<HTMLAudioElement, Channel>()
  private enabled = false
  private next = 0
  private click?: AudioBuffer
  private pulse?: AudioBufferSourceNode
  private nextPulse = 0
  guide(cue: ReturnType<typeof guideCue> | undefined, level: number) {
    const ctx = this.context
    if (!ctx || !this.enabled || !cue || !level) {
      if (this.pulse) this.pulse.stop()
      this.pulse = undefined
      this.nextPulse = 0
      return
    }
    if (ctx.state !== 'running' || ctx.currentTime < this.nextPulse) return
    // A soft, unpitched click. Keep one reusable buffer, with a second
    // tap for a waypoint behind the listener.
    if (!this.click) {
      this.click = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.22), ctx.sampleRate)
      const samples = this.click.getChannelData(0)
      let smooth = 0
      for (let i = 0; i < ctx.sampleRate * 0.06; i++) {
        const t = i / ctx.sampleRate
        smooth = 0.76 * smooth + 0.24 * (Math.random() * 2 - 1)
        samples[i] = smooth * Math.min(1, t * 650) * Math.exp(-t * 90)
      }
      samples.copyWithin(Math.floor(ctx.sampleRate * 0.14), 0, Math.ceil(ctx.sampleRate * 0.06))
    }
    const pulse = ctx.createBufferSource(),
      gain = ctx.createGain(),
      pan = ctx.createStereoPanner()
    pulse.buffer = this.click
    gain.gain.value = 0.54 * level
    pan.pan.value = cue.pan
    pulse.connect(gain).connect(pan).connect(ctx.destination)
    pulse.onended = () => {
      pulse.disconnect()
      gain.disconnect()
      pan.disconnect()
      if (this.pulse === pulse) this.pulse = undefined
    }
    pulse.start(0, 0, cue.behind ? 0.22 : 0.07)
    this.pulse = pulse
    this.nextPulse = ctx.currentTime + cue.interval
  }
  private knock?: AudioBuffer
  private oar?: AudioBufferSourceNode
  oarReady(level: number) {
    const ctx = this.context
    if (!level || ctx?.state !== 'running') return
    // Short wooden impact with two damped resonances and a noisy attack.
    if (!this.knock) {
      this.knock = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.16), ctx.sampleRate)
      const samples = this.knock.getChannelData(0)
      for (let i = 0; i < samples.length; i++) {
        const t = i / ctx.sampleRate
        const body = Math.sin(2 * Math.PI * 402 * t) * Math.exp(-42 * t)
        const edge = Math.sin(2 * Math.PI * 947 * t) * Math.exp(-81 * t)
        const strike = (Math.random() * 2 - 1) * Math.exp(-260 * t)
        samples[i] = Math.min(1, t * 1200) * (0.5 * body + 0.24 * edge + 0.25 * strike)
      }
    }
    const hit = ctx.createBufferSource()
    const gain = ctx.createGain()
    hit.buffer = this.knock
    gain.gain.value = 0.55 * level
    hit.connect(gain).connect(ctx.destination)
    hit.onended = () => {
      hit.disconnect()
      gain.disconnect()
      if (this.oar === hit) this.oar = undefined
    }
    this.oar = hit
    hit.start()
  }
  private signals = new Map<SignalSound, AudioBuffer>()
  private shell?: AudioBufferSourceNode
  private shellPan?: { node: StereoPannerNode; x: number; z: number; width: number }
  stopSignal() {
    this.shellPan = undefined
    this.shell?.stop()
    this.shell = undefined
  }
  signal(kind: SignalSound, x: number, z: number, yaw: number, level: number) {
    const ctx = this.context
    if (!ctx || ctx.state !== 'running' || !level) return
    let buffer = this.signals.get(kind)
    if (!buffer) {
      const samples = signalSamples(kind, ctx.sampleRate)
      buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate)
      buffer.getChannelData(0).set(samples)
      this.signals.set(kind, buffer)
    }
    this.stopSignal()
    const source = ctx.createBufferSource(),
      gain = ctx.createGain()
    source.buffer = buffer
    gain.gain.value = level * (kind === 'launch' ? 0.55 : 0.68)
    source.connect(gain)
    const pan = this.enabled && ctx.createStereoPanner ? ctx.createStereoPanner() : undefined
    if (pan) {
      const width = kind === 'launch' ? 3 : 34
      this.shellPan = { node: pan, x, z, width }
      pan.pan.value = 0.85 * bearing(x, z, yaw, width)
      gain.connect(pan).connect(ctx.destination)
    } else gain.connect(ctx.destination)
    source.onended = () => {
      source.disconnect()
      gain.disconnect()
      pan?.disconnect()
      if (this.shell === source) {
        this.shell = undefined
        this.shellPan = undefined
      }
    }
    this.shell = source
    source.start()
  }
  start(enabled: boolean, signals = false) {
    this.enabled = enabled
    this.next = 0
    if (!enabled && !signals && !this.context) return
    try {
      const ctx = (this.context ??= new AudioContext())
      void ctx.resume().catch(() => {})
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
    if (this.shellPan) {
      const { node, x, z, width } = this.shellPan
      node.pan.setTargetAtTime(0.85 * bearing(x, z, yaw, width), ctx.currentTime, 0.045)
    }
    for (const [audio, { name, pan, filter }] of this.channels) {
      if (audio.paused) continue
      const field = stereoField(name, game, yaw, dawn)!
      pan.pan.setTargetAtTime(field.pan, ctx.currentTime, 0.045)
      filter.frequency.setTargetAtTime(field.hz, ctx.currentTime, 0.075)
    }
  }
  pause() {
    this.oar?.stop()
    this.oar = undefined
    this.stopSignal()
    this.guide(undefined, 0)
    if (this.context?.state === 'running') void this.context.suspend().catch(() => {})
  }
}
