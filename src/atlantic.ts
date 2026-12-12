import * as T from 'three'
import { Water } from 'three/addons/objects/Water.js'
import { V, half, rng, pi, clamp } from './craft.ts'
function ripples() {
  const n = 256,
    data = new Uint8Array(n * n * 4),
    rand = rng(17)
  const waves = Array.from({ length: 30 }, () => [
    1 + Math.floor(52 * rand()),
    Math.round(39 * rand() - 19),
    rand() * pi * 2,
  ])
  for (let u = 0; u < n; u++)
    for (let v = 0; v < n; v++) {
      let x = 0,
        z = 0
      for (const [a, b, p] of waves) {
        const d = Math.cos(((u * a + v * b) * 2 * pi) / n + p) / Math.hypot(a, b)
        x += a * d
        z += b * d
      }
      data.set([clamp(128 + 7 * x, 0, 255), clamp(128 + 10 * z, 0, 255), 251, 255], (v * n + u) * 4)
    }
  const t = new T.DataTexture(data, n, n)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.magFilter = T.LinearFilter
  t.minFilter = T.LinearMipmapLinearFilter
  t.generateMipmaps = t.needsUpdate = true
  return t
}
// Deep water dispersion. Both the swim camera and the displaced grid use the same surface.
const spectrum = [
  [0.156, 0.135, 0.106, 1.31],
  [0.093, -0.18, 0.326, 1.91],
  [0.084, 0.43, 0.21, 2.17],
  [0.058, 0.31, -0.64, 2.64],
  [0.041, 0.798, 0.61, 3.14],
  [0.028, -1.31, 0.67, 3.81],
  [0.016, 1.12, 1.635, 4.41],
  [0.011, 2.05, -1.861, 5.21],
]
export function oceanY(x: number, z: number, t: number) {
  return spectrum.reduce((h, [a, k, l, w], i) => h + a * Math.sin(x * k + z * l + w * t + i * 2.48), 0)
}
const functions = `
uniform float night,haze;
uniform sampler2D marine;
vec3 skyColor(vec3 d, float t){
 float h=clamp(d.y,0.,1.);
 float lon=atan(d.z,d.x)*.159154943+.4582;
 vec2 uv=vec2(lon+sin(.0025*t)*.011*h,.506+.493*asin(h)*.63662);
 vec3 image=texture2D(marine,uv).rgb;
 vec3 day=min(vec3(28.),image*vec3(1.19,1.18,1.15));
 float fog=exp(-h*14.);
 day=mix(day,vec3(.57,.702,.826),.51*fog);
 vec3 dusk=mix(vec3(.023,.046,.079),vec3(.0014,.003,.012),pow(h,.42));
 dusk+=min(image,vec3(1.))*.0028;
 return mix(mix(day,dusk,night),mix(vec3(.54,.65,.74),vec3(.02,.04,.065),night),haze*.92);
}
`
const skyShader =
  functions +
  `
varying vec3 ray;
uniform float t;
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float stars(vec3 d,float n,float threshold){
 vec2 p=d.xz/(d.y+1.)*n;
 vec2 i=floor(p);
 float w=hash(i);
 vec2 delta=fract(p)-.17-.66*vec2(hash(i+3.),hash(i-5.));
 float sz=clamp(length(fwidth(p))*.31,.052,.29);
 return exp(-dot(delta,delta)/(sz*sz))*smoothstep(threshold,1.,w)*(.45+.55*hash(i*19.));
}
void main(){
 vec3 d=normalize(ray);
 vec3 c=skyColor(d,t);
 if(night>.5)c+=vec3(.82,.89,1.)*(stars(d,174.,.963)*1.78+stars(d,423.,.92)*.41)*smoothstep(.018,.37,d.y)*(1.-haze);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
const displacement = `
uniform float night;
varying vec2 slope;
void swell(inout vec4 point){
 slope=vec2(0.);
 float a=1.-.81*night;
 ${spectrum
   .map(
     ([amp, k, l, w], i) => `{
 vec2 k=vec2(${k},${l});
 float phase=dot(k,point.xz)+time*${w}+${(i * 2.48).toFixed(2)};
 point.y+=a*${amp}*sin(phase);
 slope+=a*${amp}*k*cos(phase);}`,
   )
   .join('\n')}
}`
const shading = `
 vec2 p=worldPosition.xz;
 vec3 dir=normalize(eye-worldPosition.xyz);
 float dist=length(eye-worldPosition.xyz);
 vec2 flow=p+vec2(.93,-.32)*time;
 vec2 noise=texture2D(normalSampler,flow*.0096).rg-.5;
 noise+=.56*(texture2D(normalSampler,mat2(.84,-.54,.54,.84)*(p*.029+time*.021)).rg-.5);
 noise+=.41*(texture2D(normalSampler,p*.096-vec2(.05,.016)*time).rg-.5);
 vec2 gradient=slope+(.71-.46*night)*noise;
 gradient*=1.-.88*smoothstep(200.,970.,dist);
 vec3 n=normalize(vec3(-gradient.x,1.,-gradient.y));
 vec3 r=reflect(-dir,n);
 float facing=clamp(dot(n,dir),.04,1.);
 float fresnel=.024+.891*pow(1.-facing,4.6);
 vec2 uv=mirrorCoord.xy/mirrorCoord.w;
 vec2 bend=n.xz*(.107+min(.163,1.9/dist));
 vec3 planar=texture2D(mirrorSampler,clamp(uv+bend,.001,.999)).rgb;
 vec3 reflected=skyColor(vec3(r.x,abs(r.y),r.z),time);
 float ship=1.-smoothstep(14.,82.,abs(p.y)-max(0.,.05*(135.-p.x)));
 ship*=1.-smoothstep(125.,190.,abs(p.x));
 float under=clamp((.038-r.y)*3.,0.,.75);
 reflected=mix(reflected,min(vec3(7.),planar),ship*(.82-.45*under));
 float light=pow(max(0.,dot(r,sunDirection)),450.);
 float scatter=clamp(.43+worldPosition.y*1.06+gradient.y*.93,.0,1.);
 vec3 deep=mix(vec3(.003,.026,.048),vec3(.014,.116,.157),scatter);
 deep*=1.-.957*night;
 vec3 outgoingLight=mix(deep,reflected,fresnel)+sunColor*(1.-night)*(1.-haze)*light*6.;
 float run=134.5-p.x;
 float width=min(14.08,max(.0,run*.346-.00092*run*run));
 if(p.x<68.)width=14.08;
 float side=abs(p.y)-width;
 float aft=smoothstep(217.,284.,run);
 float trail=smoothstep(-4.,6.,run)*(1.-smoothstep(268.,590.,run));
 vec2 stream=p*vec2(.0041,.015)+vec2(time*.044,0.);
 float cells=(texture2D(normalSampler,stream*.49).r+texture2D(normalSampler,stream*1.13).g-1.)*2.1;
 float wash=exp(-abs(side-.44-aft*(run-191.)*.053+cells*2.3)*(.67-.43*aft));
 wash+=.49*exp(-abs(side+.64)*.218)+aft*exp(-abs(p.y)*.076);
 wash+=.36*exp(-abs(side+.4-.102*run+cells*2.)*.387);
 float foam=trail*wake*smoothstep(.25,1.57,wash+cells*.42+noise.x*1.18);
 foam+=.25*smoothstep(.31,.53,worldPosition.y+noise.y*.64);
 outgoingLight=mix(outgoingLight,vec3(.63,.78,.816)*(1.-.957*night),clamp(foam,0.,.89));
 float edge=smoothstep(280.,2170.,dist);
 outgoingLight=mix(outgoingLight,skyColor(normalize(vec3(-dir.x,.0,-dir.z)),time)*.965,edge);
