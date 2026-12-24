// Inverse trim at the waterline of each half. A full fluid simulation
// would be inappropriate here. The whitewater follows the moving ship
// rather than a fixed point in the world, even when the film is rewound.
export const floodFunctions = `
// The foam a hull leaves behind outlives the moment. Poses of the last few
// seconds show where it has been.
uniform vec4 bowPose[5],sternPose[5];
uniform float flood,pale;
// The list turns about the line of the sea, so it also shifts a deep hull sideways.
vec2 unlist(float z,vec4 pose){
  float c=cos(pose.z), s=sin(pose.z);
  return vec2(-pose.x*c+z*s,pose.x*s+z*c);
}
// Half the breadth of the shell. Aft it tapers to the sternpost below, and to
// the overhang of the counter above, see beam.ts.
float shellWidth(float x,float h){
  float w=14.08;
  if(x>48.) w=max(.01,14.08-.01*(x-48.)-.00166*pow(x-48.,2.));
  if(x<-52.){
    float up=clamp((h+10.)/19.,0.,1.);
    float end=h<-1.7 ? -114. : -117.-17.*clamp((h+1.7)/12.,0.,1.);
    float d=clamp((x-end)/mix(62.,14.,up),0.,1.);
    if(x<=end) return -4.;
    w=min(max(.01,14.08-.0019*pow(max(0.,-58.-x),2.)),14.08*pow(1.-(1.-d)*(1.-d),mix(2.1,.2,up)));
  }
  return w*(1.-.64*smoothstep(8.,10.3,-h));
}
float contactBand(vec2 p,vec4 pose,float part,float spread){
  float a=pose.y, c=cos(a), s=sin(a);
  vec2 roll=unlist(p.y,pose);
  float wx=p.x+18.-pose.w, wy=roll.x;
  p.y=roll.y;
  float dx=c*wx+s*wy;
  float h=-s*wx+c*wy;
  float localX=dx-18.;
  float w=shellWidth(localX,h);
  if(w<-3.) return 0.;
  float reach=smoothstep(-6.,-1.,part*dx)*(1.-smoothstep(134.,139.,abs(localX)));
  float sides=exp(-.62/spread*abs(abs(p.y)-w-.5*(spread-1.)));
  float deck=abs(localX)>76.?12.2:18.44;
  float crest=exp(-.72/spread*abs(h-deck))*(1.-smoothstep(w,w+3.,abs(p.y)));
  float heel=exp(-.51/spread*abs(h+9.2))*(1.-smoothstep(1.,w+3.,abs(p.y)));
  float level=smoothstep(-12.,-8.,h)*(1.-smoothstep(deck+1.,deck+6.,h));
  return reach*(.96*crest+.74*heel+level*sides*.72);
}
// Metres from the line in which the skin of a half cuts the water, negative inside.
float cutLine(vec2 p,vec4 pose,float part){
  float c=cos(pose.y), s=sin(pose.y);
  vec2 roll=unlist(p.y,pose);
  float wx=p.x+18.-pose.w, wy=roll.x;
  p.y=roll.y;
  float dx=c*wx+s*wy, h=-s*wx+c*wy, x=dx-18.;
  if(part*dx<-3.||abs(x)>136.) return 99.;
  float w=shellWidth(x,h);
  float steep=max(.3,abs(s)), deck=abs(x)>76. ? 12.2 : 18.44;
  return max(abs(p.y)-w,max((h-deck)/steep,(-h-9.8)/steep));
}
// How far each point of the sea lies from the foot of the berg.
uniform sampler2D iceFoot;
uniform vec3 iceAt;
// Where the stern goes down, and how much swell it sends out.
uniform vec3 swell;
float rings(vec2 p,vec2 center,float start,float t){
  float d=length(p-center), turn=atan(p.y-center.y,p.x-center.x), sum=0.;
  for(int i=0;i<3;i++){
    float age=t-start-float(i)*.62;
    if(age<0.) continue;
    float front=age*(7.2-float(i))+1.1*sin(turn*3.+float(i)*2.)+.6*sin(turn*7.);
    sum+=exp(-abs(d-front)*(.75-.1*float(i)))*(1.-smoothstep(1.6,3.4,age))*smoothstep(0.,.2,age);
  }
  return sum*1.15;
}
float impact(vec2 p,vec2 center,float start,float speed,float life,float t){
  float age=t-start;
  float dist=length(p-center);
  float arc=abs(dist-max(0.,age)*speed);
  // A ragged patch churned white throughout, with only a faint leading edge.
  float lobes=.78+.3*sin(atan(p.y-center.y,p.x-center.x)*3.+start)+.16*sin(atan(p.y-center.y,p.x-center.x)*7.-start*2.);
  float inside=1.-smoothstep(.35,1.05,dist/(3.+max(0.,age)*speed*.8*lobes));
  return (.26*exp(-.47*arc)+.82*inside*mix(1.,.55,smoothstep(0.,life,age)))*smoothstep(0.,.3,age)*(1.-smoothstep(life*.38,life,age));
}
`
export const floodShader = `
 if(iceAt.z>.5){
   vec2 q=(p-iceAt.xy-vec2(-45.,-8.))/vec2(82.,56.);
   vec2 rim=min(q,1.-q);
   if(min(rim.x,rim.y)>0.){
     float off=(texture2D(iceFoot,q).r-.5)*16.+noise.x*2.2;
     // The swell runs up the ice and drains back, sooner here and later there.
     float run=.32*sin(time*1.15+p.x*.31+p.y*.43)+.2*sin(time*.83-p.x*.17+p.y*.7);
     float edge=smoothstep(0.,.06,min(rim.x,rim.y));
     // The drowned shelf shows through the first metres of water.
     outgoingLight+=vec3(.006,.034,.046)*exp(-max(0.,off)*.42)*(.7+1.4*longWave.x)*edge;
     float lace=.55*texture2D(normalSampler,p*.083+noise*.35+time*vec2(.004,-.003)).a
               +.45*texture2D(normalSampler,rot*p*.27-time*vec2(.012,.006)).a;
     float band=1.15*exp(-abs(off-.35-run)*1.5)+.5*exp(-max(0.,off)*.38)*smoothstep(.35,.7,texture2D(normalSampler,p*.021+.4).a);
     float white=smoothstep(.8-.62*band,1.1-.6*band,lace)*smoothstep(.06,.35,band)*edge;
     outgoingLight=mix(outgoingLight,vec3(.15,.19,.225)*(.5+.75*lace),white*.8);
   }
 }
 if(swell.z>.001){
   vec2 q=p-swell.xy+noise*2.4;
   float d=max(0.,length(q*vec2(.72,1.))-9.), run=d*.62-time*2.5;
   outgoingLight*=1.+swell.z*(.55*sin(run)+.25*sin(run*2.3+1.))*exp(-d*.035)*smoothstep(0.,4.,d);
 }
 if(flood>.001){
   vec2 washUV=p+noise*4.6+longWave*17.;
   float band=0.;
   for(int k=0;k<5;k++){
     float past=float(k)*.25, spread=1.+2.2*past;
     band=max(band,(contactBand(washUV,bowPose[k],1.,spread)+contactBand(washUV,sternPose[k],-1.,spread))*(1.-.72*past));
   }
   band*=.35+.65*smoothstep(35.,49.,time);
   band+=impact(washUV,vec2(41.,-19.),50.2,4.7,4.5,time);
   band+=impact(washUV,vec2(24.,16.),52.8,4.5,4.5,time);
   band+=impact(washUV,vec2(-19.,0.),55.7,5.3,6.,time);
   band+=impact(washUV,vec2(-5.,-17.),56.8,4.6,4.8,time);
   band+=impact(washUV,vec2(-9.,-15.),58.9,2.4,5.,time)*.9;
   band+=impact(washUV,vec2(-32.,16.),59.85,4.,4.,time);
   band+=impact(washUV,vec2(-16.,0.),59.9,4.6,5.,time)*.8;
   band+=impact(washUV,vec2(-44.,-15.),72.6,4.,11.,time)*.95;
   // The sea shuts over the stern: one ring after the other runs out.
   band+=rings(washUV,vec2(-44.,-15.),73.3,time)+.8*rings(washUV,vec2(-1.,-17.),57.,time);
   // Broken water all round the rising stern.
   band+=1.25*swell.z*exp(-.16*max(0.,length((washUV-swell.xy)*vec2(.72,1.))-9.));
   // Seen at two scales, so that no pattern repeats: whole areas have already
   // thinned while others are still boiling.
   vec2 warp=p+noise*7.+longWave*23.;
   float patches=texture2D(normalSampler,warp*.0113+vec2(.31,.17)).a*.6+texture2D(normalSampler,rot*warp*.0237-time*vec2(.002,.0015)).a*.4;
   band*=.52+.86*smoothstep(.22,.72,patches);
   // Fresh whitewater is dense. As it ages it opens into a net of bubbles
   // over water still milky with trapped air.
   vec2 drift=p+noise*2.1;
   float net=.56*texture2D(normalSampler,drift*.052+time*vec2(.006,-.004)).a
            +.44*texture2D(normalSampler,rot*drift*.171-time*vec2(.011,.007)).a;
   float body=clamp(band+cells*.16+noise.y*.9,0.,1.5);
   float foamCover=smoothstep(.70-.60*body,1.08-.62*body,net)*smoothstep(.04,.3,body)*flood;
   outgoingLight+=vec3(.006,.021,.026)*min(1.,body)*flood;
   // Bubbles and small heaps within the white. Where the layer is thin the dark
   // water looks through between them, and the rims are bitten into.
   float fine=.52*texture2D(normalSampler,drift*.39+time*vec2(.013,-.008)).a
             +.48*texture2D(normalSampler,rot*p*1.07-time*vec2(.019,.013)).a;
   float heap=.6*texture2D(normalSampler,rot*drift*.118+vec2(.37,.62)-time*vec2(.004,.002)).a
             +.4*texture2D(normalSampler,drift*.223+vec2(.11,.29)).a;
   // Heaps of foam stand a hand high: lit on the side of the key, dark behind.
   vec2 lit=drift-normalize(vec2(.9,-.35))*.85;
   float behind=.6*texture2D(normalSampler,rot*lit*.118+vec2(.37,.62)-time*vec2(.004,.002)).a
             +.4*texture2D(normalSampler,lit*.223+vec2(.11,.29)).a;
   float relief=clamp(1.+3.4*(heap-behind),.38,1.7);
   float thick=clamp((net-.70+.60*body)*2.1,0.,1.);
   foamCover*=smoothstep(-.1,.42,fine+thick*.75-.22);
   outgoingLight=mix(outgoingLight,vec3(.17,.205,.232)*(.1+.2*net+.5*fine+1.25*heap)*mix(.45,1.12,thick)*relief*clamp(1.+1.6*noise.y+1.1*noise.x,.55,1.5),foamCover*.92);
   // A narrow, restless seam of froth where steel and water touch.
   float skin=min(cutLine(p+noise*1.3,bowPose[0],1.),cutLine(p+noise*1.3,sternPose[0],-1.));
   if(skin<9.){
     float lick=.35*sin(time*1.9+p.x*.6+p.y*.8)+.25*sin(time*2.7-p.x*.9);
     float close=exp(-abs(skin-.6-lick)*1.05)+.5*exp(-max(0.,skin)*.24);
     float bead=.5*texture2D(normalSampler,p*.12+time*vec2(.016,.011)).a+.5*texture2D(normalSampler,rot*p*.37-time*vec2(.023,.014)).a;
     float seam=smoothstep(.76-.6*close,1.04-.6*close,bead)*smoothstep(.05,.4,close)*smoothstep(.3,1.,flood);
     outgoingLight=mix(outgoingLight,vec3(.17,.205,.232)*(.5+.8*bead),seam*.88);
   }
 }
`
