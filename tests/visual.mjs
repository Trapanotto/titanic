import { rooms, code } from '../src/manifest.ts'
import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
const browser = await chromium.launch({
  channel: 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 864 } })
page.setDefaultTimeout(85000)
const dir = 'qa-runs/' + (process.argv[2] || 'study')
await mkdir(dir, { recursive: true })
page.on('pageerror', console.error)
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') console.error(m.text().slice(-1100))
})
try {
  await page.goto((process.env.URL || 'http://127.0.0.1:5188/') + '?test')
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
    if (shot.startsWith('hall3-suite'))
      await page.evaluate(
        (c) => (qa.room = c),
        rooms.find((c) => c.deck === 3 && code(c) === 'C41'),
      )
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
      if (shot.startsWith('hall3-suite')) {
        const room = window.qa.room
        Object.assign(s.view, {
          x: room.x,
          z: room.z + 0.47 * room.dir,
          yaw: room.dir === 1 ? Math.PI : 0,
          pitch: -0.21,
        })
        if (shot.endsWith('wash'))
          Object.assign(s.view, { z: room.z + 0.83 * room.dir, yaw: (-room.dir * Math.PI) / 2, pitch: -0.27 })
      }
      if (shot === 'boat-lady') Object.assign(s.view, { x: 4.24, z: 12.44, yaw: -1.98, pitch: -0.16 })
      if (shot === 'boat-people') Object.assign(s.view, { x: 6.68, z: 11.93, yaw: 1.9, pitch: -0.15 })
      if (shot === 'boat-portrait') Object.assign(s.view, { x: 5.67, z: 12.65, yaw: 1.04, pitch: -0.125 })
      if (shot === 'hall3-cross') Object.assign(s.view, { x: 33.67, z: -1.27, yaw: 1.57, pitch: -0.21 })
      if (shot === 'boat-close') {
        Object.assign(s.view, { x: 20, z: 9.42, yaw: -1.8, pitch: 0.04 })
      }
      w.render(performance.now())
      if (shot.startsWith('hall3-suite') || shot.startsWith('boat-')) {
        for (let i = 0; i < 5; i++) w.render(performance.now() + 110 * (i + 1))
      }
      s.paused = true
    }, shot)
    await page.waitForTimeout(120)
    await page.screenshot({ path: dir + '/' + shot + '.jpg', quality: 93 })
  }
} finally {
  await browser.close()
}
