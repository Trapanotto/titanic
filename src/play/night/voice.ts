/** Spoken directions and quiet clicks from where the way leads. Only voices on the device are used. */
import type { Ctx } from '../../core/world.ts'
import type { Stage } from '../night-stage.ts'

/** 'vor dir, 12 Meter' for a target seen from a position and heading. Pure. */
export function direction(p: { x: number; y: number; z: number }, yaw: number, o: { x: number; y: number; z: number }) {
  const d = Math.hypot(o.x - p.x, o.z - p.z), up = o.y - p.y
  let a = Math.atan2(o.z - p.z, o.x - p.x) - yaw
  a -= Math.round(a / (2 * Math.PI)) * 2 * Math.PI
  const w = Math.abs(a), side = a > 0 ? 'rechts' : 'links'
  const text = w < 0.35 ? 'geradeaus' : w < 1.1 ? 'halb ' + side : w < 2.3 ? side : 'hinter dir'
  return `${text}, ${Math.max(1, Math.round(d))} Meter${up > 1.6 ? ', höher' : up < -1.6 ? ', tiefer' : ''}`
}
export class Voice {
  speak = false
  clicks = false
  private last = ''
  private due = 0
  private ctx: Ctx
  constructor(ctx: Ctx) { this.ctx = ctx }
  private get voice() { return window.speechSynthesis?.getVoices().find(v => v.localService && /^de([-_]|$)/i.test(v.lang)) }
  /** Null while the browser has not answered, which some do late. */
  get able() { return !!this.voice }
  say(text: string) {
    const v = this.voice
    if (!v) return false
    speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text.replaceAll(' · ', '. ')); u.voice = v; u.lang = v.lang
    speechSynthesis.speak(u)
    return true
  }
  stop() { if (window.speechSynthesis?.speaking) speechSynthesis.cancel(); this.last = '' }
  /** Objective and direction, shown and spoken. */
  where(s: Stage) {
    const { player, ui } = this.ctx, o = s.next ?? s.target, text = s.text ? s.text + (o && !player.camera ? '. ' + direction(player.pos, player.yaw, o) + '.' : '') : 'Gerade ist nichts zu tun.'
    void ui.say('', text, 4)
    if (this.speak) this.say(text)
  }
  update(dt: number, s: Stage) {
    if (this.speak && s.text && s.text !== this.last) { this.last = s.text; this.say(s.text) }
    if (!this.clicks || !s.next || this.ctx.player.camera) return
    this.due -= dt
    if (this.due > 0) return
    const o = s.next, p = this.ctx.player.pos, near = Math.hypot(o.x - p.x, o.z - p.z)
    this.due = 0.7 + Math.min(1.6, near * 0.12)
    this.ctx.sound.play('valve', { volume: 0.22, x: p.x + ((o.x - p.x) / (near || 1)) * 3, y: p.y + 1.5, z: p.z + ((o.z - p.z) / (near || 1)) * 3 })
  }
}
/** Sounds in words. */
export const CAPTIONS: Record<string, string> = {
  bell: 'Eine Glocke läutet', impact: 'Ein dumpfer Stoß geht durch den Rumpf', creak: 'Holz und Stahl knarren', whistle: 'Dampf strömt ab', rocket: 'Eine Rakete steigt auf', morse: 'Morsezeichen', splash: 'Wasser plätschert',
  door: 'Eine Tür', paper: 'Papier raschelt', china: 'Geschirr klirrt', snap: 'Ein Tau löst sich', chime: 'Eine Uhr schlägt', lift: 'Der Aufzug fährt', telegraph: 'Der Maschinentelegraf klingelt',
}
