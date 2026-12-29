import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { nightSave } from '../src/nightSave.ts'
import { startScene } from '../src/nightStarts.ts'

const slot = (id) => {
  const { game, ...view } = startScene(id, 30)
  return nightSave(game, view)
}
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const errors = []
  const url = process.env.URL || 'http://127.0.0.1:4188/'
  async function menu(values) {
    const page = await browser.newPage({
      viewport: { width: 360, height: 740 },
      hasTouch: true,
      isMobile: true,
    })
    page.setDefaultTimeout(12000)
    page.on('pageerror', (e) => errors.push(e.message))
    await page.route('**/atelier.webp', () => {})
    await page.goto(url)
    await page.evaluate((items) => {
      for (const [key, value] of Object.entries(items))
        localStorage.setItem('titanic.1912.' + key, JSON.stringify(value))
    }, values)
    await page.tap('#home [data-action=backup]')
    return page
  }
  const sender = await menu({
    'night.v1': slot('library'),
    'night.pause.v1': slot('boat'),
    'night.scenes.v1': ['boat'],
  })
  const download = sender.waitForEvent('download')
  await sender.tap('#backup-save')
  const buffer = await readFile(await (await download).path())
  assert.equal(JSON.parse(buffer).version, 3)
  await sender.close()
  const local = slot('deck')
  const travels = { first: { name: 'Lea', choices: [1] } }
  const p = await menu({ 'night.v1': local, 'night.scenes.v1': ['library'], travels })
  await p.setInputFiles('#backup-file', { name: 'Nacht.json', mimeType: 'application/json', buffer })
  await p.waitForSelector('#backup-parts:visible')
  const choice = (key) => p.locator('#backup-parts input[value="' + key + '"]')
  assert.ok(!(await choice('night.v1').isChecked()))
  assert.ok(!(await choice('tour').isChecked()))
  await choice('night.pause.v1').uncheck()
  await choice('night.scenes.v1').uncheck()
  assert.ok(await p.isDisabled('#backup-apply'))
  await choice('night.pause.v1').check()
  await choice('night.scenes.v1').check()
  if (process.env.TRANSFER_FRAME)
    await p.locator('#backup-parts').screenshot({ path: process.env.TRANSFER_FRAME })
  await Promise.all([p.waitForEvent('domcontentloaded'), p.tap('#backup-apply')])
  const read = (key) => p.evaluate((k) => JSON.parse(localStorage.getItem('titanic.1912.' + k)), key)
  assert.deepEqual(await read('travels'), travels)
  assert.deepEqual(await read('night.v1'), local)
  assert.deepEqual(await read('night.scenes.v1'), ['library', 'boat'])
  assert.equal((await read('night.pause.v1')).aboard, 0)
  await p.unroute('**/atelier.webp')
  await p.goto(new URL('nacht.html', url).href)
  await p.uncheck('#sound')
  await p.tap('#loadPause')
  await p.waitForSelector('#pause:visible')
  assert.match(await p.innerText('#zone'), /Rettungsboot/i)
  assert.deepEqual(errors, [])
  console.log('Selective mobile transfer, merged scenes and boat resume OK')
} finally {
  await browser.close()
}
