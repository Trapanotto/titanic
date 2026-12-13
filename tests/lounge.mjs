import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 864 } })
const dir = 'qa-runs/' + (process.argv[2] || 'lounge')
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
  await page.evaluate(() => qa.go('lounge'))
  await shot('entry')
  await move(4.212, 3.511, 0.389, -0.022)
  await shot('threshold')
  await move(4.598, -0.965, 1.057, 0.009)
  await shot('center')
  await move(-3.673, -4.334, -0.977, -0.032)
  await shot('fire')
  await move(0.142, -7.668, 0.179, 0.04)
  await page.waitForFunction(() => qa.world.state.reflecting, undefined, { timeout: 7000 })
  await shot('mirror')
  await move(0.14, -5.009, 3.162, 0.036)
  await shot('library')
  await move(1.316, 1.788, 2.926, 0.024)
  await shot('book')
  await move(5.189, 1.987, -1.847, -0.111)
  await shot('window')
  await move(-6.517, 1.557, 1.023, -0.189)
  await shot('divan')
  await move(-0.222, -1.109, 0.41, 0.677)
  await shot('ceiling')
  await move(7.039, 6.732, -3.017, -0.864)
  await shot('paper')
  await action('sit')
  await page.keyboard.press('r')
  await action('rise')
  await shot('seated')
  await page.keyboard.press('r')
  await action('sit')
  await move(4.28, 6.043, Math.PI, -0.018)
  await shot('exit')
  await move(4.28, -8.418, 0, -0.036)
  await shot('passage')
  const walkTo = async (key, id) => {
    await page.keyboard.down(key)
    try {
      await page.waitForFunction((id) => qa.world.state.id === id, id, { timeout: 5200 })
    } finally {
      await page.keyboard.up(key)
    }
  }
  await walkTo('w', 'writing')
  await walkTo('s', 'lounge')
  assert.deepEqual(errors, [])
} finally {
  console.log(errors)
  await browser.close()
}
