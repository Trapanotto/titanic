import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { bathRooms } from '../src/baths.ts'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 864 } })
const dir = 'qa-runs/' + (process.argv[2] || 'baths')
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
  await page.evaluate(() => qa.go('bath'))
  await shot('entry')
  for (const [i, room] of bathRooms.entries()) {
    await move(room.x, room.z, room.yaw, i === 0 ? -0.095 : -0.232)
    await shot(['cool', 'electric', 'wash1', 'wash2', 'warm', 'hot', 'steam'][i])
  }
  await move(-3.653, -9.838, 0.012, -0.064)
  await page.waitForFunction(() => qa.world.state.reflecting, undefined, { timeout: 5000 })
  await shot('mirror')
  await move(-3.56, -9.232, 3.12, -0.133)
  await shot('divans')
  await move(-4.501, -7.453, Math.PI / 2, -0.286)
  await action('fountain')
  await page.keyboard.press('r')
  await page.waitForFunction(() => qa.world.state.action?.label === 'Trinkbrunnen schließen', undefined, {
    timeout: 3000,
  })
  await shot('fountain')
  await page.keyboard.press('r')
  await page.waitForFunction(() => qa.world.state.action?.label === 'Trinkbrunnen öffnen', undefined, {
    timeout: 3000,
  })
  await move(-4.136, -5.489, Math.PI / 2, -0.373)
  await action('sit')
  await page.keyboard.press('r')
  await action('rise')
  await shot('seat')
  await page.keyboard.press('r')
  await action('sit')
  await move(0.144, -3.639, -1.33, -0.019)
  await shot('arch')
  await move(0, -9.327, 0, -0.087)
  await shot('threshold')
  await page.keyboard.down('w')
  await page.waitForFunction(() => qa.world.state.id === 'stairs' && qa.world.state.floor.tier === 5)
  await page.keyboard.up('w')
  await page.evaluate(() => (qa.world.state.view.yaw = Math.PI))
  await shot('return')
  await page.keyboard.down('w')
  await page.waitForFunction(() => qa.world.state.id === 'bath')
  await page.keyboard.up('w')
  assert.deepEqual(errors, [])
} finally {
  console.log(errors)
  await browser.close()
}
