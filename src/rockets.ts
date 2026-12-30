import { climb, lasting } from './signalTiming.ts'
import * as T from 'three'
import { rng } from './craft.ts'
import { fadeAt, filmFrame } from './sequence.ts'
import { toWorld } from './whitewater.ts'

// The distress signals from the starboard bridge wing: a shell that climbs,
// bursts with a loud report and throws out white stars that sink slowly. One
// table drives the sparks, the light on the ship and the sound. There were about
// eight, the last before collapsible C left. The film shows every other one.
type Rocket = { launch: number; burst: number; x: number; y: number; z: number }
export { climb, lasting } from './signalTiming.ts'
// The height is the height above the bridge. The real ones went far higher, out
// of every picture that still shows the ship.
export const rockets: Rocket[] = [
  [23.3, -9, 45, 8],
  [29.6, -4, 58, 12],
  [35, -5, 32, 9],
  [40, 4, 52, 10],
].map(([launch, x, y, z]) => ({ launch, burst: launch + climb, x, y, z }))

// The next one takes over from the dying stars of the last.
const flying = (t: number) => rockets.filter((r) => t >= r.launch && t < r.burst + lasting).at(-1)
// Where the burst hangs, for the light it throws.
export function burstAt(t: number, to: T.Vector3) {
  const r = flying(t)
  if (!r || t < r.burst) return false
  const wing = toWorld(filmFrame(r.launch).bow, 65.5, 22.6)
  to.set(wing.x + r.x, wing.y + r.y - 1.4 * (t - r.burst), 13.4 + r.z)
  return true
}
// How brightly the stars light the ship, from 0 to 1.
export function flashAt(t: number) {
  const r = flying(t),
    s = r ? t - r.burst : -1
  if (s < 0) return 0
  const flicker = 0.92 + 0.08 * Math.sin(s * 47) * Math.sin(s * 31 + 1)
  return fadeAt(0, 0.045, s) * (0.5 * Math.exp(-s * 6) + 0.5 * (1 - fadeAt(1.1, 3.9, s))) * flicker
}

const sparks = 200,
  stars = 34,
  tail = 24
