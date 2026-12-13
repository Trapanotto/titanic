import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const p = await browser.newPage({ viewport: { width: 1440, height: 864 } })
const dir = 'qa-runs/' + (process.argv[2] || 'engine')
await mkdir(dir, { recursive: true })
const errors = []
p.on('pageerror', (e) => errors.push(String(e)))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
const action = (kind) => p.waitForFunction((k) => qa.world.state.action?.kind === k, kind, { timeout: 5200 })
async function move(x, z, yaw, pitch) {
  await p.evaluate(
    (v) => {
      const s = qa.world.state
      if (!s.floor.clear(v.x, v.z)) throw Error('Blocked ' + JSON.stringify(v))
      Object.assign(s.view, v)
    },
    { x, z, yaw, pitch },
  )
}
async function shot(name) {
  await p.waitForTimeout(276)
  await p.screenshot({ path: dir + '/' + name + '.jpg', quality: 94 })
}
try {
  await p.goto((process.env.URL || 'http://127.0.0.1:5188/') + '?test')
  await p.locator('[data-action=tour]:visible').click()
  await p.waitForFunction(() => !!window.qa)
  await p.addStyleTag({ content: '#hud,#cinema{display:none!important}' })
  await p.evaluate(() => qa.go('engine'))
  await shot('entry')
  await move(0.241, 6.254, -1.207, -0.023)
  await shot('instruments')
  await move(0.122, 1.875, -1.545, 0.305)
  await shot('motion')
  const clip = { x: 513, y: 323, width: 429, height: 391 }
  const before = await p.screenshot({ clip })
  await p.waitForTimeout(178)
  const after = await p.screenshot({ clip })
  assert.ok(!before.equals(after), 'the crank must turn below the fixed cylinder')
  await move(0.212, -5.053, Math.PI, 0.36)
  await shot('reverse')
  await move(3.932, -9.445, -1.716, -0.125)
  await shot('crossing')
  await move(-9.712, 5.972, -1.462, 0.22)
  await shot('bank')
  for (const tier of [1, 2, 3, 4]) {
    const l = await p.evaluate((tier) => {
      const l = qa.world.state.floor.ladders.find((x) => x.destination.tier === tier)
      return { x: l.x, z: l.z }
    }, tier)
    await move(l.x, l.z, Math.PI / 2, 0.24)
    await action('ladder')
    await p.keyboard.press('r')
    await p.waitForFunction((n) => qa.world.state.floor.tier === n, tier)
    if (tier === 2 || tier === 4) {
      await move(9.854, 7.155, 1.086, -0.231)
      await shot('level' + tier)
    }
  }
  assert.deepEqual(errors, [])
  console.log('PASS · engine')
} finally {
  if (errors.length) console.error(errors)
  await browser.close()
}
