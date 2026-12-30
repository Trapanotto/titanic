import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { screenVertex } from './scattering.ts'

export function screenPass(uniforms: Record<string, T.IUniform>, fragmentShader: string) {
  return new FullScreenQuad(
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: screenVertex,
      fragmentShader: 'varying vec2 coord;\n' + fragmentShader,
    }),
  )
}

// Halton points in bases 2 and 3, as offsets within one pixel.
function radical(i: number, base: number) {
  let f = 1,
    r = 0
  while (i > 0) {
    f /= base
    r += f * (i % base)
    i = Math.floor(i / base)
  }
  return r
}
export const jitterAt = (frame: number, count = 16) => {
  const i = (frame % count) + 1
  return [radical(i, 2) - 0.5, radical(i, 3) - 0.5] as const
}

// A large part of the picture that moves as one piece, such as either half of
// the ship. Pixels inside its box follow its motion without a second draw.
export type Rigid = { node: T.Object3D; min: T.Vector3; max: T.Vector3 }

export function shipHalves(parts: T.Object3D[]): Rigid[] {
  return parts.map((node) => {
    node.updateWorldMatrix(true, true)
    const box = new T.Box3().setFromObject(node).applyMatrix4(node.matrixWorld.clone().invert())
    return { node, min: box.min, max: box.max }
  })
}

// People drawn many at a time, each with a movement of its own. Their geometry
// carries where each stood in the previous picture, as the attribute `was`.
export const paced = new Set<T.InstancedMesh>()

// People whose joints are the bones of one mesh. Where each joint was in the
// previous picture is kept here, so a swinging arm has a motion of its own.
export const jointed = new Set<T.SkinnedMesh>()
type Pose = { before: T.DataTexture; now: Float32Array; turn: number; moved: boolean }
class Poses {
  private poses = new WeakMap<T.Skeleton, Pose>()
  private turn = 0
  next() {
    this.turn++
  }
  // Call once the present picture has been drawn.
  // Movements below `least` metres would not show.
  of(skeleton: T.Skeleton, least: number) {
    const { boneTexture, boneMatrices } = skeleton
    if (!boneTexture || !boneMatrices) return
    const { width, height } = boneTexture.image
    let pose = this.poses.get(skeleton)
    if (!pose || pose.now.length !== width * height * 4) {
      pose?.before.dispose()
      const before = new T.DataTexture(
        new Float32Array(width * height * 4),
        width,
        height,
        T.RGBAFormat,
        T.FloatType,
      )
      this.poses.set(
        skeleton,
        (pose = { before, now: new Float32Array(width * height * 4), turn: -9, moved: false }),
      )
    }
    if (pose.turn === this.turn) return pose
    const { now, before } = pose,
      old = before.image.data as Float32Array
    const known = pose.turn === this.turn - 1
    pose.turn = this.turn
    pose.moved = false
    if (known)
      for (let i = 0; i < boneMatrices.length; i++)
        if (Math.abs(now[i] - boneMatrices[i]) > least) {
          pose.moved = true
          break
        }
    if (pose.moved) {
      old.set(now)
      before.needsUpdate = true
    }
    now.set(boneMatrices)
    return pose
  }
}

