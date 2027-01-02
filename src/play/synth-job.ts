/** Name → samples. Used by the worker, and directly where workers are not to be had. */
import { seed, type Tape } from './synth-dsp.ts'
import { make } from './synth-sounds.ts'
import { bowed, piano, type Bow } from './synth-notes.ts'

export interface Made { ch: Float32Array<ArrayBuffer>[]; rate: number; loop?: [number, number] }
export function job(name: string, light: boolean): Made {
  seed(name)
  const [kind, m] = name.split('@')
  if (m && kind === 'piano') { const t = piano(+m, light ? 2.8 : 3.4); return { ch: [t.d], rate: t.r } }
  if (m) { const { tape, loop } = bowed(+m, kind as Bow, light); return { ch: [tape.d], rate: tape.r, loop } }
  const t: Tape[] = make(name, light)
  return { ch: t.map(x => x.d), rate: t[0].r }
}