`
export function atmosphere(scene: T.Scene, panorama: T.Texture) {
  const shared = { marine: { value: panorama }, night: { value: 0 }, haze: { value: 0 } }
  const sky = new T.Mesh(
    new T.SphereGeometry(3200, 48, 32),
    new T.ShaderMaterial({
      uniforms: { ...shared, t: { value: 0 } },
      vertexShader:
        'varying vec3 ray; void main(){ray=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}',
      fragmentShader: skyShader,
      depthWrite: false,
      side: T.BackSide,
    }),
  )
  sky.frustumCulled = false
  sky.renderOrder = -10
  const sea = new Water(new T.PlaneGeometry(8200, 8200, 540, 420), {
    textureWidth: 1280,
    textureHeight: 768,
    waterNormals: ripples(),
    fog: true,
    sunDirection: new V(0.441, 0.742, 0.507).normalize(),
  })
  const v = sea.geometry.getAttribute('position')
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i) / 4100,
      z = v.getY(i) / 4100
    v.setXY(i, x * (175 + 3925 * x ** 6), z * (98 + 4002 * z ** 6))
  }
  const mat = sea.material,
    u = mat.uniforms
  Object.assign(u, shared, { wake: { value: 1 } })
  mat.vertexShader = mat.vertexShader
    .replace('void main()', displacement + '\nvoid main()')
    .replace('worldPosition = mirrorCoord.xyzw;', 'swell(mirrorCoord); worldPosition=mirrorCoord;')
    .replace('modelViewMatrix * vec4( position, 1.0 )', 'viewMatrix*worldPosition')
  mat.fragmentShader =
    functions +
    '\nuniform float wake; varying vec2 slope;\n' +
    mat.fragmentShader.replace(/vec4 noise = getNoise[\s\S]*?vec3 outgoingLight = albedo;/, shading)
  sea.rotation.x = -half
  scene.add(sky, sea)
  const fog = (scene.fog = new T.FogExp2(0xaccddd))
  return {
    sea,
    update(t: number, night: boolean, mist: number) {
      sky.material.uniforms.t.value = u.time.value = t
      shared.night.value = +night
      shared.haze.value = mist / 2
      fog.color.set(night ? 0x23374d : 0xc6d5de)
      fog.density = [0.000067, 0.0045, 0.017][mist]
    },
  }
}
function puffMap() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!,
    rand = rng(75)
  for (let i = 0; i < 180; i++) {
    const r = rand() ** 0.5 * 42,
      a = rand() * 2 * pi,
      x = 64 + Math.cos(a) * r,
      y = 64 + Math.sin(a) * r
    const f = g.createRadialGradient(x, y, 0, x, y, 22)
    f.addColorStop(0, 'rgba(255,255,255,.16)')
    f.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = f
    g.fillRect(x - 22, y - 22, 44, 44)
  }
  return new T.CanvasTexture(c)
}
export function effects(scene: T.Scene) {
  const tex = puffMap(),
    random = rng(199)
  function plume(n: number, color: number) {
    const m = new T.SpriteMaterial({ map: tex, transparent: true, color, depthWrite: false })
    return Array.from({ length: n }, () => {
      const p = new T.Sprite(m.clone())
      scene.add(p)
      return { p, phase: random(), off: random() * 2 - 1 }
    })
  }
  const smoke = plume(144, 0x36332f),
    steam = plume(90, 0xbfe1ef)
  const ice = new T.IcosahedronGeometry(1, 78)
  const v = ice.getAttribute('position')
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      y = v.getY(i),
      z = v.getZ(i)
    const m =
      1 +
      0.12 * Math.sin(6 * x + 3 * y) * Math.cos(7 * z) +
      0.043 * Math.cos(x * 36 + y * 9) +
      0.023 * Math.sin(z * 57) +
      0.009 * Math.sin(z * 161 + y * 53) * Math.cos(x * 162)
    v.setXYZ(i, 16 * x * m, 18 * y * m + 3 * x - 4 * z, 13 * z * m)
  }
  ice.computeVertexNormals()
  const blue: number[] = []
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      y = v.getY(i),
      z = v.getZ(i)
    const vein = Math.sin(y * 4 + z * 0.83 + Math.sin(x * 1.5) * 0.5) + Math.sin(y * 12.6 + x * 2.4)
    const t = clamp(0.55 + y * 0.039 + 0.114 * vein + 0.09 * Math.sin(x * 5))
    blue.push(0.31 + 0.62 * t, 0.61 + 0.36 * t, 0.84 + 0.16 * t)
  }
  ice.setAttribute('color', new T.Float32BufferAttribute(blue, 3))
  const berg = new T.Mesh(
    ice,
    new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.53, emissive: 0x0b1523 }),
  )
  scene.add(berg)
  return function particles(t: number, film: boolean, iceX: number) {
    berg.visible = film && t < 24
    berg.position.set(iceX, 2.25, 26.55)
    const stop = film ? clamp((t - 15) / 9) : 0
    smoke.forEach(({ p, phase, off }, i) => {
      const a = (t / 12 + phase) % 1,
        x = [40, 15, -10][i % 3]
      p.position.set(x - 108 * a, 43 + 13 * a + 2 * off * a, off * (2 + 6 * a) + a * 12)
      p.scale.setScalar(7 + 25 * a)
      p.material.opacity = 0.139 * (1 - a) * (1 - stop)
      p.visible = p.material.opacity > 0.003
    })
    steam.forEach(({ p, phase, off }, i) => {
      p.visible = film && t > 11.7 && t < 70.5
      if (!p.visible) return
      const a = (t * 0.74 + phase) % 1,
        s = i % 2 ? 1 : -1
      const x = t < 21 ? iceX : t < 52 ? 120 - 2.5 * (t - 36) : t < 61 ? 20 : -43
      const active = t < 19 || t > 41
      p.position.set(x + off * (t < 21 ? 6 : 31), a * (t < 21 ? 6 : 4), t < 21 ? 13.7 : s * (13 + off * 4))
      p.scale.setScalar(1 + a * (t < 21 ? 3 : 8))
      p.material.opacity = active ? 0.144 * (1 - a) : 0
    })
  }
}
