import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 864 } })
const dir = 'qa-runs/' + (process.argv[2] || 'library')
await mkdir(dir, { recursive: true })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
const move = (x, z, yaw, pitch) =>
  page.evaluate(
    (p) => {
      const state = qa.world.state
      if (!state.floor.clear(p.x, p.z)) throw Error('Blocked ' + JSON.stringify(p))
      Object.assign(state.view, p)
    },
    { x, z, yaw, pitch },
  )
const shot = async (name) => {
  await page.waitForTimeout(340)
  await page.screenshot({ path: dir + '/' + name + '.jpg', quality: 94 })
  console.log(name, await page.evaluate(() => qa.world.state.action?.kind))
}
const action = (kind) => page.waitForFunction((k) => qa.world.state.action?.kind === k, kind, { timeout: 5500 })
try {
  await page.goto((process.env.URL || 'http://127.0.0.1:5188/') + '?test')
  await page.locator('[data-action=tour]:visible').click()
  await page.waitForFunction(() => !!window.qa)
  await page.addStyleTag({ content: '#hud,#cinema{display:none!important}' })
  await page.evaluate(() => qa.go('library'))
  await shot('entry')
  await move(0.034, -3.426, 0.009, -0.094)
  await shot('books')
  await move(1.117, -4.837, 0.386, -0.068)
  await shot('bindings')
  await move(-3.873, -4.95, -1.782, -0.115)
  await shot('room')
  await move(-3.467, -1.035, 1.776, -0.133)
  await shot('coffee')
  await move(2.294, 4.822, 3.135, -0.056)
  await page.waitForFunction(() => qa.world.state.reflecting, undefined, { timeout: 6100 })
  await shot('mirror')
  await move(0.014, 3.102, Math.PI, -0.117)
  await shot('exit')
  await move(0, 5.206, Math.PI, -0.123)
  await action('passage')
  await shot('threshold')
  await move(-6.773, 0.92, 2.062, -0.218)
  await shot('desk')
  await move(-6.782, 1.524, Math.PI / 2, -0.337)
  await action('sit')
  await page.keyboard.press('r')
  await action('rise')
  await page.waitForTimeout(1267)
  await shot('reading')
  assert.ok(Math.abs((await page.evaluate(() => qa.world.state.view)).x + 7.6692) < 0.03)
  await page.keyboard.press('r')
  await action('sit')
  await page.waitForTimeout(1070)
  await shot('closed')
  await move(0, 5.205, Math.PI, -0.073)
  await action('passage')
  await page.keyboard.press('r')
  await page.waitForFunction(() => qa.world.state.id !== 'library', undefined, { timeout: 6100 })
  assert.deepEqual(errors, [])
} finally {
  console.log(errors)
  await browser.close()
}
