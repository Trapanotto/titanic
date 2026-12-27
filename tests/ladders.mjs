import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 864 } })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
await mkdir('qa-runs/stages', { recursive: true })
async function snap(label) {
  await page.waitForTimeout(280)
  await page.screenshot({ path: 'qa-runs/stages/' + label + '.jpg', quality: 91 })
}
try {
  await page.goto((process.env.URL || 'http://127.0.0.1:5188/') + '?test')
  await page.click('#home [data-action=tour]')
  await page.waitForFunction(() => window.qa)
  for (const id of ['engine', 'boilers']) {
    await page.evaluate((id) => qa.go(id), id)
    for (const tier of [1, 2, 1, 0]) {
      await page.evaluate((tier) => {
        const s = qa.world.state
        const l = s.floor.ladders.find((r) => r.destination.tier === tier)
        Object.assign(s.view, { x: l.x + 0.26, z: l.z, yaw: Math.PI / 2, pitch: 0.27 })
      }, tier)
      await page.waitForFunction(() => qa.world.state.action?.kind === 'ladder')
      if (tier === 1 && (await page.evaluate(() => !qa.world.state.floor.tier))) await snap(id + '-rungs')
      await page.keyboard.press('r')
      await page.waitForFunction((tier) => qa.world.state.floor.tier === tier, tier)
      if (tier === 2) {
        await page.evaluate(() => Object.assign(qa.world.state.view, { yaw: Math.PI - 0.556, pitch: -0.367 }))
        await snap(id + '-upper')
        const position = () =>
          page.evaluate(() => {
            const s = qa.world.state
            const { x, z, yaw, pitch } = s.view
            return { id: s.id, room: s.compartment?.key, tier: s.floor.tier, x, z, yaw, pitch }
          })
        const before = await position()
        if (id === 'engine') {
          await page.reload()
          await page.click('#home.sailing #continue')
        } else {
          await page.keyboard.press('f')
          await page.waitForFunction(() => qa.world.state.id === 'orbit' && !qa.world.fitting)
          const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('titanic.1912.view')))
          assert.equal(saved.key, before.room)
          assert.equal(saved.tier, before.tier)
          assert.equal(saved.yaw, before.yaw)
          await page.keyboard.press('f')
        }
        await page.waitForFunction((id) => window.qa?.world.state.id === id && !qa.world.fitting, id)
        assert.deepEqual(await position(), before)
        await page.keyboard.press('m')
        await page.click('[data-action=pin]')
        await page.keyboard.press('m')
        await page.fill('#finder', 'B51')
        await page.click('#found [data-walk]')
        await page.waitForFunction(() =>
          document.querySelector('#range').textContent.includes('Leiter hinab'),
        )
      }
    }
    // Save the identical horizontal coordinates at floor level. Neither
    // point should overwrite the other, and selecting the upper one routes up.
    await page.keyboard.press('m')
    const upper = await page.locator('[data-seek]').first().textContent()
    const count = await page.locator('[data-seek]').count()
    await page.keyboard.press('m')
    await page.evaluate(() => {
      const s = qa.world.state
      const l = s.floor.ladders.find((r) => r.destination.tier === 1)
      const next = l.destination.ladders.find((r) => r.destination.tier === 2)
      Object.assign(s.view, { x: next.x, z: next.z })
    })
    await page.keyboard.press('m')
    await page.click('[data-action=pin]')
    await page.keyboard.press('m')
    assert.equal(await page.locator('[data-seek]').count(), count + 1)
    assert.ok(upper.includes('Steg 2'))
    await page.locator('[data-seek]').nth(1).click()
    await page.waitForFunction(() => document.querySelector('#range').textContent.includes('Leiter hinauf'))
    console.log(id, 'returned from upper walkways')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
