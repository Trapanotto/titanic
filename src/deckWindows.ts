import * as T from 'three'
import { Craft, dayglass, brass, cream, half, pi, sides } from './craft.ts'
import { functions } from './waterView.ts'

// Each unit has an actual recessed reveal, gasket, sash, folded curtains and
// a thin outer pane. The rear wall is projected in the frame's local space,
// so the view through one bay changes independently of the reflection.
const lit = { value: 0 }
const uniform = { ...dayglass.uniforms, lampPower: lit }
export function illuminateWindows(power: number, dusk = false) {
  lit.value = power
  dayglass.uniforms.twilight.value = Number(dusk)
}
const vertex = `
varying vec3 localPoint, localEye, point, outward;
varying float seed;
void main(){
 mat4 m=modelMatrix*instanceMatrix;
 point=(m*vec4(position,1.)).xyz;
 localPoint=position;
 localEye=transpose(mat3(m))*(cameraPosition-m[3].xyz);
 outward=normalize(m[2].xyz);
 seed=fract(sin(dot(instanceMatrix[3].xyz,vec3(1.617,2.38,.77)))*41.731);
 gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
}
`
const fragment =
  functions +
  `
uniform float t,lampPower;
varying vec3 localPoint,localEye,point,outward;
varying float seed;
`
const output = `
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`
const room = new T.ShaderMaterial({
  uniforms: uniform,
  vertexShader: vertex,
  fragmentShader:
    fragment +
    `
void main(){
 vec3 dir=normalize(localPoint-localEye);
 vec3 end=mix(vec3(-1.62,-1.63,-3.88),vec3(1.62,1.22,-3.88),step(0.,dir));
 vec3 hit=(end-localPoint)/(dir+vec3(.000001));
 float nearWall=min(hit.x,min(hit.y,hit.z));
 vec3 q=localPoint+nearWall*dir;
 vec2 p=vec2(hit.x<min(hit.y,hit.z)?q.z:q.x,q.y);
 float board=fract(p.x*1.14+seed);
 float trim=smoothstep(.013,.024,min(board,1.-board));
 float day=(1.-night)*(.34+.23*seed);
 float bulb=lampPower*smoothstep(.078,.16,seed)*(.58+.42*seed);
 vec3 wood=mix(vec3(.19,.09,.049),vec3(.44,.318,.168),seed);
 vec3 wall=mix(wood,vec3(.82,.726,.56),step(-.63,p.y)*step(.52,seed));
 wall*=.68+.32*trim;
 if(abs(p.y+.59)<.042||abs(p.y-.947)<.05)wall=wood*.54;
 if(nearWall==hit.y)wall=q.y>0.?vec3(.72,.625,.55):vec3(.134,.058,.041);
 if(nearWall!=hit.y){
   float h=abs(p.y-.15);
   float l=abs(board-.5);
   float groove=min(.404-l,.631-h);
   wall*=.84+.16*smoothstep(-.014,.019,groove);
   if(abs(groove)<.016)wall*=groove>0.?1.14:.59;
   if(abs(groove-.044)<.006)wall=vec3(.516,.317,.127);
   if(p.y<-.69)wall*=.65+.29*step(.045,fract(board*9.));
 }
 vec2 fixture=vec2(fract((p.x+seed)*.61)-.5,p.y-.38);
 float glint=exp(-length(fixture)*7.);
 wall=wall*(vec3(.58,.71,.9)*day+vec3(1.,.521,.214)*bulb*(.36+glint*3.6));
 if(length(fixture)<.064)wall+=vec3(4.,2.,.75)*bulb;
 if(abs(fixture.x)<.007&&fixture.y>.052&&fixture.y<.183)wall*=.28;
 gl_FragColor=vec4(wall*(1.-.35*abs(localPoint.x)),1.);
` +
    output,
})
const glass = new T.ShaderMaterial({
  uniforms: uniform,
  transparent: true,
  depthWrite: false,
  vertexShader: vertex,
  fragmentShader:
    fragment +
    `
void main(){
 vec3 eye=normalize(cameraPosition-point);
 vec3 r=reflect(-eye,outward);
 float cosV=max(.001,dot(eye,outward));
 vec3 c=skyColor(vec3(r.x,abs(r.y),r.z),t);
 float spread=1.-smoothstep(7.,24.,length(cameraPosition-point));
 float water=1.-smoothstep(-.028,.016,r.y);
 float ripple=.5+.5*sin(813.*r.y+7.*sin(212.*r.y+1.2*t)+21.*r.x+t);
 float seaGlint=.5+.5*sin(59.*r.x+106.*r.y+t*.89);
 vec3 atlantic=mix(vec3(.034,.137,.199),vec3(.195,.33,.452),exp(r.y*5.)*(.76+.21*ripple));
 c=mix(c,atlantic*(.86+.12*ripple+.04*seaGlint)*(1.-.963*night),water);
 // Project the bright cap rail onto the glass from its common physical line
 // along the ship. The horizon and the stanchions continue between panes.
 float distanceToRail=13.7-abs(point.z);
 if(distanceToRail>0.&&distanceToRail<7.5&&spread>0.){
   vec3 rail=point+r*(distanceToRail/max(.02,abs(r.z)));
   float height=rail.y-(point.y>18.45?18.44:15.35);
   float edge=max(.013,fwidth(height));
   float top=1.-smoothstep(.026,.026+edge,abs(height-1.04));
   float rod=1.-smoothstep(.009,.009+edge,abs(fract(height/.26+.5)-.5)*.26);
   float post=1.-smoothstep(.009,.009+edge,abs(fract((rail.x+17.9)/1.45+.5)-.5)*1.45);
   float rails=max(rod,post)*step(.094,height)*step(height,1.05);
   c=mix(c,mix(vec3(.67,.694,.679),vec3(.094,.039,.012),top)*(1.-.955*night),spread*.67*max(rails,top));
 }
 float fresnel=.13+.75*pow(1.-cosV,3.6);
 float edge=min(.54-abs(localPoint.x),.562-abs(localPoint.y));
 c+=vec3(.034,.051,.054)*(1.-smoothstep(0.,.026,abs(edge)))*(1.-night);
 gl_FragColor=vec4(c,fresnel);
` +
    output,
})
const linen = new T.ShaderMaterial({
  uniforms: uniform,
  side: T.DoubleSide,
  vertexShader: vertex,
  fragmentShader:
    fragment +
    `
void main(){
 vec2 q=localPoint.xy;
 float fold=1.-smoothstep(.008,.038,localPoint.z);
 float weave=.84+.16*pow(cos(q.x*110.+q.y*35.)*cos(q.y*114.),2.);
 float y=clamp(.56-q.y,0.,1.);
 float edge=abs(q.x)-(.3+.117*sin(y*2.5)+.047*y);
 float border=1.-smoothstep(.013,.027,abs(edge-.027));
 vec3 colour=mix(vec3(.51,.419,.312),vec3(.801,.734,.614),.52+seed*.34);
 float stitch=sin(242.*q.y+5.*sin(q.x*184.))*.06+cos(102.*q.y)*.038;
 colour*=stitch+weave*(.27+.65*fold)+border*.19;
 colour*=(.67+.31*seed)*((1.-night)*vec3(.815,.84,.889)+lampPower*vec3(1.92,.978,.352));
 gl_FragColor=vec4(colour,1.);
` +
    output,
})
// Nested rounded rectangles with a bevel. The trim projects out of the wall.
function rounded(w: number, h: number, r: number) {
  const shape = new T.Shape()
  shape.moveTo(-w + r, -h)
  shape.lineTo(w - r, -h)
  shape.quadraticCurveTo(w, -h, w, -h + r)
  shape.lineTo(w, h - r)
  shape.quadraticCurveTo(w, h, w - r, h)
  shape.lineTo(-w + r, h)
  shape.quadraticCurveTo(-w, h, -w, h - r)
  shape.lineTo(-w, -h + r)
  shape.quadraticCurveTo(-w, -h, -w + r, -h)
  return shape
}
function casting(w: number, h: number, r: number, b: number, depth: number) {
  const outer = rounded(w, h, r)
  outer.holes.push(rounded(w - b, h - b, r - b))
  return new T.ExtrudeGeometry(outer, {
    depth,
    curveSegments: 4,
    bevelSegments: 1,
    bevelSize: 0.003,
    bevelThickness: 0.003,
  })
}
const frame = casting(0.604, 0.631, 0.147, 0.049, 0.096)
const rim = casting(0.562, 0.59, 0.111, 0.017, 0.028)
const rubber = casting(0.543, 0.572, 0.094, 0.012, 0.033)
const opening = new T.ShapeGeometry(rounded(0.553, 0.584, 0.105), 6)
const screw = new T.CylinderGeometry(0.008, 0.008, 0.004, 8)
const designs: Craft[] = []
function curtain(side: number, open: number) {
  const g = new T.PlaneGeometry(1, 1, 32, 11)
  const p = g.attributes.position
  for (let j = 0; j < p.count; j++) {
    const u = p.getX(j) + 0.5,
      v = 0.5 - p.getY(j),
      l = 0.211 + open * 0.058 + 0.117 * Math.sin(v * 2.68) + 0.047 * v
    p.setXYZ(
      j,
      side * (l + (0.551 - l) * u),
      0.574 - 1.148 * v,
      0.014 + 0.012 * Math.sin(u * pi * 9 + 0.4 * v) + 0.007 * (1 - v),
    )
  }
  return g
}
function build(index: number) {
  const k = new Craft()
  k.put(frame, cream, [0, 0, 0.002])
  k.put(rim, brass, [0, 0, 0.093])
  k.put(rubber, 0x2b2521, [0, 0, 0.084])
  k.put(opening, room, [0, 0, 0.004])
  k.put(opening, glass, [0, 0, 0.101])
  for (const s of sides) {
    if (index !== 3) k.put(curtain(s, index), linen, [0, 0, 0.008])
    for (const h of [-0.414, 0, 0.414]) k.put(screw, brass, [s * 0.585, h, 0.102], [1, 1, 1], [half, 0, 0])
    k.box(brass, s * 0.049, 0.214, 0.153, 0.064, 0.018, 0.03)
  }
  k.box(0x55422f, 0, 0.203, 0.114, 1.099, 0.053, 0.033)
  k.box(brass, 0, 0.214, 0.131, 1.098, 0.022, 0.025)
  k.box(cream, 0, -0.65, 0.097, 1.284, 0.052, 0.191)
  k.box(cream, 0, -0.681, 0.064, 1.23, 0.017, 0.108)
  return k
}
export function deckWindow(k: Craft, x: number, y: number, z: number, yaw: number) {
  const n = Math.abs(Math.round(7.35 * x + z * 3.82 + y)) % 4
  designs[n] ??= build(n)
  k.merge(designs[n], x, y, z, yaw)
}
