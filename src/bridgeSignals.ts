import * as T from 'three'
import { Craft, cream, group, half, pi, sides, type Tick } from './craft.ts'
import { morsePulses } from './morse.ts'
import type { Floor } from './walk.ts'
import type { Station } from './bridgeWatch.ts'
import type { Sound } from './sound.ts'
import { buoy } from './yard.ts'
import { canvasPanel, compass } from './bridgeFaces.ts'
import { golden, honey, ebony, glazing } from './bridgeInstruments.ts'

// Read, The Instruments and Equipment of Titanic's Navigating Bridge,
// figures 16–22. Coordinates are relative to the central navigating helm.
const plane = new T.PlaneGeometry()
const circle = new T.CircleGeometry(1, 64)
const line = 0xb99b69,
  teak = '20'

function blow(audio: Sound) {
  if (!audio.enabled || !audio.ctx || !audio.effectBus) return
  const c = audio.ctx,
    t = c.currentTime
  if (audio.samples?.play('whistle', 0.61)) return
  const wind = c.createGain()
  wind.gain.setValueAtTime(0, t)
  wind.gain.linearRampToValueAtTime(0.135, t + 0.161)
  wind.gain.linearRampToValueAtTime(0.115, t + 1.05)
  wind.gain.exponentialRampToValueAtTime(0.0001, t + 1.81)
  wind.connect(audio.effectBus)
  // Three slightly detuned steam voices, with a soft onset and the
  // pressure dropping at release. Routed through the tour's effects bus.
  for (const f of [110, 138, 165]) {
    for (const n of [1, 2, 3]) {
      const voice = c.createOscillator(),
        level = c.createGain()
      level.gain.value = 0.95 / (n * n)
      voice.frequency.setValueAtTime(0.93 * n * f, t)
      voice.frequency.exponentialRampToValueAtTime(n * f, t + 0.103)
      voice.frequency.exponentialRampToValueAtTime(n * f * 1.006, t + 0.997)
      voice.frequency.exponentialRampToValueAtTime(n * f * 0.971, t + 1.25)
      voice.connect(level).connect(wind)
      voice.start(t)
      voice.stop(t + 1.83)
    }
  }
  audio.tone(1117, 195, 0.19, 1.728, true)
}

export function whistles(k: Craft, root: T.Group, ticks: Tick[], stations: Station[], x: number, z: number) {
  const control = group(root, x, 1.123, z)
  control.name = 'Dampfpfeife'
  const moving = new Craft()
  for (const h of [1.243, 0.978]) {
    k.tube(golden, x, h, z - 0.062, 0.102, 0.102, 1, 32, 0, half)
    k.tube(ebony, x, h, z - 0.007, 0.081, 0.015, 1, 32, 0, half)
    k.ring(honey, x, h, z + 0.001, 0.084, 0.008)
    for (const q of sides) k.tube(golden, x + q * 0.062, h, z + 0.006, 0.008, 0.009, 1, 8, 0, half)
    moving.tube(honey, 0, h - 1.123, 0.012, 0.027, 0.052, 1, 16, 0, half)
    moving.box(golden, 0, h - 1.123 + 0.052, 0.044, 0.021, 0.141, 0.025)
    moving.tube(ebony, 0, h - 1.123 + 0.118, 0.077, 0.023, 0.084, 1.28, 16, 0, half)
  }
  moving.bake(control)
  let time = Infinity
  stations.push({
    kind: 'whistle',
    x,
    z,
    reach: 1.275,
    prompt: () => (time < 1.34 ? 'Dampfpfeife · Signal' : 'Dampfpfeife betätigen'),
    engage(audio) {
      if (time < 1.34) return
      time = 0
      blow(audio)
    },
  })
  ticks.push((_, dt) => {
    time += dt
    control.position.y += ((time < 1.04 ? 1.072 : 1.123) - control.position.y) * (1 - Math.exp(-20 * dt))
  })
}

