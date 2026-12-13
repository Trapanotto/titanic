import * as T from 'three'
import { gateStyle, leafModel, type GateStyle } from './gateLeaf.ts'
import { GateSwing, pin } from './gateSwing.ts'
import type { Gateway } from './gateways.ts'

// Transform the near clipping plane into the destination door's plane.
// Only the third row changes. Projected x and y stay aligned with the
// main camera, including if the viewer approaches from the side.
export function cutAtDoor(camera: T.PerspectiveCamera, normal: T.Vector3, origin: T.Vector3) {
  camera.updateMatrixWorld()
  const plane = new T.Plane()
    .setFromNormalAndCoplanarPoint(normal, origin)
    .applyMatrix4(camera.matrixWorldInverse)
  const n = plane.normal
  const c = new T.Vector4(n.x, n.y, n.z, plane.constant)
  const e = camera.projectionMatrix.elements
  const q = new T.Vector4(
    (Math.sign(c.x) + e[8]) / e[0],
    (Math.sign(c.y) + e[9]) / e[5],
    -1,
    (1 + e[10]) / e[14],
  )
  const divisor = c.dot(q)
  if (divisor < 0.001) return false
  c.multiplyScalar(2 / divisor)
  e[2] = c.x
  e[6] = c.y
  e[10] = c.z + 1
  e[14] = c.w
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  return true
}

export function doorView(renderer: T.WebGLRenderer, scene: T.Scene) {
  const camera = new T.PerspectiveCamera()
  const target = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType })
  const screen = new T.Mesh(
    new T.PlaneGeometry(1.098, 2.036),
    new T.ShaderMaterial({
      uniforms: { remote: { value: target.texture } },
      vertexShader: `
      varying vec4 projected;
      void main(){
        projected=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_Position=projected;
        // Corners behind the eye must not pull the portal behind the wall.
        gl_Position.z=0.;
      }`,
      fragmentShader: `
      varying vec4 projected;
      uniform sampler2D remote;
      void main(){
        gl_FragDepth=clamp(.5+.5*projected.z/projected.w,0.,1.);
        gl_FragColor=texture2D(remote,projected.xy/projected.w*.5+.5);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  )
  screen.name = 'Durchblick'
  screen.visible = screen.frustumCulled = false
  const jamb = new T.Group()
  // The hinge must tie into the jamb even at a shallow viewing angle.
  const face = new T.MeshStandardMaterial({ color: 0x58362a, roughness: 0.43 })
  const upright = new T.BoxGeometry(0.066, 2.04, 0.185)
  for (const side of [-1, 1]) {
    const member = new T.Mesh(upright, face)
    member.position.set(0.55 + side * 0.58, 1.02, -0.055)
    jamb.add(member)
  }
  jamb.visible = false
  scene.add(jamb)
  const leaves = new Map<GateStyle, T.Group>()
  for (const style of ['utility', 'deck', 'salon', 'iron'] as const) {
    const hinge = new T.Group()
    hinge.name = 'Portal leaf · ' + style
    hinge.visible = false
    leafModel(style).bake(hinge)
    scene.add(hinge)
    leaves.set(style, hinge)
  }
  scene.add(screen)
  const swing = new GateSwing()
  const size = new T.Vector2()
  function paint(link: Gateway, source: T.Group, y: number, dest: T.Group, height: number) {
    const { here, there, gate, fromHall } = link
    const hinge = leaves.get(gateStyle(gate))!
    const room = fromHall ? dest : source
    const pose = pin(fromHall ? there : here, swing.turn)
    hinge.position.set(pose.x, fromHall ? height : y, pose.z)
    room.localToWorld(hinge.position)
    room.getWorldQuaternion(hinge.quaternion)
    jamb.position.copy(hinge.position)
    jamb.quaternion.copy(hinge.quaternion)
    jamb.rotateY((fromHall ? there : here).yaw)
    hinge.rotateY(pose.yaw)
    hinge.userData.open = swing.turn
    const normal = new T.Vector3(Math.sin(there.yaw), 0, Math.cos(there.yaw))
    const center = dest.localToWorld(new T.Vector3(there.x, height, there.z))
    normal.transformDirection(dest.matrixWorld)
    if (!cutAtDoor(camera, normal, center.clone().addScaledVector(normal, 0.003))) {
      jamb.visible = hinge.visible = !fromHall
      return
    }
    renderer.getDrawingBufferSize(size)
    const scale = Math.min(1, 1920 / size.x)
    target.setSize(Math.round(size.x * scale), Math.round(size.y * scale))
    const previous = renderer.getRenderTarget()
    try {
      jamb.visible = hinge.visible = fromHall
      renderer.setRenderTarget(target)
      renderer.render(scene, camera)
    } finally {
      jamb.visible = hinge.visible = !fromHall
      renderer.setRenderTarget(previous)
    }
    screen.position.set(here.x, y + 1.017, here.z)
    source.localToWorld(screen.position)
    source.getWorldQuaternion(screen.quaternion)
    screen.rotateY(here.yaw)
    screen.visible = true
  }
  return {
    camera,
    aperture: swing.aperture.bind(swing),
    constrain: swing.constrain.bind(swing),
    paint,
    hide() {
      jamb.visible = false
      for (const leaf of leaves.values()) leaf.visible = false
      screen.visible = false
    },
  }
}
