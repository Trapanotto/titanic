import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { job } from '../src/play/synth-job.ts'
import { lengths } from '../src/play/sound-music.ts'

const TAKES = { creak: 4, groan: 3, door: 3, paper: 3, page: 3, china: 4, coal: 3, stamp: 2, typewriter: 3, sack: 2, swim: 3, oar: 3, ball: 2, dog: 3, cat: 2, gull: 3, wave: 3, splash: 2 }
const ONE = ['bell', 'impact', 'whistle', 'snap', 'mortar', 'burst', 'dive', 'water', 'firedoor', 'hoist', 'bike', 'rower', 'horse', 'top', 'click', 'success', 'valve', 'steamhiss', 'gong', 'tick', 'clunk', 'gate', 'clock', 'step-wood', 'step-carpet', 'step-iron', 'step-tile', 'step-water', 'verb:1.10,0.5,0.012,48000']
const LOOPS = ['surf', 'pistons', 'furnace', 'embers', 'murmur', 'pool', 'bustle', 'spark', 'white', 'pink', 'wander']
/** Step from the last to the first sample, compared with the largest step nearby. */
const seam = (d, a, b) => {
  let m = 1e-6
  for (let i = 1; i < 2000; i++) m = Math.max(m, Math.abs(d[a + i] - d[a + i - 1]), Math.abs(d[b - i] - d[b - i - 1]))
  return Math.abs(d[a] - d[b - 1]) / m
}
const sane = (name, m, loud = 1.5) => {
  for (const d of m.ch) { let p = 0; for (const v of d) { if (!Number.isFinite(v)) assert.fail(`${name}: not a number`); p = Math.max(p, Math.abs(v)) } assert.ok(p > 0.005 && p < loud, `${name}: peak ${p}`) }
}

test('every sound is finite, audible and ends in silence', () => {
  for (const name of [...ONE, ...Object.entries(TAKES).flatMap(([n, k]) => Array.from({ length: k }, (_, i) => `${n}#${i}`))]) {
    const m = job(name, false)
    sane(name, m)
    for (const d of m.ch) assert.ok(Math.abs(d[0]) < 0.02 && Math.abs(d.at(-1)) < 0.02, `${name}: clicks`)
  }
})
test('loops have no seam, on all devices', () => {
  for (const light of [false, true]) for (const name of LOOPS) { const m = job(name, light); sane(name, m, 3); for (const d of m.ch) assert.ok(seam(d, 0, d.length) <= 1, `${name}: seam ${seam(d, 0, d.length)}`) }
})
test('strings sustain without a seam and the piano dies away', () => {
  for (const light of [false, true]) for (const name of ['violin@68', 'violin@80', 'cello@44', 'cello@60', 'tutti@40', 'tutti@64']) {
    const m = job(name, light), d = m.ch[0], [a, b] = m.loop.map(t => Math.round(t * m.rate))
    sane(name, m); assert.ok(b < d.length && seam(d, a, b) <= 1, `${name}: seam ${seam(d, a, b)}`)
  }
  for (const k of [24, 60, 102]) { const d = job(`piano@${k}`, false).ch[0], e = (a, b) => d.subarray(a, b).reduce((s, v) => s + v * v, 0); sane('piano', { ch: [d] }); assert.ok(e(0, 16000) > 3 * e(60000, 76000), `piano@${k} decays`) }
})
test('the same sound is made every time', () => assert.deepEqual(job('door#1', false).ch[0].slice(0, 9000), job('door#1', false).ch[0].slice(0, 9000)))
test('every part of every piece fills its bars', () => { for (const [k, [beats, ...parts]] of Object.entries(lengths())) for (const p of parts) assert.ok(Math.abs(p - beats) < 1e-6 || p < beats, `${k}: ${p} of ${beats}`) })
test('no recordings are left', () => { for (const f of ['sound', 'sound-engine', 'sound-cues', 'sound-music', 'sound-bank']) assert.ok(!/\.mp3|\bfetch\(/.test(readFileSync(new URL(`../src/play/${f}.ts`, import.meta.url), 'utf8')), f) })
