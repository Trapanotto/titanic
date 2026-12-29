import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist', '--mute-audio'],
})
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
  page.setDefaultTimeout(7500)
  await page.addInitScript(() => {
    window.lines = []
    window.stops = 0
    window.SpeechSynthesisUtterance = class {
      constructor(text) {
        this.text = text
      }
    }
    const voices = [{ localService: false, lang: 'de-DE', name: 'Remote' }]
    const synth = Object.assign(new EventTarget(), {
      getVoices: () => voices,
      cancel: () => window.stops++,
      speak: (line) => window.lines.push([line.voice.name, line.text]),
    })
    Object.defineProperty(window, 'speechSynthesis', { value: synth })
  })
  await page.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await page.tap('#nightMix summary')
  assert.ok(await page.isDisabled('#spokenGoals'))
  await page.evaluate(() => {
    speechSynthesis.getVoices().push({ localService: true, lang: 'de-CH', name: 'Local' })
    speechSynthesis.dispatchEvent(new Event('voiceschanged'))
  })
  await page.check('#spokenGoals')
  await page.check('#sound')
  await page.tap('#start')
  await page.waitForFunction(() => lines.length > 0)
  await page.waitForTimeout(400)
  const heard = await page.evaluate(() => lines)
  assert.equal(heard.length, 1)
  assert.equal(heard[0][0], 'Local')
  assert.match(heard[0][1], /Schwimmweste/)
  await page.keyboard.press('u')
  assert.deepEqual(await page.evaluate(() => lines), [heard[0], heard[0]])
  await page.tap('#repeatGoal')
  assert.deepEqual(await page.evaluate(() => lines.at(-1)), heard[0])
  await page.tap('#use')
  await page.waitForFunction(() => lines.length === 4)
  await page.setViewportSize({ width: 568, height: 320 })
  await page.tap('#repeatGoal')
  await page.waitForTimeout(300)
  const route = await page.evaluate(() => lines)
  assert.equal(route.length, 5)
  assert.match(route[4][1], /Kabinentür.*[0-9]+ Meter/)
  await page.evaluate(() => {
    speechSynthesis.getVoices().pop()
    speechSynthesis.dispatchEvent(new Event('voiceschanged'))
  })
  await page.waitForSelector('#repeatGoal', { state: 'hidden' })
  assert.equal(await page.evaluate(() => stops), 5)
  await page.evaluate(() => {
    speechSynthesis.getVoices().push({ localService: true, lang: 'de-AT', name: 'Replacement' })
    speechSynthesis.dispatchEvent(new Event('voiceschanged'))
  })
  await page.waitForFunction(() => lines.length === 6)
  assert.equal(await page.evaluate(() => lines.at(-1)[0]), 'Replacement')
  await page.keyboard.press('Escape')
  assert.equal(await page.evaluate(() => stops), 6)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.uncheck('#sound')
  await page.tap('#resume')
  await page.waitForSelector('#pause:visible')
  await page.keyboard.press('u')
  assert.ok(await page.isHidden('#repeatGoal'))
  assert.equal(await page.evaluate(() => lines.length), 6)
  await page.reload()
  assert.ok(await page.isChecked('#spokenGoals'))
  assert.ok(await page.isDisabled('#spokenGoals'))
  assert.ok(!(await page.isChecked('#sound')))
  console.log('Local voice selection, deduplication, repeat, pause and mute OK')
} finally {
  await browser.close()
}
