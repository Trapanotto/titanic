/** GLSL of the post chain. All passes draw one triangle. */
export const FS_V = 'varying vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }'

/** Dual-filter style 13 tap downsample (Jimenez). FIRST weighs down single hot pixels. */
export const DOWN = /* glsl */ `varying vec2 vUv; uniform sampler2D tex; uniform vec2 px; uniform float first;
vec3 t(float x,float y){ return min(texture2D(tex,vUv+vec2(x,y)*px).rgb,vec3(14.)); }
float w(vec3 c){ return first>.5?1./(1.+max(c.r,max(c.g,c.b))):1.; }
void main(){ vec3 a=t(-2.,2.),b=t(0.,2.),c=t(2.,2.),d=t(-2.,0.),e=t(0.,0.),f=t(2.,0.),g=t(-2.,-2.),h=t(0.,-2.),i=t(2.,-2.),j=t(-1.,1.),k=t(1.,1.),l=t(-1.,-1.),m=t(1.,-1.);
  vec3 q0=(j+k+l+m)*.25,q1=(a+b+d+e)*.25,q2=(b+c+e+f)*.25,q3=(d+e+g+h)*.25,q4=(e+f+h+i)*.25;
  float w0=.5*w(q0),w1=.125*w(q1),w2=.125*w(q2),w3=.125*w(q3),w4=.125*w(q4);
  gl_FragColor=vec4(max((q0*w0+q1*w1+q2*w2+q3*w3+q4*w4)/(w0+w1+w2+w3+w4),0.),1.); }`
export const UP = /* glsl */ `varying vec2 vUv; uniform sampler2D tex; uniform vec2 px; uniform float gain;
vec3 t(float x,float y){ return texture2D(tex,vUv+vec2(x,y)*px).rgb; }
void main(){ gl_FragColor=vec4((t(0.,0.)*4.+(t(-1.,0.)+t(1.,0.)+t(0.,1.)+t(0.,-1.))*2.+t(-1.,1.)+t(1.,1.)+t(-1.,-1.)+t(1.,-1.))/16.*gain,1.); }`

/** Horizon-based occlusion in half resolution; normals are rebuilt from depth. g = view depth for the blur. */
export const AO = /* glsl */ `varying vec2 vUv; uniform sampler2D depth; uniform vec2 px; uniform vec4 pr; uniform vec2 zz; uniform float rad;
float vz(vec2 u){ float d=texture2D(depth,u).r; return zz.x*zz.y/(zz.y-d*(zz.y-zz.x)); }
// Position and depth must come from the same texel, or flat ceilings show stripes.
vec3 vp(vec2 u){ vec2 S=vec2(textureSize(depth,0)); u=(floor(u*S)+.5)/S; float z=vz(u); return vec3((u*2.-1.)*pr.xy*z,-z); }
void main(){ vec3 p=vp(vUv); float z=-p.z; if(z>110.){ gl_FragColor=vec4(1.,min(z,6e4),0.,1.); return; }
  vec3 r=vp(vUv+vec2(px.x,0.))-p,l=p-vp(vUv-vec2(px.x,0.)),t=vp(vUv+vec2(0.,px.y))-p,b=p-vp(vUv-vec2(0.,px.y));
  vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
  float R=rad*(1.+z*.03), sr=min(R/(z*pr.y*2.),.22);
  float ign=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), i2=fract(ign*7.13+.37), occ=0., bias=.12+z*.002;
  if(sr<px.y*1.5){ gl_FragColor=vec4(1.,z,0.,1.); return; }
  for(int i=0;i<6;i++){ float a=(float(i)+ign)*1.0471976; vec2 d=vec2(cos(a)*pr.y/pr.x,sin(a))*sr; float top=bias;
    for(int j=0;j<4;j++){ float s=(float(j)+.35+i2*.65)*.25; vec3 v=vp(vUv+d*s*s)-p; float q=dot(v,v), c=dot(v,n)*inversesqrt(q+1e-6); top=max(top,c*(1.-clamp(q/(R*R),0.,1.))); }
    occ+=top-bias; }
  occ*=1.-smoothstep(45.,105.,z); // depth is too coarse further out
  gl_FragColor=vec4(clamp(1.-occ/6.*1.55,0.,1.),z,0.,1.); }`
export const BLUR = /* glsl */ `varying vec2 vUv; uniform sampler2D tex; uniform vec2 px;
void main(){ vec2 c=texture2D(tex,vUv).rg; float s=0.,w=0.; for(int i=-3;i<=3;i++){ vec2 q=texture2D(tex,vUv+px*float(i)).rg; float k=exp(-float(i*i)*.12)*max(0.,1.-abs(q.g-c.g)/(.05+c.g*.02)); s+=q.r*k; w+=k; } gl_FragColor=vec4(s/max(w,1e-4),c.g,0.,1.); }`

const GRADE = /* glsl */ `uniform vec3 lift,gain; uniform vec4 look; // saturation, contrast, vignette, grain
uniform float seed;
vec3 grade(vec3 c,vec2 uv){
  float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,look.x); c=mix(c,c*c*(3.-2.*c),look.y);
  c=c*gain+lift*(1.-c)*(1.-c); vec2 v=(uv-.5)*vec2(1.05,.95); c*=1.-look.z*smoothstep(.12,.62,dot(v,v)*1.7);
  vec3 q=fract(vec3(gl_FragCoord.xyx+seed)*.1031); q+=dot(q,q.yzx+33.33); float g=fract((q.x+q.y)*q.z)-.5; return c+g*(look.w*(1.-.6*l)+.004); }`

export const FINAL = /* glsl */ `varying vec2 vUv; uniform sampler2D tex,bloom,ao; uniform float amount,useAo; uniform vec4 ray; uniform vec2 px;
#include <tonemapping_pars_fragment>
${GRADE}
void main(){ vec3 c=texture2D(tex,vUv).rgb;
  if(useAo>.5){
    // Bright surfaces keep their light: occlusion acts mainly on ambient.
    float a=texture2D(ao,vUv).r, l=dot(c,vec3(.33)); c*=mix(a,1.,.55*smoothstep(.45,1.6,l));
  }
  vec3 b=texture2D(bloom,vUv).rgb; c=mix(c,b,amount);
  #ifdef RAYS
  if(ray.z>.001){ vec2 d=(ray.xy-vUv)/14.; vec2 u=vUv+d*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))); vec3 s=vec3(0.); float w=1.;
    for(int i=0;i<14;i++){ s+=max(texture2D(bloom,u).rgb-ray.w,0.)*w; w*=.93; u+=d; } c+=s*ray.z/14.; }
  #endif
  c=ACESFilmicToneMapping(max(c,0.));
  c=mix(c*12.92,1.055*pow(c,vec3(.41667))-.055,step(.0031308,c));
  gl_FragColor=vec4(grade(c,vUv),1.); }`
/** Balanced: the picture is already tone mapped, only smoothing and grade remain. */
export const COPY = /* glsl */ `varying vec2 vUv; uniform sampler2D tex;
${GRADE}
void main(){ gl_FragColor=vec4(grade(texture2D(tex,vUv).rgb,vUv),1.); }`
