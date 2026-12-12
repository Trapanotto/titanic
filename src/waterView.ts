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
export const functions = `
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
 if(night>.5)c+=vec3(.82,.89,1.)*(stars(d,174.,.963)*1.78+stars(d,423.,.92)*.41)*smoothstep(.018,.37,d.y)*(1.-haze);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
const surface = `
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
export const displacement = 'uniform float night; varying vec2 slope;\n' + surface
export const shading = `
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
 vec3 reflected=skyColor(vec3(r.x,abs(r.y),r.z),time);
 #ifndef CABIN
 vec2 uv=mirrorCoord.xy/mirrorCoord.w;
 vec2 bend=n.xz*(.107+min(.163,1.9/dist));
 vec3 planar=texture2D(mirrorSampler,clamp(uv+bend,.001,.999)).rgb;
 float ship=1.-smoothstep(14.,82.,abs(p.y)-max(0.,.05*(135.-p.x)));
 ship*=1.-smoothstep(125.,190.,abs(p.x));
 float under=clamp((.038-r.y)*3.,0.,.75);
 reflected=mix(reflected,min(vec3(7.),planar),ship*(.82-.45*under));
 #endif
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
const vec3 sunDirection=vec3(.441,.742,.507);
const vec3 sunColor=vec3(1.);
` +
  surface +
  `
void main(){
 vec3 viewRay=normalize(ray);
 vec3 eye=cameraPosition+vec3(0.,heightOffset,0.);
 vec3 c=skyColor(viewRay,time);
 if(night>.5)c+=vec3(.82,.89,1.)*(stars(viewRay,174.,.963)*1.78+stars(viewRay,423.,.92)*.41)*smoothstep(.018,.37,viewRay.y)*(1.-haze);
 if(viewRay.y<-.0001){
   vec4 worldPosition=vec4(eye+viewRay*(max(.3,eye.y)/-viewRay.y),1.);
   swell(worldPosition);
   ` +
  shading +
  `
   c=outgoingLight;
 }
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
