import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 864 } })
const dir = 'qa-runs/' + (process.argv[2] || 'scotch')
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

  async function visit(n) {
    await page.evaluate(async (n) => {
      const { boilerRooms } = await import('/src/manifest.ts')
      await qa.go('boilers', boilerRooms[n - 1].key)
    }, n)
    await page.waitForFunction((n) => qa.world.state.compartment?.title === 'Kesselraum ' + n, n, {
      timeout: 5500,
    })
  }
  async function change(open, target) {
    await page.waitForFunction((target) => qa.world.state.action?.target === target, target, { timeout: 6500 })
    await action('furnace')
    await page.keyboard.press('r')
    await page.waitForFunction(
      (v) => qa.world.state.action?.label === v,
      open ? 'Feuertür schließen' : 'Feuertür öffnen',
      { timeout: 5000 },
    )
    await page.waitForTimeout(836)
  }
  await visit(3)
  await shot('entry')
  await move(0.357, 6.361, 0.105, 0.167)
  await shot('front')
  await move(0, 4.303, 0, -0.311)
  await shot('door')
  await change(true, '2/1/0')
  await shot('lower')
  await change(false, '2/1/0')
  await move(1.249, 4.189, 0, 0.096)
  await change(true, '2/1/1')
  await shot('upper')
  await move(-0.29, 4.791, -0.74, 0.101)
  await shot('iron')
  await move(-1.249, -4.355, Math.PI, 0.108)
  await change(true, '2/-1/1')
  await page.waitForTimeout(610)
  await shot('opposite')
  await change(false, '2/-1/1')
  await move(-1.497, 4.571, -0.209, 0.552)
  await shot('instrument')
  await move(1.324, 4.25, 0, 0.744)
  await shot('plaque')
  await visit(1)
  await move(0, 2.9907, 0, -0.281)
  await change(true, '2/1/0')
  await shot('auxiliary')
  await change(false, '2/1/0')
  await move(0, -2.791, Math.PI, 0.216)
  await shot('rear')
  assert.notEqual(await page.evaluate(() => qa.world.state.action?.kind), 'furnace')
  assert.deepEqual(errors, [])
} finally {
  console.log(errors)
  await browser.close()
}
