import type { Foley, Listener } from './foley.ts'
import { rng } from './scalars.ts'

const dining = new Set(['dining', 'paris', 'restaurant', 'second', 'third', 'veranda'])
const paper = new Set(['library', 'writing', 'purser', 'mail'])
export function roomSound(id: string, moving: boolean, listener: Pick<Listener, 'cabin' | 'period'>) {
  if (listener.cabin) return moving ? 'creak' : undefined
  if (dining.has(id)) return listener.period === 'night' ? undefined : 'china'
  if (paper.has(id)) return listener.period === 'night' ? undefined : 'paper'
  if (id === 'engine' || id === 'boilers') return 'valve'
  if (moving && (id === 'lounge' || id === 'stairs' || id === 'reception')) return 'creak'
}

// Sparse, inharmonic impacts and filtered noise share the existing ambience bus.
// Only allocate sources at the instant an event is heard, never per frame.
export class RoomSounds {
  private random = rng(412)
  private next = 0
  private room = ''
  update(
    c: AudioContext,
    bus: GainNode,
    noise: AudioBuffer,
    id: string,
    moving: boolean,
    listener: Listener,
    samples?: Foley,
  ) {
    const now = c.currentTime
    const kind = roomSound(id, moving, listener)
    if (this.room !== id) {
      this.room = id
      this.next = now + 0.65 + this.random() * 1.2
    }
    if (!kind || now < this.next) return
    this.next =
      now + (3.8 + this.random() * 6) * (kind === 'china' && listener.period === 'evening' ? 0.55 : 1)
    const position = this.random() * 1.45 - 0.725
    const level = { china: 0.115, paper: 0.14, valve: 0.107, creak: 0.085 }[kind]
    if (samples?.play(kind, level, position, 0.91 + this.random() * 0.18, 0, 0, bus)) return
    const pan = c.createStereoPanner()
    pan.pan.value = position
    pan.connect(bus)
    const ring = (hz: number, end: number, level: number, length: number, delay = 0, rough = false) => {
      const at = now + delay,
        gain = c.createGain()
      const node = rough ? c.createBufferSource() : c.createOscillator()
      const shape = c.createBiquadFilter()
      if ('buffer' in node) {
        node.buffer = noise
        shape.type = 'bandpass'
        shape.Q.value = kind === 'creak' ? 12 : 1.2
        shape.frequency.setValueAtTime(hz, at)
        shape.frequency.exponentialRampToValueAtTime(end, at + length)
        node.connect(shape).connect(gain)
      } else {
        node.frequency.setValueAtTime(hz, at)
        node.frequency.exponentialRampToValueAtTime(end, at + length)
        node.connect(gain)
      }
      gain.gain.setValueAtTime(0, at)
      gain.gain.linearRampToValueAtTime(level, at + (rough ? 0.043 : 0.003))
      gain.gain.exponentialRampToValueAtTime(0.00001, at + length)
      gain.connect(pan)
      node.start(at)
      node.stop(at + length + 0.01)
    }
    if (kind === 'china') {
      const hz = 1260 + this.random() * 360
      ring(hz, hz, 0.037, 0.19)
      ring(hz * 2.73, hz * 2.73, 0.014, 0.085)
      ring(hz * 1.04, hz * 1.04, 0.017, 0.14, 0.09)
    } else if (kind === 'paper') {
      ring(1900, 5100, 0.109, 0.21, 0, true)
      ring(4700, 930, 0.081, 0.32, 0.13, true)
    } else if (kind === 'valve') ring(3300, 440, 0.22, 0.82, 0, true)
    else {
      ring(410, 830, 0.32, 0.28, 0, true)
      ring(760, 260, 0.23, 0.25, 0.14, true)
    }
  }
}
