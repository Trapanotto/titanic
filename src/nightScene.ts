import { onPhone } from './assets.ts'
import { AnaglyphEffect } from 'three/addons/effects/AnaglyphEffect.js'
import { boatLamp } from './nightBoatLamp.ts'
import { cabinGlass, cabinPorts } from './nightPortholes.ts'
import { iceBounds, morningIce } from './nightIce.ts'
import { starSky } from './nightStars.ts'
import { FootWake } from './nightWake.ts'
import { nightBreath } from './nightBreath.ts'
import { nightPassenger } from './nightPassenger.ts'
import { floorHit } from './nightWalk.ts'
import { bridgeReply } from './nightMirror.ts'
import { bridgeLight, distantSteamer } from './nightSteamer.ts'
import { nightRatio, type NightQuality } from './nightQuality.ts'
import { climb, signalDuration } from './signalTiming.ts'
import { rocketShell } from './rockets.ts'
import { passengerModels } from './crowd.ts'
import * as T from 'three'
import { Craft, brass, cream, dark, half, light, materials, rng, sides } from './craft.ts'
import { bed, desk, chandelier, chair, table } from './furniture.ts'
import { enamel, shipBoat, jib, coil } from './yard.ts'
import {
  clamp,
  closedAt,
  deck,
  floor,
  launches,
  pose,
  signalTimes,
  sketches,
  strokeSeconds,
  type Night,
} from './night.ts'

