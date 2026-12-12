import * as T from 'three'
import { rng, type Tick } from './craft.ts'
import type { Section } from './stokeholds.ts'

// Only the clock changes per frame. Geometry, lamp tints and particle phases
// survive unloading the section when the visitor walks to another stokehold.
const layouts = new Map<number, T.BufferGeometry>()
const clock = { value: 0 }
const dust = new T.ShaderMaterial({
  uniforms: { seconds: clock },
  transparent: true,
  depthWrite: false,
  vertexShader: `
   uniform float seconds;
   attribute vec4 seed;
   attribute vec3 tint;
   varying vec4 grain;
   void main(){
     // Slow convection towards a fitting. Fade before recycling at floor level.
     float age=fract(seed.x+seconds*(.014+.025*seed.y));
     float below=(1.-age)*2.39+.041;
     float phase=6.2831853*seed.z;
     float swirl=phase+seconds*(.34+.27*seed.w);
     vec2 drift=vec2(.105*sin(swirl),.069*cos(.856*swirl+phase));
     vec2 offset=vec2(cos(phase),sin(phase))*sqrt(seed.w)*(.337+.19*below)+drift;
     vec3 p=position+vec3(offset.x,-below,offset.y);
     vec4 eye=modelViewMatrix*vec4(p,1.);
     float distanceToEye=length(eye.xyz);
     float visibility=smoothstep(.44,.98,distanceToEye)*(1.-smoothstep(3.1,6.4,distanceToEye));
     float rho=length(offset);
     float beam=1.-smoothstep(.204,.426+.284*below,rho);
     float falloff=smoothstep(.0,.148,age)*(1.-smoothstep(.864,1.,age))/(1.+.756*below*below);
     grain=vec4(tint,visibility*beam*falloff*(.09+.125*seed.y));
     gl_Position=projectionMatrix*eye;
     gl_PointSize=clamp((2.43+seed.y*1.79)/max(.5,distanceToEye),1.,2.48);
   }`,
  fragmentShader: `
   varying vec4 grain;
   void main(){
     vec2 r=gl_PointCoord-.5;
     gl_FragColor=vec4(grain.rgb,grain.a*(1.-smoothstep(.0,.25,dot(r,r))));
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`,
})
function scatter(root: T.Group, q: Section) {
  const random = rng(46149 + q.n * 389)
  const anchors: number[] = [],
    tints: number[] = [],
    seeds: number[] = []
  // Use the actual two rows of hanging lights, including their warm/cool tint.
  for (const lamp of root.children) {
    if (!(lamp instanceof T.PointLight)) continue
    const { x, y, z } = lamp.position
    if (y < 2.78 || y > 3.12 || Math.abs(z) < 2 || Math.abs(x) > q.bank + 0.38) continue
    for (let i = 0; i < 33; i++) {
      anchors.push(x, y, z)
      tints.push(lamp.color.r * 0.606 + 0.074, lamp.color.g * 0.606 + 0.067, lamp.color.b * 0.606 + 0.061)
      seeds.push((i + random()) / 33, random(), random(), random())
    }
  }
  if (!anchors.length) return
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(anchors, 3))
  g.setAttribute('seed', new T.Float32BufferAttribute(seeds, 4))
  g.setAttribute('tint', new T.Float32BufferAttribute(tints, 3))
  g.computeBoundingSphere()
  g.boundingSphere!.radius += 2.676
  layouts.set(q.n, g)
  return g
}
export function stokeAtmosphere(root: T.Group, ticks: Tick[], q: Section) {
  if (!q.n) return
  const geometry = layouts.get(q.n) ?? scatter(root, q)
  if (!geometry) return
  const specks = new T.Points(geometry, dust)
  specks.name = 'Kohlenstaub'
  root.add(specks)
  ticks.push((t) => {
    clock.value = t
  })
}
