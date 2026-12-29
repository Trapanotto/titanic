import type { seaBearing } from './seaRoute.ts'

type Bearing = NonNullable<ReturnType<typeof seaBearing>>

export function signalCaption({ dx, dy, ship }: Bearing) {
  const offset = [
    dy && Math.abs(dy) + (dy < 0 ? ' nach oben' : ' nach unten'),
    dx && Math.abs(dx) + (dx < 0 ? ' nach links' : ' nach rechts'),
  ].filter(Boolean)
  return (ship ? 'Nebelhorn' : 'Pfeifsignal') + ' · ' + offset.join(', ') + '. Achte auf das Eis.'
}

// Short directional whistle, with no audio or downloads until the listener asks.
export function seaSignal() {
  let audio: AudioContext | undefined
  let voice: OscillatorNode | undefined
  function stop() {
    voice?.disconnect()
    voice = undefined
  }
  function play({ dx, distance, ship }: Bearing) {
    stop()
    try {
      audio ??= new AudioContext()
      const ctx = audio
      void ctx.resume().catch(() => {})
      const pan = ctx.createStereoPanner()
      pan.pan.value = Math.sign(dx) * 0.85
      pan.connect(ctx.destination)
      const gain = ctx.createGain()
      gain.connect(pan)
      voice = ctx.createOscillator()
      voice.connect(gain)
      const t = ctx.currentTime + 0.02
      const level = 0.055 / (1 + distance * 0.18)
      gain.gain.value = 0
      if (ship) {
        voice.type = 'triangle'
        voice.frequency.setValueAtTime(178, t).linearRampToValueAtTime(171, t + 1.15)
        gain.gain
          .setValueAtTime(0, t)
          .linearRampToValueAtTime(level * 2, t + 0.12)
          .setValueAtTime(level * 2, t + 0.88)
          .linearRampToValueAtTime(0, t + 1.2)
      } else
        for (const start of [t, t + 0.42]) {
          voice.frequency
            .setValueAtTime(1220, start)
            .exponentialRampToValueAtTime(1450, start + 0.04)
            .linearRampToValueAtTime(1390, start + 0.25)
          gain.gain
            .setValueAtTime(0, start)
            .linearRampToValueAtTime(level, start + 0.025)
            .setValueAtTime(level, start + 0.2)
            .linearRampToValueAtTime(0, start + 0.28)
        }
      voice.start(t)
      voice.stop(t + (ship ? 1.25 : 0.72))
    } catch {
      stop() // The bearing is always printed as well.
    }
  }
  function close() {
    stop()
    void audio?.close().catch(() => {})
    audio = undefined
  }
  return { play, stop, close }
}
