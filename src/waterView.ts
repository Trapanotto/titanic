// Deep water dispersion. Both the swim camera and the displaced grid use the same surface.
const spectrum = [
  [0.193, 0.135, 0.106, 1.31],
  [0.127, -0.18, 0.326, 1.91],
  [0.108, 0.43, 0.21, 2.17],
  [0.058, 0.31, -0.64, 2.64],
  [0.041, 0.798, 0.61, 3.14],
  [0.028, -1.31, 0.67, 3.81],
  [0.016, 1.12, 1.635, 4.41],
  [0.011, 2.05, -1.861, 5.21],
]
export function oceanY(x: number, z: number, t: number) {
  const run = 134.53 - x
  const edge = Math.abs(z) - run * 0.361 - 0.428
  const pressure =
    0.697 *
    Math.exp(-Math.abs(edge) * 1.095 - Math.abs(run - 6.7) * 0.062) *
    Math.max(0, Math.min(1, (run + 0.56) * 0.79))
  const crest = Math.abs(z) - 0.351 * run
  const diverging =
    0.086 *
    Math.sin(1.12 * crest) *
    Math.exp(-0.083 * Math.abs(crest + 4.52)) *
    Math.max(0, Math.min(1, (run - 13) / 43, (561 - run) / 221))
  return spectrum.reduce((h, [a, k, l, w], i) => {
    const p = x * k + z * l + w * t + i * 2.48
    return h + a * (Math.sin(p) - 0.093 * Math.cos(p * 2))
  }, pressure + diverging)
}
export const functions = `
uniform float night,haze,twilight;
uniform vec3 solar;
uniform sampler2D marine;
const vec3 eveningSun=vec3(-.71377,.06808,-.69708);
vec3 skyColor(vec3 d, float t){
 float h=clamp(d.y,0.,1.);
 float lon=atan(d.z,d.x)*.159154943+.4582;
 vec2 uv=vec2(lon+sin(.0025*t)*.011*h,.506+.493*asin(h)*.63662);
 // The brightest patch in horizon.hdr is at UV (.595, .766). Keep the
 // horizon fixed as the sun moves between the ship and local room axes.
 if(twilight<.5 && night<.5){
   float skyAngle=atan(h*1.094*length(solar.xz)/max(solar.y,.08),sqrt(max(0.,1.-h*h)));
   uv=vec2(.595+(atan(d.z,d.x)-atan(solar.z,solar.x))*.159154943,
           .506+.493*skyAngle*.63662);
 }
 // Use the short derivative across atan's wrap to avoid a blurred sky seam.
 vec2 dx=dFdx(uv),dy=dFdy(uv);
 dx.x-=floor(dx.x+.5);
 dy.x-=floor(dy.x+.5);
 vec3 image=textureGrad(marine,uv,dx,dy).rgb;
 vec3 result=vec3(0.);
 if(twilight>.5){
   float horizon=exp(-h*10.);
   float glow=pow(max(0.,dot(d,normalize(eveningSun))),13.);
   float l=dot(min(image,vec3(2.)),vec3(.3,.55,.15));
   float cloud=smoothstep(.32,1.15,l);
   vec3 blue=mix(vec3(.011,.025,.071),vec3(.058,.099,.215),cloud);
   vec3 ember=mix(vec3(.157,.156,.225),vec3(1.29,.378,.136),glow);
   vec3 reflectedLight=vec3(.526,.227,.12)*exp(-h*4.9)*glow*cloud;
   float separation=length(d-normalize(eveningSun));
   float corona=exp(-separation*18.);
   vec3 amber=vec3(1.,.48,.175);
   result=blue+ember*horizon*(1.-.56*cloud)+reflectedLight+amber*(.893*corona+.047*glow);
 }else{
   float radius=length(d-solar);
   float halo=exp(-radius*6.4);
   vec3 day=image*vec3(.99,1.04,1.09);
   day/=1.+.37*max(day-vec3(.34),vec3(0.));
   day*=mix(vec3(1.),vec3(1.24,.91,.53),sqrt(halo));
   day+=vec3(1.,.61,.22)*(halo*.62+2.8*exp(-radius*47.)+44.*(1.-smoothstep(.008,.011,radius)));
   float fog=exp(-h*14.);
   day=mix(day,vec3(.57,.702,.826),.51*fog);
   vec3 dusk=mix(vec3(.023,.046,.079),vec3(.0014,.003,.012),pow(h,.42));
   dusk+=min(image,vec3(1.))*.0028;
   result=mix(mix(day,dusk,night),mix(vec3(.54,.65,.74),vec3(.02,.04,.065),night),haze*.92);
 }
 return result;
}
`
const skyLibrary =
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
`
export const skyShader =
  skyLibrary +
  `
