import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { apartments, suiteView } from '../src/parlours.ts'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 864 } })
const dir = 'qa-runs/' + (process.argv[2] || 'suites')
await mkdir(dir, { recursive: true })
const errors = []
page.on('pageerror', (e) => {
  console.error(e)
  errors.push(String(e))
})
page.on('console', (m) => {
  if (m.type() === 'error') {
    console.error(m.text())
    errors.push(m.text())
  }
})
const snap = async (name) => {
  await page.waitForTimeout(430)
  await page.screenshot({ path: dir + '/' + name + '.jpg', quality: 93 })
  console.log(
    name,
    await page.evaluate(() => {
      const s = qa.world.state
      return [s.current?.key, s.reflecting, s.floor.clear(s.view.x, s.view.z), s.action?.kind]
    }),
  )
}
const move = async (view) => page.evaluate((v) => Object.assign(qa.world.state.view, v), view)
const check = async (area) =>
  page.waitForFunction((a) => qa.world.state.current?.area === a, area, { timeout: 6000 })
const action = async (kind) =>
  page.waitForFunction((a) => qa.world.state.action?.kind === a, kind, { timeout: 6000 })
try {
  await page.goto((process.env.URL || 'http://127.0.0.1:5188/') + '?test&kabine=B51')
  await page.getByText('B51 betreten').click()
  await page.waitForFunction(() => window.qa?.world.state.current?.area === 'salon')
  await page.addStyleTag({ content: '#hud,#cinema{display:none!important}' })
  const a = apartments(1)
  await page.waitForFunction(() => qa.world.state.reflecting)
  await snap('B51')
  await move(suiteView(a[0], 'spiegel'))
  await snap('mirror')
  await move({ x: 20.91, z: 6.35, yaw: Math.PI, pitch: -0.05 })
  await page.keyboard.down('w')
  await check('gallery')
  await page.keyboard.up('w')
  await move(suiteView(a[0], 'promenade'))
  await snap('gallery')
  await move({ x: 12.815, z: 11.68, yaw: 2.94, pitch: -0.071 })
  await snap('seascape')
  await move({ x: 20.46 + 0.635, z: 12.81, yaw: Math.PI, pitch: -0.141 })
  await action('window')
  await snap('window')
  await page.keyboard.press('r')
  await page.waitForFunction(() => qa.world.state.action?.label === 'Fenster schließen')
  await page.waitForTimeout(712)
  await snap('open')
  const sea = () => page.evaluate(() => qa.audio.samples.waves.gain.value)
  const breeze = await sea()
  await page.keyboard.press('r')
  await page.waitForFunction(() => qa.world.state.action?.label === 'Fenster öffnen')
  await page.waitForTimeout(1324)
  const quiet = await sea()
  console.log('Sound at open and closed window', breeze, quiet)
  assert.ok(breeze > quiet + 0.212)
  await move({ x: 14.56, z: 11.856, yaw: 0.121, pitch: -0.354 })
  await action('sit')
  await page.keyboard.press('r')
  await action('rise')
  await snap('seated')
  await page.keyboard.press('r')
  await page.evaluate(() => (qa.world.state.night = true))
  await move(suiteView(a[0], 'promenade'))
  await snap('evening')
  await page.evaluate(() => (qa.world.state.night = false))
  await move(suiteView(a[1]))
  await check('front')
  await snap('B53')
  await move(suiteView(a[2]))
  await check('rear')
  await snap('B55')
  await move(suiteView(a.find((c) => c.area === 'bath')))
  await check('bath')
  await snap('bath')
  await move({ x: 13.136, z: 8.18, yaw: Math.PI / 2, pitch: -0.221 })
  await action('tap')
  await page.keyboard.press('r')
  await page.waitForFunction(
    () => qa.world.state.reflecting && qa.world.state.action?.label === 'Wasserhahn zudrehen',
  )
  await snap('basin')
  await page.keyboard.press('r')
  await move({ x: 16.892, z: 6.35, yaw: Math.PI / 2, pitch: -0.118 })
  await snap('passage')
  await move({ x: 22.746, z: 2.43, yaw: Math.PI / 2, pitch: -0.106 })
  await snap('corridor')
  await page.keyboard.press('m')
  await page.waitForSelector('dialog[open]')
  const btn = page.locator('[data-keyroom="parlour-52-salon"]')
  await btn.dispatchEvent('click')
  await page.waitForFunction(() => qa.world.state.current?.number === 52)
  await snap('B52')
  await action('light')
  await page.keyboard.press('r')
  await page.waitForFunction(() => qa.world.state.action?.label === 'Deckenlicht einschalten')
  await snap('dim')
  await page.keyboard.press('r')
  await move(suiteView(apartments(-1)[1]))
  await check('front')
  await snap('B54')
  await move(suiteView(apartments(-1)[0], 'promenade'))
  await check('gallery')
  await snap('port')
  const frames = await page.evaluate(async () => {
    const start = performance.now()
    for (let i = 0; i < 52; i++) await new Promise(requestAnimationFrame)
    return Math.round(52000 / (performance.now() - start))
  })
  console.log('Gallery fps', frames)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
