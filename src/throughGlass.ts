import * as T from 'three'
import { doorkeeper } from './doorkeeper.ts'
import { cutAtDoor, cropView } from './doorView.ts'
import { deckSun, saveSun, shadowSpan, auxiliaryShadow } from './stableShadow.ts'
import { sashZ } from './insidePane.ts'
import { visibleSash } from './sidePassages.ts'
import { hallDeck, type Room } from './manifest.ts'
import { deckBays, type Bay } from './deckBays.ts'
import { opening } from './deckWindows.ts'
import { dayglass, group, release, type Tick } from './craft.ts'
import { joinBeyond, leaveBeyond } from './stillLife.ts'
import { cabinLight } from './cabinLight.ts'
import { interior } from './rooms.ts'
import { visibleRails } from './foyer.ts'
import { place, levels } from './catalog.ts'
import { strew } from './strew.ts'
import { fit } from './fitout.ts'
import { roomWalls, cabinLeaf, passage } from './passages.ts'
import { captainLink } from './captainDoors.ts'

const reveal = 0.013,
  w = 0.553,
  h = 0.584
// The projection has four independent bounds. Looking obliquely or crouching
// moves the eye without moving any point on the window frame.
export function throughPane(remote: T.PerspectiveCamera, eye: T.Vector3, bay: Bay) {
  const q = bay.inside
  const u = (eye.x - bay.x) * bay.side,
    v = eye.y - bay.y,
    d = (eye.z - bay.z) * bay.side - reveal
  if (d <= 0.05) return false
  const a = Math.sin(q.yaw),
    b = Math.cos(q.yaw)
  remote.position.set(q.x + b * u + a * d, q.y + v, q.z - a * u + b * d)
  remote.rotation.set(0, q.yaw, 0)
  remote.near = d
  remote.far = 110
  remote.projectionMatrix.makePerspective(-w - u, w - u, h - v, -h - v, d, remote.far)
  remote.projectionMatrixInverse.copy(remote.projectionMatrix).invert()
  remote.updateMatrixWorld()
  return true
}
type Fixtures = { off: Set<string>; taps: Set<string>; extra: Set<string> }
function version(bay: Bay, state: Fixtures) {
  return (
    Number(state.off.has(bay.id)) + 2 * Number(state.taps.has(bay.id)) + 4 * Number(state.extra.has(bay.id))
  )
}
function buildView(bay: Bay, state: Fixtures, env: T.Texture | null) {
  const scene = new T.Scene(),
    root = group(scene)
  scene.environment = env
  scene.background = new T.Color(0x191713)
  const updates: Tick[] = []
  const c = bay.room
  const on = !state.off.has(bay.id)
  const fill = new T.HemisphereLight(0xffedcf, 0x97705a, on ? 1.01 : 0.17)
  scene.add(fill)
  scene.environmentIntensity = on ? 0.31 : 0.066
  if (c) {
    const leaf = cabinLeaf(c.deck)
    const room = roomWalls(c, leaf)
    room.merge(leaf, -0.56)
    fit(c, room, on, () => {}, state.taps.has(c.key), state.extra.has(c.key))
    strew(c, room)
    room.bake(root)
    const illuminate = cabinLight(root, true)
    fill.color.set(0xb8d5ff)
    updates.push(() => {
      fill.intensity = dayglass.uniforms.night.value ? 0.23 : 0.37
      scene.environmentIntensity = dayglass.uniforms.night.value ? 0.079 : 0.132
      illuminate(c, on)
    })
  } else if (bay.id.startsWith('hall')) {
    const hall = passage(root, bay.deck, state.off, new Set(), state.taps, state.extra, true)
    doorkeeper.elsewhere = true
    hall.update(bay.deck, { x: 0, z: bay.side * 6, yaw: Math.PI / 2, pitch: 0 }, 0)
    doorkeeper.elsewhere = false
  } else {
    interior(root, place(bay.id), updates)
    if (bay.id === 'stairs') visibleRails(root, bay.inside.y)
  }
  return { root, scene, updates, stamp: -1, version: version(bay, state) }
}
const innerPane = new T.PlaneGeometry(1.059, 1.124)
const point = new T.Vector4()
function cropWindows(
  bays: Bay[],
  z: number,
  projection: T.Matrix4,
  camera: T.PerspectiveCamera,
  target: T.WebGLRenderTarget,
) {
  const { width, height } = target
  let l = width,
    r = 0,
    b = height,
    t = 0
  for (const bay of bays)
    for (const dx of [-0.53, 0.53])
      for (const dy of [-0.563, 0.563]) {
        point.set(bay.x + dx, bay.y + dy, z, 1).applyMatrix4(projection)
        if (point.w <= 0.001) return cropView(camera, target, 0, 0, width, height)
        const x = ((point.x / point.w + 1) * width) / 2,
          y = ((point.y / point.w + 1) * height) / 2
        l = Math.min(l, x)
        r = Math.max(r, x)
        b = Math.min(b, y)
        t = Math.max(t, y)
      }
  return cropView(
    camera,
    target,
    Math.max(0, Math.floor(l) - 3),
    Math.max(0, Math.floor(b) - 3),
    Math.min(width, Math.ceil(r) + 3),
    Math.min(height, Math.ceil(t) + 3),
  )
}
// The virtual camera is translated from the interior wall to the ship's
// exterior. Its screen coordinates match the player's, including oblique views.
function outlook(scene: T.Scene) {
  const target = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType })
  const surface = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { picture: { value: target.texture } },
    vertexShader: `varying vec4 projected;
    void main(){
      projected=projectionMatrix*modelViewMatrix*vec4(position,1.);
      gl_Position=projected;
    }`,
    fragmentShader: `varying vec4 projected;
    uniform sampler2D picture;
    void main(){
      vec4 c=texture2D(picture,.5+.5*projected.xy/projected.w);
      gl_FragColor=vec4(c.rgb/max(.002,c.a),c.a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  })
  const panes: T.Mesh[] = []
  let count = 0
  return {
    target,
    frame(bays: Bay[], z: number) {
      count = bays.length
      for (const [i, bay] of bays.entries()) {
        if (!panes[i]) {
          const pane = new T.Mesh(innerPane, surface)
          pane.visible = false
          scene.add(pane)
          panes.push(pane)
        }
        const pane = panes[i]
        pane.name = 'Deckblick · ' + bay.id
        pane.position.set(bay.x, bay.y, z)
        pane.rotation.y = bay.side === 1 ? Math.PI : 0
      }
    },
    hide() {
      count = 0
      for (const pane of panes) pane.visible = false
    },
    show() {
      for (let i = 0; i < count; i++) panes[i].visible = true
    },
  }
}
function screen(parent: T.Scene) {
  const target = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType })
  const surface = new T.ShaderMaterial({
    uniforms: {
      picture: { value: target.texture },
      opacityIn: { value: 1 },
      night: dayglass.uniforms.night,
    },
    vertexShader: `varying vec2 coord;void main(){
     coord=position.xy/vec2(1.106,1.168)+.5;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
    fragmentShader: `varying vec2 coord; uniform sampler2D picture; uniform float opacityIn,night;
   void main(){
     vec4 sampleColor=texture2D(picture,coord);
     vec3 c=sampleColor.rgb;
     vec3 distanceTint=mix(vec3(.025,.036,.047),vec3(.473,.223,.082),night);
     gl_FragColor=vec4(mix(distanceTint,c*vec3(.896,.92,.927),opacityIn),1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`,
  })
  const mesh = new T.Mesh(opening, surface)
  mesh.visible = false
  parent.add(mesh)
  return {
    mesh,
    target,
    surface,
    eye: new T.Vector3(),
    bay: undefined as Bay | undefined,
    night: -1,
    stamp: -1,
  }
}
export function windowViews(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  fixtures: Fixtures,
  ship: T.Group,
  sun: T.DirectionalLight,
  fill: T.HemisphereLight,
  light: { studio: T.Texture | null; sky: (night: boolean) => T.Texture | null } = {
    studio: scene.environment,
    sky: () => scene.environment,
  },
) {
  const cache = new Map<string, ReturnType<typeof buildView>>()
  // A passage and its signs can be seen through several different windows.
  // Keep the three expensive, immutable layouts. Rebuild individual cabins
  // only if their light, tap or bunk has changed since the last visit.
  const fixed = new Map<string, ReturnType<typeof buildView>>()
  function ensure(bay: Bay) {
    const store = bay.id === 'stairs' || bay.id.startsWith('hall') ? fixed : cache
    let view = store.get(bay.id)
    if (view) {
      store.delete(bay.id)
      if (view.version !== version(bay, fixtures)) {
        leaveBeyond(view.root)
        release(view.root)
        view = undefined
      }
    }
    if (!view) {
      view = buildView(bay, fixtures, light.studio)
      if (store.size >= 12) {
        const oldest = store.keys().next().value!
        leaveBeyond(store.get(oldest)!.root)
        release(store.get(oldest)!.root)
        store.delete(oldest)
      }
    }
    store.set(bay.id, view)
    joinBeyond(view.root)
    return view
  }
  const remote = new T.PerspectiveCamera(),
    frustum = new T.Frustum(),
    matrix = new T.Matrix4()
  const probe = new T.Sphere(new T.Vector3(), 0.809)
  const slots: ReturnType<typeof screen>[] = []
  // Submitting only translates the shaders. Those rooms still need their real
  // first draw afterwards, although they are in the cache by then.
  const submitted = new Set<string>()
  function primePassage(deck: number, submitting = false) {
    const slot = (slots[0] ??= screen(scene))
    renderer.compile(slot.mesh, remote, scene)
    // The cabin lights also include reading lamps and a ceiling spot.
    // Compile that variant before someone first looks through the glass.
    for (const bay of [
      deckBays.find((b) => b.id === 'hall' + deck),
      deckBays.find((b) => b.deck === deck && b.id === 'stairs'),
      deckBays.find((b) => b.deck === deck && b.room?.kind === 'officers'),
      deckBays.find((b) => b.deck === deck && b.room?.kind === 'mess'),
      ...deckBays.filter((b) => deck === 0 && b.deck === deck && b.side === 1 && b.room && b.x > 39),
    ]) {
      if (!bay || fixed.has(bay.id)) continue
      if (cache.has(bay.id) && !submitted.delete(bay.id)) continue
      if (submitting) submitted.add(bay.id)
      const view = ensure(bay)
      for (const tick of view.updates) tick(0, 0)
      void renderer.compileAsync(view.scene, remote)
      const facing = new T.Vector3(bay.x, bay.y, bay.z + bay.side * 0.55)
      if (throughPane(remote, facing, bay)) renderer.render(view.scene, remote)
    }
  }
  function clear() {
    for (const s of outside) s.hide()
    for (const s of slots) {
      s.mesh.visible = false
      s.bay = undefined
    }
  }

  // One outdoor view for each plane of glazing, irrespective of how many
  // corridor windows are visible. The deck replaces the sea wherever it is
  // opaque. It never fades away as the observer backs through a doorway.
  const bounds = new T.Box3(),
    normal = new T.Vector3(),
    origin = new T.Vector3()
  const extent = new T.Vector3(1.059, 1.124, 0.002)
  const resolution = new T.Vector2()
  const outside = [outlook(scene), outlook(scene)]
  const skyShadow = auxiliaryShadow(sun)
  function lookOut(
    deck: number,
    eye: T.PerspectiveCamera,
    room: Room | undefined,
    high: boolean,
    animate: () => void,
    t: number,
  ) {
    const p = eye.position,
      side = Math.sign(p.z)
    if (Math.abs(p.z) < 4) return
    eye.updateMatrixWorld()
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse))
    const groups: Bay[][] = [[], []]
    const pair = captainLink(room)
    for (const b of deckBays) {
      if (b.deck !== deck || b.side !== side) continue
      // A clear view through an internal door can reach the second sash.
      // Both rooms face the same side and use the same exterior projection.
      const adjoining = b.room && pair?.rooms.includes(b.room) && b.room !== room
      if (b.room ? b.room !== room && !adjoining : b.id !== 'hall' + deck) continue
      const z = sashZ(side, b.room)
      if (side * (z - p.z) < 0.045) continue
      if (!adjoining && !visibleSash(b, p, z)) continue
      bounds.setFromCenterAndSize(origin.set(b.x, b.y, z), extent)
      if (frustum.intersectsBox(bounds)) groups[b.room ? 1 : 0].push(b)
    }
    if (!groups[0].length && !groups[1].length) return
    renderer.getDrawingBufferSize(resolution)
    const scale = Math.min(1, 1600 / Math.max(resolution.x, resolution.y))
    const width = Math.max(1, Math.round(resolution.x * scale)),
      height = Math.max(1, Math.round(resolution.y * scale))
    const prev = renderer.getRenderTarget(),
      alpha = renderer.getClearAlpha()
    const hidden = scene.children.filter((o) => o.visible && o !== ship && !(o instanceof T.Light))
    const restoreSun = saveSun(sun)
    const old = {
      fill: fill.intensity,
      sky: fill.color.getHex(),
      ground: fill.groundColor.getHex(),
      env: scene.environmentIntensity,
      light: scene.environment,
      ship: ship.visible,
    }
    const night = !!dayglass.uniforms.night.value
    try {
      for (const item of hidden) item.visible = false
      ship.visible = true
      shadowSpan(sun, 32)
      fill.color.set(night ? 0x99bbee : 0x9dc2ef)
      fill.groundColor.set(night ? 0x374967 : 0x978982)
      fill.intensity = night ? 0.52 : 0.42
      scene.environment = light.sky(night)
      scene.environmentIntensity = night ? 0.5 : 1.35
      animate()
      renderer.setClearAlpha(0)
      for (const [index, bays] of groups.entries()) {
        const first = bays[0]
        if (!first) continue
        const z = sashZ(side, first.room)
        const face = first.z + side * 0.19
        remote.copy(eye, false)
        remote.position.z += face - z
        deckSun(
          sun,
          remote.position,
          night,
          dayglass.uniforms.haze.value * 2,
          high,
          dayglass.uniforms.twilight.value > 0.5,
        )
        if (!cutAtDoor(remote, normal.set(0, 0, side), origin.set(first.x, first.y, face))) continue
        const slot = outside[index]
        slot.target.setSize(width, height)
        if (!cropWindows(bays, z, matrix, remote, slot.target)) continue
        renderer.setRenderTarget(slot.target)
        const undo = skyShadow(deck + '/' + side, t)
        try {
          renderer.render(scene, remote)
        } finally {
          undo()
        }
        slot.frame(bays, z)
      }
    } finally {
      for (const item of hidden) item.visible = true
      ship.visible = old.ship
      renderer.setRenderTarget(prev)
      renderer.setClearAlpha(alpha)
      restoreSun()
      fill.color.setHex(old.sky)
      fill.groundColor.setHex(old.ground)
      fill.intensity = old.fill
      scene.environment = old.light
      scene.environmentIntensity = old.env
    }
    for (const slot of outside) slot.show()
  }
  function draw(
    id: string,
    eye: T.PerspectiveCamera,
    t: number,
    dt: number,
    high: boolean,
    room: Room | undefined,
    animate: () => void,
  ) {
    for (const s of outside) s.hide()
    for (const s of slots) s.mesh.visible = false
    const deck = id === 'boat' ? 0 : id === 'promenade' ? 1 : -1
    if (deck < 0) {
      if (slots.some((s) => s.bay)) clear()
      const d = hallDeck(id)
      if (d === 0 || d === 1) lookOut(d, eye, room, high, animate, t)
      return
    }
    const p = eye.position,
      side = Math.sign(p.z)
    eye.updateMatrixWorld()
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse))
    const visible: { bay: Bay; d: number; alpha: number }[] = []
    for (const bay of deckBays) {
      if (bay.deck !== deck || side !== bay.side) continue
      const depth = side * (p.z - bay.z)
      if (depth < 0.15) continue
      const d = probe.center.set(bay.x, bay.y, bay.z).distanceTo(p)
      if (d > 11 || !frustum.intersectsSphere(probe)) continue
      const alpha = (1 - T.MathUtils.smoothstep(d, 6.2, 11)) * T.MathUtils.smoothstep(depth / d, 0.19, 0.51)
      if (alpha > 0.015) visible.push({ bay, d, alpha })
    }
    visible.sort((a, b) => a.d - b.d)
    const prev = renderer.getRenderTarget()
    const height = dayglass.uniforms.heightOffset.value
    try {
      const shown = visible.slice(0, high ? 6 : 3)
      // The simple picture renews one window at a time and keeps the others.
      let renewed = 0
      if (!high)
        for (const [i, { bay }] of shown.entries()) {
          const at = slots.findIndex((s) => s.bay === bay)
          if (at > i) [slots[i], slots[at]] = [slots[at], slots[i]]
        }
      for (const [i, { bay, d, alpha }] of shown.entries()) {
        if (!throughPane(remote, p, bay)) continue
        const entry = ensure(bay)
        dayglass.uniforms.heightOffset.value = bay.id.startsWith('hall') ? 0 : levels[bay.deck]
        if (entry.stamp !== t) {
          for (const tick of entry.updates) tick(t, dt)
          entry.stamp = t
        }
        const slot = (slots[i] ??= screen(scene))
        const { mesh, target, surface } = slot
        const pixels = renderer.domElement.height / d
        const size = high
          ? pixels > 795
            ? 1024
            : pixels > 385
              ? 512
              : pixels > 178
                ? 256
                : 128
          : pixels > 600
            ? 768
            : pixels > 300
              ? 512
              : 256
        // The off-axis projection depends only on eye position, never
        // on head rotation. Retain the last image of a still interior.
        const night = dayglass.uniforms.night.value
        const quiet = bay.room || bay.id.startsWith('hall')
        const moved = slot.eye.distanceToSquared(p) > (d * (high ? 0.002 : 0.012)) ** 2
        const fresh = slot.bay === bay && slot.night === night
        if (
          (!quiet || moved || !fresh || target.width !== size || t - slot.stamp > 1) &&
          (high || !fresh || (!renewed && t - slot.stamp > 0.03))
        ) {
          renewed++
          target.setSize(size, size)
          renderer.setRenderTarget(target)
          renderer.render(entry.scene, remote)
          slot.eye.copy(p)
          slot.bay = bay
          slot.night = night
          slot.stamp = t
        }
        mesh.name = 'Fenster · ' + (bay.room?.title ?? place(bay.id).title)
        mesh.position.set(bay.x, bay.y, bay.z + bay.side * reveal)
        mesh.rotation.y = bay.side > 0 ? 0 : Math.PI
        surface.uniforms.opacityIn.value = alpha
        mesh.visible = true
      }
    } finally {
      renderer.setRenderTarget(prev)
      dayglass.uniforms.heightOffset.value = height
    }
  }
  return {
    draw,
    primePassage,
    clear,
    hide() {
      for (const s of slots) s.mesh.visible = false
      for (const s of outside) s.hide()
    },
  }
}
