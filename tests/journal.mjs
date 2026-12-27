import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

// Do something on board, read about it in the journal and walk to the next idea.
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const dir = 'qa-runs/journal'
await mkdir(dir, { recursive: true })
const p = await browser.newPage({ viewport: { width: 1440, height: 864 } })
p.setDefaultTimeout(90000)
const errors = []
p.on('pageerror', (e) => errors.push(String(e)))
const url = (process.env.URL || 'http://127.0.0.1:5188/') + '?test'
async function start() {
  await p.goto(url)
  await p.locator('[data-action=tour]:visible').click()
  await p.waitForFunction(() => !!window.qa)
}
try {
  await start()
  await p.keyboard.press('j')
  await p.waitForSelector('.wish')
  assert.equal(await p.locator('.entry').count(), 0)
  const all = await p.locator('.wish').count()
  await p.screenshot({ path: dir + '/empty.jpg' })
  await p.keyboard.press('j')
  await p.waitForFunction(() => !document.querySelector('dialog').open)

  await p.evaluate(() => qa.go('pool'))
  await p.evaluate(() => Object.assign(qa.world.state.view, { x: 1.2, z: 5.2, yaw: 0, pitch: -0.1 }))
  await p.waitForFunction(() => qa.world.state.action?.kind === 'pool', undefined, { timeout: 20000 })
  await p.keyboard.press('r')
  await p.waitForFunction(() => document.querySelector('#status').textContent.includes('Reisetagebuch'))
  await p.screenshot({ path: dir + '/noted.jpg' })
  await p.waitForFunction(() => qa.world.state.action?.kind === 'rise')
  await p.keyboard.press('r')

  await p.keyboard.press('j')
  await p.waitForSelector('.entry')
  assert.equal(await p.locator('.entry').count(), 1)
  assert.equal(await p.locator('.wish').count(), all - 1)
  await p.screenshot({ path: dir + '/one.jpg' })
  // From an idea straight onto the way there.
  await p.locator('.wish [data-stop]').first().click()
  await p.waitForFunction(() => !document.querySelector('dialog').open)
  await p.waitForFunction(() => document.querySelector('#routeName').textContent === 'Steuerrad')

  // The entry is still there after a reload.
  await start()
  await p.keyboard.press('j')
  await p.waitForSelector('.entry')
  assert.equal(await p.locator('.entry').count(), 1)
  await p.keyboard.press('j')
  await p.waitForFunction(() => !document.querySelector('dialog').open)

  // N turns day into evening, evening into night and night into day.
  await p.evaluate(() => qa.go('fore'))
  const light = () => p.evaluate(() => [qa.world.state.night, qa.world.state.evening])
  assert.deepEqual(await light(), [false, false])
  await p.keyboard.press('n')
  assert.deepEqual(await light(), [true, true])
  await p.waitForFunction(() => document.querySelector('#status').textContent.includes('Sonnenuntergang'))
  await p.screenshot({ path: dir + '/sunset.jpg' })
  await p.keyboard.press('n')
  assert.deepEqual(await light(), [true, false])
  await p.keyboard.press('n')
  assert.deepEqual(await light(), [false, false])
  await p.keyboard.press('j')
  await p.waitForSelector('.entry')
  assert.equal(await p.locator('.entry').count(), 2)
  // The dog and the cat like to be stroked, and the boy lends his top.
  for (const [room, view, name] of [
    ['promenade', { x: 6.95, z: -11.96, yaw: 0, pitch: -0.6 }, 'Hund streicheln'],
    ['promenade', { x: 5, z: 12, yaw: Math.PI - 0.53, pitch: -0.7 }, 'Kreisel drehen'],
    ['mail', { x: 1.23, z: 3.1, yaw: -1.57, pitch: -0.7 }, 'Katze streicheln'],
  ]) {
    const before = await p.locator('.entry').count()
    await p.keyboard.press('j')
    await p.waitForFunction(() => !document.querySelector('dialog').open)
    await p.evaluate((id) => qa.go(id), room)
    await p.waitForFunction(() => !qa.world.fitting)
    await p.evaluate((v) => Object.assign(qa.world.state.view, v), view)
    await p.waitForFunction(
      () => qa.world.state.action && ['pet', 'spin'].includes(qa.world.state.action.kind),
      undefined,
      { timeout: 20000 },
    )
    assert.equal(await p.evaluate(() => qa.world.state.action.label), name)
    await p.keyboard.press('r')
    await p.waitForTimeout(900)
    await p.screenshot({ path: dir + '/' + room + '.jpg' })
    await p.keyboard.press('j')
    await p.waitForSelector('.entry')
    assert.equal(await p.locator('.entry').count(), before + 1)
  }
  await p.setViewportSize({ width: 390, height: 780 })
  await p.waitForTimeout(300)
  await p.screenshot({ path: dir + '/narrow.jpg' })
  assert.ok(await p.evaluate(() => document.querySelector('dialog').scrollWidth <= innerWidth))
  assert.deepEqual(errors, [])
  console.log('journal ok')
} finally {
  await browser.close()
}
