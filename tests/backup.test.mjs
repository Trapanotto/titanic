import { startScene } from '../src/nightStarts.ts'
import { nightSave, restoreNight } from '../src/nightSave.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { currentProgress, encodeProgress, decodeProgress, replaceProgress } from '../src/backup.ts'
import { checkpoint } from '../src/preferences.ts'
import { missions } from '../src/missions.ts'
import { destinationId } from '../src/directory.ts'
import { rememberTour } from '../src/tourMemory.ts'
import { markHere } from '../src/navigator.ts'
import { pinData } from '../src/floorChart.ts'

function fixture() {
  const data = currentProgress()
  const m = missions.find((m) => m.id === 'funk')
  const p = m.start
  const pos = checkpoint(p, p)
  data.view = { ...pos, tour: rememberTour(new m.route(1)) }
  data.missions.funk = { done: false, index: 1, position: pos }
  data.missions.wache = { done: true }
  data.journal = ['helm']
  data.draft = [destinationId({ point: p, goal: p.goal, name: p.name })]
  data.pins = [pinData(markHere(p.id, p, undefined, p.tier))]
  return data
}
test('progress round trip retains the route, draft, mission stamps, pins and journal', () => {
  const text = encodeProgress(fixture())
  assert.deepEqual(JSON.parse(encodeProgress(decodeProgress(text))), JSON.parse(text))
})
test('partial, oversized, incompatible or tampered files cannot replace local progress', () => {
  for (const mutate of [
    (v) => (v.version = 3),
    (v) => delete v.data.pins,
    (v) => v.data.journal.push('bad'),
    (v) => (v.data.draft[0] = 'unknown'),
    (v) => (v.data.pins[0].label = '<b>fake</b>'),
    (v) => (v.data.view.x = 999),
    (v) => (v.data.missions.funk.index = -1),
    (v) => (v.data.view.tour.index = 3),
    (v) => (v.data.settings = { sound: false }),
  ]) {
    const input = JSON.parse(encodeProgress(fixture()))
    mutate(input)
    assert.throws(() => decodeProgress(JSON.stringify(input)))
  }
  assert.throws(() => decodeProgress(' '.repeat(2100000)))
  assert.throws(() => decodeProgress('{'))
})
test('a failed storage write rolls back earlier keys and preserves device settings', () => {
  const original = new Map([
    ['titanic.1912.settings', '{}'],
    ['titanic.1912.view', 'old'],
  ])
  const storage = new Map(original)
  let writes = 0
  const port = {
    getItem: (key) => storage.get(key) ?? null,
    removeItem: (key) => storage.delete(key),
    setItem: (key, value) => {
      if (++writes === 4) throw Error('full')
      storage.set(key, value)
    },
  }
  assert.throws(() => replaceProgress(port, fixture()), /full/)
  assert.deepEqual(storage, original)
  replaceProgress(port, fixture())
  assert.equal(storage.get('titanic.1912.settings'), '{}')
  assert.equal(JSON.parse(storage.get('titanic.1912.view')).tour.index, 1)
})

test('Phase 1 files keep all stamps and start the new assignments empty', () => {
  const old = JSON.parse(encodeProgress(fixture()))
  old.version = 1
  delete old.data.travels
  for (const id of ['uhr', 'gepaeck', 'service', 'maschine']) delete old.data.missions[id]
  const loaded = decodeProgress(JSON.stringify(old))
  assert.equal(loaded.missions.funk.index, 1)
  assert.equal(loaded.missions.wache.done, true)
  assert.equal(loaded.missions.uhr.done, false)
  delete old.data.missions.wache
  assert.throws(() => decodeProgress(JSON.stringify(old)))
})

function nightSlot(id) {
  const { game, ...view } = startScene(id, 30)
  return nightSave(game, view)
}

test('Night saves, paused boat and scene badges survive device transfer', () => {
  const data = fixture()
  data['night.v1'] = nightSlot('library')
  data['night.pause.v1'] = nightSlot('boat')
  data['night.scenes.v1'] = ['library', 'boat']
  const text = encodeProgress(data)
  assert.equal(JSON.parse(text).version, 3)
  const loaded = decodeProgress(text)
  assert.deepEqual(loaded['night.v1'], data['night.v1'])
  assert.equal(restoreNight(loaded['night.pause.v1']).game.aboard, 0)
  assert.deepEqual(loaded['night.scenes.v1'], ['library', 'boat'])
  for (const mutate of [
    (v) => (v.version = 2),
    (v) => (v.data['night.v1'].x = 200),
    (v) => v.data['night.pause.v1'].journal.push({ key: 'bad', at: 0 }),
    (v) => v.data['night.scenes.v1'].push('bogus'),
  ]) {
    const raw = JSON.parse(text)
    mutate(raw)
    assert.throws(() => decodeProgress(JSON.stringify(raw)))
  }
})

test('Older files and missing slots keep local night progress, failed imports roll back', () => {
  const original = new Map([
    ['titanic.1912.night.v1', 'manual'],
    ['titanic.1912.night.pause.v1', 'pause'],
  ])
  const store = new Map(original)
  const port = {
    getItem: (k) => store.get(k) ?? null,
    removeItem: (k) => store.delete(k),
    setItem: (k, v) => {
      if (k.endsWith('night.scenes.v1')) throw Error('full')
      store.set(k, v)
    },
  }
  const data = fixture()
  data['night.v1'] = nightSlot('deck')
  data['night.scenes.v1'] = ['deck']
  assert.throws(() => replaceProgress(port, data), /full/)
  assert.deepEqual(store, original)
  replaceProgress(port, decodeProgress(encodeProgress(fixture())))
  assert.equal(store.get('titanic.1912.night.v1'), 'manual')
  delete data['night.scenes.v1']
  replaceProgress(port, decodeProgress(encodeProgress(data)))
  assert.equal(store.get('titanic.1912.night.pause.v1'), 'pause')
  assert.equal(JSON.parse(store.get('titanic.1912.night.v1')).minutes, 58)
})
