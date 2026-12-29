import assert from 'node:assert/strict'
import test from 'node:test'
import { guests, conflicts } from '../src/diningPlan.ts'
test('Each dinner round has exactly one solution among 720 seating plans', () => {
  const solutions = [],
    dessert = []
  function visit(plan) {
    if (plan.length === guests.length) {
      if (!conflicts(plan, true).length) dessert.push(plan)
      if (!conflicts(plan).length) solutions.push(plan)
    } else for (const name of guests) if (!plan.includes(name)) visit([...plan, name])
  }
  visit([])
  assert.deepEqual(dessert, [['Leo', 'Emil', 'Ada', 'Nora', 'Clara', 'Ben']])
  assert.deepEqual(solutions, [['Ada', 'Ben', 'Clara', 'Emil', 'Nora', 'Leo']])
})
