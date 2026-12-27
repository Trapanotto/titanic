import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1100, height: 720 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(90000)
  await page.goto(new URL('?test&raum=schiffspost', process.env.URL || 'http://127.0.0.1:5188/').href)
  await page.click('#home.sailing [data-action=tour]')
  await page.waitForSelector('#minimap:visible')
  async function walk(from, to) {
    await page.waitForFunction(() => !qa.world.fitting)
    await page.keyboard.press('m')
    const find = async (name) => {
      await page.fill('#finder', name)
      return page.locator('#found [data-walk][aria-label="Zu Fuß zu ' + name + '"]')
    }
    assert.equal(await (await find(from)).count(), 0, from)
    const button = await find(to)
    assert.equal(await button.count(), 1, to)
    await button.click()
    await page.waitForSelector('#routeName:visible', { timeout: 5000 })
    const result = await page.evaluate(async () => {
      const s = qa.world.state
      const route = document.querySelector('#routeName')
      try {
        for (let n = 0; n < 950; n++) {
          await new Promise(requestAnimationFrame)
          if (route.hidden) break
          s.view.yaw -= parseFloat(document.querySelector('#bearing').style.transform.split('(')[1])
          s.keys.add('KeyW')
          s.keys.add('ShiftLeft')
        }
        return {
          id: s.id,
          height: s.floor.height(s.view.x, s.view.z),
          room: s.compartment?.title,
          status: document.querySelector('#status').textContent,
          x: s.view.x,
          z: s.view.z,
        }
      } finally {
        s.keys.delete('KeyW')
        s.keys.delete('ShiftLeft')
      }
    })
    console.log(result)
    assert.equal(result.status, 'Angekommen · ' + to)
    if (to === 'Postlager auf Orlop') assert.ok(result.z < -4.26)
    if (to === 'Schiffspost') assert.equal(result.height, 0)
  }
  await walk('Schiffspost', 'Postlager auf Orlop')
  await walk('Postlager auf Orlop', 'Schiffspost')
  await page.evaluate(() => qa.go('squash'))
  await walk('Squashplatz', 'Squashgalerie')
  await walk('Squashgalerie', 'Squashplatz')
  await page.evaluate(() => qa.go('third'))
  await walk('Speisesaal der dritten Klasse', 'Treppe zum Speisesaal der dritten Klasse')
  await page.evaluate(() => qa.go('boilers'))
  await walk('Kesselraum 6', 'Kesselraum 5')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
