import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright-core'

const browser =
  process.env.BROWSER === 'webkit' ? await webkit.launch() : await chromium.launch({ channel: 'msedge' })
try {
  const laptop = process.argv.includes('--laptop')
  const p = await browser.newPage({
    isMobile: !laptop,
    hasTouch: !laptop,
    viewport: laptop ? { width: 1366, height: 768 } : { width: 393, height: 852 },
    deviceScaleFactor: laptop ? 1 : 3,
  })
  p.setDefaultTimeout(60000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(() => {
    Object.defineProperty(navigator, 'hardwareConcurrency', { value: 4 })
    window.ceilings = []
    window.Worker = class extends Worker {
      constructor(...args) {
        super(...args)
        this.addEventListener('message', ({ data: { result } }) => {
          if (result?.paint && result?.normals)
            ceilings.push(result.paint.byteLength + result.normals.byteLength)
        })
      }
    }
  })
  const tour = async (query, title) => {
    await p.goto(new URL(query, process.env.URL || 'http://127.0.0.1:4188/').href)
    await p.click('#home.preparing [data-action=tour]')
    await p.waitForFunction((label) => document.getElementById('location').textContent.includes(label), title)
    await p.waitForSelector('#fitting.show', { state: 'hidden' })
  }
  const result = () => p.evaluate(() => window.ceilings)
  await tour('?treppe=A', 'Freitreppe')
  assert.deepEqual(await result(), [])
  for (const deck of [2, 4]) {
    await p.keyboard.press('m')
    await p.click('[data-deck="' + deck + '"]')
    await p.locator('button[data-room]').filter({ hasText: 'Große Freitreppe' }).first().click()
    await p.waitForSelector('dialog[open]', { state: 'hidden' })
    await p.waitForFunction(() => ceilings.length > 0)
    await p.waitForSelector('#fitting.show', { state: 'hidden' })
    assert.deepEqual(await result(), [8388608])
  }
  await tour('?raum=speisesaal', 'Speisesaal')
  assert.deepEqual(await result(), [8388608])
  assert.deepEqual(errors, [])
  console.log('Dining ceiling deferred until Deck B, reused on D and ready on direct entry')
} finally {
  await browser.close()
}
