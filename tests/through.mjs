import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const page = await browser.newPage({ viewport: { width: 1120, height: 700 } })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
async function walk(query) {
  await page.keyboard.press('m')
  if (query) {
    await page.fill('#finder', query)
    await page.locator('#found [data-walk]').first().click()
  } else await page.click('[data-seek="0"]')
  await page.waitForFunction(
    () =>
      document.querySelector('#range').textContent.includes(' · ') && !document.querySelector('#guide').hidden,
  )
  // Read only the displayed bearing. Hold forward across automatic
  // transitions, changing yaw but never assigning a position or scene.
  const result = await page.evaluate(async () => {
    const s = qa.world.state,
      path = []
    const frame = () => new Promise(requestAnimationFrame)
    const stop = performance.now() + 44000
    const status = document.querySelector('#status')
    const arrow = document.querySelector('#bearing')
    const label = document.querySelector('#range')
    const start = performance.now()
    let arrived = false,
      stuck = 0
    s.keys.add('KeyW')
    s.keys.add('ShiftLeft')
    try {
      while (performance.now() < stop) {
        const position = s.id + (s.current ? '/' + s.current.key : '')
        if (path.at(-1) !== position) path.push(position)
        if (status.textContent.startsWith('Angekommen')) {
          arrived = true
          break
        }
        if (document.querySelector('#guide').hidden) break
        const before = { ...s.view }
        const turn = Number(arrow.style.transform.split('(')[1].split('rad')[0])
        s.view.yaw -= turn
        await frame()
        stuck = Math.hypot(s.view.x - before.x, s.view.z - before.z) < 0.002 ? stuck + 1 : 0
        if (stuck > 65) break
      }
    } finally {
      s.keys.clear()
    }
    return {
      arrived,
      path,
      view: s.view,
      seconds: (performance.now() - start) / 1000,
      guide: label.textContent,
    }
  })
  console.log(query || 'Marked location', result)
  assert.ok(result.arrived)
  return result
}
try {
  await page.goto((process.env.URL || 'http://127.0.0.1:5188/') + '?test&kabine=B51&blick=promenade')
  await page.getByText('B51 betreten').click()
  await page.waitForFunction(() => window.qa?.world.state.current?.area === 'gallery')
  await page.keyboard.press('m')
  await page.click('[data-action="pin"]')
  const c = await walk('C62')
  assert.ok(c.path.includes('hall2') && c.path.includes('hall3'))
  const b = await walk()
  assert.match(b.path.at(-1), /gallery/)
  const a = await walk('Gymnastikraum')
  assert.ok(a.path.includes('hall1') && a.path.includes('hall0') && a.path.includes('gym'))
  const p = await walk('B53')
  assert.match(p.path.at(-1), /front/)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