const maxRigid = 2
// Find objects whose pose has changed since the last picture. A complete look
// through the scene costs too much for every frame, so it is spread out.
class Movers {
  private seen = new WeakMap<T.Object3D, Float32Array>()
  private active = new Map<T.Mesh, { before: T.Matrix4; now: T.Matrix4; rest: number }>()
  private queue: T.Object3D[] = []
  clear() {
    this.active.clear()
    this.queue.length = 0
  }
  update(scene: T.Scene, skip: Set<T.Object3D>) {
    for (const [mesh, m] of this.active) {
      m.before.copy(m.now)
      m.now.copy(mesh.matrixWorld)
      m.rest = m.before.equals(m.now) ? m.rest + 1 : 0
      if (m.rest > 40) this.active.delete(mesh)
    }
    if (!this.queue.length) for (const c of scene.children) this.queue.push(c)
    for (let budget = 900; budget > 0 && this.queue.length; budget--) {
      const node = this.queue.pop()!
      if (!node.visible || skip.has(node) || jointed.has(node as T.SkinnedMesh)) continue
      for (const c of node.children) this.queue.push(c)
      if (!(node instanceof T.Mesh) || Array.isArray(node.material) || node.material.transparent) continue
      const e = node.matrixWorld.elements
      const old = this.seen.get(node)
      if (!old) this.seen.set(node, Float32Array.of(e[0], e[2], e[5], e[6], e[12], e[13], e[14]))
      else {
        const moved =
          Math.abs(old[4] - e[12]) + Math.abs(old[5] - e[13]) + Math.abs(old[6] - e[14]) > 0.0004 ||
          Math.abs(old[0] - e[0]) +
            Math.abs(old[1] - e[2]) +
            Math.abs(old[2] - e[5]) +
            Math.abs(old[3] - e[6]) >
            0.0006
        if (moved) {
          old.set([e[0], e[2], e[5], e[6], e[12], e[13], e[14]])
          if (!this.active.has(node))
            this.active.set(node, {
              before: node.matrixWorld.clone(),
              now: node.matrixWorld.clone(),
              rest: 0,
            })
        }
      }
    }
  }
  *moving() {
    for (const [mesh, m] of this.active) if (!m.rest) yield { mesh, before: m.before }
  }
}

function shown(node: T.Object3D | null) {
  for (; node; node = node.parent) if (!node.visible) return false
  return true
}

