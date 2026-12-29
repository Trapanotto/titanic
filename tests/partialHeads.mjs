import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 760, height: 400 },
    hasTouch: true,
    isMobile: true,
  })
  page.setDefaultTimeout(60000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (/GL_INVALID|WebGL: INVALID|THREE.WebGLProgram: Shader Error/.test(m.text())) errors.push(m.text())
  })
  // The high preset opts into the additional mobile portraits.
  await page.addInitScript(() =>
    localStorage.setItem('titanic.1912.settings', JSON.stringify({ high: true, adaptive: false })),
  )
  const files = []
  let release
  const held = new Promise((resolve) => (release = resolve))
  await page.route('**/heads/*', (route) => {
    const name = route.request().url().split('/').pop()
    files.push(name)
    if (name === 'light3.bin') return held.then(() => route.continue())
    else if (name === 'skin0.webp' || name === 'relief4.webp') return route.fulfill({ status: 404 })
    else return route.continue()
  })
  await page.goto(new URL('?test&raum=bruecke', process.env.URL || 'http://127.0.0.1:5188/').href)
  await Promise.all([
    page.waitForRequest('**/heads/light3.bin'),
    page.tap('#home.sailing [data-action=motion]'),
  ])
  await page.waitForFunction(() => document.querySelector('#progress').value >= 41, null, { timeout: 10000 })
  assert.ok(files.includes('light3.bin'))
  assert.ok(!files.includes('lashes.webp'))
  const detailed = () =>
    page.evaluate(async () => {
      const { hasLikeness } = await import('/src/likeness.ts')
      const { cast } = await import('/src/cast.ts')
      return cast.map((member, i) => ({ face: member.child ? 6 : member.face, detailed: hasLikeness(i) }))
    })
  const snapshot = await detailed()
  for (const { face, detailed } of snapshot) assert.equal(detailed, ![0, 3, 4].includes(face), 'face ' + face)
  // Release retries as well when the driver took longer than the network timeout.
  release()
  await page.evaluate(async () => {
    const { asset } = await import('/src/assets.ts')
    await asset('heads/light3.bin')
  })
  await page.tap('#home.sailing [data-action=tour]')
  await page.waitForSelector('#minimap:visible')
  assert.deepEqual(await detailed(), snapshot)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
