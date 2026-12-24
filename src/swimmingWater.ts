import * as T from 'three'
import { Craft, dayglass, half, release, sides, type Tick } from './craft.ts'

export const poolHalfWidth = 2.1336,
  poolHalfLength = 4.572,
  poolLevel = -0.16,
  poolDepth = 1.8288
export const bathLadders = [
  { x: 0, sign: 1 },
  { x: 1.294, sign: -1 },
]

// Flat-interface Snell projection. A ray in water has a smaller angle to
// the normal than the ray leaving the water. Project the actual floor,
// walls and ladder at the apparent depth of each vertex. The surface pass
// adds the high-frequency changes of the normal.
const basinVertex = `
uniform float level;
varying vec3 p;
varying vec3 norm;
void main(){
 vec4 v=vec4(position,1.);
 vec3 n=normal;
 #ifdef USE_INSTANCING
    v=instanceMatrix*v;
    n=mat3(instanceMatrix)*n;
 #endif
 p=(modelMatrix*v).xyz;
 norm=normalize(mat3(modelMatrix)*n);
 float a=max(.035,cameraPosition.y-level);
 float d=max(0.,level-p.y);
 float r=length(cameraPosition.xz-p.xz);
 float t=r/(a+.75*d);
 const float n2=1.783;
 for(int j=0;j<4;j++){
    float k=sqrt(n2+(n2-1.)*t*t);
    t-=(t*(a+d/k)-r)/(a+d*n2/(k*k*k));
 }
 vec3 apparent=vec3(p.x,level-d/sqrt(n2+(n2-1.)*t*t),p.z);
 gl_Position=projectionMatrix*viewMatrix*vec4(apparent,1.);
}
`
const basinFragment = `
uniform float level,seconds,night;
uniform vec2 bounds;
uniform int kind;
varying vec3 p;
varying vec3 norm;
float grout(vec2 coord){
 vec2 edge=abs(fract(coord+.5)-.5);
 vec2 aa=clamp(fwidth(coord)*.59,.005,.311);
 vec2 m=1.-smoothstep(vec2(.013)-aa,vec2(.014)+aa,edge);
 return max(m.x,m.y);
}
float caustic(vec2 u){
 // Narrow folds produced by intersecting refracted wavefronts.
 float t=seconds*.73;
 u=vec2(u.x*1.2,u.y)*5.;
 vec2 q=u+.63*sin(u.yx*1.31+vec2(t,-t))+.3*sin(u*2.17+vec2(1.66*t,-.725*t));
 vec3 a=vec3(q.x,q.y,dot(q,vec2(-.76,.927)))+vec3(t,-.75*t,1.23*t);
 vec3 c=cos(a+.84*sin(a.yzx*1.37+.542*t));
 float focus=abs(c.x+c.y*.9+c.z*.71);
 return .53*exp(-focus*2.71)+.94*exp(-focus*12.);
}
void main(){
 vec3 n=normalize(norm);
 float d=level-p.y;
 bool base=abs(n.y)>.78;
 vec2 uv=base?p.xz+bounds:vec2(abs(n.x)>.5?p.z+bounds.y:p.x+bounds.x,d);
 vec2 tile=uv/.1524;
 float id=fract(sin(dot(floor(tile),vec2(12.331,41.82)))*484.15);
 vec3 ceramic=vec3(.786,.829,.769)*(.955+.057*id);
 vec2 edge=bounds-abs(p.xz);
 float wall=base?min(edge.x,edge.y):abs(n.x)>.5?edge.y:edge.x;
 if(kind==0){
   float h=base?wall:d;
   float band=base?0.2286:.381;
   float stripe=1.-smoothstep(.072,.078,abs(h-band));
   stripe+=1.-smoothstep(.009,.014,abs(abs(h-band)-.103));
   ceramic=mix(ceramic,vec3(.023,.155,.196),stripe);
   ceramic*=1.-.29*grout(tile);
   ceramic*=.67+.33*smoothstep(.0,.163,wall);
 }else if(kind==1){
   float sheen=pow(max(dot(n,normalize(vec3(.59,.72,.114))),0.),9.);
   ceramic=vec3(.155,.202,.22)+sheen*.98;
 }else{
   ceramic=vec3(.42,.21,.096);
 }
 float beams=caustic(p.xz+vec2(-.44,-.61)*d);
 float sideLight=.38+.62*pow(.5+.5*cos(3.458*p.z+.38*d),3.);
 sideLight*=1.-night*.897;
 vec3 light=vec3(.27,.353,.402)+sideLight*vec3(.355,.49,.544);
 light+=vec3(.64,1.04,1.18)*beams*(.17+.84*sideLight);
 float path=max(.0,d)*(1. + .18*min(1.,length(cameraPosition.xz-p.xz)*.42));
 vec3 through=exp(-path*vec3(.71,.281,.193));
 vec3 result=ceramic*light*through+vec3(.025,.26,.294)*(1.-through)*(.613-.263*night);
 gl_FragColor=vec4(result,1.);
}
`

