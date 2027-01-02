/** Short sounds. Most are finished clips from the workshop (synth-sounds.ts); those with a length of their own are put together here. */
import type { Engine } from './sound-engine.ts'
import type { Cue, CueOpts } from './sound.ts'
import { key, midi } from './sound-music.ts'

const rnd = (a: number, b: number) => a + Math.random() * (b - a)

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

/** Clips by cue: number of takes, level, spread of the playing speed, how late it may still come (s). */
const CLIP: Partial<Record<Cue, [takes: number, gain: number, spread: number, late: number]>> = {
  bell: [1, 1.5, 0, 3], impact: [1, 1.9, 0, 4], creak: [4, 1.5, 0.16, 2], whistle: [1, 1, 0, 3], splash: [2, 0.95, 0.08, 1.2], door: [3, 0.85, 0.06, 0.8], paper: [3, 1.2, 0.08, 1], valve: [1, 0.6, 0.07, 1.5],
  china: [4, 0.85, 0.07, 1], snap: [1, 1.5, 0.08, 1], coal: [3, 0.9, 0.06, 1.2], firedoor: [1, 0.95, 0.05, 1.2], stamp: [2, 0.9, 0.05, 0.6], typewriter: [3, 0.75, 0.04, 1], sack: [2, 0.95, 0.07, 1], hoist: [1, 0.7, 0.05, 1.5],
  water: [1, 0.75, 0.04, 1.5], dive: [1, 1, 0.04, 1], swim: [3, 0.8, 0.07, 1], ball: [2, 0.95, 0.04, 0.8], bike: [1, 0.7, 0.04, 1.5], rower: [1, 0.8, 0.04, 1.5], horse: [1, 0.75, 0.03, 1.5], dog: [3, 0.8, 0.05, 1], cat: [2, 0.6, 0.06, 1],
  top: [1, 0.75, 0.04, 1], oar: [3, 0.7, 0.07, 1], gull: [3, 0.7, 0.07, 1.5], click: [1, 1.1, 0, 0.3], success: [1, 0.6, 0, 1], page: [3, 1.1, 0.07, 0.8], steamhiss: [1, 0.6, 0.07, 1],
}
/** Parts of the cues that are put together here. */
const PARTS: Partial<Record<Cue, string[]>> = { rocket: ['mortar', 'burst', 'embers', 'white'], morse: ['spark'], dash: ['spark'], chime: ['clock'], telegraph: ['gong', 'tick'], lift: ['gate', 'clunk', 'pink'] }
/** Everything a cue needs, to be made ahead of time. */
export const clips = (c: Cue) => PARTS[c] ?? (CLIP[c] && CLIP[c][0] > 1 ? Array.from({ length: CLIP[c][0] }, (_, i) => `${c}#${i}`) : CLIP[c] ? [c] : [])

