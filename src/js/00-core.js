/* No Man's Land. Core helpers: maths, colour, view, input, loop, scenes, saving. */
const PI = Math.PI, TAU = PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
const sign = v => (v < 0 ? -1 : 1);
const $ = s => document.querySelector(s);
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };

function RNG(seed) {
  let s = seed >>> 0;
  const f = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.r = (a, b) => a + (b - a) * f();
  f.i = (a, b) => Math.floor(f.r(a, b + 1));
  f.pick = a => a[Math.floor(f() * a.length)];
  f.chance = p => f() < p;
  return f;
}
let R = RNG((Date.now() ^ 0x5bd1e995) >>> 0);   // the live dice; tests replace it with a fixed seed

/* smooth 1D value noise, about -1..1 */
function Noise1(seed) {
  const r = RNG(seed), n = 1024, a = new Float32Array(n);
  for (let i = 0; i < n; i++) a[i] = r() * 2 - 1;
  return x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(a[i & 1023], a[(i + 1) & 1023], u); };
}

/* colours */
const hex = h => { const v = parseInt(h.slice(1), 16); return [v >> 16, (v >> 8) & 255, v & 255]; };
const rgb = (c, a) => (a == null ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`);
const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const mix = (a, b, t) => rgb(mixc(hex(a), hex(b), t));
const dim = (h, f) => { const c = hex(h); return rgb([c[0] * f, c[1] * f, c[2] * f].map(v => clamp(v, 0, 255))); };
const rgba = (h, a) => rgb(hex(h), a);

/* the screen */
const cv = $('#cv'), cx = cv.getContext('2d', { alpha: false });
const V = { zoom: 1, w: 1, h: 1, W: 1, H: 1, res: 1, q: 1, s: 40, S: 40, portrait: false, touch: false, ver: 0 };
function newCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
function resize(force) {
  const w = innerWidth, h = innerHeight;
  if (!force && w === V.w && h === V.h) return;
  V.w = w; V.h = h; V.portrait = h > w * 1.05;
  let res = Math.min(window.devicePixelRatio || 1, 2);
  if (w * h * res * res > 2.3e6) res = Math.sqrt(2.3e6 / (w * h));
  V.res = Math.max(0.6, res * V.q);
  V.W = Math.round(w * V.res); V.H = Math.round(h * V.res);
  cv.width = V.W; cv.height = V.H;
  /* metres to CSS pixels: about 12.5 m across on an upright phone, about 11 m tall on a wide screen */
  V.s = (V.portrait ? clamp(w / 10.8, 29, 66) : clamp(Math.min(h / 9.6, w / 17), 34, 84)) * V.zoom;
  V.S = V.s * V.res;
  V.ver++;
  document.documentElement.classList.toggle('portrait', V.portrait);
  if (Game.scene && Game.scene.onResize) Game.scene.onResize();
}

function setZoom(z) { if (V.zoom !== z) { V.zoom = z; resize(true); } }

/* saving: this browser only, and never required */
const Store = {
  get(k, d) { try { const v = localStorage.getItem('nml.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('nml.' + k, JSON.stringify(v)); } catch (e) { /* private window: play on without saving */ } },
  del(k) { try { localStorage.removeItem('nml.' + k); } catch (e) { /* same */ } }
};
const Opt = Object.assign({ sound: true, calm: matchMedia('(prefers-reduced-motion: reduce)').matches, level: 1 }, Store.get('opt', {}));
const saveOpt = () => Store.set('opt', Opt);

/* input: keyboard and thumb buttons both end up here */
const In = { l: 0, r: 0, act: 0, down: 0, actHit: false, downHit: false, upHit: false, toggleHit: false, trickHit: false, any: false };
const keyMap = { ArrowLeft: 'l', a: 'l', A: 'l', ArrowRight: 'r', d: 'r', D: 'r', e: 'act', E: 'act', Enter: 'act', f: 'act', F: 'act' };
const keysDown = new Set();
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const tag = (e.target && e.target.tagName) || '';
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  const took = UI.key(e); if (took === 'native') return; if (took) { e.preventDefault(); return; }
  const k = e.key, m = keyMap[k];
  if (e.repeat) { if (m || k.startsWith('Arrow') || k === ' ') e.preventDefault(); return; }
  V.touch && setTouch(false);
  if (m) { keysDown.add(k); if (m === 'act') { In.act = 1; In.actHit = true; } else In[m] = 1; e.preventDefault(); }
  else if (k === 'ArrowDown' || k === 's' || k === 'S') { In.downHit = true; e.preventDefault(); }
  else if (k === 'ArrowUp' || k === 'w' || k === 'W') { In.upHit = true; e.preventDefault(); }
  else if (k === ' ') { In.toggleHit = true; e.preventDefault(); }
  else if (k === 'q' || k === 'Q' || k === 'Shift') { In.trickHit = true; }
  else if (k === 'm' || k === 'M') UI.toggleSound();
  else if (k === 'Escape' || k === 'p' || k === 'P') UI.togglePause();
  In.any = true; Snd.unlock();
});
addEventListener('keyup', e => {
  const m = keyMap[e.key]; if (!m) return;
  keysDown.delete(e.key);
  let still = false; for (const k of keysDown) if (keyMap[k] === m) still = true;
  if (!still) In[m] = 0;
});
addEventListener('blur', () => { keysDown.clear(); In.l = In.r = In.act = 0; if (Game.scene && Game.scene.live) UI.pause(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { In.l = In.r = In.act = 0; if (Game.scene && Game.scene.live) UI.pause(true); Snd.sleep(true); } else Snd.sleep(false); });
function setTouch(on) { if (V.touch === on) return; V.touch = on; document.documentElement.classList.toggle('touch', on); }
if (matchMedia('(pointer: coarse)').matches) { V.touch = true; document.documentElement.classList.add('touch'); }
addEventListener('touchstart', () => setTouch(true), { passive: true });
function clearHits() { In.actHit = In.downHit = In.upHit = In.toggleHit = In.trickHit = In.any = false; }

/* scenes */
const Game = {
  scene: null, t: 0, paused: false, busy: false,
  async go(scene, opts = {}) {
    if (this.busy) return; this.busy = true;
    await fade(true, opts.out == null ? 420 : opts.out);
    if (this.scene && this.scene.leave) this.scene.leave();
    clearHits(); In.l = In.r = In.act = 0;
    this.scene = null; setZoom(1); this.scene = scene; this.paused = false;
    if (scene.enter) scene.enter();
    if (scene.onResize) scene.onResize();
    Loop.draw();
    this.busy = false;
    await fade(false, opts.in == null ? 520 : opts.in);
  }
};
function fade(on, ms) {
  const f = $('#fade');
  if (Loop.manual) { f.style.transition = 'none'; f.style.opacity = on ? 1 : 0; return Promise.resolve(); }
  return new Promise(res => { f.style.transition = `opacity ${ms}ms linear`; f.style.pointerEvents = on ? 'auto' : 'none'; f.getBoundingClientRect(); f.style.opacity = on ? 1 : 0; setTimeout(res, ms + 20); });
}
const wait = ms => (Loop.manual ? Promise.resolve() : new Promise(r => setTimeout(r, ms)));

const Loop = {
  last: 0, acc: 0, manual: false, slow: 0, frames: 0, sum: 0,
  tick(ts) {
    if (!Loop.manual) requestAnimationFrame(Loop.tick);
    let dt = (ts - Loop.last) / 1000; Loop.last = ts;
    if (!(dt > 0) || dt > 0.25) dt = 1 / 60;
    /* if a slow laptop falls behind, draw fewer pixels instead of dropping frames */
    Loop.sum += dt; Loop.frames++;
    if (Loop.frames === 90) {
      const avg = Loop.sum / 90; Loop.frames = 0; Loop.sum = 0;
      if (avg > 0.024 && V.q > 0.55 && Game.scene && !Game.paused) { Loop.slow++; if (Loop.slow >= 2) { V.q -= 0.15; Loop.slow = 0; resize(true); } } else Loop.slow = 0;
    }
    Loop.acc = Math.min(Loop.acc + dt, 0.1);
    while (Loop.acc >= 1 / 60) { Loop.acc -= 1 / 60; Loop.step(); }
    Loop.draw();
  },
  step(n = 1) {
    while (n--) {
      if (!Game.scene) return;
      if (!Game.paused) { Game.t += 1 / 60; Game.scene.update(1 / 60); }
      clearHits();
    }
  },
  draw() { if (Game.scene && Game.scene.draw) Game.scene.draw(cx); }
};
