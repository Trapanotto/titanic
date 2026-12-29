import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const p = await browser.newPage({ viewport: { width: 800, height: 480 }, hasTouch: true })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 160))
  })
  p.setDefaultTimeout(8000)
  await p.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await p.check('#followView')
  await p.reload()
  assert.ok(await p.isChecked('#followView'))
  await p.uncheck('#sound')
  await p.tap('#start')
  await p.tap('#use')
  await p.waitForTimeout(400)
  if (process.env.FOLLOW_FRAME) await p.screenshot({ path: process.env.FOLLOW_FRAME })
  await p.tap('#assist')
  await p.waitForSelector('#use:text("Glocke läuten")')
  await p.keyboard.press('c')
  await p.tap('#pause')
  assert.ok(!(await p.isChecked('#followView')))
  assert.deepEqual(errors, [])
  console.log('Follow camera, jacket, assisted walk and switch OK')
} finally {
  await browser.close()
}
