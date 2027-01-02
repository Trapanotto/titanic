/** Surfaces of passages, cabins and working rooms. One tile of a wall recipe is exactly as high as the passage. */
import { material } from '../core/kit.ts'
export const HEAD = 2.56
const PANEL = /* glsl */ `
float edge(vec2 q,vec2 a,vec2 b,float w){ vec2 d=min(q-a,b-q); float e=min(d.x,d.y); return smoothstep(0.,w,e)*(1.-smoothstep(w,w*2.2,e)); }
float into(vec2 q,vec2 a,vec2 b){ vec2 d=min(q-a,b-q); return step(0.,min(d.x,d.y)); }`
const wall = (name: string, body: string, bump = 0.6) => material(name, { meters: HEAD, bump, glsl: PANEL + /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  vec2 q=vec2(fract(p.x*2.),p.y); float n=fbm(p*6.,vec2(6.)), g=fbm(p*vec2(90.,5.),vec2(90.,5.)); m=0.;
  ${body} }` })
// White enamel with a fine gilt line above a mahogany dado.
wall('hall/first', `
  float a=edge(q,vec2(.07,.40),vec2(.93,.88),.018), b2=edge(q,vec2(.07,.07),vec2(.93,.30),.018), rail=smoothstep(.325,.33,q.y)*(1.-smoothstep(.355,.36,q.y)), low=step(q.y,.325), top=smoothstep(.935,.94,q.y);
  float line=edge(q,vec2(.105,.43),vec2(.895,.85),.0035);
  vec3 wood=mix(vec3(.30,.13,.07),vec3(.44,.21,.11),g); c=mix(vec3(.86,.83,.76)*(.96+.06*n),wood,max(low,rail));
  c=mix(c,vec3(.80,.60,.30),line*.8); c*=1.-.14*a*(1.-low); c*=1.-.3*step(q.y,.035); 
  h=(a+b2)*.006+rail*.014+top*.018; r=mix(.34,.26,low)+.1*n;`)
// Oak for the second class.
wall('hall/second', `
  float a=edge(q,vec2(.06,.42),vec2(.94,.90),.02), b2=edge(q,vec2(.06,.06),vec2(.94,.33),.02), rail=smoothstep(.36,.365,q.y)*(1.-smoothstep(.39,.395,q.y));
  c=mix(vec3(.50,.33,.17),vec3(.68,.48,.27),g)*(.88+.2*n); c*=1.-.22*(a+b2); c*=1.-.4*step(q.y,.03);
  h=(a+b2)*.007+rail*.014; r=.38+.18*g;`)
// Painted pine boards for the third class and the crew.
wall('hall/third', `
  float s=abs(fract(p.x*16.)-.5)*2., v=smoothstep(.86,1.,s), low=step(q.y,.40), rail=smoothstep(.395,.4,q.y)*(1.-smoothstep(.42,.425,q.y));
  c=mix(vec3(.83,.81,.73),vec3(.36,.45,.42),low)*(.93+.1*n); c=mix(c,vec3(.55,.37,.20),rail); c*=1.-.28*v*(1.-rail); c*=1.-.35*step(q.y,.03);
  h=-v*.004+rail*.012; r=.45+.15*n;`)
// Riveted plates deep down.
wall('hall/steel', `
  vec2 k=fract(p*vec2(2.,2.)), e=min(k,1.-k); float seam=1.-smoothstep(.0,.03,min(e.x,e.y)), d=length((fract(p*vec2(32.,32.))-.5)), near=step(min(e.x,e.y),.045), riv=(1.-smoothstep(.16,.3,d))*near;
  float low=step(q.y,.45), rust=smoothstep(.62,.8,n)*(1.-q.y*.6);
  c=mix(vec3(.72,.71,.65),vec3(.34,.37,.36),low)*(.84+.24*n); c=mix(c,vec3(.30,.15,.08),rust*.55); c*=1.-.3*seam;
  h=riv*.006+seam*.003; r=.5+.3*n;`, 0.8)
// White tiles of baths, galleys and larders.
wall('hall/tile', `
  vec2 k=fract(vec2(p.x*17.,p.y*17.)), e=min(k,1.-k); float j=1.-smoothstep(.02,.06,min(e.x,e.y)), band=step(.47,q.y)*step(q.y,.53);
  c=mix(vec3(.86,.88,.86),vec3(.16,.34,.42),band)*(.95+.07*n); c=mix(c,vec3(.55,.56,.53),j); h=-j*.003; r=mix(.14,.7,j);`, 0.5)
material('hall/carpet', { meters: 1.1, bump: 0.5, size: 0.5, rough: 1, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  vec2 q=fract(p*3.)-.5, k=fract(p*3.+.5)-.5; float n=fbm(p*40.,vec2(40.)), d=abs(length(q)-.27), e=length(k), s=smoothstep(.05,.02,d), f=smoothstep(.13,.09,e), a=atan(k.y,k.x), pet=smoothstep(.2,.16,e*(1.+.35*cos(a*4.)));
  c=vec3(.33,.055,.06); c=mix(c,vec3(.10,.13,.20),s*.85); c=mix(c,vec3(.62,.44,.22),pet*.75); c=mix(c,vec3(.40,.07,.07),f); c*=.72+.5*n;
  h=n*.003; r=.95; m=0.; }` })
material('hall/lino', { meters: 1.2, bump: 0.3, size: 0.5, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  vec2 q=p*4., f=abs(fract(q)-.5)*2.; float k=mod(floor(q.x)+floor(q.y),2.), n=fbm(p*9.,vec2(9.)), e=smoothstep(.96,.99,max(f.x,f.y));
  c=mix(vec3(.50,.20,.14),vec3(.74,.67,.52),k)*(.8+.35*n); c*=1.-.4*e; h=-.001*e; r=.3+.35*n; m=0.; }` })
material('hall/boards', { meters: 1.6, bump: 0.6, size: 0.5, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  float i=floor(p.y*12.), s=abs(fract(p.y*12.)-.5)*2., v=smoothstep(.9,1.,s), g=fbm(vec2(p.x*5.+i*.37,p.y*70.),vec2(5.,70.)), t=fract(sin(i*12.99)*4375.5);
  c=mix(vec3(.42,.30,.19),vec3(.62,.48,.33),g)*(.82+.28*t); c*=1.-.65*v; h=-v*.004+g*.001; r=.6+.2*g; m=0.; }` })
material('hall/plate', { meters: 1, bump: 1, size: 0.5, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  vec2 q=p*10., k=fract(q)-.5; float o=mod(floor(q.x)+floor(q.y),2.); if(o>.5) k=vec2(k.y,-k.x); float d=abs(k.x+k.y)*.7+abs(k.x-k.y)*3.; float b=1.-smoothstep(.36,.5,d), n=fbm(p*7.,vec2(7.));
  c=mix(vec3(.20,.20,.20),vec3(.34,.33,.31),b)*(.7+.5*n); h=b*.004; r=.45+.3*n; m=.6; }` })
material('hall/ceiling', { meters: 1.2, bump: 0.4, size: 0.5, glsl: /* glsl */ `
void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
  float s=abs(fract(p.y*8.)-.5)*2., v=smoothstep(.9,1.,s), n=fbm(p*6.,vec2(6.)); c=vec3(.84,.83,.77)*(.95+.07*n)*(1.-.18*v); h=-v*.003; r=.5; m=0.; }` })
/** Looking glass: reflects the picture of the room. */
material('hall/mirror', { color: 0xdfe6ea, rough: 0.05, metal: 1 })
material('hall/linen', { rough: 0.95 })