export function rocketShell(scene: T.Object3D, subdued = false) {
  const plane = new T.PlaneGeometry(1, 1),
    g = new T.InstancedBufferGeometry(),
    random = rng(1912)
  g.index = plane.index
  g.setAttribute('position', plane.attributes.position)
  const way: number[] = [],
    seed: number[] = []
  const add = (kind: number, dir: number[], a: number, b: number, c: number) => {
    way.push(...dir, kind)
    seed.push(a, b, c, random())
  }
  // The burning shell, then the sparks it leaves behind.
  add(0, [0, 0, 0], 0, 0, 0)
  for (let i = 0; i < sparks; i++)
    add(1, [random() - 0.5, random() - 0.5, random() - 0.5], (i + random()) / sparks, random(), random())
  for (let i = 0; i < stars; i++) {
    // Evenly over a sphere, then disturbed.
    const h = 1 - (2 * (i + 0.5)) / stars,
      a = i * 2.39996 + 0.5 * random(),
      r = Math.sqrt(1 - h * h),
      // Some are flung far out, others hardly leave the shell, and one side of it
      // was packed badly.
      thin = Math.cos(a - 2.1) * r > 0.35,
      speed = (0.16 + 1.12 * random() ** 0.8) * (thin ? 0.55 : 1),
      dir = [r * Math.cos(a) * speed, h * speed + 0.15, r * Math.sin(a) * speed],
      life = 0.55 + 0.45 * random()
    for (let j = 0; j < tail; j++) add(2, dir, j / tail, life, i / stars)
  }
  add(3, [0, 0, 0], 0, 0, 0)
  g.setAttribute('way', new T.InstancedBufferAttribute(new Float32Array(way), 4))
  g.setAttribute('seed', new T.InstancedBufferAttribute(new Float32Array(seed), 4))
  const u = {
    clock: { value: -1 },
    origin: { value: new T.Vector3() },
    rise: { value: new T.Vector3() },
  }
  const material = new T.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
attribute vec4 way,seed;
uniform float clock;
uniform vec3 origin,rise;
varying vec2 disc;
varying vec3 glow;
varying float halo;
const float climb=${climb.toFixed(2)};
vec3 path(float s){
  float q=clamp(s/climb,0.,1.);
  // It never flies quite straight.
  return origin+rise*vec3(q*q,1.-pow(1.-q,1.7),q)+vec3(sin(q*9.),0.,cos(q*7.))*.35*q;
}
void main(){
  gl_Position=vec4(0.,0.,-2.,1.);
  disc=position.xy*2.; glow=vec3(0.); halo=0.;
  float s=clock-climb,size=0.;
  vec3 p=origin;
  if(way.w<.5){
    if(clock<0.||s>0.) return;
    p=path(clock); size=.95; glow=vec3(9.,6.2,3.4);
  } else if(way.w<1.5){
    float age=clock-seed.x*climb,life=.35+.75*seed.y*seed.y;
    if(age<0.||age>life) return;
    p=path(seed.x*climb)+way.xyz*age*3.4-vec3(0.,age*age*3.,0.);
    float k=1.-age/life;
    size=.2+.26*k; glow=vec3(4.2,1.9,.6)*k*k;
  } else if(way.w<2.5){
    // A star is the first of its row, the rest are where it was a moment ago.
    float lag=seed.x*.95,q=s-lag-.22*fract(seed.z*7.3);
    if(q<0.||s<0.) return;
    float end=seed.y*${(lasting - 0.9).toFixed(2)};
    if(q>end) return;
    float slow=(1.-exp(-q*1.5))/1.5;
    p=origin+rise+way.xyz*17.*slow-vec3(0.,2.6*(q-slow),0.);
    float burn=(1.-smoothstep(end*.72,end,q))*(.86+.14*sin(q*53.+seed.z*40.));
    float own=.35+1.25*fract(seed.z*23.7);
    if(seed.x==0.){ size=.34+.24*own; glow=vec3(13.,12.7,13.4)*burn*own*min(1.,.18+s*1.9); }
    else {
      float k=1.-seed.x;
      p+=(vec3(seed.w,fract(seed.w*7.),fract(seed.w*13.))-.5)*lag*1.1;
      size=.1+(.24+.24*own)*k*k; glow=vec3(3.8,3.,2.4)*own*burn*k*k*k*(1.-smoothstep(1.,2.8,s)*.8);
    }
  } else {
    if(s<0.||s>.7) return;
    // Mostly glare: a hard little core in a wide, faint halo.
    if (${subdued ? 'true' : 'false'}) return;
    p=origin+rise; size=46.; halo=1.; glow=vec3(26.,26.5,29.)*exp(-s*9.);
  }
  vec4 at=viewMatrix*vec4(p,1.);
  // Far away a spark keeps the size of a pixel and loses light instead.
  float least=-at.z*.0011,wide=max(size,least);
  glow*=min(1.,size*size/(wide*wide)*1.6);
  at.xy+=position.xy*wide;
  gl_Position=projectionMatrix*at;
}`,
    fragmentShader: `
varying vec2 disc;
varying vec3 glow;
varying float halo;
void main(){
  float r=dot(disc,disc);
  if(r>1.) discard;
  gl_FragColor=vec4(glow*(halo>.5 ? exp(-r*420.)+.03*exp(-r*42.)+.0045*pow(1.-r,3.) : exp(-r*5.)-.0067),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  })
  const mesh = new T.Mesh(g, material)
  mesh.name = 'Notraketen'
  mesh.frustumCulled = false
  mesh.visible = false
  scene.add(mesh)
  return { mesh, u, random }
}

export function distress(scene: T.Object3D, smoke: { visible: boolean }[] & { show(): void }) {
  const { mesh, u, random } = rocketShell(scene)
  const puffs = smoke as unknown as {
    position: T.Vector3
    scale: T.Vector3
    color: T.Color
    opacity: number
    rotation: number
    visible: boolean
  }[]
  const drift = puffs.map(() => [random() - 0.5, random() - 0.5, random() - 0.5, random()])
  return function signals(t: number, film: boolean) {
    // Kept in the scene for the whole film, so that its program is ready.
    mesh.visible = film
    const r = film ? flying(t) : undefined
    u.clock.value = r ? t - r.launch : -1
    for (const p of puffs) p.visible = false
    if (r) {
      const wing = toWorld(filmFrame(r.launch).bow, 65.5, 22.6)
      u.origin.value.set(wing.x, wing.y, 13.4)
      u.rise.value.set(r.x, r.y, r.z)
      const s = t - r.burst
      // What the burst leaves hanging in the air, lit by its own stars.
      if (s > 0)
        for (const [i, p] of puffs.entries()) {
          const [x, y, z, w] = drift[i],
            wide = 1 - Math.exp(-s * 2.2)
          p.visible = true
          p.position.copy(u.origin.value).add(u.rise.value)
          p.position.x += x * 15 * wide - s * 1.3
          p.position.y += y * 11 * wide + s * 0.5
          p.position.z += z * 15 * wide
          p.scale.setScalar((2.5 + 8 * wide + s) * (0.7 + 0.6 * w))
          p.rotation = w * 6 + s * 0.1 * x
          p.color.setRGB(0.02, 0.024, 0.032).addScalar(0.13 * flashAt(t))
          p.opacity = 0.11 * fadeAt(0, 0.1, s) * (1 - fadeAt(1.6, lasting, s))
        }
    }
    smoke.show()
  }
}
