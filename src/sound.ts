import { rng, clamp } from './craft.ts'
import { fadeAt } from './sequence.ts'
export class Sound {
  enabled = true
  ctx?: AudioContext
  mix?: GainNode
  sea?: GainNode
  motor?: GainNode
  wind?: GainNode
  buffer?: AudioBuffer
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
    mix.connect(c.destination)
    this.buffer = c.createBuffer(1, c.sampleRate * 6, c.sampleRate)
    const rand = rng(27),
      data = this.buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = 2 * rand() - 1
    const loop = (hz: number) => {
      const src = c.createBufferSource(),
        filter = c.createBiquadFilter(),
        vol = c.createGain()
      src.buffer = this.buffer!
      src.loop = true
      filter.type = 'lowpass'
      filter.frequency.value = hz
      vol.gain.value = 0
      src.connect(filter).connect(vol).connect(mix)
      src.start()
      return vol
    }
    this.sea = loop(620)
    this.wind = loop(2300)
    const motor = (this.motor = c.createGain())
    motor.gain.value = 0
    motor.connect(mix)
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
    src.connect(filter).connect(vol).connect(this.mix!)
    src.start()
    src.stop(c.currentTime + length + 0.01)
  }
  update(id: string, t: number, moving: boolean, paused: boolean) {
    const c = this.ctx
    if (!c) return
    const film = id === 'film',
      open = ['boat', 'promenade', 'fore', 'orbit', 'film'].includes(id),
      hot = ['engine', 'boilers'].includes(id)
    const run = paused ? 0 : 1
    const swell = 0.77 + 0.16 * Math.sin(t * 0.94) + 0.12 * Math.sin(t * 0.436)
    this.sea!.gain.setTargetAtTime(run * (open ? 0.27 : hot ? 0.142 : 0.034) * swell, c.currentTime, 0.22)
    this.wind!.gain.setTargetAtTime(run * (open ? 0.043 : hot ? 0.021 : 0.005) * swell, c.currentTime, 0.19)
    this.motor!.gain.setTargetAtTime(
      run * (hot ? 0.097 : 0.024) * (film ? 1 - fadeAt(15, 19, t) : 1),
      c.currentTime,
      0.19,
    )
    if (paused) return
    if (moving && c.currentTime - this.lastFoot > 0.435) {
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
