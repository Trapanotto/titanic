import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(95000)
  await page.goto(
    new URL('?test&raum=bruecke&blick=steuerrad', process.env.URL || 'http://127.0.0.1:5188/').href,
  )
  await page.waitForSelector('#home.sailing')
  await page.click('#home [data-action=tour]')
  await page.waitForSelector('#minimap:visible')
  await page.keyboard.press('m')
  const search = page.locator('#finder')
  await search.waitFor()
  // Synchronous input handling and DOM updates only. No layout or painting.
  console.log(
    'Deckplan, neun Eingaben pro Durchlauf in ms',
    await page.evaluate(() => {
      const f = document.querySelector('#finder'),
        result = []
      for (let i = 0; i < 4; i++) {
        const t = performance.now()
        for (const q of ['a', 'k', 'ka', 'kab', 'kabi', 'kabine', 'C', 'C4', 'C41']) {
          f.value = q
          f.dispatchEvent(new Event('input'))
        }
        result.push(performance.now() - t)
      }
      return result
    }),
  )

  await search.clear()
  assert.equal(await page.locator('#directory .destination').count(), 0)
  await page.click('#index summary')
  await page.waitForSelector('#directory .destination')
  await search.fill('Kabine')
  assert.equal(await page.locator('#found .destination').count(), 30)
  await page.getByText('Weitere Treffer anzeigen').click()
  assert.equal(await page.locator('#found .destination').count(), 60)
  for (const text of ['C 41', 'Steuerrad', 'Cafe Parisien']) {
    await search.fill(text)
    await page.locator('.add-stop').first().click()
  }
  await page.click('[data-up="1"]')
  await page.click('[data-remove="2"]')
  assert.match(await page.locator('#planner li').first().textContent(), /Steuerrad/)
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async (value) => (window.copied = value) },
    })
  })
  await page.click('[data-copy-tour]')
  const link = await page.evaluate(() => window.copied)
  assert.equal(new URL(link).searchParams.getAll('rundgang').length, 2)
  assert.equal(await page.textContent('[data-copy-tour]'), 'Link kopiert')
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }))
  await page.click('[data-copy-tour]')
  assert.equal(await page.inputValue('#planner input'), link)
  await search.fill('F-Deck Schwimmbad')
  await mkdir('qa-runs', { recursive: true })
  await page.locator('dialog').evaluate((el) => (el.scrollTop = 0))
  await page.screenshot({ path: 'qa-runs/customTour.png' })
  assert.ok(
    await page.evaluate(() =>
      ['dialog', '#found', '#planner ol'].every((q) => {
        const el = document.querySelector(q)
        return el.scrollWidth <= el.clientWidth + 1
      }),
    ),
  )
  await page.click('[data-start]')
  await page.waitForFunction(() => document.querySelector('#routeName').textContent === '2/2 · C41')
  await page.keyboard.press('m')
  assert.equal(await page.locator('#planner li').count(), 2)
  await page.click('[data-remove="1"]')
  assert.match(await page.textContent('.stop-route'), /2\/2 · C41/)
  await page.reload()
  await page.click('#home.sailing #continue')
  await page.waitForFunction(() => document.querySelector('#routeName').textContent === '2/2 · C41')
  await page.keyboard.press('m')
  assert.equal(await page.locator('#planner li').count(), 1)
  await page.click('[data-start]')
  await page.waitForFunction(() => document.querySelector('#status').textContent.includes('Rundgang beendet'))
  await page.keyboard.press('m')
  assert.equal(await page.locator('.stop-route').count(), 0)
  await search.fill('Morsetaste')
  await page.locator('.add-stop').first().click()
  await page.click('[data-up="1"]')
  await page.click('[data-start]')
  await page.waitForFunction(() => document.querySelector('#routeName').textContent === '1/2 · Morsetaste')
  await page.keyboard.press('m')
  await page.click('[data-action=skipstop]')
  await page.waitForFunction(() => document.querySelector('#status').textContent.includes('Rundgang beendet'))
  await page.goto(link)
  assert.match(await page.textContent('#home [data-action=tour]'), /Geteilten Rundgang starten · 2 Ziele/)
  await page.click('#home.sailing [data-action=tour]')
  await page.waitForFunction(() => document.querySelector('#routeName').textContent === '1/2 · Steuerrad')
  await page.keyboard.press('m')
  assert.match(await page.locator('#planner li').first().textContent(), /Morsetaste/)
  await page.click('[data-action=skipstop]')
  await page.waitForFunction(() => document.querySelector('#routeName').textContent === '2/2 · C41')
  await page.goto(link + '&rundgang=unknown', { waitUntil: 'domcontentloaded' })
  await page.getByRole('button', { name: 'Ungültiger Link · Frei erkunden' }).waitFor({ state: 'attached' })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
