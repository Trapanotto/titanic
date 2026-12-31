/** Surfaces of the grand staircase, painted on the GPU. */
import { material } from '../core/kit.ts'
import { ironGlsl } from './stair-kit.ts'

// Quarter-sawn English oak: long grain, pores and silvery medullary flecks. Grain runs along v.
material('stair/oak', {
  meters: 1.3, bump: 0.0022,
  glsl: `void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
    float w=fbm(p*vec2(5.,2.),vec2(5.,2.)), g=fbm(vec2(p.x*44.+w*5.,p.y*3.),vec2(44.,3.)), f=vn(vec2(p.x*190.,p.y*9.),vec2(190.,9.));
    float ray=smoothstep(.71,.86,vn(vec2(p.x*26.+w*3.,p.y*60.),vec2(26.,60.))*.75+.25*g);
    float broad=fbm(p*vec2(9.,1.)+3.,vec2(9.,1.));
    c=mix(vec3(.18,.102,.05),vec3(.41,.268,.146),clamp(g*.8+broad*.5-.18,0.,1.));
    c*=.86+.2*f; c=mix(c,vec3(.47,.33,.195),ray*.16);
    h=g*.55+f*.45; r=.34+.2*g+.08*f-.08*ray; m=0.; }`,
})
// Carved running foliage, a tile twice as long as high: two counter-turning scrolls, a rosette in each eye.
material('stair/carve', {
  meters: 1, bump: 0.045, size: 0.5,
  glsl: `float eye(vec2 q,float s){ float l=length(q)+1e-4,a=atan(q.y*s,q.x);
      float arm=smoothstep(.1,.95,sin(a+log(l)*3.6+.9))*smoothstep(.46,.36,l)*smoothstep(.1,.16,l);
      float ros=smoothstep(.13,.05,l*(1.+.25*cos(a*5.)));
      float leaf=smoothstep(.46,.38,l)*smoothstep(.25,.95,abs(sin(a*3.+l*13.)))*smoothstep(.2,.32,l)*.6;
      return max(max(arm,ros),leaf); }
    void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
      vec2 q=vec2(p.x*2.,p.y); float k=0.; for(int i=0;i<4;i++){ float o=float(i)-1.; k=max(k,eye(q-vec2(o+.5,.5),mod(float(i),2.)*2.-1.)); }
      float d=abs(p.y-.5); k*=smoothstep(.43,.4,d); float edge=max(smoothstep(.46,.475,d),line(d-.44,.012)*.8); k=max(k,edge);
      float g=vn(p*vec2(80.,14.),vec2(80.,14.));
      c=mix(vec3(.17,.095,.045),vec3(.44,.29,.16),smoothstep(0.,.85,k))*(.86+.24*g); h=k; r=.56-.18*k; m=0.; }`,
})
// Cream linoleum tiles with dark star-and-ring inlay, waxed.
material('stair/tile', {
  meters: 1.24, bump: 0.004,
  glsl: `void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
    vec2 id=floor(p*2.), q=fract(p*2.)-.5, a=abs(q); float l=length(q), t=atan(q.y,q.x);
    float n=fbm(p*8.,vec2(8.)), v=fbm(p*vec2(14.,10.)+n*2.,vec2(14.,10.));
    vec3 cream=mix(vec3(.6,.51,.36),vec3(.74,.66,.5),v), dark=mix(vec3(.035,.03,.028),vec3(.085,.065,.05),n), rust=mix(vec3(.27,.1,.045),vec3(.36,.15,.07),v);
    float aa=.004;
    float corner=smoothstep(aa,-aa,abs(a.x-.5)+abs(a.y-.5)-.17), cin=smoothstep(aa,-aa,abs(a.x-.5)+abs(a.y-.5)-.085);
    float oct=max(max(a.x,a.y),(a.x+a.y)*.7071), band=smoothstep(aa,-aa,abs(oct-.425)-.017);
    float ring=smoothstep(aa,-aa,abs(l-.27)-.014);
    float star=smoothstep(aa,-aa,l-(.125+.075*cos(t*8.))), core=smoothstep(aa,-aa,l-.05);
    c=cream; c=mix(c,dark,band); c=mix(c,dark,ring); c=mix(c,rust,star); c=mix(c,dark,core); c=mix(c,dark,corner); c=mix(c,rust,cin);
    float j=max(line(a.x-.5,.004),line(a.y-.5,.004)); c*=1.-.55*j;
    float wear=fbm(p*vec2(5.)+7.,vec2(5.)); c*=.86+.2*wear;
    h=1.-j; r=.27+.2*wear+.3*j; m=0.; }`,
})
// Turkish carpet; one tile is the whole rug.
material('stair/rug', {
  meters: 1, bump: 0.004, size: 0.75,
  glsl: `void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
    vec2 s=vec2(1.7,2.6), q=(p-.5)*s, a=abs(q), e=s*.5-a; float d=min(e.x,e.y);
    vec3 red=vec3(.3,.028,.022), navy=vec3(.022,.034,.085), ivory=vec3(.6,.47,.29), gold=vec3(.5,.26,.06), teal=vec3(.05,.13,.12);
    vec2 g=floor(q*58.)/58.; vec2 b=abs(g);
    c=red;
    vec2 w=fract(b*5.2)-.5; float dm=abs(w.x)+abs(w.y); c=mix(c,navy,step(dm,.27)); c=mix(c,gold,step(dm,.17)); c=mix(c,red*1.3,step(dm,.08));
    float o=b.x*1.45+b.y*.86; float z=o+.035*step(.5,fract(b.y*11.))+.03*step(.5,fract(b.x*13.));
    c=mix(c,ivory,step(z,.66)); c=mix(c,navy,step(z,.61)); c=mix(c,mix(navy,gold,step(.62,fract((b.x+b.y)*9.)*fract((b.x-b.y)*9.+.5)*2.)),step(z,.56));
    c=mix(c,ivory,step(z,.36)); c=mix(c,red*1.2,step(z,.33)); c=mix(c,teal,step(z,.2)); c=mix(c,gold,step(z,.09));
    float cor=(s.x*.5-.24-b.x)*1.1+(s.y*.5-.24-b.y)*.8; c=mix(c,ivory,step(cor,.36)); c=mix(c,teal,step(cor,.32)); c=mix(c,gold,step(cor,.1));
    float al=e.x<e.y?q.y:q.x; vec2 k=vec2(fract(al*6.5)-.5,(d-.145)*6.5);
    vec3 bo=navy; float dd=abs(k.x)+abs(k.y); bo=mix(bo,red*1.4,step(dd,.44)); bo=mix(bo,ivory,step(dd,.28)); bo=mix(bo,navy,step(dd,.13)); bo=mix(bo,gold,step(.44,abs(k.x))*step(abs(k.y),.3));
    c=mix(c,bo,step(d,.235)); c=mix(c,ivory,step(abs(d-.235),.008)); c=mix(c,gold,step(abs(d-.055),.012)); c=mix(c,red*.7,step(d,.04)); c=mix(c,ivory*.8,step(d,.012));
    float n=vn(p*vec2(180.,260.),vec2(180.,260.)), v=fbm(p*vec2(3.,40.),vec2(3.,40.)); c*=.68+.3*n+.28*v; h=n; r=.95; m=0.; }`,
})
// Damask upholstery, tinted per piece: ogee lattice with a palmette in each field.
material('stair/cloth', {
  meters: 0.26, bump: 0.003, size: 0.5,
  glsl: `void surf(vec2 p,out vec3 c,out float h,out float r,out float m){
    vec2 q=p; float f=cos(6.2832*q.x)+cos(6.2832*q.y), o=smoothstep(.2,.12,abs(f));
    for(int i=0;i<2;i++){ vec2 e=fract(p+.5*float(i))-.5; float l=length(e*vec2(1.25,1.)), a=atan(e.x,e.y); float d=l-.13-.075*cos(a*5.)*smoothstep(-.2,.6,cos(a))-.03*cos(a*3.); o=max(o,smoothstep(.012,-.012,d)-smoothstep(.01,-.01,abs(d+.045)-.01)); }
    float n=vn(p*vec2(110.),vec2(110.)); c=vec3(mix(.55,.86,o)*(.84+.26*n)); h=o*.4+n*.6; r=mix(.92,.6,o); m=0.; }`,
})
// One bay of the dome: milky glass in wrought tracery. u across the bay, v from spring to crown.
const DOME = `float curl(vec2 q,vec2 c,float r,float s,float w){ q-=c; q.y*=s; float l=length(q)+1e-4,a=atan(q.y,q.x)/6.2832+.5, d=1.; for(int i=0;i<2;i++) d=min(d,abs(l-r*(.32+.34*(float(i)+a)))); return smoothstep(w,w*.35,d)*step(l,r*1.02); }
  float bow(vec2 q,vec2 c,vec2 r,float w){ vec2 e=(q-c)/r; return smoothstep(w,w*.35,abs(length(e)-1.)*min(r.x,r.y)); }
  void surf(vec2 p,out vec3 c,out float h,out float r,out float m){ vec2 q=vec2(abs(p.x-.5),p.y); float w=.011,k=0.;
    k=max(k,curl(q,vec2(.3,.14),.12,1.,w)); k=max(k,curl(q,vec2(.17,.42),.12,-1.,w));
    k=max(k,bow(q,vec2(0.,.27),vec2(.19,.2),w)); k=max(k,bow(q,vec2(.5,.45),vec2(.2,.2),w)); k=max(k,bow(q,vec2(0.,.78),vec2(.26,.18),w)); k=max(k,line(p.y-.585,.006));
    k=max(k,line(p.y-.02,.01)); k=max(k,line(q.x,.006)*(1.-step(.07,abs(p.y-.27))*step(abs(p.y-.27),.2)));
    float fl=smoothstep(.012,-.012,length((q-vec2(0.,.27))*vec2(1.,.8))-(.055+.02*cos(atan(p.y-.27,p.x-.5)*6.)));
    float g=fbm(p*vec2(5.,8.),vec2(5.,8.)); vec3 gl=mix(vec3(1.,.95,.85),vec3(1.,.74,.36),fl); gl=mix(gl,vec3(.98,.84,.58),step(length((q-vec2(0.,.78))/vec2(.26,.18)),1.)*.6);
    c=mix(gl*(.8+.26*g),vec3(.09,.06,.03),k*.88); h=0.; r=1.; m=0.; }`
material('stair/dome', { meters: 1, kind: 'lit', size: 0.5, glsl: DOME })
material('stair/pane', {
  meters: 1, kind: 'lit', size: 0.25,
  glsl: `void surf(vec2 p,out vec3 c,out float h,out float r,out float m){ vec2 q=abs(fract(p)-.5); float d=q.x+q.y, k=max(line(d-.5,.03),max(line(d-.2,.022),line(q.x,.018)*step(.2,d)));
    float g=fbm(p*4.,vec2(4.)); vec3 gl=mix(vec3(.95,.93,.84),vec3(.98,.68,.3),step(d,.2)); c=mix(gl*(.72+.4*g),vec3(.05,.045,.04),k*.92); h=0.; r=1.; m=0.; }`,
})
material('stair/iron', { meters: 1, cutout: true, bump: 0, glsl: ironGlsl() })
// Gilding keeps a diffuse share so it also glows where there is nothing to mirror.
material('stair/gilt', { color: 0xe8c47e, rough: 0.34, metal: 0.45 })
material('stair/leaf', { color: 0x4c7a34, rough: 0.6, double: true })
