import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } })
  page.setDefaultTimeout(90000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(new URL('?test&raum=promenade', process.env.URL || 'http://127.0.0.1:5188/').href)
  await page.click('#home.sailing [data-action=tour]')
  await page.waitForSelector('#minimap:visible')
  await page.keyboard.press('j')
  await page.locator('.wish').filter({ hasText: 'Hund auf der Promenade' }).locator('button').click()
  await page.waitForFunction(
    () => document.getElementById('routeName').textContent === 'Hund an Backbord',
    null,
    { timeout: 5000 },
  )
  // The journal points to a precise spot in the room we are already in.
  // Resume there, then cancel without moving and check the saved route clears.
  await page.reload()
  await page.click('#home.sailing #continue')
  await page.waitForFunction(() => document.querySelector('#routeName').textContent === 'Hund an Backbord')
  await page.keyboard.press('m')
  await page.click('[data-action=cancelroute]')
  await page.waitForSelector('#routeName', { state: 'hidden' })
  await page.reload()
  await page.click('#home.sailing #continue')
  await page.waitForSelector('#minimap:visible')
  await page.keyboard.press('m')
  await page.waitForSelector('#finder')
  assert.equal(await page.locator('[data-action=cancelroute]').count(), 0)
  await page.keyboard.press('Escape')
  for (const [query, kind, target] of [
    ['Hund an Backbord', 'pet', 'dog'],
    ['Kreisel an Steuerbord', 'spin', 'top'],
    ['Katze am Sortiertisch', 'pet', 'cat'],
    ['Dampfpfeife', 'whistle'],
    ['Flügel im Empfangssalon', 'sit', 'piano'],
    ['Speisekarte am Buffet', 'menu'],
  ]) {
    await page.keyboard.press('m')
    await page.fill('#finder', query)
    await page.click('#found [data-point]')
    await page.waitForFunction(() => !qa.world.fitting)
    await page
      .waitForFunction(
        ([kind, target]) =>
          qa.world.state.action?.kind === kind && (!target || qa.world.state.action.target === target),
        [kind, target],
        { timeout: 6000 },
      )
      .catch(async (e) => {
        console.log(
          query,
          await page.evaluate(() => [
            qa.world.state.id,
            qa.world.state.view,
            qa.world.state.action?.kind,
            qa.world.state.action?.target,
          ]),
        )
        throw e
      })
    console.log(query, kind)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
