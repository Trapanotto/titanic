import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'

const b = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
try {
  const page = await b.newPage({ viewport: { width: 1280, height: 720 } })
  page.setDefaultTimeout(75000)
  await mkdir('qa-runs', { recursive: true })
  const issues = []
  page.on('pageerror', (e) => issues.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') issues.push(m.text().slice(0, 300))
  })
  const shot = (name) => page.screenshot({ path: 'qa-runs/session-' + name + '.jpg', quality: 93 })
  await page.goto(new URL('?test&raum=promenade', process.env.URL || 'http://127.0.0.1:5188/').href)
  await page.click('#home.sailing [data-action=tour]')
  // The strollers keep their own hours. The reader in the deck chair stays.
  await page.evaluate(() => {
    Object.assign(qa.world.state.view, { x: -12.75, z: -10.6, yaw: -1.57, pitch: -0.2 })
  })
  await page.waitForSelector('#meet:visible')
  await page.keyboard.press('r')
  await page.waitForSelector('#speech:visible')
  const spoken = await page.textContent('#words')
  await page.keyboard.press('j')
  await page.waitForSelector('#logbook p')
  assert.equal(await page.textContent('#logbook p'), spoken)
  await page.keyboard.press('Escape')
  await page.keyboard.press('l')
  await page.click('#access summary')
  for (const key of ['ambience', 'effects', 'vignette']) await page.locator('#' + key).press('ArrowLeft')
  for (const key of ['textSize', 'readingTime']) await page.locator('#' + key).press('ArrowRight')
  await shot('settings')
  await page.click('[data-action=resume]')
  const before = await page.evaluate(async () => {
    await qa.go('hall0')
    const s = qa.world.state
    Object.assign(s.view, { x: -10.42, z: 7.97, yaw: 3.08, pitch: -0.186 })
    return { ...s.view }
  })
  await page.waitForFunction(() => document.getElementById('location').textContent.includes('Ingenieure'))
  await shot('before')
  await page.reload()
  await page.waitForSelector('#home.sailing #continue:visible')
  assert.match(await page.textContent('#continue'), /Ingenieure/)
  await shot('continue')
  await page.click('#continue')
  await page.waitForFunction(() => document.getElementById('location').textContent.includes('Ingenieure'))
  const restored = await page.evaluate(() => {
    const s = qa.world.state
    return {
      view: { ...s.view },
      vignette: s.vignette,
      ambience: s.ambience,
      effects: s.effects,
      text: s.textSize,
      reading: s.readingTime,
    }
  })
  assert.deepEqual(restored, {
    view: before,
    vignette: 0.24,
    ambience: 0.98,
    effects: 0.98,
    text: 1.02,
    reading: 1.02,
  })
  await shot('after')
  assert.deepEqual(issues, [])
  console.log('OK', restored)
} finally {
  await b.close()
}
