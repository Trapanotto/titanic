import type { Ctx } from '../core/world.ts'
import type { Engine } from './sound-engine.ts'
export type Cue = 'bell' | 'impact' | 'creak' | 'whistle' | 'rocket' | 'morse' | 'splash' | 'door' | 'paper' | 'valve' | 'china' | 'snap' | 'chime' | 'lift' | 'telegraph'
  | 'coal' | 'firedoor' | 'stamp' | 'typewriter' | 'sack' | 'hoist' | 'water' | 'dive' | 'swim' | 'oar' | 'ball' | 'bike' | 'rower' | 'horse' | 'dog' | 'cat' | 'gull' | 'top' | 'page' | 'steamhiss'
  /** Small confirmation; two soft notes. Without position and echo. */
  | 'click' | 'success'
  /** One piano note, see CueOpts.note. One dash of Morse; for a key held down use tone(). */
  | 'key' | 'dash'
export type Piece = 'waltz' | 'hymn' | 'elegy'
export interface CueOpts {
  volume?: number
  /** Ship-local position in metres; without it the sound is everywhere. */
  x?: number; y?: number; z?: number
  /** Morse text: letters and digits, or raw dots and dashes ('.', '-', '...---...'). Default 'CQD MGY'. */
  text?: string
  /** Morse: length of a dot. Rocket: launch to burst. Lift: length of the ride. In seconds. */
  time?: number
  /** Piano note of 'key': 'C4', 'F#3', 'Bb5'. C1 to G7, default C4. */
  note?: string
}
export interface MusicOpts { volume?: number; x?: number; y?: number; z?: number }

/**
 * Web Audio. Silent until unlock() is called from a user gesture. This file only looks after the
 * life of the audio context; the synthesiser is a separate chunk that is loaded after unlocking. There are no recordings: all
 * sounds are made in a worker when they are first needed (sound-bank.ts, synth-*.ts).
 */
export class Sound {
  muted = false
  /** The waltz starts by itself in lounge and dining saloon. Off as soon as the story picks music. */
  auto = true
  private ac: AudioContext | null = null
  private engine: Engine | null = null
  private loading = false
  private paused = false
  private ctx: Ctx | null = null
  private wish: { m: Piece | null; o?: MusicOpts } | null = null
  private clock = -1
  private stuck = 0

  unlock() {
    if (!this.ac) {
      const A = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!A) return
      try { this.ac = new A({ latencyHint: (this.ctx?.q.tier ?? 1) === 0 ? 'balanced' : 'interactive' }) } catch { return }
      const ac = this.ac
      // Phone calls, Siri and other apps interrupt the context; it comes back with the next touch at the latest.
      const wake = () => { if (this.wanted && ac.state !== 'running') void ac.resume().catch(() => {}) }
      for (const e of ['pointerup', 'touchend', 'keydown']) addEventListener(e, wake, { passive: true })
      addEventListener('pageshow', wake)
      ac.onstatechange = () => { if (ac.state === 'running') this.start(); else setTimeout(wake, 250) }
      // Safari opens the output only when something is played inside the gesture.
      const s = ac.createBufferSource()
      s.buffer = ac.createBuffer(1, 1, ac.sampleRate); s.connect(ac.destination); s.start()
    }
    this.sync()
  }
  play(c: Cue, o: CueOpts = {}) { if (this.live) this.engine!.play(c, o) }
  /** 'wood' | 'carpet' | 'iron' | 'tile' | 'water'; 'metal' and 'stone' are understood, anything else is wood. */
  step(surface: string) { if (this.live) this.engine!.step(surface) }
  /** Morse key: sounds from tone(true) to tone(false). Position and volume as for play(). */
  tone(on: boolean, o?: CueOpts) { if (!on || this.live) this.engine?.tone(on, o) }
  /** Background music: 'waltz' (saloon), 'hymn' (last night), 'elegy' (ending) or null. */
  music(m: Piece | null, o?: MusicOpts) {
    // Back in the menu the walk may have its waltz again; any other call means the story conducts.
    this.auto = m === null && this.inMenu
    this.wish = { m, o }
    this.engine?.music(m, o)
  }
  mute(v: boolean) { this.muted = v; this.sync() }
  /** Suspend everything while paused or hidden. */
  pause(v: boolean) { this.paused = v; this.sync() }
  update(dt: number, ctx: Ctx) {
    this.ctx = ctx
    if (!this.live) return
    this.engine!.update(dt, ctx, this.auto)
    // Safari sometimes reports 'running' after an interruption although time stands still.
    const t = this.ac!.currentTime
    this.stuck = t === this.clock ? this.stuck + dt : 0
    this.clock = t
    if (this.stuck > 2) { this.stuck = -8; const ac = this.ac!; void ac.suspend().then(() => { if (this.wanted) return ac.resume() }).catch(() => {}) }
  }

  private get inMenu() { const c = this.ctx; return !c || (c.player.frozen && c.world.only?.length === 1 && c.world.only[0] === 'deck') }
  private get wanted() { return !!this.ac && !this.muted && !this.paused && !document.hidden }
  private get live() { return !!this.engine && this.wanted && this.ac!.state === 'running' }
  private sync() {
    const ac = this.ac
    if (!ac) return
    if (this.wanted) {
      if (ac.state !== 'running') void ac.resume().catch(() => {})
      else this.start()
      this.engine?.fade(1)
    } else {
      this.engine?.fade(0)
      setTimeout(() => { if (!this.wanted && ac.state === 'running') void ac.suspend().catch(() => {}) }, 140)
    }
  }
  private start() {
    if (this.engine || this.loading || !this.wanted) return
    this.loading = true
    import('./sound-engine.ts').then(({ Engine }) => {
      this.engine = new Engine(this.ac!, this.ctx?.q.tier ?? 1)
      if (this.wish) this.engine.music(this.wish.m, this.wish.o)
      this.engine.fade(this.wanted ? 1 : 0)
    }).catch(() => {}).finally(() => { this.loading = false })
  }
}