// Where was each pixel in the previous picture? The camera alone answers that
// for the resting world, boxes for the ship, and a small extra draw for people,
// doors and machinery.
export function velocityPass(renderer: T.WebGLRenderer) {
  const target = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    format: T.RGFormat,
    depthBuffer: false,
  })
  target.texture.minFilter = target.texture.magFilter = T.NearestFilter
  const boxes = () => Array.from({ length: maxRigid }, () => new T.Vector3())
  const frames = () => Array.from({ length: maxRigid }, () => new T.Matrix4())
  const u = {
    depthFrame: { value: null as T.Texture | null },
    colorFrame: { value: null as T.Texture | null },
    toWorld: { value: new T.Matrix4() },
    steady: { value: new T.Matrix4() },
    before: { value: new T.Matrix4() },
    rigid: { value: 0 },
    inverse: { value: frames() },
    earlier: { value: frames() },
    low: { value: boxes() },
    high: { value: boxes() },
  }
  const still = screenPass(
    u,
    `uniform highp sampler2D depthFrame; uniform sampler2D colorFrame;
    uniform mat4 toWorld,steady,before,inverse[${maxRigid}],earlier[${maxRigid}];
    uniform vec3 low[${maxRigid}],high[${maxRigid}];
    uniform int rigid;
    void main(){
      vec4 p=toWorld*vec4(vec3(coord,textureLod(depthFrame,coord,0.).r)*2.-1.,1.);
      vec3 world=p.xyz/p.w;
      vec4 now=steady*vec4(world,1.);
      // The sea carries no surface record. It must not move with the hull.
      if(rigid>0 && textureLod(colorFrame,coord,0.).a>1.75){
        for(int i=0;i<${maxRigid};++i){
          if(i>=rigid) break;
          vec3 q=(inverse[i]*vec4(world,1.)).xyz;
          if(all(greaterThan(q,low[i])) && all(lessThan(q,high[i]))){ world=(earlier[i]*vec4(q,1.)).xyz; break; }
        }
      }
      vec4 past=before*vec4(world,1.);
      gl_FragColor=vec4((now.xy/now.w-past.xy/past.w)*.5,0.,1.);
    }`,
  )
  const drawing = new T.ShaderMaterial({
    uniforms: {
      depthFrame: { value: null as T.Texture | null },
      pixel: { value: new T.Vector2() },
      steady: { value: new T.Matrix4() },
      earlier: { value: new T.Matrix4() },
      posture: { value: null as T.Texture | null },
    },
    vertexShader: `uniform mat4 steady,earlier; varying vec4 now,past;
      #ifdef POSED
        uniform highp sampler2D posture;
        mat4 joint(float i){
          int w=textureSize(posture,0).x, j=int(i)*4, x=j%w, y=j/w;
          return mat4(texelFetch(posture,ivec2(x,y),0),texelFetch(posture,ivec2(x+1,y),0),texelFetch(posture,ivec2(x+2,y),0),texelFetch(posture,ivec2(x+3,y),0));
        }
      #endif
      #ifdef PACED
        attribute mat4 was;
      #endif
      #include <common>
      #include <skinning_pars_vertex>
      void main(){
        vec3 transformed=position;
        #include <skinbase_vertex>
        #include <skinning_vertex>
        vec4 q=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          q=instanceMatrix*q;
        #endif
        now=steady*modelMatrix*q; past=earlier*q;
        #ifdef PACED
          past=earlier*was*vec4(transformed,1.);
        #endif
        #ifdef POSED
          vec4 rest=bindMatrix*vec4(position,1.);
          past=earlier*(joint(skinIndex.x)*rest*skinWeight.x+joint(skinIndex.y)*rest*skinWeight.y
            +joint(skinIndex.z)*rest*skinWeight.z+joint(skinIndex.w)*rest*skinWeight.w);
        #endif
        gl_Position=projectionMatrix*modelViewMatrix*q;
      }`,
    fragmentShader: `uniform highp sampler2D depthFrame; uniform vec2 pixel; varying vec4 now,past;
      void main(){
        // Something nearer covers this part. Compare instead of sharing the
        // depth buffer, which is being read here.
        if(gl_FragCoord.z>textureLod(depthFrame,gl_FragCoord.xy*pixel,0.).r+.00006*(1.02-gl_FragCoord.z)+.0000008) discard;
        gl_FragColor=vec4((now.xy/now.w-past.xy/past.w)*.5,0.,1.);
      }`,
    depthTest: false,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const pacing = drawing.clone()
  pacing.uniforms = drawing.uniforms
  pacing.defines = { PACED: 1 }
  const posing = drawing.clone()
  posing.uniforms = drawing.uniforms
  posing.defines = { POSED: 1 }
  const poses = new Poses()
  const stage = new T.Scene()
  stage.matrixWorldAutoUpdate = false
  const pool = new Map<string, T.Mesh[]>()
  const movers = new Movers()
  const viewProjection = new T.Matrix4(),
    previous = new T.Matrix4(),
    frustum = new T.Frustum(),
    sphere = new T.Sphere()
  const memory = Array.from({ length: maxRigid }, () => new T.Matrix4())
  const known = new Set<T.Object3D>()
  let fresh = true
  // Every number of facial expressions would need a program of its own. The
  // motion of the head is enough, so share the buffers without them.
  const faces = new WeakMap<T.BufferGeometry, T.BufferGeometry>()
  function plain(source: T.BufferGeometry) {
    if (!source.morphAttributes.position) return source
    let g = faces.get(source)
    if (!g) {
      g = new T.BufferGeometry()
      g.setIndex(source.index)
      for (const name of ['position', 'skinIndex', 'skinWeight'])
        if (source.attributes[name]) g.setAttribute(name, source.attributes[name])
      g.groups = source.groups
      faces.set(source, g)
    }
    return g
  }
  function proxy(source: T.Mesh, count: Map<string, number>) {
    const own = paced.has(source as T.InstancedMesh)
    const person = jointed.has(source as T.SkinnedMesh)
    const kind = own
      ? 'p'
      : person
        ? 'q'
        : source instanceof T.InstancedMesh
          ? 'i'
          : source instanceof T.SkinnedMesh
            ? 's'
            : 'm'
    const list = pool.get(kind) ?? []
    pool.set(kind, list)
    const n = count.get(kind) ?? 0
    count.set(kind, n + 1)
    let p = list[n]
    if (!p) {
      p =
        kind === 'i' || own
          ? new T.InstancedMesh(source.geometry, own ? pacing : drawing, 1)
          : kind === 's' || person
            ? new T.SkinnedMesh(source.geometry, person ? posing : drawing)
            : new T.Mesh(source.geometry, drawing)
      p.matrixAutoUpdate = p.matrixWorldAutoUpdate = p.frustumCulled = false
      p.onBeforeRender = () => {
        drawing.uniforms.earlier.value.copy(p.userData.earlier)
        drawing.uniforms.posture.value = p.userData.posture ?? null
        ;(own ? pacing : person ? posing : drawing).uniformsNeedUpdate = true
      }
      p.userData.earlier = new T.Matrix4()
      list.push(p)
    }
    p.geometry = plain(source.geometry)
    p.matrixWorld.copy(source.matrixWorld)
    if (source instanceof T.InstancedMesh && p instanceof T.InstancedMesh) {
      p.instanceMatrix = source.instanceMatrix
      p.count = source.count
    }
    if (source instanceof T.SkinnedMesh && p instanceof T.SkinnedMesh) {
      p.skeleton = source.skeleton
      p.bindMatrix.copy(source.bindMatrix)
      p.bindMatrixInverse.copy(source.bindMatrixInverse)
      p.bindMode = source.bindMode
      // Its shape may have left the memory of the page by now.
      p.boundingSphere = source.boundingSphere
    }
    return p
  }
  return {
    target,
    // Small programs for solid, repeated and jointed figures.
    prepare(camera: T.PerspectiveCamera) {
      const box = new T.BoxGeometry(0.01, 0.01, 0.01)
      const n = box.getAttribute('position').count
      box.setAttribute('skinIndex', new T.Uint16BufferAttribute(new Uint16Array(n * 4), 4))
      box.setAttribute('skinWeight', new T.Float32BufferAttribute(new Float32Array(n * 4), 4))
      const bone = new T.Bone(),
        bones = new T.Skeleton([bone]),
        figure = new T.SkinnedMesh(box, drawing)
      figure.bind(bones)
      const person = new T.SkinnedMesh(box, posing)
      person.bind(bones)
      const list = [new T.Mesh(box, drawing), new T.InstancedMesh(box, drawing, 1), figure, person]
      for (const m of list) m.frustumCulled = false
      stage.children = list
      renderer.setRenderTarget(target)
      renderer.render(stage, camera)
      stage.children = []
      bones.dispose()
      box.dispose()
    },
    // Call after a cut: there is no meaningful motion across it.
    reset() {
      fresh = true
      movers.clear()
    },
    draw(
      scene: T.Scene,
      camera: T.PerspectiveCamera,
      steady: T.Matrix4,
      frame: T.WebGLRenderTarget,
      rigid: Rigid[],
      reach: number,
    ) {
      target.setSize(frame.width, frame.height)
      viewProjection.multiplyMatrices(steady, camera.matrixWorldInverse)
      if (fresh) {
        previous.copy(viewProjection)
        rigid.forEach(({ node }, i) => memory[i].copy(node.matrixWorld))
      }
      known.clear()
      u.rigid.value = rigid.length
      rigid.forEach(({ node, min, max }, i) => {
        known.add(node)
        u.inverse.value[i].copy(node.matrixWorld).invert()
        u.earlier.value[i].copy(memory[i])
        u.low.value[i].copy(min)
        u.high.value[i].copy(max)
        memory[i].copy(node.matrixWorld)
      })
      u.depthFrame.value = drawing.uniforms.depthFrame.value = frame.depthTexture
      u.colorFrame.value = frame.texture
      // The depth was drawn with the shifted projection. Undo exactly that.
      u.toWorld.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse)
      u.steady.value.copy(viewProjection)
      u.before.value.copy(previous)
      renderer.setRenderTarget(target)
      still.render(renderer)
      movers.update(scene, known)
      stage.children.length = 0
      frustum.setFromProjectionMatrix(viewProjection)
      const count = new Map<string, number>()
      poses.next()
      for (const mesh of jointed) {
        if (stage.children.length > 160) break
        if (!mesh.layers.test(camera.layers) || !shown(mesh)) continue
        sphere.copy(mesh.boundingSphere!).applyMatrix4(mesh.matrixWorld)
        const far = sphere.center.distanceTo(camera.position) - sphere.radius
        if (far > reach) continue
        if (!frustum.intersectsSphere(sphere)) continue
        const pose = poses.of(mesh.skeleton, Math.max(0.00015, far * 0.00025))
        if (!pose?.moved) continue
        const p = proxy(mesh, count)
        p.userData.earlier.copy(previous)
        p.userData.posture = pose.before
        stage.children.push(p)
      }
      for (const { mesh, before } of movers.moving()) {
        if (stage.children.length > 160) break
        if (!mesh.layers.test(camera.layers) || !shown(mesh)) continue
        const g = mesh.geometry
        if (!g.boundingSphere && !(mesh as T.SkinnedMesh).boundingSphere) g.computeBoundingSphere()
        sphere
          .copy((mesh as T.SkinnedMesh).boundingSphere ?? g.boundingSphere!)
          .applyMatrix4(mesh.matrixWorld)
        if (!(mesh instanceof T.InstancedMesh) && mesh.frustumCulled && !frustum.intersectsSphere(sphere))
          continue
        // A button on a distant coat covers a few pixels. The colour limits
        // of the history deal with it.
        const far = sphere.center.distanceTo(camera.position) - sphere.radius
        if (far > reach || sphere.radius < far * 0.009) continue
        const p = proxy(mesh, count)
        p.userData.earlier.multiplyMatrices(previous, before)
        stage.children.push(p)
      }
      for (const mesh of paced) {
        if (!mesh.layers.test(camera.layers) || !shown(mesh)) continue
        const p = proxy(mesh, count)
        p.userData.earlier.multiplyMatrices(previous, mesh.matrixWorld)
        stage.children.push(p)
      }
      if (stage.children.length) {
        drawing.uniforms.pixel.value.set(1 / frame.width, 1 / frame.height)
        drawing.uniforms.steady.value.copy(viewProjection)
        const { autoClear } = renderer
        const shadow = renderer.shadowMap.autoUpdate
        renderer.autoClear = renderer.shadowMap.autoUpdate = false
        renderer.render(stage, camera)
        renderer.autoClear = autoClear
        renderer.shadowMap.autoUpdate = shadow
      }
      previous.copy(viewProjection)
      fresh = false
      return stage.children.length
    },
  }
}

