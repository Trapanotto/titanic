/** Short sounds: recordings where they are better, everything else struck, blown and sparked in code. */
import type { Engine } from './sound-engine.ts'
import type { Cue, CueOpts } from './sound.ts'
import { crackle, modal, rnd, spark } from './sound-synth.ts'

const MORSE: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-',
  U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..', 0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.',
}
/** On/off times in dot lengths: dash 3, gap 1, between letters 3, between words 7. */
export function morse(text: string): [number, number][] {
  const code = /^[.\- /]+$/.test(text) ? text.trim() : [...text.toUpperCase()].map(c => (c === ' ' ? '/' : MORSE[c] ?? '')).join(' ')
  const out: [number, number][] = []
  let t = 0
  for (const c of code) {
    if (c === '.' || c === '-') { const d = c === '.' ? 1 : 3; out.push([t, d]); t += d + 1 }
    else if (c === ' ') t += 2
    else if (c === '/') t += 2
  }
  return out
}

/** Struck things by name, made once. */
const METAL: Record<string, [number, (readonly [number, number, number])[], number]> = {
  // Engine-room telegraph: a small, bright gong.
  gong: [1.6, [[1180, 1, 0.32], [1187, 0.7, 0.3], [2790, 0.55, 0.16], [4630, 0.35, 0.09], [6900, 0.2, 0.05]], 0.5],
  tick: [0.12, [[2400, 0.5, 0.008], [3900, 0.6, 0.006], [900, 0.5, 0.012]], 1],
  clunk: [0.5, [[92, 1, 0.07], [171, 0.7, 0.05], [410, 0.35, 0.04], [1130, 0.2, 0.05], [2260, 0.12, 0.03]], 0.6],
  gate: [0.22, [[1630, 0.6, 0.03], [2480, 0.8, 0.035], [3710, 0.6, 0.02], [5200, 0.5, 0.015]], 0.8],
  // Coil gong of a mantel clock: soft, with a slow beat.
  clock: [3.4, [[523.3, 1, 0.9], [524.4, 0.6, 0.85], [1312, 0.3, 0.4], [2380, 0.12, 0.2], [261, 0.25, 0.7]], 0.12],
  wire: [0.9, [[212, 1, 0.12], [437, 0.8, 0.14], [871, 0.6, 0.18], [1693, 0.5, 0.12], [3120, 0.4, 0.07], [5230, 0.25, 0.04]], 1],
  shovel: [0.7, [[740, 0.8, 0.09], [1410, 1, 0.13], [2630, 0.7, 0.1], [3980, 0.4, 0.06]], 0.8],
  plate: [0.3, [[310, 1, 0.045], [540, 0.7, 0.06], [1270, 0.4, 0.05], [2310, 0.2, 0.035]], 0.3],
}
export const struck = (e: Engine, name: string) => e.made(name, () => { const [t, p, c] = METAL[name]; return modal(e.ac, t, p, c) })