function build(ship: T.Group, glow: T.Material) {
  const k = new Craft()
  const wood = '1',
    oak = '20'
  // A-deck cabin. Cabinet-work and hardware use the same scale as the tour.
  k.box('9/4/4', 0, -0.08, 10.5, 7.8, 0.16, 7)
  k.box(cream, 0, 3, 10.5, 7.9, 0.2, 7)
  k.box('3/5/1', 0, 1.5, 14, 7.8, 3, 0.14)
  for (const s of sides) {
    k.box('3/5/1', s * 3.88, 1.48, 10.5, 0.16, 3, 7)
    k.box('3/2/1', s * 2.54, 1.45, 7, 2.76, 2.9, 0.14)
    for (const y of [0.12, 0.88, 2.74]) {
      k.box(wood, s * 2.55, y, 7.1, 2.75, 0.09, 0.08)
      k.box(wood, s * 3.77, y, 10.5, 0.08, 0.09, 7)
    }
    for (const port of cabinPorts) {
      const z = port - 0.6
      k.box(wood, s * 3.75, 1.4, z, 0.13, 2.86, 0.09)
      k.ring(brass, s * 3.74, 1.78, port, 0.298, 0.046, 0, half)
      k.tube(0x142536, s * 3.745, 1.78, port, 0.286, 0.045, 1, 32, 0, 0, half)
    }
    k.box(wood, s * 1.16, 1.34, 7, 0.17, 2.72, 0.3)
    k.box(brass, s * 1.16, 1.34, 7.16, 0.035, 2.72, 0.032)
  }
  k.box(wood, 0, 2.65, 7, 2.63, 0.54, 0.34)
  k.box(enamel('A   •   BOAT DECK  ↑'), 0, 2.65, 7.19, 1.96, 0.42, 0.02)
  bed(k, -2.56, 10.3, false, 1.38)
  desk(k, 2.95, 8.55, false)
  k.box('0', -2.53, 0.49, 8.65, 0.79, 0.98, 0.62)
  k.box(cream, -2.53, 1, 8.65, 0.86, 0.06, 0.7)
  k.shade(-2.54, 8.65, 1.4, 1.1)
  k.box('0', 2.97, 0.46, 11.26, 1.08, 0.92, 1.46)
  for (const z of [10.8, 11.7]) k.box(brass, 2.97, 0.47, z, 1.09, 0.93, 0.048)
  // Brass combination plate on the cabin trunk, facing the centre aisle.
  k.box(brass, 2.412, 0.61, 11.26, 0.045, 0.26, 0.55)
  k.box(0x392415, 2.384, 0.61, 11.26, 0.02, 0.2, 0.49)
  for (const z of [11.1, 11.26, 11.42]) {
    k.tube(brass, 2.36, 0.61, z, 0.066, 0.054, 1, 16, 0, 0, half)
    k.box(dark, 2.33, 0.65, z, 0.009, 0.04, 0.012)
  }
  k.box(enamel('P.  •  L.'), 2.41, 0.32, 11.26, 0.43, 0.15, 0.018, -half)
  k.box(enamel('WHITE STAR LINE'), -2.54, 1.78, 7.12, 1.6, 0.4, 0.04)
  chandelier(k, 0, 2.96, 10, 0.84)
  // Oak-panelled passage and brass handrails
  k.box('10/2/5', 0, -0.08, 2, 4, 0.16, 10)
  k.box('8/1/5', 0, 0.005, 2, 1.95, 0.01, 10)
  k.box(cream, 0, 3, 2, 4.1, 0.2, 10)
  for (const s of sides) {
    if (s > 0) k.box(wood, 2 * s, 1.5, 2, 0.13, 3, 10)
    else {
      k.box(wood, -2, 1.5, 0.125, 0.13, 3, 6.25)
      k.box(wood, -2, 1.5, 5.875, 0.13, 3, 2.25)
      k.box(wood, -2, 2.7, 4, 0.2, 0.6, 1.5)
      k.box(enamel('A 22  •  READING ROOM'), -1.78, 2.52, 4, 1.76, 0.24, 0.04, half)
      for (const j of sides) k.box(brass, -1.98, 1.2, 4 + j * 0.75, 0.24, 2.4, 0.06)
    }
    k.box(brass, s * 0.94, 0.014, 2, 0.044, 0.01, 10)
    for (let i = 0; i < 5; i++) {
      const z = 2 * i - 2
      if (s < 0 && i === 3) continue
      k.box('0', 1.91 * s, 1.22, z, 0.075, 2.4, 1.17)
      for (const y of [0.52, 1.53]) k.box('1', 1.85 * s, y, z, 0.07, y < 1 ? 0.7 : 1.09, 0.92)
      for (const j of sides) k.box(brass, s * 1.84, 1.1, z + j * 0.57, 0.032, 2.16, 0.035)
      k.ball(brass, s * 1.76, 1, z - 0.42, 0.058)
      k.box(enamel('A ' + (17 + 2 * i + s)), 1.81 * s, 1.79, z, 0.58, 0.15, 0.02, -s * half)
      k.box('3', s * 1.92, 1.49, z + 0.81, 0.085, 2.89, 0.43)
    }
    k.box(cream, s * 1.9, 2.76, 2, 0.19, 0.23, 10)
    if (s > 0) k.box(wood, s * 1.86, 0.07, 2, 0.2, 0.14, 10)
  }
  // Fictional reading room off the port passage.
  k.box('10/3/3', -4.68, -0.08, 4, 5.5, 0.16, 5.9)
  k.box('8/2/3', -4.87, 0.009, 4, 3.72, 0.016, 3.5)
  k.box(cream, -4.68, 3, 4, 5.5, 0.2, 5.9)
  for (const z of [1.1, 6.88]) k.box('3/4/1', -4.68, 1.5, z, 5.5, 3, 0.13)
  k.box('3/4/1', -7.36, 1.5, 4, 0.16, 3, 5.8)
  for (const y of [0.11, 0.89, 2.73]) {
    k.box(wood, -7.24, y, 4, 0.12, 0.1, 5.8)
    k.box(wood, -4.68, y, 6.77, 5.4, 0.1, 0.1)
  }
  for (const z of [2.4, 4, 5.6]) {
    k.ring(brass, -7.23, 1.68, z, 0.41, 0.047, 0, half)
    k.tube(0x112b3f, -7.23, 1.68, z, 0.4, 0.05, 1, 32, 0, 0, half)
    k.box(wood, -7.22, 1.48, z + 0.73, 0.13, 2.9, 0.09)
  }
  const colors = [0x96382b, 0x254a49, 0x21344a, 0xa4763e, 0x683331]
  const randomBook = rng(22)
  for (let i = 0; i < 4; i++) {
    const x = -6.56 + i * 1.22
    k.box(wood, x, 1.26, 1.27, 1.21, 2.52, 0.2)
    for (const side of sides) k.box('0', x + side * 0.59, 1.27, 1.43, 0.06, 2.54, 0.48)
    for (let j = 0; j < 6; j++) {
      const y = 0.25 + j * 0.44
      k.box('0', x, y, 1.45, 1.2, 0.055, 0.46)
      if (j === 5) continue
      for (let b = 0; b < 10; b++) {
        const h = 0.22 + randomBook() * 0.16,
          bx = x - 0.49 + b * 0.108
        k.box(colors[Math.floor(randomBook() * 5)], bx, y + 0.026 + h / 2, 1.48, 0.101, h, 0.28)
        k.box(brass, bx, y + 0.09, 1.625, 0.085, 0.013, 0.01)
      }
    }
  }
  chandelier(k, -4.8, 2.94, 4, 0.7)
  chair(k, -5.95, 5.97, 2.45, undefined, true)
  chair(k, -3.97, 5.97, -2.45, undefined, true)
  table(k, -4.96, 5.96, 0.47, 0, 'library')
  k.box(0x553224, -4.96, 0.63, 5.96, 0.42, 0.07, 0.29, 0.15)
  k.box(0xf0ddac, -4.96, 0.673, 5.96, 0.39, 0.018, 0.27, 0.15)
  k.box(0x8d2018, 1.72, 1.33, 2, 0.15, 0.53, 0.42)
  k.ball(brass, 1.58, 1.38, 2, 0.13)
  k.box(enamel('BELL'), 1.62, 1.13, 2, 0.31, 0.08, 0.025, -half)
  for (const z of [-2, 1.65, 5.3]) {
    k.tube(brass, 0, 2.82, z, 0.22, 0.17)
    k.ball(glow, 0, 2.7, z, 0.186, 0.15, 0.186)
    k.ring(brass, 0, 2.69, z, 0.19, 0.012, half)
  }
  // Split staircase. Each riser shares an elevation with the collision ramp.
  for (let i = 0; i < 20; i++) {
    const y = ((i + 1) * deck) / 20,
      z = -3 - (i + 0.5) * 0.35
    k.box(wood, 0, y - 0.105, z, 4, 0.21, 0.36)
    k.box(brass, 0, y, z + 0.161, 4, 0.019, 0.032)
    for (const x of [-1.92, 0, 1.92]) {
      k.tube(brass, x, y + 0.45, z, 0.024, 0.92)
      k.ball(brass, x, y + 0.17, z, 0.042)
    }
  }
  for (const x of [-1.92, 0, 1.92]) {
    k.rod(wood, [x, 0.98, -3], [x, deck + 0.98, -10], 0.061)
    for (const z of [-3, -10]) {
      k.tube(wood, x, floor(z) + 0.53, z, 0.091, 1.06)
      k.ball(brass, x, floor(z) + 1.09, z, 0.12)
    }
  }
  for (const s of sides) {
    k.box(cream, s * 2, 2.93, -6.5, 0.12, 6.2, 7)
    k.box(wood, s * 1.94, 2.78, -6.5, 0.13, 0.13, 7.73, 0, Math.atan(deck / 7))
    for (let i = 0; i < 4; i++) {
      const z = -4 - 1.6 * i
      k.ball(glow, 1.87 * s, floor(z) + 1.72, z, 0.085, 0.143, 0.085)
    }
  }
  // Boat deck and the illuminated forward face of the deckhouse
  k.box('10/9/6', 0, deck - 0.12, -16.5, 19.2, 0.24, 13)
  k.box('10/9/8', 0, deck - 0.12, 2.5, 19.2, 0.24, 11)
  for (const s of sides) {
    k.box(cream, s * 5.8, deck + 1.54, -1.5, 7.6, 3.08, 17)
    k.box(cream, s * 5.8, deck + 3.13, -1.5, 7.96, 0.15, 17.34)
    for (let i = 0; i < 6; i++) {
      const x = s * (2.8 + i * 1.18)
      k.box(wood, x, deck + 1.78, -10.03, 0.94, 1.28, 0.12)
      k.box(glow, x, deck + 1.78, -10.11, 0.81, 1.13, 0.035)
      k.box(cream, x, deck + 1.78, -10.14, 0.037, 1.14, 0.03)
      k.box(cream, x, deck + 1.78, -10.14, 0.84, 0.038, 0.03)
    }
    k.box(cream, s * 9.51, deck - 8, 0, 0.18, 15.6, 64)
    k.box(dark, s * 9.58, deck - 12.2, 0, 0.2, 12, 64)
    for (let i = 0; i < 36; i++)
      for (const y of [1.5, 4.5, 8, 10.6]) {
        k.tube(glow, s * 9.71, deck - y, -31 + i * 1.8, 0.22, 0.06, 1, 12, 0, 0, half)
      }
    for (const z of [-20.18, -11.82]) {
      k.merge(jib(), s * 9.29, deck + 0.98, z, s * half)
      k.tube(cream, s * 9.29, deck + 0.51, z, 0.2, 1.02)
      coil(k, s * 8.55, deck + 0.008, z, 0.44, 5)
    }
    for (let i = 0; i < 12; i++) {
      const z = -22.8 + i * 1.14
      if (Math.abs(z + 16) > 1.1) k.tube(cream, s * 9.44, deck + 0.53, z, 0.034, 1.06)
    }
    for (const z of [-20, -12.5])
      for (const y of [0.3, 0.65, 1.02]) k.box(y > 1 ? oak : cream, s * 9.44, deck + y, z, 0.055, 0.05, 5.4)
  }
  for (let x = -9; x <= 9; x++) k.tube(cream, x, deck + 0.51, -22.9, 0.036, 1.02)
  for (const y of [0.3, 0.65, 1.02]) k.box(y > 1 ? oak : cream, 0, deck + y, -22.9, 19, 0.055, 0.06)
  k.box(cream, 0, deck + 0.89, -21.7, 4.5, 1.78, 2.6)
  k.box(oak, 0, deck + 1.83, -21.7, 4.7, 0.12, 2.8)
  k.box(enamel('MUSTER   •   A'), 0, deck + 1.24, -20.36, 2.92, 0.64, 0.04)
  k.tube(oak, 0, deck + 10, -21.7, 0.19, 20, 0.43)
  for (const s of sides) k.rod(dark, [0, deck + 17, -21.7], [9 * s, deck, -11], 0.025)
  for (const z of [1, 17, 33, 49]) {
    k.tube(0xc08848, 0, deck + 9, z, 2.9, 15, 1, 32, 0, 0.11)
    k.tube(dark, 0, deck + 16.2, z - 0.81, 2.93, 3.7, 1, 32, 0, 0.11)
    for (const s of sides) k.rod(dark, [0, deck + 11, z], [8 * s, deck, z - 6], 0.032)
  }
  k.bake(ship)
  const jacket = new T.Group(),
    cork = new Craft()
  for (let i = 0; i < 6; i++) cork.box(0xe4c999, -2.78 + i * 0.093, 0.69, 10.23, 0.087, 0.14, 0.61)
  for (const z of [10.04, 10.44]) cork.box(0x785539, -2.55, 0.69, z, 0.61, 0.158, 0.052)
  cork.bake(jacket)
  const barrier = new T.Group(),
    gate = new Craft()
  for (const y of [0.98, 1.55]) gate.box(0x952119, 1, y, -4, 1.86, 0.12, 0.06)
  gate.box(enamel('GESPERRT'), 1, 1.32, -4, 1.38, 0.34, 0.06)
  gate.bake(barrier)
  const letter = new T.Group(),
    envelope = new Craft()
  envelope.box(0xffedbd, 0, 0, 0, 0.28, 0.009, 0.17)
  for (const s of sides) envelope.rod(0xb69558, [s * 0.138, 0.006, -0.083], [0, 0.006, 0.023], 0.0025)
  envelope.tube(0x9d271e, 0, 0.009, 0.022, 0.023, 0.008)
  envelope.bake(letter)
  letter.position.set(2.815, 0.835, 8.55)
  letter.rotation.y = 0.16
  ship.add(jacket, barrier, letter)
  return { jacket, barrier, letter }
}

