import * as T from 'three'
import { cast } from './cast.ts'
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
      'uniform mat3 normalMatrix; uniform vec3 irisTone,undertone,colourAtCheek; varying vec3 patchUV; varying vec4 vSocket; varying vec4 gaze; varying vec3 anatomy;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
  vec3 skin=texture2D(map,vMapUv,-.38).rgb;
  if(patchUV.z>.002)skin=mix(skin,texture2D(map,patchUV.xy).rgb,patchUV.z);
  skin*=undertone;
  float tissue=smoothstep(.033,.18,skin.r);
  skin+=vec3(.027,.011,.008)*tissue;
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
  float temple=face.y+.0034*face.x*face.x+2.4*cos(.172*anatomy.x+.51)+1.7*sin(.78*anatomy.x-.2);
  float roots=smoothstep(153.,177.,temple)*smoothstep(80.,118.,face.y);
  skin*=1.-.64*roots;
  skin*=.79+.21*smoothstep(12.,34.,face.y);
  float texel=max(length(dFdx(anatomy.xy)),length(dFdy(anatomy.xy)))*2.43;
  if(vSocket.z>.998){
    vec2 size=vec2(1536.,1024.);
    // Work in object space so the eye stays circular as the lids close.
    vec2 xy=(anatomy.xy-vec2(vSocket.w,128.3))*2.43;
    vec2 pupil=xy-gaze.xy*vec2(10.2,7.8);
    float r=length(pupil);
    vec3 globe=mix(vec3(.392,.355,.321),vec3(.227,.105,.084),smoothstep(14.,35.,abs(xy.x)));
    vec3 iris=textureLod(map,vSocket.xy+pupil/size,clamp(log2(max(.1,texel)),0.,2.)).rgb;
    if(irisTone.g>.001)iris=mix(iris,irisTone*dot(iris,vec3(.91,1.35,.86)),.78);
    float detail=1.-smoothstep(2.,7.,texel);
    iris*=1.+detail*.17*cos(atan(pupil.y,pupil.x+.0001)*43.+.21*r);
    vec3 shade=mix(vec3(.003,.002,.002),iris*1.13,smoothstep(4.3,6.,r));
    shade*=1.-.64*smoothstep(9.,14.,r);
    shade=mix(shade,globe,smoothstep(13.3,15.5,r));
    lensNormal=(xy-gaze.xy*vec2(4.,3.))/37.;
    float light=length(pupil-vec2(-4.2,3.1));
    float catchlight=1.-smoothstep(.68,2.25,light);
    shade+=vec3(.045,.061,.079)*(1.-smoothstep(2.,9.,length(pupil-vec2(.4,6.))));
    shade*=.42+.54*smoothstep(-8.,6.,-xy.y);
    shade+=vec3(.92,1.04,1.13)*catchlight+.083*(1.-smoothstep(.3,1.7,length(pupil-vec2(5.,-3.))));
    cornea=(1.-smoothstep(28.,34.,abs(xy.x)))*(1.-smoothstep(.77,1.,gaze.z));
    skin=mix(skin,shade,cornea);
  }else if(vSocket.z<-.998){
    // Recessed mouth. The upper incisors are only exposed when talking.
    float teeth=(1.-smoothstep(.22,.36,vSocket.w))*smoothstep(.43,.91,gaze.w);
    teeth*=1.-smoothstep(11.,16.,face.x);
    teeth*=.63+.37*smoothstep(0.,.09,abs(fract(face.x/8.+.5)-.5));
    skin=mix(vec3(.042,.008,.007),vec3(.271,.221,.162),teeth);
  }
  diffuseColor.rgb*=skin;`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
      #include <roughnessmap_fragment>
      roughnessFactor-=.094*vermilion+.09*cheek+.165*cornea;
      `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
      #include <normal_fragment_maps>
      if(cornea>.01){
        vec3 bulge=normalize(vec3(lensNormal,sqrt(max(.14,1.-dot(lensNormal,lensNormal)))));
        normal=normalize(mix(normal,normalMatrix*bulge,.87*cornea));
      }
      `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      vec3 fill=reflectedLight.indirectDiffuse*(.16+.34*cheek)*vec3(.29,.114,.071);
      outgoingLight+=fill*(1.-cornea);
      #include <opaque_fragment>`,
        )
  }
  skins.set(identity, surface)
  return surface
}

export function features(g: T.BufferGeometry, pos: number[], id: number) {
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
    pos[hi * 3 + 1] = y + 0.00023
    pos[lo * 3 + 1] = y - 0.00023
    pos[hi * 3 + 2] = z + 0.00015
    pos[lo * 3 + 2] = z
    socket.set([0, 0, -1, 0], hi * 4)
    socket.set([0, 0, -1, 1], lo * 4)
  }
  for (const corner of [78, 308]) socket.set([0, 0, -1, 0.5], corner * 4)
  g.setAttribute('socket', new T.BufferAttribute(socket, 4))
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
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
    smile[i] += Math.sign(pos[i]) * 0.0027 * corners
    smile[i + 1] += 0.0042 * corners + 0.0016 * cheek
    smile[i + 2] += 0.0018 * cheek
    const brow = Math.exp(-(((x - 0.03) / 0.023) ** 2 + ((y - 0.144) / 0.009) ** 2))
    raise[i + 1] += (pos[i] > 0 ? 0.0031 : 0.0022) * brow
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
  g.morphAttributes.position = [closed, smile, raise, side, up, speak].map(
    (v) => new T.Float32BufferAttribute(v, 3),
  )
}

export function expression(face: T.Mesh, id: number, identity = id) {
  const m = face.morphTargetInfluences!
  const phase = identity * 2.397
  const cadence = 1.19 + 0.134 * Math.sin(phase)
  let lookX = 0,
    lookY = 0,
    interest = 0
  return (t: number, x = 0, y = 0, focus = 0, dt = 1 / 60, speaking = 0, smile = 0) => {
    const interval = 3.86 + Math.cos(id * 2.53) * 0.847
    const cycle = Math.floor((t + 1.54) / interval)
    const gap = ((t + 1.54) % interval) - 0.612 * Math.sin(cycle * 5.121) - 1.21
    const blink = (q: number) => (q < 0 ? clamp(1 + q / 0.067) : clamp(1 - q / 0.124))
    m[0] = Math.max(
      0.037 + 0.026 * Math.sin(t * 1.73 + id) + 0.052 * interest,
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
    m[0] = clamp(m[0] + 0.14 * Math.max(0, -lookY))
    interest += (focus - interest) * (1 - Math.exp(-dt * 4.7))
    m[1] = clamp(
      (id === 4 ? 0.087 : 0.127) + (0.38 + 0.305 * Math.sin(2.13 * t + 0.46 * id)) * interest + 0.54 * smile,
    )
    m[2] = (0.33 + 0.22 * Math.sin(t * 2.733)) * interest + 0.115 * Math.sin(1.16 * t) + 0.25 * smile
    m[3] = lookX
    m[4] = lookY
    // Short syllable clusters with breathing pauses. This is visual
    // conversational timing, independent of the ambient sound bed.
    const phrase = clamp(1.4 + Math.sin(t * 2.62) * 1.43 + Math.sin(t * 3.85) * 0.73)
    const vowel = clamp(0.47 + 0.31 * Math.sin(t * 21.91) + 0.22 * Math.sin(t * 29.157))
    m[5] = speaking * phrase * vowel
  }
}
