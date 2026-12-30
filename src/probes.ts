import * as T from 'three'
import { screenPass } from './temporal.ts'
import { boardedDusk, probeShader } from './waterView.ts'

// Light arriving from all around. Outside it comes from the HDR sky and the
// sea below it, by day or by night. In every room and on every deck a small
// panorama of the actual surroundings takes over: brass shows the lamps that
// hang there, and a white wall is tinted by the carpet in front of it.
export function lightProbes(renderer: T.WebGLRenderer, scene: T.Scene, studio: T.Scene, compact = false) {
  const size = 256
  // Compact tours use static lighting. Release the temporary source cube
  // and its depth buffers between the studio and the first outdoor view.
  // If the user enables live reflections, keep the generator for recaptures.
  let pmrem: T.PMREMGenerator | undefined
  function filterScene(source: T.Scene, blur: number) {
    const filter = (pmrem ??= new T.PMREMGenerator(renderer))
    try {
      return filter.fromScene(source, blur, 0.1, 100, { size })
    } finally {
      if (compact && !held.length) {
        filter.dispose()
        pmrem = undefined
      }
    }
  }
  const held: T.WebGLCubeRenderTarget[] = []
  const cube = (name: string) => {
    const t = new T.WebGLCubeRenderTarget(size, { type: T.HalfFloatType, generateMipmaps: false })
    t.texture.name = name
    return t
  }
  const neutral = filterScene(studio, 0.04)
  const dome = new T.Mesh(
    new T.SphereGeometry(40, 32, 24),
    new T.ShaderMaterial({
      uniforms: {
        marine: { value: null as T.Texture | null },
        solar: { value: new T.Vector3(0, 1, 0) },
        night: { value: 0 },
        haze: { value: 0 },
        twilight: { value: 0 },
        t: { value: 0 },
      },
      vertexShader:
        'varying vec3 ray; void main(){ray=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: probeShader,
      side: T.BackSide,
      depthWrite: false,
    }),
  )
  dome.frustumCulled = false
  const outside = new T.Scene()
  outside.add(dome)
  const skies: T.WebGLCubeRenderTarget[] = []
  function sky(night: boolean, dusk = false): T.Texture {
    const time = dusk ? 2 : +night
    if (!skies[time]) {
      const v = dome.material.uniforms
      v.night.value = Number(time > 0)
      v.twilight.value = time === 2 ? boardedDusk : 0
      skies[time] = filterScene(outside, 0)
    }
    return skies[time].texture
  }
  const u = {
    from: { value: null as T.Texture | null },
    to: { value: null as T.Texture | null },
    studio: { value: neutral.texture as T.Texture },
    lift: { value: new T.Vector2() },
    share: { value: 1 },
    gain: { value: new T.Vector2(1, 1) },
    pale: { value: new T.Vector2() },
    face: { value: 0 },
    lod: { value: 0 },
  }
  const mix = screenPass(
    u,
    `uniform samplerCube from,to,studio; uniform float share,lod; uniform vec2 gain,lift,pale; uniform int face;
    vec3 mute(vec3 c,float k){ return mix(c,vec3(dot(c,vec3(.2126,.7152,.0722))),k); }
    void main(){
      vec2 p=coord*2.-1.;
      vec3 d=face==0 ? vec3(1.,-p.y,-p.x) : face==1 ? vec3(-1.,-p.y,p.x) : face==2 ? vec3(p.x,1.,p.y) :
        face==3 ? vec3(p.x,-1.,-p.y) : face==4 ? vec3(p.x,-p.y,1.) : vec3(-p.x,-p.y,-1.);
      gl_FragColor=vec4(mute(textureLod(from,d,lod).rgb,pale.x)*gain.x*(1.-share)+mute(textureLod(to,d,lod).rgb,pale.y)*gain.y*share
        +textureLod(studio,d,lod).rgb*mix(lift.x,lift.y,share),1.);
    }`,
  )
  function blend(target: T.WebGLCubeRenderTarget, from: Source, to: Source, share: number) {
    const previous = renderer.getRenderTarget()
    u.from.value = from.texture
    u.to.value = to.texture
    u.gain.value.set(from.gain, to.gain)
    u.share.value = share
    u.pale.value.set(from.pale ?? 0, to.pale ?? 0)
    u.lift.value.set(from.lift ?? 0, to.lift ?? 0)
    const count = target.texture.mipmaps!.length
    for (let lod = 0; lod < count; lod++) {
      u.lod.value = lod
      target.viewport.set(0, 0, size >> lod, size >> lod)
      for (let face = 0; face < 6; face++) {
        u.face.value = face
        renderer.setRenderTarget(target, face, lod)
        mix.render(renderer)
      }
    }
    target.viewport.set(0, 0, size, size)
    renderer.setRenderTarget(previous)
  }
  // A little studio light on top keeps polished steel from going black where
  // the panorama, taken from a single point, saw only a dark corner.
  type Source = { texture: T.Texture; gain: number; lift?: number; pale?: number }
  // blend writes every face of every mip. Match the filtered studio's layout
  // without rendering and filtering two more copies that would be overwritten.
  function blendTarget() {
    const source = neutral.texture
    const target = new T.WebGLCubeRenderTarget(neutral.width, {
      type: source.type,
      minFilter: source.minFilter,
      generateMipmaps: false,
      depthBuffer: false,
    })
    target.texture.colorSpace = source.colorSpace
    target.texture.mipmaps = source.mipmaps!.slice()
    target.texture.isPMREMTexture = true
    target.texture.name = source.name
    return target
  }
  // The studio light is far brighter than any cabin. Bring it to scale once.
  const general: Source = { texture: neutral.texture, gain: 0.14 }
  const room = blendTarget()
  blend(room, general, general, 1)
  // Until an exterior or a live capture changes the light, the two maps
  // are identical. Never write into the shared room map during a transition.
  let live = room
  function mixLive(a: Source, b: Source, weight: number) {
    if (live === room) {
      live = blendTarget()
      if (scene.environment === room.texture) scene.environment = live.texture
    }
    blend(live, a, b, weight)
  }
  // Live reflections only run on high quality. Allocate their two buffers
  // from actual captures instead of rendering the studio twice at startup.
  const base: Source = { texture: room.texture, gain: 1 }
  let from: Source = base,
    to: Source = base,
    share = 1,
    slot = 0
  const shot = cube('Surroundings')
  const eye = new T.CubeCamera(0.12, 45, shot)
  eye.coordinateSystem = renderer.coordinateSystem
  eye.updateCoordinateSystem()
  eye.matrixWorldAutoUpdate = false
  const origin = new T.Vector3(1e6, 0, 0)
  let face = -1,
    key = '',
    wanted = '',
    wait = 0
  function show(source: Source, instant: boolean) {
    if (instant) {
      // Both targets start with the same studio light. A room change still
      // resets the capture camera, but a settled, identical mix needs no draw.
      if (
        share === 1 &&
        to.texture === source.texture &&
        to.gain === source.gain &&
        to.lift === source.lift &&
        to.pale === source.pale
      )
        return
      from = to = source
      share = 1
      mixLive(from, to, 1)
    } else {
      from = to
      to = source
      share = 0
    }
  }
  return {
    // For views into another place through a doorway.
    room: room.texture as T.Texture,
    studio: neutral.texture as T.Texture,
    get live(): T.Texture {
      return live.texture
    },
    sky,
    // On limited devices, defer each sky until a deck or window needs it.
    paint(panorama: T.Texture, solar: T.Vector3, lazy = false) {
      const v = dome.material.uniforms
      v.marine.value = panorama
      v.solar.value.copy(solar).normalize()
      if (!lazy) {
        sky(false)
        sky(true)
        sky(true, true)
      }
    },
    // A new place. What the doorway showed is what the visitor steps into.
    enter(sea: boolean, night: boolean, dusk = false) {
      face = -1
      key = ''
      show(sea ? { texture: sky(night, dusk), gain: 1 } : base, true)
    },
    update(
      at: T.Vector3,
      place: string,
      dt: number,
      spacing: number,
      pace: number,
      indoors: boolean,
      only?: T.Texture,
    ) {
      if (only) {
        if (to.texture !== only || share < 1) show({ texture: only, gain: 1 }, true)
        face = -1
        key = ''
        return
      }
      if (share < 1) {
        share = Math.min(1, share + dt * 1.6)
        mixLive(from, to, share * share * (3 - 2 * share))
      }
      if (face < 0) {
        if (share < 1 || (place === key && at.distanceTo(origin) < spacing)) return
        face = 0
        wanted = place
        origin.copy(at)
        wait = 0
      }
      if (place !== wanted) {
        face = -1
        return
      }
      if (++wait < pace) return
      wait = 0
      const previous = renderer.getRenderTarget(),
        { autoUpdate } = renderer.shadowMap
      renderer.shadowMap.autoUpdate = false
      try {
        eye.position.copy(origin)
        eye.updateMatrixWorld(true)
        const camera = eye.children[face] as T.PerspectiveCamera
        camera.layers.mask = 1
        renderer.setRenderTarget(shot, face)
        renderer.render(scene, camera)
        if (++face === 6) {
          face = -1
          key = place
          slot = 1 - slot
          pmrem ??= new T.PMREMGenerator(renderer)
          held[slot] = pmrem.fromCubemap(shot.texture, held[slot])
          // Taken close under a deck of red pine, one picture would dye everything
          // white along the whole promenade.
          // Its roof also hides most of the sky from that one point, which the sun
          // on the sea and on the planking makes up for.
          const roofed = !indoors && place.startsWith('promenade')
          show(
            {
              texture: held[slot].texture,
              gain: roofed ? 1.4 : 1,
              lift: indoors ? 0.065 : 0,
              pale: indoors ? 0 : roofed ? 0.75 : 0.6,
            },
            false,
          )
        }
      } finally {
        renderer.shadowMap.autoUpdate = autoUpdate
        renderer.setRenderTarget(previous)
      }
    },
  }
}
