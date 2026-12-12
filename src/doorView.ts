import * as T from 'three'
import { doorOffset, type Frame } from './aDoors.ts'
import { outdoor } from './catalog.ts'
import { Craft, brass, clamp, sides, cream, dark, half } from './craft.ts'
import type { Gateway } from './gateways.ts'
import type { Walker } from './passages.ts'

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
        gl_Position.z=max(projected.z,-.998*projected.w);
      }`,
      fragmentShader: `
      varying vec4 projected;
      uniform sampler2D remote;
      void main(){
        gl_FragColor=texture2D(remote,projected.xy/projected.w*.5+.5);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  )
  screen.name = 'Durchblick'
  screen.visible = screen.frustumCulled = false
  function leaf(type: 'utility' | 'deck' | 'salon' | 'iron') {
    const hinge = new T.Group()
    hinge.visible = false
    const k = new Craft()
    k.box(type === 'iron' ? '24' : type === 'utility' ? cream : '20', 0.548, 1.017, 0, 1.102, 2.047, 0.043)
    for (const s of sides) {
      if (type === 'iron') {
        k.box(0x404c4a, 0.548, 1.016, s * 0.022, 1.053, 1.985, 0.025)
        for (const a of sides) {
          const x = 0.548 + a * 0.486
          k.box(0x282d30, x, 1.016, s * 0.045, 0.052, 1.963, 0.041)
          for (let j = 1; j < 16; j++) k.tube(0x838079, x, j * 0.124, s * 0.072, 0.011, 0.013, 1, 6, 0, half)
        }
        for (const y of [0.156, 0.677, 1.276, 1.914]) {
          k.box(0x242629, 0.548, y, s * 0.048, 0.911, 0.054, 0.047)
          k.box(0x77796e, 0.548, y + 0.014, s * 0.072, 0.91, 0.009, 0.01)
          k.tube(brass, 0.039, y, s * 0.067, 0.033, 0.149)
        }
        k.tube(0x18272b, 0.548, 1.609, s * 0.044, 0.183, 0.035, 1, 32, 0, half)
        k.ring(brass, 0.548, 1.609, s * 0.068, 0.183, 0.019)
        k.rod(brass, [0.943, 1.046, s * 0.098], [0.806, 1.046, s * 0.098], 0.015)
      } else if (type !== 'salon') {
        const rim = type === 'utility' ? dark : brass
        k.box(type === 'deck' ? '2' : '16', 0.548, 0.571, 0.031 * s, 0.888, 0.859, 0.027)
        k.tube(dark, 0.548, 1.498, s * 0.047, 0.302, 0.074, 1, 28, 0, half)
        k.tube(0x314353, 0.548, 1.498, s * 0.089, 0.259, 0.014, 1, 28, 0, half)
        k.ring(rim, 0.548, 1.498, s * 0.088, 0.283, 0.034)
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI) / 6
          k.ball(brass, 0.548 + 0.286 * Math.cos(a), 1.498 + 0.286 * Math.sin(a), s * 0.121, 0.011)
        }
      } else
        for (const y of [0.517, 1.529]) {
          k.box(y < 1 ? '2' : '5', 0.548, y, 0.031 * s, 0.889, 0.825, 0.021)
          for (const r of sides) {
            k.box('0', 0.548 + r * 0.45, y, s * 0.045, 0.043, 0.871, 0.023)
            k.box('0', 0.548, y + r * 0.416, s * 0.045, 0.891, 0.044, 0.023)
            k.box(brass, 0.548 + r * 0.427, y, s * 0.048, 0.009, 0.815, 0.011)
          }
        }
      k.box(brass, 0.975, 1.015, s * 0.049, 0.071, 0.224, 0.021)
      k.ball(brass, 0.975, 1.044, s * 0.087, 0.041)
    }
    k.bake(hinge)
    scene.add(hinge)
    return hinge
  }
  const work = leaf('utility'),
    steel = leaf('iron'),
    deck = leaf('deck'),
    salon = leaf('salon')
  scene.add(screen)
  let turn = 0
  function aperture(frame: Frame, p: Walker) {
    const { depth, side } = doorOffset(frame, p)
    if (depth < 0 || Math.cos(p.yaw - frame.yaw) < -0.74) return false
    const closeness = clamp((2.2 - depth) / 1.39) * clamp((1.09 - Math.abs(side)) / 0.66)
    turn = T.MathUtils.smoothstep(closeness, 0, 1)
    return turn > 0.002 && (Math.cos(p.yaw - frame.yaw) > 0.29 || depth < 0.79)
  }
  const size = new T.Vector2()
  function paint({ here, there, gate }: Gateway, source: T.Group, y: number, dest: T.Group, height: number) {
    const hinge = outdoor.has(gate.target) ? deck : gate.deck === 9 ? steel : gate.deck >= 7 ? work : salon
    const yaw = there.yaw + dest.rotation.y
    const normal = new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw))
    const center = dest.localToWorld(new T.Vector3(there.x, height, there.z))
    if (!cutAtDoor(camera, normal, center.clone().addScaledVector(normal, 0.005))) return
    hinge.position.copy(center).addScaledVector(normal, 0.062)
    hinge.position.x += 0.55 * Math.cos(yaw)
    hinge.position.z -= 0.55 * Math.sin(yaw)
    hinge.rotation.y = yaw + Math.PI + turn * 1.558
    renderer.getDrawingBufferSize(size)
    const scale = Math.min(1, 1920 / size.x)
    target.setSize(Math.round(size.x * scale), Math.round(size.y * scale))
    const previous = renderer.getRenderTarget()
    try {
      hinge.visible = turn < 0.985
      renderer.setRenderTarget(target)
      renderer.render(scene, camera)
    } finally {
      hinge.visible = false
      renderer.setRenderTarget(previous)
    }
    screen.position.set(here.x, y + 1.017, here.z)
    source.localToWorld(screen.position)
    screen.rotation.y = here.yaw + source.rotation.y
    screen.visible = true
  }
  return {
    camera,
    aperture,
    paint,
    hide() {
      screen.visible = false
    },
  }
}
