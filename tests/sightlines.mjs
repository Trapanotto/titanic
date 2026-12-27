// Walk the real bearing. Then compare the same openings in both lighting
// conditions. Keep full-size frames for inspection without exact GPU hashes.
import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { walkBearing } from './follow.mjs'

await mkdir('qa-runs', { recursive: true })
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  p.setDefaultTimeout(85000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 300))
  })
  await p.goto(
    new URL('?test&raum=bootsdeck&ziel=rauchzimmer-der-ingenieure', process.env.URL || 'http://127.0.0.1:5188/').href,
  )
  await p.click('#home.sailing [data-action=tour]')
  await p.waitForSelector('#minimap:visible')
  const { path } = await walkBearing(p, 'Rauchzimmer')
  assert.ok(path.includes('boat') && path.includes('hall0'))
  assert.match(await p.textContent('#location'), /Ingenieure/)
  await p.addStyleTag({
    content: '#hud,#status,#tip{visibility:hidden!important}',
  })
  for (const [name, id, x, z, yaw, pitch] of [
    ['inside', 'hall0', -10.42, 7.97, 3.08, -0.186],
    ['threshold', 'hall0', -7, 8.16, Math.PI, -0.12],
    ['window', 'boat', -10.44, 8.2, 0, -0.121],
    ['shadows', 'boat', -7.65, 9.41, 0.28, -0.12],
  ]) {
    const light = []
    for (const night of [false, true]) {
      await p.evaluate(
        async ({ id, x, z, yaw, pitch, night }) => {
          if (id !== qa.world.state.id) await qa.go(id)
          qa.world.state.night = night
          Object.assign(qa.world.state.view, { x, z, yaw, pitch })
          // On a busy computer the lights take their time to change.
          const picture = () => new Promise(requestAnimationFrame)
          await picture()
          await picture()
          while (qa.world.fitting) await picture()
        },
        { id, x, z, yaw, pitch, night },
      )
      await p.waitForTimeout(1000)
      const bytes = await p.screenshot({
        path: 'qa-runs/portal-' + name + (night ? '-night' : '-day') + '.jpg',
        quality: 94,
      })
      light.push(
        await p.evaluate(async (data) => {
          const image = new Image()
          image.src = 'data:image/jpeg;base64,' + data
          await image.decode()
          const c = document.createElement('canvas').getContext('2d')
          c.drawImage(image, 0, 0, 160, 90)
          const pixels = c.getImageData(0, 0, 160, 90).data
          let sum = 0
          for (let i = 0; i < pixels.length; i += 4)
            sum += 0.213 * pixels[i] + 0.715 * pixels[i + 1] + 0.072 * pixels[i + 2]
          return sum / (160 * 90)
        }, bytes.toString('base64')),
      )
    }
    console.log(name, light)
    assert.ok(light[0] > light[1] + 3 && light[1] > 4 && light[0] < 248, name)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
