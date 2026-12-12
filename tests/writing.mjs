import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const p = await browser.newPage({ viewport: { width: 1440, height: 864 } })
const dir = 'qa-runs/' + (process.argv[2] || 'writing')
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
  await p.evaluate(() => qa.go('writing'))
  assert.equal(await p.evaluate(() => qa.world.state.id), 'writing', await p.locator('body').innerText())
  await shot('entry')
  await move(0.206, -0.038, 0.815, -0.082)
  await shot('bow')
  await move(-2.85, 0.043, Math.PI / 2, 0.082)
  await p.waitForFunction(() => qa.world.state.reflecting, undefined, { timeout: 5500 })
  await shot('fireplace')
  await move(-2.648, -4.778, 5.76, -0.252)
  await action('sit')
  await p.keyboard.press('r')
  await action('rise')
  await shot('sofa')
  await p.keyboard.press('r')
  await action('sit')
  await move(0.201, -2.291, -1.44, -0.076)
  await shot('study')
  await move(3.9, -2.75, 0, -0.47)
  await action('letter')
  await shot('desk')
  await p.keyboard.press('r')
  const draft = p.locator('#writing-letter')
  await draft.waitFor({ timeout: 5000 })
  assert.equal(await draft.inputValue(), '')
  await draft.fill(
    'Meine Lieben,\n\nüber den Atlantik fällt ein silbernes Licht.\nIm Erker kann ich den Horizont sehen.\n\nIn herzlicher Verbundenheit',
  )
  await shot('letter')
  await p.keyboard.press('End')
  await p.keyboard.type('\n<script>text</script>')
  const first = await draft.inputValue()
  assert.ok(first.includes('<script>text</script>'))
  await p.locator('#paper-done').click()
  await p.locator('dialog[open]').waitFor({ state: 'hidden' })
  await move(3.422, -3.429, -0.546, -0.885)
  await action('letter')
  await shot('paper')
  await p.evaluate(() => qa.go('stairs'))
  await p.evaluate(() => qa.go('writing'))
  await move(3.9, -2.75, 0, -0.47)
  await action('letter')
  await p.keyboard.press('r')
  await draft.waitFor({ timeout: 5000 })
  assert.equal(await draft.inputValue(), first)
  assert.equal(await p.locator('dialog script').count(), 0)
  await p.locator('#paper-reset').click()
  assert.equal(await draft.inputValue(), '')
  await p.locator('#paper-done').click()
  await p.evaluate(() => (qa.world.state.night = true))
  await move(0.206, -0.038, 0.815, -0.082)
  await shot('night')
  assert.deepEqual(errors, [])
  console.log('PASS · writing')
} finally {
  if (errors.length) console.error(errors)
  await browser.close()
}
