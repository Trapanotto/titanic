import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { scattering, screenVertex } from './scattering.ts'
import { onPhone } from './assets.ts'
import { sharpShare } from './sharpness.ts'
import { reportSurfaces } from './surfaces.ts'
import { combine, occlusion, reflections, type ScreenState } from './screenLight.ts'
import { adaptation, glow } from './glow.ts'
import { jitterAt, motionBlur, temporalResolve, velocityPass, type Rigid } from './temporal.ts'

type Profile = {
  lens: number
  sharpness: number
  shafts: boolean
  vignette: number
  loadLevel: number
  motionBlur: number
}

// Keep the same linear scene shaders on both quality settings. Drawing
// directly to the canvas otherwise recompiles every material on entry.
// The film's grade changes with its acts; see filmLight.
export const filmTone = {
  shade: { value: new T.Vector3(1, 1, 1) },
  shine: { value: new T.Vector3(1, 1, 1) },
  chroma: { value: 1 },
  // The same for lamps, fire and buff paint.
  warm: { value: 1.08 },
  // White paint alone against the night: how far its mirror image is held back.
  pale: { value: 0 },
}
// Dispose before changing samples so Three also releases the old multisample
// buffers. Colour and depth are overwritten every frame. History lives separately.
function setSamples(target: T.WebGLRenderTarget, samples: number) {
  if (target.samples === samples) return
  target.dispose()
  target.samples = samples
}

