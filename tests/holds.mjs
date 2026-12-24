import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import { rooms, hallId } from '../src/manifest.ts'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const p = await browser.newPage({ viewport: { width: 1440, height: 864 } })
const dir = 'qa-runs/' + (process.argv[2] || 'holds')
await mkdir(dir, { recursive: true })
const errors = []
p.on('pageerror', (e) => errors.push(String(e)))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
async function move(x, z, yaw, pitch) {
  await p.evaluate(
    (v) => {
      const s = qa.world.state
      if (!s.floor.clear(v.x, v.z)) throw Error('Blocked ' + JSON.stringify(v))
      Object.assign(s.view, v)
    },
    { x, z, yaw, pitch },
  )
}
async function shot(name) {
  await p.waitForTimeout(276)
  await p.screenshot({ path: dir + '/' + name + '.jpg', quality: 94 })
}
try {
  await p.goto((process.env.URL || 'http://127.0.0.1:5188/') + '?test')
  await p.locator('[data-action=tour]:visible').click()
  await p.waitForFunction(() => !!window.qa)
  await p.addStyleTag({ content: '#hud,#cinema{display:none!important}' })
  for (const [key, side] of [
    ['7-37', -1],
    ['8-95', 1],
    ['9-18', 0],
    ['7-47', 1],
    ['7-103', 1],
    ['7-220', 1],
    ['7-17', -1],
    ['8-42', -1],
    ['8-43', 1],
    ['8-117', -1],
    ['3-207', 1],
    ['5-78', -1],
    ['6-111', -1],
    ['6-245', -1],
    ['0-103', 1],
  ]) {
    const room = rooms.find((c) => c.key === key)
    const id = hallId(room.deck)
    await p.evaluate(({ id, key }) => qa.go(id, key), { id, key })
    await move(
      room.x,
      room.z + room.dir * 1.819,
      room.dir === 1 ? Math.PI - side * 1.056 : side * 1.056,
      -0.331,
    )
    await shot(key)
  }
  assert.deepEqual(errors, [])
  console.log('PASS · holds')
} finally {
  if (errors.length) console.error(errors)
  await browser.close()
}
