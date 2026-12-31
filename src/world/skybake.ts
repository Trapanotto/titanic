/**
 * The sky is painted once per time of day into a cube map: gradients, ray-marched clouds, Milky Way.
 * Dome, sea and reflections then cost one texture lookup each, so even weak phones get the full picture.
 * Alpha holds how clear the view through the clouds is (sun disk and stars use it).
 */
import * as T from 'three'
import type { Quality } from '../core/quality.ts'

type V3 = readonly [number, number, number]
export interface Palette {
  /** Horizon and middle colours away from (0) and towards (1) the sun, zenith, halo. */
  h0: V3; h1: V3; m0: V3; m1: V3; z: V3; halo: V3
  /** Falloff of horizon and middle band, width of the sunny side. */
  k: V3
  /** Clouds: 0 none, 1 cumulus, 2 evening banks. */
  clouds: number
  cloudSun: V3; cloudAmb: V3
  night: number
}

const FRAG = /* glsl */ `
varying vec2 vP;
uniform vec3 fx,fy,fz,S,H0,H1,M0,M1,Z,HALO,K,CS,CA; uniform float KIND,NIGHT,GAIN;
float h13(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1)),f.x),f.y),f.z); }
float fb(vec3 p){ float s=0.,a=.5; for(int i=0;i<OCT;i++){ s+=a*n3(p); p=p*2.03+17.1; a*=.5; } return s/(1.-2.*a); }
vec3 air(vec3 d){
  float y=max(d.y,0.), az=dot(normalize(d.xz+1e-5),normalize(S.xz))*.5+.5;
  vec3 c=mix(H0,H1,pow(clamp(az,0.,1.),K.z)); c=mix(c,mix(M0,M1,az),1.-exp(-y*K.x)); c=mix(c,Z,1.-exp(-y*K.y));
  float g=max(dot(d,S),0.);
  return c+HALO*(.10*pow(g,5.)+.22*pow(g,40.)+.6*pow(g,500.));
}
// Cloud layer: xz in km, h 0..1 through the layer.
float dens(vec3 p,float h){
  if(KIND<1.5){
    float b=n3(vec3(p.xz*.42+4.3,3.))*.62+n3(vec3(p.xz*1.05,9.))*.38;
    float prof=smoothstep(0.,.12,h)*(1.-h*h);
    return clamp((b*prof-.53+.36*(fb(p*3.1)-.45))*5.,0.,1.);
  }
  vec2 q=p.xz*mat2(.94,.34,-.34,.94);
  float b=n3(vec3(q*vec2(.16,.42),5.))*.6+n3(vec3(q*vec2(.5,1.15),2.))*.4;
  float prof=smoothstep(0.,.2,h)*(1.-smoothstep(.35,1.,h));
  return clamp((b*(.55+.45*prof)-.40+.40*(fb(vec3(q.x*1.4,p.y*3.,q.y*3.2))-.46))*4.*prof,0.,1.);
}
float hg(float c,float g){ return (1.-g*g)/pow(1.+g*g-2.*g*c,1.5); }
void main(){
  vec3 d=normalize(fz+fx*vP.x+fy*vP.y);
  vec3 u=normalize(vec3(d.x,max(d.y,.002),d.z)), c=air(u); float clear=1.;
  if(NIGHT>.5){
    vec3 n=normalize(vec3(.42,.62,.66)); float b=dot(u,n)-.0, along=atan(dot(u,vec3(.8,-.6,.05)),dot(u,cross(n,vec3(.8,-.6,.05))));
    float w=.13+.05*sin(along*1.3+1.), band=exp(-b*b/(w*w)), f=fb(u*4.+3.+1.8*fb(u*6.+40.)), g=fb(u*17.+9.);
    float rift=smoothstep(.38,.62,fb(u*6.+20.+2.6*fb(u*3.3+4.)))*exp(-b*b/.006);
    float mw=band*(.35+1.5*f*f+.55*g*g)*(1.-.75*rift);
    c+=vec3(.62,.68,.9)*mw*.085*smoothstep(0.,.3,u.y);
    c+=vec3(.9,.75,.62)*pow(max(band,0.),5.)*f*.018*smoothstep(.02,.35,u.y);
    
  }
  if(KIND>.5&&d.y>-.03){
    float g=dot(u,S);
    // High thin ice clouds.
    float t2=9./(u.y+.10); vec2 q=u.xz*t2;
    vec2 qq=vec2(q.x*.8+q.y*.6,q.y*.8-q.x*.6);
    float ci=fb(vec3(qq*vec2(.10,.42)+fb(vec3(qq*.12,1.))*1.7,4.));
    ci=smoothstep(.44,.86,ci)*smoothstep(.0,.16,u.y)*(KIND>1.5?.85:.42);
    c=mix(c,CS*(KIND>1.5?.30:.24)*(.55+.45*pow(max(g,0.),3.))+CA*.75,ci*.75);
    // Main layer, marched once.
    float lo=KIND<1.5?1.1:2.1, hi=KIND<1.5?2.5:2.9, cv=u.y+.045;
    float a=lo/cv,b=hi/cv; float n=float(STEPS), st=(b-a)/n; st=min(st,1.4);
    float t=a+st*h13(vec3(gl_FragCoord.xy,fz.x*3.+fz.y*7.+fz.z)), T=1.; vec3 L=vec3(0.);
    float ph=mix(hg(g,.72),hg(g,-.15),.45)*.55+.35;
    vec3 sl=normalize(vec3(S.x,max(S.y,KIND>1.5?.02:.2),S.z));
    for(int i=0;i<STEPS;i++){
      vec3 p=u*t; p.y=t*cv; float h=(p.y-lo)/(hi-lo);
      if(h>1.||T<.02) break;
      float ds=dens(p,h);
      if(ds>.005){
        float o=0.; vec3 r=p; float ls=LS0;
        for(int j=0;j<LSTEPS;j++){ r+=sl*ls; float hh=(r.y-lo)/(hi-lo); if(hh<1.&&hh>0.) o+=dens(r,hh)*ls; ls*=1.9; }
        float e=exp(-o*7.)*.75+exp(-o*1.6)*.25; e*=1.-.55*exp(-ds*9.);
        vec3 li=CS*e*ph+CA*(KIND<1.5?.45+.7*h:1.15-.5*h);
        float ab=exp(-ds*st*9.); L+=T*(1.-ab)*li; T*=ab;
      }
      t+=st;
    }
    float far=exp(-pow(a/(KIND<1.5?26.:30.),1.4))*smoothstep(.004,.07,u.y); // haze swallows distant clouds
    vec3 cl=L+c*T; c=mix(c,cl,far); clear=mix(1.,T,far)*(1.-ci*.4);
  }
  gl_FragColor=vec4(c*GAIN,clear);
}`

