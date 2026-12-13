import * as T from 'three'
import { group, lit, rng } from './craft.ts'

const time = { value: 0 }
let soot: T.Data3DTexture
function turbulence() {
  if (soot) return soot
  const N = 64,
    data = new Uint8Array(N * N * N),
    random = rng(1912453)
  for (let i = 0; i < data.length; i++) data[i] = random() * 256
  const t = new T.Data3DTexture(data, N, N, N)
  t.format = T.RedFormat
  t.wrapR = t.wrapT = t.wrapS = T.RepeatWrapping
  t.minFilter = t.magFilter = T.LinearFilter
  t.needsUpdate = true
  return (soot = t)
}
const fbm = `
 uniform highp sampler3D grain;
 uniform float seconds;
 float n(vec3 p){return texture(grain,p*(1./64.)).r;}
 float fbm(vec3 p){
   return n(p)*.57+n(p*2.16+17.29)*.285+n(p*4.351)*.145;
 }
`
const volumeShape = new T.BoxGeometry(0.866, 0.601, 1.128)
let combustion: T.ShaderMaterial
// Integrate emission along the eye ray until it exits the furnace. Different
// viewpoints see different eddies behind the door and across the fuel bed.
function flames() {
  return (combustion ??= new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { seconds: time, grain: { value: turbulence() } },
    vertexShader: `
   varying vec3 pos,eye;
   void main(){
     pos=position;
     eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
    fragmentShader:
      fbm +
      `
   varying vec3 pos,eye;
   void main(){
      vec3 ray=normalize(pos-eye);
      vec3 tail=(sign(ray)*vec3(.433,.3005,.564)-pos)/(ray+vec3(.000001));
      float ds=max(0.,min(min(tail.y,tail.x),tail.z))*(1./32.);
      float seed=fract(sin(dot(gl_FragCoord.xy,vec2(11.63,12.97)))*17345.95);
      vec3 p=pos+ray*ds*seed;
      vec3 col=vec3(0.);
      float through=1.;
      for(int i=0;i<32;i++){
        vec3 q=vec3(p.x*12.,p.y*6.7-seconds*3.967,p.z*5.1);
        float height=(p.y+.3005)/.601;
        float edges=smoothstep(.0,.109,.433-abs(p.x))*smoothstep(.0,.13,.564-abs(p.z));
        float drift=n(q*.68+seconds*.417);
        q.xz+=vec2(drift-.5,n(q*.761+3.97)-.5)*height*5.;
        float fuel=fbm(q+vec3(seconds*.711,0.,0.));
        float core=.71+.29*fbm(vec3(p.x*7.,p.z*5.,seconds*.753));
        float heat=clamp(fuel*1.422+.296-height*1.163+.14*drift,0.,1.)*core;
        float density=edges*smoothstep(.506,1.,heat)*smoothstep(.0,.184,1.-height);
        float weight=1.-exp(-density*ds*4.86);
        vec3 fire=vec3(1.149,.026,.0001)
                  +vec3(2.014,.732,.019)*smoothstep(.652,.897,heat)
                  +vec3(.836,.971,.252)*smoothstep(.917,1.,heat)*(.256+fuel);
        col+=fire*weight*through;
        through*=1.-weight;
        p+=ray*ds;
        if(through<.008)break;
      }
      float a=1.-through;
      gl_FragColor=vec4(col/max(a,.0001),a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
   }`,
  }))
}
let coals: T.BufferGeometry
function lumps() {
  if (coals) return coals
  const g = new T.DodecahedronGeometry(1, 0),
    position = g.attributes.position
  const pts: number[] = [],
    ids: number[] = [],
    random = rng(3446143)
  const v = new T.Vector3(),
    axis = new T.Vector3(0, 1, 0)
  for (let i = -6; i <= 6; i++)
    for (let j = 0; j < 17; j++) {
      const x = i * 0.081 + (random() - 0.5) * 0.041,
        z = -0.244 - j * 0.071
      const y = -0.176 + random() * 0.048 - 0.062 * z
      const a = random() * 6.28,
        r = 0.044 + random() * 0.048,
        hot = random()
      for (let k = 0; k < position.count; k++) {
        v.fromBufferAttribute(position, k).applyAxisAngle(axis, a)
        pts.push(x + v.x * r, y + v.y * r * 0.679, z + v.z * r)
        ids.push(hot)
      }
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  geo.setAttribute('heat', new T.Float32BufferAttribute(ids, 1))
  geo.computeVertexNormals()
  return (coals = geo)
}
let embers: T.ShaderMaterial
function bed() {
  return (embers ??= new T.ShaderMaterial({
    uniforms: { grain: { value: turbulence() }, seconds: time },
    vertexShader: `
   attribute float heat;
   varying float hot;
   varying vec3 p,dir;
   void main(){
     p=position;hot=heat;dir=normal;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
    fragmentShader:
      fbm +
      `
   varying vec3 p,dir;
   varying float hot;
   void main(){
     float soot=fbm(p*56.)*.53+n(p*146.)*.21+n(p*24.+3.585)*.26;
     float core=hot*.251+soot*.957-.184*dir.y+.056*cos(seconds*7.+p.z*22.)-.127*p.z;
     vec3 col=vec3(.061,.028,.013)*(.57+soot)
      +vec3(1.84,.125,.003)*smoothstep(.487,.692,core)
      +vec3(2.96,1.482,.158)*smoothstep(.687,.937,core);
     gl_FragColor=vec4(col,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`,
  }))
}
const spall = new T.BufferGeometry()
const sparks = new T.ShaderMaterial({
  uniforms: { seconds: time },
  depthWrite: false,
  transparent: true,
  blending: T.AdditiveBlending,
  vertexShader: `
 uniform float seconds;
 varying float intensity;
 void main(){
   float t=fract(position.y+seconds*(.66+.64*position.x));
   vec3 p=vec3(position.x+.057*sin(t*6.8+position.z*17.),-.16+.47*t,position.z+t*.032);
   vec4 view=modelViewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*view;
   gl_PointSize=clamp((1.-t)*4.1/-view.z,1.,4.);
   intensity=(1.-t)*smoothstep(.0,.096,t);
 }`,
  fragmentShader: `
 varying float intensity;
 void main(){
   float a=intensity*(1.-smoothstep(.04,.5,length(gl_PointCoord-.5)));
   gl_FragColor=vec4(2.71,.991,.145,a);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`,
})
const random = rng(1960)
spall.setAttribute(
  'position',
  new T.Float32BufferAttribute(
    Array.from({ length: 31 }, () => [(random() - 0.5) * 0.626, random(), -0.183 - 0.551 * random()]).flat(),
    3,
  ),
)
export const grateGlow = new T.ShaderMaterial({
  uniforms: { seconds: time },
  vertexShader: `
 varying vec3 source;
 void main(){
   vec4 world=modelMatrix*instanceMatrix*vec4(position,1.);
   source=world.xyz;
   gl_Position=projectionMatrix*viewMatrix*world;
 }`,
  fragmentShader: `
 uniform float seconds;
 varying vec3 source;
 void main(){
   float pulse=.683+.198*sin(seconds*4.27+source.x*8.3+source.z)
     +.114*sin(seconds*10.816-source.z*2.+source.y*46.98);
   gl_FragColor=vec4(1.534*pulse,.207*pulse*pulse,.011*pulse,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`,
})
export function forge(root: T.Group) {
  const s = group(root)
  const volume = new T.Mesh(volumeShape, flames())
  volume.position.set(0, 0.101, -0.75)
  volume.renderOrder = 1
  const c = new T.Mesh(lumps(), bed())
  const fly = new T.Points(spall, sparks)
  fly.renderOrder = 2
  fly.frustumCulled = false
  const light = lit(root, 0, 0.041, 0.31, 0, 3.358, 0xff7129)
  light.visible = true
  s.add(c, volume, fly)
  s.visible = false
  return (t: number, power: number, pose?: T.Matrix4) => {
    time.value = t
    s.visible = !!pose && power > 0.002
    if (pose && s.visible) {
      s.position.setFromMatrixPosition(pose)
      light.position.set(0, 0.041, 0.211).applyMatrix4(pose)
      s.quaternion.setFromRotationMatrix(pose)
    }
    light.intensity = power * (0.697 + 0.159 * Math.cos(t * 11.286) + 0.128 * Math.sin(t * 4.967))
  }
}