// Resolve the shifted samples of successive pictures into one. The history is
// followed along the motion and kept within the colours found around the
// pixel now, which removes trails where something has been uncovered. It has
// the output size even when the scene itself is drawn smaller.
export function temporalResolve(renderer: T.WebGLRenderer) {
  const make = () =>
    new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false, generateMipmaps: false })
  let [history, output] = [make(), make()]
  const u = {
    picture: { value: null as T.Texture | null },
    past: { value: null as T.Texture | null },
    velocity: { value: null as T.Texture | null },
    depthFrame: { value: null as T.Texture | null },
    colorFrame: { value: null as T.Texture | null },
    pixel: { value: new T.Vector2() },
    size: { value: new T.Vector2() },
    offset: { value: new T.Vector2() },
    fresh: { value: true },
  }
  const pass = screenPass(
    u,
    `uniform sampler2D picture,past,velocity,colorFrame; uniform highp sampler2D depthFrame;
    uniform vec2 pixel,size,offset; uniform bool fresh;
    vec3 squeeze(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}
    vec3 release(vec3 c){return c/max(1e-3,1.-max(c.r,max(c.g,c.b)));}
    vec3 opponent(vec3 c){return vec3(.25*c.r+.5*c.g+.25*c.b,.5*(c.r-c.b),-.25*c.r+.5*c.g-.25*c.b);}
    vec3 primary(vec3 c){return vec3(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z);}
    vec3 now(vec2 uv){return opponent(squeeze(max(textureLod(picture,uv,0.).rgb,vec3(0.))));}
    // Catmull-Rom from five bilinear reads. Plain filtering would blur the
    // rigging a little more with every picture.
    vec3 before(vec2 uv){
      vec2 p=uv*size, c=floor(p-.5)+.5, f=p-c;
      vec2 w0=f*(-.5+f*(1.-.5*f)), w1=1.+f*f*(-2.5+1.5*f), w2=f*(.5+f*(2.-1.5*f)), w3=f*f*(-.5+.5*f);
      vec2 w12=w1+w2, t12=(c+w2/w12)/size, t0=(c-1.)/size, t3=(c+2.)/size;
      vec4 s=vec4(textureLod(past,vec2(t12.x,t0.y),0.).rgb,1.)*w12.x*w0.y
        +vec4(textureLod(past,vec2(t0.x,t12.y),0.).rgb,1.)*w0.x*w12.y
        +vec4(textureLod(past,t12,0.).rgb,1.)*w12.x*w12.y
        +vec4(textureLod(past,vec2(t3.x,t12.y),0.).rgb,1.)*w3.x*w12.y
        +vec4(textureLod(past,vec2(t12.x,t3.y),0.).rgb,1.)*w12.x*w3.y;
      return max(s.rgb/s.a,vec3(0.));
    }
    void main(){
      vec2 uv=coord+offset;
      vec3 centre=now(uv);
      if(fresh){ gl_FragColor=vec4(release(primary(centre)),1.); return; }
      vec3 sum=centre, squares=centre*centre, low=centre, high=centre;
      // Take the motion of the nearest neighbour, so the edge of a moving
      // figure is anti-aliased along with the figure.
      float nearest=textureLod(depthFrame,coord,0.).r;
      vec2 closest=coord;
      for(int i=0;i<8;++i){
        vec2 d=i<4 ? vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.) : i<6 ? vec2(float(i-4)*2.-1.,0.) : vec2(0.,float(i-6)*2.-1.);
        vec3 c=now(uv+d*pixel);
        sum+=c; squares+=c*c; low=min(low,c); high=max(high,c);
        float z=textureLod(depthFrame,coord+d*pixel,0.).r;
        if(z<nearest){ nearest=z; closest=coord+d*pixel; }
      }
      vec2 motion=textureLod(velocity,closest,0.).rg;
      vec2 origin=coord-motion;
      float travel=length(motion*size);
      if(any(lessThan(origin,vec2(0.))) || any(greaterThan(origin,vec2(1.)))){
        gl_FragColor=vec4(release(primary(centre)),1.); return;
      }
      vec3 mean=sum/9., spread=sqrt(max(squares/9.-mean*mean,vec3(0.)));
      vec3 old=opponent(squeeze(before(origin)));
      // Clip towards the mean instead of clamping each channel: no hue shift.
      vec3 reach=spread*mix(1.35,.95,smoothstep(.5,12.,travel))+vec3(.0012);
      vec3 q=(old-mean)/reach;
      float m=max(abs(q.x),max(abs(q.y),abs(q.z)));
      if(m>1.) old=mean+(old-mean)/m;
      float share=mix(.065,.14,smoothstep(.4,18.,travel));
      // Waves and caustics move in ways no motion record describes.
      if(textureLod(colorFrame,coord,0.).a<1.75 && nearest<.9999999) share=max(share,.24);
      // A bright spark that only exists in one sample must not flash.
      share*=1./(1.+1.4*max(0.,centre.x-high.x*.5-mean.x*.5));
      gl_FragColor=vec4(release(primary(mix(old,centre,share))),1.);
    }`,
  )
  return {
    get texture() {
      return output.texture
    },
    release() {
      output.setSize(1, 1)
      history.setSize(1, 1)
    },
    get target() {
      return output
    },
    draw(
      frame: T.WebGLRenderTarget,
      picture: T.Texture,
      velocity: T.Texture,
      width: number,
      height: number,
      offset: T.Vector2,
      fresh: boolean,
    ) {
      if (output.width !== width || output.height !== height) {
        output.setSize(width, height)
        history.setSize(width, height)
        fresh = true
      }
      ;[history, output] = [output, history]
      u.picture.value = picture
      u.past.value = history.texture
      u.velocity.value = velocity
      u.depthFrame.value = frame.depthTexture
      u.colorFrame.value = frame.texture
      u.pixel.value.set(1 / frame.width, 1 / frame.height)
      u.size.value.set(width, height)
      // Undo the shift only when enlarging. At equal size every pixel keeps
      // its own untouched sample.
      u.offset.value.copy(frame.width === width ? offset.set(0, 0) : offset)
      u.fresh.value = fresh
      renderer.setRenderTarget(output)
      pass.render(renderer)
      return output.texture
    },
  }
}

