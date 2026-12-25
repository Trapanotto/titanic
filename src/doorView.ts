import * as T from 'three'
import { openingOnScreen } from './openings.ts'
import { gateStyle, hingeDepth, leafModel, type GateStyle } from './gateLeaf.ts'
import { GateSwing, pin } from './gateSwing.ts'
import { onPhone } from './assets.ts'
import { Craft, brass, cream } from './craft.ts'
import type { Gateway } from './gateways.ts'

// Restrict both the frustum and rasterization to the opening. The viewport
// maps projected vertices back to their original full-frame pixel positions.
export function cropView(
  camera: T.PerspectiveCamera,
  target: T.WebGLRenderTarget,
  x: number,
  y: number,
  right: number,
  top: number,
) {
  const w = right - x,
    h = top - y
  if (w < 1 || h < 1) return false
  const sx = target.width / w,
    sy = target.height / h
  const tx = (target.width - x - right) / w,
    ty = (target.height - y - top) / h
  const e = camera.projectionMatrix.elements
  for (let i = 0; i < 16; i += 4) {
    e[i] = e[i] * sx + tx * e[i + 3]
    e[i + 1] = e[i + 1] * sy + ty * e[i + 3]
  }
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  target.viewport.set(x, y, w, h)
  target.scissor.copy(target.viewport)
  target.scissorTest = true
  return true
}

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

