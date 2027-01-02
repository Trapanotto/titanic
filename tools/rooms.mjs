/** Opens doors of the directory and photographs the rooms: node tools/rooms.mjs --out DIR [--q 2] [--port 5188] key[:n] …  where key is a room kind, a title or a room key. Prints build time and triangles. */
import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
import { rooms } from '../src/data/manifest.ts'
const a = process.argv.slice(2), opt = { q: '2', port: '5188', out: '.', time: 'day' }, want = []
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i]; else want.push(a[i])
mkdirSync(opt.out, { recursive: true })
const b = await chromium.launch({ channel: process.env.BROWSER || undefined, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
try {
  const page = await b.newPage({ viewport: { width: 960, height: 600 } })
  page.on('pageerror', e => console.log('[pageerror]', e.stack?.slice(0, 600)))
  page.on('console', m => { if (m.type() === 'error') console.log('[error]', m.text().slice(0, 600)) })
  await page.goto(`http://127.0.0.1:${opt.port}/?q=${opt.q}&time=${opt.time}&play=walk`)
  await page.waitForFunction(() => window.titanic?.ready && window.titanic.mode === 'walk', null, { timeout: 60000 })
  for (const w of want) {
    const [k, n = 0] = w.split(':'), c = rooms.filter(r => r.key === k || r.kind === k || r.title === k)[+n]
    if (!c) { console.log('?', w); continue }
    const s = await page.evaluate(async c => {
      const t = window.titanic, { ctx } = t
      await t.arrive('room/' + c.key)
      const t0 = performance.now(), e = ctx.world.zones.get(ctx.world.annex.id).builder
      e.interacts.find(i => i.id === c.key).on()
      const ms = performance.now() - t0
      await new Promise(r => setTimeout(r, 700))
      ctx.player.physics.move(ctx.player.pos, 0, c.dir * 2.2); ctx.player.pitch = -0.14
      await new Promise(r => setTimeout(r, 400))
      const p = ctx.player.pos
      return { ms: +ms.toFixed(1), tris: ctx.renderer.info.render.triangles, calls: ctx.renderer.info.render.calls, in: +((p.z - c.z) * c.dir).toFixed(2) }
    }, c)
    const f = (c.deck + '-' + c.title).replace(/[^\wäöüÄÖÜß.-]+/g, '_')
    await page.screenshot({ path: `${opt.out}/${f}.png` })
    console.log(f, c.key, JSON.stringify(s))
  }
} finally { await b.close() }
