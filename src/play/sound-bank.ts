/**
 * Keeps the finished sounds. Every sound is made by a worker when it is first wanted (or a little
 * before, while nothing else is going on), one at a time, the urgent ones first. The main thread only
 * copies samples into an AudioBuffer.
 */
import type { Made } from './synth-job.ts'

export interface Clip { buf: AudioBuffer; loop?: [number, number] }
/** now: somebody is waiting; soon: this place will need it; idle: some day. */
export type Need = 0 | 1 | 2
interface Job { name: string; need: Need; done: (c: Clip | null) => void }

export class Bank {
  /** For the audio check: how long each sound took to make, in ms. */
  readonly times: Record<string, number> = {}
  private ac: BaseAudioContext
  private light: boolean
  private room: number
  private pause: number
  private have = new Map<string, Clip>()
  private asked = new Map<string, Promise<Clip | null>>()
  private jobs: Job[] = []
  private busy: Job | null = null
  private timer = 0
  private worker: Worker | null = null
  constructor(ac: BaseAudioContext, tier: number) {
    this.ac = ac; this.light = tier < 1
    this.room = [16, 28, 44, 64][tier] * 1e6
    // Leave weak devices time to breathe between two sounds nobody is waiting for.
    this.pause = [220, 90, 30, 20][tier]
    try {
      this.worker = new Worker(new URL('./synth-worker.ts', import.meta.url), { type: 'module' })
      this.worker.onmessage = (e: MessageEvent<Made & { name: string; ms: number; error?: string }>) => { if (e.data.error) this.finish(null); else { this.times[e.data.name] = e.data.ms; this.finish(e.data) } }
      this.worker.onerror = () => { this.worker?.terminate(); this.worker = null; const j = this.busy; if (j) this.start(j) }
    } catch { this.worker = null }
  }
  /** The sound if it is there already. */
  peek(name: string) {
    const c = this.have.get(name)
    if (c) { this.have.delete(name); this.have.set(name, c) }
    return c
  }
  get(name: string, need: Need = 2): Promise<Clip | null> {
    const c = this.peek(name)
    if (c) return Promise.resolve(c)
    const old = this.asked.get(name)
    if (old) { const j = this.jobs.find(x => x.name === name); if (j && need > j.need) { j.need = need; this.next() } return old }
    const p = new Promise<Clip | null>(done => this.jobs.push({ name, need, done }))
    this.asked.set(name, p)
    this.next()
    return p
  }
  want(names: string[], need: Need = 1) { for (const n of names) if (!this.have.has(n)) void this.get(n, need) }

  private next() {
    if (this.busy || !this.jobs.length) return
    let k = 0
    this.jobs.forEach((j, i) => { if (j.need > this.jobs[k].need) k = i })
    clearTimeout(this.timer); this.timer = 0
    if (!this.jobs[k].need) { this.timer = setTimeout(() => this.take(k), this.pause) as unknown as number; return }
    this.take(k)
  }
  private take(k: number) { const [j] = this.jobs.splice(k, 1); this.busy = j; this.start(j) }
  private start(j: Job) {
    if (this.worker) { this.worker.postMessage({ name: j.name, light: this.light }); return }
    // No worker to be had: between two frames, one sound at a time.
    void import('./synth-job.ts').then(({ job }) => setTimeout(() => { let m: Made | null = null; try { m = job(j.name, this.light) } catch { /* silence */ } this.finish(m) }, 30), () => this.finish(null))
  }
  private finish(m: Made | null) {
    const j = this.busy!
    this.busy = null
    this.asked.delete(j.name)
    let c: Clip | null = null
    if (m) {
      const buf = this.ac.createBuffer(m.ch.length, m.ch[0].length, m.rate)
      m.ch.forEach((d, i) => buf.copyToChannel(d, i))
      c = { buf, loop: m.loop }
      this.have.set(j.name, c)
      this.tidy()
    }
    j.done(c)
    this.next()
  }
  /** What has not been heard for longest goes first; it can be made again. */
  private tidy() {
    const size = (c: Clip) => c.buf.length * c.buf.numberOfChannels * 4
    let n = 0
    for (const c of this.have.values()) n += size(c)
    for (const [k, c] of this.have) { if (n <= this.room) break; if (this.have.size < 2) break; this.have.delete(k); n -= size(c) }
  }
}
