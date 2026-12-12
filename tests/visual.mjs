import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
const browser = await chromium.launch({
  channel: 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 864 } })
const dir = 'qa-runs/' + (process.argv[2] || 'study')
await mkdir(dir, { recursive: true })
page.on('pageerror', console.error)
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') console.error(m.text().slice(-1100))
})
try {
  await page.goto('http://127.0.0.1:5188/?test')
  await page.click('[data-action=tour]:visible')
  await page.waitForFunction(() => !!window.qa)
  await page.addStyleTag({ content: '#hud,#cinema{display:none!important}' })
  for (const shot of process.argv.slice(3).length
    ? process.argv.slice(3)
    : [
        'boat',
        'stairs',
        'orbit',
        'lounge',
        'engine',
        'bridge',
        'fore',
        'promenade',
        'film3',
        'film13',
        'film55',
      ]) {
    await page.evaluate(async (shot) => {
      const { world: w } = qa,
        s = w.state
      const id = shot.startsWith('film') ? 'film' : shot.split('-')[0]
      await qa.go(id)
      s.night = shot.endsWith('night')
      s.time = 3.7
      if (id === 'film') s.filmTime = +shot.slice(4)
      if (shot === 'orbit-side') {
        s.view.yaw = 0.27
        s.view.pitch = 0.087
      }
      if (shot === 'boat-close') {
        Object.assign(s.view, { x: 20, z: 9.42, yaw: -1.8, pitch: 0.04 })
      }
      w.render(performance.now())
      s.paused = true
    }, shot)
    await page.waitForTimeout(120)
    await page.screenshot({ path: dir + '/' + shot + '.jpg', quality: 93 })
  }
} finally {
  await browser.close()
}
