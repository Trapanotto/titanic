// Sound, generated in the browser (Web Audio, no files): sea and wind on the open decks, the engines, boilers and
// dynamos below, footsteps by floor covering, the trio in the Reception Room, and the one-shot sounds of the things
// that can be operated (telegraph bell, ship's bell, whistle, Morse spark).
import { DECK_Y } from '../core/constants.js';
import { ENGINE } from '../core/engine.js';

const STORE_KEY = 'titanic.ton';
const MUSIC = { x: 33.6, z: -12.0, deck: 'D', range: 30 };

// --- the waltz of the trio (own tune, D major, 3/4): melody as [midi, beats] per bar, chords for the accompaniment
const CH = {
  D: { b: 50, c: [66, 69, 74] }, Bm: { b: 47, c: [66, 71, 74] }, G: { b: 43, c: [67, 71, 74] },
  A7: { b: 45, c: [64, 67, 73] }, Em: { b: 52, c: [64, 67, 71] },
};
const WALTZ = [
  ['D', [[78, 2], [76, 1]]], ['Bm', [[74, 2], [71, 1]]], ['G', [[79, 2], [78, 1]]], ['A7', [[76, 3]]],
  ['D', [[78, 2], [81, 1]]], ['Bm', [[78, 2], [74, 1]]], ['Em', [[76, 1], [79, 1], [76, 1]]], ['A7', [[73, 3]]],
  ['D', [[74, 2], [78, 1]]], ['G', [[83, 2], [79, 1]]], ['D', [[81, 2], [78, 1]]], ['A7', [[76, 3]]],
  ['G', [[79, 1], [78, 1], [76, 1]]], ['D', [[78, 2], [74, 1]]], ['A7', [[76, 2], [73, 1]]], ['D', [[74, 3]]],
];
const BEAT = 0.42;

// --- the band on the boat deck in the night of 14 April: ragtime to keep spirits up, waltzes, and at the end the hymn
// a rag of our own (C major, 2/4, quarter = 1 beat): bars of [chord, melody [midi, beats]], 0 = rest
const RCH = {
  C: { b: 48, c: [64, 67, 72] }, F: { b: 41, c: [65, 69, 72] }, G7: { b: 43, c: [65, 67, 71] },
  A7: { b: 45, c: [64, 67, 73] }, D7: { b: 50, c: [66, 69, 72] },
};
const RAG = [
  ['C', [[72, 0.5], [76, 0.25], [79, 0.5], [76, 0.25], [84, 0.5]]], ['C', [[83, 0.25], [84, 0.25], [81, 0.5], [79, 1]]],
  ['A7', [[76, 0.5], [73, 0.25], [76, 0.5], [79, 0.25], [81, 0.5]]], ['D7', [[78, 0.5], [81, 0.25], [78, 0.25], [74, 1]]],
  ['G7', [[79, 0.25], [77, 0.25], [74, 0.5], [71, 0.25], [74, 0.25], [77, 0.5]]], ['G7', [[79, 0.5], [77, 0.25], [76, 0.25], [74, 1]]],
  ['C', [[76, 0.25], [79, 0.25], [84, 0.5], [83, 0.25], [84, 0.25], [88, 0.5]]], ['C', [[84, 1], [72, 0.5], [0, 0.5]]],
  ['F', [[81, 0.5], [77, 0.25], [81, 0.5], [84, 0.25], [81, 0.5]]], ['F', [[81, 0.25], [82, 0.25], [81, 0.5], [77, 1]]],
  ['C', [[79, 0.5], [76, 0.25], [79, 0.5], [84, 0.25], [83, 0.5]]], ['A7', [[81, 0.5], [79, 0.25], [76, 0.25], [73, 1]]],
  ['D7', [[74, 0.25], [78, 0.25], [81, 0.5], [84, 0.25], [81, 0.25], [78, 0.5]]], ['G7', [[79, 0.5], [77, 0.25], [74, 0.25], [71, 1]]],
  ['C', [[72, 0.25], [76, 0.25], [79, 0.5], [84, 0.5], [79, 0.5]]], ['C', [[72, 1], [0, 1]]],
];
const RAG_BEAT = 0.4;  // (a slow drag, as a ship's band would play it on deck)
// "Nearer, My God, to Thee" (Bethany, Lowell Mason 1856; G major, 6/4): bars of [[chords per half bar], melody]
const HCH = {
  G: { b: 43, c: [59, 62, 67] }, C: { b: 48, c: [60, 64, 67] }, D: { b: 50, c: [62, 66, 69] }, D7: { b: 50, c: [60, 66, 69] }, Em: { b: 52, c: [59, 64, 67] },
};
const HL1 = [[71, 2], [69, 1], [67, 2], [67, 1]], HL2 = [[64, 3], [62, 3]];
const HYMN = [
  [['G', 'G'], HL1], [['C', 'G'], HL2], [['G', 'D'], [[67, 2], [71, 1], [69, 3]]], [['D', 'D'], [[69, 6]]],
  [['G', 'G'], HL1], [['C', 'G'], HL2], [['G', 'D7'], [[67, 2], [71, 1], [69, 3]]], [['G', 'G'], [[67, 6]]],
  [['G', 'C'], [[74, 2], [74, 1], [76, 2], [74, 1]]], [['G', 'Em'], [[71, 3], [67, 3]]],
  [['D', 'G'], [[74, 2], [72, 1], [71, 2], [71, 1]]], [['G', 'D'], [[71, 3], [69, 3]]],
  [['G', 'G'], HL1], [['C', 'G'], HL2], [['G', 'D7'], [[67, 2], [71, 1], [69, 3]]], [['G', 'G'], [[67, 6]]],
];
const HYMN_BEAT = 0.78;
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

