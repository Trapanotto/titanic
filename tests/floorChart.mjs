import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { walkBearing, follow } from './follow.mjs'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const p = await browser.newPage({ viewport: { width: 1440, height: 864 } })
const errors = []
p.on('pageerror', (e) => {
  console.log(e)
  errors.push(e.message)
})
await mkdir('qa-runs/DD', { recursive: true })
const shot = async (name) => p.screenshot({ path: 'qa-runs/DD/' + name + '.jpg', quality: 93 })
const open = async () => {
  await p.keyboard.press('m')
  await p.click('[data-action=floorchart]')
  await p.waitForSelector('#ground canvas')
}
const choose = async (x, z, l) => {
  const box = await p.locator('#ground canvas').boundingBox()
  const k = ((box.height - 2) * 722) / 792 / l
  await p.mouse.click(box.x + box.width / 2 + x * k, box.y + box.height / 2 + z * k)
}
try {
  await p.goto((process.env.URL || 'http://127.0.0.1:5188/') + '?test&raum=schwimmbad')
  await p.click('#home [data-action=tour]')
  await p.waitForFunction(() => window.qa?.world.state.id === 'pool')
  await open()
  await choose(0, 0, 13.176)
  assert.ok(await p.isDisabled('[data-follow]'))
  await choose(-3.71, -4.85, 13.176)
  assert.equal(await p.isEnabled('[data-follow]'), true, await p.textContent('output'))
  await shot('chart')
  await p.click('[data-follow]')
  const a = await walkBearing(p, 'Point on pool floor')
  assert.ok(a.view.x < -3.23 && Math.abs(a.view.z + 4.85) < 0.46)
  await open()
  const options = await p.locator('#ground option').allTextContents()
  console.log('Sheets', options.length)
  for (const label of options) await p.selectOption('#ground select', { label })
  await p.selectOption('#ground select', { label: 'F-Deck · Türkisches Bad' })
  await choose(-3.596, -5.68, 22.6248)
  assert.equal(await p.isEnabled('[data-remember]'), true, await p.textContent('output'))
  await p.click('[data-zoom="2"]')
  await shot('chart-bath')
  await p.click('[data-remember]')
  const b = await follow(p)
  assert.deepEqual(b.path, ['pool', 'stairs/5', 'bath'])
  assert.ok(Math.hypot(b.view.x + 3.596, b.view.z + 5.68) < 0.52)
  await open()
  await p.selectOption('#ground select', { label: 'D-Deck · Empfangssalon' })
  await choose(0, 3.13, 15.9192)
  assert.equal(await p.isEnabled('[data-follow]'), true, await p.textContent('output'))
  await p.click('[data-follow]')
  const c = await walkBearing(p, 'Free point two decks above the cooling room')
  assert.deepEqual(c.path, ['bath', 'stairs/5', 'stairs/4', 'stairs/15', 'stairs/3', 'reception'])
  assert.ok(Math.hypot(c.view.x, c.view.z - 3.13) < 0.32)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