export function simpleOutput(renderer: T.WebGLRenderer, samples = 0) {
  const target = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples })
  const size = new T.Vector2()
  const pass = new FullScreenQuad(
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: { picture: { value: target.texture } },
      vertexShader: screenVertex,
      fragmentShader: `varying vec2 coord;
    uniform sampler2D picture;
    void main(){
      gl_FragColor=vec4(texture2D(picture,coord).rgb,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    }),
  )
  // Under load only the picture shrinks. Resizing the canvas would flash.
  let rehearsing = false
  const present = (scene: T.Scene, camera: T.PerspectiveCamera, scale = 1) => {
    renderer.getDrawingBufferSize(size).multiplyScalar(scale).round()
    setSamples(target, scale <= 0.75 ? 0 : samples)
    target.setSize(Math.max(1, size.x), Math.max(1, size.y))
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    if (rehearsing) return
    renderer.setRenderTarget(null)
    pass.render(renderer)
  }
  present.release = () => target.setSize(1, 1)
  // Draw everything except the canvas itself.
  present.rehearse = (on: boolean) => {
    rehearsing = on
  }
  return present
}

// The complete picture, in the order light travels:
//   scene (colour with surface record, depth) > motion > ambient occlusion, contact
//   shadows and reflections > light shafts > temporal anti-aliasing > shutter
//   > lens glow > eye > lens, colour, film.
export function optics(renderer: T.WebGLRenderer) {
  const phone = onPhone()
  const frame = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    samples: 4,
    depthTexture: new T.DepthTexture(1, 1),
  })
  frame.texture.name = 'Light'
  // Its alpha is a record made of whole numbers and must not be blended.
  frame.texture.minFilter = frame.texture.magFilter = T.NearestFilter
  const shared: ScreenState = {
    depthFrame: { value: null },
    colorFrame: { value: null },
    pixel: { value: new T.Vector2(1, 1) },
    lensMap: { value: new T.Vector4() },
    nearClip: { value: 0.1 },
    phase: { value: 0 },
  }
  let rehearsing = false
  const beams = scattering(),
    shade = occlusion(renderer, shared),
    mirror = reflections(renderer, shared),
    light = combine(renderer, shared),
    motion = velocityPass(renderer),
    history = temporalResolve(renderer),
    shutter = motionBlur(renderer),
    halo = glow(renderer),
    iris = adaptation(renderer)
  light.uniforms.openness.value = shade.target.texture
  light.uniforms.mirrored.value = mirror.target.texture
  light.uniforms.scatter.value = beams.texture
  const u = {
    ...filmTone,
    colorFrame: { value: null as T.Texture | null },
    halo: { value: null as T.Texture | null },
    iris: { value: null as T.Texture | null },
    pixel: { value: new T.Vector2(1, 1) },
    lens: { value: 0 },
    vignette: { value: 0 },
    sharpness: { value: 0 },
    glow: { value: 0.05 },
    grainPhase: { value: 0 },
    tour: { value: false },
    sunPoint: { value: new T.Vector2() },
  }
  const grade = new FullScreenQuad(
    new T.ShaderMaterial({
      uniforms: u,
      depthTest: false,
      depthWrite: false,
      vertexShader: screenVertex,
      fragmentShader: `
   varying vec2 coord;
   uniform sampler2D colorFrame,halo,iris;
   uniform vec2 pixel,sunPoint;
   uniform float lens,sharpness,vignette,glow,grainPhase;
   uniform bool tour;
   uniform vec3 shade,shine;
   uniform float chroma,warm;
   void main(){
    vec2 q=coord-.5;
    float radius2=dot(q,q)*2.;
    // On foot door frames and pillars at the edge must stay nearly straight.
    vec2 uv=.5+q*(1.-(tour ? .03 : .124)*lens*(1.-radius2));
    vec3 col=texture2D(colorFrame,uv).rgb;
    if(tour){
      vec2 fringe=q*pixel*radius2*2.9*lens;
      col.r=texture2D(colorFrame,uv+fringe).r;
      col.b=texture2D(colorFrame,uv-fringe).b;
    }
    vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
    vec3 mean=.25*(texture2D(colorFrame,uv+dx).rgb+texture2D(colorFrame,uv-dx).rgb+
                   texture2D(colorFrame,uv+dy).rgb+texture2D(colorFrame,uv-dy).rgb);
    // Restore the detail softened by averaging pictures, never past the
    // brightness of an edge.
    vec3 limit=.2*col+.004;
    col+=(tour ? .35+sharpness : .55)*clamp(col-mean,-limit,limit)*(1.-radius2*.6);
    vec3 veil=texture2D(halo,uv).rgb;
    col=mix(col,veil,glow)+glow*3.2*max(veil-.5,vec3(0.))/(1.+.3*veil);
    if(tour){
      // The solar image has to be visible in the HDR frame. An intervening
      // wall, handrail or mullion therefore hides the lens star as well.
      if(sunPoint.x>0. && sunPoint.x<1. && sunPoint.y>0. && sunPoint.y<1.){
        vec2 dist=(uv-sunPoint)/pixel*pixel.y;
        float radius=length(dist);
        float source=smoothstep(9.,31.,texture2D(colorFrame,sunPoint).r);
        float crossRay=pow(abs(cos(4.*atan(dist.y,dist.x)+.18)),90.);
        col+=vec3(1.,.566,.15)*source*(crossRay*exp(-radius*22.)*5.2+.12*exp(-radius*6.));
      }
      col*=texture2D(iris,vec2(.5)).r;
      float lum=dot(max(col,vec3(0.)),vec3(.2126,.7152,.0722));
      col*=mix(vec3(.75,.84,1.05),vec3(1.10,1.03,.96),smoothstep(.01,.64,lum));
      col+=vec3(.002,.004,.009)*(1.-smoothstep(.0,.13,lum));
      col*=1.-vignette*smoothstep(.08,1.,radius2);
    }else{
      float lum=dot(max(col,vec3(0.)),vec3(.2126,.7152,.0722));
      // Muted blues, but lamps and fire keep their colour.
      col=mix(vec3(lum),col,mix(chroma,warm,smoothstep(-.02,.08,col.r-col.b)));
      col*=mix(shade,shine,smoothstep(.01,.42,lum));
      col*=1.-.68*dot(q,q);
    }
    col=pow(max(col,vec3(.0)),vec3(1.035,1.015,.983));
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    // Grain sits in the middle tones, as in a print, and also hides banding.
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy+grainPhase*5.588,vec2(.06711056,.00583715))));
    float tone=dot(gl_FragColor.rgb,vec3(.333));
    gl_FragColor.rgb+=(grain-.5)*(.007+.02*tone*(1.-tone)*(1.+lens));
   }`,
    }),
  )
  const size = new T.Vector2()
  const sunRay = new T.Vector3(),
    lightRay = new T.Vector3(),
    offset = new T.Vector2()
  const straight = new T.Matrix4(),
    straightInverse = new T.Matrix4()
  const lastEye = new T.Vector3(),
    lastView = new T.Quaternion(),
    view = new T.Quaternion()
  let count = 0,
    before = 0,
    first = true
  const none: Rigid[] = []
  function present(
    scene: T.Scene,
    camera: T.PerspectiveCamera,
    night: boolean,
    profile?: Profile,
    sun?: T.DirectionalLight,
    interiorSun = false,
    level = profile?.loadLevel ?? 0,
    rigid = none,
    fixed?: T.Vector2,
  ) {
    if (fixed) size.copy(fixed)
    else renderer.getDrawingBufferSize(size)
    const { x: width, y: height } = size
    // Under heavy load a dense screen gets a smaller scene. The history keeps
    // full size, so successive pictures still add up to nearly the full detail.
    const scale = fixed ? 1 : sharpShare(renderer.getPixelRatio(), level, true, phone)
    const w = Math.max(1, Math.round(width * scale)),
      h = Math.max(1, Math.round(height * scale))
    // Under load the temporal history smooths edges on its own.
    setSamples(frame, level ? 0 : 4)
    if (w !== frame.width || h !== frame.height) frame.setSize(w, h)
    shared.depthFrame.value = frame.depthTexture
    shared.colorFrame.value = frame.texture
    const time = performance.now(),
      dt = Math.min(0.1, Math.max(0.004, (time - before) / 1000))
    before = time
    count++

    camera.updateMatrixWorld()
    // A cut or a doorway into another set of coordinates is not motion.
    view.setFromRotationMatrix(camera.matrixWorld)
    lightRay.setFromMatrixPosition(camera.matrixWorld)
    const cut = first || lightRay.distanceTo(lastEye) > (profile ? 1.1 : 4) || view.angleTo(lastView) > 0.6
    lastEye.copy(lightRay)
    lastView.copy(view)
    if (cut) motion.reset()

    straight.copy(camera.projectionMatrix)
    straightInverse.copy(camera.projectionMatrixInverse)
    const [jx, jy] = jitterAt(count, level === 2 ? 24 : 16)
    offset.set(jx / w, jy / h)
    const e = camera.projectionMatrix.elements
    // Clip z is negative ahead of the camera, hence the sign.
    e[8] -= 2 * offset.x
    e[9] -= 2 * offset.y
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    shared.pixel.value.set(1 / w, 1 / h)
    shared.nearClip.value = camera.near
    shared.phase.value = count % 64
    shared.lensMap.value.set(2 / e[0], 2 / e[5], (e[8] - 1) / e[0], (e[9] - 1) / e[5])
    try {
      renderer.setRenderTarget(frame)
      reportSurfaces(true, count % 64)
      try {
        renderer.render(scene, camera)
      } finally {
        reportSurfaces(false)
      }
      motion.draw(scene, camera, straight, frame, rigid, level ? 45 : 110)
      u.sunPoint.value.set(-1, -1)
      light.uniforms.shafts.value = false
      let ray: T.Vector3 | null = null
      if (sun && sun.intensity > 0) {
        lightRay.subVectors(sun.position, sun.target.position).transformDirection(camera.matrixWorldInverse)
        ray = lightRay
        if (profile && !night) {
          sunRay.copy(lightRay)
          if (sunRay.z < -0.1) {
            sunRay.applyMatrix4(straight)
            u.sunPoint.value.set(sunRay.x * 0.5 + 0.5, sunRay.y * 0.5 + 0.5)
          }
          if (profile.shafts && interiorSun && sun.shadow.map?.depthTexture) {
            beams.draw(renderer, frame, sun, camera, count % 64)
            light.uniforms.shafts.value = true
          }
        }
      }
      shade.draw(frame, ray, level)
      mirror.draw(frame, level)
      light.draw(frame)
    } finally {
      camera.projectionMatrix.copy(straight)
      camera.projectionMatrixInverse.copy(straightInverse)
    }
    history.draw(
      frame,
      light.target.texture,
      motion.target.texture,
      width,
      height,
      offset,
      first || (cut && !profile),
    )
    first = false
    // Half a turn of the shutter, whatever the refresh rate of the screen.
    const open = profile ? profile.motionBlur * 0.5 : 0.8
    const picture = shutter.draw(
      history.target,
      motion.target.texture,
      frame.depthTexture,
      camera.near,
      cut && !fixed ? 0 : Math.min(1.6, (open * 0.0167) / dt),
      count,
    )
    halo.draw(picture, width, height)
    const range = profile ? (night ? [0.95, 1.15] : [0.86, 1.5]) : [1, 1]
    iris.draw(halo.overview, cut ? 10 : dt, range[0], range[1])
    u.colorFrame.value = picture
    u.halo.value = halo.texture
    u.iris.value = iris.texture
    u.pixel.value.set(1 / width, 1 / height)
    u.lens.value = profile?.lens ?? 0
    u.vignette.value = profile?.vignette ?? 0
    u.sharpness.value = profile?.sharpness ?? 0
    u.grainPhase.value = count % 64
    u.tour.value = !!profile
    u.glow.value = profile ? (night ? 0.17 : camera.near < 0.1 ? 0.16 : 0.08) : night ? 0.19 : 0.1
    // The title picture stays on the canvas while the rooms are rehearsed. It
    // has already used this last pass.
    if (rehearsing) return
    renderer.setRenderTarget(null)
    grade.render(renderer)
  }
  present.rehearse = (on: boolean) => {
    rehearsing = on
  }
  present.release = () => {
    // The simple picture uses none of these passes. Keep the tiny exposure
    // history so returning to full quality starts at the same brightness.
    frame.setSize(1, 1)
    motion.target.setSize(1, 1)
    shade.target.setSize(1, 1)
    mirror.target.setSize(1, 1)
    light.target.setSize(1, 1)
    beams.release()
    history.release()
    shutter.release()
    halo.release()
    first = true
  }
  const tiny = new T.Vector2(8, 8)
  // Compile every pass and the surface receivers against a tiny picture
  // while the first passage is already visible.
  // Forget the last picture, for one that was only submitted and never drawn.
  present.restart = () => {
    first = true
  }
  present.preparePassage = (scene: T.Scene, eye: T.PerspectiveCamera, sun: T.DirectionalLight) => {
    const profile = { lens: 1, sharpness: 0, shafts: true, vignette: 0, loadLevel: 0, motionBlur: 1 }
    rehearsing = true
    try {
      present(scene, eye, false, profile, sun, true, 0, none, tiny)
    } finally {
      rehearsing = false
    }
    motion.prepare(eye)
    first = true
  }
  return present
}
