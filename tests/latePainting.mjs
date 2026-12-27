import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 540 } })
  page.setDefaultTimeout(60000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (/WebGL: INVALID|GL_INVALID|THREE.WebGLRenderer: Texture/.test(m.text())) errors.push(m.text())
  })
  let held
  await page.route('**/bangor.jpg', (route) => {
    held = route
  })
  await page.route('**/emigrant.jpg', (route) => route.fulfill({ status: 404 }))
  await page.goto(new URL('?test&treppe=A', process.env.URL || 'http://127.0.0.1:5188/').href)
  await page.click('#home.sailing [data-action=tour]')
  await page.waitForSelector('#minimap:visible')
  assert.ok(held)
  const snapshot = () =>
    page.evaluate(async () => {
      const { landingPictures } = await import('/src/foyer.ts')
      const maps = await landingPictures()
      return maps.map((map) => map.image.width)
    })
  assert.deepEqual(await snapshot(), [4, 1200, 4, 1200])
  await held.continue()
  await page.waitForFunction(
    async () => {
      const { landingPictures } = await import('/src/foyer.ts')
      return (await landingPictures())[0].image.width === 1920
    },
    null,
    { timeout: 5000 },
  )
  assert.deepEqual(await snapshot(), [1920, 1200, 4, 1200])
  await page.evaluate(async () => {
    const { landingPictures } = await import('/src/foyer.ts')
    for (const map of await landingPictures()) qa.world.renderer.initTexture(map)
    await new Promise(requestAnimationFrame)
  })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
