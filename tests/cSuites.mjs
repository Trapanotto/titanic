import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { cRooms, cView } from '../src/cSuitePlan.ts'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 864 } })
const dir = 'qa-runs/' + (process.argv[2] || 'cSuites')
await mkdir(dir, { recursive: true })
const errors = []
page.on('pageerror', (e) => {
  errors.push(String(e))
  console.error(e)
})
page.on('console', (m) => {
  if (m.type() === 'error') {
    errors.push(m.text())
    console.error(m.text())
  }
})
async function shot(name) {
  await page.waitForTimeout(440)
  await page.screenshot({ path: dir + '/' + name + '.jpg', quality: 92 })
  const status = await page.evaluate(() => {
    const s = qa.world.state
    return {
      key: s.current?.key,
      clear: s.floor.clear(s.view.x, s.view.z),
      reflection: s.reflecting,
      action: s.action?.kind,
    }
  })
  console.log(name, status)
  assert.ok(status.clear, name)
  return status
}
const move = (p) => page.evaluate((p) => Object.assign(qa.world.state.view, p), p)
const wait = (key) => page.waitForFunction((key) => qa.world.state.current?.key === key, key, { timeout: 8000 })
try {
  await page.goto((process.env.URL || 'http://127.0.0.1:5188/') + '?test&kabine=C55')
  await page.getByText('C55 betreten').click()
  await page.waitForFunction(() => window.qa?.world.state.current?.number === 55)
  await page.addStyleTag({ content: '#hud,#cinema{display:none!important}' })
  for (const s of [1, -1]) {
    const all = cRooms(s)
    if (s < 0) await page.evaluate(async (key) => await qa.go('hall3', key), all[0].key)
    for (const c of all) {
      await move(cView(c))
      await wait(c.key)
      if (c.number || s === 1) await shot(c.number ? 'C' + c.number : c.area)
      if (c.area === 'salon') {
        await move(cView(c, 'spiegel'))
        assert.ok((await shot('mirror' + c.number)).reflection)
      }
      if (c.area === 'bath') {
        await move({ x: 13.09, z: 11.89 * s, yaw: Math.PI / 2, pitch: -0.21 })
        await page.waitForFunction(() => qa.world.state.action?.kind === 'tap')
        await page.keyboard.press('r')
        await page.waitForFunction(() => qa.world.state.action?.label === 'Wasserhahn zudrehen')
        assert.ok((await shot('basin' + s)).reflection)
        await page.keyboard.press('r')
      }
    }
    await move({ x: 20.91, z: 10.08 * s, yaw: Math.PI / 2, pitch: -0.143 })
    await wait(all[0].key)
    await page.keyboard.down('w')
    await wait(all[1].key)
    await wait(all.find((c) => c.area === 'passage').key)
    await wait(all[2].key)
    await page.keyboard.up('w')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