/** How far a sound carries: distance in metres at which it has lost half of its strength. */
const REACH: Record<Cue, number> = {
  bell: 45, impact: 200, creak: 14, whistle: 120, rocket: 150, morse: 5, splash: 28, door: 6, paper: 3, valve: 10, china: 5, snap: 40, chime: 8, lift: 6, telegraph: 7,
}
export function cue(e: Engine, c: Cue, o: CueOpts) {
  const ac = e.ac, t = ac.currentTime + 0.005, v = o.volume ?? 1
  const at = e.place(o, REACH[c], c === 'impact' || c === 'creak')
  const gain = (g: number, to: AudioNode = at) => { const n = ac.createGain(); n.gain.value = g; n.connect(to); return n }
  const filt = (type: BiquadFilterType, f: number, q: number, to: AudioNode) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n }
  /** Noise burst with an envelope; returns the filter to be swept. */
  const hiss = (kind: 'white' | 'pink' | 'brown', type: BiquadFilterType, f: number, q: number, when: number, dur: number, env: [number, number][], to: AudioNode = at) => {
    const g = gain(0, to), b = filt(type, f, q, g)
    g.gain.setValueAtTime(0, when)
    for (const [dt, a] of env) g.gain.linearRampToValueAtTime(a * v, when + dt)
    e.shot(e.noise(kind), b, { when, dur, loop: true, offset: Math.random() })
    return b
  }
  const hit = (name: string, when: number, g: number, rate = 1, to: AudioNode = at) => e.shot(struck(e, name), gain(g * v, to), { when, rate })
  const rec = (name: string, g: number, rate = 1, late = 1.2) => e.sample(name, gain(g * v), rate, late)

  switch (c) {
    case 'bell': rec('bell', 1.5, 1, 3); break
    case 'whistle': rec('whistle', 0.85, 1, 3); hiss('white', 'bandpass', 2600, 0.6, t, 5, [[0.25, 0.09], [4.1, 0.07], [4.7, 0]]); break
    case 'splash': rec('splash', 0.9, rnd(0.85, 1.05)); hiss('white', 'lowpass', 1800, 0.4, t + 0.05, 2.2, [[0.06, 0.4], [0.5, 0.13], [2.1, 0]]); break
    case 'door': rec(Math.random() < 0.5 ? 'door-01' : 'door-02', 0.8, rnd(0.92, 1.05)); break
    case 'paper': rec('paper', 1.3, rnd(0.92, 1.1)); break
    case 'valve': rec('valve', 0.6, rnd(0.9, 1.05)); break
    case 'china': rec('china', 0.8, rnd(0.9, 1.15)); break
    case 'creak': rec('creak', 0.8, rnd(0.55, 0.95)); break
    case 'impact': {
      rec('impact', 1.1, 0.86, 3)
      // Ice along the plates: a deep shudder with a ragged grinding that passes and dies away.
      const rag = gain(1), low = gain(1)
      e.wobble(rag.gain, 0.75, 2.6); e.wobble(low.gain, 0.4, 0.9)
      hiss('brown', 'lowpass', 95, 0.9, t, 13, [[0.25, 1.3], [3.5, 0.9], [7.5, 0.55], [12.5, 0]], low)
      hiss('brown', 'bandpass', 210, 0.8, t, 11, [[0.4, 0.85], [2.2, 1.3], [5.5, 0.6], [10.5, 0]], rag)
      hiss('pink', 'bandpass', 760, 1.1, t + 0.2, 9, [[0.5, 0.7], [2.4, 1.05], [5, 0.4], [8, 0]], rag).frequency.linearRampToValueAtTime(480, t + 8)
      for (let i = 0; i < 9; i++) hit(i % 3 ? 'plate' : 'clunk', t + 0.3 + i * rnd(0.45, 0.65), rnd(0.12, 0.3), rnd(0.35, 0.7))
      e.duck(0.45, 7)
      break
    }
    case 'rocket': {
      const b = o.time ?? 2.8, echo = ac.createDelay(1), eg = gain(0.22)
      echo.delayTime.value = 0.62; echo.connect(filt('lowpass', 700, 0.3, eg))
      hit('clunk', t, 0.7, 0.8)
      hiss('brown', 'lowpass', 240, 0.8, t, 0.7, [[0.01, 2.2], [0.12, 0.8], [0.6, 0]])
      const w = hiss('white', 'bandpass', 700, 0.9, t, b, [[0.05, 0.9], [0.5, 0.5], [b * 0.6, 0.16], [b - 0.05, 0]])
      w.frequency.setValueAtTime(700, t); w.frequency.exponentialRampToValueAtTime(3200, t + 0.45); w.frequency.exponentialRampToValueAtTime(1400, t + b)
      for (const to of [at, echo]) {
        hiss('white', 'lowpass', 3400, 0.3, t + b, 0.5, [[0.004, 1.2], [0.05, 0.35], [0.4, 0]], to)
        hiss('brown', 'lowpass', 170, 0.9, t + b, 2.2, [[0.012, 2.8], [0.35, 0.9], [2, 0]], to)
      }
      // Falling stars.
      const g = gain(0), k = filt('highpass', 1800, 0.4, g)
      g.gain.setValueAtTime(0, t + b); g.gain.linearRampToValueAtTime(0.55 * v, t + b + 0.5); g.gain.linearRampToValueAtTime(0, t + b + 3.4)
      e.shot(e.made('crackle', () => crackle(ac)), k, { when: t + b, dur: 3.5, rate: 1.5 })
      break
    }
    case 'morse': {
      const u = o.time ?? 0.068, g = gain(0), marks = morse(o.text ?? 'CQD MGY'), last = marks.at(-1)
      if (!last) break
      for (const [a, d] of marks) { g.gain.setTargetAtTime(0.5 * v, t + a * u, 0.003); g.gain.setTargetAtTime(0, t + (a + d) * u - 0.004, 0.004) }
      const src = e.made('spark', () => spark(ac)), dur = (last[0] + last[1]) * u + 0.1
      e.shot(src, filt('bandpass', 1500, 0.7, g), { when: t, dur, loop: true }); e.shot(src, filt('lowpass', 900, 2, g), { when: t, dur, loop: true })
      break
    }
    case 'snap':
      hiss('white', 'lowpass', 6500, 0.3, t, 0.3, [[0.002, 2], [0.02, 0.5], [0.25, 0]])
      hit('wire', t, 0.6, rnd(0.85, 1.1)); hit('wire', t + 0.05, 0.3, rnd(0.5, 0.6)); hit('clunk', t + 0.01, 0.8, 0.7)
      hiss('brown', 'lowpass', 150, 0.7, t, 1.4, [[0.01, 1.9], [0.3, 0.5], [1.3, 0]])
      break
    case 'chime': [659.3, 523.3, 587.3, 392].forEach((f, i) => hit('clock', t + i * 0.62, 0.16, f / 523.3)); hit('clock', t + 3.4, 0.2, 0.5); break
    case 'telegraph': {
      // Lever across the segments, double stroke of the gong, and the answer from below.
      for (let i = 0; i < 7; i++) hit('tick', t + i * 0.075 + rnd(0, 0.012), 0.22, rnd(0.8, 1))
      for (const [d, g] of [[0.12, 0.42], [0.3, 0.5], [0.62, 0.55]]) hit('gong', t + d, g)
      for (const [d, g] of [[1.75, 0.2], [1.93, 0.24], [2.25, 0.26]]) hit('gong', t + d, g, 0.89)
      break
    }
    case 'lift': {
      const len = Math.max(1.6, o.time ?? 3.4), gate = (s: number) => {
        for (let i = 0, x = s; i < 9; i++, x += 0.05 - i * 0.002) hit('gate', x + rnd(0, 0.008), rnd(0.08, 0.16), rnd(0.8, 1.15))
        hit('clunk', s + 0.44, 0.5, 1.15)
      }
      gate(t)
      const g = gain(0), lp = filt('lowpass', 420, 0.6, g), s = t + 0.55, z = t + 0.55 + len - 0.6
      g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(0.075 * v, s + 0.4); g.gain.setValueAtTime(0.075 * v, z - 0.45); g.gain.linearRampToValueAtTime(0, z)
      for (const f of [49, 98.6, 147.3]) {
        const n = ac.createOscillator()
        n.type = f < 50 ? 'sawtooth' : 'triangle'
        n.frequency.setValueAtTime(f * 0.5, s); n.frequency.exponentialRampToValueAtTime(f, s + 0.5); n.frequency.setValueAtTime(f, z - 0.45); n.frequency.exponentialRampToValueAtTime(f * 0.55, z)
        n.connect(lp); n.start(s); n.stop(z + 0.02)
      }
      hiss('brown', 'bandpass', 260, 0.7, s, len, [[0.4, 0.14], [len - 1, 0.14], [len - 0.6, 0]])
      hit('clunk', z, 0.35, 0.9); gate(z + 0.15)
      break
    }
  }
}
