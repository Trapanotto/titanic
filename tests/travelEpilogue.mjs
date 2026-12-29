import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 360, height: 740 },
    hasTouch: true,
    isMobile: true,
  })
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  await page.route('**/atelier.webp', () => {})
  await page.addInitScript(() => {
    const key = 'titanic.1912.travels'
    if (!localStorage.getItem(key))
      localStorage.setItem(
        key,
        JSON.stringify(
          Object.fromEntries(
            ['first', 'second', 'third', 'crew'].map((id, i) => [
              id,
              { name: 'Zoë & Mira', choices: [i % 2, 0, 1, 0, 1, 0, Math.floor(i / 2)] },
            ]),
          ),
        ),
      )
  })
  await page.goto(process.env.URL || 'http://127.0.0.1:4188/')
  for (const [i, id] of ['first', 'second', 'third', 'crew'].entries()) {
    if (i === 2) await page.reload()
    await page.tap('#home [data-action=travel]')
    await page.tap('[data-trip=role-' + id + ']')
    const ending = await page.innerText('.travel-ending')
    assert.match(ending, i < 2 ? /Namen weiter/ : /bleibst bei den Wartenden/)
    assert.match(await page.innerText('.travel-log li:last-child'), i < 2 ? /Namen/ : /Wartenden/)
    assert.match(await page.innerText('.travel-keepsake summary'), i % 2 ? /Notizbuch/ : /Familienfoto/)
    await page.tap('.travel-keepsake summary')
    assert.equal(await page.locator('.memory-paper p').count(), 3)
    if (process.env.MEMORY_FRAME)
      await page.locator('.memory-paper').screenshot({ path: process.env.MEMORY_FRAME + id + '.png' })
    const saving = page.waitForEvent('download')
    await page.tap('[data-trip=memories]')
    const file = await saving
    assert.equal(file.suggestedFilename(), 'Titanic-Erinnerungen-' + id + '.txt')
    const text = await readFile(await file.path(), 'utf8')
    assert.ok(text.includes(ending) && text.includes('Zoë & Mira'))
    await page.tap('[data-trip=home]')
  }
  assert.deepEqual(errors, [])
  console.log('All four travel epilogues, diary, reload and text export OK')
} finally {
  await browser.close()
}
