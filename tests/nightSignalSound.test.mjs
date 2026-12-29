import test from 'node:test'
import assert from 'node:assert/strict'
import { Night, signalTimes } from '../src/night.ts'
import { SignalSounds, signalSamples } from '../src/nightSignalSound.ts'
import { climb } from '../src/signalTiming.ts'

test('Each signal has one delayed ignition and one delayed report at every game speed', () => {
  for (const duration of [10, 30, 60, 160]) {
    const game = new Night(duration)
    game.player = { x: 0, z: -16 }
    const sound = new SignalSounds(game)
    for (const at of signalTimes) {
      game.advanceTo(at)
      assert.equal(sound.update(game), undefined)
      game.advance(0.15)
      assert.equal(sound.update(game)?.kind, 'launch')
      assert.equal(sound.update(game), undefined)
      game.advance(climb - 0.15)
      assert.equal(sound.update(game), undefined)
      game.advance(0.25)
      assert.equal(sound.update(game)?.kind, 'report')
      assert.equal(new SignalSounds(game).update(game), undefined)
    }
  }
})
test('Entering the deck mid-flight skips ignition and time skips do not queue old sounds', () => {
  const game = new Night(30)
  const sounds = new SignalSounds(game)
  game.advanceTo(65)
  game.advance(1)
  assert.equal(sounds.update(game), undefined)
  game.player.z = -16
  assert.equal(sounds.update(game), undefined)
  game.advance(1.3)
  assert.equal(sounds.update(game)?.kind, 'report')
  game.advanceTo(112)
  game.advance(0.2)
  assert.equal(sounds.update(game)?.kind, 'launch')
})
test('Signal transients have headroom and decay to silence', () => {
  for (const rate of [22050, 44100, 48000, 96000])
    for (const kind of ['launch', 'report']) {
      const samples = signalSamples(kind, rate)
      const peak = samples.reduce((a, b) => Math.max(a, Math.abs(b)), 0)
      assert.ok(peak > 0.05 && peak * 0.68 < 1, kind + ' ' + rate + ' ' + peak)
      assert.equal(Math.abs(samples[0]), 0)
      assert.ok(Math.abs(samples.at(-1)) < 0.001)
    }
})
