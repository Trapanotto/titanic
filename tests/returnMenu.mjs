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
  const movie = process.argv.includes('--movie')
  const button = movie ? '#home [data-action=movie]' : '#continue'
  if (phone) {
    // Simulate a reload before main.ts has even evaluated.
    const main = '**/assets/main-*.js'
    await p.route(main, () => {})
    const started = p.waitForRequest(main)
    await p.click(button)
    await started
    await p.unroute(main)
    await p.reload()
    await p.waitForSelector('#continue:visible')
    assert.match(await p.innerText('#home [data-action=tour]'), /Sparmodus/)
    files.length = 0
  }
  // The initial textures must not wait for renderer completion.
  let release
  const held = new Promise((resolve) => (release = resolve))
  await p.route('**/assets/voyage-*.js', async (route) => {
    await held
    await route.continue()
  })
  const sky = p.waitForRequest(phone ? '**/mobile/sky.webp' : '**/sky-small.webp', { timeout: 15000 })
  try {
    await p.click(button)
    await sky
  } finally {
    release()
  }
  await p.waitForSelector(movie ? '#cinema:visible' : '#hud:visible')
  await p.waitForSelector('#fitting.show', { state: 'hidden' })
  await p.waitForFunction(() => !sessionStorage.getItem('titanic.1912.startingWalk'))
  if (!movie) assert.equal(await p.innerText('#location'), 'Marconi-Funkraum')
  const textures = files.filter((url) =>
    /\/(atelier|yard|trims|cabinet|backs|cast|coats|portraits)\.webp$/.test(url),
  )
  assert.equal(textures.length, 8)
  assert.equal(new Set(textures).size, 8)
  assert.equal(files.filter((url) => url.endsWith(phone ? '/mobile/sky.webp' : '/sky-small.webp')).length, 1)
  assert.ok(!files.some((url) => url.endsWith('.mp3')))
  assert.deepEqual(errors, [])
  console.log(
    movie ? 'Film with sound off' : 'Resumed in the radio room with sound off',
    '9 unique initial textures',
  )
} finally {
  await browser.close()
}
