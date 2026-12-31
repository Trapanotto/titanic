// Exercise the built artifact at the same subpath as GitHub Pages, without QA hooks.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const play = process.argv.includes('--play')
const server = await preview({
  base: '/titanic/',
  preview: { host: '127.0.0.1', port: 0 },
  logLevel: 'error',
})
const url = 'http://127.0.0.1:' + server.httpServer.address().port + '/titanic/'
let browser
try {
  browser = await chromium.launch({
    channel: process.env.BROWSER || undefined,
    args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
  })
  const errors = []
  const fresh = async (mobile) => {
    const p = await browser.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1100, height: 720 },
      hasTouch: mobile,
      isMobile: mobile,
    })
    p.setDefaultTimeout(play ? 120000 : 20000)
    if (!play) {
      // Hold a texture so the early menu must work before the first WebGL frame.
      await p.route('**/atelier.webp', () => {})
      if (mobile)
        await p.addInitScript(() => {
          const position = {
            id: 'wireless',
            key: '0-63',
            tier: 0,
            label: 'Morsetaste',
            x: -0.37,
            z: 0.332,
            yaw: -0.086,
            pitch: -0.698,
          }
          localStorage.setItem(
            'titanic.1912.view',
            JSON.stringify({ ...position, tour: { kind: 'radioDrill', index: 1 } }),
          )
          localStorage.setItem(
            'titanic.1912.missions',
            JSON.stringify({ funk: { index: 1, position }, wache: { done: true } }),
          )
        })
    }
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
    })
    let release
    if (!play && mobile) {
      const wait = new Promise((done) => (release = done))
      await p.route('**/assets/main-*.js', async (route) => {
        await wait
        await route.continue()
      })
    }
    await p.goto(url, { waitUntil: 'domcontentloaded' })
    if (release) {
      try {
        await p.tap('#entryHelp')
        await p.tap('[data-interest=night]')
        assert.equal(await p.getAttribute('#entryPreview a', 'href'), './nacht.html')
        await p.tap('[data-interest=travel]')
        await p.tap('#entryPreview button')
        await p.waitForSelector('#busy:visible')
      } finally {
        release()
      }
    }
    return p
  }
  // These budgets use decoded script size, independent of server compression.
  // A new static import of Three.js or any room mesh should fail the build.
  for (const mobile of [false, true]) {
    const menu = await browser.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1366, height: 768 },
      hasTouch: mobile,
      isMobile: mobile,
    })
    const requests = []
    menu.on('request', (request) => requests.push(new URL(request.url()).pathname))
    await menu.addInitScript(() => {
      Object.defineProperty(navigator, 'hardwareConcurrency', { value: 12 })
      Object.defineProperty(navigator, 'deviceMemory', { value: 8 })
    })
    const scripts = () =>
      menu.evaluate(() =>
        performance
          .getEntriesByType('resource')
          .filter((entry) => entry.name.endsWith('.js'))
          .reduce((sum, entry) => sum + entry.decodedBodySize, 0),
      )
    await menu.goto(url)
    await menu.waitForSelector('#home.sailing')
    const cover = await scripts()
    assert.ok(cover > 0 && cover < 35000, 'Cover scripts: ' + cover)
    await menu.click('#home [data-action=missions]')
    await menu.waitForSelector('#missions')
    const missions = await scripts()
    assert.ok(missions > cover && missions < 350000, 'Mission scripts: ' + missions)
    assert.deepEqual(
      requests.filter((path) => /\.webp$|\.bin$|\.mp3$|\/assets\/voyage-/.test(path)),
      [],
    )
    console.log(mobile ? 'Mobile' : 'Desktop', { cover, missions })
    await menu.close()
  }
  const freshPhone = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  })
  const requested = []
  freshPhone.on('request', (request) => requested.push(new URL(request.url()).pathname))
  await freshPhone.goto(url)
  await freshPhone.tap('#entryHelp')
  await freshPhone.tap('[data-interest=night]')
  await freshPhone.tap('#entryPreview a')
  await freshPhone.waitForSelector('#late:visible')
  assert.ok(!requested.some((path) => /\/assets\/(main|voyage)-/.test(path)))
  const menuBytes = await freshPhone.evaluate(() =>
    performance
      .getEntriesByType('resource')
      .filter((entry) => new URL(entry.name).pathname.endsWith('.js'))
      .reduce((total, entry) => total + entry.decodedBodySize, 0),
  )
  assert.ok(menuBytes > 0 && menuBytes < 180000, 'Night menu JavaScript budget exceeded: ' + menuBytes)
  console.log('Night menu JavaScript before playing:', menuBytes, 'bytes')
  await freshPhone.goto(new URL('bilder.html', url).href)
  await freshPhone.waitForSelector('#loadState[hidden]', { state: 'attached' })
  const pictureBytes = await freshPhone.evaluate(() =>
    performance.getEntriesByType('resource').reduce((total, entry) => total + entry.encodedBodySize, 0),
  )
  assert.ok(
    pictureBytes > 0 && pictureBytes < 230000,
    'Picture walk resource budget exceeded: ' + pictureBytes,
  )
  assert.equal(requested.filter((path) => path.includes('/rundgang/')).length, 1)
  await freshPhone.tap('#stops button:last-child')
  await freshPhone.waitForSelector('#loadState[hidden]', { state: 'attached' })
  assert.equal(await freshPhone.innerText('h1'), 'An der Reling')
  console.log('Picture walk loads one image on entry:', pictureBytes, 'resource bytes')
  await freshPhone.tap('#passOpen')
  assert.ok(!requested.some((path) => path.endsWith('/Titanic-Offline.html')))
  const offlineURL = await freshPhone.locator('#offlineWalk').evaluate((a) => a.href)
  assert.equal(offlineURL, new URL('Titanic-Offline.html', url).href)
  const offlineDownload = freshPhone.waitForEvent('download')
  await freshPhone.tap('#offlineWalk')
  const file = await offlineDownload
  assert.equal(file.suggestedFilename(), 'Titanic-Offline.html')
  const standalone = await readFile(await file.path(), 'utf8')
  assert.ok(standalone.includes('id="localMedia"') && !standalone.includes('type="module"'))
  assert.equal(standalone.match(/data:image\/jpeg;base64,/g)?.length, 5)
  assert.equal(standalone.match(/data:audio\/mpeg;base64,/g)?.length, 5)
  assert.ok(standalone.includes('id="offlineRescue"'))
  await freshPhone.goto(new URL('rettung.html', url).href)
  await freshPhone.waitForSelector('#offlineGame:visible')
  assert.equal(await freshPhone.locator('#offlineGame').evaluate((a) => a.href), offlineURL)
  console.log('Standalone download at GitHub Pages subpath OK')
  await freshPhone.close()
  console.log('Direct mobile night entry skips both tour modules')
  // A cold connection can leave the big tour module outstanding. The guide
  // and the night link must remain usable, and an early tap must be kept.
  const phone = await fresh(true)
  if (play) await phone.tap('#home [data-action=travel]')
  await phone.tap('[data-trip=role-second]')
  await phone.fill('#traveller', 'Mira')
  for (const step of ['issue', 'check', 'choose-1']) await phone.tap('[data-trip=' + step + ']')
  assert.equal(await phone.textContent('#modalTitle'), 'An Bord')
  await phone.tap('dialog .close')
  await phone.tap('#home [data-action=missions]')
  assert.equal(await phone.locator('#missions article').count(), 12)
  await phone.tap('[data-filter=open]')
  if (play) await phone.waitForSelector('#no-missions:visible')
  else {
    assert.equal(await phone.locator('#missions article:visible').count(), 1)
    assert.ok(await phone.isVisible('[data-mission=funk]'))
    await phone.tap('[data-filter=done]')
    assert.ok(await phone.isVisible('[data-mission=wache]'))
  }
  await phone.tap('[data-filter=todo]')
  console.log('Filters OK')
  assert.ok((await phone.isHidden('[data-mission=wache]')) === !play)
  if (play) {
    await phone.tap('[data-mission=funk]')
    await phone.waitForFunction(() =>
      document.querySelector('#meet').textContent.includes('Funkübung öffnen'),
    )
  } else {
    await phone.keyboard.press('Escape')
  }
  const files = await phone.evaluate(() =>
    performance.getEntriesByType('resource').map((r) => new URL(r.name).pathname),
  )
  assert.equal(files.includes('/titanic/mobile/sky.webp'), play)
  assert.ok(!files.some((path) => path.includes('/heads/')))
  if (!play) assert.ok(!files.some((path) => path.includes('/mobile/') || path.includes('/voyage-')))
  assert.ok(!files.includes('/titanic/sky.webp') && !files.includes('/titanic/atelier.webp'))
  if (play) {
    await phone.tap('#meet')
    for (const key of 'MPA') await phone.tap('[data-key=' + key + ']')
    await phone.tap('[data-confirm]')
    assert.equal(await phone.textContent('#modalTitle'), 'Nach Gehör')
    await phone.keyboard.press('Escape')
    await phone.tap('#hud [data-action=back]')
  }
  await phone.tap('#home [data-action=backup]')
  const download = phone.waitForEvent('download')
  await phone.tap('#backup-save')
  const bytes = await readFile(await (await download).path())
  assert.equal(JSON.parse(bytes).data.missions.funk.index, 1)
  const night = new URL(await phone.getAttribute('.night-links a', 'href'), url)
  assert.equal(night.pathname, '/titanic/nacht.html')
  await phone.goto(night.href)
  await phone.waitForSelector('#late:visible')
  assert.equal(await phone.inputValue('#pace'), '10')
  await phone.close()
  console.log('Mobile mission, filtering, textures and backup OK')

  const desktop = await fresh(false)
  await desktop.click('#home [data-action=backup]')
  const upload = (buffer) =>
    desktop.setInputFiles('#backup-file', { name: 'Spiel.json', mimeType: 'application/json', buffer })
  await upload(Buffer.from('{}'))
  await desktop.waitForSelector('#backup-info:not(:empty)')
  assert.ok(await desktop.isHidden('#backup-check'))
  await upload(bytes)
  await desktop.click('#backup-cancel')
  assert.equal(await desktop.evaluate(() => localStorage.getItem('titanic.1912.missions')), null)
  await upload(bytes)
  await Promise.all([desktop.waitForEvent('domcontentloaded'), desktop.click('#backup-apply')])
  await desktop.waitForSelector('#home #continue:visible')
  await desktop.click('#home [data-action=travel]')
  await desktop.click('[data-trip=role-second]')
  assert.equal(await desktop.textContent('#modalTitle'), 'An Bord')
  assert.equal(await desktop.locator('.travel-ticket strong').first().textContent(), 'Mira')
  assert.match(await desktop.textContent('.travel-log'), /Notizbuch/)
  await desktop.click('dialog .close')
  assert.equal(
    await desktop.evaluate(() => JSON.parse(localStorage.getItem('titanic.1912.view')).tour.index),
    1,
  )
  if (play) {
    await desktop.click('#home #continue')
    await desktop.waitForFunction(() =>
      document.querySelector('#meet').textContent.includes('Funkübung öffnen'),
    )
    await desktop.keyboard.press('r')
    await desktop.waitForSelector('#radio-practice')
    assert.equal(await desktop.textContent('#modalTitle'), 'Nach Gehör')
  } else {
    await desktop.click('#home [data-action=missions]')
    await desktop.click('[data-filter=open]')
    await desktop.click('[data-mission=funk]')
    await desktop.waitForSelector('#busy:visible')
  }
  assert.deepEqual(errors, [])
  console.log('Desktop validation, cancellation and resume after transfer OK')
} finally {
  await browser?.close()
  await server.close()
}
