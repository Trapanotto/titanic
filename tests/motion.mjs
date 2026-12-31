import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist'],
})
const p = await browser.newPage({ viewport: { width: 1100, height: 660 }, reducedMotion: 'no-preference' })
const errors = []
p.on('pageerror', (e) => errors.push(String(e)))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(-460))
})
const wait = (ms) => p.waitForTimeout(ms)
const shot = (name) => p.screenshot({ path: 'qa-runs/motion/' + name + '.jpg', quality: 95 })
const url = (process.env.URL || 'http://127.0.0.1:5188/') + '?test'
try {
  await mkdir('qa-runs/motion', { recursive: true })
  let still = false
  p.on('request', (req) => {
    if (req.url().includes('/passage.png')) still = true
  })
  await p.addInitScript(() => {
    window.progressLog = []
    new MutationObserver(() => {
      const bar = document.querySelector('#progress')
      if (bar && window.progressLog.at(-1) !== bar.value) window.progressLog.push(bar.value)
    }).observe(document, { attributes: true, childList: true, subtree: true })
  })
  await p.goto(url)
  await p.waitForSelector('#home.sailing')
  assert.equal(await p.getAttribute('[data-action=motion]', 'aria-label'), 'Animation abspielen')
  await p.click('[data-action=motion]')
  await p.waitForSelector('#home.sailing.arrived')
  const log = await p.evaluate(() => window.progressLog)
  assert.ok(log.length >= 4 && log.at(-1) === 100 && log.every((q, i) => !i || q >= log[i - 1]), log.join())
  assert.equal(still, false)
  assert.ok(await p.locator('#busy').isHidden())
  await wait(600)
  const a = await shot('home')
  await wait(1025)
  assert.ok(!a.equals(await shot('sailing')))
  await p.click('[data-action=motion]')
  await p.mouse.move(10, 10)
  await wait(440)
  const b = await shot('paused')
  await wait(650)
  assert.ok(b.equals(await shot('still')))
  await p.click('[data-action=motion]')
  await p.click('#home [data-action=tour]')
  await p.waitForFunction(() => window.qa?.world.state.id === 'boat')
  await p.keyboard.down('c')
  await p.waitForFunction(() => qa.world.state.stride.crawl > 0.999)
  await shot('crawl')
  await p.keyboard.up('c')
  await p.waitForFunction(() => qa.world.state.stride.crawl === 0)
  await p.keyboard.press('Space')
  await p.waitForFunction(() => qa.world.state.stride.airborne)
  await p.waitForFunction(() => !qa.world.state.stride.airborne)
  await p.evaluate(() => {
    Object.assign(qa.world.state.view, { x: -5.912, z: 9.44, yaw: 0.34, pitch: -0.037 })
    document.getElementById('hud').style.opacity = '0'
  })
  await wait(380)
  await shot('windows')
  await p.keyboard.press('n')
  await wait(500)
  await shot('evening')
  if (await p.evaluate(() => !!document.pointerLockElement)) {
    await p.keyboard.press('Escape')
    await p.waitForFunction(() => !document.pointerLockElement)
  }
  await p.keyboard.press('Escape')
  await p.waitForSelector('#home.sailing')
  await p.setViewportSize({ width: 390, height: 844 })
  await wait(1700)
  await shot('phone')
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await p.reload()
  await p.waitForSelector('#home.sailing')
  assert.equal(still, false)
  assert.equal(await p.getAttribute('[data-action=motion]', 'aria-label'), 'Animation abspielen')
  await p.click('[data-action=motion]')
  await p.waitForSelector('#home.sailing.arrived')
  assert.equal(await p.getAttribute('[data-action=motion]', 'aria-label'), 'Animation anhalten')
  const calm = await shot('calm')
  await wait(820)
  assert.ok(!calm.equals(await shot('calm-sailing')))
  assert.deepEqual(errors, [])
  console.log('PASS title animation, pause, reduced motion, jump, crawl, deck windows')
} finally {
  await browser.close()
}
