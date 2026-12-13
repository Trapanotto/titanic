import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const b = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
})
const p = await b.newPage({ viewport: { width: 1600, height: 900 } })
const issues = []
p.on('pageerror', (err) => issues.push(String(err)))
p.on('console', (msg) => {
  if (msg.type() === 'error') issues.push(msg.text())
})
await mkdir('qa-runs', { recursive: true })
try {
  await p.goto(process.env.URL || 'http://127.0.0.1:4188/', { waitUntil: 'networkidle' })
  await p.click('#home [data-action=movie]')
  await p.waitForSelector('#cinema:visible')
  const result = await p.evaluate(async () => {
    const fps = [],
      start = performance.now()
    let n = 0,
      last = start
    while (document.querySelector('#end').hidden && performance.now() - start < 105000) {
      const t = await new Promise((r) => requestAnimationFrame(r))
      n++
      if (t - last >= 1000) {
        fps.push(Math.round((n * 1000) / (t - last)))
        last = t
        n = 0
      }
    }
    return { seconds: (performance.now() - start) / 1000, fps }
  })
  console.log(result)
  assert.ok(result.seconds >= 73 && result.seconds < 104)
  await p.click('#end [data-action=tour]')
  await p.waitForSelector('#hud:visible')
  await p.keyboard.press('m')
  await p.click('[data-deck="1"]')
  await p.click('[data-place="stairs"]')
  await p.waitForFunction(() => document.querySelector('#location').textContent === 'Große Freitreppe')
  await p.waitForTimeout(700)
  await p.screenshot({ path: 'qa-runs/production.jpg', quality: 93 })
  if (await p.evaluate(() => !!document.pointerLockElement)) {
    await p.keyboard.press('Escape')
    await p.waitForFunction(() => !document.pointerLockElement)
  }
  await p.keyboard.press('Escape')
  await p.waitForSelector('#home:visible')
  assert.deepEqual(issues, [])
  console.log('PASS')
} finally {
  await b.close()
}
