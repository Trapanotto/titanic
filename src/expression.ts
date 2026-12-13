import * as T from 'three'
import { cast } from './cast.ts'
import { faceDetails } from './faceDetails.ts'
import { costumes, clamp } from './craft.ts'

// Atlas coordinates in pixels. These are measured separately for both eyes
// of each portrait. The eyelids move with the face, the iris follows the gaze.
const pupils = [
  [
    [183, 201],
    [338, 201],
  ],
  [
    [702, 213],
    [855, 213],
  ],
  [
    [1215, 210],
    [1364, 210],
  ],
  [
    [190, 702],
    [351, 702],
  ],
  [
    [696, 690],
    [867, 690],
  ],
  [
    [1208, 695],
    [1368, 695],
  ],
]
const eyePairs = [
  [246, 7],
  [161, 163],
  [160, 144],
  [159, 145],
  [158, 153],
  [157, 154],
  [173, 155],
  [398, 382],
  [384, 381],
  [385, 380],
  [386, 374],
  [387, 373],
  [388, 390],
  [466, 249],
]
const lips = [
  [191, 95],
  [80, 88],
  [81, 178],
  [82, 87],
  [13, 14],
  [312, 317],
  [311, 402],
  [310, 318],
  [415, 324],
]
const skins = new Map<number, T.MeshStandardMaterial>()
// Portrait swatches behind the cheekbones, registered separately on the
// two sides to avoid dragging a few pixels of sideburn across the nape.
const sideSkin = [
  [145, 376, 275],
  [670, 888, 279],
  [1175, 1404, 277],
  [158, 390, 781],
  [663, 889, 772],
  [1178, 1407, 773],
]
export function complexion(identity: number) {
  if (skins.has(identity)) return skins.get(identity)!
  const m = cast[identity]
  const surface = new T.MeshStandardMaterial({
    map: costumes[2],
    roughness: 0.625,
    side: T.DoubleSide,
  })
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.undertone = {
      value: new T.Color(m.complexion ?? 0xfff9f4),
    }
    shader.uniforms.irisTone = {
      value: m.iris ? new T.Color(m.iris) : new T.Color(0),
    }
    shader.uniforms.browTone = {
      value: new T.Color(m.hair).lerp(new T.Color(0x372421), m.face === 5 ? 0.43 : 0.48),
    }
    shader.uniforms.sideSkin = { value: new T.Vector3(...sideSkin[m.face]) }
    shader.uniforms.colourAtCheek = {
      value: new T.Vector3(
        m.face === 1 ? 0.072 + 0.076 * Math.sin(identity * 9.53) : 0.04,
        identity === 11 ? 0.41 : 0,
        m.face === 1 ? 0.08 + 0.28 * Math.cos(identity * 2.174) : -0.04,
      ),
    }
    shader.vertexShader =
      'attribute vec4 socket; attribute vec3 secondary; varying vec3 patchUV; varying vec4 vSocket; varying vec4 gaze; varying vec3 anatomy;\n' +
      shader.vertexShader.replace(
        '#include <morphtarget_vertex>',
        `
   #include <morphtarget_vertex>
   anatomy=transformed*1000.;
   vSocket=socket;
   patchUV=secondary;
   gaze=vec4(morphTargetInfluences[3],morphTargetInfluences[4],morphTargetInfluences[0],morphTargetInfluences[5]);`,
      )
    shader.fragmentShader =
      'uniform mat3 normalMatrix; uniform vec3 irisTone,undertone,colourAtCheek,browTone,sideSkin; varying vec3 patchUV; varying vec4 vSocket; varying vec4 gaze; varying vec3 anatomy;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
  vec3 skin=texture2D(map,vMapUv,-.38).rgb;
  if(patchUV.z>.002)skin=mix(skin,texture2D(map,patchUV.xy).rgb,patchUV.z);
  float side=(1.-smoothstep(34.,61.,anatomy.z))*smoothstep(24.,57.,abs(anatomy.x))*smoothstep(35.,76.,anatomy.y);
  if(side>.002) {
    float x=anatomy.x<0. ? sideSkin.x : sideSkin.y;
    // Two mirrored skin swatches cross at different angles. The
    // constant scale avoids stretching across the side of the head.
    vec2 p=anatomy.zy-vec2(0.,104.);
    vec2 u=mat2(.941,.338,-.338,.941)*p;
    vec2 v=mat2(.678,-.736,.736,.678)*p+vec2(17.,21.);
    vec2 swatch=vec2(x,1024.-sideSkin.z);
    vec2 size=vec2(1536.,1024.);
    vec2 first=(4.*abs(fract(u/62.+.25)-.5)-1.)*vec2(31.,32.);
    vec2 second=(4.*abs(fract(v/47.+.25)-.5)-1.)*vec2(27.,24.);
    vec3 tissue=mix(texture2D(map,(swatch+first)/size).rgb,texture2D(map,(swatch+second)/size).rgb,.43);
    float ear=length((anatomy.zy-vec2(9.,99.))/vec2(23.,38.));
    float shadow=.49+.51*smoothstep(.69,1.34,ear);
    skin=mix(skin,tissue*shadow,.975*side);
  }
  skin*=undertone;
  float tissue=smoothstep(.033,.18,skin.r);
  skin+=vec3(.018,.008,.006)*tissue;
  float cornea=0.;
  vec2 lensNormal=vec2(0.);
  vec2 face=vec2(abs(anatomy.x),anatomy.y);
  vec2 cheekDelta=(face-vec2(38.,101.))/vec2(22.,16.);
  vec2 lipDelta=(face-vec2(0.,57.))/vec2(22.,10.);
  float cheek=exp(-dot(cheekDelta,cheekDelta))*smoothstep(40.,61.,anatomy.z);
  float vermilion=exp(-dot(lipDelta,lipDelta))*smoothstep(73.,86.,anatomy.z);
  skin*=vec3(1.)+vec3(1.,-.55,-.4)*(colourAtCheek.x*cheek+colourAtCheek.z*vermilion);
  skin+=vec3(.055,.020,.017)*vermilion*max(0.,-vSocket.z);
  if(colourAtCheek.y>.01 && anatomy.z>44.){
    vec2 temple=face-vec2(45.,127.);
    float crinkle=sin(temple.y*1.4+temple.x*.41+.021*temple.y*temple.x);
    float falloff=smoothstep(0.,6.,temple.x)*(1.-smoothstep(8.,19.,length(temple)));
    skin*=1.+colourAtCheek.y*falloff*crinkle*smoothstep(.15,.94,abs(crinkle));
  }
  // Contact shadow beneath the jaw and at the hairline. Keep warmth
  // in areas which receive mainly skylight.
  float temple=face.y+.0052*face.x*face.x+1.86*cos(.172*anatomy.x+.51)+.62*sin(.78*anatomy.x-.2);
  float roots=smoothstep(159.,185.,temple)*smoothstep(91.,130.,face.y);
  skin*=mix(vec3(1.),vec3(.55,.433,.35),roots);
  skin*=.73+.27*smoothstep(10.,37.,face.y);
  float texel=max(length(dFdx(anatomy)),length(dFdy(anatomy)))*2.43;
  // Take the microrelief from the registered albedo. Attenuate its
  // derivatives continuously before the pore detail becomes subpixel.
  float height=dot(skin,vec3(.34,.54,.12));
  vec2 pores=clamp(vec2(dFdx(height),dFdy(height))/max(.096,height),-.32,.32);
  float epidermis=(1.-smoothstep(.89,2.61,texel))*(1.-smoothstep(.18,.87,abs(vSocket.z)));
  vec2 groove=(face-vec2(36.,122.))/vec2(22.,15.);
  float lidShadow=exp(-dot(groove,groove))*smoothstep(52.,68.,anatomy.z);
  skin*=1.+.066*lidShadow;
  if(vSocket.z>1.5){
    skin=browTone*vSocket.w;
  }else if(vSocket.z>.998){
    vec2 size=vec2(1536.,1024.);
    // Work in object space so the eye stays circular as the lids close.
    float axis=vSocket.w-.46*sign(vSocket.w);
    vec2 xy=(anatomy.xy-vec2(axis,128.14))*2.43;
    vec2 pupil=xy-gaze.xy*vec2(10.2,7.8);
    float r=length(pupil);
    vec2 rim=patchUV.z<-.5 ? patchUV.xy : vec2(.5,.5-xy.y/25.);
    vec3 globe=mix(vec3(.333,.303,.293),vec3(.218,.109,.098),smoothstep(11.,33.,abs(xy.x)));
    // Retain the photographed tear ducts and capillaries at the
    // corners, stopping short of the iris in the source photograph.
    float outer=smoothstep(17.4,24.8,abs((vMapUv.x-vSocket.x)*1536.));
    globe=mix(globe,skin,.48*outer);
    globe=mix(globe,vec3(.30,.117,.083),smoothstep(.737,.942,rim.x));
    vec3 iris=textureLod(map,vSocket.xy+pupil/size,clamp(log2(max(.1,texel)),0.,2.)).rgb;
    if(irisTone.g>.001)iris=mix(iris,irisTone*dot(iris,vec3(.91,1.35,.86)),.78);
    float detail=1.-smoothstep(2.,7.,texel);
    float angle=atan(pupil.y,pupil.x+.0001);
    iris*=1.+detail*(.144*cos(angle*43.+.18*r)+.089*cos(angle*27.-.32*r));
    float collarette=1.-smoothstep(.24,2.23,abs(r-7.62-.49*sin(angle*17.)));
    iris+=detail*collarette*vec3(.036,.019,.004);
    vec3 shade=mix(vec3(.006,.0045,.0035),iris*1.18,smoothstep(5.66,7.09,r));
    shade*=1.-.69*smoothstep(10.,14.,r);
    shade=mix(shade,globe,smoothstep(13.1,15.8,r));
    lensNormal=(xy-gaze.xy*vec2(4.,3.))/37.;
    // The catchlight moves with the observer, independently of the iris.
    vec2 view=normalize(transpose(normalMatrix)*(isOrthographic ? vec3(0.,0.,1.) : normalize(vViewPosition))).xy;
    vec2 reflected=pupil-view*10.+gaze.xy*vec2(3.7,2.1);
    float light=length(reflected-vec2(-4.2,3.1));
    float catchlight=1.-smoothstep(.56,2.14,light);
    shade*=.29+.68*smoothstep(-.04,.52,rim.y);
    shade*=1.-.29*smoothstep(.73,.98,rim.y);
    vec2 skyDelta=(reflected-vec2(.4,5.))/vec2(10.,5.9);
    shade+=vec3(.031,.046,.068)*(1.-smoothstep(.33,1.28,length(skyDelta)));
    float moisture=1.-smoothstep(.018,.092,abs(rim.y-.936));
    shade+=vec3(.94,1.05,1.14)*catchlight+.112*(1.-smoothstep(.28,1.52,length(reflected-vec2(5.,-3.))));
    shade+=moisture*vec3(.094,.083,.071)*detail;
    cornea=(1.-smoothstep(28.,34.,abs(xy.x)))*(1.-smoothstep(.77,1.,gaze.z));
    skin=mix(skin,shade,cornea);
  }else if(vSocket.z<-.998){
    // Recessed mouth. The upper incisors are only exposed when talking.
    float teeth=(1.-smoothstep(.22,.36,vSocket.w))*smoothstep(.43,.91,gaze.w);
    teeth*=1.-smoothstep(11.,16.,face.x);
    teeth*=.63+.37*smoothstep(0.,.09,abs(fract(face.x/8.+.5)-.5));
    skin=mix(vec3(.033,.007,.006),vec3(.271,.221,.162),teeth);
  }
  skin*=1.-.69*smoothstep(.66,.998,-vSocket.z)*(1.-smoothstep(.01,.52,gaze.w));
  diffuseColor.rgb*=skin;`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
      #include <roughnessmap_fragment>
      float noseOil=(1.-smoothstep(7.,22.,face.x))*smoothstep(81.,106.,anatomy.z);
      roughnessFactor-=.12*vermilion+.054*cheek+.287*cornea+.108*noseOil;
      roughnessFactor+=epidermis*min(.06,length(pores)*.21);
      if(vSocket.z<-.98)roughnessFactor=.98;
      `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
      #include <normal_fragment_maps>
      normal=normalize(normal+epidermis*vec3(-pores*.29,0.));
      if(cornea>.01){
        vec3 bulge=normalize(vec3(lensNormal,sqrt(max(.14,1.-dot(lensNormal,lensNormal)))));
        normal=normalize(mix(normal,normalMatrix*bulge,.87*cornea));
      }
      `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      vec3 fill=reflectedLight.indirectDiffuse*(.17+.29*cheek)*vec3(.31,.141,.083);
      // Approximate diffuse scattering across the terminator. Scale
      // it with the actual lighting rather than a fixed emissive glow.
      float grazing=1.-smoothstep(.0,.46,max(0.,normal.z));
      float shadow=1.-smoothstep(.018,.33,dot(reflectedLight.directDiffuse,vec3(.3,.6,.1)));
      fill+=reflectedLight.indirectDiffuse*shadow*(.19+.32*grazing)*vec3(.92,.43,.31);
      // A soft, warm edge to soften grazing angles over thin skin.
      float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
      fill+=reflectedLight.indirectDiffuse*edge*vec3(.355,.194,.124);
      outgoingLight+=fill*(1.-cornea);
      #include <opaque_fragment>`,
        )
  }
  skins.set(identity, surface)
  return surface
}

