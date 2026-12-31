/** GLSL of the ocean. T is the quality tier. Waves are sums of sines so that the CPU can follow them. */
export const WAVES = 6

/** Tiling ripple texture: slope xy, height, foam pattern. Sharp crests come from exp(sin). */
export const RIPPLE = /* glsl */ `varying vec2 vP;
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p,float per){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec2 a=mod(i,per),b=mod(i+1.,per);
  return mix(mix(h21(a),h21(vec2(b.x,a.y)),f.x),mix(h21(vec2(a.x,b.y)),h21(b),f.x),f.y); }
float cell(vec2 p,float per){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.; for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 g=vec2(x,y),c=mod(i+g,per);
  vec2 o=vec2(h21(c),h21(c+57.))-f+g; float d=dot(o,o); if(d<a){b=a;a=d;} else b=min(b,d); } return sqrt(b)-sqrt(a); }
void main(){ vec2 p=vP*.5+.5; vec2 s=vec2(0.); float h=0.,tot=0.; vec2 q=p;
  for(int i=0;i<44;i++){ float n=float(i), r=h21(vec2(n,3.)), a=r*6.2832; float f=2.+floor(pow(n/43.,1.6)*26.);
    // Directions spread around the wind (+x), whole numbers of waves per tile.
    a=(r-.5)*3.6; vec2 k=floor(vec2(cos(a),sin(a))*f+.5); if(dot(k,k)<.5) k=vec2(2.,1.);
    float l=length(k), am=1./pow(l,1.35), ph=dot(k,q)*6.2832+h21(vec2(n,7.))*6.2832, e=exp(sin(ph)-1.);
    vec2 g=k/l*(e*cos(ph))*am; s+=g*l; h+=e*am; tot+=am; q-=g*.006; }
  vec2 w=vec2(vn(p*6.,6.),vn(p*6.+9.,6.))*.22; float c1=cell((p+w*.5)*7.,7.), c2=cell((p+w)*17.,17.), n=vn(p*5.,5.)*.6+vn(p*13.,13.)*.4;
  float foam=clamp((1.-smoothstep(.0,.32,c1))*.55+(1.-smoothstep(0.,.4,c2))*.45,0.,1.)*(.45+.75*n);
  gl_FragColor=vec4(s*.17+.5,h/tot*1.4,foam); }`

export const SEA_V = /* glsl */ `
uniform vec4 uWave[${WAVES}]; uniform float uPhase[${WAVES}]; uniform vec2 uEye; uniform float uCell;
varying vec3 vW; varying float vH;
#if T==0
varying vec2 vS;
#endif
void main(){
  vec3 p=vec3(position.x+uEye.x,0.,position.z+uEye.y); float r=length(position.xz), g=r*uCell; float h=0.; vec2 s=vec2(0.);
  for(int i=0;i<${WAVES};i++){ vec4 w=uWave[i]; float ph=dot(w.xy,p.xz)+uPhase[i];
    // Waves shorter than the mesh can show are left to the shading.
    float k=1.-smoothstep(.12,.34,g*w.w); h+=w.z*k*sin(ph);
    #if T==0
    s+=w.xy*w.z*k*cos(ph);
    #endif
  }
  p.y=h; vH=h; vW=p;
  #if T==0
  vS=s;
  #endif
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`

