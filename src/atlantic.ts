import * as T from 'three'
import { daylight } from './stableShadow.ts'
import { bowSpray } from './oceanSpray.ts'
import { functions, skyShader, displacement, shading } from './waterView.ts'
export { oceanY } from './waterView.ts'
import { floodFunctions, floodShader } from './flood.ts'
import { fadeAt } from './sequence.ts'
import type { filmFrame } from './sequence.ts'
import { Water } from 'three/addons/objects/Water.js'
import { half, rng, pi, clamp, dayglass } from './craft.ts'
function ripples() {
  const n = 256,
    data = new Uint8Array(n * n * 4),
    rand = rng(17)
  const waves = Array.from({ length: 30 }, () => [
    1 + Math.floor(52 * rand()),
    Math.round(39 * rand() - 19),
    rand() * pi * 2,
  ])
  for (let u = 0; u < n; u++)
    for (let v = 0; v < n; v++) {
      let x = 0,
        z = 0
      for (const [a, b, p] of waves) {
        const d = Math.cos(((u * a + v * b) * 2 * pi) / n + p) / Math.hypot(a, b)
        x += a * d
        z += b * d
      }
      data.set([clamp(128 + 7 * x, 0, 255), clamp(128 + 10 * z, 0, 255), 251, 255], (v * n + u) * 4)
    }
  // Wrapped Worley cell walls in A make the wake filamentary at short range.
  // R/G remain the paired slope field. B also feeds the contact foam in the film.
  const count = 22
  const spots = Array.from({ length: count * count }, () => [0.16 + 0.68 * rand(), 0.16 + 0.68 * rand()])
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const h = (i + j * n) * 4,
        u = (i * count) / n,
        v = (j * count) / n
      let closest = 9,
        next = 9
      for (let b = Math.floor(v) - 1; b <= Math.floor(v) + 1; b++)
        for (let a = Math.floor(u) - 1; a <= Math.floor(u) + 1; a++) {
          const [x, y] = spots[((a + count) % count) + ((b + count) % count) * count]
          const d = (a + x - u) ** 2 + (b + y - v) ** 2
          if (d < closest) {
            next = closest
            closest = d
          } else if (d < next) next = d
        }
      const rim = Math.exp(-5.21 * (Math.sqrt(next) - Math.sqrt(closest)))
      data[h + 2] = Math.round(219 + rim * 35)
      data[h + 3] = Math.round(33 + rim * 184 + rand() * 37)
    }
  const t = new T.DataTexture(data, n, n)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.magFilter = T.LinearFilter
  t.minFilter = T.LinearMipmapLinearFilter
  t.generateMipmaps = t.needsUpdate = true
  return t
}
export function atmosphere(scene: T.Scene, panorama: T.Texture) {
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
  const sea = new Water(new T.PlaneGeometry(8200, 8200, 386, 282), {
    textureWidth: 1280,
    textureHeight: 768,
    waterNormals: ripples(),
    fog: true,
    sunDirection: daylight,
  })
  const v = sea.geometry.getAttribute('position')
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i) / 4100,
      z = v.getY(i) / 4100
    v.setXY(i, x * (175 + 3925 * x ** 6), z * (98 + 4002 * z ** 6))
  }
  const mat = sea.material,
    u = mat.uniforms
  Object.assign(u, shared, {
    hullReflection: { value: 1 },
    wake: { value: 1 },
    flood: { value: 0 },
    bowPose: { value: new T.Vector4() },
    sternPose: { value: new T.Vector4() },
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
  sea.onBeforeRender = function (...args) {
    const eye = u.eye.value as T.Vector3
    eye.setFromMatrixPosition(args[2].matrixWorld)
    const onDeck = eye.y > 10 && Math.abs(eye.z) < 15 && Math.abs(eye.x) < 136 && !u.flood.value
    u.hullReflection.value = onDeck ? 0 : 1
    if (!onDeck) reflect.apply(this, args)
  }
  sea.rotation.x = -half
  sea.add(bowSpray(u))
  scene.add(sky, sea)
  const fog = (scene.fog = new T.FogExp2(0xaccddd))
  return {
    sea,
    update(
      t: number,
      night: boolean,
      mist: number,
      frame?: ReturnType<typeof filmFrame> | null,
      menu = false,
    ) {
      shared.twilight.value = Number(menu)
      u.flood.value = frame ? fadeAt(26, 41, t) : 0
      if (frame)
        for (const [pose, v] of [
          [frame.bow, u.bowPose],
          [frame.stern, u.sternPose],
        ] as const)
          v.value.set(pose[0], (pose[1] * pi) / 180, (pose[2] * pi) / 180, pose[3])
      sky.material.uniforms.t.value = u.time.value = t
      shared.night.value = +night
      shared.haze.value = mist / 2
      fog.color.set(night ? 0x23374d : 0xc6d5de)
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
export function effects(scene: T.Scene) {
  const tex = puffMap(),
    random = rng(199)
  function plume(n: number, color: number) {
    const m = new T.SpriteMaterial({ map: tex, transparent: true, color, depthWrite: false })
    return Array.from({ length: n }, () => {
      const p = new T.Sprite(m.clone())
      scene.add(p)
      return { p, phase: random(), off: random() * 2 - 1 }
    })
  }
  const smoke = plume(144, 0x36332f),
    steam = plume(90, 0xbfe1ef)
  const ice = new T.IcosahedronGeometry(1, 78)
  const v = ice.getAttribute('position')
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      y = v.getY(i),
      z = v.getZ(i)
    const m =
      1 +
      0.12 * Math.sin(6 * x + 3 * y) * Math.cos(7 * z) +
      0.043 * Math.cos(x * 36 + y * 9) +
      0.023 * Math.sin(z * 57) +
      0.009 * Math.sin(z * 161 + y * 53) * Math.cos(x * 162)
    v.setXYZ(i, 16 * x * m, 18 * y * m + 3 * x - 4 * z, 13 * z * m)
  }
  ice.computeVertexNormals()
  const blue: number[] = []
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      y = v.getY(i),
      z = v.getZ(i)
    const vein = Math.sin(y * 4 + z * 0.83 + Math.sin(x * 1.5) * 0.5) + Math.sin(y * 12.6 + x * 2.4)
    const t = clamp(0.55 + y * 0.039 + 0.114 * vein + 0.09 * Math.sin(x * 5))
    blue.push(0.31 + 0.62 * t, 0.61 + 0.36 * t, 0.84 + 0.16 * t)
  }
  ice.setAttribute('color', new T.Float32BufferAttribute(blue, 3))
  const berg = new T.Mesh(
    ice,
    new T.MeshStandardMaterial({
      vertexColors: true,
      flatShading: true,
      roughness: 0.53,
      emissive: 0x0b1523,
    }),
  )
  scene.add(berg)
  return function particles(t: number, film: boolean, iceX: number) {
    berg.visible = film && t < 24
    berg.position.set(iceX, 2.25, 26.55)
    const stop = film ? clamp((t - 15) / 9) : 0
    smoke.forEach(({ p, phase, off }, i) => {
      const a = (t / 12 + phase) % 1,
        x = [40, 15, -10][i % 3]
      p.position.set(x - 108 * a, 43 + 13 * a + 2 * off * a, off * (2 + 6 * a) + a * 12)
      p.scale.setScalar(7 + 25 * a)
      p.material.opacity = 0.139 * (1 - a) * (1 - stop)
      p.visible = p.material.opacity > 0.003
    })
    // A compact, wind-sheared plume at each actual water contact. Opacity
    // decays before the cycle wraps, avoiding strings of stationary sprites.
    const collision = t < 21
    const contact = collision
      ? iceX
      : t < 52
        ? Math.max(44, 118 - 6.77 * (t - 41))
        : t < 55.9
          ? 22
          : t < 61
            ? -18
            : -28 - Math.min(33, 5.42 * (t - 61))
    const active =
      film &&
      (collision
        ? fadeAt(12.4, 13, t) * (1 - fadeAt(18.9, 19.71, t))
        : fadeAt(39.81, 46, t) * (1 - fadeAt(69.4, 72.6, t)))
    steam.forEach(({ p, phase, off }, i) => {
      p.visible = !!active
      if (!active) return
      const a = (t * (collision ? 0.811 : 0.49) + phase) % 1
      const s = i % 2 ? -1 : 1
      const drift = 0.58 + a * 0.52
      const spread = collision ? 4 : t < 55 ? 9 : 13
      const lift = t > 55.8 && t < 59 ? 5.7 : t < 51 ? 2.21 : 3.74
      const z = collision
        ? 13.4 + off
        : t < 51
          ? s * (13.6 + phase)
          : t < 55.7
            ? (t < 53 ? -17 : 15) + off * 5
            : t < 66
              ? s * (12.6 + Math.sin(i))
              : s * (5.3 + 6 * phase)
      p.position.set(
        contact + spread * off * drift - 2.82 * a,
        lift * a * (0.61 + 0.39 * phase),
        z + s * a * 2.41,
      )
      p.scale.set((3.7 + 4.29 * a) * (1 + phase * 0.47), 1.71 + 3.87 * a, 1)
      p.material.rotation = 0.38 * off
      p.material.opacity = (collision ? 0.085 : 0.058) * active * Math.sin(pi * a) ** 1.6
    })
  }
}