// `share`: the part of the full resolution the main picture has at the moment.
export function doorView(renderer: T.WebGLRenderer, scene: T.Scene, share = () => 1) {
  const camera = new T.PerspectiveCamera()
  const target = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    // Mouldings a pixel wide would otherwise break up into dashes.
    samples: onPhone() ? 0 : 4,
  })
  const screen = new T.Mesh(
    new T.PlaneGeometry(1.098, 2.036),
    new T.ShaderMaterial({
      uniforms: { remote: { value: target.texture }, sill: { value: 0 }, eye: { value: new T.Vector3() } },
      vertexShader: `
      varying vec4 projected;
      varying vec3 at;
      void main(){
        at=position;
        projected=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_Position=projected;
        // Corners behind the eye must not pull the portal behind the wall.
        gl_Position.z=0.;
      }`,
      fragmentShader: `
      varying vec4 projected;
      varying vec3 at;
      uniform sampler2D remote;
      uniform float sill;
      uniform vec3 eye;
      void main(){
        // The remote picture starts behind the wall. Rays that reach the floor
        // before that would show the sky as a white strip. Leave them to the sill.
        vec3 ray=at-eye;
        if(sill>0. && ray.y<0. && (-1.004-at.y)/ray.y*-ray.z<sill)discard;
        gl_FragDepth=clamp(.5+.5*projected.z/projected.w,0.,1.);
        gl_FragColor=texture2D(remote,projected.xy/projected.w*.5+.5);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  )
  screen.name = 'Durchblick'
  screen.onBeforeRender = (_renderer, _scene, eye) => {
    screen.worldToLocal(screen.material.uniforms.eye.value.setFromMatrixPosition(eye.matrixWorld))
    screen.material.uniformsNeedUpdate = true
  }
  screen.visible = screen.frustumCulled = false
  const jamb = new T.Group()
  // The hinge must tie into the jamb even at a shallow viewing angle. Baked
  // like all other joinery, the posts take the grain and the shadows of the
  // room. As plain meshes they used to stand in full sun inside the walls.
  const casings = [false, true].map((outside) => {
    // White like the deckhouse on the outside of the ship, without any brass.
    const casing = new Craft(),
      post = outside ? cream : '20',
      trim = outside ? cream : '1',
      bead = outside ? cream : brass
    for (const side of [-1, 1]) {
      const x = (d: number) => 0.55 + side * d
      casing.box(post, x(0.58), 1.02, -0.055, 0.073, 2.04, 0.195)
      // A moulded architrave: outer fillet, ovolo, quirk and a bronze bead.
      casing.box(trim, x(0.604), 1.045, 0.047, 0.052, 2.09, 0.022)
      casing.rod(post, [x(0.624), 0, 0.055], [x(0.624), 2.11, 0.055], 0.015, 10)
      casing.rod(trim, [x(0.592), 0.17, 0.056], [x(0.592), 2.08, 0.056], 0.009, 8)
      casing.rod(bead, [x(0.561), 0.17, 0.043], [x(0.561), 2.04, 0.043], 0.005, 6)
      casing.box(post, x(0.598), 0.084, 0.054, 0.098, 0.168, 0.036)
    }
    // Close the top of the rebate all the way up to the clipping plane.
    // With a closed glazed leaf this strip is especially visible from below.
    casing.box(post, 0.55, 2.057, -0.055, 1.156, 0.06, 0.195)
    casing.box(trim, 0.55, 2.079, 0.047, 1.26, 0.052, 0.022)
    casing.rod(post, [-0.075, 2.108, 0.055], [1.175, 2.108, 0.055], 0.015, 10)
    casing.rod(bead, [-0.011, 2.038, 0.043], [1.111, 2.038, 0.043], 0.005, 6)
    // Hardwood sill with a brass nosing, from room floor to passage carpet.
    casing.box(trim, 0.55, 0.004, -0.158, 1.1, 0.02, 0.2)
    casing.box(brass, 0.55, 0.008, -0.09, 1.1, 0.016, 0.022)
    const node = new T.Group()
    casing.bake(node)
    jamb.add(node)
    return node
  })
  jamb.visible = false
  scene.add(jamb)
  const leaves = new Map<GateStyle | 'bridge', T.Group>()
  const leaf = (gate: Gateway['gate']) => leaves.get(gate.target === 'bridge' ? 'bridge' : gateStyle(gate))!
  for (const style of ['utility', 'deck', 'salon', 'iron', 'bridge'] as const) {
    const hinge = new T.Group()
    hinge.name = 'Portal leaf · ' + style
    hinge.visible = false
    leafModel(style === 'bridge' ? 'salon' : style, style === 'bridge').bake(hinge)
    scene.add(hinge)
    leaves.set(style, hinge)
  }
  scene.add(screen)
  const swing = new GateSwing()
  let unseen = false
  let deckDoor = false
  const size = new T.Vector2()
  const crop = new T.Vector4()
  const lastView = new T.Matrix4()
  const lastCrop = new T.Vector4()
  let lastFocal = 0
  function matchesView(eye: T.Matrix4, tolerance: number) {
    const saved = lastView.elements
    for (let i = 0; i < 15; i++) {
      if (Math.abs(saved[i] - eye.elements[i]) > tolerance * (i < 12 ? 1 : 1.5)) return false
    }
    return true
  }
  let stamp = -Infinity,
    previousGate = '',
    lastTurn = -1
  const toClip = new T.Matrix4(),
    corners = [0, 1, 2, 3].map(() => new T.Vector4())
  // On the exterior side the main camera draws the solid leaf and its rim.
  // The remote camera only needs rays passing through the centre of the
  // bore. Seen from the hall the remote camera also draws the leaf itself.
  function closedPorthole(link: Gateway) {
    return !link.fromHall && swing.turn === 0 && gateStyle(link.gate) === 'deck'
  }
  // Cull before acquiring the adjacent room. At a pair of opposite doors the
  // nearer one can be entirely behind the observer. A leaf swinging into the
  // current room can still be visible even when the aperture itself is not.
  function visible(link: Gateway, source: T.Group, y: number, eye: T.PerspectiveCamera) {
    if (!link.fromHall) {
      const leaf = mount(link, source, y)
      leaf.visible = jamb.visible = true
    }
    const f = link.here
    eye.updateMatrixWorld()
    source.updateWorldMatrix(true, false)
    toClip.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse).multiply(source.matrixWorld)
    const glazed = closedPorthole(link)
    const radius = glazed ? 0.265 : 0.55
    const dx = radius * Math.cos(f.yaw),
      dz = -radius * Math.sin(f.yaw)
    const x = f.x + (glazed ? hingeDepth * Math.sin(f.yaw) : 0)
    const z = f.z + (glazed ? hingeDepth * Math.cos(f.yaw) : 0)
    const [low, high] = glazed ? [1.498 - radius, 1.498 + radius] : [0, 2.04]
    for (const [i, side, h] of [
      [0, -1, low],
      [1, 1, low],
      [2, 1, high],
      [3, -1, high],
    ])
      corners[i].set(x + side * dx, y + h, z + side * dz, 1).applyMatrix4(toClip)
    unseen = !openingOnScreen(corners, crop)
    if (!unseen) return true
    // Right beside the visitor. The room beyond goes on living and is made
    // ready, although there is nothing of it to draw.
    crop.set(0, 0, 1, 1)
    return corners.some((c) => c.w > 0.0001) && corners.some((c) => c.w <= 0.0001)
  }
  function mount(link: Gateway, room: T.Group, y: number) {
    const { gate, fromHall, there, here } = link
    const hinge = leaf(gate)
    const pose = pin(fromHall ? there : here, swing.turn)
    hinge.position.set(pose.x, y, pose.z)
    room.localToWorld(hinge.position)
    room.getWorldQuaternion(hinge.quaternion)
    jamb.position.copy(hinge.position)
    jamb.quaternion.copy(hinge.quaternion)
    jamb.rotateY((fromHall ? there : here).yaw)
    hinge.rotateY(pose.yaw)
    const outside = gateStyle(gate) === 'deck'
    casings[0].visible = !outside
    casings[1].visible = outside
    hinge.userData.open = swing.turn
    return hinge
  }
  function allocate() {
    renderer.getDrawingBufferSize(size)
    const scale = Math.min(1, 1920 / size.x) * share()
    target.setSize(Math.round(size.x * scale), Math.round(size.y * scale))
  }
  function paint(
    link: Gateway,
    source: T.Group,
    y: number,
    dest: T.Group,
    height: number,
    time = 0,
    night = false,
    // Also draw what is out of sight, to have its programs built.
    rehearse = false,
  ) {
    const { here, there, fromHall } = link
    const hinge = fromHall ? mount(link, dest, height) : leaf(link.gate)
    if (unseen && !rehearse) {
      jamb.visible = hinge.visible = !fromHall
      return
    }
    const normal = new T.Vector3(Math.sin(there.yaw), 0, Math.cos(there.yaw))
    const center = dest.localToWorld(new T.Vector3(there.x, height, there.z))
    normal.transformDirection(dest.matrixWorld)
    // Seen from a room, start behind the passage wall and exactly at its door
    // lining. A cut through the wall itself left its hollow edges in the picture
    // as a thin dark line all around the opening.
    if (!cutAtDoor(camera, normal, center.clone().addScaledVector(normal, fromHall ? 0.003 : 0.06))) {
      jamb.visible = hinge.visible = !fromHall
      return
    }
    allocate()
    // Keep a fixed allocation and shade just the projected doorway plus
    // a two-pixel guard for bilinear filtering.
    const x = Math.max(0, Math.floor(crop.x * target.width) - 2)
    const bottom = Math.max(0, Math.floor(crop.y * target.height) - 2)
    const right = Math.min(target.width, Math.ceil((crop.x + crop.z) * target.width) + 2)
    const top = Math.min(target.height, Math.ceil((crop.y + crop.w) * target.height) + 2)
    const focal = camera.projectionMatrix.elements[5]
    if (!cropView(camera, target, x, bottom, right, top)) return
    const previous = renderer.getRenderTarget()
    try {
      jamb.visible = hinge.visible = fromHall
      const key = link.gate.key + '/' + link.fromHall + '/' + night + '/' + target.width + '/' + target.height
      // Breathing alone can shift the projected porthole by a fraction of
      // a pixel. Reuse the last image within its two-pixel guard. Opening
      // or crossing the door still renders a new perspective every frame.
      const closed = swing.turn === 0
      if (
        key !== previousGate ||
        lastTurn !== swing.turn ||
        time < stamp ||
        time - stamp >= (closed ? 0.06 : 0.032) ||
        lastFocal !== focal ||
        x < lastCrop.x - 1 ||
        bottom < lastCrop.y - 1 ||
        right > lastCrop.z + 1 ||
        top > lastCrop.w + 1 ||
        !matchesView(camera.matrixWorld, closed ? 0.4 / (target.height * focal) : 0)
      ) {
        renderer.setRenderTarget(target)
        renderer.render(scene, camera)
        lastView.copy(camera.matrixWorld)
        lastFocal = focal
        lastCrop.set(x, bottom, right, top)
        lastTurn = swing.turn
        stamp = time
        previousGate = key
      }
    } finally {
      jamb.visible = hinge.visible = !fromHall
      renderer.setRenderTarget(previous)
    }
    screen.position.set(here.x, y + 1.017, here.z)
    source.localToWorld(screen.position)
    source.getWorldQuaternion(screen.quaternion)
    screen.rotateY(here.yaw)
    screen.material.uniforms.sill.value = fromHall ? 0 : 0.066
    screen.visible = true
  }
  return {
    camera,
    closedPorthole,
    // How far this door stands open.
    ajar: (link: Gateway) => (swing.belongs(link) ? swing.turn : 0),
    moving: () => swing.turn > 0 && swing.turn < 1,
    prime(eye: T.PerspectiveCamera, style: GateStyle = 'deck') {
      allocate()
      renderer.initRenderTarget(target)
      renderer.compile(screen, eye, scene)
      renderer.compile(jamb, eye, scene)
      renderer.compile(leaves.get(style)!, eye, scene)
    },
    visible,
    aperture(link: Gateway, p: Parameters<GateSwing['aperture']>[1], dt: number) {
      deckDoor = link.fromHall && (link.to === 'boat' || link.to === 'promenade')
      return swing.aperture(link, p, dt)
    },
    draught(id: string) {
      return deckDoor && (id === 'hall0' || id === 'hall1') ? swing.turn : 0
    },
    constrain: swing.constrain.bind(swing),
    paint,
    hide() {
      deckDoor = false
      jamb.visible = false
      for (const leaf of leaves.values()) leaf.visible = false
      screen.visible = false
    },
  }
}
