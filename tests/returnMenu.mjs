import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright-core'

// Use the same saved room and mission record for both constrained profiles.
const phone = process.env.BROWSER === 'webkit'
const browser = phone ? await webkit.launch() : await chromium.launch({ channel: 'msedge' })
try {
  const p = await browser.newPage({
    isMobile: phone,
    hasTouch: phone,
    viewport: phone ? { width: 393, height: 852 } : { width: 1366, height: 768 },
  })
  p.setDefaultTimeout(90000)
  const errors = [],
    files = []
  p.on('pageerror', (err) => errors.push(err.message))
  p.on('request', (r) => files.push(new URL(r.url()).pathname))
  await p.addInitScript(() => {
    Object.defineProperty(navigator, 'hardwareConcurrency', { value: 4 })
    localStorage.setItem('titanic.1912.settings', JSON.stringify({ sound: false, rate: 30 }))
    localStorage.setItem(
      'titanic.1912.missions',
      JSON.stringify({
        wache: { done: true },
        post: { done: true },
        invalid: { done: true },
        funk: { done: 'no' },
      }),
    )
    localStorage.setItem(
      'titanic.1912.view',
      JSON.stringify({
        id: 'wireless',
        key: '0-63',
        tier: 0,
        label: 'Morsetaste',
        x: -0.37,
        z: 0.332,
        yaw: -0.086,
        pitch: -0.698,
      }),
    )
  })
  await p.goto(process.env.URL || 'http://127.0.0.1:4188/', { waitUntil: 'networkidle' })
  await p.waitForSelector('#continue:visible')
  assert.equal(await p.textContent('#continue'), 'Fortsetzen · Morsetaste')
  assert.equal(await p.textContent('#mission-count'), '2 / 12')
  const sound = p.locator('#home [data-action=sound]')
  const settings = () => p.evaluate(() => JSON.parse(localStorage.getItem('titanic.1912.settings')))
  assert.equal(await sound.getAttribute('aria-label'), 'Ton einschalten')
  await sound.click()
  assert.deepEqual(await settings(), { sound: true, rate: 30 })
  assert.equal(await sound.getAttribute('aria-label'), 'Ton ausschalten')
  await sound.click()
  assert.deepEqual(await settings(), { sound: false, rate: 30 })
  const full = p.locator('#home [data-action=full]')
  if (phone) {
    await p.evaluate(() =>
      Object.defineProperty(document.documentElement, 'requestFullscreen', { value: undefined }),
    )
    await full.dispatchEvent('click')
    await p.waitForSelector('#status.show')
    assert.match(await p.textContent('#status'), /Vollbild/)
  } else {
    await full.click()
    await p.waitForFunction(() => !!document.fullscreenElement, null, { timeout: 5000 })
    await full.click()
    await p.waitForFunction(() => !document.fullscreenElement)
  }
  assert.ok(!files.some((url) => /assets\/(main|voyage|rockets)-|\.webp$|\.mp3$/.test(url)))
  console.log(
    'menu bytes',
    await p.evaluate(() =>
      performance.getEntriesByType('resource').reduce((sum, e) => sum + e.encodedBodySize, 0),
    ),
  )
  await p.click('#continue')
  await p.waitForSelector('#hud:visible')
  await p.waitForSelector('#fitting.show', { state: 'hidden' })
  await p.waitForFunction(() => !sessionStorage.getItem('titanic.1912.startingWalk'))
  assert.equal(await p.innerText('#location'), 'Marconi-Funkraum')
  assert.ok(!files.some((url) => url.endsWith('.mp3')))
  assert.deepEqual(errors, [])
  console.log('Resumed in the radio room with sound off')
} finally {
  await browser.close()
}
