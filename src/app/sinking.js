// The night of 14 April 1912 (start screen, or URL ?untergang=1): the iceberg, the collision and the sinking.
//
// The ship never moves: everything of the ship (its geometry, the visitor walking on its decks, the lamps) stays in
// ship coordinates. What moves is the outside world – sky, sea, iceberg, lifeboats rowing away, rockets – which is
// drawn through the inverse of the ship's transform T (trim, sinkage, list). Seen from inside, the horizon tilts and
// the sea climbs up the decks. The water inside the hull is one horizontal plane per watertight compartment, shown
// only inside the hull. At the break the stern is drawn in a second pass with its own transform.
import * as THREE from 'three';
import { DECK_Y, SHIP, FUNNELS, hullHalfWidth } from '../core/constants.js';
import { ENGINE } from '../core/engine.js';
import { mats, texturesReadyFor } from '../core/materials.js';
import { TIER } from '../core/tier.js';
import { SHIP_SPEED } from '../environment/ocean.js';
import { Director, Wreckage, HullDamage, shardGeometry, iceMaterial } from './cinema.js';
import { bergGeometry } from '../environment/iceberg.js';
import { createCarpathia, createIceField } from './epilogue.js';
import { liveBoat } from '../exterior/fit-boats.js';
import { lineMat } from '../exterior/fit-util.js';

const WL = SHIP.waterline, ROOF = DECK_Y.roof + 0.5, D2R = Math.PI / 180;
const XB = 1.0;                 // the hull breaks here: between the third (x 12) and the fourth funnel (x -10)
const P_BREAK = new THREE.Vector3(XB, 4, 0);
const HIT = 8.5;                // film seconds from the first sight of the iceberg to the collision (23:40)
const SCRAPE = 10.5;            // film seconds while the berg grinds along (then the clock runs compressed)
const END = 160;                // 02:20, minutes after 23:40
// minutes of the night per second: 'fast' = the whole night in about two minutes (15 s approach, 8 s scraping,
// 77 s to 02:14, 20 s for the last six minutes), 'slow' about 20 minutes
const RATE = { fast: 2.0, slow: 160 / 1200, pause: 0 };
// the film: the whole night in ~48 seconds – film seconds -> minutes after 23:40
const CLOCK = [
  [0, -0.14], [8.5, 0], [16.0, 0.4], [20.0, 45], [24.0, 118],
  [27.8, 150], [32.0, 156.6], [32.5, 157.05], [36.2, 157.8],
  [40.0, 159.0], [43.0, 159.6], [45.8, 160.75], [48.8, 163.2],
];
function clockAt(t) { return curve(CLOCK, t)[0]; }
/**
 * Keys [[x, a, b, ...], ...] -> the values at x on a monotone cubic through them (Fritsch-Carlson): the motion flows
 * through the keys instead of easing to a halt at each (in the time-lapse that was a stop-and-go every second).
 */
function curve(keys, x) {
  const n = keys.length, out = [];
  if (x <= keys[0][0]) return keys[0].slice(1);
  if (x >= keys[n - 1][0]) return keys[n - 1].slice(1);
  let i = 0;
  while (keys[i + 1][0] < x) i++;
  const x0 = keys[i][0], x1 = keys[i + 1][0], h = x1 - x0, u = (x - x0) / h;
  const sec = (j, c) => (keys[j + 1][c] - keys[j][c]) / (keys[j + 1][0] - keys[j][0]);
  const tan = (j, c) => {
    if (j === 0) return sec(0, c);
    if (j === n - 1) return sec(n - 2, c);
    const d0 = sec(j - 1, c), d1 = sec(j, c);
    if (d0 * d1 <= 0) return 0;
    const w0 = 2 * (keys[j + 1][0] - keys[j][0]) + (keys[j][0] - keys[j - 1][0]), w1 = (keys[j + 1][0] - keys[j][0]) + 2 * (keys[j][0] - keys[j - 1][0]);
    return (w0 + w1) / (w0 / d0 + w1 / d1);
  };
  const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
  for (let c = 1; c < keys[0].length; c++) out.push(h00 * keys[i][c] + h10 * h * tan(i, c) + h01 * keys[i + 1][c] + h11 * h * tan(i + 1, c));
  return out;
}
const BOAT_REF = 160 / 300;     // clock rate at which the davits work at their own (real-time) pace

// trim (degrees, bow down), sinkage (m), list (degrees, port down) of the whole ship – minutes after 23:40
const KEYS_A = [
  [0, 0, 0, 0], [20, 0.5, 0.5, -0.3], [45, 1.2, 1.0, -0.6], [65, 2.0, 1.6, -0.4], [90, 3.0, 2.2, 0.6], [110, 3.8, 2.7, 1.5],
  [120, 4.3, 3.0, 2.2], [130, 5.5, 3.6, 2.8], [140, 7.0, 4.3, 3.2], [150, 8.8, 5.2, 3.6], [155, 10.0, 6.0, 4.0], [157, 11.5, 6.8, 4.2],
  // after the break: the bow section goes down steeply
  // (the hull tears open from the deck down, the keel holding a moment as a hinge: bow and stern fall away from each
  // other and a V opens above the water, before the bow section goes under)
  [157.5, 19, 9.2, 5], [158.0, 27, 20, 5.5], [158.5, 38, 55, 6], [160, 45, 160, 6], [999, 45, 160, 6],
];
// the stern section after the break, about the break point: trim, drop of the break point (m), list
const KEYS_B = [[157, 11.5, 0, 4.2], [157.5, 4, 2.4, 3.5], [157.8, 1.5, 5, 3], [158.3, 45, 22, 2], [159.0, 80, 60, 1], [159.6, 86, 95, 1], [160.0, 88, 112, 1], [160.4, 89, 134, 1], [160.8, 89, 190, 1], [999, 89, 190, 1]]; // (the last of the stern slides under over two seconds, not in half of one)

// watertight compartments (forward edge, aft edge) and when they fill (minutes): the first six were opened by the ice
const COMPS = [
  [135, 118, 0, 12], [118, 100, 0, 18], [100, 84, 0, 22], [84, 66, 0, 30], [66, 55.5, 0, 40], [55.5, 39.5, 20, 140],
  [39.5, 23.6, 95, 140], [23.6, 8.3, 120, 150], [8.3, -6.7, 135, 155], [-6.7, -22, 145, 157], [-22, -45, 150, 157.5],
  [-45, -58, 152, 158], [-58, -80, 154, 158.5], [-80, -100, 155, 159], [-100, -118, 156, 159.5], [-118, -136, 157, 160],
];
// lowering of the boats (minutes after 23:40) by boat number: odd = starboard
const LAUNCH = { 7: 65, 5: 75, 3: 80, 8: 80, 1: 85, 6: 90, 16: 100, 14: 105, 12: 110, 9: 110, 11: 115, 13: 120, 15: 120, 2: 125, 10: 130, 4: 135 };
const ROCKETS = [65, 72, 79, 86, 93, 100, 107, 114];
// how many were in each boat as it was lowered (roughly as recorded; the first boats left half empty)
const LOADS = { 7: 28, 5: 36, 3: 32, 8: 39, 1: 12, 6: 28, 16: 40, 14: 40, 12: 42, 9: 42, 11: 44, 13: 44, 15: 44, 2: 26, 10: 40, 4: 40 };
// the film after 02:20: the sea, a boat going back (the clock runs faster), then a cut to first light
const AFTER_RATE = 0.6, BACK_END = 1e9, DAWN = 1e9, DAWN_END = END + 3.2; // (after 02:20: the empty sea a moment, then the end)

const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (t) => { t = clamp01(t); return t * t * (3 - 2 * t); };
const _r = new THREE.Matrix4();
/** ship -> world: trim about midship at the waterline, then down by the sinkage */
function shipMatrix(out, trim, sink, list) {
  out.makeTranslation(0, -WL, 0);
  _r.makeRotationX(-list * D2R); out.premultiply(_r);
  _r.makeRotationZ(-trim * D2R); out.premultiply(_r);
  _r.makeTranslation(0, WL - sink, 0); out.premultiply(_r);
  return out;
}
const pad = (n) => String(n).padStart(2, '0');
/** topmost open deck at x (as topDeck in environment/ocean.js): above it the sea itself closes over the hull */
const topDeck = (x) => (x > 94 ? 22.5 : x > 78 ? 19.7 : x > 74 ? 22.5 : x > -72 ? 28.2 : x > -90 ? 22.5 : x > -106 ? 19.7 : 22.5);

export class Sinking {
  constructor({ world, scene, camera, player, renderer, sound, ui, interact, post }) {
    Object.assign(this, { world, scene, camera, player, renderer, sound, ui, interact, post });
    this.active = false;
    this.TA = new THREE.Matrix4(); this.TAi = new THREE.Matrix4(); this.TB = new THREE.Matrix4();
    this.qAi = new THREE.Quaternion();
    this.m = -HIT / 60;            // minutes after 23:40
    this.t = 0;                     // real seconds since the start
    this.speed = 'fast';
    this.XB = XB;
    this.cine = true;              // a film: the camera is the director's, nobody walks
  }

  // ------------------------------------------------------------------ start

