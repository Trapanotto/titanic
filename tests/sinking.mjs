import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

const dir = 'qa-runs/' + (process.argv[2] || 'sinking')
await mkdir(dir, { recursive: true })
const b = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
})
const page = await b.newPage({ viewport: { width: 1440, height: 864 } })
const issues = []
page.on('pageerror', (e) => {
  console.error(String(e))
  issues.push(String(e))
})
page.on('console', (m) => {
  if (m.type() === 'error') {
    console.error(m.text().slice(0, 800))
    issues.push(m.text())
  }
})
try {
  await page.route('**/@vite/client', (route) =>
    route.fulfill({
      contentType: 'application/javascript',
      body: 'export const createHotContext=()=>({accept(){},prune(){},dispose(){}}),updateStyle=()=>{},removeStyle=()=>{},injectQuery=x=>x;',
    }),
  )
  await page.goto((process.env.URL || 'http://127.0.0.1:5188/') + '?test')
  await page.click('[data-action=tour]:visible')
  await page.waitForFunction(() => window.qa)
  await page.evaluate(async () => {
    await qa.go('film')
    qa.world.state.paused = true
  })
  await page.addStyleTag({
    content:
      '#hud,#cinema,#home,#end,#busy,dialog,#fade{display:none!important}body{margin:0}canvas{display:block;position:fixed;inset:0}',
  })
  const times = process.argv.slice(3)
  for (const s of times.length
    ? times
    : [3, 13, 25, 31, 33, 41, 46, 50, 55, 56.2, 57.2, 58, 59, 62, 65, 68]) {
    await page.evaluate((t) => {
      const w = qa.world
      w.state.paused = false
      w.state.filmTime = t
      const current = performance.now()
      w.render(current)
      w.state.filmTime = t
      w.render(current)
      w.state.paused = true
    }, +s)
    await page.waitForTimeout(60)
    await page.screenshot({ path: dir + '/film' + s + '.jpg', quality: 94 })
  }
  await page.evaluate(async () => {
    await qa.go('boat')
  })
  await page.waitForTimeout(700)
  await page.screenshot({ path: dir + '/return.jpg', quality: 91 })
  assert.deepEqual(issues, [])
  console.log('Film frames and return to tour verified')
} finally {
  await b.close()
}
