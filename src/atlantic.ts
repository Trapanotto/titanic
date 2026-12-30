import * as T from 'three'
import { onPhone } from './assets.ts'
import { daylight } from './stableShadow.ts'
import { oceanGrid } from './oceanGrid.ts'
import { bowSpray } from './oceanSpray.ts'
import { boardedDusk, functions, skyShader, displacement, shading } from './waterView.ts'
export { oceanY } from './waterView.ts'
import { floodFunctions, floodShader } from './flood.ts'
import { fadeAt, filmFrame } from './sequence.ts'
import { filmTone } from './lens.ts'
import { distress } from './rockets.ts'
import { toWorld, waterline } from './whitewater.ts'
import { funnels, steamPipes } from './hull.ts'
import { berg as ice, freezeNow, iceMaterial, iceShore } from './iceberg.ts'
import { Water } from 'three/addons/objects/Water.js'
import { half, rng, pi, clamp, dayglass } from './craft.ts'
function ripples() {
  const n = 256,
    data = new Uint8Array(n * n * 4),
    rand = rng(17)
  // Integer frequencies repeat after n samples. Cache one period per wave
  // instead of recomputing its cosine and length at every texel.
  const waves = Array.from({ length: 30 }, () => {
    const a = 1 + Math.floor(52 * rand()),
      b = Math.round(39 * rand() - 19),
      phase = rand() * pi * 2,
      length = Math.hypot(a, b)
    const slope = new Float64Array(n)
    for (let i = 0; i < n; i++) slope[i] = Math.cos((i * 2 * pi) / n + phase) / length
    return { a, b, slope }
  })
  for (let v = 0; v < n; v++)
    for (let u = 0; u < n; u++) {
      let x = 0,
        z = 0
      for (const { a, b, slope } of waves) {
        const d = slope[(u * a + v * b) & (n - 1)]
        x += a * d
        z += b * d
      }
      const at = (v * n + u) * 4
      data[at] = clamp(128 + 7 * x, 0, 255)
      data[at + 1] = clamp(128 + 10 * z, 0, 255)
    }
  // Wrapped Worley cell walls in A make the wake filamentary at short range.
  // R/G remain the paired slope field. B also feeds the contact foam in the film.
  // Cells of one size would show as a net of scales. Three sizes of them are bent
  // by broad noise, take turns, and their walls break off here and there.
  const walls = (count: number) => {
    const spots = Float64Array.from({ length: 2 * count * count }, () => rand())
    // The displacement and its one-cell neighbourhood stay within one wrap.
    const wrap = (i: number) => (i < 0 ? i + count : i < count ? i : i - count)
    return (x: number, y: number) => {
      const u = x * count,
        v = y * count,
        i = Math.floor(u),
        j = Math.floor(v)
      let closest = 9,
        next = 9
      for (let b = j - 1; b <= j + 1; b++) {
        const row = wrap(b) * count
        for (let a = i - 1; a <= i + 1; a++) {
          const offset = 2 * (row + wrap(a))
          const d = (a + spots[offset] - u) ** 2 + (b + spots[offset + 1] - v) ** 2
          if (d < closest) {
            next = closest
            closest = d
          } else if (d < next) next = d
        }
      }
      return Math.sqrt(next) - Math.sqrt(closest)
    }
  }
  const lattice = (count: number) => {
    const knots = Float64Array.from({ length: count * count }, () => rand())
    // Each row and column uses the same interpolation weights.
    const axis = Array.from({ length: n }, (_, index) => {
      const u = (index / n) * count
      const i = Math.floor(u)
      return { i, next: (i + 1) % count, weight: (u - i) ** 2 * (3 - 2 * (u - i)) }
    })
    return (x: number, y: number) => {
      const { i, next, weight: p } = axis[x]
      const row = axis[y]
      const a = row.i * count,
        b = row.next * count,
        q = row.weight
      const low = knots[a + i] + (knots[a + next] - knots[a + i]) * p,
        high = knots[b + i] + (knots[b + next] - knots[b + i]) * p
      return low + (high - low) * q
    }
  }
  const [large, middling, small] = [9, 21, 47].map(walls)
  const [bendX, bendY, fineX, fineY, turns, breaks, grit] = [5, 5, 17, 17, 7, 26, 80].map(lattice)
  const veil = new Float32Array(n * n)
  const wall = (gap: number, thin: number) => Math.exp(-thin * gap)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const s = i / n,
        r = j / n
      const x = s + 0.13 * (bendX(i, j) - 0.5) + 0.035 * (fineX(i, j) - 0.5),
        y = r + 0.13 * (bendY(i, j) - 0.5) + 0.035 * (fineY(i, j) - 0.5)
      const turn = turns(i, j)
      const net =
        (turn > 0.25 ? wall(large(x, y), 7) * clamp((turn - 0.25) * 3) * 0.9 : 0) +
        wall(middling(x, y), 5) * clamp(1.4 - Math.abs(turn - 0.5) * 3.4) +
        (turn < 0.75 ? wall(small(x, y), 3.6) * clamp((0.75 - turn) * 3) * 0.85 : 0)
      const rim = clamp(net * (0.25 + 1.15 * breaks(i, j)) + 0.42 * (grit(i, j) - 0.42))
      veil[i + j * n] = rim + 1e-4 * rand()
    }
  // Keep the share of dense and open water that the foam elsewhere counts on.
  const order = Uint32Array.from(veil.keys()).sort((a, b) => veil[a] - veil[b])
  order.forEach((at, rank) => {
    const rim = (rank / order.length) ** 3
    data[at * 4 + 2] = Math.round(219 + rim * 35)
    data[at * 4 + 3] = Math.round(33 + rim * 184 + rand() * 37)
  })
  const t = new T.DataTexture(data, n, n)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.magFilter = T.LinearFilter
  t.minFilter = T.LinearMipmapLinearFilter
  t.generateMipmaps = t.needsUpdate = true
  return t
}
export function atmosphere(scene: T.Scene, panorama: T.Texture, lazy = false) {
  const shared = {
    twilight: { value: 0 },
    marine: { value: panorama },
    solar: { value: daylight },
    night: { value: 0 },
    haze: { value: 0 },
  }
  dayglass.uniforms.twilight = shared.twilight
  const sky = new T.Mesh(
    new T.SphereGeometry(3200, 48, 32),
    new T.ShaderMaterial({
      uniforms: { ...shared, t: { value: 0 } },
      vertexShader:
        'varying vec3 ray; void main(){ray=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}',
      fragmentShader: skyShader,
      depthWrite: false,
      side: T.BackSide,
    }),
  )
  sky.frustumCulled = false
  sky.renderOrder = -10
  // A phone shows the sea on a few centimetres of glass.
  const compact = onPhone()
  const fine = compact ? 0.5 : 1
  const sea = new Water(new T.BufferGeometry(), {
    textureWidth: 1280 * fine,
    textureHeight: 768 * fine,
    waterNormals: ripples(),
    fog: true,
    sunDirection: daylight,
  })
  const mat = sea.material,
    u = mat.uniforms
  Object.assign(u, shared, {
    hullReflection: { value: 1 },
    wake: { value: 1 },
    flood: { value: 0 },
    pale: filmTone.pale,
    iceFoot: { value: iceShore() },
    iceAt: { value: new T.Vector3() },
    swell: { value: new T.Vector3() },
    bowPose: { value: Array.from({ length: 5 }, () => new T.Vector4()) },
    sternPose: { value: Array.from({ length: 5 }, () => new T.Vector4()) },
  })
  mat.vertexShader = mat.vertexShader
    .replace('void main()', displacement + '\nvoid main()')
    .replace('worldPosition = mirrorCoord.xyzw;', 'swell(mirrorCoord); worldPosition=mirrorCoord;')
    .replace('modelViewMatrix * vec4( position, 1.0 )', 'viewMatrix*worldPosition')
  mat.fragmentShader =
    functions +
    floodFunctions +
    '\nuniform float wake,hullReflection; varying vec2 slope;\n' +
    mat.fragmentShader.replace(
      /vec4 noise = getNoise[\s\S]*?vec3 outgoingLight = albedo;/,
      shading + floodShader,
    )
  // From above the deck the water visible beyond the rail reflects open
  // sky. Keep the full planar hull pass at sea level and in exterior shots.
  const reflect = sea.onBeforeRender
  let ahead: T.Camera | undefined,
    mirrored = false
  sea.onBeforeRender = function (...args) {
    if (ahead === args[2]) {
      ahead = undefined
      return
    }
    const eye = u.eye.value as T.Vector3
    eye.setFromMatrixPosition(args[2].matrixWorld)
    const onDeck = eye.y > 10 && Math.abs(eye.z) < 15 && Math.abs(eye.x) < 136 && !u.flood.value
    u.hullReflection.value = onDeck ? 0 : 1
    mirrored = !onDeck
    if (!onDeck) reflect.apply(this, args)
  }
  sea.rotation.x = -half
  // Cabin glass uses the water normals immediately. The surface and spray
  // only need geometry when the exterior first comes into view.
  function prepareSea() {
    if (sea.geometry.index) return
    sea.geometry = oceanGrid(compact)
    sea.add(bowSpray(u))
  }
  if (!lazy) prepareSea()
  else sea.visible = false
  scene.add(sky, sea)
  const fog = (scene.fog = new T.FogExp2(0xaccddd))
  return {
    sea,
    prepareSea,
    // Draws the mirror image before the picture instead of in the middle of it.
    // Nested, it would hold lights of its own, and three.js would look up the
    // program of every material again, twice per picture.
    // With `keep` the last one stays. It belongs to its place on the water, not
    // to the viewer, so a picture later it still fits.
    reflectAhead(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera, keep = false) {
      ahead = undefined
      if (!sea.visible) return
      const eye = u.eye.value as T.Vector3
      if (keep && mirrored && eye.distanceToSquared(camera.position) < 4) {
        eye.copy(camera.position)
        ahead = camera
        return
      }
      sea.updateWorldMatrix(true, false)
      camera.updateMatrixWorld()
      sea.onBeforeRender(renderer, scene, camera, sea.geometry, mat, sea as unknown as T.Group)
      ahead = camera
    },
    update(
      t: number,
      night: boolean,
      mist: number,
      frame?: ReturnType<typeof filmFrame> | null,
      menu = false,
      dusk = false,
    ) {
      shared.twilight.value = menu ? 1 : dusk ? boardedDusk : 0
      u.iceAt.value.set(frame?.ice ?? 0, frame?.iceZ ?? 0, frame && t < 24 ? 1 : 0)
      if (frame && t > 59.8) {
        const x = waterline(frame.stern, -18, -134)
        u.swell.value.set(
          ((x.top?.x ?? -44) + (x.keel?.x ?? -44)) / 2,
          0,
          fadeAt(59.8, 61.2, t) * (1 - 0.6 * fadeAt(74, 76.4, t)),
        )
      } else u.swell.value.z = 0
      u.flood.value = frame ? fadeAt(25.4, 40, t) : 0
      if (frame && u.flood.value)
        for (const [i, past] of [0, 1.2, 2.6, 4.4, 6.6].entries()) {
          const { bow, stern } = i ? filmFrame(t - past) : frame
          for (const [pose, v] of [
            [bow, u.bowPose],
            [stern, u.sternPose],
          ] as const)
            v.value[i].set(pose[0], (pose[1] * pi) / 180, (pose[2] * pi) / 180, pose[3])
        }
      sky.material.uniforms.t.value = u.time.value = t
      shared.night.value = +night
      shared.haze.value = mist / 2
      fog.color.set(dusk ? 0x4d4a5e : night ? 0x23374d : 0xc6d5de)
      fog.density = menu ? 0.000057 : [0.000067, 0.0045, 0.017][mist]
    },
  }
}
function puffMap() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!,
    rand = rng(75)
  for (let i = 0; i < 180; i++) {
    const r = rand() ** 0.5 * 42,
      a = rand() * 2 * pi,
      x = 64 + Math.cos(a) * r,
      y = 64 + Math.sin(a) * r
    const f = g.createRadialGradient(x, y, 0, x, y, 22)
    f.addColorStop(0, 'rgba(255,255,255,.16)')
    f.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = f
    g.fillRect(x - 22, y - 22, 44, 44)
  }
  return new T.CanvasTexture(c)
}
// Every puff is a picture that faces the viewer. A few hundred of them share
// one draw. Within a plume all have the same colour, so their order is free.
export type Puff = {
  position: T.Vector3
  scale: T.Vector3
  color: T.Color
  opacity: number
  rotation: number
  visible: boolean
}
export function puffs(scene: T.Object3D, map: T.Texture, n: number, color: number) {
  const plane = new T.PlaneGeometry(1, 1),
    g = new T.InstancedBufferGeometry()
  g.index = plane.index
  g.setAttribute('position', plane.attributes.position)
  g.setAttribute('uv', plane.attributes.uv)
  const spot = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4),
    form = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4)
  spot.setUsage(T.DynamicDrawUsage)
  form.setUsage(T.DynamicDrawUsage)
  g.setAttribute('spot', spot)
  g.setAttribute('form', form)
  const material = new T.SpriteMaterial({ map, transparent: true, color, depthWrite: false })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec4 spot,form; varying float vThin; varying float vSeed; varying float vTop;\n' +
      shader.vertexShader
        .replace(
          'vec4 mvPosition = modelViewMatrix[ 3 ];',
          'vec4 mvPosition = viewMatrix * vec4(spot.xyz, 1.); vThin = form.w; vTop = dot(position.xy, vec2(sin(form.z), cos(form.z))); vSeed = fract(form.z * 7.31 + float(gl_InstanceID) * .618) * 40.;',
        )
        .replace(
          'vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );',
          'vec2 scale = form.xy;',
        )
        .replaceAll('sin( rotation )', 'sin( form.z )')
        .replaceAll('cos( rotation )', 'cos( form.z )')
        .replace('( center - vec2( 0.5 ) )', 'vec2( 0. )')
    shader.fragmentShader =
      `varying float vThin; varying float vSeed; varying float vTop;
      float puffHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float puffNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(puffHash(i),puffHash(i+vec2(1,0)),f.x),mix(puffHash(i+vec2(0,1)),puffHash(i+vec2(1,1)),f.x),f.y);}
      ` +
      shader.fragmentShader.replace('vec4( diffuse, opacity )', 'vec4( diffuse, opacity * vThin )').replace(
        '#include <map_fragment>',
        // Billows torn out of each puff. Overlapping, they read as one plume
        // with an edge, where plain soft discs add up to a smudge.
        `vec2 q=vMapUv*2.-1.; float r=dot(q,q);
        float n=puffNoise(vMapUv*3.1+vSeed)*.55+puffNoise(vMapUv*7.3+vSeed*1.7)*.3+puffNoise(vMapUv*15.+vSeed)*.15;
        diffuseColor.a*=smoothstep(.34,.6,n+.3-.6*r)*(1.-smoothstep(.55,1.,r));
        // Light falls from above and leaves the undersides in shade.
        diffuseColor.rgb*=mix(.5,1.42,smoothstep(-.34,.36,vTop+(n-.5)*.85));`,
      )
  }
  material.customProgramCacheKey = () => 'puffs'
  // Not a T.Sprite: that would be sorted and drawn one by one.
  const cloud = new T.Mesh(g, material as unknown as T.MeshBasicMaterial)
  cloud.name = 'Rauch'
  cloud.frustumCulled = false
  const list: Puff[] = Array.from({ length: n }, () => ({
    position: new T.Vector3(),
    scale: new T.Vector3(1, 1, 1),
    color: new T.Color(color),
    opacity: 0,
    rotation: 0,
    visible: false,
  }))
  scene.add(cloud)
  return Object.assign(list, {
    // Hand the current state to the graphics card.
    show() {
      let i = 0
      for (const p of list) {
        if (!p.visible) continue
        spot.setXYZW(i, p.position.x, p.position.y, p.position.z, 1)
        form.setXYZW(i++, p.scale.x, p.scale.y, p.rotation, p.opacity)
        material.color.copy(p.color)
      }
      g.instanceCount = i
      cloud.visible = i > 0
      if (!i) return
      for (const a of [spot, form]) {
        a.clearUpdateRanges()
        a.addUpdateRange(0, i * 4)
        a.needsUpdate = true
      }
    },
  })
}
export function effects(scene: T.Object3D) {
  const tex = puffMap(),
    random = rng(199)
  function plume(n: number, color: number) {
    const cloud = puffs(scene, tex, n, color)
    // Evenly dealt within each of the three plumes, so that no gap opens in one.
    const share = Math.ceil(n / 3)
    const list = cloud.map((p, i) => ({
      p,
      phase: random(),
      turn: (Math.floor(i / 3) + 0.7 * random()) / share,
      off: random() * 2 - 1,
    }))
    return Object.assign(list, { show: cloud.show })
  }
  const smoke = plume(144, 0x36332f)
  const berg = new T.Mesh(ice, iceMaterial())
  berg.castShadow = berg.receiveShadow = true
  // Hidden until the film: the tour prepares its shaders for every room's lamps.
  berg.visible = false
  scene.add(berg)
  const smokeTone = new T.Color()
  // Only the film uses the distress signals, boiler steam and breakup debris.
  // Keep the original random sequence by preparing all three together.
  function filmClouds() {
    const steam = plume(132, 0xbfe1ef),
      signals = distress(scene, puffs(scene, tex, 14, 0x20262e)),
      ventCloud = puffs(scene, tex, 46, 0x20262e),
      vent = ventCloud.map((p, i) => ({
        p,
        a: random(),
        b: random() * 2 - 1,
        c: random() * 2 - 1,
        turn: (i + random()) / 46,
      }))
    return { steam, signals, ventCloud, vent }
  }
  let clouds: ReturnType<typeof filmClouds> | undefined
  let playing = false
  // What breaks out where the ship comes apart: soot from the foot of the first
  // funnel, then steam and dust from the boiler casing in the tear.
  function breath(t: number, film: boolean, { vent, ventCloud }: ReturnType<typeof filmClouds>) {
    const soot = film && t > 48.6 && t < 52.6,
      steam = film && t > 55 && t < 61
    for (const { p, a, b, c, turn } of vent) {
      p.visible = false
      if (soot) {
        const born = 48.62 + 1.5 * turn ** 1.6,
          age = t - born
        if (age < 0 || age > 2.6) continue
        const from = toWorld(filmFrame(born).bow, funnels[0] - 1, 22.4)
        const out = 1 - Math.exp(-age * 2.1)
        p.position.set(
          from.x + b * 9 * out - 1.5 * age,
          from.y + 0.4 + (1 + 9 * a) * out,
          c * 7 * out + 3.5 * out,
        )
        p.scale.setScalar(1.2 + 6.4 * out * (0.4 + 0.9 * a))
        p.color.setHex(0x1b2027)
        p.opacity = 0.4 * Math.min(1, age * 9) * (1 - age / 2.6) ** 1.3
      } else if (steam) {
        const life = 2.2 + 1.4 * a,
          first = 55.05 + 2.2 * turn,
          turns = Math.max(0, Math.floor((t - first) / life)),
          born = first + turns * life,
          age = t - born
        if (age < 0 || t > 60.9) continue
        const { bow, stern } = filmFrame(born)
        const from = toWorld(
          turns % 2 ? stern : a > 0.5 ? stern : bow,
          -18 + (a > 0.5 ? -2.5 : 1.5),
          7 + 9 * a,
        )
        const out = 1 - Math.exp(-age * 1.5)
        p.position.set(
          from.x + b * 3 * out - 0.8 * age,
          Math.max(1, from.y) + (4 + 8 * a) * out,
          c * 11 * (0.7 + 0.4 * out),
        )
        p.scale.setScalar(2.4 + 8 * out)
        p.color.setHex(0x39434f)
        p.opacity = 0.34 * Math.min(1, age * 4) * (1 - age / life) ** 1.2 * (1 - fadeAt(59.6, 60.9, t))
      } else continue
      p.rotation = b * 3 + t * 0.15 * c
      p.visible = p.opacity > 0.004
    }
    ventCloud.show()
  }
  return function particles(t: number, film: boolean, iceX: number, iceZ = 0, dusk = false) {
    berg.visible = film ? t < 24 : iceX > 0
    if (berg.visible) freezeNow()
    berg.position.set(iceX, 0, iceZ)
    berg.material.userData.film.set(film ? fadeAt(13.3, 14, t) : 0, film && t >= 16 ? 1 : 0)
    smokeTone.setHex(film ? 0x0d1119 : dusk ? 0x5f5159 : 0x5d5751)
    const stop = film ? clamp((t - 15) / 9) : 0
    smoke.forEach(({ p, phase, off }, i) => {
      const a = (t / 12 + phase) % 1,
        x = [55.4, 20, -15.6][i % 3]
      // Leaves the open rim narrow, bends over in the wind of the ship's own
      // speed and spreads into a long, thinning trail.
      const rise = 1 - Math.exp(-a * 9)
      {
        p.position.set(
          x - 0.6 - (film ? 250 : 190) * a,
          39.8 + 6 * rise + 16 * a + 2.6 * off * rise + 2.2 * Math.sin(a * 21 + i) * a,
          off * (0.7 + 9 * a) + a * 12,
        )
        p.scale.setScalar((5.4 + 4.5 * rise + 17 * a) * (0.8 + 0.4 * phase))
        p.rotation = off * 9 + a * 2.2 * off
      }
      p.color.copy(smokeTone)
      p.opacity = (film ? 0.6 : 0.5) * fadeAt(0, 0.012, a) * (1 - a) ** 1.7 * (1 - stop)
      p.visible = p.opacity > 0.003
    })
    smoke.show()
    // Clear the last frame once when returning to the tour.
    if (!film && !playing) return
    playing = film
    const { signals, steam } = (clouds ??= filmClouds())
    signals(t, film)
    breath(t, film, clouds)
    // A compact, wind-sheared plume at each actual water contact. Opacity
    // decays before the cycle wraps, avoiding strings of stationary sprites.
    const collision = t < 21
    const contact = collision
      ? iceX
      : t < 51
        ? Math.max(44, 118 - 6.77 * (t - 40))
        : t < 54.9
          ? 26
          : t < 61
            ? -18
            : -28 - Math.min(33, 5.42 * (t - 61))
    const active = !film
      ? 0
      : collision
        ? fadeAt(12.4, 13, t) * (1 - fadeAt(18.9, 19.71, t))
        : fadeAt(38.81, 45, t) * (1 - fadeAt(71.8, 75, t))
    // With the engines stopped the boilers blew off through the pipes on the
    // funnels, loud enough to drown out speech on deck.
    const blow = film ? fadeAt(20.6, 22.4, t) * (1 - fadeAt(32, 38.2, t)) : 0
    steam.forEach(({ p, phase, turn, off }, i) => {
      p.visible = !!active || blow > 0
      if (!p.visible) return
      p.color.setHex(blow > 0 ? 0x54606e : 0x39444d)
      if (blow > 0) {
        // Most of the puffs are young: a tight jet leaves the pipe itself.
        const age = ((t * 0.24 + turn) % 1) ** 1.9
        const pipe = steamPipes[i % 3],
          mouth = toWorld(filmFrame(t).bow, pipe.x, pipe.y)
        p.position.set(
          mouth.x - 34 * age ** 1.5 + off * 2.6 * age,
          mouth.y + 33 * age ** 0.62 + off * age * 4,
          off * (0.12 + 4.7 * age) + 15 * age * age,
        )
        // Drawn out along the jet at the pipe, round once it has slowed down.
        const wide = 0.5 + 5.6 * age ** 0.55 + 15 * age,
          jet = Math.exp(-age * 28)
        p.scale.set(wide, wide * (1 + 2.1 * jet), 1)
        p.rotation = (off * 3 + age) * (1 - jet)
        p.opacity = (2.3 * blow * Math.min(1, age * 400) * (1 - age) ** 1.1) / (wide + 0.35) ** 0.8
        return
      }
      const a = (t * (collision ? 0.811 : 0.49) + phase) % 1
      const s = i % 2 ? -1 : 1
      const drift = 0.58 + a * 0.52
      const spread = collision ? 4 : t < 54 ? 9 : 13
      const lift = t > 54.8 && t < 58 ? 5.7 : t < 50 ? 2.21 : 3.74
      const z = collision
        ? iceZ + off
        : t < 50
          ? s * (13.6 + phase)
          : t < 54.7
            ? (t < 52 ? -17 : 15) + off * 5
            : t < 66
              ? s * (12.6 + Math.sin(i))
              : s * (5.3 + 6 * phase)
      p.position.set(
        contact + spread * off * drift - 2.82 * a,
        lift * a * (0.61 + 0.39 * phase),
        z + s * a * 2.41,
      )
      p.scale.set((3.7 + 4.29 * a) * (1 + phase * 0.47), 1.71 + 3.87 * a, 1)
      p.rotation = 0.38 * off
      p.opacity = (collision ? 0.085 : 0.058) * active * Math.sin(pi * a) ** 1.6
    })
    steam.show()
  }
}
