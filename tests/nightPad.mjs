import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist', '--mute-audio'],
})
try {
  const p = await browser.newPage({ viewport: { width: 800, height: 500 } })
  p.setDefaultTimeout(7000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(() => {
    window.controller = {
      index: 1,
      connected: true,
      mapping: 'standard',
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 16 }, () => ({ pressed: false })),
    }
    window.samples = 0
    Object.defineProperty(navigator, 'getGamepads', {
      value: () => {
        window.samples++
        return [null, controller]
      },
    })
  })
  await p.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await p.uncheck('#sound')
  await p.click('#start')
  await p.waitForFunction(() => samples > 2)
  const press = async (i) => {
    const before = await p.evaluate((i) => {
      controller.buttons[i].pressed = true
      return samples
    }, i)
    await p.waitForFunction((n) => samples > n, before)
    await p.evaluate((i) => (controller.buttons[i].pressed = false), i)
  }
  await press(0)
  await p.waitForSelector('#use', { state: 'hidden' })
  await press(2)
  await p.waitForSelector('#lantern[aria-pressed="true"]')
  await press(3)
  await p.waitForSelector('#assist[aria-pressed="true"]')
  await p.evaluate(() => (controller.axes = [0, -0.97, 0.6, -0.7]))
  await p.waitForSelector('#assist[aria-pressed="false"]')
  await p.waitForTimeout(430)
  await press(9)
  await p.waitForSelector('#resume:visible')
  const save = await p.evaluate(() => JSON.parse(localStorage.getItem('titanic.1912.night.pause.v1')))
  assert.ok(save.jacket && save.lantern)
  assert.ok(save.z < 11 && save.yaw < -0.1 && save.pitch > 0)
  await p.evaluate(() => (controller.axes = [0, 0, 0, 0]))
  await press(12)
  await p.waitForSelector('#mapTime:visible')
  const now = Number(await p.inputValue('#mapTime'))
  await press(15)
  assert.equal(Number(await p.inputValue('#mapTime')), now + 5)
  await press(13)
  await p.waitForSelector('#voyageTime:visible')
  const entry = Number(await p.inputValue('#voyageTime'))
  await press(14)
  assert.equal(Number(await p.inputValue('#voyageTime')), entry - 1)
  await press(0)
  assert.equal(await p.getAttribute('#voyagePlay', 'aria-pressed'), 'true')
  await press(9)
  await p.waitForSelector('#pause:visible')
  assert.equal(await p.getAttribute('#voyagePlay', 'aria-pressed'), 'false')
  await p.waitForTimeout(120)
  await press(2)
  await p.waitForSelector('#lantern[aria-pressed="false"]')
  await p.evaluate(() => (controller.connected = false))
  await p.waitForSelector('#resume:visible')
  await p.evaluate(() => {
    controller.connected = true
    controller.buttons[9].pressed = true
    window.dispatchEvent(new Event('gamepadconnected'))
  })
  const sample = await p.evaluate(() => samples)
  await p.waitForFunction((n) => samples > n + 2, sample)
  assert.ok(await p.isVisible('#resume'))
  await p.evaluate(() => (controller.buttons[9].pressed = false))
  await press(1)
  await p.waitForSelector('#pause:visible')
  await p.reload()
  await p.uncheck('#sound')
  await p.click('#shortScenes summary')
  await p.click('#scene-deck')
  await p.waitForFunction(() => samples > 2)
  await press(5)
  await p.waitForSelector('#lens:visible')
  await press(4)
  await p.waitForSelector('#nextSky:visible')
  await press(3)
  await p.waitForSelector('#sighting:text("/ 7")')
  await press(4)
  assert.ok(await p.isHidden('#nextSky'))
  await press(2)
  assert.equal(await p.innerText('#magnify'), '6×')
  await press(0)
  await p.waitForSelector('#morseStart:visible')
  await press(3)
  await p.waitForSelector('#morse:visible')
  for (const key of [0, 0, 0, 2, 2, 2, 0, 0, 0]) {
    await press(key)
    const released = await p.evaluate(() => samples)
    await p.waitForFunction((n) => samples > n, released)
  }
  await p.waitForSelector('#sighting:text("SOS gesendet")', { timeout: 15000 })
  await press(1)
  assert.ok(await p.isHidden('#lens'))
  assert.deepEqual(errors, [])
  console.log(
    'Simulated standard gamepad movement, view, actions, pause, D-pad, reconnect, binoculars and SOS OK',
  )
} finally {
  await browser.close()
}
