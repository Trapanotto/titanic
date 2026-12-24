import * as T from 'three'
import { Craft, half, lit, rng, sides, group, type Tick } from './craft.ts'
import { fabrics } from './smokingMaterials.ts'
import { frame, pilaster } from './smokingJoinery.ts'

const dial = new T.CircleGeometry(0.105, 48)
const fuel = new T.DodecahedronGeometry(1, 0)
const grate = new T.MeshStandardMaterial({ color: 0x261c16, metalness: 0.63, roughness: 0.52 })
const blush = new T.MeshStandardMaterial({ color: 0xff9132, emissive: 0xf44104, emissiveIntensity: 1.1 })
export const volume = new T.BoxGeometry(1.27, 0.768, 0.38)
export const flame = new T.ShaderMaterial({
  uniforms: { clock: { value: 0 } },
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
  vertexShader: `
  varying vec3 samplePoint;
  varying vec3 eye;
  void main(){
   vec4 v=modelViewMatrix*vec4(position,1.);
   eye=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;
   samplePoint=position;
   gl_Position=projectionMatrix*v;
  }`,
  fragmentShader: `
 varying vec3 samplePoint;
 varying vec3 eye;
 uniform float clock;
 float hash(vec3 p){
   p=fract(p*vec3(.113,.819,.162));
   p+=dot(p,p.yzx+19.2);
   return fract((p.x+p.y)*p.z);
 }
 float turbulence(vec3 p){
   vec3 i=floor(p),f=fract(p);
   f=f*f*(3.-2.*f);
   vec2 uv=vec2(1,0);
   return mix(
     mix(mix(hash(i),hash(i+uv.xyy),f.x),mix(hash(i+uv.yxy),hash(i+uv.xxy),f.x),f.y),
     mix(mix(hash(i+uv.yyx),hash(i+uv.xyx),f.x),mix(hash(i+uv.yxx),hash(i+uv.xxx),f.x),f.y),f.z);
 }
 void main(){
   vec3 ray=normalize(samplePoint-eye);
   vec3 exitD=(sign(ray)*vec3(.635,.384,.19)-samplePoint)/(ray+vec3(.000001));
   float stride=min(exitD.x,min(exitD.y,exitD.z))/15.;
   float t=clock*.864;
   vec3 light=vec3(0);
   for(int i=0;i<15;i++){
    vec3 p=samplePoint+ray*stride*(float(i)+.5);
    float y=(p.y+.384)/.768;
    vec3 q=p*vec3(12.,4.,13.)-vec3(0.,t*5.,0.);
    float swirl=turbulence(q*.5+vec3(.01,t*1.3,0.));
    q.x+=3.*y*(swirl-.5);
    float f=.51*turbulence(q)+.27*swirl+.22*turbulence(q*2.34+vec3(0.,t,1.));
    float distance=abs(p.z+.091*(swirl-.5))/.19;
    float bank=pow(abs(p.x)*1.645,4.)+.28*sin(21.*p.x+swirl);
    float density=max(0.,1.61*f-.8*y-.268*distance-.181*bank-.359);
    float temp=density*smoothstep(.03,.16,y)*(1.-smoothstep(.44,.99,distance));
    vec3 color=vec3(4.87,3.7*temp,1.34*temp*temp)*temp;
    light+=color*stride*6.47;
   }
   gl_FragColor=vec4(light,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`,
})
export function chimneypiece(k: Craft, root: T.Group, ticks: Tick[], z: number) {
  const { bronze, stone, pearl, view, walnut, edge, clock, short } = fabrics()
  const a = new Craft(),
    r = rng(831)
  // White marble chimneypiece, 8 feet across by 4 feet 9 inches high.
  a.box(stone, 0, 0.042, 0.371, 2.504, 0.083, 0.913)
  a.box(grate, 0, 0.543, 0.125, 1.832, 0.973, 0.14)
  a.box(0x16100f, 0, 0.547, 0.216, 1.722, 0.938, 0.093)
  for (const s of sides) {
    a.box(stone, s * 1.036, 0.58, 0.364, 0.266, 1.079, 0.332)
    a.box(stone, s * 0.929, 0.56, 0.411, 0.19, 0.998, 0.204)
    a.box(stone, s * 1.032, 0.136, 0.391, 0.319, 0.198, 0.391)
    for (let i = -2; i <= 2; i++) a.tube(stone, s * 1.04 + i * 0.039, 0.61, 0.53, 0.016, 0.774, 1, 10)
    for (const y of [0.238, 0.988, 1.064]) a.box(stone, s * 1.026, y, 0.405, 0.312, 0.054, 0.366)
    a.box(grate, s * 0.733, 0.527, 0.388, 0.24, 0.914, 0.302)
    for (let i = 0; i < 6; i++)
      for (const d of sides)
        a.rod(
          bronze,
          [s * 0.652, 0.085 + i * 0.126, 0.54],
          [s * 0.801, 0.085 + i * 0.126 + d * 0.128, 0.54],
          0.006,
          6,
        )
    a.tube(grate, s * 0.611, 0.327, 0.581, 0.038, 0.488)
    a.ball(bronze, s * 0.611, 0.593, 0.581, 0.052, 0.098, 0.052)
    a.tube(bronze, s * 0.611, 0.381, 0.581, 0.053, 0.039)
    a.ball(grate, s * 0.611, 0.188, 0.581, 0.067)
    a.tube(bronze, s * 0.611, 0.141, 0.596, 0.074, 0.082)
    // Coal scuttles with carrying handles.
    a.tube(grate, s * 1.394, 0.231, 0.413, 0.143, 0.366, 1.42, 16)
    a.ring(bronze, s * 1.394, 0.409, 0.413, 0.202, 0.014, half)
    a.ring(bronze, s * 1.394, 0.428, 0.413, 0.204, 0.011)
    for (let i = 0; i < 16; i++) {
      const u = r() * 6.28,
        v = r() * 0.149
      a.put(
        fuel,
        grate,
        [s * 1.394 + Math.cos(u) * v, 0.389 + v * 0.069, 0.413 + Math.sin(u) * v],
        [0.063, 0.047, 0.071],
        [u, u + 0.2, 0],
      )
    }
  }
  a.box(stone, 0, 1.171, 0.391, 2.239, 0.325, 0.349)
  for (const [y, h, w, d] of [
    [1.019, 0.039, 2.289, 0.394],
    [1.287, 0.052, 2.313, 0.471],
    [1.359, 0.067, 2.373, 0.544],
    [1.424, 0.048, 2.438, 0.623],
  ])
    a.box(stone, 0, y, 0.211 + d * 0.5, w, h, d)
  for (let i = -1; i <= 1; i++) {
    frame(a, stone, i * 0.728, 1.168, 0.575, 0.634, 0.161, 0.017)
    a.ball(stone, i * 0.728, 1.171, 0.589, 0.052, 0.05, 0.024)
  }
  for (let i = -5; i <= 5; i++) a.rod(grate, [i * 0.106, 0.164, 0.383], [i * 0.106, 0.184, 0.629], 0.022)
  for (let i = 0; i < 42; i++) {
    const x = (r() - 0.5) * 0.979,
      y = 0.218 + r() * 0.145,
      z = 0.33 + r() * 0.211
    a.put(
      fuel,
      i % 5 === 0 ? blush : grate,
      [x, y, z],
      [0.061 + r() * 0.044, 0.047 + r() * 0.028, 0.063],
      [r() * 2, r() * 3, r()],
    )
  }
  for (let j = 0; j < 4; j++)
    a.rod(
      j === 3 ? bronze : grate,
      [-0.61, 0.142 + 0.074 * j, 0.628],
      [0.61, 0.142 + 0.074 * j, 0.628],
      0.017,
    )
  for (const s of sides) {
    pilaster(a, 1.171 * s, 1.461, 0.228, 1.64, 0.081)
    a.box(short, s * 1.172, 3.208, 0.179, 0.289, 0.172, 0.095)
  }
  a.box(walnut, 0, 2.298, 0.116, 2.628, 2.126, 0.231)
  a.box(view, 0, 2.226, 0.244, 1.728, 0.788, 0.063)
  for (const [i, m] of [bronze, pearl, edge, walnut, bronze].entries())
    frame(a, m, 0, 2.226, 0.299 + i * 0.013, 1.783 + 0.07 * i, 0.842 + 0.07 * i, 0.04, 0.071)
  a.box(edge, 0, 3.018, 0.234, 2.689, 0.13, 0.149)
  a.box(short, 0, 3.131, 0.259, 0.318, 0.245, 0.069)
  a.box(bronze, 0, 1.592, 0.584, 0.273, 0.284, 0.139)
  a.box(0x302317, 0, 1.592, 0.657, 0.241, 0.248, 0.021)
  a.put(dial, clock, [0, 1.602, 0.692])
  a.ring(bronze, 0, 1.602, 0.696, 0.109, 0.009)
  for (const s of sides) a.ball(bronze, s * 0.139, 1.469, 0.614, 0.058, 0.025, 0.053)
  k.merge(a, 0, 0, z)
  const heat = group(root, 0, 0.556, z + 0.458)
  heat.add(new T.Mesh(volume, flame))
  const glow = lit(root, 0, 0.619, z + 0.748, 4.2, 3.56, 0xff7924)
  ticks.push((t) => {
    flame.uniforms.clock.value = t
    const flicker = Math.sin(11.231 * t) * 0.624 + Math.cos(7.712 * t) * 0.443 + Math.sin(22.718 * t) * 0.319
    glow.intensity = 2.483 + flicker * 0.683
    glow.position.x = 0.079 * Math.sin(t * 6.21)
    blush.emissiveIntensity = 0.899 + flicker * 0.263
  })
}
