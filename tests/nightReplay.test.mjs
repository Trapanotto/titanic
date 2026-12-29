import test from 'node:test'
import assert from 'node:assert/strict'
import { Night } from '../src/night.ts'
import { NightReplay } from '../src/nightReplay.ts'
const view = { yaw: 1, pitch: 0.2, lantern: true }

test('Replay restores the old perspective and removes later choices without mutating the chapter', () => {
  const history = new NightReplay()
  const n = new Night(30, true)
  n.escort = 'waiting'
  history.record(n, view, 'Start')
  n.act()
  n.advanceTo(140)
  history.record(n, view, 'Sprung')
  n.advanceTo(158)
  assert.ok(n.ended)
  assert.equal(history.replay(99), undefined)
  const back = history.replay(0)
  assert.equal(back.game.minutes, 130)
  assert.equal(back.game.jacket, false)
  assert.equal(back.lantern, true)
  assert.equal(back.game.escort, 'waiting')
  back.game.act()
  assert.equal(history.replay(0).game.jacket, false)
  assert.deepEqual(history.labels, ['01:50 · Start'])
})

test('Previewing the last pre-departure chapter keeps later moments selectable', () => {
  const n = new Night(30, true)
  const history = new NightReplay()
  assert.equal(history.lastBoardingChance, -1)
  history.record(n, view, 'Start')
  n.act()
  n.advanceTo(140)
  history.record(n, view, 'Before last boat')
  n.advanceTo(145)
  history.record(n, view, 'After departure')
  assert.equal(history.lastBoardingChance, 1)
  assert.match(history.preview(1).status, /Steuerbord · Abfahrt 02:05/)
  assert.match(history.preview(1).gear, /Weste angelegt/)
  assert.match(history.preview(0).gear, /ohne Weste/)
  assert.equal(history.preview(2).status, 'Alle Boote abgelegt')
  assert.equal(history.labels.length, 3)
})

test('Repeating a chapter keeps the revised decision without a duplicate entry', () => {
  const game = new Night()
  game.jacket = true
  game.letter = 'carried'
  game.postscript = 'garden'
  const history = new NightReplay()
  history.record(game, view, 'Brief übergeben')
  const revised = history.replay(0).game
  revised.postscript = 'song'
  history.record(revised, view, 'Brief übergeben')
  assert.equal(history.labels.length, 1)
  assert.equal(history.replay(0).game.postscript, 'song')
})

test('Advice skips an impassable pre-departure chapter without erasing it', () => {
  const history = new NightReplay()
  const game = new Night(160, true)
  game.jacket = game.bell = true
  game.player = { x: -1, z: -2.69 }
  history.record(game, view, 'Aufgang')
  game.advanceTo(143)
  history.record(game, view, 'Hochwasser')
  assert.equal(history.lastBoardingChance, 1)
  const suggestion = history.latestRoute()
  assert.equal(suggestion.index, 0)
  assert.equal(suggestion.boat, 1)
  assert.ok(suggestion.spare > 0)
  assert.equal(history.replay(1).game.minutes, 143)
})
