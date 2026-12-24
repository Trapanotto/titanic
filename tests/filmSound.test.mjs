import test from 'node:test'
import assert from 'node:assert/strict'
import { FilmSound, cues, levelsAt } from '../src/filmSound.ts'
import { duration, filmFrame } from '../src/sequence.ts'
import { blows, calved } from '../src/whitewater.ts'

// Counts what is started, without a sound card.
function card() {
  const started = []
  const param = () =>
    new Proxy({ value: 0 }, { get: (o, k) => (k === 'value' ? o.value : () => {}), set: () => true })
  const node = (kind) => ({
    kind,
    gain: param(),
    frequency: param(),
    Q: param(),
    pan: param(),
    connect: (to) => to,
    start: (at) => started.push([kind, at]),
    stop() {},
  })
  const c = { sampleRate: 100, currentTime: 0, started }
  for (const kind of ['Gain', 'BufferSource', 'BiquadFilter', 'Oscillator', 'StereoPanner', 'Convolver'])
    c['create' + kind] = () => node(kind)
  c.createBuffer = (_, length) => ({ getChannelData: () => new Float32Array(length) })
  return c
}
const run = (film, from, to, step = 1 / 60) => {
  for (let t = from; t <= to; t += step) film.update(t, t, false)
}

test('every blow of the picture is heard at the moment it is seen', () => {
  assert.deepEqual(
    cues.map(([t]) => t),
    cues.map(([t]) => t).toSorted((a, b) => a - b),
  )
  assert.ok(cues.every(([t, , force]) => t > 0 && t < duration && force > 0 && force < 1.3))
  const heard = (at) => cues.some(([t, kind]) => kind === 'plunge' && t === at)
  for (const [start] of blows) assert.ok(heard(start), `funnel at ${start}`)
  for (const { strikes } of calved) assert.ok(heard(strikes), `ice at ${strikes}`)
  assert.ok(levelsAt(12).grind === 0 && levelsAt(14).grind > 0.2)
  assert.ok(levelsAt(56).rumble > levelsAt(40).rumble)
  // The current fails with the light.
  const [, dark] = cues.filter(([, kind]) => kind === 'fuse')
  assert.ok(filmFrame(dark[0]).power > 0.9 && filmFrame(dark[0] + 1).power < 0.05)
})
test('the film sounds as it runs and keeps silent when the slider jumps', () => {
  const c = card(),
    film = new FilmSound(c, {}, c.createGain())
  const quiet = c.started.length
  run(film, 0, 5)
  assert.equal(c.started.length, quiet)
  run(film, 5, 7)
  const bell = c.started.length
  assert.ok(bell > quiet)
  // Forwards over the whole disaster, and back again.
  film.update(60.3, 8, false)
  film.update(4, 8.1, false)
  assert.equal(c.started.length, bell)
  // Paused on the blow, then running on.
  film.update(13.2, 9, false)
  film.update(13.3, 9.1, true)
  assert.equal(c.started.length, bell)
  film.update(13.3, 9.2, false)
  assert.ok(c.started.length > bell)
})
