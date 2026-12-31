import type { Ctx } from '../core/world.ts'
export type Cue = 'bell' | 'impact' | 'creak' | 'whistle' | 'rocket' | 'morse' | 'splash' | 'door' | 'paper' | 'valve' | 'china' | 'snap' | 'chime' | 'lift' | 'telegraph'
/** Web Audio. Silent until unlock() is called from a user gesture. */
export class Sound {
  muted = false
  unlock() {}
  play(_c: Cue, _o: { volume?: number; x?: number; y?: number; z?: number } = {}) {}
  step(_surface: string) {}
  /** Background music: 'waltz' (saloon), 'hymn' (last night), 'elegy' (ending) or null. */
  music(_m: 'waltz' | 'hymn' | 'elegy' | null) {}
  mute(v: boolean) { this.muted = v }
  /** Suspend everything while paused or hidden. */
  pause(_v: boolean) {}
  update(_dt: number, _ctx: Ctx) {}
}