export function features(
  g: T.BufferGeometry,
  pos: number[],
  uv: number[],
  secondary: number[],
  indices: number[],
  identity: number,
  distant: boolean,
) {
  const id = cast[identity].face
  const socket = new Float32Array((pos.length / 3) * 4)
  function rim(i: number) {
    const [u, v] = pupils[id][pos[i * 3] > 0 ? 1 : 0]
    socket.set([u / 1536, 1 - v / 1024, 1, pos[(pos[i * 3] > 0 ? 386 : 159) * 3] * 1000], i * 4)
  }
  for (const i of [33, 133, 263, 362]) rim(i)
  for (const [hi, lo] of eyePairs) {
    rim(hi)
    rim(lo)
    const opening = (pos[3 * hi + 1] - pos[3 * lo + 1]) * (id === 1 ? 0.105 : id === 5 ? -0.015 : 0.055)
    pos[3 * hi + 1] += opening
    pos[3 * lo + 1] -= opening * 0.39
  }
  // The stock face is photographed with the mouth at rest, but the
  // canonical inner lip edges have a 5.6 mm gap. Register both contours
  // to a soft seam and drive the opening with the jaw morph instead.
  for (const [hi, lo] of lips) {
    const y = (pos[hi * 3 + 1] + pos[lo * 3 + 1]) * 0.5
    const z = (pos[hi * 3 + 2] + pos[lo * 3 + 2]) * 0.5 + 0.0036
    pos[hi * 3 + 1] = y + 0.00018
    pos[lo * 3 + 1] = y - 0.00018
    pos[hi * 3 + 2] = z + 0.00015
    pos[lo * 3 + 2] = z
    socket.set([0, 0, -1, 0], hi * 4)
    socket.set([0, 0, -1, 1], lo * 4)
  }
  for (const corner of [78, 308]) socket.set([0, 0, -1, 0.5], corner * 4)
  const closed = pos.slice(),
    smile = pos.slice(),
    raise = pos.slice(),
    side = pos.slice(),
    up = pos.slice(),
    speak = pos.slice()
  for (const [upper, lower] of eyePairs) {
    for (let a = 0; a < 3; a++) {
      const edge = pos[upper * 3 + a] * 0.23 + pos[lower * 3 + a] * 0.77
      closed[upper * 3 + a] = closed[lower * 3 + a] = edge
    }
  }
  for (let i = 0; i < pos.length; i += 3) {
    const x = Math.abs(pos[i]),
      y = pos[i + 1],
      z = pos[i + 2]
    if (z < 0.046) continue
    // Articulate the jaw about the hinge near the ears. Preserve the lip
    // corners while opening the lower lip and tucking the chin back.
    const jaw = clamp((0.057 - y) / 0.002) * clamp((z - 0.046) / 0.041)
    const lip = Math.exp(-((x / 0.019) ** 2 + ((y - 0.058) / 0.012) ** 2))
    const inner = socket[(i / 3) * 4 + 2] === -1
    const corner = clamp((0.025 - x) / 0.011)
    const open = inner ? socket[(i / 3) * 4 + 3] * corner : jaw
    speak[i + 1] -= open * 0.0064
    speak[i + 2] += lip * 0.0015 - jaw * Math.max(0, 0.057 - y) * 0.046
    speak[i] -= pos[i] * lip * 0.095
    const corners = Math.exp(-(((x - 0.024) / 0.012) ** 2 + ((y - 0.057) / 0.012) ** 2))
    const cheek = Math.exp(-(((x - 0.041) / 0.023) ** 2 + ((y - 0.089) / 0.022) ** 2))
    const asymmetry = 1 + Math.sign(pos[i]) * 0.145 * Math.sin(identity * 4.192 + 0.81)
    const orbit = Math.exp(-(((x - 0.039) / 0.017) ** 2 + ((y - 0.117) / 0.01) ** 2))
    smile[i] += Math.sign(pos[i]) * 0.0031 * corners
    smile[i + 1] += asymmetry * (0.0053 * corners + 0.0027 * cheek + 0.00136 * orbit)
    smile[i + 2] += 0.0021 * cheek - 0.00142 * corners
    const brow = Math.exp(-(((x - 0.03) / 0.023) ** 2 + ((y - 0.144) / 0.009) ** 2))
    raise[i + 1] += 0.00385 * asymmetry * brow
    const lid = Math.exp(-(((x - 0.032) / 0.012) ** 2 + ((y - 0.129) / 0.007) ** 2))
    side[i] += 0.00043 * lid
    up[i + 1] += 0.00166 * lid
  }
  // A blink must still seal when a second morph raises the gaze or
  // lifts the cheek. Make the two margins share each additive offset.
  for (const [hi, lo] of eyePairs) {
    for (const shape of [smile, raise, side, up]) {
      for (let i = 0; i < 3; i++) {
        const a = hi * 3 + i,
          b = lo * 3 + i
        const delta = (shape[a] - pos[a] + (shape[b] - pos[b])) * 0.5
        shape[a] = pos[a] + delta
        shape[b] = pos[b] + delta
      }
    }
  }
  const morphs = [closed, smile, raise, side, up, speak]
  const sockets = Array.from(socket)
  if (!distant) faceDetails(identity, [pos, ...morphs], uv, secondary, sockets, indices)
  g.setAttribute('socket', new T.Float32BufferAttribute(sockets, 4))
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('secondary', new T.Float32BufferAttribute(secondary, 3))
  g.morphAttributes.position = morphs.map((v) => new T.Float32BufferAttribute(v, 3))
}