void main(){
 vec3 d=normalize(ray);
 vec3 c=skyColor(d,t);
 if(twilight>.5){
    float radius=length(d-normalize(eveningSun));
    float sun=1.-smoothstep(.0084,.0096,radius);
    c+=vec3(1.,.575,.25)*(sun*14.+exp(-radius*117.)*3.);
 }
 if(night>.5)c+=(1.-twilight*.885)*vec3(.82,.89,1.)*(stars(d,174.,.963)*1.78+stars(d,423.,.92)*.41)*smoothstep(.018,.37,d.y)*(1.-haze);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
const surface = `
void swell(inout vec4 point){
 slope=vec2(0.);
 float a=1.-.81*night+.58*twilight;
 float run=134.53-point.x;
 float offset=abs(point.z)-run*.361-.428;
 float pressure=.697*exp(-abs(offset)*1.095-abs(run-6.7)*.062)*clamp((run+.56)*.79,0.,1.)*wake;
 float crest=abs(point.z)-.351*run;
 float divergent=.086*exp(-.083*abs(crest+4.52))*clamp(min((run-13.)/43.,(561.-run)/221.),0.,1.)*wake;
 point.y+=a*(pressure+divergent*sin(1.12*crest));
 slope-=a*1.095*pressure*sign(offset)*vec2(.361,sign(point.z));
 ${spectrum
   .map(
     ([amp, k, l, w], i) => `{
 vec2 k=vec2(${k},${l});
 float phase=dot(k,point.xz)+time*${w}+${(i * 2.48).toFixed(2)};
 point.y+=a*${amp}*(sin(phase)-.093*cos(phase*2.));
 slope+=a*${amp}*k*(cos(phase)+.186*sin(phase*2.));}`,
   )
   .join('\n')}
}`
export const displacement = 'uniform float night,twilight,wake; varying vec2 slope;\n' + surface
export const shading = `
 vec2 p=worldPosition.xz;
 vec3 dir=normalize(eye-worldPosition.xyz);
 float dist=length(eye-worldPosition.xyz);
 // Independent wind streaks and cross swell. Texture gradients are filtered
 // before reflection to keep small capillary highlights stable at distance.
 vec2 flow=p+vec2(.93,-.32)*time;
 mat2 rot=mat2(.789,-.614,.614,.789);
 vec2 longWave=texture2D(normalSampler,rot*(p*.0028)+time*vec2(.0047,.0008)).rg-.5;
 vec2 wind=flow+longWave*2.58;
 vec2 noise=texture2D(normalSampler,wind*.0096).rg-.5;
 noise+=.67*(texture2D(normalSampler,rot*(p*.029+time*.021+noise*.022)).rg-.5);
 noise+=.47*(texture2D(normalSampler,p*.096-vec2(.05,.016)*time+longWave*.131).rg-.5);
 noise+=.31*(texture2D(normalSampler,rot*(p*.289-vec2(-.078,.062)*time)).rg-.5);
 noise+=(1.-smoothstep(6.,25.,dist))*.325*(texture2D(normalSampler,p*.666+vec2(.137,.068)*time).rg-.5);
 float run=134.53-p.x;
 float fore=min(65.,max(0.,run));
 float width=min(14.09,fore*(.375-.00221*fore));
 width*=max(0.,1.-pow(max(0.,(run-193.)/69.),2.441));
 float side=abs(p.y)-width;
 float aft=smoothstep(237.,271.,run);
 float bounded=smoothstep(-1.8,1.7,run)*(1.-smoothstep(265.,670.,run));
 float bow=smoothstep(-.92,1.632,run)*(1.-smoothstep(11.,62.,run));
 float shoulder=abs(p.y)-run*.353-.361;
 float spreading=abs(p.y)-.292*run-4.3;
 vec2 current=vec2(p.x+time*9.34,p.y-sign(p.y)*min(51.,max(0.,run))*.315);
 vec2 shear=texture2D(normalSampler,current*vec2(.009,.028)).rg-.5;
 vec2 ribbon=current+shear*3.51;
 vec4 eddy=texture2D(normalSampler,ribbon*vec2(.019,.06)+time*vec2(-.041,.021));
 float cells=(eddy.r+eddy.g-1.)*2.08;
 float churn=texture2D(normalSampler,rot*(ribbon*.168+time*.217)).a;
 float froth=texture2D(normalSampler,(ribbon+.076*noise)*.499+time*.566).a;
 float skirt=exp(-abs(side-.54+shear.x*4.41)*.508);
 float lead=exp(-abs(shoulder+shear.y*5.14+cells*.715)*.568);
 float wash=skirt*.792+bow*lead*.917;
 wash+=.51*exp(-abs(spreading+shear.y*7.1+cells*.84)*.267)*smoothstep(25.,62.,run)*(1.-smoothstep(65.,256.,run));
 float prop=abs(p.y)-6.39-.035*(run-249.);
 float bubbles=exp(-abs(prop+shear.y*7.9)*.192);
 wash=mix(wash, .292*exp(-abs(p.y)*.055)+.74*bubbles+.289*exp(-abs(p.y*.342+shear.y*5.72)),aft);
 float wakeMask=bounded*wake;
 float turbulence=min(1.,wash*wakeMask);
 vec2 gradient=slope+longWave*(.211-.137*night)+(.764-.482*night+.135*twilight)*noise*(1.+longWave.x*1.3);
 gradient+=turbulence*(shear*.618+noise*.421);
 float train=abs(p.y)-.351*run;
 float arms=wakeMask*smoothstep(13.,54.,run)*exp(-.083*abs(train+4.52));
 gradient+=cos(1.12*train+3.73*longWave.x)*.096*arms*vec2(.351,sign(p.y))*(1.-.81*night+.58*twilight);
 gradient*=1.-.89*smoothstep(235.,932.,dist);
 vec3 n=normalize(vec3(-gradient.x,1.,-gradient.y));
 vec3 r=reflect(-dir,n);
 float facing=clamp(dot(n,dir),.04,1.);
 float fresnel=.021+.926*pow(1.-facing,4.9);
 vec3 reflected=skyColor(vec3(r.x,abs(r.y),r.z),time);
 #ifndef CABIN
 if(hullReflection>.5){
 vec2 uv=mirrorCoord.xy/mirrorCoord.w;
 vec2 bend=n.xz*(.117+min(.132,1.34/max(.5,dist)));
 vec2 warped=uv+bend;
 vec2 border=min(warped,1.-warped);
 float valid=smoothstep(.0,.058,min(border.x,border.y));
 vec3 planar=texture2D(mirrorSampler,clamp(warped,.001,.999)).rgb;
 float ship=1.-smoothstep(18.,109.,abs(p.y)-max(0.,.05*(135.-p.x)));
 ship*=1.-smoothstep(125.,190.,abs(p.x));
 float under=clamp((.038-r.y)*3.,0.,.75);
 reflected=mix(reflected,min(vec3(8.),planar),valid*ship*(.863-.45*under));
 }
 #endif
 float scatter=clamp(.42+worldPosition.y*.947+gradient.y*.821+longWave.y*.871,0.,1.);
 vec3 deep=mix(vec3(.0016,.017,.039),vec3(.012,.112,.154),scatter);
 deep+=vec3(.014,.109,.126)*turbulence;
 deep*=1.-.936*night+.213*twilight;
 vec3 outgoingLight=mix(deep,reflected,fresnel);
 // Two scale highlights model a narrow solar image and its softer lobe.
 vec3 sun=mix(normalize(sunDirection),normalize(eveningSun),twilight);
 float cosine=max(0.,dot(r,sun));
 float glitter=pow(cosine,1128.)*6.9+pow(cosine,139.)*.419;
 float sunset=pow(cosine,1974.)*5.9+pow(cosine,242.)*.579;
 outgoingLight+=(sunColor*glitter*(1.-night)+vec3(.98,.43,.157)*twilight*sunset)*(1.-haze)*(1.-.739*turbulence);
 float speckle=(churn-.36)*.577+(froth-.36)*.518;
 float streak=wash+cells*.357+shear.y*.544+speckle;
 streak*=mix(.351,1.,smoothstep(.025,.345,wash));
 float foam=wakeMask*(smoothstep(.414,1.19,streak)+.132*smoothstep(.276,.71,streak));
 float crest=smoothstep(.46,.72,worldPosition.y+noise.x*.447+speckle*.324);
 foam+=crest*.424;
 vec3 ice=mix(vec3(.312,.582,.645),vec3(.922,.975,.981),smoothstep(.418,1.252,streak+speckle*.631));
 vec3 foamLight=mix(vec3(.97,1.,1.),vec3(.057,.079,.114),night)+twilight*vec3(.419,.315,.319);
 outgoingLight=mix(outgoingLight,ice*foamLight,clamp(foam,0.,.95));
 float edge=smoothstep(254.,1750.,dist);
 outgoingLight=mix(outgoingLight,skyColor(normalize(vec3(-dir.x,.0,-dir.z)),time)*.965,edge);
`

// A cabin looks through a very small part of the horizon. Intersect its eye
// ray with the sea, then use the same dispersion, normals, foam and sky as
// outdoors without a second render of the hull for every porthole.
export const windowShader =
  skyLibrary +
  `
#define CABIN
uniform sampler2D normalSampler;
uniform float heightOffset;
#define time t
vec2 slope;
const float wake=1.;
#define sunDirection solar
const vec3 sunColor=vec3(1.,.8,.54);
` +
  surface +
  `
void main(){
 vec3 viewRay=normalize(ray);
 vec3 eye=cameraPosition+vec3(0.,heightOffset,0.);
 vec3 c=skyColor(viewRay,time);
 if(night>.5)c+=(1.-twilight*.885)*vec3(.82,.89,1.)*(stars(viewRay,174.,.963)*1.78+stars(viewRay,423.,.92)*.41)*smoothstep(.018,.37,viewRay.y)*(1.-haze);
 if(viewRay.y<-.0001){
   vec4 worldPosition=vec4(eye+viewRay*(max(.3,eye.y)/-viewRay.y),1.);
   swell(worldPosition);
   ` +
  shading +
  `
   c=outgoingLight;
 }
 gl_FragColor=vec4(c*mix(1.26,1.,night),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