const waves = `
uniform float seconds,level;
uniform vec2 bounds;
uniform vec4 wake[6];
vec3 ripple(vec2 x,vec2 k,float speed,float a){
  float theta=dot(x,k)+speed*seconds;
  return a*vec3(sin(theta),k*cos(theta));
}
vec3 wave(vec2 x){
 vec3 h=ripple(x,vec2(1.11,2.104),-2.36,.0081)
       +ripple(x,vec2(-3.24,.861),3.517,.0054)
       +ripple(x,vec2(.459,-5.713),4.738,.0043)
       +ripple(x,vec2(-7.541,-4.03),-5.911,.0029)
       +ripple(x,vec2(11.35,6.417),6.402,.00191)
       +ripple(x,vec2(3.791,-14.614),-6.985,.00148)
       +ripple(x,vec2(-17.65,-2.771),7.538,.00122);
 for(int j=0;j<6;j++){
    vec4 event=wake[j];
    vec2 d=x-event.xy;
    float age=seconds-event.z;
    float r=length(d)+.0001;
    float delta=r-age*1.46;
    float envelope=event.w*smoothstep(0.,.21,r)*exp(-delta*delta*6.-age*1.19);
    float theta=delta*18.;
    h+=envelope*vec3(sin(theta),(18.*cos(theta)-delta*12.*sin(theta))*d/r);
 }
 vec2 range=bounds-abs(x);
 return h*smoothstep(.0,.173,min(range.x,range.y));
}
`
const surfaceVertex =
  waves +
  `
varying vec3 world;
void main(){
 world=(modelMatrix*vec4(position,1.)).xyz;
 world.y=level+wave(world.xz).x;
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}
`
const surfaceFragment =
  waves +
  `
uniform sampler2D mirror,under;
uniform mat4 reflected,projectionMatrix;
varying vec3 world;
vec2 projectPoint(mat4 vp,vec3 p){
 vec4 q=vp*vec4(p,1.);
 return q.xy/max(.001,q.w)*.5+.5;
}
vec2 safeUV(vec2 base,vec2 uv){
 vec2 margin=min(base,1.-base);
 vec2 weight=smoothstep(vec2(.0),vec2(.071),margin);
 return clamp(mix(base,uv,weight),vec2(.001),vec2(.999));
}
void main(){
 vec3 eye=normalize(cameraPosition-world);
 float range=length(cameraPosition-world);
 vec3 w=wave(world.xz);
 vec3 fine=ripple(world.xz,vec2(27.27,-22.57),-9.811,.000719)
          +ripple(world.xz,vec2(-18.64,48.153),12.472,.00039)
          +ripple(world.xz,vec2(56.17,36.277),-14.728,.000257);
 vec2 slope=w.yz+fine.yz*(1.-.75*smoothstep(2.,10.,range));
 vec3 n=normalize(vec3(-slope.x,1.,-slope.y));
 vec3 datum=vec3(world.x,level,world.z);
 vec3 reflection=reflect(-eye,n);
 vec3 straight=reflect(-eye,vec3(0.,1.,0.));
 vec2 uv=projectPoint(reflected,datum);
 vec2 moved=projectPoint(reflected,world+(reflection-straight)*min(1.131,.43*range));
 vec3 gleam=texture2D(mirror,safeUV(uv,moved)).rgb;
 vec3 bent=refract(-eye,n,.749)-refract(-eye,vec3(0.,1.,0.),.749);
 mat4 vp=projectionMatrix*viewMatrix;
 vec2 below=projectPoint(vp,datum);
 vec2 edge=bounds-abs(datum.xz);
 float distanceToWall=min(edge.x,edge.y);
 vec3 target=datum+bent*min(1.44,.57*range)*smoothstep(.0,.192,distanceToWall);
 vec3 transmitted=texture2D(under,safeUV(below,projectPoint(vp,target))).rgb;
 float fresnel=.026+.954*pow(1.-max(0.,dot(eye,n)),4.69);
 vec3 water=mix(transmitted,gleam,fresnel);
 water+=vec3(.005,.017,.018)*(1.-fresnel);
 gl_FragColor=vec4(water,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
`

