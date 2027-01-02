/**
 * Screenshots of the running game.
 *   node tools/shot.mjs --port 5201 --q 3 --time day --out /tmp/x  name:x,y,z,yawDeg,pitchDeg ...
 *   A bare name without coordinates is one of the ship's spots: boat, stair, lounge ...
 *   node tools/shot.mjs --port 5201 --out /tmp/x --menu
 *   --go 'name=gym/Fahrrad'  any destination of play/travel.ts; repeatable, e.g. --go a=hall3 --go b=mail
 *   --world name:camX,camY,camZ,targetX,targetY,targetZ   (free camera in world space)
 *   --size 1280x720 · --touch (phone emulation) · --eval "js run before the shots, `t` = window.titanic"
 * Prints draw calls, triangles and median frame time for every view.
 */
import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
const a = process.argv.slice(2), opt = { port: '5188', q: '2', time: 'day', out: '.', size: '1280x720' }, views = [], worlds = [], goes = []
for (let i = 0; i < a.length; i++) {
  if (a[i] === '--menu') opt.menu = 1
  else if (a[i] === '--touch') opt.touch = 1
  else if (a[i] === '--world') worlds.push(a[++i])
  else if (a[i] === '--go') goes.push(a[++i])
  else if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i]
  else views.push(a[i])
}
mkdirSync(opt.out, { recursive: true })
const [w, h] = opt.size.split('x').map(Number)
const browser = await chromium.launch({ channel: process.env.BROWSER || undefined, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
try {
  const page = await (await browser.newContext({ viewport: { width: w, height: h }, hasTouch: !!opt.touch, isMobile: !!opt.touch, deviceScaleFactor: opt.touch ? 2 : 1 })).newPage()
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('[' + m.type() + ']', m.text().slice(0, 1500)) })
  page.on('pageerror', e => console.log('[pageerror]', e.stack?.slice(0, 1200)))
  await page.goto(`http://127.0.0.1:${opt.port}/?q=${opt.q}&time=${opt.time}${opt.menu ? '' : '&play=walk'}`)
  await page.waitForFunction(m => window.titanic?.ready && window.titanic.mode === m, opt.menu ? 'menu' : 'walk', { timeout: 60000 })
  await page.waitForTimeout(1200)
  if (opt.eval) console.log('eval', await page.evaluate(js => new Function('t', js)(window.titanic), opt.eval))
  const snap = async name => {
    await page.waitForTimeout(450)
    const s = await page.evaluate(() => new Promise(r => {
      const g = window.titanic.ctx.renderer, d = []; let l = performance.now()
      const f = t => { d.push(t - l); l = t; if (d.length < 30) requestAnimationFrame(f); else r({ calls: g.info.render.calls, tris: g.info.render.triangles, programs: g.info.programs.length, ms: +d.sort((x, y) => x - y)[15].toFixed(1) }) }
      requestAnimationFrame(f)
    }))
    await page.screenshot({ path: `${opt.out}/${name}.png` })
    console.log(name, JSON.stringify(s))
  }
  if (opt.menu) await snap('menu')
  for (const v of views) {
    if (!v.includes(':')) {
      await page.evaluate(n => { const { player, world } = window.titanic.ctx; player.camera = null; player.place(world.spot(n)) }, v)
      await snap(v)
      continue
    }
    const [name, rest] = v.split(':'), [x, y, z, yaw = 0, pitch = 0] = rest.split(',').map(Number)
    await page.evaluate(p => { const { player } = window.titanic.ctx; player.camera = null; player.place({ x: p.x, y: p.y, z: p.z, yaw: p.yaw * Math.PI / 180 }); player.pitch = p.pitch * Math.PI / 180 }, { x, y, z, yaw, pitch })
    await snap(name)
  }
  for (const g of goes) {
    // name=destination[@x,y,z,yawDeg,pitchDeg] with coordinates relative to the annex origin
    const [name, rest] = g.split('='), [to, at] = (rest ?? name).split('@')
    const ms = await page.evaluate(async ([to, at]) => {
      const t = window.titanic, t0 = performance.now()
      t.ctx.player.camera = null
      await t.arrive(to)
      if (at) { const [x, y, z, yaw = 0, pitch = 0] = at.split(',').map(Number), o = t.ctx.world.annex?.origin ?? [0, 0, 0]; t.ctx.player.place({ x: x + o[0], y: y + o[1], z: z + o[2], yaw: yaw * Math.PI / 180 }); t.ctx.player.pitch = pitch * Math.PI / 180 }
      return Math.round(performance.now() - t0)
    }, [to, at])
    console.log(name, 'built in', ms, 'ms')
    await page.waitForTimeout(500)
    await snap(name)
  }
  for (const v of worlds) {
    const [name, rest] = v.split(':'), n = rest.split(',').map(Number)
    await page.evaluate(n => { window.titanic.ctx.player.camera = c => { c.position.set(n[0], n[1], n[2]); c.up.set(0, 1, 0); c.lookAt(n[3], n[4], n[5]) } }, n)
    await snap(name)
  }
} finally { await browser.close() }
