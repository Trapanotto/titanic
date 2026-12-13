import { rooms } from '../src/manifest.ts'
import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 864 } })
const dir = 'qa-runs/' + (process.argv[2] || 'infirmary')
await mkdir(dir, { recursive: true })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
const move = (x, z, yaw, pitch) =>
  page.evaluate(
    (p) => {
      const state = qa.world.state
      if (!state.floor.clear(p.x, p.z)) throw Error('Blocked ' + JSON.stringify(p))
      Object.assign(state.view, p)
    },
    { x, z, yaw, pitch },
  )
const shot = async (name) => {
  await page.waitForTimeout(340)
  await page.screenshot({ path: dir + '/' + name + '.jpg', quality: 94 })
  console.log(name, await page.evaluate(() => qa.world.state.action?.kind))
}
const action = (kind) => page.waitForFunction((k) => qa.world.state.action?.kind === k, kind, { timeout: 5500 })
try {
  await page.goto((process.env.URL || 'http://127.0.0.1:5188/') + '?test')
  await page.locator('[data-action=tour]:visible').click()
  await page.waitForFunction(() => !!window.qa)
  await page.addStyleTag({ content: '#hud,#cinema{display:none!important}' })

  const names = ['Krankenstation', 'Isolierzimmer', 'Behandlungszimmer', 'Apotheke']
  for (const [i, title] of names.entries()) {
    const c = rooms.find((c) => c.kind === 'hospital' && c.title === title)
    await page.evaluate(async (key) => {
      await qa.go('hall4', key)
    }, c.key)
    const local = async (x, z, yaw, pitch) =>
      move(c.x - x * c.dir, c.z - z * c.dir, yaw + (c.dir === 1 ? Math.PI : 0), pitch)
    await local(0, -0.546, 0, -0.239)
    await page.waitForFunction((key) => qa.world.state.current?.key === key, c.key, { timeout: 5600 })
    await shot(['ward', 'isolation', 'surgery', 'pharmacy'][i])
    await local(
      ...[
        [0.091, -1.744, 0.704, -0.433],
        [0.031, -1.607, -0.695, -0.188],
        [0.113, -1.394, 0.607, -0.481],
        [-0.058, -2.242, 1.139, -0.294],
      ][i],
    )
    await shot('detail' + i)
  }
  assert.deepEqual(errors, [])
} finally {
  console.log(errors)
  await browser.close()
}
