// Render the bridge staff quarters on the development server and exercise the
// washstand using the same input as in the tour.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright-core'

await mkdir('qa-runs', { recursive: true })
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 864 } })
  p.setDefaultTimeout(85000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 320))
  })
  await p.goto(new URL('?test&raum=kapitaenskajuete', process.env.URL || 'http://127.0.0.1:5188/').href)
  await p.waitForSelector('#home.sailing')
  await p.click('#home [data-action=tour]')
  await p.waitForSelector('#minimap:visible')
  assert.equal(await p.evaluate(() => qa.world.state.current?.title), 'Kapitänskajüte')
  const rooms = [
    'Kapitänskajüte',
    'Schlafzimmer des Kapitäns',
    'Kartenraum',
    'Navigationszimmer',
    'Offiziersmesse',
    'Akkumulatoren',
    'Funkmaschinenraum',
    'Fünfter Offizier',
    'Funkerkabine',
    'Privatbad des Kapitäns',
  ]
  for (const [i, title] of rooms.entries()) {
    await p.evaluate(async (name) => {
      const { rooms } = await import('/src/manifest.ts')
      const c = rooms.find((c) => c.deck === 0 && c.title === name)
      Object.assign(qa.world.state.view, {
        x: c.x,
        z: c.z + c.dir * 0.68,
        yaw: c.dir === 1 ? Math.PI : 0,
        pitch: -0.21,
      })
    }, title)
    await p.waitForFunction((name) => qa.world.state.current?.title === name, title)
    assert.ok(
      await p.evaluate(() => {
        const s = qa.world.state
        return s.floor.clear(s.view.x, s.view.z)
      }),
      title,
    )
    await p.waitForTimeout(430)
    await p.screenshot({ path: 'qa-runs/officers-' + i + '.jpg', quality: 93 })
  }
  await p.evaluate(() => {
    const { current: c, view } = qa.world.state
    Object.assign(view, { x: c.x, z: c.z + 1.57 * c.dir, yaw: (Math.PI / 2) * c.dir, pitch: -0.4 })
  })
  for (const [step, state] of ['aufdrehen', 'zudrehen', 'aufdrehen'].entries()) {
    await p.waitForFunction((text) => qa.world.state.action?.label === 'Wasserhahn ' + text, state, {
      timeout: 5000,
    })
    if (state === 'zudrehen') await p.screenshot({ path: 'qa-runs/officers-water.jpg', quality: 93 })
    if (step < 2) await p.keyboard.press('KeyR')
  }
  assert.deepEqual(errors, [])
  console.log('10 Räume, Kapitänskajüte per Direktlink, Waschtisch an und aus')
} finally {
  await browser.close()
}
