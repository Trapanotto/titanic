/** What the player has done tonight, and how it is kept: pure logic without picture or sound. */
import { events, memories, scenes, sketches, type Key, type Postscript } from './texts.ts'

export const DURATIONS = [10, 30, 60, 160] as const
export type Path = 'nacht' | 'boot' | 'salon' | 'lichter' | 'ruder'
export const PATHS: readonly Path[] = ['nacht', 'boot', 'salon', 'lichter', 'ruder']
/** Departure of the two boats one can leave with, minutes after 23:00. */
export const LAUNCH = { seven: 105, d: 185 } as const
export const START = 38, LATE = 170, END = 200
export interface Entry { at: number; key: Key }
export type Letter = 'off' | 'carried' | 'delivered'
/** Everything needed to begin a chapter again. */
export interface Chapter {
  path: Path; beat: string; at: number
  journal: Entry[]; letter: Letter; postscript: Postscript; boat: '' | 'seven' | 'd'; race: boolean
}
export interface Save extends Chapter { v: 1; duration: number; chapters: Chapter[] }

/** '0:38', minutes after 23:00. */
export const time = (m: number) => { const t = Math.floor(m + 1e-4) + 23 * 60; return `${Math.floor(t / 60) % 24}:${String(t % 60).padStart(2, '0')}` }
/** Minutes and seconds of a span. */
export const span = (m: number) => { const s = Math.max(0, Math.ceil(m * 60 - 1e-6)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }
/** Minutes of ship's time per second when the night from 23:40 to 2:20 lasts `duration` minutes. */
export const pace = (duration: number) => 160 / (60 * duration)

/** The seven tasks of "Das letzte Boot", in the order of the way. */
export const TASKS: readonly (readonly [Key, string])[] = [
  ['jacket', 'Weste anlegen'], ['letter', 'Brief mitnehmen'], ['bell', 'Nachbarn warnen'], ['nora', 'Nora abholen'],
  ['delivery', 'Brief übergeben'], ['brother', 'Nora zu ihrem Bruder bringen'], ['d', 'Ins Boot steigen'],
]

export class Log {
  path: Path = 'nacht'
  beat = ''
  at = START
  duration = 10
  journal: Entry[] = []
  letter: Letter = 'off'
  postscript: Postscript = 'none'
  boat: '' | 'seven' | 'd' = ''
  race = false
  chapters: Chapter[] = []

  has(key: Key) { return this.journal.some(e => e.key === key) }
  /** True when it is new. */
  add(key: Key, at = this.at) {
    if (this.has(key)) return false
    this.journal.push({ at, key })
    return true
  }
  get sketches() { return sketches.filter(s => this.has(s.key)).length }
  get tasks() { return TASKS.filter(([k]) => this.has(k)).length }

  /** Remember the beginning of a beat; going back drops what came later. */
  mark(beat: string) {
    this.beat = beat
    const k = this.chapters.findIndex(c => c.beat === beat)
    if (k >= 0) this.chapters.length = k
    this.chapters.push(this.chapter())
    if (this.chapters.length > 32) this.chapters.splice(1, 1)
  }
  private chapter(): Chapter {
    const { path, beat, at, letter, postscript, boat, race } = this
    return { path, beat, at, journal: this.journal.map(e => ({ ...e })), letter, postscript, boat, race }
  }
  /** Back to the start of a chapter. */
  rewind(i: number) {
    const c = this.chapters[i]
    if (!c) return false
    this.take(c); this.chapters.length = i
    return true
  }
  /** Last chapter from which a boat can still be reached. */
  get lastChance() {
    for (let i = this.chapters.length - 1; i >= 0; i--) { const c = this.chapters[i]; if (!c.boat && c.at < LAUNCH.d && c.beat !== 'abschied' && c.beat !== 'untergang') return i }
    return -1
  }
  private take(c: Chapter) {
    this.path = c.path; this.beat = c.beat; this.at = c.at; this.journal = c.journal.map(e => ({ ...e }))
    this.letter = c.letter; this.postscript = c.postscript; this.boat = c.boat; this.race = c.race
  }

  save(): Save { return { v: 1, duration: this.duration, ...this.chapter(), chapters: this.chapters.map(c => ({ ...c, journal: c.journal.map(e => ({ ...e })) })) } }
  /** Anything not written by save() is refused as a whole. */
  static read(data: unknown): Log | null {
    const d = data as Save
    if (!d || typeof d !== 'object' || d.v !== 1 || !(DURATIONS as readonly number[]).includes(d.duration) || !chapter(d)) return null
    if (!Array.isArray(d.chapters) || d.chapters.length > 32 || !d.chapters.every(chapter)) return null
    const l = new Log()
    l.duration = d.duration; l.take(d); l.chapters = d.chapters.map(c => ({ ...c, journal: c.journal.map(e => ({ at: e.at, key: e.key })) }))
    return l
  }

  /** Own steps and the events of the ship up to now, in order. */
  rows(now = this.at) {
    const all = [...this.journal.map(e => ({ at: e.at, text: memories[e.key] as string, own: true })), ...events.filter(e => e.at <= now).map(e => ({ at: e.at, text: e.title, own: false }))]
    return all.sort((a, b) => a.at - b.at || Number(a.own) - Number(b.own))
  }
  text(now = this.at) { return ['DIE LETZTE NACHT · MEIN LOGBUCH', '14./15. April 1912', '', ...this.rows(now).map(r => `${time(r.at)}  ${r.text}`), '', 'Fiktive Geschichte vor historischem Hintergrund.'].join('\r\n') }
}
const LETTERS = ['off', 'carried', 'delivered'], BOATS = ['', 'seven', 'd'], PS = ['none', 'song', 'garden']
function chapter(c: Chapter) {
  return !!c && typeof c === 'object' && PATHS.includes(c.path) && typeof c.beat === 'string' && /^[a-z]{0,20}$/.test(c.beat)
    && Number.isFinite(c.at) && c.at >= 0 && c.at <= 600 && LETTERS.includes(c.letter) && PS.includes(c.postscript) && BOATS.includes(c.boat) && typeof c.race === 'boolean'
    && Array.isArray(c.journal) && c.journal.length <= 60 && c.journal.every(e => e && Object.hasOwn(memories, e.key) && Number.isFinite(e.at))
    && new Set(c.journal.map(e => e.key)).size === c.journal.length
}

// ---- storage --------------------------------------------------------------------
const PREFIX = 'titanic.nacht.'
export const KEYS = ['stand', 'hand', 'dauer', 'szenen', 'zeit', 'hilfen'] as const
type Store = (typeof KEYS)[number]
export const store = {
  get(k: Store): unknown { try { return JSON.parse(localStorage.getItem(PREFIX + k) ?? 'null') } catch { return null } },
  /** False when the browser keeps nothing (private mode, full). */
  set(k: Store, v: unknown) { try { if (v === null) localStorage.removeItem(PREFIX + k); else localStorage.setItem(PREFIX + k, JSON.stringify(v)); return true } catch { return false } },
}
const ids = scenes.map(s => s.id) as string[]
export const valid: Record<Store, (v: unknown) => boolean> = {
  stand: v => !!Log.read(v), hand: v => !!Log.read(v), dauer: v => (DURATIONS as readonly unknown[]).includes(v),
  szenen: v => Array.isArray(v) && v.every(s => ids.includes(s)), zeit: v => typeof v === 'number' && v > 0 && v <= 15,
  hilfen: v => !!v && typeof v === 'object' && Object.values(v).every(x => typeof x === 'boolean'),
}
/** Everything of this mode for the export of all saves. */
export const exportAll = () => Object.fromEntries(KEYS.map(k => [k, store.get(k)]).filter(([, v]) => v !== null)) as Record<string, unknown>
/** Number of entries taken over; unknown or damaged ones are skipped. */
export function importAll(data: unknown) {
  let n = 0
  if (data && typeof data === 'object') for (const k of KEYS) { const v = (data as Record<string, unknown>)[k]; if (v !== undefined && v !== null && valid[k](v) && store.set(k, v)) n++ }
  return n
}
/** Saved scenes completed so far, with the new ones. */
export function finished(log: Log, before: unknown = store.get('szenen')) {
  const had = Array.isArray(before) ? before : []
  return scenes.filter(s => had.includes(s.id) || log.has(s.key)).map(s => s.id as string)
}