function pelorus(k: Craft, f: Floor, root: T.Group, ticks: Tick[], stations: Station[], s: number) {
  const x = s * 5.841,
    z = -1.426
  k.tube(ebony, x, 0.049, z, 0.206, 0.098, 1, 24)
  k.tube(teak, x, 0.598, z, 0.128, 1.014, 0.681, 24)
  for (const [h, r] of [
    [0.105, 0.143],
    [0.168, 0.135],
    [0.992, 0.111],
    [1.034, 0.117],
    [1.099, 0.135],
  ])
    k.tube(honey, x, h, z, r, 0.022, 1, 24)
  k.box(teak, x, 1.114, z, 0.411, 0.057, 0.411)
  for (const q of sides) {
    k.box('1', x + q * 0.194, 1.147, z, 0.023, 0.103, 0.41)
    k.box('1', x, 1.147, z + q * 0.194, 0.37, 0.103, 0.023)
    for (const t of sides) k.tube(golden, x + q * 0.194, 1.2, z + t * 0.193, 0.009, 0.004, 1, 8)
  }
  k.tube(golden, x, 1.162, z, 0.18, 0.061, 1, 40)
  k.ring(honey, x, 1.192, z, 0.168, 0.012, half)
  k.put(circle, compass(), [x, 1.194, z], [0.16, 0.16, 1], [-half, (-71 * pi) / 180, 0])
  k.put(circle, glazing, [x, 1.197, z], [0.16, 0.16, 1], [-half, 0, 0])
  k.shade(x, z, 0.821)
  f.add(x, z, 0.418, 0.418)
  const pivot = group(root, x, 1.206, z),
    sight = new Craft()
  pivot.name = 'Peilaufsatz'
  sight.tube(honey, 0, 0, 0, 0.029, 0.028)
  sight.tube(golden, 0, 0.018, 0, 0.011, 0.018, 1, 8)
  sight.box(golden, 0, 0.004, 0, 0.021, 0.012, 0.327)
  for (const q of sides) {
    const a = q * 0.143
    sight.box(honey, 0, 0.013, a, 0.049, 0.015, 0.037)
    for (const d of sides) sight.box(golden, d * 0.017, 0.077, a, 0.009, 0.134, 0.011)
    sight.box(golden, 0, 0.143, a, 0.043, 0.011, 0.011)
    sight.box(ebony, 0, 0.077, a, 0.0015, 0.119, 0.002)
  }
  sight.bake(pivot)
  let step = 0
  const courses = [0, 45, 90, 135, 90, 45]
  stations.push({
    kind: 'bearing',
    x,
    z,
    reach: 1.71,
    prompt: () => 'Peilen · ' + String((289 + s * courses[step] + 360) % 360).padStart(3, '0') + '°',
    engage(audio) {
      step = (step + 1) % courses.length
      audio.tone(1873, 382, 0.093, 0.206, true)
    },
  })
  ticks.push((_, dt) => {
    pivot.rotation.y += ((-s * courses[step] * pi) / 180 - pivot.rotation.y) * (1 - Math.exp(-dt * 6.1))
  })
}