  start() {
    if (this.active || !this.world.env) return;
    this.active = true;
    const W = this.world, env = W.env, sc = this.scene;
    W.sinkMode = true;
    W.starBoost = 5.5; // strong cinematic moonlight: hull, iceberg, scrapes, and decks remain clearly legible
    W.setNight(true);
    W.nightOverride = 1; // (dark from the first frame: no fade from the day)
    ENGINE.order = 3; ENGINE.speed = 1;
    // the outside world, drawn through the inverse of the ship's transform
    this.outside = new THREE.Group();
    this.outside.name = 'outsideWorld';
    this.outside.matrixAutoUpdate = false;
    sc.add(this.outside);
    for (const o of [env.sky.dome, env.sky.stars, env.ocean.mesh, env.berg.mesh, env.sun, env.sun.target]) this.outside.add(o);
    // things that belong to the ship but are not baked: ice on the well deck, the falling funnel
    this.shipLive = new THREE.Group();
    this.shipLive.name = 'shipLive';
    sc.add(this.shipLive);
    this._floods();
    this._iceberg();
    this._makeIce();
    this._crater();
    this.director = new Director(this);
    this.wreck = new Wreckage(this);
    this.damage = new HullDamage(this);
    this.crowd = null; // (the film shows the ship alone: no people)
    if (this.cine && this.interact?.fixtures?.root) this.interact.fixtures.root.visible = false; // (taps and basins of the rooms: not in the film, made only as one comes near)
    { const g = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), this._funnelMats()[0]); const k = new THREE.Mesh(g.geometry, this._funnelMats()[1]); const d = new THREE.Mesh(g.geometry, this._funnelMats()[2]); g.visible = k.visible = d.visible = false; g.position.y = k.position.y = d.position.y = -50; this.shipLive.add(g, k, d); }
    if (this.cine) mats.hullRed?.color?.setHex(0x4a1610); // (deep red antifouling: under the cold fill it went lilac)
    if (this.cine && env.ocean?.uniforms?.uNightLift) env.ocean.uniforms.uNightLift.value = 1;
    if (this.cine && env.sky?.starUniforms?.uDim) env.sky.starUniforms.uDim.value = 0.5; // (fewer, fainter stars: they read as noise in the film)
    this.carpathia = createCarpathia();
    this.iceField = createIceField();
    this.outside.add(this.carpathia, this.iceField);
    this.contactX = 200;
    W.gradeHook = (P) => this._grade(P);
    W.sinkHold = true;             // no deck streaming: the camera wanders over the whole ship
    if (this.ui.controls) this.ui.controls.noLock = true;
    document.body.classList.add('cine');
    // lifeboats: all in their chocks, driven by the timetable below
    const B = this.interact.boats;
    for (const u of [...B.live.keys()]) B.reset(u);
    B.sink = { timeScale: 1, waterY: (S) => this.seaLocalY(S.u.x, S.u.z) - DECK_Y.boat, onAfloat: (S) => this._afloat(S) };
    this.stations = [...W.uses.values()].filter((u) => u.kind === 'lifeboat').map((u) => {
      const s = u.spec, fwd = [62.8, 53.0, 43.1, 33.2], aft = [-30.1, -40.0, -49.9, -59.8];
      const k = fwd.includes(s.x) ? fwd.indexOf(s.x) : 4 + aft.indexOf(s.x);
      const no = 2 * k + (s.side > 0 ? 1 : 2);
      return { u, no, launch: LAUNCH[no] ?? 120, swung: false, lowered: false };
    });
    this.away = [];
    this.rockets = []; this.rocketNo = 0;
    this.sound.band = null; // the band plays later, on the boat deck
    // the visitor: at the very bow, looking ahead into the dark
    const p = this.player;
    if (!this.cine) p.teleport({ deck: 'B', x: 122, y: DECK_Y.B, z: 2.5, yaw: -0.12 }); // beside the anchor crane, clear view ahead to starboard
    p.pitch = 0.0;
    this._ui();
    // behind a black title card: the boiler room built, every shader of the film compiled (also the variants with the
    // cut of the break), the grade settled in the dark – then the film starts without a hitch
    this.ready = false;
    this.prepared = this._prepare(); // (main.js waits for it instead of compiling the walk's first frame as well)
  }

  _ui() {
    const clock = (this.clockEl = document.createElement('div'));
    clock.className = 'sink-clock';
    for (const c of ['top', 'bottom']) { const b = document.createElement('div'); b.className = 'cine-bar ' + c; document.body.append(b); }
    const quit = document.createElement('button');
    quit.type = 'button'; quit.className = 'cine-quit'; quit.textContent = 'Beenden';
    quit.addEventListener('click', () => { const q = new URLSearchParams(location.search); q.delete('untergang'); location.search = q.toString(); });
    document.body.append(quit);
    clock.innerHTML = '<span></span><small></small>';
    this.clockT = clock.firstChild; this.clockS = clock.lastChild;
    this.clockS.addEventListener('click', () => this.cycle());
    document.body.append(clock);
    if (this.cine) clock.style.display = 'none'; // (the film shows no clock)
    this.fadeEl = document.createElement('div');
    this.fadeEl.className = 'cine-fade';
    this.fadeEl.innerHTML = '<div></div>';
    document.body.append(this.fadeEl);
    this.underEl = document.createElement('div');
    this.underEl.className = 'sink-under';
    document.body.append(this.underEl);
    window.addEventListener('keydown', (e) => { if ((e.code === 'KeyU' || e.code === 'Space') && !e.repeat && !this.ui.modal) { e.preventDefault(); this.cycle(); } });
  }

  cycle() {
    this.speed = this.speed === 'pause' ? 'fast' : 'pause'; // (thirty seconds: running or held)
    this.ui.toast?.(this.speed === 'pause' ? 'Film angehalten' : 'Film läuft', 1.2);
  }

  /** the film's own loading screen (shown the moment the button is pressed) */
  showLoader() {
    if (this.loadEl) return;
    const e = (this.loadEl = document.createElement('div'));
    e.id = 'sink-loading';
    e.innerHTML = '<div class="emblem">★</div><div class="liner">RMS Titanic</div><h1>Die Nacht des 14. April</h1>'
      + '<div class="subtitle">Nordatlantik, 41° 46′ N · 50° 14′ W</div><div class="rule"></div>'
      + '<div class="bar"><div class="sink-bar"></div></div><div class="sink-label">Der Film wird vorbereitet …</div>';
    document.body.append(e);
    this._loadP(0.04);
  }

  _loadP(f, label) {
    const e = this.loadEl;
    if (!e) return;
    e.querySelector('.sink-bar').style.width = Math.round(f * 100) + '%';
    if (label) e.querySelector('.sink-label').textContent = label;
  }

  async _prepare() {
    const F = this.fadeEl, wait = (ms) => new Promise((r) => setTimeout(r, ms));
    this.showLoader();
    F.firstChild.innerHTML = '14. April 1912<br><small>Nordatlantik</small>';
    F.classList.add('show');
    this._loadP(0.2, 'Eisberg, Meer und Sterne werden gesetzt …');
    await wait(120); // (a frame or two: the night's environment light is in place before the shaders are compiled for it)
    this._attach();
    // (the procedural textures come from a worker: uploaded before they are filled they would stay 1x1 placeholders)
    // (only those the film shows: the hull, decks and fittings – the rooms' surfaces may still be coming)
    try {
      const used = new Set(), skip = this.world.interior;
      const walk = (o) => { if (o === skip) return; for (const m of [].concat(o.material || [])) if (m) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap']) if (m[k]) used.add(m[k]); for (const c of o.children) walk(c); };
      walk(this.scene);
      await texturesReadyFor(used);
    } catch { /* the placeholders then */ }
    try { await this._warm((k) => this._loadP(0.25 + 0.7 * k, 'Die Bilder des Films werden vorbereitet …')); } catch (e) { console.warn('[sinking] Shader', e); }
    // one picture behind the loading screen: the post pipeline's own passes (exposure, bloom, grade) are made now
    try {
      shipMatrix(this.TA, 0, 0, 0);
      this.TAi.copy(this.TA).invert();
      this.qAi.setFromRotationMatrix(this.TAi);
      this.outside.matrix.copy(this.TAi);
      this.outside.matrixWorldNeedsUpdate = true;
      this._moveBerg(0);
      this.director.apply(this.camera, 0);
      this.camera.updateMatrixWorld();
      if (this.post) this.post.render(0); else this.renderScene(this.renderer, this.scene, this.camera);
    } catch (e) { console.warn('[sinking] Vorbild', e); }
    this._loadP(1, 'Gleich beginnt der Film …');
    // the loading screen fades into the title card, a moment on black, then the first picture
    this.loadEl.classList.add('done');
    F.classList.add('title');
    setTimeout(() => { this.loadEl?.remove(); }, 1100);
    await wait(200);
    this.ready = true;
    F.classList.remove('show');
    setTimeout(() => F.classList.remove('title'), 1400);
  }

  /** compile every material the film will use: all objects shown for a moment, without and with the clipping plane */
  async _warm(onStep, env) {
    const r = this.renderer;
    if (!r?.compileAsync) return;
    const hidden = [];
    const showAll = (root) => root.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
    for (const o of [this.carpathia, this.iceField, this.wreck?.surf, this.spur]) if (o && !o.visible) { hidden.push(o); o.visible = true; }
    showAll(this.scene);
    // every texture onto the graphics card now (the rooms' textures would otherwise go up the first time they are seen)
    if (r.initTexture) {
      const seen = new Set();
      this.scene.traverse((o) => {
        for (const m of [].concat(o.material || [])) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'bumpMap', 'alphaMap']) {
          const t = m[k];
          if (t && !seen.has(t)) { seen.add(t); try { r.initTexture(t); } catch { /* later */ } }
        }
      });
    }
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
    try {
      // three variants: whole, cut (the two halves after the break), cut without the outside world (its starlight)
      const cut = [new THREE.Plane(new THREE.Vector3(1, 0, 0), 1e5)];
      // (the rooms behind the windows only before the break: afterwards, with the lights out, they are not drawn)
      const variants = [[[], true, false], [cut, true, false], [cut, false, false]];
      // (all variants handed to the driver at once: the programs compile side by side, not one after another)
      const all = [];
      let done = 0;
      for (let vi = 0; vi < variants.length; vi++) {
        const [planes, outside, rooms] = variants[vi];
        r.clippingPlanes = planes;
        this.world.interior.visible = rooms;
        this.outside.visible = outside;
        // (the film is drawn into the post pipeline's linear target, without it straight to the screen: the shaders differ)
        const P = this.post, target = P && P.preset?.post && !P.failed && P.rtScene ? P.rtScene : null; // (as post.render draws it)
        r.setRenderTarget(target); r.render(new THREE.Scene(), this.camera); // (sets the clipping state)
        if (this.wreck) this.wreck.fxBow.fog = this.wreck.fxStern.fog = this.scene.fog;
        const envKeep = this.scene.environment;
        if (env) this.scene.environment = env;
        const jobs = [r.compileAsync(this.scene, this.camera)];
        this.scene.environment = envKeep;
        if (this.wreck) jobs.push(r.compileAsync(this.wreck.fxBow, this.camera));
        r.setRenderTarget(null);
        for (const j of jobs) all.push(j.then(() => onStep?.(++done / (variants.length * 2))));
      }
      await Promise.all(all);
    } finally {
      r.clippingPlanes = [];
      this.outside.visible = true;
      for (const o of hidden) o.visible = false;
      rt.dispose();
    }
  }

  // ------------------------------------------------------------------ the water inside the hull

  _floods() {
    // hull half-width at the waterline (as the sea's cut-out in environment/ocean.js)
    const n = 544, data = new Uint8Array(n);
    for (let i = 0; i < n; i++) data[i] = Math.round(clamp01(hullHalfWidth(-136 + (272 * i) / (n - 1), WL) / SHIP.halfBeam) * 255);
    const tex = new THREE.DataTexture(data, n, 1, THREE.RedFormat, THREE.UnsignedByteType);
    tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
    const basic = TIER.fine === 0;
    const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.floods = COMPS.map(([x1, x0, f0, f1]) => {
      const U = { uX0: { value: x0 }, uX1: { value: x1 }, uHull: { value: tex } };
      const m = basic
        ? new THREE.MeshBasicMaterial({ color: 0x0a2833, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
        : new THREE.MeshStandardMaterial({ color: 0x0b2a34, roughness: 0.1, metalness: 0.0, transparent: true, opacity: 0.88, side: THREE.DoubleSide });
      m.name = 'flood';
      m.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, U);
        sh.vertexShader = 'varying vec3 vShip;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vShip = (modelMatrix * vec4(transformed, 1.0)).xyz;');
        sh.fragmentShader = 'varying vec3 vShip;\nuniform float uX0;\nuniform float uX1;\nuniform sampler2D uHull;\n' + sh.fragmentShader.replace('void main() {', `void main() {
  float hwS = texture2D(uHull, vec2((vShip.x + 136.0) / 272.0, 0.5)).r * ${SHIP.halfBeam.toFixed(2)};
  float x = vShip.x, top = x > 94.0 ? 22.5 : x > 78.0 ? 19.7 : x > 74.0 ? 22.5 : x > -72.0 ? 28.2 : x > -90.0 ? 22.5 : x > -106.0 ? 19.7 : 22.5;
  if (x < uX0 || x > uX1 || vShip.y > top - 0.2 || abs(vShip.z) > hwS - 0.35) discard;`);
      };
      m.customProgramCacheKey = () => 'flood' + (basic ? 'b' : 's');
      const mesh = new THREE.Mesh(geo, m);
      mesh.name = 'flood';
      mesh.scale.set(x1 - x0 + 60, 1, 64);
      mesh.position.set((x0 + x1) / 2, -100, 0);
      mesh.frustumCulled = false;
      mesh.visible = false;
      mesh.renderOrder = 2;
      this.outside.add(mesh);
      return { mesh, x0, x1, f0, f1, U, level: -100 };
    });
  }

  /** ship-local height of the sea surface at (x, z) */
  seaLocalY(x, z) { const e = this.TA.elements; return (WL - e[1] * x - e[9] * z - e[13]) / e[5]; }

  _updateFloods() {
    const e = this.TA.elements, m = this.m;
    for (const F of this.floods) {
      const xc = (F.x0 + F.x1) / 2, keelW = e[1] * xc + e[5] * DECK_Y.tank + e[13];
      const sea = this.broken || this.seaLocalY(xc, 0) > DECK_Y.E; // the sea has reached E deck here: it pours in over the bulkheads
      const f = sea ? 1 : smooth((m - F.f0) / (F.f1 - F.f0)) * (m > F.f0 ? 1 : 0);
      F.level = lerp(keelW, WL, f);
      F.mesh.visible = f > 0.002 && !(this.broken && F.x1 <= XB); // (aft of the break the stern has its own frame: its compartments would lie flat on the sea as a black band)
      if (this.broken) F.U.uX0.value = Math.max(F.x0, XB);
      F.mesh.position.y = F.level;
    }
  }

  /** world height of the water at a ship-local point (sea outside the hull or above it, compartment level inside) */
  waterAt(p) {
    const hw = hullHalfWidth(p.x, WL);
    if (Math.abs(p.x) < SHIP.bowX && Math.abs(p.z) < hw - 0.35 && p.y < topDeck(p.x) - 0.2) {
      const F = this.floods.find((c) => p.x <= c.x1 && p.x >= c.x0);
      if (F) return F.mesh.visible ? F.level : -1e9;
    }
    return WL;
  }

  // ------------------------------------------------------------------ iceberg, collision

  _iceberg() {
    const b = this.world.env.berg.mesh, g = b.geometry, P = g.attributes.position;
    let minZ = Infinity;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); if (Math.abs(x - 520) < 12 && Math.abs(z - 140) < 60 && P.getY(i) > WL - 1) minZ = Math.min(minZ, z); }
    this.bergNear = 140 - (Number.isFinite(minZ) ? minZ : 110);
    b.material.transparent = false;
    b.material.opacity = 1;
    b.material.depthWrite = true;
    b.material.needsUpdate = true;
    b.material.emissive.setHex(0x12161a); // little light on the ice: a moonless night, the berg a pale shape against the stars
    b.material.color.setHex(0xa2a7ac); // (grey-white, not cobalt)
    const PP = this.post;
    if (!(PP && PP.preset?.post && !PP.failed)) { b.material.color.multiplyScalar(0.62); b.material.emissive.multiplyScalar(0.5); } // (without the film's grade, on phones: the ice would glare)
    const v0 = 16.5;
    this.berg = { x: 135 + HIT * v0, v: v0, z: 0 };
    // precompute a smooth 8-point curve along x so the berg hugs the tapered bow flush (zero water gap, zero springs)
    const Pf = this.world.env.berg.profile;
    const xs = [10, 30, 50, 70, 90, 108, 122, 136];
    const rawZ = xs.map((sx) => {
      let zc = -1e9;
      for (let i = 0; i < Pf.length; i += 3) {
        const hx = sx + Pf[i];
        if (hx < -133 || hx > 133) continue;
        const need = hullHalfWidth(hx, Pf[i + 1]) - 0.55 - Pf[i + 2];
        if (need > zc) zc = need;
      }
      return zc > -1e8 ? zc : hullHalfWidth(Math.min(sx, 125), WL) - 0.4 + this.bergNear;
    });
    this.bergZKeys = xs.map((sx, i) => {
      const p = rawZ[Math.max(0, i - 1)], c = rawZ[i], n = rawZ[Math.min(xs.length - 1, i + 1)];
      return [sx, 0.25 * p + 0.5 * c + 0.25 * n];
    });
    // the spur: a shelf of the berg's foot reaching out under water, the part that cut the ship open
    const sg = bergGeometry((TIER.fine ?? 2) >= 2 ? 16 : 8, 56, 30, 9, 7.3, [{ x: 0.2, z: 0, sx: 0.5, sz: 0.5, h: 0.4 }], { strata: 0, oct: 4, deep: 1.3 });
    sg.deleteAttribute('color');
    const SP = sg.attributes.position;
    let top = -1e9, near = 1e9;
    for (let i = 0; i < SP.count; i++) { top = Math.max(top, SP.getY(i)); if (Math.abs(SP.getX(i)) < 6 && Math.abs(SP.getY(i)) < 2.5) near = Math.min(near, SP.getZ(i)); }
    const sm = new THREE.MeshStandardMaterial({ color: 0x2f6474, roughness: 0.45, metalness: 0, flatShading: true, emissive: 0x020809 });
    sm.name = 'iceSpur';
    this.spur = new THREE.Mesh(sg, sm);
    this.spur.name = 'iceSpur';
    this.spur.frustumCulled = false;
    this.spurTop = top; this.spurNear = -near;
    this.outside.add(this.spur);
  }

  _moveBerg(dt) {
    const B = this.berg, hit = this.t >= HIT;
    if (hit) B.v *= Math.exp(-dt / 18); // the ship carries her way for a while after the engines were stopped
    if (!hit) B.x = 135 + (HIT - this.t) * B.v;
    else if (B.x > -360) B.x -= B.v * dt;
    const x = B.x;
    const baseZ = curve(this.bergZKeys, Math.max(10, Math.min(136, x)))[0];
    const z = baseZ + (x < 15 ? (15 - x) * 0.14 : 0);
    B.z = z;
    this.world.env.berg.mesh.position.set(x - 520, 0, z - 140);
    // analytical contact point along the starboard hull (zero vertex-argmax jumping)
    const cx = Math.max(-120, Math.min(126, x - 8));
    this.touch = { x: cx, y: WL + 2.2 };
    this.contactX = cx;
    const hu = hullHalfWidth(Math.max(-130, Math.min(128, cx)), WL - 6);
    const away = Math.max(0, z - baseZ);
    this.spur.position.set(x + 15, WL - 3.2 - this.spurTop, hu - 0.6 + this.spurNear + away);
    this.spur.rotation.y = 0.05;
    // ice tumbling onto the forward well deck as the berg passes it
    if (!this.iced && this.t >= 12.2) this._ice();
  }

  _collide() {
    this.hitDone = true;
    ENGINE.order = 0;
    ENGINE.steam = 1;
    this.shake = 1.4;
    this.sound.scrape(SCRAPE + 1);
    this.sound.groan?.(2.5);
    this.sound.steamRoar(8);
    // the first blow: plates and ice flung off the bow, a shower of sparks
    const Wk = this.wreck, T0 = this.touch || { x: 112, y: WL + 1 };
    if (Wk) for (let k = 0; k < 14; k++) {
      const x = T0.x + (Math.random() - 0.3) * 8, y = WL - 3 + Math.random() * 6, p = new THREE.Vector3(x, y, hullHalfWidth(x, y) + 0.4).applyMatrix4(this.TA);
      Wk.piece(p, new THREE.Vector3(-2 + Math.random() * 4, 2 + Math.random() * 5, 2 + Math.random() * 4), k % 3 ? 'ice' : 'hull', 0.5 + Math.random() * 1.1);
      Wk.sparks.emit(p, 14, 7, 1.2, null, 1);
      Wk.powder.emit(p, 40, 5, 0.8, null, 1.4); // (crushed ice, a white cloud bursting from the bow)
    }
  }

  /** the ice that comes down on the well deck: made before the film (hidden), so its first picture costs nothing */
  _ice() {
    this.iced = true;
    this.iceGroup.visible = true;
    this.ice = this._icePending;
  }

  _makeIce() {
    this.iceGroup = new THREE.Group();
    this.iceGroup.visible = false;
    this.shipLive.add(this.iceGroup);
    const mat = iceMaterial('deckIce');
    this.ice = [];
    const n = (TIER.fine ?? 2) >= 2 ? 42 : 24, geo = shardGeometry(); // (one shape, scaled: tons of ice crashing onto the well deck)
    for (let i = 0; i < n; i++) {
      const r = 0.2 + Math.random() * Math.random() * 1.0, m = new THREE.Mesh(geo, mat);
      m.scale.set(r * (0.8 + Math.random() * 0.5), r * (0.6 + Math.random() * 0.5), r * (0.8 + Math.random() * 0.5));
      const x = 79 + Math.random() * 14, z = 2 + Math.random() * 7.5;
      m.position.set(x, DECK_Y.C + 7 + Math.random() * 3, z + 3);
      m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      this.iceGroup.add(m);
      this.ice.push({ m, y1: DECK_Y.C + r * 0.6, z1: z, t: -Math.random() * 0.6 });
    }
    for (let i = 0; i < 8; i++) {
      const r = 0.7 + Math.random() * 0.8, m = new THREE.Mesh(geo, mat);
      m.scale.set(r, r * (0.6 + Math.random() * 0.4), r * (0.8 + Math.random() * 0.3));
      const x = 80 + Math.random() * 11, z = 3 + Math.random() * 6;
      m.position.set(x, DECK_Y.C + 11 + Math.random() * 5, z + 4);
      m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      this.iceGroup.add(m);
      this.ice.push({ m, y1: DECK_Y.C + r * 0.45, z1: z, t: -0.2 - Math.random() * 0.7, big: true });
    }
    this._icePending = this.ice;
    this.ice = null;
  }

  // ------------------------------------------------------------------ lifeboats, rockets, band

  _boats() {
    const B = this.interact.boats;
    for (const st of this.stations) {
      if (!st.swung && this.m >= Math.max(25, st.launch - 22)) {
        st.swung = true;
        const S = B.live.get(st.u);
        if (!st.u.spec.out && (!S || S.phase === 'stowed')) B.work(st.u, true);
      }
      if (!st.lowered && this.m >= st.launch) {
        const S = B.live.get(st.u) || B._start(st.u);
        if (S && S.phase === 'out' && !S.q.length) { st.lowered = true; B.work(st.u, true); }
        else if (S && S.phase !== 'stowed' && S.phase !== 'out') st.lowered = true;
      }
      // the people climb in while the boat hangs at the rail, some minutes before it is lowered
      if (st.swung && !st.loaded && this.m >= st.launch - 26 && this.crowd) {
        const S = B.live.get(st.u) || (st.u.spec.out ? B._start(st.u) : null);
        if (!S) continue;
        st.loaded = true;
        // (the covers were off long before)
        const b = S.L.boat, sp = st.u.spec;
        if (sp.covered && b.children[0]) { b.remove(b.children[0]); b.add(liveBoat(sp.type || 'std', false)); }
        S.load = this.crowd.boatLoad(b, LOADS[st.no] ?? 30, st.no === 1 ? 2 : 4, st.no === 7);
        S.no = st.no;
      }
    }
  }

  /** a boat has reached the water: it leaves the falls and rows away (in the outside world) */
  _afloat(S) {
    const b = S.L.boat;
    b.updateWorldMatrix(true, false);
    const pw = new THREE.Vector3().setFromMatrixPosition(b.matrixWorld).applyMatrix4(this.TA);
    this.outside.add(b);
    b.matrixAutoUpdate = true;
    b.position.copy(pw); b.position.y = WL - 0.35;
    b.rotation.set(0, 0, 0); b.scale.set(1, 1, 1);
    S.away = { p0: pw.clone(), side: S.u.spec.side, t: 0, seed: S.u.id };
    this.away.push(S);
  }

  _row(dtMin, dt) {
    const m = this.m;
    // after 02:20 one boat turns back for the people in the water, a lantern in its bow
    if (m >= END + 0.4 && !this.back && this.away.length && m < DAWN) {
      const S = this.away.find((q) => q.no === 14) || this.away[Math.min(this.away.length - 1, 3)];
      const c = new THREE.Vector3();
      this.crowd.seaCentre(c);
      const p0 = S.L.boat.position.clone(), to = c.clone().add(new THREE.Vector3(Math.sign(p0.x - c.x || 1) * 6, 0, Math.sign(p0.z - c.z || 1) * 5));
      this.back = { S, p0, to, via: c.clone(), saved: 0 };
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd9a0 }));
      lamp.position.set(4.1, 1.9, 0);
      S.L.boat.add(lamp);
    }
    for (const S of this.away) {
      if (this.back && S === this.back.S && m < DAWN) {
        const Bk = this.back, b = S.L.boat, k = smooth((m - END - 0.4) / (BACK_END - 2 - END - 0.4));
        // in a curve towards the people, then slowly through them
        const p = Bk.p0.clone().lerp(Bk.to, Math.min(1, k * 1.25)).lerp(Bk.via, Math.max(0, k * 1.25 - 1) * 2);
        const d = p.clone().sub(b.position);
        b.position.set(p.x, WL - 0.35 + Math.sin(this.t * 1.1) * 0.06, p.z);
        if (d.lengthSq() > 1e-6) b.rotation.set(0, Math.atan2(-d.z, d.x), Math.sin(this.t * 0.9) * 0.03);
        if (k > 0.55 && Bk.saved < 6) { const n = this.crowd.rescue(b.position, 3, 6 - Bk.saved); for (let i = 0; i < n; i++) S.load && this.crowd.boatAdd(S.load); Bk.saved += n; }
        continue;
      }
      const A = S.away, b = S.L.boat;
      A.t += dtMin;
      const k = smooth(A.t / 14), turn = smooth(A.t / 2.5);
      b.position.set(A.p0.x - 25 * k, WL - 0.35 + Math.sin(this.t * 1.1 + A.seed) * 0.06, A.p0.z + A.side * (170 + (A.seed % 5) * 22) * k);
      if (m >= DAWN) {
        // first light: rowing towards the Carpathia; the first boats are alongside her
        const C = this.carpathia.position, j = this.away.indexOf(S), kd = smooth((m - DAWN) / 14);
        const tgt = j < 2 ? new THREE.Vector3(C.x - 20 + 26 * j, WL - 0.35, C.z + 14) : new THREE.Vector3(C.x + (j - 6) * 22, WL - 0.35, C.z + 60 + (j % 3) * 30);
        b.position.lerp(tgt, j < 2 ? 1 : 0.25 + 0.5 * kd);
        b.position.y = WL - 0.35 + Math.sin(this.t * 1.1 + A.seed) * 0.06;
        b.rotation.set(0, j < 2 ? 0 : Math.atan2(-(C.z - b.position.z), C.x - b.position.x), 0);
        continue;
      }
      b.rotation.set(Math.sin(this.t * 0.8 + A.seed) * 0.02, -A.side * Math.PI / 2 * turn, Math.sin(this.t * 0.9 + A.seed * 2) * 0.03);
    }
    void dt;
  }

  _rocket() {
    // fired from the socket at the starboard bridge wing; a white star shell bursting high over the ship
    const side = this.rocketNo % 2 ? 1 : -1;
    const p0 = new THREE.Vector3(69.2, DECK_Y.boat + 1.4, side * 9.6).applyMatrix4(this.TA);
    const head = new THREE.Mesh(this._rhead ||= new THREE.SphereGeometry(0.45, 8, 6), this._rmat ||= new THREE.MeshBasicMaterial({ color: 0xfff6e0, fog: false }));
    head.position.copy(p0);
    this.outside.add(head);
    this.rockets.push({ head, p0, t: 0, top: 180 + Math.random() * 40, side, burst: 0 });
    this.sound.rocket(1.8);
  }

  _moveRockets(dt) {
    const Wk = this.wreck;
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const R = this.rockets[i];
      R.t += dt;
      if (R.t < 1.8) {
        const k = R.t / 1.8;
        R.head.position.set(R.p0.x + 8 * k, R.p0.y + R.top * (1 - (1 - k) * (1 - k)), R.p0.z + R.side * 6 * k);
        Wk?.trail.emit(R.head.position, 3, 1.5, 0.2, null, 0.6);
        continue;
      }
      if (!R.burst) {
        R.burst = 1; R.head.visible = false; R.c = R.head.position.clone();
        Wk?.stars.burst(R.c, 480, 44);
        Wk?.sparks.emit(R.c, 60, 14, 0.5, null, 1);
        if (Wk) { Wk.flash.position.copy(R.c).applyMatrix4(this.TAi); Wk.flashT = 3.2; }
      }
      // the stars burst again as they fall (a crackle of smaller stars)
      if (R.burst === 1 && R.t > 2.6) { R.burst = 2; for (let k = 0; k < 8; k++) Wk?.stars.burst(R.c.clone().add(new THREE.Vector3((Math.random() - 0.5) * 70, -15 - Math.random() * 30, (Math.random() - 0.5) * 70)), 34, 11); }
      if (R.t > 7) { this.outside.remove(R.head); this.rockets.splice(i, 1); }
    }
  }

  // ------------------------------------------------------------------ the forward funnel falls, the lights fail, the hull breaks

  _funnel() {
    this.funnelDone = true;
    const F = FUNNELS[0], L = F.height / Math.cos(F.rake), BY = DECK_Y.boat, cut = DECK_Y.roof - BY;
    for (const c of this.world.extAll) if (c.ec === 101) c.off = true;
    // it goes over to starboard about the starboard edge of its base (the stays on the port side part first)
    const g = new THREE.Group(), body = new THREE.Group();
    g.position.set(F.x, DECK_Y.roof, F.b);
    body.position.z = -F.b;
    body.rotation.z = F.rake;
    g.add(body);
    const part = (y0, y1, mat, sx = 1) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, y1 - y0, 28, 1, true), mat); m.scale.set(F.a * sx, 1, F.b * sx); m.position.y = (y0 + y1) / 2 - cut; body.add(m); };
    const [mb, mk, md] = this._funnelMats();
    part(cut, L * 0.755, mb); part(L * 0.755, L, mk); part(cut, L, md, 0.86);
    const rim = new THREE.Mesh(new THREE.RingGeometry(0.86, 1.0, 28).rotateX(-Math.PI / 2), md);
    rim.scale.set(F.a, 1, F.b); rim.position.y = L - cut; body.add(rim);
    this.shipLive.add(g);
    // the stump left standing: a ragged ring of black steel, open to the uptake below
    const sg = new THREE.CylinderGeometry(1, 1, 1.8, 28, 1, true), sp = sg.attributes.position;
    for (let i = 0; i < sp.count; i++) if (sp.getY(i) > 0) sp.setY(i, 0.9 - Math.random() * 1.3);
    sg.computeVertexNormals();
    const stump = new THREE.Mesh(sg, mk);
    stump.scale.set(F.a, 1, F.b); stump.position.set(F.x, DECK_Y.roof + 0.9, 0); stump.rotation.z = F.rake;
    // four stays from the collar to the deck: port ones part first and whip back
    const anchors = [[F.x + 9, -9, 0.3], [F.x - 9, -9, 0.42], [F.x + 9, 9, 1.0], [F.x - 9, 9, 1.25]].map(([x, z, snap]) => ({ a: new THREE.Vector3(x, DECK_Y.roof, z), snap, cut: null }));
    const stays = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(24), 3)), lineMat);
    stays.frustumCulled = false;
    this.shipLive.add(stump, stays);
    this.funnel = { g, body, t: 0, th: 0.12, w: 0.25, Lv: L - cut, stump, stays, anchors, hit: -1 };
    this.sound.groan(3);
  }

  /** the falling funnel, per frame: an inverted pendulum about its base edge, top first into the sea, then under */
  _funnelStep(dt) {
    const f = this.funnel, F = FUNNELS[0], Wk = this.wreck, TA = this.TA;
    f.t += dt;
    if (f.hit < 0) {
      f.w += 3.2 * Math.sin(f.th) * dt;                 // (3g/2L, quickened for the film's time-lapse)
      f.th += f.w * dt;
    } else {
      const s = f.t - f.hit;                            // in the sea: rolls on over its top, slides out and goes under
      f.w *= Math.exp(-dt * 2.5); f.th = Math.min(2.45, f.th + f.w * dt);
      f.g.position.z += dt * 4; f.g.position.y -= dt * (2 + 5 * s);
      if (s > 2.4) { f.g.visible = false; f.stays.visible = false; }
    }
    f.g.rotation.set(f.th, 0, -0.1 * Math.min(1, f.th));
    f.g.updateMatrixWorld(true);
    const top = new THREE.Vector3(0, f.Lv, 0).applyMatrix4(f.body.matrixWorld), collar = new THREE.Vector3(0, f.Lv * 0.62, 0).applyMatrix4(f.body.matrixWorld);
    // the stays: taut to the collar until they part, then the loose end whips back and drops to the deck
    const P = f.stays.geometry.attributes.position;
    f.anchors.forEach((A, i) => {
      if (!A.cut && f.th > A.snap) {
        A.cut = { p: collar.clone(), t: f.t };
        if (Wk) Wk.sparks.emit(collar.clone().applyMatrix4(TA), 40, 8, 1, null, 1);
        this.sound.groan?.(0.6);
      }
      let e = collar;
      if (A.cut) { const k = clamp01((f.t - A.cut.t) / 0.5); e = A.cut.p.clone().lerp(A.a.clone().add(new THREE.Vector3((A.a.x - F.x) * 0.15, -0.5, A.a.z * 0.1)), 1 - (1 - k) * (1 - k) * (1 - k)); e.y += Math.sin(k * 9) * (1 - k) * 2; }
      P.setXYZ(i * 2, A.a.x, A.a.y, A.a.z); P.setXYZ(i * 2 + 1, e.x, e.y, e.z);
    });
    P.needsUpdate = true;
    if (Wk) {
      // steam and soot out of the uptake where it tore off, a trail of smoke from its mouth
      if (f.t < 2.5 && Math.random() < dt * 20) Wk.steam.emit(new THREE.Vector3(F.x, DECK_Y.roof + 1.5, 0).applyMatrix4(TA), 2, 4, 2, null, 0.6);
      // over the edge: the rail and the boat-deck plating crushed and flung off
      if (!f.crush && f.th > 1.5) {
        f.crush = true; this.shake = Math.max(this.shake || 0, 3);
        this.sound.groan?.(2.5); this.sound.splash?.();
        if (this.crater) this.crater.visible = true;
        const hw = hullHalfWidth(F.x, DECK_Y.boat);
        for (let k = 0; k < 34; k++) {
          const z = 3 + Math.random() * (hw - 3), y = z < 7.5 ? DECK_Y.roof : DECK_Y.boat;
          const kind = Math.random() < 0.35 ? 'wood' : Math.random() < 0.5 ? 'hull' : 'steel';
          Wk.piece(new THREE.Vector3(F.x - 5 + Math.random() * 10, y + 0.6, z).applyMatrix4(TA),
            new THREE.Vector3(-3 + Math.random() * 6, 4 + Math.random() * 7, 1 + Math.random() * 6).transformDirection(TA).multiplyScalar(5 + Math.random() * 5), kind, 0.5 + Math.random() * 1.4, kind === 'wood' ? 0 : 0.7);
        }
        for (const z of [5, 9, 12, hw]) {
          const q = new THREE.Vector3(F.x, (z < 7.5 ? DECK_Y.roof : DECK_Y.boat) + 0.8, z).applyMatrix4(TA);
          Wk.sparks.emit(q, 70, 10, 1.2, null, 1);
          Wk.powder.emit(q, 30, 6, 1.4, null, 1.4);
          Wk.steam.emit(q, 8, 4, 1.5, null, 0.8);
        }
      }
      if (f.hit >= 0 && f.t - f.hit < 1.6 && Math.random() < dt * 30) { const q = top.clone().applyMatrix4(TA); q.y = WL + 0.2; Wk.spray.emit(q, 6, 5, 1.2, null, 0.8); Wk.powder.emit(q, 4, 4, 1.5, null, 1.2); }
    }
    // the top meets the sea: a fountain, the shock through the ship
    if (f.hit < 0 && top.y < this.seaLocalY(top.x, top.z) + 0.5) {
      f.hit = f.t; this.sound.splash(); this.shake = Math.max(this.shake || 0, 2.5);
      const q = top.clone().applyMatrix4(TA); q.y = WL + 0.3;
      if (Wk) { Wk.funnel(q); Wk.spray.emit(q, 250, 14, 2, null, 1.2); Wk.powder.emit(q, 50, 8, 2, null, 1.2); Wk.steam.emit(q, 40, 7, 2.2, null, 1.2); } // (spray reads dark at night: a pale cloud of mist over it)
    }
  }

  /** the falling funnel's own materials, seen from inside too (the shared ones stay as they are: no recompiling) */
  /**
   * Where the forward funnel comes down to starboard: the deck-house roof stove in beside its base, the boat deck torn
   * open out to the side, plates bent up round the holes, the rail gone (shown at the moment it strikes).
   */
  _crater() {
    const F = FUNNELS[0], [mb, mk, md] = this._funnelMats(), g = new THREE.Group();
    g.visible = false;
    let sd = 911;
    const rnd = () => ((sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0) / 4294967296);
    // a ragged hole: a fan of triangles with a jagged rim (x, z centre; half lengths; deck height)
    const hole = (cx, cz, ax, az, y) => {
      const n = 22, pos = [], rim = [];
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, r = 0.62 + rnd() * 0.45; rim.push([cx + Math.cos(a) * ax * r, cz + Math.sin(a) * az * r]); }
      for (let i = 0; i < n; i++) { const p0 = rim[i], p1 = rim[(i + 1) % n]; pos.push(cx, y, cz, p1[0], y, p1[1], p0[0], y, p0[1]); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, md); m.renderOrder = 1; g.add(m);
      // the plates round it, torn up and bent outward
      for (let i = 0; i < n; i += 1 + Math.floor(rnd() * 2)) {
        const [x, z] = rim[i], out = Math.atan2(z - cz, x - cx), w = 0.7 + rnd() * 1.4, h = 0.6 + rnd() * 1.3;
        const pl = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, h), rnd() < 0.7 ? mk : mb);
        pl.position.set(x, y + 0.05, z);
        pl.rotation.set(0, -out, 0); pl.rotateZ(0); pl.rotateX(-(0.5 + rnd() * 0.9)); // (hinged at the rim, standing up)
        pl.translateZ(h * 0.4);
        g.add(pl);
      }
    };
    hole(F.x + 1, 6, 4.2, 2.6, DECK_Y.roof + 0.04);                                   // the deck-house roof, stove in
    const hw = hullHalfWidth(F.x, DECK_Y.boat);
    hole(F.x - 1, (7.5 + hw) / 2 + 0.6, 5.4, (hw - 7.5) / 2 + 0.6, DECK_Y.boat + 0.05); // the boat deck, out to the side
    // the rail gone: a black gash along the edge
    const rail = new THREE.Mesh(new THREE.BoxGeometry(11, 1.3, 0.3), md);
    rail.position.set(F.x - 1, DECK_Y.boat + 0.6, hw + 0.05); g.add(rail);
    this.shipLive.add(g);
    this.crater = g;
  }

  _funnelMats() {
    if (!this._fm) {
      this._fm = [
        mats.funnelBuff.clone(),
        mats.funnelBlack.clone(),
        new THREE.MeshStandardMaterial({ color: 0x2a2622, roughness: 0.85, metalness: 0.2, side: THREE.DoubleSide }), // (the inside: sooty steel, not a black plug)
      ];
      for (const m of this._fm) { m.side = THREE.DoubleSide; m.name = (m.name || 'funnelInner') + 'Falling'; m.emissive?.setHex(0); }
      this._fm[0].color.setHex(0xc9a46a);
    }
    return this._fm;
  }

  _break() {
    this.broken = true;
    if (this.world.env.ocean?.uniforms?.uBreakX) this.world.env.ocean.uniforms.uBreakX.value = XB;
    this.P0 = P_BREAK.clone().applyMatrix4(this.TA);
    this.sound.groan(7);
    this.shake = 4;
    this.wreck?.breakUp();
    // whoever is still on board goes into the sea; a boat still on its falls goes down with the ship
    const B = this.interact.boats, R = B.rider;
    if (!this.cine && !(R && R.S.away)) {
      if (R) B.rider = null;
      this._overboard();
    }
  }

  /**
   * The deck streamer, when a zone it was rebuilding is swapped out, cuts the scene back to the children it had at the
   * start of the build: whatever the film added in the meantime (its lights, the outside world) would be gone – the
   * stern then went unlit. Put back what is missing.
   */
  _attach() {
    const sc = this.scene, W = this.wreck;
    for (const o of [this.outside, this.shipLive, W?.jets.mesh, W?.glow, W?.flash]) if (o && o.parent !== sc) sc.add(o);
  }

  _overboard() {
    const c = this.camera.position.clone().applyMatrix4(this.TA);
    this.drift = { p: new THREE.Vector3(c.x, Math.min(c.y, WL - 1.6), c.z) };
    this.world.sinkHold = true;
    this.world.culling = false;
  }

  _power() {
    const m = this.m;
    let p = 1;
    if (m >= 154 && m < 157.2) { const f = Math.sin(this.t * 31) * Math.sin(this.t * 7.3 + 1) * Math.sin(this.t * 2.1); p = f > 0.55 ? 0.08 : 0.78 + 0.22 * Math.sin(this.t * 13); }
    else if (m >= 157.2) p = 0;
    this.world.power = p;
    mats.lampGlow.emissiveIntensity = 3.4 * p;
    mats.windowLit.emissiveIntensity = 3.2 * p;
  }

  // ------------------------------------------------------------------ per frame

  update(dt) {
    if (!this.active || !this.ready) return;
    const W0 = this.world;
    if (this.speed === 'pause') dt = 0;
    if (this.cine) dt *= 1 - 0.4 * clamp01((this.t - 28.5) / 0.3) * clamp01((29.9 - this.t) / 0.3); // (the funnel going over: 0.6x for a second)
    this._attach();
    this.t += dt;
    // the night's clock: real time until the scraping is over, then compressed
    const m0 = this.m;
    this.m = clockAt(this.t);
    const dtMin = Math.max(0, this.m - m0);
    // the cut to first light: to black, the time jumps, up again
    if (this.m >= BACK_END && this.m < DAWN) {
      if (!this.fadeAt) { this.fadeAt = this.t; this.fadeEl.classList.add('show'); }
      this.m = BACK_END;
      if (this.t - this.fadeAt > 2.2) { this.m = DAWN; this._dawn(); }
    }
    const m = this.m;
    // the ship's transform
    let [ta, sa, la] = curve(KEYS_A, Math.max(0, m));
    const jt = this.t - HIT;
    if (jt > 0 && jt < 9) {
      const j = smooth(jt / 1.0) * Math.exp(-jt * 0.32);
      la -= 1.3 * j;
    }
    this.ta = ta; this.la = la;
    shipMatrix(this.TA, ta, sa, la);
    this.TAi.copy(this.TA).invert();
    this.qAi.setFromRotationMatrix(this.TAi);
    this.outside.matrix.copy(this.TAi);
    this.world.shipToWorld = this.TA;
    this.outside.matrixWorldNeedsUpdate = true;
    if (this.broken) {
      const [tb, db, lb] = curve(KEYS_B, m);
      this.tb = tb; this.lb = lb;
      this.TB.makeTranslation(-P_BREAK.x, -P_BREAK.y, -P_BREAK.z);
      _r.makeRotationX(-lb * D2R); this.TB.premultiply(_r);
      _r.makeRotationZ(-tb * D2R); this.TB.premultiply(_r);
      _r.makeTranslation(this.P0.x, this.P0.y - db, this.P0.z); this.TB.premultiply(_r);
      const oc = this.world.env.ocean?.uniforms?.uSternM; if (oc) oc.value.copy(this.TB).invert().multiply(this.TA); // (the sea's foam round the stern)
    }
    // events
    if (!this.hitDone && this.t >= HIT) this._collide();
    if (this.t < HIT + SCRAPE + 4) this._moveBerg(dt);
    else if (!this.bergGone) {
      // far astern now, out of the pictures (it was soon lost in the dark)
      this.bergGone = true;
      this.world.env.berg.mesh.position.set(-1500 - 520, 0, 420 - 140);
      this.spur.visible = false;
    }
    if (ENGINE.steam > 0 && this.t > HIT) ENGINE.steam = this.cine ? 0 : clamp01(1 - Math.max(0, m) / 25); // blowing off for the first 25 minutes (in the film a thinner plume)
    if (this.ice) for (const I of this.ice) { if (I.t >= 1 && I.big && !I.down) { I.down = true; const q = I.m.position.clone().applyMatrix4(this.TA); this.wreck?.powder.emit(q, 40, 4, 0.8, null, 1.3); this.wreck?.spray.emit(q, 10, 4, 1, null, 1); this.shake = Math.max(this.shake || 0, 0.7); }
      if (I.t < 1) { I.t += dt * 1.8; const k = clamp01(I.t); I.m.position.y = lerp(I.m.position.y, I.y1, k * k); I.m.position.z = lerp(I.m.position.z, I.z1, k); }
      else if ((I.b ?? 0) < 2) { I.b = (I.b ?? 0) + dt * 3.2; const n = Math.floor(I.b), u = I.b - n, h = (n === 0 ? 0.7 : 0.2) * (I.big ? 1 : 0.5); // (two hops, sliding on)
        I.m.position.y = I.y1 + (I.b < 2 ? Math.sin(Math.PI * u) * h : 0); I.m.position.x -= dt * 1.4 * (2 - Math.min(2, I.b)) / 2; I.m.rotation.x += dt * 1.8 * (2 - Math.min(2, I.b)); } }
    // only the sounds of the ship and the sea: the water roaring into the rooms when the camera is inside
    this.sound.band = null;
    this.sound.crowdLevel = 0;
    this.sound.rushLevel = this.director?.shot?.rush ?? 0;
    if (!this.funnelDone && (this.cine ? this.t >= 28.4 : m >= 150)) this._funnel();
    if (this.funnel && this.funnel.g.visible) this._funnelStep(dt);
    this._power();
    W0.starBoost = m >= 157.2 ? Math.min(7.5, W0.starBoost + dt * 2.0) : 5.5; // after the lights failed: strong moonlight so breakup & stern read clearly
    if (!this.broken && m >= 157) this._break();
    // the wreckage: ice off the berg while she grinds along it, the stern falling back, things sliding off her decks
    const Wk = this.wreck;
    if (Wk) {
      // the spur at work: steel and air torn out of the plating, the rents opening one by one, the sea pouring in
      const cxS = this.contactX;
      if (this.t > HIT - 0.6 && cxS > 56 && cxS < 128) {
        const hu = hullHalfWidth(cxS, WL - 6);
        Wk.grind(new THREE.Vector3(cxS, WL - 5.5 - Math.random() * 2, hu + 0.3).applyMatrix4(this.TA));
        if (Math.random() < dt * 8) this.shake = Math.max(this.shake || 0, 0.9);
      }
      const opened = this.damage.update(dt, cxS, this.touch?.x ?? 200);
      for (const R0 of opened) {
        this.sound.groan?.(1.2);
        const pr = new THREE.Vector3(R0.x0, R0.yc, hullHalfWidth(R0.x0, R0.yc) + 0.5).applyMatrix4(this.TA);
        Wk.bubbles.emit(pr, 90, 5, 1, null, 1.4);
        for (let k = 0; k < 4; k++) Wk.piece(pr, new THREE.Vector3(-1 + Math.random() * 2, -0.5 + Math.random(), 1.5 + Math.random() * 2), 'hull', 0.6 + Math.random() * 0.8); // (a plate burst open)
        this.shake = Math.max(this.shake || 0, 1.1);
      }
      for (const R0 of this.damage.rents) if (R0.open && R0.yc > 9 && this.t < 26.0 && Math.random() < dt * 28) {
        const x = R0.x0 - Math.random() * R0.len * R0.k, y = R0.yc + (Math.random() - 0.4) * 0.8;
        const q = new THREE.Vector3(x, y, hullHalfWidth(x, y) + 1.6).applyMatrix4(this.TA);
        Wk.spray.emit(q, 4, 6, 0.25, new THREE.Vector3(0, -0.05, -1).transformDirection(this.TA).multiplyScalar(2.2), 0.15);
      }
      // steam roaring off the safety valves after the blow: soft clouds drifting aft from the funnel tops
      if (this.t > HIT + 0.4 && this.t < 27.0) for (const F of FUNNELS.slice(0, 3)) if (Math.random() < dt * 26) {
        const q = new THREE.Vector3(F.x - 3, DECK_Y.roof + F.height - 1, 0).applyMatrix4(this.TA);
        Wk.steam.emit(q, 2, 2.5, 1.2, new THREE.Vector3(-3.5, 0.6, 0.4).transformDirection(this.TA).multiplyScalar(3.5), 0.4);
      }
      // the sea slopping over the forecastle into the well deck
      if (m > 105 && m < 150 && Math.random() < 0.9) for (let k = 0; k < 3; k++) {
        const x = 78 + Math.random() * 20, z = (Math.random() - 0.5) * 16, y = this.seaLocalY(x, z);
        if (y > DECK_Y.C - 0.5 && y < DECK_Y.B + 2) Wk.spray.emit(new THREE.Vector3(x, y, z).applyMatrix4(this.TA), 5, 3.5, 1.1, new THREE.Vector3(-1.5, 0, 0).transformDirection(this.TA), 0.8);
      }
      // the sea boiling round the stern where she goes in: a ring of foam, spray thrown up, and at the last a swirl
      if (this.broken && m > 158.8 && m < 161.2) {
        const last = clamp01((m - 159.8) / 0.8);
        for (let k = 0; k < 6 + Math.round(last * 6); k++) {
          const a = Math.random() * Math.PI * 2, r = (5 + Math.random() * 12) * (1 - 0.5 * last);
          Wk.spray.emit(new THREE.Vector3(this.P0.x + Math.cos(a) * r, WL + 0.1, this.P0.z + Math.sin(a) * r), 5, 3 + 4 * last, 0.8 + last, null, 0.8);
        }
        if (last > 0 && last < 1 && Math.random() < dt * 10) Wk.powder.emit(new THREE.Vector3(this.P0.x, WL + 0.5, this.P0.z), 6, 5, 1.2, null, 1);
        if (m > 160.55 && !this.goneDone) { this.goneDone = true; Wk.gone(this.P0); }
      }
      if (m < 130) for (const R0 of this.damage.rents) if (R0.open && Math.random() < dt * 22) Wk.inflow(this.damage.mouth(R0, new THREE.Vector3()).applyMatrix4(this.TA));
      // inside boiler room 6: the jets of the sea through the opened seams at the forward end, 2.5 m above the plates
      if (this.boilerReady && this.t > 23.4 && this.t < 40) for (let k = 0; k < 6; k++) {
        const x = 61.6 + Math.random() * 3.2, y = 3.9 + Math.random() * 0.6, hz = hullHalfWidth(x, y) - 0.5;
        Wk.jets.emit(new THREE.Vector3(x, y, hz).applyMatrix4(this.TA), 8, 3.4, 0.15, new THREE.Vector3(0, 0.1, -2.4).transformDirection(this.TA).multiplyScalar(2.4), 0.25);
      }
      if (!this.calved && this.t > HIT + 0.8) { this.calved = true; Wk.calve(this.berg, hullHalfWidth(Math.min(this.berg.x, 120), WL)); }
      if (this.t > HIT && this.t < HIT + SCRAPE) {
        const T0 = this.touch || { x: this.berg.x, y: WL + 1 }, cx = Math.max(-120, Math.min(126, T0.x));
        Wk.ice(new THREE.Vector3(cx, T0.y, hullHalfWidth(cx, T0.y) + 0.3).applyMatrix4(this.TA));
        if (Math.random() < 0.5) Wk.ice(new THREE.Vector3(cx + 3, T0.y + 2, hullHalfWidth(cx, T0.y) + 0.3).applyMatrix4(this.TA));
        Wk.sparks.emit(new THREE.Vector3(cx, T0.y, hullHalfWidth(cx, T0.y) + 0.2).applyMatrix4(this.TA), 20, 7, 0.8, new THREE.Vector3(-6, 1, 2).normalize().transformDirection(this.TA), 0.9); // (steel on ice: a stream of sparks)
        if (Math.random() < dt * 4) Wk.piece(new THREE.Vector3(cx, T0.y - 1, hullHalfWidth(cx, T0.y) + 0.4).applyMatrix4(this.TA), new THREE.Vector3(-1 + Math.random() * 3, 2 + Math.random() * 3, 2 + Math.random() * 2), 'hull', 0.5 + Math.random() * 0.7);
      }
      if (this.broken && !this.slammed && m >= 157.55) { this.slammed = true; Wk.slam(); this.shake = 2; }
      if (this.broken && m > 158.1 && m < 159.7 && Math.random() < dt * 14) Wk.slide();
      Wk.update(dt);
    }
    if (this.crowd && m < DAWN) this.crowd.update(dt, m);
    // the sea forcing its way in through the opened seams, seen from the rooms (cargo holds, mail room, squash court)
    if (Wk && this.director?.shot?.rush && m < 45) for (const R0 of this.damage.rents) if (R0.open && Math.random() < dt * 30) {
      const x = R0.x0 - Math.random() * R0.len, y = R0.yc + (Math.random() - 0.5) * 0.6, hz = hullHalfWidth(x, y) - 0.4;
      Wk.jets.emit(new THREE.Vector3(x, y, hz).applyMatrix4(this.TA), 10, 3.4, 0.2, new THREE.Vector3(0, 0.1, -2.4).transformDirection(this.TA).multiplyScalar(2.4), 0.3);
    }
    if (Wk && m > 160 && m < 163.5 && Math.random() < 0.6) {
      const p = new THREE.Vector3(this.P0.x - 40 + Math.random() * 50, WL + 0.1, (Math.random() - 0.5) * 22);
      Wk.spray.emit(p, 6, 2.5, 1, null, 0.8);
    }
    this.damage.g.visible = !this.director?.shot?.inside;
    this.world.noOutside = !!this.director?.shot?.inside; // (inside: no sky and sea through the walls; the water in the rooms stays) // (from inside the boiler room the plates outside would show through)
    this._updateFloods();
    // under water?
    const cam = this.camera.position, wy = cam.clone().applyMatrix4(this.TA).y;
    const under = this.drift ? this.drift.p.y < WL - 0.05 : wy < this.waterAt(cam) - 0.02;
    this.world.underwater = under;
    // under water in the film: clearer, greener water, a soft light on the camera (as a film crew would light it)
    const cineUnder = this.cine && under;
    this.world.underFog = cineUnder ? (this._uf ||= { color: new THREE.Color(0x02080d), density: 0.11 }) : null;
    if (Wk) {
      Wk.fill = cineUnder;
      if (cineUnder && !this.broken) {
        const ga = this.director?.shot?.glowAt;
        Wk.glow.color.setHex(ga ? 0x8fb4d8 : 0x5a9cb4); Wk.glow.intensity = ga ? 45 : 45;
        if (ga) Wk.glow.position.set(ga[0], ga[1], ga[2]); else Wk.glow.position.copy(this.camera.position).add(new THREE.Vector3(0, 5, 0));
      }
      else if (Wk.glowT <= 0) Wk.glow.color.setHex(0xff8a3a);
      Wk.drift(this.director?.pos || this.camera.position, cineUnder, this.t);
      // a cold fill light from the camera where the shot asks for it (the people on the dark stern)
      const fill = this.director?.shot?.fill;
      if (fill && Wk.flashT <= 0) { Wk.flash.color.setHex(this.director.shot.fillCol ?? 0xa8bcdc); Wk.flash.intensity = fill; const fp = Wk.flash.position.copy(this.camera.position).applyMatrix4(this.TA); fp.y += this.director.shot.fillUp ?? 8;
        fp.applyMatrix4(this.broken && this.m < END + 0.6 && this.director.shot.name !== 'Der Bruch' ? (this._TBi ||= new THREE.Matrix4()).copy(this.TB).invert() : this.TAi); // (the stern's pass: in its own frame)
      }
      else if (Wk.flashT > 0) Wk.flash.color.setHex(0xfff0dc);
      // the surface seen from below
      const sf = Wk.surf, cw = this.director?.pos || cam;
      sf.visible = cineUnder;
      if (cineUnder) { sf.position.set(cw.x, WL - 0.04, cw.z); sf.material.uniforms.uCam.value.copy(cw); sf.material.uniforms.uT.value = this.t; sf.material.uniforms.uLit.value = this.world.power ?? 0; sf.material.uniforms.uCol.value.copy(this._uf.color); }
      // the lantern of the boat that went back
      if (this.back && m < DAWN && m > END + 0.4 && Wk.glowT <= 0) {
        Wk.glow.color.setHex(0xffc070); Wk.glow.intensity = 90;
        Wk.glow.position.set(4.1, 2.2, 0).applyMatrix4(this.back.S.L.boat.matrix).applyMatrix4(this.TAi);
      }
    }
    const Rv = this.cine ? null : this.interact.boats.rider;
    this.world.viewLabel = this.drift ? ['Nordatlantik', under ? 'Unter Wasser' : 'Im Wasser'] : Rv && Rv.S.away ? ['Rettungsboot', 'auf dem Nordatlantik'] : null;
    this.underEl.classList.toggle('show', under);
    this.sound.muffle(under);
    // the end
    if (m >= DAWN_END - 0.1 && !this.endAt) this.endAt = this.t + 1.0;
    if (this.endAt && this.t >= this.endAt && !this.endEl) this._end();
    // clock (after 02:20 the film's time runs faster, to the boat that went back about 03:00)
    const shown = Math.min(m, END);
    const total = 23 * 3600 + 40 * 60 + shown * 60, h = Math.floor(total / 3600) % 24, mi = Math.floor(total / 60) % 60;
    const txt = `${pad(h)}:${pad(mi)}`;
    if (txt !== this._txt) { this._txt = txt; this.clockT.textContent = txt; }
    const key = this.ui.controls?.touch ? '' : ' (U)';
    const sp = this.speed === 'pause' ? '❚❚ angehalten' + key : '';
    if (sp !== this._sp) { this._sp = sp; this.clockS.textContent = sp; }
  }

  /** after the visitor's own update: camera in the world frame (rowing away, in the water), shaking, the end */
  lateUpdate(dt) {
    if (!this.active) return;
    if (!this.ready) dt = 0;
    const p = this.player, cam = this.camera;
    if (this.cine) {
      if (this._warmInside) { const P = this._warmAt || [83.2, 8.3, -6.0, 90, 6.8, 1.5]; cam.position.set(P[0], P[1], P[2]); cam.lookAt(P[3], P[4], P[5]); cam.updateMatrixWorld(); p.pos.x = P[0]; p.pos.y = P[1] - 1.6; p.pos.z = P[2]; this.world.noOutside = false; this.outside.visible = true; this.world.updateVisibility(cam.position); return; } // (the Marconi room: its light and lamp shadows are made now)
      const cut = this.director.apply(cam, dt);
      if (this.shake > 0) {
        this.shake = Math.max(0, this.shake - dt);
        const a = Math.min(1, this.shake / 2.2) * 0.038, T = this.t;
        const n1 = Math.sin(T * 19.1) + 0.5 * Math.sin(T * 13.3 + 1.3);
        const n2 = Math.sin(T * 17.7 + 2.1) + 0.5 * Math.sin(T * 11.9 + 0.4);
        const n3 = Math.sin(T * 14.3 + 4.2) + 0.5 * Math.sin(T * 21.9 + 2.7);
        cam.position.x += n1 * a; cam.position.y += n2 * a;
        cam.rotateZ(n3 * a * 0.05); cam.rotateX(n1 * a * 0.025);
      }
      cam.updateMatrixWorld();
      // the sounds follow the camera
      p.pos.x = cam.position.x; p.pos.y = cam.position.y - 1.6; p.pos.z = cam.position.z;
      if (cut) this.world.updateVisibility(cam.position); // (a cut: the right rooms and details at once)
      this.world.interior.visible = false; // (the film is all outside: the rooms are not drawn, nor compiled – the streamer may still be building them)
      if (this.m > END + 0.6) { this.world.shipGone = true; this.world.interior.visible = false; this.world.exterior.visible = false; this.shipLive.visible = false; this.interact.boats.root.visible = this.away.length > 0; }
      return;
    }
    // the horizon stays level in a boat, in the water and in flight; walking on deck one sees it tilt
    const R = this.interact.boats.rider, world = (R && R.S.away) || this.drift || (p.mode === 'fly' && !R);
    if (this.drift) {
      const D = this.drift.p;
      D.y = Math.max(WL - 16, D.y - dt * 0.35);
      D.x += Math.sin(this.t * 0.3) * dt * 0.2;
      const q = D.clone().applyMatrix4(this.TAi);
      p.setFlyPose(q.x, q.y, q.z);
    }
    if (world) {
      // the horizon stays level: the visitor's yaw / pitch (written by the player every frame) are meant in the
      // world, not on the tilting ship – turn them by the inverse of the ship's rotation
      cam.quaternion.premultiply(this.qAi);
      if ((R && R.S.away) || this.drift) { this.world.culling = false; this.world.sinkHold = true; }
    }
    if (this.shake > 0) {
      this.shake -= dt;
      const a = Math.min(1, this.shake / 3) * 0.035;
      cam.position.x += (Math.random() - 0.5) * a; cam.position.y += (Math.random() - 0.5) * a;
      cam.rotateZ((Math.random() - 0.5) * a * 0.3);
    }
    cam.updateMatrixWorld();
    // the wreck is far below: stop drawing it
    if (this.m > END + 0.6) { this.world.interior.visible = false; this.world.exterior.visible = false; this.shipLive.visible = false; this.interact.boats.root.visible = this.away.length > 0; }
  }

  /** a line of text under the picture, like a title in a film (times, what happens) */
  caption(text) {
    let e = this.capEl;
    if (!e) { e = this.capEl = document.createElement('div'); e.className = 'cine-cap'; document.body.append(e); }
    e.textContent = text;
    e.classList.remove('show'); void e.offsetWidth; e.classList.add('show');
    clearTimeout(this._capT);
    this._capT = setTimeout(() => e.classList.remove('show'), 3200);
  }

  /** the film's grade: deep blacks, cool shadows, warm lights, grain, a heavy vignette; teal under water */
  _grade(P) {
    if (!this.cine) return;
    const u = this.world.underwater;
    P.contrast = u ? 1.1 : 1.12;
    P.saturation = u ? 1.05 : 0.8;
    P.vignette = 0.38;
    P.grain = 0.028;
    P.bloom = u ? 0.25 : 0.42; P.bloomThreshold = 0.8; P.bloomKnee = 0.7;
    P.exposure *= (u ? 1.15 : 1.45) * (this.director?.shot?.expo ?? 1);
    if (this.m >= DAWN) { P.contrast = 1.2; P.saturation = 0.7; P.vignette = 0.35; P.grain = 0.022; P.exposure *= 0.6; P.bloom = 0.5; P.lift.setRGB(0.04, 0.05, 0.1); P.gain.setRGB(1.08, 0.86, 0.68); return; }
    if (this.director?.shot?.cold) { P.exposure *= 1.18; P.contrast = 1.14; P.gain.setRGB(0.93, 0.95, 1.04); P.lift.setRGB(0.018, 0.024, 0.038); return; }
    if (u) { P.lift.setRGB(0.0, 0.02, 0.03); P.gain.setRGB(0.82, 1.02, 1.06); }
    else { P.lift.setRGB(0.014, 0.020, 0.034); P.gain.setRGB(1.06, 1.01, 0.94); }
  }

  // ------------------------------------------------------------------ drawing: after the break the stern is a second pass

  renderScene(r, scene, cam) {
    if (!this.active || !this.broken || this.m > END + 0.6) { r.render(scene, cam); return; }
    const kids = scene.children, vis = kids.map((c) => c.visible), outside = this.outside;
    const shipOnly = (on) => { kids.forEach((c, i) => { if (c === outside) c.visible = !on; else if (!c.isLight && !c.isCamera) c.visible = on && vis[i]; }); };
    const ac = r.autoClear, sh = r.shadowMap.autoUpdate, bg = scene.background;
    try {
      // 1. the outside world (sea, sky, water in the hull)
      shipOnly(false);
      r.render(scene, cam);
      r.autoClear = false; r.shadowMap.autoUpdate = false;
      scene.background = null; // (a colour background would clear the picture again)
      // 2. the bow section
      shipOnly(true);
      r.clippingPlanes = [this._pBow ||= new THREE.Plane(new THREE.Vector3(1, 0, 0), -XB)];
      r.render(scene, cam);
      // 3. the stern section, through a camera moved by the inverse of its motion relative to the bow
      const Rel = new THREE.Matrix4().copy(this.TAi).multiply(this.TB);
      const c2 = (this._cam2 ||= (() => { const c = new THREE.PerspectiveCamera(); c.matrixAutoUpdate = false; c.matrixWorldAutoUpdate = false; return c; })());
      c2.projectionMatrix.copy(cam.projectionMatrix); c2.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
      c2.near = cam.near; c2.far = cam.far;
      c2.matrixWorld.copy(Rel).invert().multiply(cam.matrixWorld);
      c2.matrixWorldInverse.copy(c2.matrixWorld).invert();
      c2.matrix.copy(c2.matrixWorld);
      r.clippingPlanes = [this._pStern ||= new THREE.Plane(new THREE.Vector3(-1, 0, 0), XB)];
      r.render(scene, c2);
      // 4. the torn edges of both halves, reaching into the gap (not cut)
      if (this.wreck) {
        r.clippingPlanes = [];
        const fb = this.wreck.fxBow, fs = this.wreck.fxStern;
        fb.fog = fs.fog = scene.fog;
        r.render(fb, cam);
        r.render(fs, c2);
      }
    } finally {
      r.clippingPlanes = [];
      r.autoClear = ac; r.shadowMap.autoUpdate = sh; scene.background = bg;
      kids.forEach((c, i) => { c.visible = vis[i]; });
    }
  }

  // ------------------------------------------------------------------ first light: 04:10, the Carpathia

  _dawn() {
    const W = this.world;
    W.nightOverride = 0.52;
    W.sunDirOverride = new THREE.Vector3(0.82, 0.035, -0.56).normalize();
    this.carpathia.traverse((o) => { if (o.isPoints && o.material.blending === THREE.AdditiveBlending) o.material.opacity = 0.25; }); // (the lights pale in the morning)
    W.starBoost = 1;
    this.carpathia.position.set(300, WL - 0.4, -330);
    this.carpathia.rotation.y = 2.2;
    this.carpathia.visible = true;
    this.iceField.visible = true;
    this.world.env.berg.mesh.position.set(-640, 0, 260);
    this.crowd.sea.mesh.visible = false;
    if (this.crowd.sea.outline) this.crowd.sea.outline.visible = false;
    for (const R of this.rockets) this.outside.remove(R.head);
    this.rockets.length = 0;
    this.sound.crowdLevel = 0;
    setTimeout(() => {
      this.fadeEl.firstChild.textContent = '04:10 · Die Carpathia nimmt die Überlebenden auf';
      this.fadeEl.classList.remove('show');
      this.fadeEl.classList.add('title');
      setTimeout(() => this.fadeEl.classList.remove('title'), 5200);
    }, 300);
  }

  // ------------------------------------------------------------------ the end

  _end() {
    const e = (this.endEl = document.createElement('div'));
    e.className = 'sink-end';
    e.innerHTML = '<div class="row"><button type="button" data-a="again">Noch einmal</button><button type="button" data-a="tour">Zum Rundgang</button></div>';
    e.addEventListener('click', (ev) => {
      const a = ev.target?.dataset?.a;
      if (!a) return;
      const q = new URLSearchParams(location.search);
      if (a === 'again') q.set('untergang', '1'); else q.delete('untergang');
      location.search = q.toString();
    });
    document.body.append(e);
    requestAnimationFrame(() => e.classList.add('show'));
    try { document.exitPointerLock?.(); } catch { /* not locked */ }
  }
}
