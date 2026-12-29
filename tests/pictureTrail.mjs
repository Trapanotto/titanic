import assert from 'node:assert/strict'
import { webkit, chromium } from 'playwright-core'
const browser =
  process.env.BROWSER === 'msedge' ? await chromium.launch({ channel: 'msedge' }) : await webkit.launch()
try {
  const p = await browser.newPage({ isMobile: true, hasTouch: true, viewport: { width: 393, height: 852 } })
  p.setDefaultTimeout(5000)
  const images = []
  p.on('request', (r) => {
    if (r.url().includes('/rundgang/')) images.push(r.url())
  })
  await p.goto(new URL('bilder.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await p.tap('#trailOpen')
  await p.tap('#trailChoices button:text("Funkraum")')
  assert.match(await p.innerText('#trailFeedback'), /Teller/)
  assert.equal(images.length, 1)
  for (const title of ['Speisesaal', 'Kommandobrücke', 'Funkraum', 'An der Reling']) {
    await p.tap('#trailChoices button:text("' + title + '")')
    assert.equal(await p.innerText('h1'), title)
    await p.locator('#scene').evaluate((img) => img.decode())
    await p.tap('#trailClose')
    await p.tap('#trailOpen')
    assert.ok((await p.innerText('#trailTitle')).includes(title))
  }
  assert.equal(images.length, 5)
  assert.match(await p.innerText('#trailFeedback'), /zurückgebracht/)
  await p.tap('#trailChoices button')
  assert.match(await p.innerText('#trailTitle'), /Freitreppe/)
  assert.match(await p.innerText('#score'), /^0/)
  console.log('Pencil trail, hint, return, five pictures and replay OK')
} finally {
  await browser.close()
}
