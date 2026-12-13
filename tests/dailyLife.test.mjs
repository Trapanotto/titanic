import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, Vector3 } from 'three'
import { materials, dayglass, release } from '../src/craft.ts'
import { company } from '../src/company.ts'
import { weatherDeck } from '../src/hull.ts'
import { deckReaders } from '../src/readers.ts'
import { readingChairs, exchangeAt } from '../src/dailyLife.ts'

globalThis.Image = class {
  width = 1254
  async decode() {}
}
globalThis.document = {
  createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }) }) }),
}
await materials()

test('a pair takes turns, nods in response and smiles together, even for two even-numbered guests', () => {
  const voices = [0, 0],
    nods = [0, 0]
  let silence = 0
  for (let i = 0; i < 1940; i++) {
    const pair = [exchangeAt(i / 100, 2, 4, -2.85), exchangeAt(i / 100, 4, 2, -2.85)]
    assert.equal(pair[0].smile, pair[1].smile)
    assert.equal(pair[0].voice * pair[1].voice, 0)
    if (!pair[0].voice && !pair[1].voice) silence++
    for (const [n, p] of pair.entries()) {
      voices[n] += p.voice
      nods[n] += p.nod
      assert.equal(p.nod * p.voice, 0)
    }
  }
  assert.ok(voices.every((v) => v > 500))
  assert.ok(nods.every((v) => v > 45))
  assert.ok(silence > 100)
})

test('both seated readers occupy real empty slats, hold the paper in both hands and lower it to greet a visitor', () => {
  const board = new Group(),
    ticks = [],
    eye = new Vector3()
  deckReaders(board, ticks, eye)
  assert.equal(board.children.length, 2)
  const issues = new Set()
  for (const [i, chair] of readingChairs.entries()) {
    const reader = board.children[i]
    const f = weatherDeck(chair.boat ? 'boat' : 'promenade')
    const { x, z } = reader.position
    assert.ok(Math.cos(5 * x) <= 0.17)
    assert.ok(f.blocks.some(([l, r, a, b]) => Math.abs((r + l) / 2 - x) < 1e-5 && a < z && b > z))
    assert.ok(!f.seats.some((s) => s.x === x && s.z === z))
    eye.copy(reader.position).add(new Vector3(0, 1.6, chair.side * 1.8))
    const paper = reader.getObjectByName('The Atlantic Chronicle')
    issues.add(paper.material)
    function pose(t) {
      ticks[i](t, 1 / 60)
      board.updateMatrixWorld(true)
      const hands = []
      reader.traverseVisible((o) => {
        if (o.name === 'Hand') hands.push(o)
      })
      assert.equal(hands.length, 2)
      assert.ok(Math.abs(paper.scale.x - 0.404) < 0.01)
      for (const [j, hand] of hands.entries()) {
        const sign = j ? 1 : -1
        const thumb = hand.localToWorld(new Vector3(-sign * 0.023, -0.097, 0.033))
        const edge = paper.localToWorld(new Vector3(sign * 0.5, 0, 0))
        assert.ok(edge.distanceTo(thumb) < 0.001)
      }
      return paper.getWorldPosition(new Vector3()).y - reader.position.y
    }
    const reading = pose(0)
    for (let k = 0; k < 70; k++) reader.userData.watch(0, 0, -chair.side * 1.8, 1 / 60)
    assert.ok(pose(0) < reading - 0.085)
    for (let k = 0; k < 310; k++) reader.userData.watch(0, 0, -chair.side * 1.8, 1 / 60)
    assert.ok(Math.abs(pose(0) - reading) < 0.005)
    eye.x += 30
    pose(5.1)
    assert.ok(reader.children[1].visible && !reader.children[0].visible)
  }
  assert.equal(issues.size, 1)
  release(board)
})

test('the lookout shades his eyes in daylight and keeps his hand down at night', () => {
  const board = new Group(),
    ticks = []
  company(board, ticks)(0, 0, 'officer', 0)
  const hand = board.getObjectByName('Hand')
  try {
    ticks[0](4, 4)
    const brow = hand.getWorldPosition(new Vector3())
    assert.ok(brow.y > 1.65 && brow.y < 1.71 && brow.z > 0.17)
    dayglass.uniforms.night.value = 1
    ticks[0](4.1, 0.1)
    assert.ok(hand.getWorldPosition(new Vector3()).y < 1.1)
  } finally {
    dayglass.uniforms.night.value = 0
    release(board)
  }
})
