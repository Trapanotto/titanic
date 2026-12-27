import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const p = await browser.newPage({ viewport: { width: 1440, height: 864 } })
const dir = 'qa-runs/' + (process.argv[2] || 'gym')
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
  await p.evaluate(() => qa.go('gym'))
  assert.equal(await p.evaluate(() => qa.world.state.id), 'gym')
  const clicks = await p.evaluate(async () => {
    const { trainingBeat } = await import('/src/gymSound.ts')
    const levels = []
    for (const kind of ['chain', 'slide', 'saddle', 'cam']) {
      const ctx = new OfflineAudioContext(2, 36000, 48000)
      const mix = ctx.createGain()
      mix.connect(ctx.destination)
      trainingBeat({ ctx, mix, effectBus: mix, ambientBus: mix, enabled: true }, kind, 1.54, 1.64, 0.99)
      const audio = await ctx.startRendering()
      levels.push([0, 1].map((ch) => audio.getChannelData(ch).reduce((a, b) => Math.max(a, Math.abs(b)), 0)))
    }
    return levels
  })
  assert.ok(clicks.every(([a, b]) => a > 0.003 && b > 0.003 && a !== b && Math.max(a, b) < 0.5))
  await shot('entry')
  await move(0, 2.98, 0.53, -0.329)
  await shot('rowers')
  await move(0.256, 0.104, -1.482, 0.067)
  await shot('boards')
  await move(0.083, -2.947, -0.779, -0.191)
  await shot('horses')
  await move(0.091, 3.857, -1.884, -0.239)
  await shot('cycles')
  for (const [x, z, yaw, id, nearX, nearZ] of [
    [0.538, 4.162, -Math.PI / 2, 'ride', 1.312, 4.162],
    [0.538, 5.282, -Math.PI / 2, '', 1.312, 5.282],
    [-1.253, 2.096, 0, 'stroke', -1.253, 1.177],
    [-1.253, -2.096, Math.PI, '', -1.253, -1.177],
    [-1.737, 5.573, 0, 'camel', -1.737, 4.539],
    [0.682, -5.679, -Math.PI / 2, 'horse', 1.7, -5.679],
    [0.682, -3.982, -Math.PI / 2, '', 1.7, -3.982],
    [1.256, 1.41, 3.927, '', 1.895, 2.049],
    [2.062, 0.312, 2.8798, '', 1.895, 0.934],
  ]) {
    await move(x, z, yaw, -0.412)
    await p.waitForFunction(
      ([x, z]) => {
        const s = qa.world.state.action?.seat
        return s && Math.hypot(x - s.x, z - s.z) < 0.012
      },
      [nearX, nearZ],
      { timeout: 5600 },
    )
    // Sample on the actual key events so a passing visitor cannot move us
    // between Playwright calls before mounting or after dismounting.
    await p.evaluate(() => {
      window.addEventListener('keydown', () => (window.mount = { ...qa.world.state.view }), {
        capture: true,
        once: true,
      })
    })
    await p.keyboard.press('r')
    await action('rise')
    const chosen = await p.evaluate(() => qa.world.state.view)
    assert.ok(Math.hypot(nearX - chosen.x, nearZ - chosen.z) < 0.012, id)
    if (id) {
      await shot(id)
      const one = await p.screenshot()
      await p.waitForTimeout(320)
      const two = await p.screenshot()
      assert.ok(!one.equals(two), id)
    }
    await p.evaluate(() => {
      window.addEventListener('keydown', () => (window.dismount = { ...qa.world.state.view }), { once: true })
    })
    await p.keyboard.press('r')
    await action('sit')
    const [from, back] = await p.evaluate(() => [window.mount, window.dismount])
    assert.ok(Math.hypot(from.x - back.x, from.z - back.z) < 0.012, JSON.stringify({ x, z, from, back }))
  }
  await p.evaluate(() => (qa.world.state.night = true))
  await move(0.051, 5.479, 0.124, -0.103)
  await shot('night')
  await move(0, 5.479, Math.PI, -0.052)
  await action('passage')
  assert.deepEqual(errors, [])
  console.log('PASS · gym')
} finally {
  if (errors.length) console.error(errors)
  await browser.close()
}
