import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.setDefaultTimeout(95000)
  await page.goto(new URL('?raum=bruecke&blick=steuerrad', process.env.URL || 'http://127.0.0.1:4188/').href)
  await page.click('#home.sailing [data-action=tour]')
  await page.waitForSelector('#meet:visible')
  const count = () =>
    page.evaluate(async () => {
      const changed = {}
      const observer = new MutationObserver((records) => {
        for (const record of records) {
          const id = record.target.id
          changed[id] = (changed[id] || 0) + 1
        }
      })
      for (const id of ['guide', 'routeName', 'meet', 'minimap']) {
        observer.observe(document.getElementById(id), { attributes: true, attributeFilter: ['hidden'] })
      }
      for (let i = 0; i < 45; i++) await new Promise(requestAnimationFrame)
      observer.disconnect()
      return changed
    })
  const idle = await count()
  await page.keyboard.press('m')
  await page.fill('#finder', 'Morsetaste')
  await page.locator('#found [data-walk]').first().click()
  await page.waitForSelector('#routeName:visible')
  const guided = await count()
  console.log({ idle, guided })
  assert.deepEqual(idle, {})
  assert.deepEqual(guided, {})
} finally {
  await browser.close()
}
