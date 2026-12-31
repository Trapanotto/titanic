import { cue } from './clips.ts'
import { RoomSounds } from './roomSounds.ts'
import { ambientTarget } from './ambientTarget.ts'
import { Foley, type Listener } from './foley.ts'
import { rng, clamp } from './scalars.ts'
import { fadeAt } from './sequence.ts'
import { strike } from './bell.ts'
import { FilmSound } from './filmSound.ts'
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
  film?: FilmSound
  private forFilm = false
  loadSamples() {
    if (!this.enabled || !this.ctx || !this.effectBus || !this.ambientBus) return
    this.samples ??= new Foley(this.ctx, this.effectBus, this.ambientBus)
    this.samples.prepare(this.forFilm)
  }
  wake(deferSamples = false, film = this.forFilm) {
    this.forFilm = film
    if (!this.enabled) return
    if (this.ctx) {
      if (!deferSamples) this.loadSamples()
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
    if (!deferSamples) this.loadSamples()
    this.buffer = c.createBuffer(1, c.sampleRate * 6, c.sampleRate)
    const rand = rng(19120414),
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
    const combustion = (this.draught = loop(1260))
    combustion.disconnect()
    this.flue = c.createStereoPanner()
    combustion.connect(this.flue).connect(environment)
    this.tap = loop(3980, events)
    this.sea = loop(475)
    this.wind = loop(1830)
    const motor = (this.motor = c.createGain())
    motor.gain.value = 0
    motor.connect(environment)
    for (const f of [31, 32.1, 62, 93.4]) {
      const o = c.createOscillator()
      o.frequency.value = f
      o.connect(motor)
      o.start()
    }
  }
  mute(value: boolean) {
    this.enabled = !value
    if (!value) this.wake()
    this.samples?.pauseLoading(value || document.hidden)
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
      src.type = 'triangle'
      src.frequency.value = hz
      src.frequency.exponentialRampToValueAtTime(end, c.currentTime + length)
    }
    filter.type = 'lowpass'
    filter.Q.value = noise ? 1.35 : 0.6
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
  // Each station has its note; the buzz is the spark behind it.
  morse(message: string, hz = 731, force = 0.18) {
    this.stopMorse()
    const c = this.ctx
    if (!c || !this.enabled) return
    const pulses = morsePulses(message)
    if (!pulses.length) return
    const osc = (this.carrier = c.createOscillator())
    const volume = c.createGain()
    osc.frequency.value = hz
    osc.type = hz === 731 ? 'triangle' : 'sine'
    osc.connect(volume).connect(this.effectBus!)
    const t = c.currentTime
    for (const [start, end] of pulses) {
      volume.gain.setValueAtTime(0, t + start)
      volume.gain.linearRampToValueAtTime(force, t + start + 0.006)
      volume.gain.setValueAtTime(force, t + end - 0.006)
      volume.gain.linearRampToValueAtTime(0, t + end)
    }
    osc.onended = () => {
      if (this.carrier === osc) this.carrier = undefined
    }
    osc.start(t)
    osc.stop(t + pulses.at(-1)![1])
  }
  // Up on the mast the wind sings in the stays.
  aloft = 0
  // A purr is breath cut into some twenty-five beats a second, in and out. A
  // happy dog pants.
  creature(kind: 'dog' | 'cat' | 'top') {
    if (!this.enabled || !this.ctx || !this.buffer) return
    const c = this.ctx,
      purring = kind === 'cat',
      length = purring ? 6.4 : 3.2,
      source = c.createBufferSource(),
      filter = c.createBiquadFilter(),
      volume = c.createGain()
    source.buffer = this.buffer
    source.loop = true
    filter.type = purring ? 'lowpass' : 'bandpass'
    filter.frequency.value = purring ? 243 : 1180
    filter.Q.value = purring ? 0.8 : 0.7
    const rate = 200,
      curve = new Float32Array(Math.round(length * rate))
    for (let i = 0; i < curve.length; i++) {
      const t = i / rate,
        ends = Math.min(1, t * 2, (length - t) * 1.4)
      if (kind === 'top') {
        // The hum of wood on wood, sinking as it slows.
        curve[i] = 0.034 * Math.max(0, ends) * (1 - t / length) * (0.8 + 0.2 * Math.sin(t * (85 - 12 * t)))
        continue
      }
      const breath = purring
        ? 0.62 + 0.38 * Math.sin(t * 4.1)
        : Math.max(0, Math.sin(t * 12 + 0.46 * Math.sin(3 * t))) ** 1.6
      const beat = purring ? Math.max(0, Math.sin(2 * Math.PI * (25 * t + 0.35 * Math.sin(t * 4.1)))) ** 2 : 1
      curve[i] = Math.max(0, ends) * breath * beat * (purring ? 0.62 : 0.05)
    }
    volume.gain.setValueCurveAtTime(curve, c.currentTime + 0.02, length)
    source
      .connect(filter)
      .connect(volume)
      .connect(this.effectBus ?? c.destination)
    source.start(c.currentTime, 1.3, length + 0.1)
  }
  bell(strokes = 1, force = 0.9) {
    this.wake()
    if (!this.ctx || !this.enabled) return
    for (let i = 0; i < strokes; i++) {
      const at = this.ctx.currentTime + 0.02 + i * 0.62
      if (!cue(this.ctx, this.effectBus!, this.samples?.buffers.get('bell'), at, force * 0.75))
        strike(this.ctx, this.effectBus!, at, force)
    }
  }
  private rooms = new RoomSounds()
  private quietIn?: string
  update(id: string, t: number, moving: boolean, paused: boolean, listener?: Listener) {
    const c = this.ctx
    if (!c || (paused && this.quietIn === id)) return
    this.quietIn = paused ? id : undefined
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
    ambientTarget(this.draught!.gain, run * reach * flicker * 0.326, c.currentTime, 0.086)
    ambientTarget(
      this.flue!.pan,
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
    ambientTarget(
      this.tap!.gain,
      listener?.tap ? 0.084 * run * (1 + 0.077 * Math.sin(26 * t) + 0.057 * Math.sin(37 * t)) : 0,
      c.currentTime,
      0.049,
    )
    ambientTarget(
      this.sea!.gain,
      run * (film ? 0.07 : open ? 0.134 : hot ? 0.142 : 0.034) * swell,
      c.currentTime,
      0.22,
    )
    const wind = film
      ? 0.014 + 0.03 * clamp((t - 38) / 20) * (1 - fadeAt(64, 70, t))
      : (open ? 0.022 * (1 + 2.6 * this.aloft) : hot ? 0.021 : 0.005) * swell
    ambientTarget(this.wind!.gain, run * wind, c.currentTime, film && !paused ? 0.15 : 0.19)
    ambientTarget(
      this.motor!.gain,
      run * (hot ? 0.043 : film ? 0.024 : 0.008) * (film ? 1 - fadeAt(15, 19, t) : 1),
      c.currentTime,
      0.19,
    )
    if (film)
      (this.film ??= new FilmSound(c, this.buffer!, this.effectBus!, this.samples?.buffers)).update(
        t,
        c.currentTime,
        paused,
      )
    else if (this.film) {
      this.film.leave(c.currentTime)
      this.film = undefined
    }
    if (paused) return
    if (this.enabled && listener && this.ambience && !film)
      this.rooms.update(c, this.ambientBus!, this.buffer!, id, moving, listener, this.samples)
    if (moving && !this.samples?.buffers.has('wood') && c.currentTime - this.lastFoot > 0.435) {
      this.tone(hot ? 1760 : 585, 97, 0.255, 0.206, true)
      this.lastFoot = c.currentTime
    }
  }
}
