import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const endpoint = process.env.URL || 'http://127.0.0.1:5188/'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
await mkdir('qa-runs', { recursive: true })
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
const errors = []
page.on('pageerror', (err) => {
  errors.push(String(err))
  console.error(err)
})
page.on('console', (msg) => {
  if (msg.type() === 'error') {
    console.error(msg.text())
    errors.push(msg.text())
  }
  if (msg.type() === 'warning') console.log(msg.text().slice(0, 130))
})
const shot = (name) => page.screenshot({ path: 'qa-runs/' + name + '.jpg', quality: 90 })
const wait = async (ms = 150) => await page.waitForTimeout(ms)
try {
  await page.goto(endpoint + '?test', { waitUntil: 'networkidle' })
  await shot('home')
  await page.click('[data-action=map]:visible')
  await shot('plan')
  await page.keyboard.press('Escape')
  await page.click('[data-action=tour]:visible')
  await page.waitForFunction(() => window.qa || document.querySelector('#err'))
  await page.evaluate(() => window.qa?.go('boat'))
  await wait(450)
  await shot('boat')
  assert.ok(await page.evaluate(() => !!window.qa))
  console.log(
    'GPU',
    await page.evaluate(() => {
      const gl = qa.world.renderer.getContext()
      return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
    }),
  )
  console.log('Deck', await page.evaluate(() => qa.world.renderer.info.memory))
  // The tour has begun elsewhere since. What counts is that the key moves one.
  const from = await page.evaluate(() => ({ ...qa.world.state.view }))
  await page.keyboard.down('w')
  await wait(520)
  await page.keyboard.up('w')
  assert.ok(
    await page.evaluate((p) => Math.hypot(qa.world.state.view.x - p.x, qa.world.state.view.z - p.z) > 0.2, from),
  )
  await page.keyboard.press('e')
  await page.waitForSelector('dialog[open]')
  await page.keyboard.press('Escape')
  await page.evaluate(() => {
    qa.world.state.view.x = 3.25
    qa.world.state.view.z = 11.87
    qa.world.state.view.yaw = -1.63
  })
  await page.waitForSelector('#meet:visible')
  await page.keyboard.press('r')
  await page.waitForSelector('#speech:visible')
  assert.equal(
    await page.evaluate(() => qa.world.state.paused || document.querySelector('dialog').open),
    false,
  )
  assert.ok(await page.textContent('#words'))
  await page.keyboard.press('n')
  await wait(150)
  await shot('night')
  await page.keyboard.press('n')
  await page.keyboard.press('f')
  await wait(320)
  await shot('orbit')
  const spots = await page.evaluate(() => qa.places.map((p) => p.id))
  for (const id of spots) {
    await page.evaluate(async (id) => {
      await qa.go(id)
    }, id)
    const result = await page.evaluate(() => {
      const s = qa.world.state
      return {
        id: s.id,
        clear: s.floor.clear(s.view.x, s.view.z),
        err: document.querySelector('#err')?.textContent,
      }
    })
    console.log(id, JSON.stringify(result))
    if (result.id !== (id === 'suite' ? 'hall2' : id) || !result.clear) errors.push('spawn ' + id)
    if (
      process.env.ALL ||
      [
        'stairs',
        'lounge',
        'smoking',
        'gym',
        'bridge',
        'fore',
        'pool',
        'dining',
        'engine',
        'cabin',
        'road',
      ].includes(id)
    ) {
      await wait(170)
      await shot(id)
    }
  }
  await page.evaluate(() => qa.go('film'))
  await page.keyboard.press('Space')
  assert.equal(await page.evaluate(() => qa.world.state.paused), true)
  await page.keyboard.press('Space')
  for (const t of [3, 9, 13, 19, 24, 32, 39, 46, 51, 55, 59, 64, 68]) {
    await page.evaluate((t) => {
      const w = qa.world
      w.state.paused = false
      w.state.filmTime = t
      w.render(performance.now())
      w.state.paused = true
    }, t)
    await wait(100)
    await shot('film' + t)
  }
  await page.evaluate(() => {
    qa.world.state.filmTime = 73.99
  })
  await page.keyboard.press('Space')
  await page.waitForSelector('#end:visible')
  await page.click('#end [data-action=tour]')
  await wait(250)
  await shot('return')
  if (await page.evaluate(() => !!document.pointerLockElement)) {
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => !document.pointerLockElement)
  }
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 390, height: 844 })
  await wait(100)
  await shot('mobile')
  console.log('errors', errors)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