export function expression(face: T.Mesh, id: number, identity = id) {
  const m = face.morphTargetInfluences!
  const phase = identity * 2.397
  const cadence = 1.19 + 0.134 * Math.sin(phase)
  let lookX = 0,
    lookY = 0,
    interest = 0
  return (t: number, x = 0, y = 0, focus = 0, dt = 1 / 60, speaking = 0, smile = 0) => {
    const interval = 3.86 + Math.cos(identity * 2.53) * 0.847
    const cycle = Math.floor((t + 1.54) / interval)
    const gap = ((t + 1.54) % interval) - 0.612 * Math.sin(cycle * 5.121) - 1.21
    // Fast closing, a brief contact between the lids, then a slower
    // reopening. The cubic easing keeps both ends free of sudden snaps.
    const blink = (q: number) => {
      const openness = q < 0 ? clamp(-q / 0.068) : clamp((q - 0.014) / 0.131)
      return 1 - openness * openness * (3 - 2 * openness)
    }
    m[0] = Math.max(
      0.054 + 0.032 * Math.sin(t * 1.73 + phase) + 0.042 * interest,
      blink(gap),
      cycle % 4 === 0 ? blink(gap - 0.327) : 0,
    )
    // A strictly increasing, non-uniform clock selects a fixation for
    // both eyes. One small correction follows the fast initial saccade.
    const clock =
      cadence * t + 0.235 * Math.sin(2.11 * t + phase) + 0.26 * Math.sin(0.921 * t + phase) + phase
    const step = Math.floor(clock)
    const correction = clamp((clock - step - 0.106) * 28)
    const motion = 1 - 0.84 * clamp(focus)
    const horizontal =
      0.259 * Math.sin(step * 1.673 + phase) + 0.041 * correction * Math.cos(step * 4.13 + phase)
    const vertical =
      0.151 * Math.cos(step * 3.752 + phase) + 0.032 * correction * Math.sin(step * 2.874 + phase)
    const fix = 1 - Math.exp(-dt * 34)
    lookX += (clamp(x + horizontal * motion, -0.89, 0.89) - lookX) * fix
    lookY += (clamp(y + vertical * motion, -0.68, 0.68) - lookY) * fix
    interest += (focus - interest) * (1 - Math.exp(-dt * 4.7))
    m[1] = clamp(
      (id === 4 ? 0.087 : 0.127) + (0.38 + 0.305 * Math.sin(2.13 * t + phase)) * interest + 0.54 * smile,
    )
    m[0] = clamp(m[0] + 0.14 * Math.max(0, -lookY) + 0.108 * m[1] * m[1])
    m[2] =
      (0.33 + 0.22 * Math.sin(t * 2.733 + phase)) * interest +
      0.115 * Math.sin(1.16 * t + phase) +
      0.25 * smile
    m[3] = lookX
    m[4] = lookY
    // Short syllable clusters with breathing pauses. This is visual
    // conversational timing, independent of the ambient sound bed.
    const phrase = clamp(1.4 + Math.sin(t * 2.62) * 1.43 + Math.sin(t * 3.85) * 0.73)
    const vowel = clamp(0.47 + 0.31 * Math.sin(t * 21.91) + 0.22 * Math.sin(t * 29.157))
    m[5] = speaking * phrase * vowel
  }
}
