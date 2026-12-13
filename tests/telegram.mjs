import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { walkBearing } from './follow.mjs'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

await mkdir('qa-runs', { recursive: true })
const walking = process.argv.includes('--walk')
const server = await createServer({
  logLevel: 'silent',
  server: { host: '127.0.0.1', port: 5193, strictPort: true, watch: null, hmr: false },
})
await server.listen()
let browser
const errors = []
try {
  browser = await chromium.launch({
    channel: process.env.BROWSER || 'msedge',
    headless: true,
    args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
  })
  const page = await browser.newPage({ viewport: { width: 1152, height: 720 } })
  page.setDefaultTimeout(65000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 340))
  })
  const shot = (name) => page.screenshot({ path: 'qa-runs/wire-' + name + '.jpg', quality: 92 })
  const expectAction = async (label) => {
    await page.locator('#meet:visible').filter({ hasText: label }).waitFor()
    if (walking) {
      const status = await page.locator('#status.show').boundingBox({ timeout: 2400 })
      const prompt = await page.locator('#meet').boundingBox()
      assert.ok(
        status && prompt && status.y + status.height < prompt.y,
        'Arrival must clear the action prompt',
      )
    }
    await page.keyboard.press('r')
  }
  const visit = async (stamp) => {
    if (walking) {
      const result = await walkBearing(page, stamp)
      assert.ok(result.path.some((id) => id.startsWith('hall')))
      // Look at the counter and the key on arrival.
      await page.evaluate(async (stamp) => {
        const { offices } = await import('/src/telegram.ts')
        qa.world.state.view.yaw = (stamp === 'ENTWURF' ? offices.purser : offices.wireless).yaw
      }, stamp)
      return
    }
    await page.keyboard.press('g')
    await page.locator('.wire-slip').waitFor()
    assert.equal(await page.textContent('#wire-body'), 'GRUESSE')
    assert.equal(await page.textContent('.wire-slip b'), stamp)
    await page.click('dialog [data-point]')
    await page.locator('dialog[open]').waitFor({ state: 'hidden' })
  }
  const query = walking ? 'ziel=telegramm' : 'raum=schreibzimmer&blick=sekretaer'
  await page.goto('http://127.0.0.1:5193/?test&' + query, {
    waitUntil: 'domcontentloaded',
  })
  await page.waitForSelector('#home.sailing')
  await page.click('#home [data-action=tour]')
  if (walking) {
    const result = await walkBearing(page, 'Schreibtisch')
    assert.ok(result.path.includes('boat') && result.path.includes('writing'))
    await shot('arrival')
  }
  await expectAction('Brief oder Telegramm')
  const draft = page.locator('#writing-letter')
  await draft.fill('A'.repeat(49))
  assert.equal(await page.isDisabled('#paper-take'), true)
  await draft.fill('Grüße')
  await shot('desk')
  await page.click('#paper-take')
  await page.locator('#guide:visible').filter({ hasText: 'Zahlmeister' }).waitFor()
  await visit('ENTWURF')
  await expectAction('abstempeln')
  await page.locator('#guide:visible').filter({ hasText: 'Funkstation' }).waitFor()
  await shot('stamp')
  await visit('ANGENOMMEN')
  await page.waitForSelector('#meet:visible')
  await page.evaluate(() => {
    window.tones = []
    const play = qa.audio.morse.bind(qa.audio)
    qa.audio.morse = (text) => {
      window.tones.push(text)
      return play(text)
    }
  })
  await expectAction('Eigenes Telegramm')
  await page.locator('#status.show').filter({ hasText: 'MGY' }).waitFor()
  await shot('key')
  await page.locator('#speech:visible').filter({ hasText: 'Durchschlag' }).waitFor()
  assert.deepEqual(await page.evaluate(() => window.tones), ['GRUESSE'])
  assert.equal(await page.locator('dialog[open]').count(), 0)
  await page.keyboard.press('g')
  await page.locator('.wire-slip').waitFor()
  assert.equal(await page.textContent('#wire-body'), 'GRUESSE')
  assert.equal(await page.textContent('.wire-slip b'), 'GESENDET')
  assert.equal(
    await page.locator('.wire-slip').evaluate((slip) => {
      const box = slip.getBoundingClientRect()
      return [...slip.querySelectorAll('.wire-head,#wire-body,b')].every((n) => {
        const r = n.getBoundingClientRect()
        return r.top >= box.top && r.bottom <= box.bottom && r.left >= box.left && r.right <= box.right
      })
    }),
    true,
  )
  await shot('receipt')
  await page.click('[data-action=wire-reset]')
  await page.click('[data-action=wire-route]')
  await page.locator('#guide:visible').filter({ hasText: 'Schreibtisch' }).waitFor()
  assert.deepEqual(errors, [])
  console.log('OK · Telegramm vom Schreibtisch bis zum Funker und zurück')
} finally {
  if (errors.length) console.error(errors)
  await browser?.close()
  await server.close()
}