// Smear along the motion for the time a shutter would have been open.
export function motionBlur(renderer: T.WebGLRenderer) {
  const make = (type: T.TextureDataType, format: T.PixelFormat = T.RGBAFormat) =>
    new T.WebGLRenderTarget(1, 1, { type, format, depthBuffer: false })
  const tiles = make(T.HalfFloatType),
    output = make(T.HalfFloatType)
  tiles.texture.minFilter = tiles.texture.magFilter = T.NearestFilter
  const cell = 24
  const gather = {
    velocity: { value: null as T.Texture | null },
    size: { value: new T.Vector2() },
    amount: { value: 1 },
  }
  // The strongest motion within each tile, limited to the tile size.
  const strongest = screenPass(
    gather,
    `uniform sampler2D velocity; uniform vec2 size; uniform float amount;
    void main(){
      vec2 best=vec2(0.); float top=0.;
      vec2 corner=floor(gl_FragCoord.xy)*${cell}.;
      for(int y=0;y<6;++y)for(int x=0;x<6;++x){
        vec2 v=textureLod(velocity,(corner+(vec2(float(x),float(y))+.5)*${cell / 6}.)/size,0.).rg*size*amount;
        float l=dot(v,v);
        if(l>top){top=l;best=v;}
      }
      float l=sqrt(top);
      gl_FragColor=vec4(best*min(1.,${cell}./max(l,1e-4)),0.,1.);
    }`,
  )
  const u = {
    picture: { value: null as T.Texture | null },
    velocity: gather.velocity,
    tiles: { value: tiles.texture },
    depthFrame: { value: null as T.Texture | null },
    size: gather.size,
    amount: gather.amount,
    nearClip: { value: 0.1 },
    phase: { value: 0 },
  }
  const smear = screenPass(
    u,
    `uniform sampler2D picture,velocity,tiles; uniform highp sampler2D depthFrame;
    uniform vec2 size; uniform float amount,nearClip,phase;
    float depth(vec2 p){return nearClip/(1.-textureLod(depthFrame,p,0.).x+nearClip/5400.);}
    void main(){
      vec3 centre=textureLod(picture,coord,0.).rgb;
      ivec2 at=ivec2(gl_FragCoord.xy)/${cell}, limit=textureSize(tiles,0)-1;
      vec2 path=vec2(0.); float top=0.;
      for(int y=-1;y<=1;++y)for(int x=-1;x<=1;++x){
        vec2 v=texelFetch(tiles,clamp(at+ivec2(x,y),ivec2(0),limit),0).rg;
        float l=dot(v,v);
        if(l>top){top=l;path=v;}
      }
      if(top<.6){gl_FragColor=vec4(centre,1.);return;}
      float noise=fract(52.982*fract(dot(gl_FragCoord.xy+phase*5.588,vec2(.06711056,.00583715))))-.5;
      float d=depth(coord);
      float own=min(${cell}.,length(textureLod(velocity,coord,0.).rg*size*amount));
      vec3 sum=centre; float weight=1.;
      for(int i=0;i<14;++i){
        float t=(float(i)+.5+noise)/14.-.5;
        vec2 off=path*t, uv=coord+off/size;
        float z=depth(uv), away=length(off);
        float speed=min(${cell}.,length(textureLod(velocity,uv,0.).rg*size*amount));
        float front=clamp(1.-(z-d)/(.03*d+.02),0.,1.), back=clamp(1.-(d-z)/(.03*d+.02),0.,1.);
        // A sample counts when it smears across this pixel or when this
        // pixel itself moves over what lies behind it.
        float w=front*clamp(1.+speed*.5-away,0.,1.)+back*clamp(1.+own*.5-away,0.,1.)*(1.-front*.5);
        sum+=textureLod(picture,uv,0.).rgb*w; weight+=w;
      }
      gl_FragColor=vec4(sum/weight,1.);
    }`,
  )
  return {
    release() {
      output.setSize(1, 1)
      tiles.setSize(1, 1)
    },
    draw(
      picture: T.WebGLRenderTarget,
      velocity: T.Texture,
      depth: T.Texture | null,
      near: number,
      amount: number,
      phase: number,
    ) {
      if (amount < 0.01) return picture.texture
      const { width, height } = picture
      output.setSize(width, height)
      tiles.setSize(Math.ceil(width / cell), Math.ceil(height / cell))
      gather.velocity.value = velocity
      gather.size.value.set(width, height)
      gather.amount.value = amount
      u.picture.value = picture.texture
      u.depthFrame.value = depth
      u.nearClip.value = near
      u.phase.value = phase % 64
      renderer.setRenderTarget(tiles)
      strongest.render(renderer)
      renderer.setRenderTarget(output)
      smear.render(renderer)
      return output.texture
    },
  }
}