function ocean(scene: T.Scene) {
  const wake = new FootWake()
  const uniforms = {
    t: { value: 0 },
    beam: { value: new T.Vector3() },
    boatLights: { value: [new T.Vector4(), new T.Vector4()] },
    power: { value: 1 },
    dawn: { value: -1 },
    bergs: { value: iceBounds },
    flareLight: { value: 0 },
    flareOrigin: { value: new T.Vector3() },
    toShip: { value: new T.Matrix4() },
    toBoat: { value: new T.Matrix4() },
    drive: { value: 0 },
    blade: { value: [new T.Vector3(), new T.Vector3()] },
    strokePhase: { value: 1 },
    footRings: { value: wake.rings },
    ceiling: { value: Array.from({ length: 4 }, () => new T.Vector3()) },
    wading: { value: false },
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(265, 36, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `
      varying vec3 direction;
      void main(){
        direction=position;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
      }`,
      fragmentShader: `
      varying vec3 direction;
      uniform float dawn;
      uniform float t;
      uniform float flareLight;
      float cloudHash(vec2 p){
        vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float cloudNoise(vec2 p){
        vec2 i=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(cloudHash(i),cloudHash(i+vec2(1.,0.)),f.x),
                   mix(cloudHash(i+vec2(0.,1.)),cloudHash(i+1.),f.x),f.y);
      }
      uniform vec3 flareOrigin;
      void main(){
        vec3 d=normalize(direction);
        float haze=exp(-max(0.,d.y)*8.);
        vec3 sky=mix(vec3(.0014,.003,.011),vec3(.014,.033,.063),haze);
        if(flareLight>0.){
          float facing=max(0.,dot(d,normalize(flareOrigin-cameraPosition)));
          sky+=vec3(.14,.19,.25)*flareLight*pow(facing,14.);
        }
        if(dawn>=0.){
          vec3 sun=normalize(vec3(.19,dawn*.17-.04,-1.));
          float glow=max(0.,dot(d,sun));
          vec3 zenith=mix(vec3(.014,.029,.086),vec3(.135,.37,.64),dawn);
          vec3 rim=mix(vec3(.29,.125,.115),vec3(.95,.59,.37),dawn);
          sky=mix(zenith,rim,exp(-max(0.,d.y)*5.));
          sky+=vec3(1.,.49,.18)*pow(glow,32.)*(.25+dawn);
          sky+=vec3(2.,1.9,1.3)*(1.-smoothstep(.018,.021,length(d-sun)));
          vec2 uv=d.xz/(.08+max(d.y,0.))*vec2(1.6,3.8)+vec2(.012*t+dawn,0.);
          float cloud=.55*cloudNoise(uv)+.29*cloudNoise(uv*2.2)+.16*cloudNoise(uv*5.1);
          vec3 tint=mix(zenith*.75,rim*1.3,pow(glow,6.));
          sky=mix(sky,tint,smoothstep(.44,.8,cloud)*smoothstep(.012,.17,d.y)*.65);
        }
        gl_FragColor=vec4(sky,1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  sky.renderOrder = -10
  scene.add(sky)
  const material = new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    vertexShader: `
 varying vec3 wp;
 uniform float t;
 void main(){
 vec4 p=modelMatrix*vec4(position,1.);
 p.y+=.026*sin(2.2*p.x+t)*cos(1.7*p.z+t*1.5)+.017*sin(3.*p.z-t*2.);
 wp=p.xyz;
 gl_Position=projectionMatrix*viewMatrix*p;
 }`,
    fragmentShader: `
 varying vec3 wp;
 uniform float t;
 uniform vec3 beam;
 uniform vec4 boatLights[2];
 uniform mat4 toShip;
 uniform mat4 toBoat;
 uniform vec3 blade[2];
 uniform float strokePhase;
 uniform vec4 footRings[4];
 uniform vec3 ceiling[4];
 uniform bool wading;
 uniform vec4 bergs[${iceBounds.length}];
 uniform float drive;
 uniform float power;
 uniform float dawn;
 uniform float flareLight;
 uniform vec3 flareOrigin;
 void main(){
 vec3 eye=normalize(cameraPosition-wp);
 float f=sin(7.*wp.x+3.*sin(4.*wp.z+t)+t*.9)+.6*cos(11.*wp.z+2.*cos(wp.x+t)+1.4*t);
 vec3 n=normalize(vec3(.12*f,1.,.13*sin(5.*wp.z+f-2.*t)));
 float foam=0.;
 if(drive>0.){
   vec2 local=(toBoat*vec4(wp,1.)).xz;
   float aft=4.3-local.x;
   if(aft>0. && aft<15.){
     float flank=abs(local.y)-(.92*min(aft,1.)+.19*aft);
     float wash=1.-smoothstep(.04,.65,abs(flank+.09*f));
     foam=drive*wash*(1.-smoothstep(1.,15.,aft))*(.55+.25*f);
   }
 }
 // Short rings spread from the immersed blades, then decay at the surface.
 if(strokePhase<1.){
   for(int i=0;i<2;i++){
     vec2 offset=wp.xz-blade[i].xz;
     float d=length(offset);
     if(d<1.65 && blade[i].y<1.){
       float radius=.16+1.35*max(0.,strokePhase-.34);
       float envelope=(1.-smoothstep(.02,.5,abs(d-radius)))*smoothstep(.02,.13,strokePhase)*(1.-smoothstep(.56,1.,strokePhase));
       float ripple=sin(23.*(d-radius)+f*.36)*envelope;
       n.xz+=offset/max(.01,d)*ripple*.22;
       foam+=max(0.,ripple);
     }
   }
   n=normalize(n);
 }
 vec3 p=(toShip*vec4(wp,1.)).xyz;
 // Keep the enclosed water sheltered from the open sea swell.
 bool inside=dawn<0. && p.z>-5. && p.z<14. && p.x>-7.55 && p.x<3.87 &&
   (abs(p.x)<1.98 || (p.z>7. && p.x>-3.87) || (p.z>1. && p.z<7. && p.x<0.));
 if(inside) n=normalize(vec3(n.x*.34,n.y,n.z*.34));
 if(wading && distance(cameraPosition,wp)<6.){
   for(int i=0;i<4;i++){
     vec4 stepWave=footRings[i];
     float age=t-stepWave.z;
     if(age>=0. && age<1.65 && stepWave.w>0.){
       vec2 offset=p.xz-stepWave.xy;
       float d=length(offset);
       float front=d-(.09+age*1.12);
       if(abs(front)<.4){
         float fade=stepWave.w*smoothstep(0.,.09,age)*(1.-smoothstep(.25,1.65,age));
         float wave=sin(front*32.+.22*f)*fade*(1.-smoothstep(.03,.39,abs(front)));
         n.xz+=offset/max(.02,d)*wave*.32;
         foam+=max(0.,wave)*.67;
       }
     }
   }
   n=normalize(n);
 }
 float edge=pow(1.-clamp(dot(n,eye),0.,1.),3.);
 vec3 r=reflect(-eye,n);
 float streak=pow(max(0.,dot(r,normalize(vec3(.28,.43,-1.)))),42.);
 vec3 col=mix(vec3(.002,.01,.019),vec3(.017,.043,.076),edge)+vec3(.19,.36,.53)*streak;
 col+=vec3(.135,.24,.32)*foam;
 // Trace the reflection to the ship's side in its tilted local frame.
 vec3 ray=mat3(toShip)*r;
 // Reflect the active cabin, reading room, passage and stair lights.
 // Both the reflected ray and the fixtures are in the tilted ship frame.
 if(inside){
   col=vec3(.002,.009,.017)+vec3(.018,.032,.043)*edge+vec3(.075,.13,.16)*foam;
   if(power>0.){
     float glow=0.;
     for(int i=0;i<4;i++){
       vec3 delta=ceiling[i]-p;
       float range2=dot(delta,delta);
       if(range2<64. && delta.y>0.){
         float alignment=max(0.,dot(ray,delta*inversesqrt(max(.01,range2))));
         float spec=pow(alignment,104.);
         glow+=(.014+.32*spec+1.7*spec*spec*spec*spec)*(1.-smoothstep(16.,64.,range2))/(1.+.14*range2);
       }
     }
     col+=vec3(1.,.54,.19)*power*(glow+.17*foam);
   }
 }
 if(power>0. && r.y>0. && abs(p.x)>9.71 && ray.x*p.x<-.001){
   float dist=(sign(p.x)*9.71-p.x)/ray.x;
   vec3 hit=p+ray*dist;
   float along=abs(fract((hit.z+31.)/1.8+.5)-.5)*1.8;
   vec4 rows=abs(vec4(hit.y)-vec4(1.6,-1.4,-4.9,-7.5));
   float gap=min(min(rows.x,rows.y),min(rows.z,rows.w));
   float footprint=.22+min(.55,.026*dist);
   float shine=1.-smoothstep(.1,footprint,length(vec2(along,gap*.55)));
   float span=1.-smoothstep(30.,32.,abs(hit.z));
   col+=vec3(1.,.56,.19)*power*span*(.016+shine*.94)/(1.+.007*dist*dist);
 }
 if(flareLight>0.){
   float light=max(0.,dot(r,normalize(flareOrigin-wp)));
   col+=vec3(.63,.78,1.)*flareLight*(.04+pow(light,32.));
 }
 col=mix(col,vec3(.014,.033,.063),smoothstep(38.,155.,distance(cameraPosition,wp)));
 if(dawn>=0.){
   vec3 sun=normalize(vec3(.19,dawn*.17-.04,-1.));
   vec3 sky=mix(vec3(.127,.077,.105),vec3(.44,.42,.36),dawn);
   col=mix(vec3(.009,.043,.078)*(.5+dawn),sky,.08+.8*edge);
   col+=vec3(1.,.47,.15)*(.3+dawn)*pow(max(0.,dot(r,sun)),180.);
   // Project the rippled reflection ray onto each distant ice face.
   if(r.y>0. && r.y<.42){
     float mask=0.;
     for(int i=0;i<${iceBounds.length};i++){
       vec4 berg=bergs[i];
       vec2 offset=berg.xy-wp.xz;
       float along=dot(offset,r.xz);
       if(along>0.){
         float across=abs(dot(offset,vec2(-r.z,r.x)))/berg.z;
         float h=along*r.y/berg.w;
         mask=max(mask,1.-smoothstep(.6,1.08,across*across+h*h));
       }
     }
     col=mix(col,vec3(.11,.25,.4)*(.38+dawn),mask*.66);
   }
   col=mix(col,sky,smoothstep(65.,240.,distance(cameraPosition,wp)));
 }
 // Only shade a small patch beneath each lantern near the waterline.
 if(!inside && r.y>0.) {
   for(int i=0;i<2;i++){
     vec4 lamp=boatLights[i];
     vec3 toLamp=lamp.xyz-wp;
     float range2=dot(toLamp,toLamp);
     if(lamp.w>0. && range2<40. && toLamp.y>0.){
       float spec=pow(max(0.,dot(r,toLamp*inversesqrt(max(.01,range2)))),74.);
       float glow=lamp.w*(1.-smoothstep(12.,40.,range2))/(1.+.42*range2);
       col+=vec3(1.,.43,.11)*glow*(.042+1.4*spec);
     }
   }
 }
 float cone=smoothstep(.85,.98,dot(-eye,beam));
 vec3 delta=wp-cameraPosition;
 col+=vec3(1.,.65,.28)*cone*max(dot(n,eye),0.)*3./(1.+dot(delta,delta));
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`,
  })
  // Share the same wave shader. Only the displacement grid changes density.
  const coarse = new T.PlaneGeometry(130, 130, 110, 110).rotateX(-half)
  const surface = new T.Mesh(coarse, material)
  let fine: T.PlaneGeometry | undefined
  scene.add(surface)
  const horizon = new T.Mesh(new T.RingGeometry(64, 320, 80).rotateX(-half), material)
  horizon.position.y = -0.06
  scene.add(horizon)
  const random = rng(1912),
    positions = []
  for (let i = 0; i < 1800; i++) {
    const a = random() * Math.PI * 2,
      h = random(),
      d = Math.sqrt(1 - h * h)
    positions.push(150 * Math.cos(a) * d, 150 * h, 150 * Math.sin(a) * d)
  }
  const stars = new T.BufferGeometry()
  stars.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  const starlight = new T.Points(stars, new T.PointsMaterial({ color: 0xeaf6ff, size: 0.34, fog: false }))
  scene.add(starlight)
  return {
    ...uniforms,
    wake,
    starlight,
    setDetail(simple: boolean) {
      if (!simple) fine ??= new T.PlaneGeometry(130, 130, 220, 220).rotateX(-half)
      surface.geometry = simple ? coarse : fine!
    },
  }
}

export async function nightScene(canvas: HTMLCanvasElement, quality: NightQuality) {
  await materials(true)
  const mobile = onPhone()
  const renderer = new T.WebGLRenderer({ canvas, antialias: true })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(68, 1, 0.04, 360),
    ship = new T.Group()
  scene.background = new T.Color(0x08172e)
  scene.fog = new T.FogExp2(0x12283e, 0.014)
  scene.add(ship)
  const glow = new T.MeshBasicMaterial({ color: 0xffdf9c })
  const { jacket, barrier, letter } = build(ship, glow)
  const pages = sketches.map((item) => {
    const page = new T.Group()
    const paper = new Craft()
    paper.box(0xffe1a5, 0, 0, 0, 0.3, 0.008, 0.22)
    paper.box(0x994636, -0.12, 0.006, 0, 0.017, 0.005, 0.22)
    for (let i = 0; i < 4; i++)
      paper.box(0x4a5665, 0.012, 0.005, i * 0.034 - 0.055, 0.16 - i * 0.013, 0.003, 0.005)
    paper.bake(page)
    page.position.set(item.x, floor(item.z) + item.y, item.z)
    if (item.key === 'passage') page.rotation.z = -half
    else page.rotation.y = 0.14
    ship.add(page)
    return { page, item }
  })
  const panes = cabinGlass(ship)
  const waves = ocean(scene)
  const skyChart = starSky(scene)
  const ice = morningIce(scene)
  const sight = new T.Vector3()
  const subdued = matchMedia('(prefers-reduced-motion: reduce)').matches
  const people: T.Object3D[] = []
  const mouth = new T.Vector3()
  const shell = rocketShell(scene, subdued)
  scene.add(new T.HemisphereLight(0xbad9ff, 0x65554c, 0.78))
  const moon = new T.DirectionalLight(0xabcfff, 1.4)
  moon.position.set(12, 24, -20)
  scene.add(moon)
  // Keep the light in the graph to avoid recompiling materials at each toggle.
  const torch = new T.SpotLight(0xffd491, 0, 12, 0.55, 0.68, 1.7)
  torch.position.set(0.16, -0.24, 0)
  torch.target.position.set(0, -0.24, -5)
  camera.add(torch, torch.target)
  scene.add(camera)
  const lamps = [10, 4, 0, -4, -10, -16].map((z) => {
    const lamp = new T.PointLight(0xffc57a, 10, 9, 1.8)
    lamp.position.set(0, floor(z) + 2.55, z)
    ship.add(lamp)
    return lamp
  })
  // The two sweeps pivot in their rowlocks. The blade dips on the drive
  // and feathers clear of the surface for the return.
  const sweeps = sides.map((side) => {
    const spar = new Craft()
    spar.rod(0xbb8249, [0, 0, -side * 1.12], [0, 0, side * 2.36], 0.043)
    spar.rod(cream, [0, 0, -side * 1.12], [0, 0, -side * 0.87], 0.047)
    spar.rod(brass, [0, 0, -side * 0.1], [0, 0, side * 0.1], 0.063)
    spar.box(0xbd874c, 0, 0, side * 2.55, 0.045, 0.22, 0.93)
    spar.box(cream, 0, 0, side * 2.9, 0.05, 0.225, 0.12)
    const pivot = new T.Group()
    pivot.position.set(-0.73, 0.91, side * 1.34)
    spar.bake(pivot)
    return { pivot, side }
  })
  const boats = sides.map((s, i) => {
    // After release the boat no longer follows the sinking hull.
    const release = pose(launches[i] + 3)
    const origin = new T.Vector3(s * 11.07, deck + 0.27, -16)
    const released = origin.clone().applyEuler(new T.Euler(-release.trim, 0, release.roll, 'ZXY'))
    released.y += release.height
    const boat = new T.Group(),
      body = new Craft()
    shipBoat(body)
    const lamp = boatLamp(boat, body, s)
    body.bake(boat)
    scene.add(boat)
    const ropes = sides.map(() => {
      const line = new T.Mesh(
        new T.CylinderGeometry(0.025, 0.025, 1, 6),
        new T.MeshStandardMaterial({ color: 0x998465 }),
      )
      scene.add(line)
      return line
    })
    return { boat, ropes, s, origin, released, lamp }
  })
  const models = passengerModels()
  const cloth = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })
  const nora = new T.Mesh(models[4], cloth)
  const brother = new T.Mesh(models[2], cloth)
  const scarf = new T.Mesh(
    new T.TorusGeometry(0.147, 0.052, 6, 16),
    new T.MeshStandardMaterial({ color: 0xd22e24 }),
  )
  scarf.rotation.x = half
  scarf.position.y = 1.47
  brother.add(scarf)
  brother.position.set(0.55, deck, -17)
  ship.add(nora, brother)
  function escort(game: Night, walk: number) {
    const point = game.nora
    if (!point) {
      nora.visible = brother.visible = false
      return
    }
    const { x, z } = game.player
    const together = game.escort === 'together'
    const met = game.escort === 'reunited'
    brother.visible = Math.hypot(x - 0.55, z + 17) > 0.55
    brother.rotation.y = met ? -half : Math.atan2(x - 0.55, z + 17)
    const stride = together ? 0.026 * Math.abs(Math.sin(walk)) : 0
    nora.position.set(point.x, floor(point.z) + stride, point.z)
    nora.rotation.y = met ? half : Math.atan2(x - nora.position.x, z - nora.position.z)
    nora.visible = Math.hypot(x - nora.position.x, z - nora.position.z) > 0.55
  }
  const neighbours = sides.map((side, i) => {
    const steward = new T.Mesh(models[1], cloth)
    steward.position.set(side * 8, deck, -17.8)
    steward.rotation.y = -side * 0.55
    const neighbour = new T.Mesh(models[i ? 3 : 0], cloth)
    ship.add(steward, neighbour)
    for (const seat of [-3, -1.7, 1.7, 3]) {
      const passenger = new T.Mesh(models[seat < 0 ? 2 : 5], cloth)
      passenger.position.set(seat, -0.39, 0)
      passenger.rotation.y = seat < 0 ? half : -half
      boats[i].boat.add(passenger)
      people.push(passenger)
    }
    people.push(steward, neighbour)
    return { neighbour, side, steward }
  })
  people.push(nora, brother)
  const breathe = subdued ? undefined : nightBreath(scene, people, ship)
  const marker = new T.Mesh(
    new T.RingGeometry(0.39, 0.43, 40).rotateX(-half),
    new T.MeshBasicMaterial({ color: 0xffcc74, side: T.DoubleSide }),
  )
  ship.add(marker)
  const steamer = distantSteamer()
  scene.add(steamer)
  const { lamp: reply, halo } = bridgeLight()
  steamer.add(reply)
  const bearing = new T.Vector3()
  const ray = new T.Raycaster()
  const up = new T.Vector3(0, 1, 0)
  let lastStroke = 0
  let ratio = 0,
    width = 0,
    heightPx = 0
  const footstep = new T.Mesh(
    new T.RingGeometry(0.17, 0.21, 32).rotateX(-half),
    new T.MeshBasicMaterial({ color: 0x81ffee, side: T.DoubleSide }),
  )
  ship.add(footstep)
  let passenger: ReturnType<typeof nightPassenger> | undefined
  function pickFloor(x: number, y: number) {
    ray.setFromCamera(new T.Vector2((2 * x) / width - 1, 1 - (2 * y) / heightPx), camera)
    const local = ray.ray.clone().applyMatrix4(waves.toShip.value)
    const target = floorHit(local.origin, local.direction)
    if (!target) return
    // Reject taps on walls and furniture, allowing the rise of a stair tread.
    const distance = local.origin.distanceTo(new T.Vector3(target.x, floor(target.z), target.z))
    for (const hit of ray.intersectObject(ship, true)) {
      if (hit.distance >= distance) break
      if (passenger?.body.getObjectById(hit.object.id)) continue
      if (!hit.object.visible || hit.object === marker || hit.object === footstep) continue
      const point = hit.point.applyMatrix4(waves.toShip.value)
      if (point.y > floor(point.z) + 0.2) return
    }
    return target
  }
  let stereoDepth: number | undefined
  let anaglyph: AnaglyphEffect | undefined
  function setStereoPhoto(depth?: number) {
    stereoDepth = depth
    if (depth === undefined) {
      anaglyph?.dispose()
      anaglyph = undefined
    }
  }
  const render = (
    game: Night,
    yaw: number,
    pitch: number,
    t: number,
    walk: number,
    lantern: boolean,
    watchingSince?: number,
    photoZoom?: number,
    optics?: {
      zoom: number
      aim: boolean
      aligned: boolean
      check: boolean
      replyAge?: number
      chart?: number
      star?: number
      linesOnly?: boolean
    },
    dawn = -1,
    destination?: { x: number; z: number },
    follow = false,
  ) => {
    const opticalZoom = optics?.zoom ?? 1
    const scale = nightRatio(devicePixelRatio, photoZoom ? 'sharp' : quality.mode, quality.level, innerWidth, innerHeight, mobile)
    // Resize once at presentation time, including when a photo rotates in eco mode.
    const resized = width !== innerWidth || heightPx !== innerHeight
    const bufferChanged = resized || scale !== ratio
    if (bufferChanged) {
      width = innerWidth
      heightPx = innerHeight
      ratio = scale
      renderer.setDrawingBufferSize(width, heightPx, ratio)
    }
    if (resized || camera.zoom !== (photoZoom ?? opticalZoom)) {
      camera.aspect = width / Math.max(1, heightPx)
      camera.fov = camera.aspect < 0.8 ? 82 : 67
      camera.zoom = photoZoom ?? opticalZoom
      camera.updateProjectionMatrix()
    }
    const morning = dawn >= 0
    const replyAge = optics?.replyAge ?? -1
    reply.visible = morning && replyAge >= 0
    waves.dawn.value = dawn
    ice(dawn, subdued ? 0 : t)
    waves.starlight.visible = ship.visible = !morning
    steamer.scale.setScalar(morning ? 2.1 : 1)
    steamer.rotation.y = morning ? -0.22 : 0.66
    steamer.position.z = morning ? -110 + 48 * dawn : -200
    steamer.position.x = morning ? -19 + 10 * dawn : -145 + game.minutes * 0.09
    if (reply.visible) {
      const { light, approach } = bridgeReply(replyAge, subdued)
      halo.scale.setScalar(2.1 + light * 3.8)
      halo.material.opacity = light
      steamer.position.z += (-40 - steamer.position.z) * approach
      steamer.position.x += (-3 - steamer.position.x) * approach
    }
    moon.color.set(morning ? 0xffcf9c : 0xabcfff)
    const { height, trim, roll, voltage } = game.scene
    ship.rotation.set(-trim, 0, roll, 'ZXY')
    ship.position.y = height
    ship.updateMatrixWorld()
    shell.mesh.visible = !morning && game.canWatchSignal
    const age = game.signalAge - climb
    const flash = age > 0 && age < 4 && !subdued ? clamp(age / 0.23) * clamp((4 - age) / 3) : 0
    const flare = shell.mesh.visible ? flash : 0
    if (shell.mesh.visible) {
      const index = signalTimes.findLastIndex((at) => at <= game.minutes)
      shell.u.origin.value.set(7, deck + 3, -35).applyMatrix4(ship.matrixWorld)
      shell.u.rise.value.set(6 + (index % 3) * 3, 31 + (index % 2) * 4, -23)
      shell.u.clock.value = game.signalAge
    }
    waves.toShip.value.copy(ship.matrixWorld).invert()
    waves.power.value = morning ? 0 : voltage
    panes(game.aboard < 0 && game.player.z > 3, subdued ? 0 : t, voltage, flash)
    waves.flareLight.value = flare
    if (flare > 0) waves.flareOrigin.value.copy(shell.u.origin.value).add(shell.u.rise.value)
    moon.intensity = morning ? 1 + dawn * 3 : 1.4 + flare * 2.6
    escort(game, walk)
    neighbours.forEach(({ neighbour, side, steward }, i) => {
      steward.rotation.y = -side * (game.minutes < launches[i] ? 0.55 : 1.9)
      if (!game.bell) {
        neighbour.visible = false
        return
      }
      const distance = (game.alarmAge - i * 1.4) * 1.85
      const z = Math.max(-13.5, -2 - distance)
      const x = -1.35 + clamp((-z - 10.6) / 2.9) * (1.35 + side * 5.8)
      neighbour.visible = distance >= 0 && Math.hypot(game.player.x - x, game.player.z - z) > 0.65
      neighbour.position.set(x, floor(z) + 0.035 * Math.abs(Math.sin(distance * 4)), z)
      neighbour.rotation.y = z <= -13.5 ? side * 2.5 : Math.PI - (z < -10.6 ? side * 1.1 : 0)
      neighbour.rotation.z = z <= -13.5 ? 0 : 0.035 * Math.sin(distance * 4)
    })
    waves.setDetail(!photoZoom && quality.simpleSea)
    waves.t.value = t
    if (!photoZoom) waves.wading.value = !subdued && waves.wake.update(game, t, walk, yaw)
    lamps[1].position.x =
      game.player.z > 1 && game.player.z < 7 ? clamp(-game.player.x - 1.5, 0, 3) * -1.55 : 0
    for (const lamp of lamps) lamp.intensity = voltage * 13
    for (let i = 0; i < waves.ceiling.value.length; i++) waves.ceiling.value[i].copy(lamps[i].position)
    glow.color.set(0xffdf9c).multiplyScalar(1.9 * voltage)
    light.color.setRGB(4 * voltage, 2.35 * voltage, voltage)
    for (const { page, item } of pages)
      page.visible = game.sketchHunt && !game.journal.some((entry) => entry.key === item.key)
    letter.visible = game.letter === 'desk'
    jacket.visible = !game.jacket
    barrier.visible = game.minutes >= closedAt
    footstep.visible = !!destination
    if (destination)
      footstep.position.set(
        destination.x,
        Math.max(floor(destination.z) + 0.06, 0.075 - height - destination.z * trim - destination.x * roll),
        destination.z,
      )
    const target = game.target
    marker.visible = !photoZoom && game.aboard < 0 && game.boat >= 0
    marker.position.set(
      target.x,
      Math.max(
        game.letter === 'desk' && game.jacket && target.z === 8.55 ? 0.87 : floor(target.z) + 0.045,
        0.05 - height - target.z * trim - target.x * roll,
      ),
      target.z,
    )
    marker.scale.setScalar(1 + 0.1 * Math.sin(t * 3))
    // A replay can return from rowing to a point before either launch.
    if (!game.afloat || !game.rowing) {
      lastStroke = 0
      for (const { pivot } of sweeps) pivot.visible = false
    }
    waves.drive.value = 0
    waves.strokePhase.value = 1
    for (const [i, { boat, ropes, s, origin, released, lamp }] of boats.entries()) {
      if (morning) {
        boat.position.set(
          i === game.aboard ? 0 : 10,
          0.18 + (subdued ? 0 : 0.06 * Math.sin(t + i)),
          i === game.aboard ? 0 : -19,
        )
        boat.rotation.set(0, i === game.aboard ? 0 : 0.45, subdued ? 0 : 0.022 * Math.sin(t * 0.7 + i))
        lamp(t, dawn, subdued, waves.boatLights.value[i])
        for (const rope of ropes) rope.visible = false
        for (const { pivot } of sweeps) pivot.visible = false
        continue
      }
      const progress = clamp((game.minutes - launches[i]) / 3)
      if (progress === 1) boat.position.copy(released)
      else boat.position.copy(origin).applyMatrix4(ship.matrixWorld)
      const heightAboveSea = boat.position.y
      // A boat can float before its falls have been released.
      const surface = 0.18 + 0.08 * Math.sin(t)
      const suspended = (1 - progress) * clamp((heightAboveSea - surface) / 0.45)
      boat.position.y = surface + Math.max(0, heightAboveSea - surface) * (1 - progress)
      boat.position.x += s * clamp((game.minutes - launches[i] - 3) / 8) * 11
      const rowing = i === game.aboard && game.rowing && game.afloat
      const turn = rowing ? clamp(game.rowDistance / 6) : 0
      if (rowing) {
        boat.position.x += s * game.rowDistance
        const phase = game.strokeAge / strokeSeconds
        const drive = phase < 0.6
        const sweep = Math.cos(Math.PI * (drive ? phase / 0.6 : (1 - phase) / 0.4))
        const dip = drive ? Math.min(1, phase * 10, (0.6 - phase) * 10) : 0
        for (const { pivot, side } of sweeps) {
          if (pivot.parent !== boat) boat.add(pivot)
          pivot.rotation.set(side * (0.2 + 0.28 * dip), side * 0.48 * sweep, (1 - dip) * half, 'YXZ')
          // Keep the inboard sweep clear of the hull during the turn.
          pivot.visible = side === s || game.rowDistance >= 3
        }
      }
      boat.rotation.set(-trim * suspended, half * (1 - s * turn), roll * suspended, 'ZXY')
      lamp(t, dawn, subdued, waves.boatLights.value[i])
      boat.updateMatrixWorld()
      if (rowing && !subdued && game.strokes && game.strokeAge < strokeSeconds) {
        const phase = game.strokeAge / strokeSeconds
        waves.drive.value = clamp(game.rowDistance / 6) * (1 - phase)
        waves.toBoat.value.copy(boat.matrixWorld).invert()
        waves.strokePhase.value = phase
        if (lastStroke !== game.strokes) {
          lastStroke = game.strokes
          for (const centre of waves.blade.value) centre.y = 2
        }
        for (const [j, { pivot, side }] of sweeps.entries()) {
          const centre = waves.blade.value[j]
          // Keep the last surface contact fixed while the oar swings back.
          if (!pivot.visible) centre.y = 2
          else if (phase <= 0.55) {
            centre.set(0, 0, side * 2.55).applyMatrix4(pivot.matrixWorld)
          }
        }
      }
      for (const [j, line] of ropes.entries()) {
        line.visible = progress < 1
        if (!line.visible) continue
        const top = new T.Vector3(11.07 * s, deck + 3.93, -16 + sides[j] * 4.18).applyMatrix4(
          ship.matrixWorld,
        )
        const end = new T.Vector3(-sides[j] * 4.18, 0.93, 0).applyMatrix4(boat.matrixWorld)
        line.position.lerpVectors(top, end, 0.5)
        const d = top.sub(end)
        line.scale.y = d.length()
        line.quaternion.setFromUnitVectors(up, d.normalize())
      }
    }
    const { x, z } = game.player
    if (game.aboard >= 0) {
      const boat = boats[game.aboard].boat
      const shift = clamp(game.rowDistance / 6)
      camera.position
        .set(0.94 * shift, 1.36 + 0.24 * shift, 0)
        .applyQuaternion(boat.quaternion)
        .add(boat.position)
    } else camera.position.set(x, floor(z) + 1.6 + Math.sin(walk) * 0.027, z).applyMatrix4(ship.matrixWorld)
    if (breathe) {
      mouth.copy(camera.position)
      mouth.y -= 0.095
      mouth.x -= 0.11 * Math.sin(yaw)
      mouth.z -= 0.11 * Math.cos(yaw)
    }
    if (passenger) passenger.body.visible = false
    if (follow && game.aboard < 0 && !optics && !photoZoom && watchingSince === undefined) {
      if (!passenger) {
        passenger = nightPassenger()
        passenger.body.visible = false
        ship.add(passenger.body)
      }
      passenger.follow(game, yaw, pitch, walk, camera, ship, t, lantern, subdued)
      // A companion walking directly behind the player can fill the lens.
      if (passenger.body.visible && nora.visible) {
        const offset = sight.copy(camera.position).applyMatrix4(waves.toShip.value)
        const dx = offset.x - x,
          dz = offset.z - z
        const nx = nora.position.x - x,
          nz = nora.position.z - z
        const along = (nx * dx + nz * dz) / (dx * dx + dz * dz)
        if (along > 0 && along < 1.15 && Math.hypot(nx - along * dx, nz - along * dz) < 0.38)
          nora.visible = false
      }
    }
    if (breathe) {
      const exposed = game.aboard >= 0 || z <= -10
      breathe(
        t,
        mouth,
        yaw,
        exposed && !morning && !optics && !photoZoom && watchingSince === undefined,
        lantern,
        game.rowing && game.strokes > 0,
      )
    }
    if (watchingSince !== undefined && game.canWatchSignal) {
      // Mirror the shader's ballistic path, then drift down with the stars.
      // Never overwrite the player's actual view or the saved direction.
      const age = game.signalAge
      const q = subdued ? 1 : clamp(age / climb)
      const rise = shell.u.rise.value
      sight.set(rise.x * q * q, rise.y * (1 - (1 - q) ** 1.7), rise.z * q)
      sight.add(shell.u.origin.value).sub(camera.position)
      if (!subdued) sight.y -= 1.6 * Math.max(0, age - climb)
      const delta = Math.atan2(-sight.x, -sight.z) - yaw
      const tilt = Math.atan2(sight.y, Math.hypot(sight.x, sight.z))
      const fraction = subdued
        ? 1
        : clamp(Math.min((age - watchingSince) / 0.36, (signalDuration - age) / 0.75))
      const blend = fraction * fraction * (3 - 2 * fraction)
      yaw += blend * Math.atan2(Math.sin(delta), Math.cos(delta))
      pitch += blend * (tilt - pitch)
    }
    steamer.position.y = 0.05 * Math.sin(t * 0.6)
    skyChart(camera, optics?.star, bearing, optics?.chart, optics?.linesOnly)
    if (optics && !reply.visible) {
      if (morning) reply.getWorldPosition(bearing).sub(camera.position)
      else if (optics.star === undefined) {
        bearing.copy(steamer.position).sub(camera.position)
        bearing.y += 1.5
      }
      if (optics.aim) {
        yaw = Math.atan2(-bearing.x, -bearing.z)
        pitch = Math.atan2(bearing.y, Math.hypot(bearing.x, bearing.z))
      }
      const forward = sight.set(0, 0, -1).applyEuler(camera.rotation.set(pitch, yaw, 0, 'YXZ'))
      optics.aligned = forward.angleTo(bearing) < (morning ? 0.055 : 0.022)
      if (optics.check && optics.aligned) {
        ray.set(camera.position, bearing.normalize())
        optics.aligned = !ray
          .intersectObjects([ship, ...boats.map(({ boat }) => boat)], true)
          .some((hit) => hit.object.visible && !passenger?.body.getObjectById(hit.object.id))
      }
    }
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
    if (passenger?.body.visible && lantern) {
      passenger.lens.getWorldPosition(torch.position)
      camera.worldToLocal(torch.position)
      torch.target.position.copy(torch.position)
      torch.target.position.z -= 5
      torch.target.position.x = 0
    } else {
      torch.position.set(0.16, -0.24, 0)
      torch.target.position.set(0, -0.24, -5)
    }
    torch.intensity = lantern ? 26 : 0
    if (lantern) camera.getWorldDirection(waves.beam.value)
    else waves.beam.value.set(0, 0, 0)
    if (photoZoom && stereoDepth !== undefined) {
      if (!anaglyph || bufferChanged) {
        anaglyph?.dispose()
        anaglyph = new AnaglyphEffect(renderer, canvas.width, canvas.height)
        // Equal luminance for both eyes keeps the warm cabin lamps visible through cyan.
        const luma = [0.2126, 0.7152, 0.0722] as const
        anaglyph.colorMatrixLeft.set(...luma, 0, 0, 0, 0, 0, 0)
        anaglyph.colorMatrixRight.set(0, 0, 0, ...luma, ...luma)
      }
      // The stereo frusta use the field of view directly, without camera.zoom.
      const fov = camera.fov
      camera.fov = camera.getEffectiveFOV()
      anaglyph.eyeSep = (stereoDepth * 0.05 * Math.min(1, camera.aspect)) / photoZoom
      anaglyph.planeDistance = game.aboard < 0 && game.player.z > -10 ? 2.4 : 5
      try {
        anaglyph.render(scene, camera)
      } finally {
        camera.fov = fov
      }
    } else renderer.render(scene, camera)
    return camera.rotation
  }
  return Object.assign(render, { pickFloor, setStereoPhoto })
}
