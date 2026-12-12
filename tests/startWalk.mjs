import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { walkBearing } from './follow.mjs'

const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--disable-background-timer-throttling'],
})
const p = await browser.newPage({ viewport: { width: 1280, height: 720 } })
const errors = []
p.on('pageerror', (e) => errors.push(String(e)))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
try {
  for (const [params, title, target] of [
    ['treppe=D&blick=empfang&ziel=speisesaal', 'Große Freitreppe', 'Speisesaal der ersten Klasse'],
    ['raum=schwimmbad&ziel=Umkleide13', 'Schwimmbad', 'Umkleide 13'],
    ['kabine=C41&blick=spiegel&ziel=B51', 'C41', 'B51'],
    ['raum=bad&blick=kuehlraum&ziel=speisesaal', 'Kühlraum', 'Speisesaal der ersten Klasse'],
  ]) {
    await p.goto((process.env.URL || 'http://127.0.0.1:5188/') + '?test&' + params)
    await p.click('#home [data-action=tour]')
    await p.waitForFunction(
      ([title, target]) =>
        document.querySelector('#location').textContent.startsWith(title) &&
        !document.querySelector('#guide').hidden &&
        document.querySelector('#range').textContent.includes(target),
      [title, target],
    )
  }
  const result = await walkBearing(p, 'Kühlraum bis Speisesaal')
  assert.deepEqual(result.path, [
    'bath',
    'stairs/5',
    'stairs/4',
    'stairs/15',
    'stairs/3',
    'reception',
    'dining',
  ])
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
