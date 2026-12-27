import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 780, height: 420 },
    hasTouch: true,
    isMobile: true,
  })
  page.setDefaultTimeout(60000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(new URL('?test&weg=baeder', process.env.URL || 'http://127.0.0.1:5188/').href)
  await page.getByText('Bäderrunde starten').tap()
  const step = (n) =>
    page.waitForFunction((i) => document.querySelector('#routeName').textContent.startsWith(i + '/4'), n)
  await step(1)
  await page.tap('#meet')
  await page.waitForFunction(() => qa.world.state.action?.target === 'close', null, { timeout: 4000 })
  await step(1)
  await page.tap('#meet')
  await step(2)
  await page.reload()
  await page.tap('#home.sailing #continue')
  await step(2)
  const walk = await page.evaluate(async () => {
    const s = qa.world.state
    const steps = new Set(),
      rooms = new Set()
    const text = (id) => document.getElementById(id).textContent
    const end = performance.now() + 90000
    try {
      s.keys.add('ShiftLeft')
      while (performance.now() < end) {
        await new Promise(requestAnimationFrame)
        steps.add(text('routeName'))
        rooms.add(s.id)
        if (text('routeName').startsWith('4/4') && s.action?.kind === 'pool') break
        const turn = Number(document.querySelector('#bearing').style.transform.split('(')[1].split('rad')[0])
        s.view.yaw -= turn
        if (text('stage') === 'Zum Becken drehen') s.keys.delete('KeyW')
        else s.keys.add('KeyW')
      }
      return { steps: [...steps], rooms: [...rooms], action: s.action?.kind, p: s.view, stage: text('stage') }
    } finally {
      s.keys.clear()
    }
  })
  console.log(walk)
  assert.deepEqual(walk.rooms, ['bath', 'stairs', 'pool'])
  assert.deepEqual(walk.steps, ['2/4 · Dampfbad', '3/4 · Dusche 2', '4/4 · Schwimmbecken'])
  assert.equal(walk.action, 'pool')
  assert.ok(walk.p.z > 4, 'the nearest entry is just outside the shower')
  await page.tap('#meet')
  await page.waitForFunction(() => qa.world.state.action?.target === 'pool', null, { timeout: 4000 })
  await step(4)
  await page.keyboard.press('r')
  await page.waitForFunction(
    () => document.getElementById('status').textContent.includes('Bäderrunde beendet'),
    null,
    { timeout: 4000 },
  )
  await page.keyboard.press('m')
  await page.tap('[data-action=bath-round]')
  await step(1)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