function alphabet(s: number) {
  return canvasPanel(
    'wightman' + s,
    (g) => {
      g.fillStyle = '#25231d'
      g.fillRect(0, 0, 512, 768)
      g.font = 'bold 29px Georgia'
      g.fillStyle = '#c99755'
      g.fillText('WIGHTMAN’S  PATENT', 256, 42)
      g.font = 'bold 20px Georgia'
      g.fillText('MORSE  KEY', 256, 80)
      for (const q of sides) {
        const X = 256 + q * 111
        g.fillStyle = '#f6ead0'
        g.fillRect(X - 93, 119, 186, 493)
        g.fillStyle = '#151613'
        g.font = 'bold 25px Georgia'
        for (let j = 0; j < 13; j++) {
          const y = 145 + j * 37,
            letter = String.fromCharCode(65 + j + (q > 0 ? 13 : 0))
          g.fillText(letter, X - 68, y)
          let u = X - 43
          for (const [start, end] of morsePulses(letter)) {
            const width = end - start > 0.1 ? 23 : 7
            g.fillRect(u, y - 4, width, 8)
            u += width + 8
          }
        }
      }
    },
    512,
    768,
  )
}
const message = morsePulses('TITANIC').map(([start, end]) => [start * 1.8, end * 1.8])
function lamp(k: Craft, f: Floor, root: T.Group, ticks: Tick[], stations: Station[], s: number, H: number) {
  const x = s * 10.542,
    z = -1.606,
    y = 1.344
  const enamel = alphabet(s)
  // The hinged cabinet is open. The alphabet goes dark whenever the
  // transmitter lights the lamp above the wing cab.
  k.box(teak, x, 1.37, z - 0.126, 0.43, 0.543, 0.174)
  k.box(ebony, x, 1.37, z - 0.032, 0.376, 0.488, 0.023)
  k.box(honey, x, y, z, 0.284, 0.418, 0.071)
  k.put(plane, enamel, [x, y, z + 0.036], [0.269, 0.403, 1])
  for (const q of sides) {
    k.box(teak, x + q * 0.202, 1.37, z, 0.033, 0.543, 0.212)
    k.tube(golden, x + q * 0.172, y, z, 0.033, 0.064, 1, 16, 0, 0, half)
    for (const d of sides) k.tube(golden, x + q * 0.124, y + 0.19 * d, z + 0.037, 0.006, 0.008, 1, 8, 0, half)
    k.box(honey, x + q * 0.199, 1.37, z + 0.113, 0.012, 0.506, 0.009)
  }
  k.box(teak, x, 1.095, z, 0.433, 0.033, 0.247)
  k.box(teak, x, 1.635, z, 0.456, 0.042, 0.312)
  k.box(honey, x, 1.642, z + 0.156, 0.461, 0.019, 0.009)
  k.rod(ebony, [x, 1.662, z], [s * 10.734, 1.845, z], 0.011)
  k.rod(ebony, [s * 10.734, 1.845, z], [s * 10.734, H - 0.124, z], 0.011)
  k.ring(golden, x, y - 0.153, z + 0.041, 0.033, 0.006)
  const cap = group(root, x, y - 0.153, z + 0.057)
  cap.name = 'Morsetaste'
  const key = new Craft()
  key.tube(cream, 0, 0, 0, 0.026, 0.039, 1, 20, 0, half)
  key.bake(cap)
  const X = s * 11.311,
    Z = -0.27
  k.tube(cream, X, H + 0.313, Z, 0.063, 0.488, 0.62, 20)
  k.tube(ebony, X, H + 0.123, Z, 0.143, 0.053)
  for (const h of [0.53, 0.813]) k.tube(golden, X, H + h, Z, 0.157, 0.042)
  k.tube(ebony, X, H + 0.856, Z, 0.162, 0.069, 0.476)
  for (let i = 0; i < 6; i++) {
    const angle = (i * pi) / 3
    k.tube(honey, X + Math.sin(angle) * 0.145, H + 0.669, Z + Math.cos(angle) * 0.145, 0.009, 0.291, 1, 8)
  }
  const lens = canvasPanel(
    'lamp' + s,
    (g) => {
      g.fillStyle = '#ecddae'
      g.fillRect(0, 0, 32, 32)
    },
    32,
  )
  k.tube(lens, X, H + 0.672, Z, 0.139, 0.242, 1, 32)
  f.add(x, -1.779, 0.448, 0.615)
  let time = Infinity,
    active = false,
    sound: Sound | undefined
  const duration = message.at(-1)![1]
  stations.push({
    kind: 'lamp',
    x,
    z,
    reach: 1.687,
    prompt: () => (time < duration ? 'Lichtsignal · TITANIC' : 'TITANIC mit Licht morsen'),
    engage(audio) {
      time = 0
      sound = audio
    },
  })
  ticks.push((_, dt) => {
    time += dt
    const on = time < duration && message.some(([a, b]) => a <= time && time < b)
    if (on !== active) {
      sound?.tone(on ? 1710 : 943, 184, 0.146, 0.081, true)
      active = on
    }
    cap.position.z = z + (on ? 0.039 : 0.057)
    enamel.emissiveIntensity = on ? 0 : 6.21
    enamel.color.setScalar(on ? 0.09 : 1)
    lens.emissiveIntensity = on ? 68 : 0
    lens.color.setScalar(on ? 1 : 0.19)
  })
}

