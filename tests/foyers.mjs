import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
const server = await createServer({
  cacheDir: 'node_modules/.vite-foyer',
  server: { host: '127.0.0.1', port: 5193, strictPort: true, watch: null },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 864 } })
const errors = []
page.on('pageerror', (e) => {
  console.log(String(e))
  errors.push(String(e))
})
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
await mkdir('qa-runs/foyer', { recursive: true })
async function snap(name) {
  await page.waitForTimeout(210)
  await page.screenshot({ path: 'qa-runs/foyer/' + name + '.jpg', quality: 92 })
}
try {
  await page.goto('http://127.0.0.1:5193/?treppe=A&test')
  await page.getByText('Freitreppe · A-Deck').click()
  await page.waitForFunction(() => window.qa?.world.state.id === 'stairs')
  const angle = async (tier, x, z, yaw = 0, pitch = 0) =>
    page.evaluate(
      ({ tier, x, z, yaw, pitch }) => {
        const s = qa.world.state
        s.floor = s.floor.well.get(tier)
        if (!s.floor.clear(x, z)) throw Error('blocked ' + [x, z, tier])
        Object.assign(s.view, { x, z, yaw, pitch })
      },
      { tier, x, z, yaw, pitch },
    )
  await snap('clock')
  await angle(0, -0.8, 3.23, -0.384, -0.079)
  await snap('lamp')
  await angle(-1, 0, 5.9, 0, -0.417)
  await snap('top')
  await angle(-1, 5.731, -3.47, 1.82, -0.39)
  await snap('gallery')
  await angle(0, 0, 4.4, 1.48, -0.117)
  await snap('bank')
  await angle(0, -4.85, 4.3, Math.PI / 2, -0.031)
  await page.waitForFunction(() => qa.world.state.action?.kind === 'lift')
  await snap('gate')
  await page.keyboard.press('r')
  await snap('call')
  await page.click('[data-lift="4"]')
  await page.waitForFunction(() => qa.world.state.climbing)
  await page.waitForFunction(() => qa.world.state.view.x < -7.08 && qa.world.state.view.yaw < -1.44)
  await snap('inlift')
  await page.waitForFunction(() => !qa.world.state.climbing)
  assert.equal(await page.evaluate(() => qa.world.state.floor.tier), 3)
  await snap('arrival')
  for (const [n, q] of Object.entries({
    B: [1, 0, 5.9, 0, -0.145],
    C: [2, 0, 5.9, 0, -0.09],
    D: [3, 0, 5.95, 0, -0.078],
    E: [4, 0, 5.98, 0, -0.18],
    F: [5, 0, 5.95, 0, -0.08],
    lower: [14, -0.9, -3.92, Math.PI, -0.26],
    toReception: [3, 0.69, 1.98, -2.705, -0.108],
    upper: [11, 1, -4.22, Math.PI, -0.08],
    last: [4, 3.54, 2, 0, -0.724],
    salon: [5, 1.53, -3.69, Math.PI, -0.216],
  })) {
    await angle(...q)
    await snap(n)
  }
  assert.deepEqual(errors, [])
  console.log('7 floors, lift and landings verified')
} finally {
  await browser.close()
  await server.close()
}