function submerged(time: { value: number }) {
  const scene = new T.Scene()
  scene.background = new T.Color(0.019, 0.137, 0.158)
  const mats = [0, 1, 2].map(
    (kind) =>
      new T.ShaderMaterial({
        uniforms: {
          level: { value: poolLevel },
          bounds: { value: new T.Vector2(poolHalfWidth, poolHalfLength) },
          seconds: time,
          night: dayglass.uniforms.night,
          kind: { value: kind },
        },
        side: T.DoubleSide,
        vertexShader: basinVertex,
        fragmentShader: basinFragment,
      }),
  )
  const x = poolHalfWidth,
    z = poolHalfLength,
    h = poolDepth,
    y = poolLevel - h / 2
  const k = new Craft()
  const bottom = new T.PlaneGeometry(2 * x, 2 * z, 56, 120),
    end = new T.PlaneGeometry(2 * x, h, 56, 24),
    side = new T.PlaneGeometry(2 * z, h, 120, 24)
  k.put(bottom, mats[0], [0, poolLevel - h, 0], [1, 1, 1], [-half, 0, 0])
  for (const s of sides) {
    k.put(end, mats[0], [0, y, s * z])
    k.put(side, mats[0], [s * x, y, 0], [1, 1, 1], [0, half, 0])
  }
  for (const { x: cx, sign } of bathLadders) {
    for (const q of sides) {
      for (let i = 0; i < 12; i++) {
        const rail = (t: number): [number, number, number] => [
          cx + 0.314 * q,
          poolLevel - t * 0.114,
          sign * (z - 0.18 - t * 0.012),
        ]
        k.rod(mats[1], rail(i), rail(i + 1), 0.026, 10)
      }
    }
    for (let i = 0; i < 5; i++)
      k.box(mats[2], cx, poolLevel - 0.13 - i * 0.273, sign * (z - 0.201 - i * 0.029), 0.676, 0.041, 0.136)
  }
  k.bake(scene)
  return {
    scene,
    dispose: () => {
      release(scene)
      bottom.dispose()
      end.dispose()
      side.dispose()
      mats.forEach((m) => m.dispose())
    },
  }
}

export function swimmingWater(root: T.Group, ticks: Tick[]) {
  const time = { value: 0 },
    underwater = submerged(time)
  const reflected = new T.PerspectiveCamera(),
    transform = new T.Matrix4()
  const view = new T.Vector3(),
    up = new T.Vector3(),
    pixelSize = new T.Vector2()
  const reflection = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType })
  const basin = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType })
  const events = Array.from({ length: 6 }, () => new T.Vector4(0, 0, -10, 0))
  const geometry = new T.PlaneGeometry(2 * poolHalfWidth, 2 * poolHalfLength, 96, 192).rotateX(-half)
  const material = new T.ShaderMaterial({
    uniforms: {
      level: { value: poolLevel },
      bounds: { value: new T.Vector2(poolHalfWidth, poolHalfLength) },
      seconds: time,
      wake: { value: events },
      reflected: { value: transform },
      mirror: { value: reflection.texture },
      under: { value: basin.texture },
    },
    vertexShader: surfaceVertex,
    fragmentShader: surfaceFragment,
  })
  const surface = new T.Mesh(geometry, material)
  surface.name = 'Swimming Bath'
  surface.position.y = poolLevel
  root.add(surface)
  let ahead: T.Camera | undefined
  // As for the sea: both views of the basin come before the picture.
  root.userData.mirrorAhead = (renderer: T.WebGLRenderer, scene: T.Scene, camera: T.Camera) => {
    ahead = undefined
    surface.onBeforeRender(renderer, scene, camera, geometry, material, root)
    ahead = camera
  }
  surface.onBeforeRender = (renderer, scene, camera) => {
    if (ahead === camera) {
      ahead = undefined
      return
    }
    if (!(camera instanceof T.PerspectiveCamera) || !surface.visible) return
    const saved = renderer.getRenderTarget(),
      xr = renderer.xr.enabled
    renderer.getDrawingBufferSize(pixelSize)
    const scale = Math.min(1, 1536 / Math.max(1, pixelSize.x))
    const width = Math.max(1, Math.ceil(pixelSize.x * scale)),
      height = Math.max(1, Math.ceil(pixelSize.y * scale))
    reflection.setSize(width, height)
    basin.setSize(width, height)
    reflected.copy(camera, false)
    reflected.position.y = poolLevel * 2 - camera.position.y
    camera.getWorldDirection(view)
    view.y *= -1
    up.set(0, 1, 0).applyQuaternion(camera.quaternion)
    up.y *= -1
    reflected.up.copy(up)
    reflected.lookAt(view.add(reflected.position))
    reflected.updateMatrixWorld()
    transform.multiplyMatrices(reflected.projectionMatrix, reflected.matrixWorldInverse)
    try {
      surface.visible = false
      renderer.xr.enabled = false
      renderer.setRenderTarget(reflection)
      renderer.render(scene, reflected)
      renderer.setRenderTarget(basin)
      renderer.render(underwater.scene, camera)
    } finally {
      renderer.setRenderTarget(saved)
      renderer.xr.enabled = xr
      surface.visible = true
    }
  }
  let entered = false,
    at = 0
  const last = new T.Vector2()
  ticks.push((t) => {
    time.value = t
  })
  root.userData.disposeWater = () => {
    underwater.dispose()
    reflection.dispose()
    basin.dispose()
    geometry.dispose()
    material.dispose()
  }
  return (p?: { x: number; z: number }) => {
    if (!p) {
      entered = false
      return
    }
    const moved = Math.hypot(last.x - p.x, last.y - p.z)
    if (!entered || moved > 0.186 || time.value - events[at].z > 1.66) {
      at = (at + 1) % events.length
      events[at].set(p.x, p.z, time.value, entered ? (moved > 0.186 ? 0.011 : 0.004) : 0.027)
      last.set(p.x, p.z)
      entered = true
    }
  }
}
