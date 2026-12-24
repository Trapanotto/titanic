import * as T from 'three'
import { levels } from './catalog.ts'
import { workingLamps } from './afterDeck.ts'

// The wall lamps of the boat deck and the promenade hang every 4.4 m along both
// deckhouses. They were bright, but lit nothing: a hundred light sources would
// cost every material a hundred terms. Their row is regular, though, so a point
// needs only its two nearest lamps, and those follow from its place on the ship.
const vessel = new T.Matrix4(),
  turn = new T.Matrix3(),
  power = new T.Vector2()
vessel.clone = () => vessel
turn.clone = () => turn
power.clone = () => power
// The lanterns of the lifeboats closest to the camera, in the same frame.
const lanterns = Array.from({ length: 4 }, () => {
  const v = new T.Vector4()
  v.clone = () => v
  return v
})
export const lampUniforms = {
  vessel: { value: vessel },
  vesselTurn: { value: turn },
  deckLamps: { value: power },
  boatLamps: { value: lanterns },
}
export const lampVertexParts = `
  uniform mat4 vessel;
  varying vec3 vAboard;`
export const lampVertex = `
  vec4 aboard=vec4(transformed,1.);
  #ifdef USE_INSTANCING
    aboard=instanceMatrix*aboard;
  #endif
  vAboard=(vessel*modelMatrix*aboard).xyz;`
const f = (n: number) => n.toFixed(3)
export const lampFragmentParts = `
  varying vec3 vAboard;
  uniform mat3 vesselTurn;
  uniform vec2 deckLamps;
  uniform vec4 boatLamps[4];
  // Each deckhouse half starts its own row.
  float lampAt(float x,float start,float index){
    float place=(x-start)/4.4, nearest=floor(place+.5);
    float next=place>nearest ? nearest+1. : nearest-1.;
    return start+4.4*(index<.5 ? nearest : next);
  }
  vec3 lampGlow(vec3 at,vec3 n){
    float upper=step(${f(levels[0] - 0.03)},at.y);
    float wall=mix(9.175,7.,upper), height=mix(${f(levels[1] + 2.479)},${f(levels[0] + 2.479)},upper);
    float side=at.z<0. ? -1. : 1., out_=side*at.z;
    if(out_<wall-.12 || at.y<${f(levels[1] - 0.12)} || at.y>${f(levels[0] + 9)} || at.x>mix(75.,72.,upper) || at.x<mix(-77.,-72.,upper)) return vec3(0.);
    float start=at.x>-18. ? -15.8 : mix(-71.8,-69.8,upper), sum=0.;
    for(int i=0;i<2;i++){
      vec3 to=vec3(lampAt(at.x,start,float(i))-at.x,height-at.y,side*(wall+.196)-at.z);
      float d2=dot(to,to), reach=max(0.,1.-abs(to.x)/4.4);
      vec3 l=normalize(mat3(viewMatrix)*(vesselTurn*to));
      // A small globe wraps a little round the edge of whatever it lights.
      float facing=max(0.,dot(n,l)*.92+.08);
      float fade=clamp(1.-d2/81.,0.,1.);
      sum+=facing*fade*fade*smoothstep(0.,.55,reach)/(d2+.5);
    }
    // White walls and planks send part of it on, so nobody on deck is black.
    float spread=exp(-(out_-wall)*.21)*mix(1.,exp(-max(0.,at.y-${f(levels[0] + 2.6)})*1.4),upper);
    float along=.75+.25*cos((at.x-start)*1.428);
    return vec3(1.,.6,.29)*deckLamps.x*sum+vec3(1.,.66,.38)*deckLamps.x*.052*spread*along;
  }`
export const lampLight = `
  if(deckLamps.y>0.) for(int i=0;i<4;i++){
    vec3 to=boatLamps[i].xyz-vAboard;
    float d2=dot(to,to);
    if(d2<boatLamps[i].w){
      float fade=1.-d2/boatLamps[i].w;
      vec3 l=normalize(mat3(viewMatrix)*(vesselTurn*to));
      reflectedLight.directDiffuse+=vec3(1.,.55,.22)*deckLamps.y*fade*fade*(max(0.,dot(normal,l))*.85+.15)/(d2+.35)*BRDF_Lambert(material.diffuseContribution);
    }
  }
  if(deckLamps.x>0.) reflectedLight.directDiffuse+=lampGlow(vAboard,normal)*BRDF_Lambert(material.diffuseContribution);`

// `hull` is the half of the ship that still carries current.
const spot = new T.Vector3()
export function deckLamps(hull: T.Object3D, strength: number, boats?: T.Object3D[], eye?: T.Vector3) {
  power.set(strength, 0)
  if (!strength && !boats) return
  hull.updateWorldMatrix(true, false)
  vessel.copy(hull.matrixWorld).invert()
  turn.setFromMatrix4(hull.matrixWorld)
  if (!eye) return
  if (!boats) {
    // On a walk these four stand for the lamps of the working decks.
    if (eye.x > -94 && eye.x < 88) return
    power.y = 9
    for (const [i, v] of lanterns.entries()) v.set(...workingLamps[i], 230)
    return
  }
  // Only boats with people in them carry a light.
  const near = boats
    .filter((g) => g.children[0].visible || g.userData.manned)
    .map((g) => ({ g, far: g.position.distanceToSquared(eye) }))
    .sort((a, b) => a.far - b.far)
  if (!near.length || near[0].far > 90 * 90) return
  power.y = 5
  for (const [i, v] of lanterns.entries()) {
    const g = near[i]?.g
    if (!g) {
      v.set(0, 1e4, 0, 0)
      continue
    }
    g.updateWorldMatrix(true, false)
    spot.set(3.337, 2.18, 0).applyMatrix4(g.matrixWorld).applyMatrix4(vessel)
    v.set(spot.x, spot.y, spot.z, 100)
  }
}
