import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
await mkdir('qa-runs', { recursive: true })
import { chromium } from 'playwright-core'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist'],
})
const page = await browser.newPage({ viewport: { width: 1200, height: 780 } })
const errors = []
page.on('pageerror', (e) => {
  errors.push(e.message)
  console.log(e.message)
})
page.on('console', (m) => {
  if (m.type() === 'error') console.log(m.text().slice(0, 550))
})
page.setDefaultTimeout(45000)
const shot = async (n) => {
  await page.waitForTimeout(320)
  await page.screenshot({ path: 'qa-runs/p4-' + n + '.jpg' })
  console.log(n, await page.textContent('#zone'), await page.textContent('#objective'))
}
const use = async (n) => {
  await page.waitForSelector('#use:visible')
  await shot(n)
  await page.click('#use')
}
try {
  await page.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await shot('start')
  await page.click('#start')
  await use('cabin')
  await page.click('#assist')
  await use('corridor')
  await page.click('#assist')
  await use('muster')
  await page.click('#assist')
  await use('boat')
  await page.click('#skip')
  await shot('lower')
  await page.waitForSelector('#summary:visible')
  assert.match(await page.textContent('#summary'), /Im Rettungsboot/)
  await shot('end')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.click('#again')
  await page.selectOption('#pace', '30')
  await page.click('#late')
  await use('late')
  await page.click('#pause')
  await page.waitForSelector('#resume:visible')
  assert.match(await page.textContent('#summary'), /Pause/)
  await page.click('#resume')
  await page.click('#assist')
  await use('alarm')
  await page.click('#assist')
  await page.waitForFunction(() => document.querySelector('#zone').textContent === 'Aufgang')
  await shot('stairs')
  await use('deck')
  await page.click('#assist')
  await use('second')
  await page.click('#skip')
  await page.waitForSelector('#skip:text("Zum Epilog")')
  await page.click('#skip')
  await page.waitForSelector('#summary:visible')
  assert.match(await page.textContent('#summary'), /Im Rettungsboot/)
  await page.click('#again')
  await page.click('#late')
  await page.waitForSelector('#skip:visible')
  for (const time of ['02:00', '02:05', '02:08']) {
    await page.click('#skip')
    await page.waitForFunction((t) => document.querySelector('#clock').textContent === t, time)
  }
  assert.equal(await page.textContent('#power'), 'Licht 0 %')
  assert.match(await page.textContent('#water'), /Wasser [1-9]/)
  await shot('flood')
  await page.click('#skip')
  await page.waitForSelector('#summary:visible')
  assert.match(await page.textContent('#summary'), /unter Wasser/)
  assert.deepEqual(errors, [])
} catch (e) {
  await shot('failure')
  console.log(await page.textContent('#error'))
  throw e
} finally {
  await browser.close()
}