export const SEA_F = /* glsl */ `
uniform samplerCube uSky; uniform sampler2D uRip, uHull;
uniform vec3 uSun,uSunCol,uAmb,uFlash,uDeep,uSss;
uniform vec4 uWave[${WAVES}]; uniform float uPhase[${WAVES}];
uniform vec4 uOff0,uOff1; uniform vec2 uRough; uniform float uCaps,uSpeed,uPower,uAmp,uTime,uDisk,uGlow;
uniform mat4 uInv;
#if T>=2
uniform sampler2D uMirror; uniform mat4 uMirMat; uniform float uMirOn;
#endif
varying vec3 vW; varying float vH;
#if T==0
varying vec2 vS;
#endif
const float BOW=134., STERN=-126.;
float sq(float x){ return x*x; }
float hull(float x){ return texture2D(uHull,vec2((x+140.)/280.,.5)).r*16.; }

// Simple stand-in for the lit ship, hit by a reflected ray in ship space. rgb is premultiplied.
vec4 ship(vec3 P,vec3 R,float soft){
  float s=P.z<0.?-1.:1.; if(R.z*s>-.02) return vec4(0.);
  float B=12.5, t=(P.z*s-B)/(-R.z*s); float x=P.x+R.x*t;
  B=min(texture2D(uHull,vec2((x+140.)/280.,.5)).g*16.,13.8); t=(P.z*s-B)/(-R.z*s); if(t<0.) return vec4(0.);
  x=P.x+R.x*t; float y=P.y+R.y*t, b=.6+soft*t;
  float top=mix(12.,20.6,smoothstep(-72.,-64.,x)*(1.-smoothstep(69.,73.,x))); top+=2.2*smoothstep(90.,134.,x);
  float a=(1.-smoothstep(top-b,top+b,y))*smoothstep(-10.5-b,-10.5+b,y)*smoothstep(-137.,-133.,x)*(1.-smoothstep(131.,135.,x));
  float sun=max(0.,uSun.z*s)*1.; vec3 lit=uSunCol*sun+uAmb*.6+uFlash*.3;
  vec3 c=mix(vec3(.018,.019,.022),vec3(.78,.76,.7),smoothstep(12.-b*.4,12.4+b*.4,y))*lit;
  // Rows of portholes and windows, blurred into bands with distance.
  float rows=0.; float sh=1./(1.+b*b*1.5);
  float ry=abs(fract((y-4.7)/2.75)-.5); rows=mix(.24,exp(-pow((.5-ry)*2.75/.42,2.)),sh);
  float cx=mix(.35,smoothstep(.55,.3,abs(fract(x/2.9)-.5)*2.),sh); float n=fract(sin(floor(x/2.9)*17.3+floor((y-4.7)/2.75)*41.7)*437.5);
  float up=smoothstep(12.,13.5,y);
  c+=vec3(1.,.56,.22)*rows*cx*mix(.35,1.,step(.3,n))*mix(1.1,1.9,up)*uPower*step(3.4,y)*uGlow;
  vec4 o=vec4(c,1.)*a;
  // Funnels.
  float fx=abs(mod(x+35.75+(y-20.)*.16,24.17)-12.08); float fa=(1.-smoothstep(3.4-b*.3,3.8+b*.3,fx))*step(-29.,x)*step(x,55.)*(1.-smoothstep(37.2-b,37.2+b,y));
  vec3 fc=mix(vec3(.55,.30,.12),vec3(.02),step(31.5,y))*(uSunCol*(.25+sun)+uAmb*.7);
  o+=vec4(fc,1.)*fa*(1.-o.a); return o;
}
vec3 skyAt(vec3 d,float l){ return textureLod(uSky,normalize(vec3(d.x,max(d.y,.003),d.z)),l).rgb; }

void main(){
  vec3 V=cameraPosition-vW; float D=length(V); V/=D;
  vec2 xz=vW.xz; vec3 up=vec3(0.,1.,0.);
  float px=D*.0011/max(V.y,.02); // metres of water covered by one pixel
  vec2 s=vec2(0.); float var=0.;
  #if T==0
  s=vS;
  vec4 r1=texture2D(uRip,xz/23.+uOff0.xy); s+=(r1.xy-.5)*uRough.x*1.5; float foamTex=r1.a;
  var=uRough.y*(.15+.85*smoothstep(.1,2.5,px));
  #else
  for(int i=0;i<${WAVES};i++){ vec4 w=uWave[i]; float k=1.-smoothstep(.15,.5,px*w.w), a=w.z*w.z*w.w*w.w*19.7; s+=w.xy*w.z*k*cos(dot(w.xy,xz)+uPhase[i]); var+=a*(1.-k*k); }
  // Gusts roughen the water in patches.
  float gust=texture2D(uRip,xz/610.+uOff1.zw).b; gust=.55+1.1*smoothstep(.25,.75,gust);
  vec4 r1=texture2D(uRip,xz/31.+uOff0.xy), r2=texture2D(uRip,mat2(.8,.6,-.6,.8)*xz/9.7+uOff0.zw);
  vec2 d=(r1.xy-.5)*1.1+(r2.xy-.5)*mat2(.8,.6,-.6,.8)*1.; float foamTex=max(r1.a,r2.a*.9);
  #if T>=2
  vec4 r3=texture2D(uRip,mat2(.5,-.86,.86,.5)*xz/2.9+uOff1.xy); d+=(r3.xy-.5)*mat2(.5,-.86,.86,.5)*.8*(1.-smoothstep(.01,.06,px));
  foamTex=foamTex*(.72+.5*r3.a);
  #endif
  s+=d*uRough.x*gust; var+=uRough.y*gust*gust*(.12+.88*smoothstep(.02,1.6,px));
  #endif

  // ---- ship-relative water: bow wave, foam along the hull, wake
  vec3 P=(uInv*vec4(vW,1.)).xyz; float foam=0.;
  float hb=hull(P.x), side=abs(P.z), dh=side-hb, u=BOW-P.x;
  if(uSpeed>.01&&side<260.){
    float n=foamTex, in0=smoothstep(-4.,1.,u)*step(STERN-6.,P.x);
    float hug=exp(-max(dh,0.)/(1.1+u*.02))*(.62+.4*exp(-u/60.));
    float arm=u*.17+.8, bw=1.3+u*.06, ridge=exp(-sq((dh-arm)/bw))*exp(-u/75.)*.92;
    foam+=in0*(hug*.95+ridge+exp(-u/20.)*exp(-max(dh,0.)/3.5)*1.1);
    float v=STERN+4.-P.x; if(v>0.){ float W=7.+v*.05; float lane=(1.-smoothstep(W*.55,W*1.1,side))*exp(-v/420.); foam+=lane*(.55+.45*exp(-v/70.))+exp(-sq((side-W)/(2.+v*.02)))*.5*exp(-v/240.); }
    foam*=uSpeed;
    #if T>0
    // Diverging waves of the Kelvin wake.
    float z=side-9.*smoothstep(0.,50.,u), y0=u*.34, w=3.+u*.07, e=exp(-sq((z-y0)/w))/(1.+u*.012)*step(0.,u)*uSpeed;
    vec2 kd=vec2(-.62,.785); float ph=(P.x*kd.x+side*kd.y)*.46; vec2 ks=kd*cos(ph)*e*.16; ks.y*=sign(P.z); s+=ks*(1.-smoothstep(1.,4.,px));
    s*=1.-.45*clamp(foam,0.,1.);
    #endif
  } else if(dh<3.) foam+=exp(-abs(dh)/.5)*.22*(1.+sin(uTime*.9+P.x*.3))*step(0.,dh);
  // Whitecaps on steep crests.
  #if T>0
  float crest=vH/(uAmp+.02)*.5+.5; float cap=smoothstep(.86,1.12,crest*.8+gust*.1+r1.b*.32)*uCaps; foam+=cap*(1.-smoothstep(60.,900.,D)*.75);
  #else
  float crest=vH/(uAmp+.02)*.5+.5; foam+=smoothstep(.88,1.2,crest*.82+r1.b*.35)*uCaps*.8;
  #endif
  float fm=smoothstep(1.02-clamp(foam,0.,1.25)*.98,1.3-clamp(foam,0.,1.25)*.62,foamTex*.85+.25*foam);

  vec3 N=normalize(vec3(-s.x,1.,-s.y)); float sg=sqrt(var);
  // Reflection of a rough surface seen at a flat angle: darker and from higher up the sky (Bruneton).
  float c=clamp(dot(N,V),.012,1.), F=.02+.98*pow(1.-c,5.*exp(-2.69*sg))/(1.+22.7*pow(sg,1.5));
  vec3 R=reflect(-V,N); R.y=sqrt(R.y*R.y+.0012+var*.12)+sg*.5; R=normalize(R);
  vec3 refl=skyAt(R,clamp(sg*26.,0.,5.)+.5);
  vec3 Rs=(uInv*vec4(R,0.)).xyz;
  #if T>=2
  if(uMirOn>.5){
    vec4 q=uMirMat*vec4(vW.x,0.,vW.z,1.); vec2 uv=q.xy/q.w; vec2 f=-V.xz/max(length(V.xz),1e-3);
    float sf=dot(s,f), sr=dot(s,vec2(-f.y,f.x)); uv+=vec2(-sr*.30,sf*.62)*(.35+.65*V.y+.2);
    vec4 m=vec4(0.); float tw=0.; float sp=.008+sg*.34, jj=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
    for(int i=0;i<TAPS;i++){ float k=(float(i)+jj)/float(TAPS)-.5, w=exp(-k*k*5.); m+=texture2D(uMirror,uv+vec2((jj-.5)*sg*.03,k*sp))*w; tw+=w; }
    m/=tw; refl=refl*(1.-m.a)+m.rgb;
  } else
  #endif
  if(uGlow>.01){ vec4 m=ship(P,normalize(Rs),sg*1.4+.01); refl=refl*(1.-m.a)+m.rgb; }

  // Light scattered back out of the water, stronger through sunlit crests.
  float back=pow(max(dot(-V.xz,normalize(uSun.xz)),0.),3.);
  vec3 body=uDeep*(uAmb+uSunCol*max(uSun.y,0.)*.6)+uSss*uSunCol*(back*.7+.25)*smoothstep(.35,1.,crest+s.x*.5)*uAmp;
  body+=uFlash*.02;
  #if T>0
  body=mix(body,uSss*(uAmb+uSunCol*uSun.y)*1.6,clamp(foam*.55,0.,.6)*(1.-fm));
  #endif
  vec3 col=mix(body,refl,F);
  // Sun on facets: probability that the unresolved slopes mirror the sun into the eye.
  float shade=1.;
  #if T>0
  { vec3 Ls=(uInv*vec4(uSun,0.)).xyz; shade=1.-ship(P,normalize(Ls),.01).a; }
  #endif
  if(uDisk>.5){
    vec3 H=normalize(uSun+V); vec2 hs=-H.xz/H.y-s; float v2=var+.0007;
    float g=exp(-dot(hs,hs)/(2.*v2))/(6.2832*v2), fh=.02+.98*pow(1.-clamp(dot(H,V),0.,1.),5.);
    col+=uSunCol*min(fh*g/(4.*pow(H.y,4.)*max(V.y,.06)+.02)*.22,14.)*shade*smoothstep(-.02,.05,uSun.y);
  }
  vec3 fl=vec3(.82,.86,.88)*(uAmb*1.05+uSunCol*max(uSun.y,.12)*shade+uFlash*.5);
  if(uSpeed>=0.) fl+=vec3(1.,.6,.28)*.16*uPower*exp(-max(dh,0.)/7.)*step(abs(P.x),134.)*uGlow;
  col=mix(col,fl,clamp(fm,0.,1.)*.9);
  col+=uFlash*.12*F;
  // The last kilometres melt into the horizon.
  vec3 hz=skyAt(vec3(-V.x,.004,-V.z),0.); float haze=1.-exp(-pow(D/3300.,2.4)); haze=max(haze,smoothstep(3800.,5600.,D));
  col=mix(col,hz,haze);
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
