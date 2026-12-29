import { travelDesk } from '../src/travelPanel.ts'
import { travelEpilogue } from '../src/travelEpilogue.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { TravelRoute, restoreTravels, logEntries, roles, scene, titles, cleanName } from '../src/travel.ts'
import { rememberTour, restoreTour } from '../src/tourMemory.ts'
import { currentProgress, encodeProgress, decodeProgress } from '../src/backup.ts'

for (const r of roles)
  test(r.id + ' · all story paths retain the correct destination and log', () => {
    assert.equal(titles.length, 8)
    for (let path = 0; path < 128; path++) {
      const choices = Array.from({ length: 7 }, (_, i) => (path >> i) & 1)
      for (let n = 1; n < 7; n++) {
        const entry = { name: r.name, choices: choices.slice(0, n) }
        const route = new TravelRoute(r, entry)
        const p = route.point
        assert.ok(p.goal.key)
        assert.ok(route.station(p.id, p, p.tier, p.room)?.ready)
        assert.ok(!route.station(p.id, { ...p, x: p.x + 3 }, p.tier, p.room))
        assert.equal(scene(r, entry.choices).answers.length, 2)
        const view = { tour: rememberTour(route) }
        const restored = restoreTour(view, [], { [r.id]: entry })
        assert.deepEqual(restored.point, p)
        assert.equal(restoreTour(view, [], {}), undefined)
      }
      const log = logEntries(r, choices)
      assert.equal(log.length, 7)
      const ending = travelEpilogue(r, choices)
      assert.match(
        ending,
        log[6].startsWith('Die Namen') ? /Du gibst die Namen weiter/ : /Du bleibst bei den Wartenden/,
      )
      assert.match(ending, choices[0] ? /Notizbuch aufschlagen/ : /Familienfoto umdrehen/)
      assert.ok(ending.includes(r.places[choices[1]]))
      assert.ok(ending.includes(r.friend))
    }
  })
test('all four personal cards survive a transfer, including a completed journey', () => {
  const data = currentProgress()
  for (const [i, r] of roles.entries())
    data.travels[r.id] = { name: 'Zoë & Noah', choices: Array(i === 3 ? 7 : i).fill(1) }
  const text = encodeProgress(data)
  assert.deepEqual(decodeProgress(text).travels, data.travels)
  for (const value of [[-1], [2], ['1'], Array(8).fill(1), null]) {
    const raw = JSON.parse(text)
    raw.data.travels.first.choices = value
    assert.throws(() => decodeProgress(JSON.stringify(raw)))
  }
  const raw = JSON.parse(text)
  delete raw.data.travels
  assert.throws(() => decodeProgress(JSON.stringify(raw)))
  raw.version = 1
  assert.deepEqual(decodeProgress(JSON.stringify(raw)).travels, {})
})
test('invalid names are rejected on restore and bounded on input', () => {
  assert.deepEqual(restoreTravels({ first: { name: '<b>bad</b>', choices: [1] } }), {})
  assert.equal(cleanName('  <Alex> & Marie '), 'Alex & Marie')
  assert.equal(cleanName('a'.repeat(29)).length, 28)
})

test('both final choices survive reopening each role with a matching journal and ending', () => {
  for (const role of roles) {
    for (const answer of [0, 1]) {
      const entry = { name: role.name, choices: [1, 0, 1, 0, 1, 0] }
      const book = { [role.id]: entry }
      let html
      let saved
      const hooks = {
        show: (body) => {
          html = body
        },
        save: () => {
          saved = restoreTravels(structuredClone(book))
        },
        finish: (next) => assert.equal(next, undefined),
      }
      const desk = travelDesk(book, hooks)
      desk.meet(new TravelRoute(role, entry))
      const label = scene(role, entry.choices).answers[answer]
      const buttons = [...html.matchAll(/data-trip="choose-(\d)"[^>]*>([^<]+)<\/button>/g)]
      assert.equal(buttons.find((match) => Number(match[1]) === answer)?.[2], label)
      desk.handle('choose-' + answer)
      assert.ok(html.includes(label))
      assert.match(html, answer ? /Du bleibst bei den Wartenden/ : /Du gibst die Namen weiter/)
      const original = html
      html = ''
      travelDesk(saved, hooks).handle('role-' + role.id)
      assert.equal(html, original)
    }
  }
})
