import { Foley, type Listener } from './foley.ts'
import { rng, clamp } from './craft.ts'
import { fadeAt } from './sequence.ts'
import { morsePulses } from './morse.ts'
export class Sound {
  enabled = true
  samples?: Foley
  ctx?: AudioContext
  mix?: GainNode
  ambientBus?: GainNode
  effectBus?: GainNode
  private ambience = 1
  private effects = 1
  volume(ambience: number, effects: number) {
    this.ambience = ambience
    this.effects = effects
    if (!this.ctx) return
    this.ambientBus?.gain.setTargetAtTime(ambience, this.ctx.currentTime, 0.045)
    this.effectBus?.gain.setTargetAtTime(effects, this.ctx.currentTime, 0.045)
  }
  tap?: GainNode
  sea?: GainNode
  motor?: GainNode
  wind?: GainNode
  buffer?: AudioBuffer
  draught?: GainNode
  flue?: StereoPannerNode
  lastFoot = 0
  lastFilm = 0
  wake() {
    if (!this.enabled) return
    if (this.ctx) {
      void this.ctx.resume()
      return
    }
    if (!window.AudioContext) return
    const c = (this.ctx = new AudioContext()),
      mix = (this.mix = c.createGain())
    mix.gain.value = 0.52
    const compressor = c.createDynamicsCompressor()
    compressor.threshold.value = -12
    compressor.ratio.value = 3
    mix.connect(compressor).connect(c.destination)
    const environment = (this.ambientBus = c.createGain())
    const events = (this.effectBus = c.createGain())
    environment.gain.value = this.ambience
    events.gain.value = this.effects
    environment.connect(mix)
    events.connect(mix)
    this.samples = new Foley(c, events, environment)
    this.buffer = c.createBuffer(1, c.sampleRate * 6, c.sampleRate)
    const rand = rng(27),
      data = this.buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = 2 * rand() - 1
    const loop = (hz: number, bus = environment) => {
      const src = c.createBufferSource(),
        filter = c.createBiquadFilter(),
        vol = c.createGain()
      src.buffer = this.buffer!
      src.loop = true
      filter.type = 'lowpass'
      filter.frequency.value = hz
      vol.gain.value = 0
      src.connect(filter).connect(vol).connect(bus)
      src.start()
      return vol
    }
    const combustion = (this.draught = loop(1580))
    combustion.disconnect()
    this.flue = c.createStereoPanner()
    combustion.connect(this.flue).connect(environment)
    this.tap = loop(4720, events)
    this.sea = loop(620)
    this.wind = loop(2300)
    const motor = (this.motor = c.createGain())
    motor.gain.value = 0
    motor.connect(environment)
    for (const f of [36, 37.4, 54, 73.3]) {
      const o = c.createOscillator()
      o.frequency.value = f
      o.connect(motor)
      o.start()
    }
  }
  mute(value: boolean) {
    this.enabled = !value
    if (!value) this.wake()
    if (this.ctx) this.mix!.gain.setTargetAtTime(value ? 0 : 0.52, this.ctx.currentTime, 0.051)
  }
  tone(hz: number, end: number, v: number, length: number, noise = false) {
    const c = this.ctx
    if (!this.enabled || !c) return
    const src = noise ? c.createBufferSource() : c.createOscillator(),
      vol = c.createGain(),
      filter = c.createBiquadFilter()
    if (src instanceof AudioBufferSourceNode) src.buffer = this.buffer!
    else {
      src.frequency.value = hz
      src.frequency.exponentialRampToValueAtTime(end, c.currentTime + length)
    }
    filter.type = 'lowpass'
    filter.frequency.value = hz
    filter.frequency.exponentialRampToValueAtTime(end, c.currentTime + length)
    vol.gain.setValueAtTime(0.0001, c.currentTime)
    vol.gain.linearRampToValueAtTime(v, c.currentTime + 0.018)
    vol.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + length)
    src.connect(filter).connect(vol).connect(this.effectBus!)
    src.start()
    src.stop(c.currentTime + length + 0.01)
  }
  furnace(open: boolean) {
    if (!this.enabled || !this.ctx) return
    this.samples?.iron(open ? 0.096 : 0.147, 0, open ? 1 : 0.772, open ? 0.356 : 0.684)
    this.tone(open ? 3250 : 2267, 171, open ? 0.138 : 0.218, open ? 0.49 : 0.214, true)
    if (open) this.tone(529, 91, 0.185, 1.319, true)
  }
  private carrier?: OscillatorNode
  stopMorse() {
    this.carrier?.stop()
    this.carrier = undefined
  }
  morse(message: string) {
    this.stopMorse()
    const c = this.ctx
    if (!c || !this.enabled) return
    const pulses = morsePulses(message)
    if (!pulses.length) return
    const osc = (this.carrier = c.createOscillator())
    const volume = c.createGain()
    osc.frequency.value = 731
    osc.connect(volume).connect(this.effectBus!)
    const t = c.currentTime
    for (const [start, end] of pulses) {
      volume.gain.setValueAtTime(0, t + start)
      volume.gain.linearRampToValueAtTime(0.18, t + start + 0.006)
      volume.gain.setValueAtTime(0.18, t + end - 0.006)
      volume.gain.linearRampToValueAtTime(0, t + end)
    }
    osc.onended = () => {
      if (this.carrier === osc) this.carrier = undefined
    }
    osc.start(t)
    osc.stop(t + pulses.at(-1)![1])
  }
  update(id: string, t: number, moving: boolean, paused: boolean, listener?: Listener) {
    const c = this.ctx
    if (!c) return
    const film = id === 'film',
      open = ['boat', 'promenade', 'fore', 'stern', 'orbit', 'film'].includes(id),
      hot = ['engine', 'boilers'].includes(id)
    this.samples?.update(id, open, hot, t, paused, moving, listener)
    const run = paused ? 0 : 1
    const swell = 0.77 + 0.16 * Math.sin(t * 0.94) + 0.12 * Math.sin(t * 0.436)
    const fire = listener?.fire
    const dx = fire && listener ? fire.x - listener.x : 0,
      dz = fire && listener ? fire.z - listener.z : 0
    const reach = fire?.phase
      ? fire.phase / Math.max(1, Math.hypot(dx, dz, fire.y - (listener?.listenerY ?? 1.63)))
      : 0
    const flicker = 1 + 0.16 * Math.sin(31.51 * t) + 0.116 * Math.sin(17.61 * t) + 0.097 * Math.sin(27 * t)
    this.draught!.gain.setTargetAtTime(run * reach * flicker * 0.326, c.currentTime, 0.086)
    this.flue!.pan.setTargetAtTime(
      listener
        ? clamp(
            (dx * Math.cos(listener.yaw) - dz * Math.sin(listener.yaw)) / Math.max(1, Math.hypot(dx, dz)),
            -1,
            1,
          )
        : 0,
      c.currentTime,
      0.066,
    )
    this.tap!.gain.setTargetAtTime(
      listener?.tap ? 0.084 * run * (1 + 0.077 * Math.sin(26 * t) + 0.057 * Math.sin(37 * t)) : 0,
      c.currentTime,
      0.049,
    )
    this.sea!.gain.setTargetAtTime(run * (open ? 0.134 : hot ? 0.142 : 0.034) * swell, c.currentTime, 0.22)
    this.wind!.gain.setTargetAtTime(run * (open ? 0.022 : hot ? 0.021 : 0.005) * swell, c.currentTime, 0.19)
    this.motor!.gain.setTargetAtTime(
      run * (hot ? 0.043 : 0.008) * (film ? 1 - fadeAt(15, 19, t) : 1),
      c.currentTime,
      0.19,
    )
    if (paused) return
    if (moving && !this.samples?.buffers.has('wood') && c.currentTime - this.lastFoot > 0.435) {
      this.tone(hot ? 1760 : 585, 97, 0.255, 0.206, true)
      this.lastFoot = c.currentTime
    }
    if (film) {
      if (t < this.lastFilm) this.lastFilm = 0
      for (const at of [5.15, 5.77, 6.38, 12, 13.1, 15, 38, 49.84, 52.14, 54.8, 56.14, 60.6, 66]) {
        if (at > this.lastFilm && at <= t) {
          if (at < 10) {
            this.tone(883, 879, 0.218, 1.64)
            this.tone(1529, 1519, 0.103, 1.23)
          } else {
            this.tone(93, 28, 0.57, 3.67)
            this.tone(2856, 87, 0.88, 4.16, true)
            this.tone(134, 42, 0.238, 2.32)
          }
        }
      }
      this.lastFilm = t
      this.wind!.gain.setTargetAtTime(
        0.04 + 0.082 * clamp((t - 39) / 20) * (1 - fadeAt(64, 70, t)),
        c.currentTime,
        0.15,
      )
    }
  }
}
