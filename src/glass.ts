import * as T from 'three'
import { dress } from './tailoring.ts'
import { pi } from './craft.ts'

// Aperture expressed in the unscaled coordinate frame of the pane.
// The reflected camera looks along +Z, so its local right points towards -X.
export function reflectedView(
  cam: T.PerspectiveCamera,
  pane: T.Object3D,
  eye: T.Vector3,
  w: number,
  h: number,
) {
  const p = pane.worldToLocal(eye.clone())
  if (p.z < 0.012 || p.z > 35) return false
  cam.position.copy(pane.localToWorld(new T.Vector3(p.x, p.y, -p.z)))
  pane.getWorldQuaternion(cam.quaternion)
  cam.rotateY(pi)
  cam.near = p.z
  cam.far = p.z + 100
  cam.projectionMatrix.makePerspective(p.x - w / 2, p.x + w / 2, -p.y + h / 2, -p.y - h / 2, p.z, cam.far)
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
  cam.updateMatrixWorld()
  return true
}

// Linked rooms may expose several mirrors through open doors. Reuse a pool
// of HDR buffers across rooms, assigning a separate one to each visible pane.
export function lookingGlass(renderer: T.WebGLRenderer, scene: T.Scene) {
  const cam = new T.PerspectiveCamera()
  const pool: { target: T.WebGLRenderTarget; mat: T.ShaderMaterial; pane?: T.Mesh }[] = []
  let turn = 0
  const panes: T.Mesh[] = []
  const visible: T.Mesh[] = []
  const clip = new T.Frustum(),
    matrix = new T.Matrix4()
  function buffer() {
    const target = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: 2 })
    const mat = new T.ShaderMaterial({
      uniforms: { silver: { value: target.texture } },
      vertexShader: `varying vec2 coord;
   void main(){coord=vec2(1.-uv.x,uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 coord;
   uniform sampler2D silver;
   void main(){
     vec2 edge=min(coord,1.-coord);
     float rim=min(edge.x,edge.y);
     float cut=1.-smoothstep(.009,.012,rim);
     vec2 p=coord+.007*cut*sign(.5-coord)*step(edge,vec2(.012));
     vec3 reflection=texture2D(silver,p).rgb;
     reflection*=vec3(.89,.918,.91)*(1.-cut*.14);
     reflection+=cut*vec3(.108,.091,.067)*(.27+coord.y);
     gl_FragColor=vec4(reflection,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`,
    })
    return { target, mat }
  }
  const visitor = new T.Group()
  const { base, head, joints, blink } = dress(visitor, 0)
  visitor.visible = false
  scene.add(visitor)
  for (const { arm, elbow, s } of joints) {
    arm.rotation.z = s * 0.066
    elbow.rotation.x = -0.247
    elbow.rotation.y = -s * 0.25
  }
  return (
    room: T.Group,
    eye: T.PerspectiveCamera,
    yaw: number,
    pitch: number,
    time: number,
    high: boolean,
    walking: boolean,
    seated: boolean,
    crawl = 0,
  ) => {
    panes.length = visible.length = 0
    room.traverseVisible((o) => {
      if (o.userData.lookingGlass && o instanceof T.Mesh) panes.push(o)
    })
    if (!panes.length) return false
    eye.updateMatrixWorld()
    clip.setFromProjectionMatrix(matrix.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse))
    for (const pane of panes) {
      pane.updateWorldMatrix(true, false)
      if (!clip.intersectsObject(pane)) continue
      const [w, h] = pane.userData.lookingGlass
      if (!reflectedView(cam, pane, eye.position, w, h)) continue
      if (pane.userData.occluded?.(eye.position, pane)) continue
      visible.push(pane)
    }
    if (!visible.length) return false
    blink(time)
    visitor.rotation.y = yaw + pi
    visitor.position.copy(eye.position)
    visitor.translateZ(-0.105)
    visitor.position.y -= 1.633 - 0.547 * crawl
    visitor.translateZ(-0.587 * crawl)
    base.rotation.x = 1.27 * crawl
    base.position.y = 0.915 + 0.003 * Math.sin(time * 2.19)
    head.rotation.x = -pitch * 0.65 - 1.12 * crawl
    for (const { knee } of joints) knee.rotation.x = seated ? 1.48 : 1.36 * crawl
    for (const { arm, leg, s } of joints) {
      const swing = walking ? s * Math.sin(time * 7) * 0.216 : 0
      arm.rotation.x = swing - 0.036 - 1.31 * crawl
      leg.rotation.x = seated ? -1.48 : -swing
    }
    const prev = renderer.getRenderTarget()
    try {
      visitor.visible = true
      for (const pane of panes) pane.visible = false
      turn++
      for (const [i, pane] of visible.entries()) {
        const [w, h] = pane.userData.lookingGlass
        reflectedView(cam, pane, eye.position, w, h)
        const glass = pool[i] ?? (pool[i] = buffer())
        const { target, mat } = glass
        // The simple picture renews one mirror at a time, and none twice in a row.
        if (!high && glass.pane === pane && pane.material === mat && (turn + i) % Math.max(2, visible.length))
          continue
        glass.pane = pane
        const resolution = (high ? 1024 : 512) / (cam.near > 4 ? 2 : 1)
        target.setSize(
          Math.round((resolution * w) / Math.max(w, h)),
          Math.round((resolution * h) / Math.max(w, h)),
        )
        pane.material = mat
        renderer.setRenderTarget(target)
        renderer.render(scene, cam)
      }
    } finally {
      renderer.setRenderTarget(prev)
      visitor.visible = false
      for (const pane of panes) pane.visible = true
    }
    return true
  }
}
