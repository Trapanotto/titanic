// Inverse trim at the waterline of each half. A full fluid simulation
// would be inappropriate here. The whitewater follows the moving ship
// rather than a fixed point in the world, even when the film is rewound.
export const floodFunctions = `
uniform vec4 bowPose,sternPose;
uniform float flood;
float contactBand(vec2 p,vec4 pose,float part){
  float a=pose.y, c=cos(a), s=sin(a);
  float wx=p.x+18.-pose.w, wy=-pose.x-sin(pose.z)*p.y;
  float dx=c*wx+s*wy;
  float h=-s*wx+c*wy;
  float localX=dx-18.;
  float w=14.08;
  if(localX>48.)w=max(.01,14.08-.01*(localX-48.)-.00166*pow(localX-48.,2.));
  if(localX< -58.)w=max(.01,14.08-.0019*pow(-58.-localX,2.));
  w*=1.-.64*smoothstep(8.,10.3,-h);
  float reach=smoothstep(-6.,-1.,part*dx)*(1.-smoothstep(134.,139.,abs(localX)));
  float sides=exp(-.58*abs(abs(p.y)-w));
  float deck=abs(localX)>76.?12.2:18.44;
  float crest=exp(-.72*abs(h-deck))*(1.-smoothstep(w,w+3.,abs(p.y)));
  float heel=exp(-.51*abs(h+9.2))*(1.-smoothstep(1.,w+3.,abs(p.y)));
  float level=smoothstep(-12.,-8.,h)*(1.-smoothstep(deck+1.,deck+6.,h));
  return reach*(.96*crest+.74*heel+level*sides*.72);
}
float impact(vec2 p,vec2 center,float start,float speed,float life,float t){
  float age=t-start;
  float dist=length(p-center);
  float arc=abs(dist-max(0.,age)*speed);
  return (exp(-.47*arc)+.63*exp(-.061*dist))*smoothstep(0.,.3,age)*(1.-smoothstep(life*.38,life,age));
}
`
export const floodShader = `
 if(flood>.001){
   vec2 washUV=p+noise*3.9;
   float band=contactBand(washUV,bowPose,1.)+contactBand(washUV,sternPose,-1.);
   band*=.23+.77*smoothstep(38.,56.,time);
   band+=impact(washUV,vec2(44.,-17.),51.6,4.7,4.5,time);
   band+=impact(washUV,vec2(24.,16.),54.52,4.5,4.5,time);
   band+=impact(washUV,vec2(-19.,0.),56.7,5.3,6.,time);
   band+=impact(washUV,vec2(-3.,-16.),57.39,4.2,4.5,time);
   band+=impact(washUV,vec2(-32.,16.),58.71,4.,4.,time);
   band+=impact(washUV,vec2(-60.,-1.),67.48,4.22,6.8,time);
   float bubbles=texture2D(normalSampler,flow*.038-time*.018).b;
   float flicker=clamp(.59+cells*.61+noise.y*2.18+noise.x*1.23+(bubbles-.95)*1.36,.04,1.);
   float coverage=smoothstep(.017,1.27,band*flicker)*flood;
   outgoingLight=mix(outgoingLight,vec3(.109,.181,.233),coverage*.86);
 }
`