/** How far a sound carries: distance in metres at which it has lost half of its strength. */
const REACH: Record<Cue, number> = {
  bell: 45, impact: 200, creak: 14, whistle: 120, rocket: 150, morse: 5, dash: 5, splash: 28, door: 6, paper: 3, valve: 10, china: 5, snap: 40, chime: 8, lift: 6, telegraph: 7,
  coal: 9, firedoor: 14, stamp: 5, typewriter: 5, sack: 7, hoist: 12, water: 5, dive: 12, swim: 9, ball: 14, bike: 6, rower: 6, horse: 7, dog: 14, cat: 6, top: 4, oar: 12, gull: 40, click: 50, success: 50, page: 3, steamhiss: 9, key: 9,
}
/** Spark note, switched on and off by a key. */
export function sparkle(e: Engine, to: AudioNode, when: number, dur?: number) {
  const ac = e.ac, src: AudioBufferSourceNode[] = []
  for (const [type, f, q] of [['bandpass', 1500, 0.7], ['lowpass', 900, 2]] as const) {
    const b = ac.createBiquadFilter(), s = ac.createBufferSource()
    b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to)
    s.buffer = e.bank.peek('spark')!.buf; s.loop = true; s.connect(b); s.start(when); if (dur) s.stop(when + dur)
    s.onended = () => b.disconnect()
    src.push(s)
  }
  return () => { for (const s of src) s.stop() }
}
export function cue(e: Engine, c: Cue, o: CueOpts) {
  const at = e.place(o, REACH[c], c === 'impact' || (c === 'creak' && o.x === undefined), c === 'click' || c === 'success'), clip = CLIP[c]
  if (clip) {
    const [takes, gain, spread, late] = clip, g = e.ac.createGain()
    g.gain.value = gain * (o.volume ?? 1); g.connect(at)
    e.sample(takes > 1 ? e.take(c, takes) : c, g, rnd(1 - spread, 1 + spread), late)
    if (c === 'impact') e.duck(0.45, 7)
    return
  }
  if (c === 'key') {
    const m = Math.max(24, Math.min(103, midi(o.note ?? 'C4'))), k = key(m), g = e.ac.createGain(), v = o.volume ?? 1, lp = e.ac.createBiquadFilter()
    // A soft touch is not only quieter but rounder.
    lp.type = 'lowpass'; lp.Q.value = 0.3; lp.frequency.value = 1400 + 7000 * Math.min(1, v) ** 1.5
    g.gain.value = 1.3 * v; lp.connect(g).connect(at)
    e.sample(`piano@${k}`, lp, 2 ** ((m - k) / 12), 0.6)
    e.bank.want([k - 3, k + 3, k - 6, k + 6].filter(n => n > 22 && n < 105).map(n => `piano@${n}`), 0)
    return
  }
  e.when(PARTS[c]!, 1, () => assemble(e, c, o, at))
}
/** A moment made of parts that are all there. */
function assemble(e: Engine, c: Cue, o: CueOpts, at: AudioNode) {
  const ac = e.ac, t = ac.currentTime + 0.005, v = o.volume ?? 1, buf = (n: string) => e.bank.peek(n)!.buf
  const gain = (g: number, to: AudioNode = at) => { const n = ac.createGain(); n.gain.value = g; n.connect(to); return n }
  const filt = (type: BiquadFilterType, f: number, q: number, to: AudioNode) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n }
  /** Noise burst with an envelope; returns the filter to be swept. */
  const hiss = (kind: 'white' | 'pink', type: BiquadFilterType, f: number, q: number, when: number, dur: number, env: [number, number][], to: AudioNode = at) => {
    const g = gain(0, to), b = filt(type, f, q, g)
    g.gain.setValueAtTime(0, when)
    for (const [dt, a] of env) g.gain.linearRampToValueAtTime(a * v, when + dt)
    e.shot(buf(kind), b, { when, dur, loop: true, offset: Math.random() })
    return b
  }
  const hit = (name: string, when: number, g: number, rate = 1, to: AudioNode = at) => e.shot(buf(name), gain(g * v, to), { when, rate })

  switch (c) {
    case 'rocket': {
      const b = o.time ?? 2.8
      hit('mortar', t, 1.3)
      const w = hiss('white', 'bandpass', 700, 0.9, t, b, [[0.05, 0.9], [0.5, 0.5], [b * 0.6, 0.16], [b - 0.05, 0]])
      w.frequency.setValueAtTime(700, t); w.frequency.exponentialRampToValueAtTime(3200, t + 0.45); w.frequency.exponentialRampToValueAtTime(1400, t + b)
      hit('burst', t + b, 1.5)
      // Falling stars.
      const g = gain(0), k = filt('highpass', 1800, 0.4, g)
      g.gain.setValueAtTime(0, t + b); g.gain.linearRampToValueAtTime(0.55 * v, t + b + 0.5); g.gain.linearRampToValueAtTime(0, t + b + 3.4)
      e.shot(buf('embers'), k, { when: t + b, dur: 3.5, rate: 1.4, loop: true })
      break
    }
    case 'morse': case 'dash': {
      const u = o.time ?? 0.068, g = gain(0), marks = morse(c === 'dash' ? '-' : o.text ?? 'CQD MGY'), last = marks.at(-1)
      if (!last) break
      for (const [a, d] of marks) { g.gain.setTargetAtTime(0.25 * v, t + a * u, 0.003); g.gain.setTargetAtTime(0, t + (a + d) * u - 0.004, 0.004) }
      sparkle(e, g, t, (last[0] + last[1]) * u + 0.1)
      break
    }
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
      hiss('pink', 'bandpass', 260, 0.7, s, len, [[0.4, 0.3], [len - 1, 0.3], [len - 0.6, 0]])
      hit('clunk', z, 0.35, 0.9); gate(z + 0.15)
      break
    }
  }
}
