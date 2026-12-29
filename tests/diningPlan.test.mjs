import assert from 'node:assert/strict'
import test from 'node:test'
import { guests, conflicts } from '../src/diningPlan.ts'
test('Exactly one of the 720 seating plans satisfies all five clues', () => {
  const solutions = []
  function visit(plan) {
    if (plan.length === guests.length) {
      if (!conflicts(plan).length) solutions.push(plan)
    } else for (const name of guests) if (!plan.includes(name)) visit([...plan, name])
  }
  visit([])
  assert.deepEqual(solutions, [['Ada', 'Ben', 'Clara', 'Emil', 'Nora', 'Leo']])
})