const MORSE = { C: '-.-.', Q: '--.-', D: '-..', E: '.', M: '--', G: '--.', Y: '-.--', S: '...', O: '---' };

export class Sound {
  constructor(world, player) {
    this.world = world;
    this.player = player;
    this.ctx = null;
    this.muted = false;
    try { this.muted = localStorage.getItem(STORE_KEY) === 'aus'; } catch { /* private mode */ }
    this._timer = 0;
    this._stride = 0;
    this._foot = 1;
    this._bar = 0;
    this._barAt = 0;
    this._busyUntil = 0;
    const unlock = () => this.unlock();
    for (const ev of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(ev, unlock, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) this.ctx.suspend?.(); else if (!this.muted) this.ctx.resume?.();
    });
  }

  /** Browsers allow sound only after a click, key press or touch: build the graph then. */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended' && !this.muted && !document.hidden) this.ctx.resume?.(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { this.ctx = new AC(); this._build(); } catch (e) { console.warn('[ton]', e); this.ctx = null; }
  }

  /** Switch the sound on/off; returns true when it is on. */
  toggle() {
    this.muted = !this.muted;
    try { localStorage.setItem(STORE_KEY, this.muted ? 'aus' : 'an'); } catch { /* ignore */ }
    this.unlock();
    if (this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.9, this.ctx.currentTime, 0.05);
      if (!this.muted) this.ctx.resume?.();
    }
    return !this.muted;
  }

  // ------------------------------------------------------------------ graph

  _noise(seconds, brown) {
    const c = this.ctx, n = Math.floor(c.sampleRate * seconds), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
    }
    if (brown) { // loop without a click: fade the end into the start
      const f = Math.floor(c.sampleRate * 0.05);
      for (let i = 0; i < f; i++) { const k = i / f; d[n - f + i] = d[n - f + i] * (1 - k) + d[i] * k; }
    }
    return buf;
  }

  _loop(buf, rate = 1) {
    const s = this.ctx.createBufferSource();
    s.buffer = buf; s.loop = true; s.playbackRate.value = rate; s.start();
    return s;
  }

  _filter(type, f, q = 0.7) {
    const b = this.ctx.createBiquadFilter();
    b.type = type; b.frequency.value = f; b.Q.value = q;
    return b;
  }

  _gain(v) { const g = this.ctx.createGain(); g.gain.value = v; return g; }

  _osc(type, f) { const o = this.ctx.createOscillator(); o.type = type; o.frequency.value = f; o.start(); return o; }

  /** chain(a, b, c) connects a -> b -> c and returns the last node */
  _chain(...nodes) { for (let i = 0; i < nodes.length - 1; i++) nodes[i].connect(nodes[i + 1]); return nodes[nodes.length - 1]; }

  _build() {
    const c = this.ctx;
    this.master = this._gain(this.muted ? 0 : 0.9);
    const comp = c.createDynamicsCompressor();
    this.muffleF = this._filter('lowpass', 20000, 0.5);
    this._chain(this.master, this.muffleF, comp, c.destination);
    this.white = this._noise(2, false);
    this.brown = this._noise(4, true);
    const L = (this.layer = {});
    const out = (name) => { const g = this._gain(0); g.connect(this.master); L[name] = g; return g; };

    // sea: slow wash against the hull + hiss of the bow wave
    const sea = out('sea');
    const swell = this._gain(0.6);
    this._chain(this._osc('sine', 0.09), this._gain(0.35), swell.gain);
    this._chain(this._loop(this.brown), this._filter('lowpass', 480), swell, sea);
    this._chain(this._loop(this.white, 0.9), this._filter('bandpass', 1500, 0.5), this._gain(0.05), swell);

    // wind: band of noise that wanders
    const wind = out('wind');
    const wf = this._filter('bandpass', 520, 1.4);
    this._chain(this._osc('sine', 0.13), this._gain(210), wf.frequency);
    this._chain(this._loop(this.white, 0.7), wf, wind);

    // reciprocating engines: low rumble that beats with the cranks, a hum on the hull and a hiss on each stroke
    const eng = out('engine');
    const pulse = this._gain(0.55);
    this.beat = this._osc('sine', 2.67);
    this._chain(this.beat, this._gain(0.45), pulse.gain);
    this._chain(this._loop(this.brown, 0.8), this._filter('lowpass', 110), pulse, eng);
    this._chain(this._osc('sine', 41), this._gain(0.22), pulse);
    this._chain(this._osc('sine', 61.5), this._gain(0.1), pulse);
    this._chain(this._loop(this.white), this._filter('highpass', 2600), this._gain(0.035), pulse);

    // boiler rooms: roar of the fires and the forced draught
    const boil = out('boiler');
    this._chain(this._loop(this.brown, 1.3), this._filter('bandpass', 190, 0.5), boil);
    this._chain(this._loop(this.white, 0.6), this._filter('lowpass', 900), this._gain(0.06), boil);

    // dynamos: steady whine
    const dyn = out('dynamo');
    this._chain(this._osc('sawtooth', 196), this._filter('lowpass', 620), this._gain(0.12), dyn);
    this._chain(this._osc('sine', 98), this._gain(0.25), dyn);

    this.music = out('music');
    {
      // the band plays in the open, against the deck houses: a short, dark reverb
      const len = Math.round(c.sampleRate * 1.6), ir = c.createBuffer(2, len, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2) * (i < 40 ? i / 40 : 1); }
      const conv = c.createConvolver(); conv.buffer = ir;
      this.musicIn = this._gain(1);
      const dry = this._gain(0.75), wet = this._gain(0.4), damp = this._filter('lowpass', 3200, 0.5);
      this.musicIn.connect(dry); dry.connect(this.music);
      this.musicIn.connect(conv); conv.connect(damp); damp.connect(wet); wet.connect(this.music);
    }
    // a crowd, far off: voices (sawtooth through a vowel formant), each swelling and falling on its own
    this.voiceBus = this._gain(0);
    this._chain(this.voiceBus, this._filter('lowpass', 2400, 0.6), this.master);
    this.voices = [];
    for (let i = 0; i < 9; i++) {
      const o = this._osc('sawtooth', 200 + Math.random() * 260), f = this._filter('bandpass', 700 + Math.random() * 700, 3.5), g = this._gain(0);
      const vib = this._osc('sine', 4.5 + Math.random() * 2), vg = this._gain(4);
      vib.connect(vg); vg.connect(o.frequency);
      this._chain(o, f, g, this.voiceBus);
      this.voices.push({ o, f, g });
    }
    this._chain(this._loop(this.brown, 1.1), this._filter('bandpass', 420, 0.9), this._gain(0.5), this.voiceBus); // the murmur under them
    // the sea forcing its way in: a heavy roar with a hiss on top, pulsing a little
    this.rush = this._gain(0);
    this.rush.connect(this.master);
    const rp = this._gain(0.8);
    this._chain(this._osc('sine', 0.7), this._gain(0.25), rp.gain);
    this._chain(this._loop(this.brown, 0.9), this._filter('lowpass', 380, 0.6), rp, this.rush);
    this._chain(this._loop(this.white, 1.0), this._filter('bandpass', 1800, 0.7), this._gain(0.12), this.rush);
    this.fx = this._gain(1);
    this.fx.connect(this.master);
  }

  // ------------------------------------------------------------------ per frame

  update(dt) {
    const c = this.ctx, p = this.player;
    if (!c || this.muted || c.state !== 'running') return;
    const st = this.world.state, pos = p.pos;

    // footsteps
    if (p.mode === 'walk' && p.grounded && p.speed > 0.6) {
      this._stride += p.speed * dt;
      const len = p.speed > 3.2 ? 1.05 : 0.74;
      if (this._stride >= len) { this._stride = 0; this._step(st); }
    } else this._stride = 0.5;

    this._timer -= dt;
    if (this._timer > 0) return;
    this._timer = 0.12;
    const t = c.currentTime, L = this.layer, set = (g, v) => g.gain.setTargetAtTime(v, t, 0.35);
    const outside = !st.inside, h = pos.y;
    const sp = ENGINE.speed;

    // sea and wind
    const nearSea = clamp01(1 - (h - 12) / 45);
    // (less hiss: the sea is a soft wash, on the calm night of 14 April hardly more than a murmur; the wind is the ship's own
    // headwind and dies away when she stops)
    const calm = st.night ? 0.35 : 0.7;
    set(L.sea, (outside ? 0.06 + 0.14 * nearSea : h > DECK_Y.C - 1 ? 0.008 : 0) * calm);
    set(L.wind, outside ? (0.015 + 0.03 * clamp01((h - 20) / 40)) * calm + 0.025 * sp : 0);

    // machinery (falls off with distance; a faint tremor everywhere inside the lower decks)
    const yT = DECK_Y.tank, dy = (h - yT) * 1.6;
    const near = (x, z, range) => { const d = Math.hypot(pos.x - x, dy, pos.z - z); const k = clamp01(1 - d / range); return k * k; };
    const tremor = st.inside ? (h < DECK_Y.E ? 0.07 : h < DECK_Y.C ? 0.035 : 0.012) : 0.006;
    set(L.engine, Math.pow(sp, 0.7) * Math.max(0.8 * near(-33, 0, 46), tremor));
    this.beat.frequency.setTargetAtTime(Math.max(0.05, 2.67 * sp), t, 0.5);
    const bx = Math.max(-18, Math.min(60, pos.x)); // boiler rooms run from x -18 to 60
    set(L.boiler, 0.42 * near(bx, 0, 24));
    set(L.dynamo, 0.07 * near(-62, 0, 20));

    // the trio in the Reception Room (D deck)
    // (in the night of 14 April the band plays on the boat deck: this.band, set by app/sinking.js)
    const M = this.band || MUSIC, my = M.y ?? DECK_Y[M.deck];
    const md = Math.hypot(pos.x - M.x, pos.z - M.z);
    const mk = this.band === null ? 0 : Math.abs(h - my) < (M.y !== undefined ? 6 : 2.2) && (M.y !== undefined || st.inside) ? clamp01(1 - md / M.range) : 0;
    // (the film: the band is heard over the pictures, as a score; nearer when the camera is with them)
    const mv = Math.max(mk * mk, this.band ? (this.bandScore ?? 0) : 0);
    set(this.music, 0.5 * mv);
    if (mv > 0) {
      const tune = this.band?.tune || 'waltz';
      if (tune !== this._tune) { this._tune = tune; this._bar = 0; }
      if (this._barAt < t) this._barAt = t + 0.1;
      while (this._barAt < t + 0.5) {
        if (tune === 'rag') { this._playRag(this._bar, this._barAt); this._barAt += 2 * RAG_BEAT; this._bar = (this._bar + 1) % RAG.length; }
        else if (tune === 'hymn') { this._playHymn(this._bar, this._barAt); this._barAt += 6 * HYMN_BEAT; this._bar = (this._bar + 1) % HYMN.length; }
        else { this._playBar(this._bar % WALTZ.length, this._barAt); this._barAt += 3 * BEAT; this._bar = (this._bar + 1) % WALTZ.length; }
      }
    }
    // water rushing into the rooms
    this.rush.gain.setTargetAtTime((this.rushLevel ?? 0) * 0.55, t, 0.4);
    // the crowd
    const vl = this.crowdLevel ?? 0;
    this.voiceBus.gain.setTargetAtTime(vl * 0.05, t, 0.6);
    if (vl > 0) for (const V of this.voices) {
      if (Math.random() < 0.25) {
        const on = Math.random() < 0.25 + 0.5 * vl;
        V.g.gain.setTargetAtTime(on ? 0.3 + Math.random() * 0.7 : 0, t, on ? 0.15 : 0.4);
        V.o.frequency.setTargetAtTime((this.crowdPitch ?? 1) * (220 + Math.random() * 300), t, 0.25 + Math.random() * 0.4);
        V.f.frequency.setTargetAtTime(650 + Math.random() * 900, t, 0.3);
      }
    }
  }

  // ------------------------------------------------------------------ notes and one-shots

  /** tone with an envelope into `dest`; opts: type, attack, decay (exponential tail) or hold + release, vibrato, cutoff */
  _bow(dest, f, at, dur, vol, o = {}) {
    const c = this.ctx, g = c.createGain(), lp = c.createBiquadFilter(), end = at + dur + (o.release ?? 0.35) + 0.05;
    const a = o.attack ?? 0.12, cut = o.cutoff ?? 2600;
    lp.type = 'lowpass'; lp.Q.value = 0.9;
    lp.frequency.setValueAtTime(cut * 0.35, at);
    lp.frequency.linearRampToValueAtTime(cut, at + a * 1.5);           // the bow bites, the tone opens
    lp.frequency.setValueAtTime(cut, at + dur);
    lp.frequency.linearRampToValueAtTime(cut * 0.5, end);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(vol, at + a);
    g.gain.setValueAtTime(vol * 0.9, at + dur);
    g.gain.linearRampToValueAtTime(0.0001, end);
    const vib = c.createOscillator(), vg = c.createGain();             // vibrato, coming in after the attack
    vib.frequency.value = 5 + Math.random() * 0.8;
    vg.gain.setValueAtTime(0, at); vg.gain.linearRampToValueAtTime(f * (o.vib ?? 0.005), at + Math.min(dur, 0.35));
    vib.connect(vg);
    for (const det of [-7, 0, 6]) {                                    // an ensemble, not one oscillator
      const osc = c.createOscillator();
      osc.type = 'sawtooth'; osc.frequency.value = f; osc.detune.value = det + (Math.random() - 0.5) * 3;
      vg.connect(osc.frequency);
      osc.connect(lp);
      osc.start(at); osc.stop(end);
    }
    const body = c.createBiquadFilter();                               // the wooden body: a soft resonance
    body.type = 'peaking'; body.frequency.value = 520; body.Q.value = 1.2; body.gain.value = 4;
    lp.connect(body); body.connect(g); g.connect(dest);
    vib.start(at); vib.stop(end);
  }

  /** a plucked or struck note (cello pizzicato, piano): bright attack, a dying tone with its octave */
  _pluck(dest, f, at, dur, vol) {
    this._tone(dest, f, at, dur, vol, { type: 'triangle', attack: 0.004 });
    this._tone(dest, f * 2, at, dur * 0.5, vol * 0.25, { type: 'sine', attack: 0.004 });
  }

  _tone(dest, f, at, dur, vol, o = {}) {
    const c = this.ctx, osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || 'sine'; osc.frequency.value = f;
    const a = o.attack ?? 0.008;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(vol, at + a);
    if (o.sustain) { g.gain.setValueAtTime(vol, at + dur); g.gain.linearRampToValueAtTime(0.0001, at + dur + (o.release ?? 0.08)); }
    else g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    const end = at + dur + (o.sustain ? (o.release ?? 0.08) : 0) + 0.02;
    let node = osc;
    if (o.cutoff) { const lp = this._filter('lowpass', o.cutoff); osc.connect(lp); node = lp; }
    if (o.vibrato) { const v = c.createOscillator(), vg = c.createGain(); v.frequency.value = 5.4; vg.gain.value = f * 0.006; v.connect(vg); vg.connect(osc.frequency); v.start(at); v.stop(end); }
    node.connect(g); g.connect(dest);
    osc.start(at); osc.stop(end);
  }

  _burst(dest, at, dur, vol, type, f, q, buf = this.white) {
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), fl = this._filter(type, f, q);
    s.buffer = buf;
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    s.connect(fl); fl.connect(g); g.connect(dest);
    s.start(at, Math.random() * 1.5, dur + 0.05);
  }

  _playBar(i, at) {
    const [ch, mel] = WALTZ[i], k = CH[ch], m = this.musicIn || this.music;
    this._pluck(m, hz(k.b), at, 1.0, 0.28);                                            // cello, plucked
    for (const b of [1, 2]) for (const n of k.c) this._pluck(m, hz(n), at + b * BEAT, 0.5, 0.05); // piano
    let t = at;
    for (const [n, beats] of mel) {
      this._bow(m, hz(n), t, beats * BEAT - 0.04, 0.05, { attack: 0.1, cutoff: 2800 }); // violins
      t += beats * BEAT;
    }
  }

  /** a bar of the rag: bass and chord (cello and piano, oom-pah), the melody on the violin, short and bright */
  _playRag(i, at) {
    const [ch, mel] = RAG[i], k = RCH[ch], m = this.musicIn || this.music, B = RAG_BEAT;
    this._pluck(m, hz(k.b), at, 0.45, 0.28);
    this._pluck(m, hz(k.b + 7), at + B, 0.45, 0.24);
    for (const b of [0.5, 1.5]) for (const n of k.c) this._pluck(m, hz(n), at + b * B, 0.22, 0.045);
    let t = at;
    for (const [n, beats] of mel) {
      if (n) this._bow(m, hz(n), t, beats * B * 0.82, 0.045, { attack: 0.04, release: 0.12, cutoff: 3000, vib: beats >= 0.5 ? 0.004 : 0.001 });
      t += beats * B;
    }
  }

  /** a bar of the hymn: slow, legato – cello and violas holding the chords, the melody on the violins */
  _playHymn(i, at) {
    const [chs, mel] = HYMN[i], m = this.musicIn || this.music, B = HYMN_BEAT, half = 3 * B;
    chs.forEach((ch, h) => {
      const k = HCH[ch], t0 = at + h * half;
      this._bow(m, hz(k.b), t0, half - 0.15, 0.09, { attack: 0.35, release: 0.5, cutoff: 900, vib: 0.003 });      // cello
      for (const n of k.c) this._bow(m, hz(n), t0, half - 0.15, 0.018, { attack: 0.4, release: 0.5, cutoff: 1700 }); // second violins, viola
    });
    let t = at;
    for (const [n, beats] of mel) {
      this._bow(m, hz(n + 12), t, beats * B - 0.06, 0.05, { attack: 0.18, release: 0.4, cutoff: 2600 });         // first violins
      this._bow(m, hz(n), t, beats * B - 0.06, 0.03, { attack: 0.2, release: 0.4, cutoff: 1900 });
      t += beats * B;
    }
  }

  _step(st) {
    const c = this.ctx, at = c.currentTime, d = st.deck, r = 0.9 + Math.random() * 0.2;
    this._foot = -this._foot;
    const kind = !st.inside ? 'wood' : d === 'tank' || d === 'orlop' ? 'steel' : d === 'G' || d === 'F' || d === 'E' ? 'lino' : 'carpet';
    if (kind === 'wood') { this._burst(this.fx, at, 0.07, 0.3, 'bandpass', 380 * r, 1.6); this._burst(this.fx, at, 0.1, 0.5, 'lowpass', 140, 0.7, this.brown); }
    else if (kind === 'steel') { this._burst(this.fx, at, 0.06, 0.22, 'bandpass', 1400 * r, 5); this._tone(this.fx, 610 * r, at, 0.12, 0.035); this._burst(this.fx, at, 0.09, 0.4, 'lowpass', 180, 0.7, this.brown); }
    else if (kind === 'lino') this._burst(this.fx, at, 0.06, 0.2, 'bandpass', 650 * r, 1.2);
    else this._burst(this.fx, at, 0.09, 0.45, 'lowpass', 210 * r, 0.7, this.brown);
  }

  get ready() { return !!this.ctx && !this.muted; }

  /** two strokes of the telegraph gong */
  telegraphBell() {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    for (const d of [0, 0.22]) for (const [f, v] of [[1850, 0.12], [2790, 0.05], [3720, 0.03]]) this._tone(this.fx, f, t + d, 0.6, v);
  }

  /** ship's bell: `n` strokes in pairs */
  bell(n = 2) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < n; i++) {
      const at = t + Math.floor(i / 2) * 1.1 + (i % 2) * 0.38;
      for (const [k, v, d] of [[1, 0.2, 2.6], [2.0, 0.12, 1.8], [2.76, 0.09, 1.3], [4.07, 0.05, 0.8], [5.4, 0.03, 0.5]]) this._tone(this.fx, 540 * k, at, d, v);
      this._burst(this.fx, at, 0.03, 0.2, 'bandpass', 3000, 1);
    }
  }

  /** steam whistle: three deep chimes with the hiss of steam */
  whistle(seconds = 3.2) {
    if (!this.ready) return;
    const c = this.ctx, t = c.currentTime;
    if (t < this._busyUntil) return;
    this._busyUntil = t + seconds + 0.8;
    for (const [f, v] of [[139, 0.2], [175, 0.16], [208, 0.14], [278, 0.05]]) {
      this._tone(this.fx, f, t, seconds, v, { type: 'sawtooth', cutoff: 950, attack: 0.3, sustain: true, release: 0.7 });
      this._tone(this.fx, f * 1.004, t + 0.05, seconds, v * 0.6, { type: 'square', cutoff: 700, attack: 0.4, sustain: true, release: 0.7 });
    }
    const s = c.createBufferSource(), g = c.createGain(), hp = this._filter('highpass', 1800);
    s.buffer = this.white; s.loop = true;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.09, t + 0.2); g.gain.setValueAtTime(0.09, t + seconds); g.gain.linearRampToValueAtTime(0.0001, t + seconds + 0.9);
    s.connect(hp); hp.connect(g); g.connect(this.fx);
    s.start(t); s.stop(t + seconds + 1);
  }

  /** Morse with the rough note of the rotary spark; returns the duration in seconds */
  morse(text) {
    const dot = 0.075;
    let n = 0;
    const marks = [];
    for (const ch of text.toUpperCase()) {
      if (ch === ' ') { n += 4; continue; }
      for (const s of MORSE[ch] || '') { const len = s === '-' ? 3 : 1; marks.push([n, len]); n += len + 1; }
      n += 2;
    }
    if (this.ready) {
      const t = this.ctx.currentTime + 0.05;
      for (const [a, len] of marks) {
        const at = t + a * dot, d = len * dot;
        this._tone(this.fx, 640, at, d, 0.11, { type: 'sawtooth', cutoff: 2600, attack: 0.003, sustain: true, release: 0.01 });
        this._tone(this.fx, 1283, at, d, 0.04, { type: 'square', cutoff: 3000, attack: 0.003, sustain: true, release: 0.01 });
      }
    }
    return n * dot;
  }

  /** door: latch click, soft creak, and the thud when it closes */
  door(opening) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    this._burst(this.fx, t, 0.03, 0.2, 'bandpass', 1800, 4);
    this._tone(this.fx, opening ? 310 : 260, t + 0.05, 0.4, 0.012, { type: 'sawtooth', cutoff: 900, attack: 0.1, sustain: true, release: 0.1, vibrato: true });
    if (!opening) { this._burst(this.fx, t + 0.5, 0.12, 0.6, 'lowpass', 160, 0.7, this.brown); this._burst(this.fx, t + 0.5, 0.03, 0.15, 'bandpass', 1500, 3); }
  }

  /** wardrobe door: catch, and the knock of wood on wood when it shuts */
  cupboard(opening) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    this._burst(this.fx, t, 0.025, 0.16, 'bandpass', 2600, 5);
    this._tone(this.fx, opening ? 420 : 350, t + 0.04, 0.28, 0.008, { type: 'sawtooth', cutoff: 1200, attack: 0.08, sustain: true, release: 0.08, vibrato: true });
    if (!opening) { this._burst(this.fx, t + 0.42, 0.07, 0.35, 'lowpass', 320, 0.8, this.brown); this._burst(this.fx, t + 0.42, 0.02, 0.12, 'bandpass', 2200, 4); }
  }

  /** drawer: wood sliding on wood */
  drawer(opening) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    this._burst(this.fx, t, 0.32, 0.22, 'bandpass', opening ? 520 : 440, 1.2, this.brown);
    this._burst(this.fx, t + (opening ? 0.3 : 0.34), 0.05, opening ? 0.12 : 0.3, 'lowpass', 380, 0.8, this.brown);
  }

  /** electric bell push: the buzz of the indicator bell far away in the pantry */
  bellPush() {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    this._burst(this.fx, t, 0.02, 0.1, 'bandpass', 3000, 4);
    for (let i = 0; i < 16; i++) this._tone(this.fx, 1960, t + 0.12 + i * 0.055, 0.05, 0.022, { type: 'triangle', attack: 0.004 });
  }

  /** light switch */
  click() { if (this.ready) { const t = this.ctx.currentTime; this._burst(this.fx, t, 0.02, 0.22, 'bandpass', 2400, 5); this._burst(this.fx, t + 0.03, 0.015, 0.1, 'bandpass', 1500, 4); } }

  /** davits and falls at work: the pawl of the crank, the creak of the rope in the blocks */
  davit(seconds) {
    if (!this.ready) return;
    const t = this.ctx.currentTime, n = Math.floor(seconds / 0.16);
    for (let i = 0; i < n; i++) this._burst(this.fx, t + i * 0.16, 0.025, 0.1, 'bandpass', 2100 + (i % 3) * 180, 5);
    for (let i = 0; i < seconds / 1.3; i++) this._tone(this.fx, 150 + Math.random() * 60, t + i * 1.3 + Math.random() * 0.4, 0.5, 0.018, { type: 'sawtooth', cutoff: 700, attack: 0.15, sustain: true, release: 0.2, vibrato: true });
  }

  /** the boat takes the water */
  splash() {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    this._burst(this.fx, t, 1.2, 0.22, 'lowpass', 600, 0.6);
    this._burst(this.fx, t + 0.05, 0.6, 0.08, 'bandpass', 1800, 0.8);
    this._burst(this.fx, t, 0.5, 0.6, 'lowpass', 180, 0.8, this.brown);
  }

  /** a clock striking n times */
  chime(n) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < n; i++) for (const [f, v] of [[523, 0.07], [1046, 0.03], [1570, 0.015]]) this._tone(this.fx, f, t + i * 1.1, 1.6, v, { type: 'sine' });
  }

  /** an open fire: crackle and the low roar */
  fire(seconds = 6) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    this._burst(this.fx, t, seconds, 0.12, 'lowpass', 300, 0.7, this.brown);
    for (let i = 0; i < seconds * 5; i++) this._burst(this.fx, t + Math.random() * seconds, 0.02 + Math.random() * 0.03, 0.08 + Math.random() * 0.14, 'bandpass', 1800 + Math.random() * 2600, 3);
  }

  /** a disc sliding over the deck planks / a rope ring landing */
  slide(seconds = 1.5) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    this._burst(this.fx, t, 0.04, 0.3, 'lowpass', 500, 1, this.brown);
    this._burst(this.fx, t + 0.03, seconds, 0.14, 'bandpass', 1300, 0.7);
  }
  thud() { if (this.ready) { const t = this.ctx.currentTime; this._burst(this.fx, t, 0.09, 0.4, 'lowpass', 260, 0.8, this.brown); this._burst(this.fx, t, 0.03, 0.1, 'bandpass', 1700, 3); } }

  /** cast-iron fire door thrown open or shut */
  clang() {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    for (const [f, v, d] of [[310, 0.16, 0.5], [487, 0.09, 0.4], [1130, 0.05, 0.25], [1790, 0.03, 0.18]]) this._tone(this.fx, f, t, d, v, { type: 'triangle', attack: 0.002 });
    this._burst(this.fx, t, 0.05, 0.3, 'bandpass', 1400, 2);
  }

  /** a shovel of coal: the scrape on the plates, the throw, the fire roaring up */
  shovel() {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    this._burst(this.fx, t, 0.28, 0.3, 'bandpass', 2300, 1.5);
    this._burst(this.fx, t + 0.4, 0.2, 0.25, 'lowpass', 900, 0.8, this.brown);
    this._burst(this.fx, t + 0.55, 3, 0.35, 'lowpass', 420, 0.7, this.brown);
    for (let i = 0; i < 12; i++) this._burst(this.fx, t + 0.6 + Math.random() * 2.2, 0.03, 0.1 + Math.random() * 0.1, 'bandpass', 2000 + Math.random() * 2500, 3);
  }

  /** anchor chain running over the windlass */
  chain(seconds = 6) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < seconds / 0.11; i++) { const at = t + i * 0.11 + Math.random() * 0.02; this._burst(this.fx, at, 0.05, 0.16, 'bandpass', 900 + (i % 4) * 260, 3); this._tone(this.fx, 180 + (i % 3) * 40, at, 0.09, 0.03, { type: 'square', cutoff: 900, attack: 0.002 }); }
    this._burst(this.fx, t, seconds, 0.12, 'lowpass', 200, 0.8, this.brown);
  }

  /** an electric exercise machine running: motor hum and the knock of its crank */
  machine(seconds = 8) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    this._tone(this.fx, 58, t, seconds, 0.07, { type: 'sawtooth', cutoff: 300, attack: 0.4, sustain: true, release: 0.5 });
    this._tone(this.fx, 117, t, seconds, 0.02, { type: 'triangle', attack: 0.4, sustain: true, release: 0.5 });
    for (let i = 0; i < seconds / 0.42; i++) this._burst(this.fx, t + 0.3 + i * 0.42, 0.05, 0.12, 'lowpass', 500, 1, this.brown);
  }

  /** squash ball: racquet, wall, floor */
  pock(at = 0, f = 900) { if (this.ready) { const t = this.ctx.currentTime + at; this._burst(this.fx, t, 0.035, 0.35, 'bandpass', f, 2.5); this._tone(this.fx, f * 0.5, t, 0.06, 0.05, { type: 'sine', attack: 0.002 }); } }

  /** under water: everything dull and far away */
  muffle(on) {
    if (!this.ready || this._muffled === on) return;
    this._muffled = on;
    this.muffleF.frequency.setTargetAtTime(on ? 420 : 20000, this.ctx.currentTime, 0.25);
  }

  /** the iceberg along the side: a long low grinding with cracks of ice */
  scrape(seconds = 10) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    this._burst(this.fx, t, seconds, 0.75, 'lowpass', 140, 0.9, this.brown);
    this._burst(this.fx, t, seconds * 0.9, 0.22, 'bandpass', 420, 1.2, this.brown);
    for (let i = 0; i < seconds * 1.5; i++) this._burst(this.fx, t + Math.random() * seconds, 0.04 + Math.random() * 0.06, 0.12 + Math.random() * 0.12, 'bandpass', 700 + Math.random() * 900, 4, this.brown);
    for (let i = 0; i < 6; i++) this._tone(this.fx, 70 + Math.random() * 40, t + i * seconds / 6, seconds / 5, 0.06, { type: 'sawtooth', cutoff: 260, attack: 0.3, sustain: true, release: 0.6, vibrato: true });
  }

  /** steam blowing off at the funnels: a deafening roar */
  steamRoar(seconds = 30) {
    if (!this.ready) return;
    const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), g = c.createGain(), f = this._filter('lowpass', 520, 0.6);
    s.buffer = this.brown; s.loop = true;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.32, t + 1.2); g.gain.setValueAtTime(0.32, t + seconds * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    s.connect(f); f.connect(g); g.connect(this.fx);
    s.start(t); s.stop(t + seconds + 0.1);
  }

  /** a distress rocket: the hiss going up, the report high above */
  rocket(up = 1.8) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    this._burst(this.fx, t, up * 0.6, 0.05, 'bandpass', 1400, 1.2);
    this._burst(this.fx, t + up, 0.5, 0.5, 'lowpass', 300, 0.7, this.brown);
    this._burst(this.fx, t + up, 0.05, 0.16, 'bandpass', 900, 2, this.brown);
    // the report: a heavy thud rolling over the sea, then the stars crackling as they burn
    this._burst(this.fx, t + up, 1.6, 0.9, 'lowpass', 140, 0.8, this.brown);
    this._burst(this.fx, t + up + 0.02, 0.12, 0.45, 'bandpass', 600, 1.5);
    for (let i = 0; i < 26; i++) this._burst(this.fx, t + up + 0.3 + Math.random() * 2.2, 0.02, 0.05 + Math.random() * 0.08, 'bandpass', 2500 + Math.random() * 3000, 4);
  }

  /** steel giving way: groaning, the crack of plates, the thunder of things falling inside */
  groan(seconds = 6) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    this._burst(this.fx, t, seconds, 0.6, 'lowpass', 110, 0.9, this.brown);
    for (let i = 0; i < 5; i++) this._tone(this.fx, 45 + Math.random() * 35, t + i * 0.9, 1.6, 0.08, { type: 'sawtooth', cutoff: 200, attack: 0.2, sustain: true, release: 0.8, vibrato: true });
    for (let i = 0; i < 14; i++) this._burst(this.fx, t + Math.random() * seconds, 0.08, 0.3, 'bandpass', 400 + Math.random() * 1500, 2);
  }

  /** tap: squeak of the valve */
  tap(on) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    this._tone(this.fx, on ? 1250 : 980, t, 0.16, 0.012, { type: 'triangle', attack: 0.03, vibrato: true });
    this._burst(this.fx, t, 0.04, 0.08, 'bandpass', 3200, 3);
  }

  /** running water near the visitor: level 0..1 (app/fixtures.js sets it every frame) */
  water(level) {
    if (!this.ready) return;
    if (!this._water) {
      if (level <= 0) return;
      const g = this._gain(0), g2 = this._gain(0);
      this._chain(this._loop(this.white, 1.1), this._filter('bandpass', 3400, 0.5), g, this.fx);
      this._chain(this._loop(this.brown, 1.6), this._filter('bandpass', 620, 0.8), g2, this.fx); // the splash in the basin
      this._water = [g, g2];
    }
    const t = this.ctx.currentTime;
    this._water[0].gain.setTargetAtTime(level * 0.05, t, 0.12);
    this._water[1].gain.setTargetAtTime(level * 0.22, t, 0.12);
  }

  /** water closet: the chain, the rush from the cistern, the gurgle, the cistern filling again */
  flush() {
    if (!this.ready) return;
    const c = this.ctx, t = c.currentTime;
    if (t < (this._flushUntil || 0)) return;
    this._flushUntil = t + 5;
    for (let i = 0; i < 3; i++) this._burst(this.fx, t + i * 0.045, 0.03, 0.12, 'bandpass', 2800, 5);
    const s = c.createBufferSource(), g = c.createGain(), f = this._filter('bandpass', 900, 0.6);
    s.buffer = this.white;
    g.gain.setValueAtTime(0.0001, t + 0.15); g.gain.linearRampToValueAtTime(0.3, t + 0.4); g.gain.setValueAtTime(0.3, t + 1.6); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
    f.frequency.setValueAtTime(1400, t + 0.15); f.frequency.exponentialRampToValueAtTime(380, t + 3.0);
    s.connect(f); f.connect(g); g.connect(this.fx);
    s.start(t + 0.15, 0, 3.2);
    this._burst(this.fx, t + 0.3, 2.4, 0.5, 'lowpass', 240, 0.8, this.brown);
    for (let i = 0; i < 5; i++) this._tone(this.fx, 150 + Math.random() * 90, t + 2.5 + i * 0.13, 0.12, 0.05, { type: 'sine', attack: 0.02 });
    this._burst(this.fx, t + 3.2, 1.6, 0.05, 'highpass', 4200, 0.5);
  }

  /** electric lift: gate rattle, motor hum, gate again */
  lift(seconds) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 5; i++) { this._burst(this.fx, t + i * 0.05, 0.03, 0.14, 'bandpass', 2400, 4); this._burst(this.fx, t + seconds - 0.25 + i * 0.05, 0.03, 0.14, 'bandpass', 2400, 4); }
    this._tone(this.fx, 96, t + 0.3, seconds - 0.7, 0.12, { type: 'sawtooth', cutoff: 420, attack: 0.3, sustain: true, release: 0.4 });
    this._tone(this.fx, 193, t + 0.3, seconds - 0.7, 0.04, { type: 'triangle', attack: 0.3, sustain: true, release: 0.4 });
    this._tone(this.fx, 1320, t + seconds, 0.8, 0.06);
  }

  /** a few bars on a piano */
  piano() {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    if (t < (this._pianoUntil || 0)) return;
    const start = 4 * Math.floor(Math.random() * 4);
    this._pianoUntil = t + 12 * BEAT;
    for (let i = 0; i < 4; i++) {
      const [ch, mel] = WALTZ[start + i], k = CH[ch], at = t + 0.05 + i * 3 * BEAT;
      this._tone(this.fx, hz(k.b), at, 1.1, 0.16, { type: 'triangle' });
      for (const b of [1, 2]) for (const n of k.c) this._tone(this.fx, hz(n), at + b * BEAT, 0.5, 0.045, { type: 'triangle' });
      let u = at;
      for (const [n, beats] of mel) { this._tone(this.fx, hz(n), u, 1.2, 0.12, { type: 'triangle' }); this._tone(this.fx, hz(n) * 2, u, 0.5, 0.02); u += beats * BEAT; }
    }
  }

  /** watertight door: gear rattling while the plate runs, thud at the end */
  wtDoor() {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 14; i++) this._burst(this.fx, t + i * 0.12, 0.04, 0.14, 'bandpass', 1300, 5);
    this._burst(this.fx, t + 1.75, 0.25, 0.7, 'lowpass', 120, 0.7, this.brown);
  }

  /** alarm bells before the watertight doors close */
  alarm() {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 16; i++) for (const [f, v] of [[2100, 0.07], [3150, 0.03]]) this._tone(this.fx, f, t + i * 0.11, 0.25, v);
  }

  /** ratchet of the steering gear while the wheel turns */
  wheelClicks(n = 10) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < n; i++) this._burst(this.fx, t + i * 0.11, 0.025, 0.12, 'bandpass', 2200, 3);
  }
}
