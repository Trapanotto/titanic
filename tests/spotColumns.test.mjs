import assert from 'node:assert/strict'
import test from 'node:test'
import spots from '../src/clutterSpots.json' with { type: 'json' }
import { packRoom, unpackRoom } from '../src/spotColumns.ts'

test('room placement columns preserve every eligible surface in the original order', () => {
  for (const [name, room] of Object.entries(spots)) {
    const eligible = { ...room, tops: room.tops.filter(([, , , , chair]) => !chair) }
    assert.deepEqual(unpackRoom(packRoom(room)), eligible, name)
  }
})

test('the build refuses changed precision or incomplete placement rows', () => {
  assert.throws(() => packRoom({ ...spots.lounge, used: [[0.0001]] }), /precision/)
  assert.throws(() => packRoom({ ...spots.lounge, used: [[1], [2, 3]] }), /columns/)
})
