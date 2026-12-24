// Finds free places for the small things in src/clutter.ts and writes src/clutterSpots.ts.
// node tests/spots.mjs [room ...]   needs the development server. Run it again after moving furniture.
import { chromium } from 'playwright-core'
import { readFile, writeFile } from 'node:fs/promises'
const url = process.env.APP_URL ?? 'http://127.0.0.1:5188/'
const all =
  'bridge berths steerage wireless purser mail store gym reception writing lounge library smoking veranda paris dining restaurant second third pool bath squash engine boilers'.split(
    ' ',
  )
const ids = process.argv.slice(2).length ? process.argv.slice(2) : all
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: 640, height: 360 } })
page.setDefaultTimeout(110000)
await page.goto(url + '?test')
await page.waitForSelector('#home.sailing')
await page.click('[data-action=tour]:visible')
await page.waitForFunction(() => window.qa)
const found = await page.evaluate(async (ids) => {
  const T = await import('/tests/three.ts'),
    { interior, spot } = await import('/src/rooms.ts'),
    { place } = await import('/src/catalog.ts'),
    { poolHalfWidth, poolHalfLength } = await import('/src/swimmingWater.ts')
  const basin = [poolHalfWidth, poolHalfLength]
  spot(true)
  const { renderer } = qa.world
  const deep = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader: `varying float h;void main(){vec4 p=vec4(position,1.);
#ifdef USE_INSTANCING
p=instanceMatrix*p;
#endif
p=modelMatrix*p;h=p.y;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `varying float h;void main(){gl_FragColor=vec4(h,0.,0.,1.);}`,
  })
  const out = {}
  for (const id of ids) {
    const root = new T.Group(),
      floor = interior(root, place(id), []),
      p = place(id)
    root.updateMatrixWorld(true)
    root.traverse((o) => {
      if (
        o.userData.role ||
        o.isLight ||
        o.isSprite ||
        (o.isInstancedMesh && o.instanceMatrix.usage === T.DynamicDrawUsage) ||
        (o.isMesh && o.material.transparent && o.geometry.type === 'PlaneGeometry')
      )
        o.visible = false
    })
    const scene = new T.Scene()
    scene.overrideMaterial = deep
    scene.background = null
    scene.add(root)
    const step = 0.03,
      reach = new T.Box3().setFromObject(root),
      over = (axis) => Math.min(1900, Math.ceil(Math.max(-reach.min[axis], reach.max[axis]) / step)) * 2,
      W = over('x'),
      H = over('z')
    // The eye hangs at head height. Lamps and beams above do not count.
    const eye = new T.OrthographicCamera(
      (-W * step) / 2,
      (W * step) / 2,
      (H * step) / 2,
      (-H * step) / 2,
      0,
      1.95,
    )
    eye.position.set(0, 1.9, 0)
    eye.rotation.x = -Math.PI / 2
    eye.updateMatrixWorld(true)
    const target = new T.WebGLRenderTarget(W, H, {
      type: T.FloatType,
      minFilter: T.NearestFilter,
      magFilter: T.NearestFilter,
    })
    const before = renderer.getRenderTarget(),
      auto = renderer.autoClear,
      shadows = renderer.shadowMap.enabled
    renderer.autoClear = true
    renderer.shadowMap.enabled = false
    renderer.setRenderTarget(target)
    renderer.setClearColor(0, 0)
    renderer.clear()
    renderer.render(scene, eye)
    const px = new Float32Array(W * H * 4)
    renderer.readRenderTargetPixels(target, 0, 0, W, H, px)
    renderer.setRenderTarget(before)
    renderer.autoClear = auto
    renderer.shadowMap.enabled = shadows
    target.dispose()
    // Row 0 of the picture lies at the greatest z.
    const h = (i, j) =>
      i < 0 || j < 0 || i >= W || j >= H || !px[(j * W + i) * 4 + 3] ? 9 : px[(j * W + i) * 4]
    // Within arm's reach of a visitor, not in a cavity behind the wall.
    const reachable = (x, z, r) => {
      for (let a = 0; a < 6.28; a += 0.52)
        for (const d of [r / 2, r]) if (floor.clear(x + Math.sin(a) * d, z + Math.cos(a) * d)) return true
      return false
    }
    const at = (i, j) => [(i + 0.5 - W / 2) * step, (H / 2 - j - 0.5) * step]
    const flat = (i, j, r, lie) => {
      const y = h(i, j),
        n = Math.ceil(r / step)
      for (let a = -n; a <= n; a++)
        for (let b = -n; b <= n; b++)
          if (a * a + b * b <= n * n && Math.abs(h(i + a, j + b) - y) > lie) return false
      return true
    }
    const wallAt = (i, j) => {
      for (let a = 0; a < 6.28; a += 0.3)
        for (const d of [0.24, 0.34, 0.44])
          if (h(i + Math.round((Math.sin(a) * d) / step), j + Math.round((Math.cos(a) * d) / step)) > 1.5)
            return 1
      return 0
    }
    const tops = [],
      floors = []
    const far = (list, x, z, d) => list.every((q) => Math.hypot(q[0] - x, q[2] - z) > d)
    let seed = 7
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const tries = Array.from({ length: Math.min(900000, W * H) }, () => [
      Math.floor(rnd() * W),
      Math.floor(rnd() * H),
    ])
    const chairs = floor.seats,
      close = (x, z) => chairs.find((s) => Math.hypot(s.x - x, s.z - z) < 0.5)
    for (const r of [0.2, 0.14, 0.09])
      for (const [i, j] of tries) {
        const y = h(i, j)
        if (y < 0.3 || y > 1.35) continue
        const [x, z] = at(i, j)
        const chair = y < 0.64 && close(x, z)
        if (chair?.taken || !reachable(x, z, 1.5) || !far(tops, x, z, r * 2 + 0.05) || !flat(i, j, r, 0.006))
          continue
        tops.push([x, y, z, r, chair ? 1 : 0])
        if (tops.length > (r > 0.1 ? 170 : 230)) break
      }
    for (const [i, j] of tries) {
      const y = h(i, j)
      if (y < -0.02 || y > 0.03) continue
      const [x, z] = at(i, j)
      if (
        (id === 'pool' && Math.abs(x) < basin[0] + 0.3 && Math.abs(z) < basin[1] + 0.3) ||
        !reachable(x, z, 0.8)
      )
        continue
      // Where nobody can step: close beside furniture and along the walls.
      if (floor.clear(x, z) || !far(floors, x, z, 0.9) || !flat(i, j, 0.17, 0.02)) continue
      floors.push([x, 0, z, 0.17, wallAt(i, j)])
      if (floors.length > 90) break
    }
    // Room for a coat stand is rare: look for it separately.
    let stands = 0
    for (const [i, j] of tries) {
      const y = h(i, j)
      if (y < -0.02 || y > 0.03) continue
      const [x, z] = at(i, j)
      if (!wallAt(i, j) || (id === 'pool' && Math.abs(x) < basin[0] + 0.3 && Math.abs(z) < basin[1] + 0.3))
        continue
      if (floor.clear(x, z) || !far(floors, x, z, 0.7) || !flat(i, j, 0.17, 0.02) || !reachable(x, z, 0.8))
        continue
      floors.push([x, 0, z, 0.17, 1])
      if (++stands > 40) break
    }
    const seats = floor.seats
      .filter((s) => !s.taken)
      .map((s) => {
        const i = Math.round(s.x / step + W / 2 - 0.5),
          j = Math.round(H / 2 - 0.5 - s.z / step)
        return [s.x, h(i, j), s.z, s.yaw]
      })
      .filter((s) => s[1] > 0.25 && s[1] < 0.75)
    const round = (list) => list.map((q) => q.map((v) => Math.round(v * 1000) / 1000))
    const used = floor.seats.filter((s) => s.taken).map((s) => [s.x, s.z, s.yaw])
    out[id] = { used: round(used), tops: round(tops), floors: round(floors), seats: round(seats) }
    scene.remove(root)
  }
  return out
}, ids)
await browser.close()
const file = 'src/clutterSpots.json'
let known = {}
try {
  known = JSON.parse(await readFile(file, 'utf8'))
} catch {}
Object.assign(known, found)
await writeFile(
  file,
  '{\n' +
    Object.entries(known)
      .map(([id, v]) => `"${id}":${JSON.stringify(v)}`)
      .join(',\n') +
    '\n}\n',
)
for (const [id, v] of Object.entries(found))
  console.log(
    id,
    'tops',
    v.tops.length,
    v.tops.filter((t) => t[3] >= 0.14).length,
    'floors',
    v.floors.length,
    'seats',
    v.seats.length,
  )
