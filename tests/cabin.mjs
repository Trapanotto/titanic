import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { rooms, code } from '../src/manifest.ts'
import { roomSide } from '../src/fitout.ts'
import { mkdir } from 'node:fs/promises'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 864 } })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
const action = (k) => page.waitForFunction((k) => qa.world.state.action?.kind === k, k, { timeout: 6000 })
const snap = async (name) => {
  await page.waitForTimeout(930)
  await page.screenshot({ path: 'qa-runs/cabin/' + name + '.jpg', quality: 93 })
}
try {
  await mkdir('qa-runs/cabin', { recursive: true })
  await page.goto((process.env.URL || 'http://127.0.0.1:5188/') + '?test&kabine=C41&blick=spiegel')
  await page.getByText('C41 betreten').click()
  await page.waitForFunction(() => window.qa?.world.state.reflecting)
  await action('tap')
  await page.keyboard.press('r')
  await page.waitForFunction(() => qa.world.state.action?.label === 'Wasserhahn zudrehen')
  await snap('mirror')
  await page.keyboard.press('r')
  await page.waitForFunction(() => qa.world.state.action?.label === 'Wasserhahn aufdrehen')
  const frames = await page.evaluate(async () => {
    const start = performance.now()
    for (let i = 0; i < 50; i++) await new Promise(requestAnimationFrame)
    return Math.round(50000 / (performance.now() - start))
  })
  console.log('Mirror fps', frames)
  await page.evaluate(() => {
    qa.world.state.view.yaw = 0
    qa.world.state.high = false
    qa.world.resize()
  })
  await page.waitForFunction(() => !qa.world.state.reflecting)
  await action('light')
  await page.keyboard.press('r')
  await page.evaluate(() => {
    qa.world.state.view.yaw = Math.PI / 2
  })
  await page.waitForFunction(() => qa.world.state.reflecting)
  await snap('lights-out')
  await page.evaluate(() => {
    qa.world.state.high = true
    qa.world.resize()
  })
  await page.evaluate(() => {
    const { current: c, view } = qa.world.state
    Object.assign(view, { x: c.x, z: c.z + c.dir * 2.15, yaw: c.dir === 1 ? Math.PI : 0, pitch: -0.38 })
  })
  await action('keepsake')
  await page.keyboard.press('r')
  await page.click('.ship-story details:last-child summary')
  assert.match(await page.textContent('.ship-story details:last-child'), /Brief aus C41/)
  await snap('letter')
  await page.keyboard.press('Escape')
  for (const id of ['C45', 'C40']) {
    const room = rooms.find((c) => code(c) === id)
    const side = roomSide(room) * room.dir * (id === 'C45' ? 1 : -1)
    await page.evaluate(
      async ({ room, side }) => {
        await qa.go('hall3', room.key)
        Object.assign(qa.world.state.view, {
          x: room.x + side * 0.31,
          z: room.z + room.dir * 1.661,
          yaw: (side * Math.PI) / 2 + room.dir * side * 0.49,
          pitch: -0.21,
        })
      },
      { room, side },
    )
    await action('berth')
    await snap(id + '-before')
    await page.keyboard.press('r')
    await snap(id + '-after')
    await action('berth')
    await page.keyboard.press('r')
  }
  await page.evaluate(async () => {
    await qa.go('boat')
    const s = qa.world.state
    const a = s.floor.seats[0]
    Object.assign(s.view, { x: a.x, z: a.z - 1.63, yaw: Math.PI, pitch: -0.36 })
  })
  await action('sit')
  await page.keyboard.press('r')
  await action('rise')
  await snap('chair')
  await page.keyboard.press('r')
  await action('sit')
  assert.deepEqual(errors, [])
  console.log('PASS · mirror, tap, light, pullman, sofa, chair')
} finally {
  console.log(errors)
  await browser.close()
}
