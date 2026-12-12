import * as T from 'three'
import { Water } from 'three/addons/objects/Water.js'
import { panorama, V, half, rng, pi, clamp } from './craft.ts'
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
const cloudShader = `
varying vec3 ray;
uniform float t;
uniform float night;
uniform float haze;
uniform sampler2D marine;
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float noise(vec2 p){vec2 f=fract(p);p=floor(p); f=f*f*(3.-2.*f); return mix(mix(hash(p),hash(p+vec2(1,0)),f.x),mix(hash(p+vec2(0,1)),hash(p+1.),f.x),f.y);}
float fbm(vec2 p){float f=.0;float a=.5;for(int i=0;i<6;i++){ f+=a*noise(p);p=p*2.12+31.;a*=.5;}return f;}
void main(){
 vec3 d=normalize(ray);
 float h=max(d.y,0.);
 vec3 sun=normalize(vec3(.64,.19,.74));
 float l=max(dot(sun,d),0.);
 vec3 c=mix(vec3(.64,.81,1.01),vec3(.025,.13,.39),pow(h,.35));
 c+=vec3(1.,.64,.32)*(.6*pow(l,6.)+3.*pow(l,190.)+15.*smoothstep(.99988,.99996,l));
 vec2 p=d.xz/max(.035,h)*vec2(.81,1.25)+vec2(t*.007,8.);
 float w=fbm(p);
 c=mix(c,vec3(1.,.98,.94)*(.6+w+pow(l,9.)),smoothstep(.555-haze*.16,.77,w)*smoothstep(.01,.15,h));
 vec3 n=mix(vec3(.021,.047,.085),vec3(.001,.006,.022),pow(h,.44));
 float star=hash(floor(d.xy*1234.+d.z*915.));
 n+=vec3(.78,.88,1.)*smoothstep(.998,1.,star)*smoothstep(.05,.48,h)*(1.-w);
 n+=smoothstep(.46,.8,w)*smoothstep(.02,.18,h)*vec3(.01,.015,.019);
 vec2 uv=vec2(.667+atan(d.z,d.x)*.15915494,.503+asin(clamp(d.y,.0,1.))*.31830989);
 vec3 photo=texture2D(marine,uv).rgb;
 c=mix(photo*1.36+c*.066,n,night);
 c=mix(c,mix(vec3(.62,.73,.78),vec3(.032,.064,.105),night),haze*.88);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
export function atmosphere(scene: T.Scene) {
  const sky = new T.Mesh(
    new T.SphereGeometry(3200, 48, 32),
    new T.ShaderMaterial({
      uniforms: { marine: { value: panorama }, t: { value: 0 }, night: { value: 0 }, haze: { value: 0 } },
      vertexShader:
        'varying vec3 ray; void main(){ray=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}',
      fragmentShader: cloudShader,
      depthWrite: false,
      side: T.BackSide,
    }),
  )
  sky.frustumCulled = false
  sky.renderOrder = -10
  const sea = new Water(new T.PlaneGeometry(7000, 7000, 380, 380), {
    textureWidth: 1024,
    textureHeight: 1024,
    waterNormals: ripples(),
    fog: true,
    sunDirection: new V(0.64, 0.19, 0.74).normalize(),
    distortionScale: 6.9,
  })
  const surface = sea.geometry.getAttribute('position')
  for (let i = 0; i < surface.count; i++) {
    const x = surface.getX(i) / 3500,
      z = surface.getY(i) / 3500
    surface.setXY(i, 3500 * x * (0.042 + 0.958 * x * x), 3500 * z * (0.042 + 0.958 * z * z))
  }
  sea.material.vertexShader = sea.material.vertexShader
    .replace(
      'worldPosition = mirrorCoord.xyzw;',
      `
  vec2 q=mirrorCoord.xz;
  mirrorCoord.y+=.11*sin(q.x*.52+time*1.81)*cos(q.y*.67-time*.71)+.065*sin(q.x*.45+q.y*1.15+time);
  worldPosition=mirrorCoord;
 `,
    )
    .replace('modelViewMatrix * vec4( position, 1.0 )', 'viewMatrix * worldPosition')
  // Anchor foam to the hull's waterline. Drift the noise astern, independently of the camera.
  sea.material.uniforms.wake = { value: 1 }
  sea.material.fragmentShader =
    'uniform float wake;\n' +
    sea.material.fragmentShader.replace(
      'vec3 outgoingLight = albedo;',
      `vec3 outgoingLight = albedo;
    vec2 pos=worldPosition.xz;
    float along=134.5-pos.x;
    float width=min(14.14,max(.0,along*.327-.00093*along*along));
    if(pos.x<80.)width=14.14;
    float side=abs(pos.y)-width;
    float spread=max(0.,side);
    float run=clamp(along/64.,0.,1.);
    float stern=smoothstep(210.,285.,along);
    float decay=smoothstep(-3.,5.,along)*(1.-smoothstep(280.,470.,along));
    vec2 adv=pos*vec2(.057,.137)+vec2(time*.84,0.);
    vec3 detail=texture2D(normalSampler,adv*.108).xyz+texture2D(normalSampler,adv*.052).xyz-1.;
    float cells=detail.x*2.5+detail.y*1.3;
    float crest=side-run*1.3-stern*(along-180.)*.047+cells*1.6;
    float white=exp(-abs(crest)*(.72-.51*stern))*(.79+.53*cells);
    white+=stern*exp(-abs(pos.y)*.104)*(.43+.5*cells);
    float fringe=exp(-abs(side)*.159)*(.31+detail.y);
    float strength=decay*wake*clamp(white+fringe,.0,.85)*(.51+.49*sin(175.*detail.x)*cos(96.*detail.y));
    outgoingLight=mix(albedo,vec3(0.37,.51,.58)*(.068+sunColor*.56),strength);`,
    )
  sea.rotation.x = -half
  scene.add(sky, sea)
  const fog = (scene.fog = new T.FogExp2(0xaccddd))
  const u = sea.material.uniforms
  return {
    sea,
    update(t: number, night: boolean, mist: number) {
      sky.material.uniforms.t.value = t
      sky.material.uniforms.night.value = +night
      sky.material.uniforms.haze.value = mist / 2
      fog.color.set(night ? 0x182d48 : 0x617788)
      fog.density = [0.00027, 0.0045, 0.017][mist]
      u.time.value = t * 0.65
      u.size.value = 8.5
      u.sunColor.value.set(night ? 0x162235 : 0xfff1d2)
      u.waterColor.value.set(night ? 0x031121 : 0x052536)
      u.distortionScale.value = night ? 4.7 : 11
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
