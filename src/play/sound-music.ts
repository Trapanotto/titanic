/**
 * Three pieces, written out as notes and played by modelled strings and a salon grand (synth-notes.ts).
 *   waltz  original, in the manner of a pre-war valse lente: violin, cello, piano
 *   hymn   'Bethany' (Nearer, my God, to Thee), Lowell Mason 1856: string ensemble
 *   elegy  original: solo cello, later violin, over held chords
 */
import type { Bank, Clip } from './sound-bank.ts'
import type { Piece } from './sound.ts'

type Bow = 'violin' | 'cello' | 'tutti'
const rnd = (a: number, b: number) => a + Math.random() * (b - a)

/** 'B4:2 D5:1 R:1 G2+D3+B3:4' = notes with length in beats, R = rest, + = chord. */
interface Part { bow?: Bow; piano?: boolean; vol: number; pan: number; at?: number; slide?: number; notes: string }
interface Score { bpm: number; bar: number; beats: number; parts: Part[]; wet: number; fade: number }
interface Ev { t: number; d: number; midi: number; v: number; p: number; from: number }

const NAMES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
/** 'C#4' → 61. */
export const midi = (n: string) => { const m = /^([A-G])([#b]?)(\d)$/.exec(n); return !m ? 60 : NAMES[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1) }
/** Move whole passages: 'B4:2' → 'B5:2'. */
const octave = (s: string, by: number) => s.replace(/([A-G][#b]?)(\d)/g, (_, n: string, o: string) => n + (+o + by))

// ---- waltz -------------------------------------------------------------------
/** Left hand and after-beats of the piano: bass, alternate bass, chord. */
const CH: Record<string, [string, string, string]> = {
  G: ['G2', 'D3', 'B3+D4+G4'], G7: ['G2', 'D3', 'B3+D4+F4'], E7: ['E2', 'G#2', 'B3+D4+E4'], Am: ['A2', 'E3', 'A3+C4+E4'],
  D7: ['D3', 'A2', 'A3+C4+F#4'], C: ['C3', 'G2', 'G3+C4+E4'], Cm: ['C3', 'G2', 'G3+C4+Eb4'], GD: ['D3', 'D2', 'G3+B3+D4'],
  Em: ['E2', 'B2', 'G3+B3+E4'], B7: ['B2', 'F#2', 'A3+B3+D#4'], A7: ['A2', 'E2', 'G3+A3+C#4'],
}
const oompah = (chords: string) => chords.split(' ').map((c, i) => { const k = CH[c]; return `${k[i % 2]}:1 ${k[2]}:1 ${k[2]}:1` }).join(' ')
const A1 = 'D5:2 B4:1 G4:1 B4:1 D5:1 E5:2 D5:1 C5:3 F#5:2 E5:1 C5:1 E5:1 D5:1 B4:3 A4:1 B4:1 C5:1 D5:2 B4:1 B4:1 D5:1 F5:1 E5:2 G5:1 Eb5:2 D5:1 D5:2 B4:1 C5:1 A4:1 F#4:1 G4:3 A4:2 R:1'
const A2 = 'D5:1.5 C#5:.5 D5:.5 B4:.5 G4:1 B4:1 D5:1 E5:1.5 D#5:.5 E5:.5 D5:.5 C5:2 E5:1 F#5:1.5 G5:.5 F#5:.5 E5:.5 C5:1 E5:1 D5:1 B4:2 D5:1 G5:1 F#5:1 F5:1 E5:1.5 F#5:.5 G5:1 Eb5:2 G5:1 D5:1.5 E5:.5 G5:1 B5:2 G#5:1 A5:1.5 G5:.5 E5:1 C5:1 E5:.5 D5:.5 F#4:1 G4:3 G4:1 R:2'
const HA1 = 'G G E7 Am D7 D7 G D7 G G7 C Cm GD D7 G D7'
const HA2 = 'G G E7 Am D7 D7 G G7 C Cm GD E7 Am D7 G G'
const HB = 'Em Em B7 B7 B7 B7 Em Em Am Am Em C A7 D7 G D7'
const CA1 = 'B3:3 D4:3 G#3:3 A3:2 C4:1 C4:3 A3:3 G3:2 B3:1 F#3:3 B3:3 F3:3 E3:2 G3:1 Eb3:3 D3:3 C4:3 B3:2 D4:1 C4:3'
const CA2 = 'B3:3 D4:3 G#3:3 A3:2 C4:1 C4:3 A3:3 G3:3 F3:3 E3:3 Eb3:3 D3:3 G#3:3 A3:3 F#3:3 G3:3 G2:2 R:1'
const CB = 'B3:2 G3:1 E3:1 G3:1 B3:1 A3:2 F#3:1 D#3:1 F#3:1 A3:1 C4:2 B3:1 A3:1 F#3:1 D#3:1 E3:2 G3:1 B3:3 C4:2 A3:1 E4:2 C4:1 B3:2 G3:1 E4:3 C#4:2 E4:1 D4:1 C4:1 A3:1 B3:2 G3:1 A3:1 B3:1 C4:1'
const VB = 'R:3 G5:3 F#5:3 D#5:3 A5:3 F#5:2 D#5:1 E5:3 G5:3 E5:3 A5:3 G5:3 G5:3 G5:3 F#5:3 D5:3 F#5:1.5 E5:.5 D5:1'

// ---- hymn: four voices, eight-bar halves ----------------------------------------
const S = 'B4:2 A4:1 G4:1 G4:1 E4:1 E4:2 D4:2 G4:1 B4:1 A4:4 B4:2 A4:1 G4:1 G4:1 E4:1 E4:2 D4:1 G4:1 F#4:1 A4:1 G4:4 D5:2 E5:1 D5:1 D5:1 B4:1 D5:2 D5:2 E5:1 D5:1 D5:1 B4:1 A4:2 B4:2 A4:1 G4:1 G4:1 E4:1 E4:2 D4:1 G4:1 F#4:1 A4:1 G4:4'
const AL = 'D4:2 D4:1 D4:1 E4:1 C4:1 C4:2 B3:2 B3:1 D4:1 D4:4 D4:2 F#4:1 D4:1 E4:1 C4:1 C4:2 B3:1 D4:1 D4:1 C4:1 B3:4 G4:4 G4:2 G4:2 G4:4 G4:2 F#4:2 D4:2 F#4:1 D4:1 E4:1 C4:1 C4:2 B3:1 D4:1 D4:1 C4:1 B3:4'
const TE = 'B3:2 C4:1 B3:1 G3:4 G3:4 A3:2 F#3:2 G3:2 C4:1 B3:1 G3:4 G3:1 B3:1 A3:1 F#3:1 G3:4 B3:2 C4:1 B3:1 B3:1 D4:1 B3:2 B3:2 C4:1 B3:1 B3:1 D4:1 D4:2 B3:2 C4:1 B3:1 G3:4 G3:1 B3:1 A3:1 F#3:1 G3:4'
const BA = 'G2:2 F#2:1 G2:1 C3:2 A2:2 B2:2 E3:1 G2:1 D3:2 C3:2 B2:2 D3:1 G2:1 C3:2 A2:2 D3:4 G2:4 G2:2 C3:1 G2:1 G2:2 B2:2 G2:2 C3:1 G2:1 G2:2 D3:2 G2:2 A2:1 B2:1 C3:2 A2:2 D3:4 G2:4'

const SCORES: Record<Piece, Score> = {
  waltz: {
    bpm: 122, bar: 3, beats: 12 + 64 * 3, wet: 0.3, fade: 1.6,
    parts: [
      { bow: 'violin', vol: 0.62, pan: -0.25, slide: 0.4, at: 12, notes: [A1, A2, VB, A2].join(' ') },
      { bow: 'cello', vol: 0.5, pan: 0.25, slide: 0.25, at: 12, notes: [CA1, CA2, CB, CA2].join(' ') },
      { piano: true, vol: 0.5, pan: 0.05, notes: oompah(['G E7 Am D7', HA1, HA2, HB, HA2].join(' ')) },
    ],
  },
  hymn: {
    bpm: 57, bar: 4, beats: 64 * 2 + 14, wet: 0.5, fade: 3.5,
    parts: [
      { bow: 'tutti', vol: 0.62, pan: -0.35, notes: `${S} ${S} G4:4 G4:5` },
      { bow: 'violin', vol: 0.2, pan: -0.15, slide: 0.2, at: 64, notes: octave(S, 1) },
      { bow: 'tutti', vol: 0.4, pan: 0.05, notes: `${AL} ${AL} C4:4 B3:5` },
      { bow: 'tutti', vol: 0.42, pan: 0.3, notes: `${TE} ${TE} E3:4 D3:5` },
      { bow: 'tutti', vol: 0.55, pan: 0.42, notes: `${BA} ${BA} C3:4 G2:5` },
    ],
  },
  elegy: {
    bpm: 50, bar: 4, beats: 80, wet: 0.65, fade: 4,
    parts: [
      { bow: 'tutti', vol: 0.3, pan: 0.1, notes: 'D3+A3+F4:4 Bb2+F3+D4:4 G2+D3+Bb3:4 A2+E3+C#4:4 D3+A3+F4:4 C3+G3+E4:4 Bb2+F3+D4:4 A2+E3+C#4:4 F2+C3+A3:4 C3+G3+E4:4 G2+D3+Bb3:4 D3+A3+F4:4 Bb2+F3+D4:4 G2+E3+Bb3:4 A2+E3+C#4:4 D3+A3+D4:4 D2+A2+F#3+D4:9' },
      { bow: 'cello', vol: 0.7, pan: 0.2, slide: 0.45, notes: 'R:2 A3:2 D4:3 C4:1 Bb3:2 G3:1 A3:1 A3:3 R:1 R:28 R:4 D3:3 C3:1 Bb2:2 G2:2 A2:4 D3:4' },
      { bow: 'violin', vol: 0.55, pan: -0.3, slide: 0.45, at: 16, notes: 'R:1 A4:1 D5:2 E5:3 D5:1 D5:2 C5:1 Bb4:1 A4:4 C5:3 A4:1 G4:3 E4:1 Bb4:2 A4:1 G4:1 A4:2 F4:2 D5:3 C5:1 Bb4:2 G4:2 A4:2 E4:2 D4:4 R:2 A4:7' },
    ],
  },
}

/** Beat → seconds with a breath at the end of each phrase; also the shape of the dynamics. */
function shape(s: Score) {
  const time = [0], phrase = s.bar * (s.bar === 3 ? 8 : 4), step = 60 / s.bpm / 4
  for (let i = 0; i < s.beats * 4; i++) {
    const b = i / 4, u = (b % phrase) / phrase, left = s.beats - b
    time.push(time[i] + step * (1 - 0.025 * Math.sin(u * Math.PI) + (u > 0.86 ? 0.07 : 0) + (left < s.bar * 2.5 ? 0.16 : 0)))
  }
  return {
    at: (b: number) => { const i = Math.min(time.length - 2, Math.floor(b * 4)); return time[i] + (time[i + 1] - time[i]) * (b * 4 - i) },
    swell: (b: number) => { const u = (b % phrase) / phrase; return 0.68 + 0.42 * Math.sin(Math.PI * Math.min(1, u * 1.05) ** 1.3) },
    total: time[time.length - 1],
  }
}
/** The whole piece grows towards its last third and withdraws. */
const arc = (u: number) => 0.82 + 0.24 * Math.sin(Math.PI * Math.min(1, u * 0.78 + 0.02) ** 1.4) - (u > 0.94 ? (u - 0.94) * 3 : 0)
function compile(s: Score) {
  const sh = shape(s), ev: Ev[] = []
  s.parts.forEach((p, pi) => {
    let b = p.at ?? 0, from = 0
    for (const tok of p.notes.split(' ')) {
      const [n, l] = tok.split(':'), beat = b % s.bar, d = +l
      if (n !== 'R') {
        // The second beat of a waltz comes a little early.
        const late = p.piano && beat === 1 ? -0.022 : 0
        const v = p.piano ? (beat === 0 ? 1 : beat === 1 ? 0.5 : 0.42) : sh.swell(b) * arc(b / s.beats) * (beat === 0 ? 1.05 : 0.97)
        const t = sh.at(b), end = sh.at(Math.min(s.beats, b + d))
        for (const x of n.split('+')) { const m = midi(x); ev.push({ t: t + late, d: end - t, midi: m, v, p: pi, from: Math.abs(m - from) < 8 && d >= s.bar / 3 ? from : 0 }); from = m }
      } else from = 0
      b += d
    }
  })
  return { ev: ev.sort((a, b) => a.t - b.t), total: sh.total }
}

/** One modelled note serves its neighbours: strings every four semitones, the piano every three. */
const grid = (m: number) => Math.round(m / 4) * 4
export const key = (m: number) => Math.round(m / 3) * 3
const source = (p: Part, m: number) => (p.piano ? `piano@${key(m)}` : `${p.bow}@${grid(m)}`)
export class Band {
  readonly ac: BaseAudioContext
  readonly tier: number
  readonly bank: Bank
  private scores = new Map<Piece, { s: Score; ev: Ev[]; total: number; names: string[] }>()
  constructor(ac: BaseAudioContext, tier: number, bank: Bank) { this.ac = ac; this.tier = tier; this.bank = bank }
  private score(piece: Piece) {
    let c = this.scores.get(piece)
    if (!c) { const s = SCORES[piece], { ev, total } = compile(s); this.scores.set(piece, (c = { s, ev, total, names: [...new Set(ev.map(e => source(s.parts[e.p], e.midi)))] })) }
    return c
  }
  hall(piece: Piece) { return `verb:${((piece === 'waltz' ? 1.3 : 2.6) * (this.tier > 1 ? 1 : 0.7)).toFixed(2)},${piece === 'waltz' ? 0.45 : 0.3},0.018,${this.ac.sampleRate}` }
  /** All notes of a piece, before it is needed. */
  warm(piece: Piece) { this.bank.want([...this.score(piece).names, ...(this.tier ? [this.hall(piece)] : [])], 0) }
  async prepare(piece: Piece) {
    const c = this.score(piece), kit = new Map<string, Clip>()
    const hall = this.tier ? this.bank.get(this.hall(piece), 1) : null
    await Promise.all(c.names.map(n => this.bank.get(n, 1).then(b => { if (b) kit.set(n, b) })))
    return { ...c, kit, hall: await hall }
  }
}
type Ready = Awaited<ReturnType<Band['prepare']>>

/** One performance of a piece. Fades in, repeats, fades out and takes its nodes with it. */
export class Performance {
  readonly piece: Piece
  readonly out: GainNode
  /** Set while the music comes from a place in the room. */
  readonly pan: StereoPannerNode
  readonly place: GainNode
  gone = false
  private band: Band
  private ready: Ready | null = null
  private buses: AudioNode[] = []
  private i = 0
  private origin = 0
  private end = Infinity
  private from: number
  private playing = new Set<AudioBufferSourceNode>()

  constructor(band: Band, piece: Piece, dest: AudioNode, volume: number, from = 0) {
    const ac = band.ac
    this.band = band; this.piece = piece; this.from = from
    this.out = ac.createGain(); this.place = ac.createGain(); this.pan = ac.createStereoPanner()
    this.out.gain.value = 0
    this.out.connect(this.place).connect(this.pan).connect(dest)
    void band.prepare(piece).then(r => {
      if (this.gone || this.end < Infinity) return
      const s = r.s
      let wet: AudioNode | null = null
      if (r.hall) {
        const c = ac.createConvolver(), g = ac.createGain()
        c.normalize = false; c.buffer = r.hall.buf
        g.gain.value = s.wet; c.connect(g).connect(this.out); wet = c
      }
      for (const p of s.parts) {
        const n = ac.createStereoPanner()
        n.pan.value = p.pan; n.connect(this.out); if (wet) n.connect(wet)
        this.buses.push(n)
      }
      this.origin = ac.currentTime + 0.15 - this.from
      while (this.i < r.ev.length && r.ev[this.i].t < this.from) this.i++
      this.out.gain.setValueAtTime(0, ac.currentTime)
      this.out.gain.linearRampToValueAtTime(volume, ac.currentTime + (this.from ? 2 : piece === 'waltz' ? 0.6 : 0.2))
      this.ready = r
    }).catch(() => { this.gone = true })
  }
  /** Position in the piece, rounded down to a bar line, to resume later. */
  get at() {
    const r = this.ready
    if (!r) return this.from
    const bar = (60 / r.s.bpm) * r.s.bar, t = Math.max(0, this.band.ac.currentTime - this.origin)
    return Math.floor(t / bar) * bar % r.total
  }
  stop(fade?: number) {
    if (this.end < Infinity) return
    const ac = this.band.ac, t = ac.currentTime, f = fade ?? SCORES[this.piece].fade
    this.out.gain.cancelScheduledValues(t)
    this.out.gain.setTargetAtTime(0, t, f / 4)
    this.end = t + f * 1.4
  }
  update() {
    const ac = this.band.ac, now = ac.currentTime
    if (now > this.end) {
      this.gone = true
      for (const s of this.playing) try { s.stop() } catch { /* never started */ }
      this.pan.disconnect(); this.out.disconnect(); this.buses.forEach(b => b.disconnect())
      return
    }
    const r = this.ready
    if (!r || this.end < Infinity) return
    // Generous lookahead: loading and scene changes may hold the main thread for a while.
    for (let guard = 0; guard < 400; guard++) {
      if (this.i >= r.ev.length) { this.i = 0; this.origin += r.total }
      const e = r.ev[this.i], t = this.origin + e.t
      if (t > now + 1.3) break
      if (t < now - 0.3) { this.origin += now - t + 0.1; continue }
      this.note(r, e, Math.max(now, t + rnd(-0.011, 0.011)))
      this.i++
    }
  }
  private note(r: Ready, e: Ev, t: number) {
    const ac = this.band.ac, p = r.s.parts[e.p], src = ac.createBufferSource(), g = ac.createGain(), a = g.gain, v = p.vol * e.v * rnd(0.93, 1.05) * (p.bow === 'tutti' ? 0.75 : 1)
    const name = source(p, e.midi), c = r.kit.get(name)
    if (!c) return
    const rate = 2 ** ((e.midi - +name.split('@')[1]) / 12)
    let stop: number
    src.buffer = c.buf
    if (p.piano) {
      const lp = ac.createBiquadFilter()
      src.playbackRate.value = rate
      lp.type = 'lowpass'; lp.frequency.value = 1000 + 2600 * e.v; lp.Q.value = 0.3
      const hold = e.v > 0.9 ? e.d * 2.1 : e.d * 0.85
      a.setValueAtTime(v, t); a.setTargetAtTime(0, t + hold, 0.09); stop = t + hold + 0.5
      src.connect(lp).connect(g)
    } else {
      const q = src.playbackRate
      if (c.loop) { src.loop = true; src.loopStart = c.loop[0]; src.loopEnd = c.loop[1] }
      // Portamento, as every salon violinist of 1912 would have done it.
      if (e.from && e.from !== e.midi && Math.random() < (p.slide ?? 0)) {
        const near = rate * 2 ** (Math.max(-3, Math.min(3, e.from - e.midi)) / 12)
        q.setValueAtTime(near, t); q.setTargetAtTime(rate, t + 0.03, 0.035)
      } else q.value = rate
      const rel = p.bow === 'tutti' ? 0.16 : 0.1
      a.setValueAtTime(0, t); a.linearRampToValueAtTime(v * 0.9, t + (e.d < 0.4 ? 0.03 : 0.07))
      if (e.d > 0.9) { a.linearRampToValueAtTime(v * 1.06, t + e.d * 0.5); a.linearRampToValueAtTime(v * 0.84, t + e.d) }
      else a.setValueAtTime(v * 0.9, t + e.d)
      a.setTargetAtTime(0, t + e.d + 0.02, rel); stop = t + e.d + rel * 7
      src.connect(g)
    }
    g.connect(this.buses[e.p])
    src.start(t); src.stop(stop)
    this.playing.add(src)
    src.onended = () => { this.playing.delete(src); g.disconnect() }
  }
}
/** For tests: every part must fill its bars. */
export const lengths = () => Object.fromEntries(Object.entries(SCORES).map(([k, s]) => [k, [s.beats, ...s.parts.map(p => (p.at ?? 0) + p.notes.split(' ').reduce((a, t) => a + +t.split(':')[1], 0))]]))
