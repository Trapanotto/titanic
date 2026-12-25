import * as T from 'three'
import { screenPass } from './temporal.ts'

// How much of the room's light reaches a point, worked out ahead: beneath a
// table, behind a cupboard or in a corner it is less than in the open. The lamps
// on board cast no shadows of their own, and the simple picture has nothing else
// that would tell.
//
// Two pictures of the place, straight down from the lintels and straight up from
// the floor, give the solid part above every point. From them the graphics chip
// fills a small block of measuring points around the visitor, a slice per picture.
const side = 20,
  tall = 2.4,
  across = 96,
  slices = 12,
  lintel = 2.06

const frame = new Float32Array(16),
  // Not a vector: Three.js would hand every material a copy.
  measure = new Float32Array(2)
let patched = false
export const shadeEnd = `
#if defined(STANDARD) && !defined(BARE_SURFACE)
  if(roomShade.x>0.){
    float shadeUp=dot(geometryNormal,viewMatrix[1].xyz);
    vec3 shadeAt=(shadeFrame*vec4(geometryPosition+geometryNormal*.17,1.)).xyz;
    vec3 shadeRim=min(shadeAt,1.-shadeAt);
    if(min(min(shadeRim.x,shadeRim.y),shadeRim.z+.12)>0.){
      vec2 open=texture(shadeBlock,vec3(shadeAt.xy,clamp(shadeAt.z,.04,.96))).rg;
      float reach=mix(open.g,open.r,shadeUp*.5+.5);
      // The light sent back by all the surfaces around has no direction and hides
      // most of this. Drawn at its true strength nobody would see it.
      reach=mix(1.,max(.42,pow(min(1.,reach*1.04),2.6)),smoothstep(0.,.06,min(shadeRim.x,shadeRim.y))*roomShade.x);
      irradiance*=reach; iblIrradiance*=reach; radiance*=mix(1.,reach,.5);
      reflectedLight.directDiffuse*=mix(1.,reach,roomShade.y);
      reflectedLight.directSpecular*=mix(1.,reach,roomShade.y);
    }
  }
#endif
`
export function roomShade(renderer: T.WebGLRenderer, scene: T.Scene, main: () => boolean) {
  const volume = () => {
    const t = new T.WebGL3DRenderTarget(across, across, slices, {
      depthBuffer: false,
      generateMipmaps: false,
    })
    t.texture.minFilter = t.texture.magFilter = T.LinearFilter
    t.texture.name = 'Light that reaches a point'
    return t
  }
  // The one on show, and the next one in the making.
  const shown = volume(),
    draft = volume()
  // Three.js hands every material its own copies of colours and pictures. This
  // one has to remain the same for all of them.
  Object.defineProperty(shown.texture, 'isTexture', { value: false })
  const u3 = { block: { value: draft.texture }, z: { value: 0 } }
  const copy = screenPass(
    u3,
    'uniform highp sampler3D block; uniform float z; void main(){ gl_FragColor=texture(block,vec3(coord,z)); }',
  )
  if (!patched) {
    patched = true
    const c = T.ShaderChunk
    c.lights_pars_begin += `
#ifdef STANDARD
  uniform highp sampler3D shadeBlock;
  uniform mat4 shadeFrame;
  uniform vec2 roomShade;
#endif
`
    c.lights_fragment_end = shadeEnd + c.lights_fragment_end
    for (const id of ['standard', 'physical'] as const)
      Object.assign(T.ShaderLib[id].uniforms, {
        shadeBlock: { value: shown.texture },
        shadeFrame: { value: frame },
        roomShade: { value: measure },
      })
  }
  const picture = () =>
    new T.WebGLRenderTarget(256, 256, {
      type: T.HalfFloatType,
      minFilter: T.NearestFilter,
      magFilter: T.NearestFilter,
      generateMipmaps: false,
    })
  const above = picture(),
    below = picture()
  const heights = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader: `
      #include <common>
      #include <batching_pars_vertex>
      #include <skinning_pars_vertex>
      varying float height;
      void main(){
        #include <batching_vertex>
        #include <skinbase_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        vec4 at=vec4(transformed,1.);
        #ifdef USE_BATCHING
          at=batchingMatrix*at;
        #endif
        #ifdef USE_INSTANCING
          at=instanceMatrix*at;
        #endif
        at=modelMatrix*at; height=at.y; gl_Position=projectionMatrix*viewMatrix*at;
      }`,
    // The inside of something means that the picture was taken from within it.
    fragmentShader: `varying float height; void main(){ gl_FragColor=vec4(height,gl_FrontFacing?0.:1.,0.,1.); }`,
  })
  const u = {
    top: { value: above.texture },
    bottom: { value: below.texture },
    base: { value: 0 },
    y: { value: 0 },
  }
  const trace = screenPass(
    u,
    `uniform sampler2D top,bottom; uniform float base,y;
    bool solid(vec3 p){
      vec2 q=p.xz/${side.toFixed(1)}+.5;
      vec2 h=texture2D(top,vec2(q.x,1.-q.y)).xy;
      if(h.y>.5)return true;
      float u=texture2D(bottom,q).x-base;
      return p.y<h.x-base&&p.y>u;
    }
    void main(){
      vec3 at=vec3((coord-.5)*${side.toFixed(1)},y).xzy;
      vec2 sum=vec2(0.),all=vec2(0.);
      // Never seen, but it blends into the points beside it.
      if(solid(at)){ gl_FragColor=vec4(.93,.9,0.,1.); return; }
      for(int i=0;i<28;i++){
        float h=1.-(float(i)+.5)/14.,a=2.39996*float(i),r=sqrt(1.-h*h);
        vec3 d=vec3(cos(a)*r,h,sin(a)*r);
        float free=1.,t=.12;
        for(int k=0;k<9;k++){
          vec3 p=at+d*t;
          if(p.y<0.||p.y>${lintel.toFixed(2)})break;
          if(solid(p)){ free=smoothstep(.1,2.4,t)*.7; break; }
          t*=1.42;
        }
        vec2 w=vec2(max(0.,h+.25),max(0.,.6-h)); sum+=free*w; all+=w;
      }
      gl_FragColor=vec4(sum/all,0.,1.);
    }`,
  )
  // Whatever the chip held is gone after a lost context.
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    key = ''
    step = -1
    strength = 0
  })
  const camera = new T.OrthographicCamera(-side / 2, side / 2, side / 2, -side / 2, 0, 3)
  camera.layers.mask = 1
  const centre = new T.Vector3(1e6, 0, 0),
    next = new T.Vector3()
  let step = -1,
    key = '',
    wanted = '',
    strength = 0

  // Glass and soft contact shadows are no obstacles, people do not stay.
  function solids(work: () => void) {
    const hidden: T.Object3D[] = []
    const visit = (o: T.Object3D) => {
      if (!o.visible) return
      const m = (o as T.Mesh).material as T.Material | T.Material[] | undefined
      if (
        o.userData.identity !== undefined ||
        o.userData.role !== undefined ||
        (m && (Array.isArray(m) ? m[0] : m).transparent) ||
        (o as T.Points).isPoints ||
        (o as T.Sprite).isSprite
      ) {
        o.visible = false
        hidden.push(o)
      } else for (const c of o.children) visit(c)
    }
    for (const c of scene.children) visit(c)
    const { overrideMaterial, background } = scene,
      { autoUpdate } = renderer.shadowMap,
      target = renderer.getRenderTarget(),
      colour = renderer.getClearColor(new T.Color()),
      alpha = renderer.getClearAlpha()
    scene.overrideMaterial = heights
    scene.background = null
    renderer.shadowMap.autoUpdate = false
    try {
      work()
    } finally {
      scene.overrideMaterial = overrideMaterial
      scene.background = background
      renderer.shadowMap.autoUpdate = autoUpdate
      renderer.setRenderTarget(target)
      renderer.setClearColor(colour, alpha)
      for (const o of hidden) o.visible = true
    }
  }
  function survey(up: boolean) {
    const y = next.y + (up ? 0.07 : lintel)
    camera.position.set(next.x, y, next.z)
    camera.up.set(0, 0, up ? 1 : -1)
    camera.lookAt(next.x, y + (up ? 1 : -1), next.z)
    camera.updateMatrixWorld(true)
    solids(() => {
      renderer.setRenderTarget(up ? below : above)
      renderer.setClearColor(new T.Color(up ? 99 : -99, 0, 0), 1)
      renderer.clear()
      renderer.render(scene, camera)
    })
  }
  const place = new T.Matrix4(),
    turn = new T.Matrix4()
  const before = scene.onBeforeRender
  scene.onBeforeRender = function (...a) {
    before.apply(this, a)
    const on = strength > 0 && main() && scene.overrideMaterial === null
    measure[0] = on ? strength : 0
    measure[1] = 0.65
    if (!on) return
    // From the camera's space into the block, whose third axis points up.
    // prettier-ignore
    place.set(
      1 / side, 0, 0, 0.5 - centre.x / side,
      0, 0, 1 / side, 0.5 - centre.z / side,
      0, 1 / tall, 0, -centre.y / tall,
      0, 0, 0, 1,
    )
    turn.multiplyMatrices(place, (a[2] as T.Camera).matrixWorld).toArray(frame)
  }
  return {
    // How strongly it shows, 0 to switch it off.
    limit: 0.8,
    get settled() {
      return step < 0
    },
    // `floor` is the height of the floor beneath the visitor.
    update(at: T.Vector3, floor: number, spot: string, on: boolean, dt: number, rich = false) {
      if (!on) {
        strength = 0
        step = -1
        key = ''
        return
      }
      if (spot !== key) strength = 0
      else strength = Math.min(this.limit * (rich ? 0.6 : 1), strength + dt * 1.6)
      if (step < 0) {
        const far = Math.hypot(at.x - centre.x, at.z - centre.z)
        if (spot === key && far < side * 0.2 && Math.abs(floor - centre.y) < 0.5) return
        // Whole steps, so that a renewed block matches the old one.
        const cell = side / across
        next.set(Math.round(at.x / cell) * cell, floor, Math.round(at.z / cell) * cell)
        wanted = spot
        step = 0
      }
      if (spot !== wanted) {
        step = -1
        return
      }
      if (step < 2) survey(step === 1)
      else {
        const target = renderer.getRenderTarget()
        u.base.value = next.y
        for (let n = 0; n < 2 && step < slices + 2; n++) {
          u.y.value = ((step - 2 + 0.5) / slices) * tall
          renderer.setRenderTarget(draft, step - 2)
          trace.render(renderer)
          step++
        }
        if (step < slices + 2) {
          renderer.setRenderTarget(target)
          return
        }
        for (let n = 0; n < slices; n++) {
          u3.z.value = (n + 0.5) / slices
          renderer.setRenderTarget(shown, n)
          copy.render(renderer)
        }
        renderer.setRenderTarget(target)
        centre.copy(next)
        key = wanted
        step = -1
        return
      }
      step++
    },
  }
}