function binoculars(k: Craft, s: number, L: number) {
  const x = s * 9.647,
    z = -L + 0.294
  k.box(teak, x, 0.908, z, 0.503, 0.101, 0.305)
  k.box(0x203525, x, 0.962, z, 0.467, 0.009, 0.269)
  k.box(teak, x, 1.098, z - 0.133, 0.505, 0.389, 0.044)
  k.box('1', x, 1.104, z - 0.109, 0.431, 0.294, 0.009)
  k.box(honey, x, 0.916, z + 0.155, 0.061, 0.064, 0.014)
  for (const q of sides) {
    k.box(teak, x + q * 0.235, 0.988, z, 0.033, 0.072, 0.297)
    k.box(honey, x + q * 0.202, 0.942, z - 0.091, 0.053, 0.035, 0.024)
    const u = x + q * 0.056
    k.tube(ebony, u, 1.014, z, 0.047, 0.146, 0.746, 24, 0, half)
    for (const [d, r] of [
      [-0.078, 0.048],
      [-0.061, 0.047],
      [0.071, 0.035],
      [0.097, 0.027],
    ])
      k.tube(golden, u, 1.014, z + d, r, 0.017, 1, 24, 0, half)
    k.tube(ebony, u, 1.014, z + 0.113, 0.029, 0.027, 1, 24, 0, half)
    k.tube(0x304353, u, 1.014, z + 0.128, 0.021, 0.005, 1, 24, 0, half)
    k.rod(honey, [x + q * 0.161, 0.581, z - 0.175], [x + q * 0.161, 0.871, z + 0.088], 0.014)
  }
  k.rod(golden, [x - 0.06, 1.014, z], [x + 0.06, 1.014, z], 0.012)
  k.tube(ebony, x, 1.014, z, 0.024, 0.04, 1, 16, 0, half)
}

export function bridgeFlank(
  k: Craft,
  f: Floor,
  root: T.Group,
  ticks: Tick[],
  stations: Station[],
  s: number,
  L: number,
  H: number,
) {
  pelorus(k, f, root, ticks, stations, s)
  lamp(k, f, root, ticks, stations, s, H)
  const lever = s * 12.217 - 0.445
  k.box(teak, lever, 1.152, -L + 0.118, 0.227, 0.647, 0.093)
  k.rod(honey, [lever, 0.065, -L + 0.113], [lever, 0.877, -L + 0.113], 0.017)
  whistles(k, root, ticks, stations, lever, -L + 0.262)
  binoculars(k, s, L)
  f.add(s * 9.647, -L + 0.259, 0.524, 0.403)
  buoy(k, s * 7.104, 0.668, -L + 0.229, -1)
  const u = s * 8.385,
    z = -L + 0.195
  k.box(ebony, u, 0.827, z - 0.069, 0.166, 0.099, 0.068)
  k.rod(honey, [u, 0.823, z - 0.086], [u, 0.823, z + 0.036], 0.024)
  k.rod(honey, [u - 0.141, 0.823, z + 0.033], [u + 0.141, 0.823, z + 0.033], 0.019)
  for (const q of sides) {
    k.rod(line, [u + q * 0.054, 0.825, z], [q * 0.207, 27.305, -14.92], 0.007)
    k.rod(line, [u + q * 0.109, 0.852, z + 0.014], [u - q * 0.107, 0.785, z + 0.048], 0.012)
  }
  for (let i = 0; i < 6; i++) k.ring(line, u, 0.574, z + 0.041 + i * 0.011, 0.235 - i * 0.005, 0.009)
}