const FACES: [V3, V3, V3][] = [
  [[0, 0, -1], [0, -1, 0], [1, 0, 0]], [[0, 0, 1], [0, -1, 0], [-1, 0, 0]],
  [[1, 0, 0], [0, 0, 1], [0, 1, 0]], [[1, 0, 0], [0, 0, -1], [0, -1, 0]],
  [[1, 0, 0], [0, -1, 0], [0, 0, 1]], [[-1, 0, 0], [0, -1, 0], [0, 0, -1]],
]

export class SkyBake {
  readonly target: T.WebGLCubeRenderTarget
  private mat: T.ShaderMaterial
  private quad: T.Mesh
  private cam = new T.Camera()
  constructor(r: T.WebGLRenderer, q: Quality) {
    const hdr = r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float')
    this.target = new T.WebGLCubeRenderTarget([384, 640, 1024, 1024][q.tier], {
      type: hdr ? T.HalfFloatType : T.UnsignedByteType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, depthBuffer: false,
    })
    const v = () => ({ value: new T.Vector3() })
    this.mat = new T.ShaderMaterial({
      defines: { OCT: [4, 5, 5, 6][q.tier], STEPS: [22, 30, 40, 56][q.tier], LSTEPS: [3, 4, 5, 6][q.tier], LS0: [0.28, 0.14, 0.07, 0.05][q.tier] },
      uniforms: { fx: v(), fy: v(), fz: v(), S: v(), H0: v(), H1: v(), M0: v(), M1: v(), Z: v(), HALO: v(), K: v(), CS: v(), CA: v(), KIND: { value: 0 }, NIGHT: { value: 0 }, GAIN: { value: 1 } },
      vertexShader: 'varying vec2 vP; void main(){ vP=position.xy; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: FRAG, depthTest: false, depthWrite: false, toneMapped: false, blending: T.NoBlending,
    })
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), this.mat)
    this.quad.frustumCulled = false
  }
  paint(r: T.WebGLRenderer, p: Palette, sun: T.Vector3) {
    const u = this.mat.uniforms, keep = r.getRenderTarget(), need = r.shadowMap.needsUpdate
    const s = (n: string, v: V3) => u[n].value.set(v[0], v[1], v[2])
    s('H0', p.h0); s('H1', p.h1); s('M0', p.m0); s('M1', p.m1); s('Z', p.z); s('HALO', p.halo); s('K', p.k); s('CS', p.cloudSun); s('CA', p.cloudAmb)
    u.S.value.copy(sun); u.KIND.value = p.clouds; u.NIGHT.value = p.night
    r.shadowMap.needsUpdate = false
    for (let i = 0; i < 6; i++) {
      s('fx', FACES[i][0]); s('fy', FACES[i][1]); s('fz', FACES[i][2])
      this.target.texture.generateMipmaps = i === 5
      r.setRenderTarget(this.target, i)
      r.render(this.quad, this.cam)
    }
    r.setRenderTarget(keep)
    r.shadowMap.needsUpdate = need
  }
}
