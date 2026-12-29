import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'msedge',
  args: ['--ignore-gpu-blocklist', '--mute-audio'],
})
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
  p.setDefaultTimeout(8000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(() => {
    window.nodes = {}
    window.pulses = []
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.pulses.push(args[2])
      return start.apply(this, args)
    }
    const source = AudioContext.prototype.createMediaElementSource
    AudioContext.prototype.createMediaElementSource = function (audio) {
      const node = source.call(this, audio)
      const connect = node.connect.bind(node)
      node.connect = (filter) => {
        window.nodes[audio.src.split('/').pop().split('.')[0]] = { filter, audio }
        return connect(filter)
      }
      return node
    }
    const connect = BiquadFilterNode.prototype.connect
    window.pans = new Map()
    BiquadFilterNode.prototype.connect = function (target) {
      window.pans.set(this, target)
      return connect.call(this, target)
    }
  })
  await p.goto(new URL('nacht.html', process.env.URL || 'http://127.0.0.1:4188/').href)
  await p.check('#sound')
  await p.tap('#nightMix summary')
  await p.check('#audioGuide')
  await p.reload()
  assert.ok(await p.isChecked('#stereo'))
  assert.equal(await p.evaluate(() => Object.keys(nodes).length), 0)
  await p.tap('#start')
  await p.waitForSelector('#pause:visible')
  await p.waitForFunction(
    () => nodes.ocean1?.audio.currentTime > 0 && pans.get(nodes.ocean1.filter).pan.value < -0.2,
  )
  assert.ok(await p.evaluate(() => nodes.ocean1.filter.frequency.value < 1500))
  assert.equal(await p.evaluate(() => pulses.length), 0)
  await p.tap('#use')
  await p.waitForSelector('#distance:text("Geradeaus")')
  await p.waitForFunction(() => pulses.includes(0.07))
  await p.keyboard.down('ArrowRight')
  await p.waitForFunction(() => pans.get(nodes.ocean1.filter).pan.value > 0.2)
  await p.waitForSelector('#distance:text("Hinter dir")')
  await p.keyboard.up('ArrowRight')
  await p.waitForFunction(() => pulses.includes(0.22))
  await p.tap('#pause')
  await p.waitForFunction(() => nodes.ocean1.filter.context.state === 'suspended')
  await p.tap('#nightMix summary')
  await p.uncheck('#sound')
  const count = await p.evaluate(() => pulses.length)
  await p.tap('#resume')
  await p.waitForSelector('#distance:text("Hinter dir")')
  await p.waitForTimeout(2150)
  assert.equal(await p.evaluate(() => pulses.length), count)
  await p.tap('#pause')
  await p.check('#sound')
  if (!(await p.isVisible('#stereo'))) await p.tap('#nightMix summary')
  await p.uncheck('#stereo')
  assert.ok(!(await p.isChecked('#audioGuide')))
  await p.tap('#resume')
  await p.waitForFunction(
    () => nodes.ocean1.filter.context.state === 'running' && pans.get(nodes.ocean1.filter).pan.value === 0,
  )
  assert.deepEqual(errors, [])
  console.log('Stereo direction changes with view, room filter, pause and neutral playback OK')
} finally {
  await browser.close()
}
