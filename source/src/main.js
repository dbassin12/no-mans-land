import { net } from './ver.js';
import { ST, boot, draw, quality, resize, light, F, U, K, WR, PR, X, RD, HD, fx, T } from './stage.js';
import { G, step, runAll, clearRun, cut, wait, until, every, Skip, token, settle } from './core.js';
import * as IN from './input.js';
import { I } from './input.js';
import * as PL from './player.js';
import { P } from './player.js';
import * as S from './audio.js';
import * as VO from './vo.js';
import * as UI from './ui.js';
import * as MU from './music.js';
import * as SC from './scene.js';
import * as W from './war.js';
import * as TR from './trench.js';
import * as CH from './charge.js';
import * as FI from './fight.js';
import { roll } from './roll.js';
import * as D from './death.js';
import * as B from './bits.js';
import { rats, loadFoot, tickFoot, dress } from './bits.js';
import { clamp, damp } from './util.js';
import CRED from './credits.js';
const cv = document.getElementById('c');
const Q = new URLSearchParams(location.search);
G.test = Q.has('test');
if (G.test) ST.keep = true;
const store = {
  get(k, d) {
    try {
      return localStorage.getItem('nml3_' + k) ?? d;
    } catch (e) {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem('nml3_' + k, v);
    } catch (e) {}
  },
};
const bright = v => {
    fx.gam = 1 / v;
    store.set('br', v);
  },
  proj = () => +store.get('br', 1.14) > 1.3;
const NAMES = ['The trench', 'Zero hour', "No man's land", 'Their trench', 'Roll call'];
let chapter = 0,
  running = false,
  booted = false,
  busy = false, // Begin was pressed and the sound is still being unpacked
  gone = false, // the graphics card has dropped the picture
  mark = null; // how things stood when this part began
const shown = e => !e.classList.contains('off');
// ---- the clock
export function update(dt) {
  IN.poll(dt);
  if (I.hit.pause) {
    if (running) pause(!G.paused);
    else if (shown(UI.E.cred)) UI.E.cred.querySelector('button').click();
  }
  if (G.paused) {
    IN.flush();
    return;
  }
  G.dt = dt * G.slow;
  const d = G.dt;
  G.t += d;
  step();
  runAll(d);
  SC.tick(d);
  tickFoot();
  for (const r of [...rats]) r.upd(d);
  if (P.autoHold !== false && ST.arms.mode == 'rifle' && !FI.GUN.on && P.free && P.world != 'trench') P.hold = P.down ? 'prone' : P.v > 1.9 ? 'run' : 'hip';
  PL.update(d);
  W.update(d);
  VO.tick();
  UI.tick();
  ST.arms.mud(P.mudT);
  ST.arms.update(d, { v: P.v, ph: P.ph, lx: I.lx, ly: I.ly, time: G.t, hold: P.hold, shake: P.fear, k: P.hold == 'stab' ? 26 : P.hold == 'aim' ? 12 : 8 });
  if (P.arms && !P.scopeOn && ST.cam) {
    const f = P.hold == 'aim' && ST.arms.mode == 'rifle' ? 44 : 62 + clamp(P.v - 3, 0, 1.6) * 3;
    if (Math.abs(ST.cam.fov - f) > 0.05) {
      ST.cam.fov = damp(ST.cam.fov, f, 9, d);
      ST.cam.updateProjectionMatrix();
    }
  }
  fx.flash = Math.max(0, fx.flash - d * 3.6);
  fx.lens = Math.max(0, fx.lens - d * 0.035);
  fx.exp = damp(fx.exp, P.expo ?? (P.scopeOn ? fx.exp : P.world == 'trench' ? 1.7 : P.world == 'ger' ? 1.55 : P.world == 'x' ? 1.75 : 1.15), 1.6, d);
  fx.blur = damp(fx.blur, clamp(S.A.muf * 0.75 + fx.hurt * 0.4), 6, d);
  fx.tunnel = damp(fx.tunnel, (P.fear || 0) * 0.35 + (P.wire > 0.3 ? 0.25 : 0), 2, d);
  if (P.world == 'open' && ST.arms.rf) ST.arms.rf.u.uMud.value = P.mudT * 0.7;
  X.update(d, ST.cam);
  IN.flush();
}
// ---- picture quality follows the computer
// five steps from the best picture to the lightest. judge() tries the computer once while the page loads, after that its usual frames decide, not the odd stall
const STEPS = [
  ['high', 1],
  ['mid', 1],
  ['low', 1],
  ['low', 0.8],
  ['low', 0.64],
];
let pick = !G.test && Q.get('q') ? Q.get('q') : store.get('q', 'auto'),
  at = 0, // where on the steps
  at0 = 0, // where judge() put it
  fs = [],
  sum = 0,
  calm = 0, // frames to leave out after a change
  was = 0, // how slow it was before the last step down
  first = 0, // and before the first of them,
  from = 0, // on which step
  stuck = false,
  ups = 1,
  good = 0,
  beat = 16.7; // time between two pictures of this screen: some projectors only show 30 a second
function setStep(i) {
  at = i;
  ST.k = STEPS[i][1];
  if (ST.q == STEPS[i][0]) resize();
  else quality(STEPS[i][0]);
  fs = [];
  sum = 0;
  calm = 15;
}
function auto(ms) {
  if (pick != 'auto' || G.paused || document.hidden || calm-- > 0) return;
  calm = 0;
  fs.push(ms);
  sum += ms;
  // two and a half seconds are enough when it crawls
  if (fs.length < 150 && (sum < 2500 || fs.length < 12)) return;
  fs.sort((x, y) => x - y);
  const p = fs[Math.floor(fs.length * 0.7)],
    even = fs[Math.floor(fs.length * 0.1)] > p * 0.93;
  fs = [];
  sum = 0;
  if (p > Math.max(28, beat * 1.7)) {
    good = 0;
    if (stuck) return;
    if (at > 1 && first && even && p < 36 && p > first * 0.93) {
      // down to the light picture and not a bit faster, as even as a clock: the screen or a battery saver only asks for 30 a second. back to the good picture
      beat = p;
      setStep(from);
      first = was = 0;
    } else if (at > 2 && was && p > was * 0.93) {
      // a smaller picture was no faster, so the picture is not what holds this computer up. take the sharper one back and leave it
      stuck = true;
      setStep(at - 1);
    } else if (at < STEPS.length - 1) {
      if (!first) {
        first = p;
        from = at;
      }
      was = p;
      setStep(p > 55 ? Math.max(at + 1, 2) : at + 1);
    }
  } else if (at > 0 && ups > 0 && p < Math.max(18.5, beat * 1.12)) {
    // smooth for a good while: try one step up, once
    if (++good > 7) {
      ups--;
      good = 0;
      was = 0;
      setStep(at - 1);
    }
  } else good = first = 0;
}
// the heaviest view drawn five times at each setting, from the lightest up, until it takes too long
function judge() {
  const gl = ST.R.getContext(),
    px = new Uint8Array(4),
    time = q => {
      const a = [];
      quality(q);
      for (let i = 0; i < 5; i++) {
        const t = performance.now();
        draw(0);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); // waits until it is really drawn
        if (i) a.push(performance.now() - t);
        if (i > 1 && a[0] > 250) break;
      }
      return a.sort((x, y) => x - y)[a.length > 2 ? 1 : 0] * (+Q.get('judge') || 1); // ?judge=.01 plays a fast computer, for testing
    },
    lo = time('low');
  let i = lo > 70 ? 4 : lo > 45 ? 3 : 2;
  G.took = [Math.round(lo * 10) / 10];
  if (lo < 26)
    // the last number is the limit in milliseconds. waiting for each picture takes longer than drawing one after another does: a Mac mini that is busy with other work needs 23 here and still shows 60 a second at the best setting. if this guess is too high, auto() steps down within seconds
    for (const [q, k, lim] of [
      ['mid', 1, 32],
      ['high', 0, 40],
    ]) {
      const t = time(q);
      G.took.push(Math.round(t * 10) / 10);
      if (t > lim) {
        if (t > lim * 1.4) ups = 0; // far too slow: do not even try it later
        break;
      }
      i = k;
    }
  at0 = i;
  setStep(i);
  if (lo > 160) weak = 'This computer is too slow to show the game smoothly, so use another one if you can.';
}
let weak = ''; // one plain sentence for the title when things look bad
const pulse = () =>
  new Promise(ok => {
    const a = [];
    let l = 0,
      off = false;
    const f = t => {
      if (off) return;
      if (l) a.push(t - l);
      l = t;
      if (a.length < 12) requestAnimationFrame(f);
      else {
        beat = Math.min(50, a.sort((x, y) => x - y)[3]);
        ok();
      }
    };
    requestAnimationFrame(f);
    setTimeout(() => {
      off = true;
      ok();
    }, 900);
  });
let last = 0,
  faults = 0;
function frame(t) {
  requestAnimationFrame(frame);
  if (!booted || (G.test && !G.live)) return;
  if (gone) return;
  const ms = t - last;
  last = t;
  const dt = Math.min(0.05, Math.max(0.001, ms / 1000));
  // a fault in one frame must not freeze the picture. if it will not stop, go on to the next part
  try {
    update(dt);
    faults = 0;
  } catch (e) {
    IN.flush();
    G.err = String(e.stack || e);
    if (++faults < 3) console.error(G.err);
    if (faults == 90 && running) skip();
  }
  draw(G.t);
  auto(ms);
}
// ---- the story
const parts = [async () => TR.run(), async m => CH.zero(m), async () => CH.cross({ fresh: G.fresh }), async () => FI.fight({ fresh: G.fresh }), async () => roll()];
export async function play(i) {
  cut();
  const k = token();
  running = true;
  chapter = i;
  clearRun();
  await settle();
  // two quick clicks must not start two games on top of each other
  if (token() != k) return;
  clearRun();
  UI.show('title', false);
  UI.show('cred', false);
  clean();
  G.fresh = true;
  if (i == 0) anew();
  if (i <= 2) {
    CH.CH.bert = 0;
    delete G.flags.bert;
    ST.arms.blood(0, 0); // not the last man's hands
  }
  let m = null;
  try {
    for (; i < 5; i++) {
      chapter = i;
      store.set('ch', i);
      mark = { i, played: [...G.played], me: G.me, men: G.men, flags: { ...G.flags } };
      m = await parts[i](m);
      if (token() != k) return;
      G.fresh = false;
    }
    store.set('ch', 0);
    done();
  } catch (e) {
    if (e instanceof Skip) return;
    console.error(e.stack || e);
    G.err = String(e.stack || e);
    if (token() == k) i < 4 ? play(i + 1) : done();
  }
}
// a new class: nobody has died yet and nothing has been chosen
function anew() {
  G.played = [];
  G.me = 0;
  G.men = 803;
  G.flags = {};
  P.mudT = 0.4;
}
// the same part again, as it was when it began
function rerun() {
  if (mark && mark.i == chapter) Object.assign(G, { played: [...mark.played], me: mark.me, men: mark.men, flags: { ...mark.flags } });
  play(chapter);
}
function clean() {
  S.allOff(0.3);
  S.hide(0);
  CH.noWatch();
  CH.clearField();
  VO.stop();
  MU.score.stop(0.4);
  TR.hush(0.4);
  TR.tidy();
  UI.clear();
  SC.clearCast();
  P.rail = null;
  P.look0 = null;
  P.block = null;
  P.onstep = null;
  P.scopeOn = false;
  P.look = true;
  P.free = false;
  P.alive = true;
  P.roll = 0;
  P.lim = null;
  P.wound = 0;
  P.slow = 1;
  ST.arms.custom = null;
  ST.arms.show('none');
  FI.GUN.on = false;
  Object.assign(fx, { blood: 0, hurt: 0, flash: 0, lens: 0, scope: 0, dark: 1, sat: 0.95, letter: 0 });
  S.muffle(0);
  S.tone(false);
  S.bus('world', 1, 0.3);
  S.bus('amb', 1, 0.3);
  G.slow = 1;
  G.god = false;
  G.f1 = false;
  if (ST.lamp) {
    ST.lamp.intensity = 0;
    ST.lamp.color.set(0xffb060);
  }
  P.look0b = false;
  CH.CH.died = false;
  CH.CH.other = false;
  W.reset();
  X.clear();
  U.uFogD.value = 0.0085;
  for (const r of [...rats]) r.remove();
}
export const skip = () => {
  if (chapter < 4) play(chapter + 1);
  else title();
};
function done() {
  running = false;
  IN.free();
  credits(true);
}
// ---- menus
function pause(on, mouse = true) {
  G.paused = on;
  UI.show('menu', on);
  S.pause(on);
  if (on) {
    IN.free();
    menu();
  } else {
    if (mouse) IN.lock();
    cv.focus();
  }
}
function menu() {
  const e = UI.E.menu,
    q = pick;
  e.innerHTML = `<h2>Paused</h2><div class="two"><div><button data-a="go">Go on</button><button data-a="re">Start this part again</button><button data-a="sk">${chapter < 4 ? 'Skip to: ' + NAMES[chapter + 1] : 'Finish'}</button><button data-a="ti">Back to the title</button><button data-a="fs">Full screen</button><button data-a="q">Picture: ${{ auto: 'automatic', low: 'fast', mid: 'medium', high: 'best' }[q]}</button></div><div><label>Sound <input type="range" min="0" max="1" step=".05" value="${S.A.vol}"></label><label>Brightness <input type="range" id="br" min=".9" max="2" step=".05" value="${1 / fx.gam}"></label><label>Look speed <input type="range" id="sn" min=".3" max="2.2" step=".1" value="${I.sens}"></label></div></div><table><tr><td><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd></td><td>move</td><td><kbd>←</kbd> <kbd>→</kbd></td><td>turn without a mouse</td></tr><tr><td><kbd>SPACE</kbd></td><td>get down, get up</td><td><kbd>E</kbd></td><td>use, cut wire, throw a bomb</td></tr><tr><td><kbd>SHIFT</kbd></td><td>sprint</td><td><kbd>F</kbd> or click</td><td>shoot, stab when close</td></tr></table>`;
  e.onclick = ev => {
    const a = ev.target.dataset && ev.target.dataset.a;
    // the menu fades for a moment after a click. a second click then must not count
    if (!a || !G.paused) return;
    if (a == 'go') pause(false);
    if (a == 're') {
      pause(false);
      rerun();
    }
    if (a == 'sk') {
      pause(false, chapter < 4);
      skip();
    }
    if (a == 'ti') {
      pause(false, false);
      title();
    }
    if (a == 'fs') full();
    if (a == 'q') {
      const o = ['auto', 'low', 'mid', 'high'],
        n = o[(o.indexOf(q) + 1) % 4];
      store.set('q', (pick = n));
      ups = 1;
      was = 0;
      stuck = false;
      setStep(n == 'auto' ? at0 : { high: 0, mid: 1, low: 2 }[n]);
      menu();
      draw(G.t);
    }
  };
  const [v, b, s] = e.querySelectorAll('input');
  v.oninput = () => S.setVol(+v.value);
  b.oninput = () => {
    bright(+b.value);
    draw(G.t);
  };
  s.oninput = () => {
    I.sens = +s.value;
    store.set('sens', I.sens);
  };
}
function full() {
  try {
    const d = document,
      e = d.documentElement;
    if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
    else (e.requestFullscreen || e.webkitRequestFullscreen).call(e);
  } catch (e) {}
}
function credits(end) {
  const e = UI.E.cred;
  e.innerHTML = `<button>${end ? 'Back to the title' : 'Close'}</button>` + CRED;
  UI.show('cred');
  e.scrollTop = 0;
  e.querySelector('button').onclick = () => {
    UI.show('cred', false);
    if (end) title();
  };
}
let ready = false,
  again = -1; // the part to go on with after the picture was lost
async function title() {
  if (gone) return;
  cut();
  const k = token();
  clearRun();
  running = false;
  IN.free();
  UI.clear();
  UI.show('cred', false);
  const e = UI.E.title;
  e.innerHTML = `<div><h1>No Man's<br>Land</h1><p class="w">World War I, France, 1 July 1916. You are a British soldier. The German trench is on the other side of open ground called no man's land. Today you have to cross it. You will probably not make it.</p><button class="st" ${ready ? '' : 'disabled'}>${ready ? (again > 0 ? 'Go on with: ' + NAMES[again] : 'Begin') : 'Loading'}</button>${ready ? (weak ? `<p class="weak">${weak}</p>` : '') : '<div id="load"><i></i></div>'}</div><div class="row">${NAMES.map((n, i) => `<button data-c="${i}">${n}</button>`).join('')}<button data-c="x">About and credits</button><button data-c="p">Brighter for a projector: ${proj() ? 'on' : 'off'}</button><button data-c="f">Full screen</button></div>`;
  UI.show('title');
  e.onclick = async ev => {
    if (!shown(e)) return;
    const t = ev.target;
    if (t.classList.contains('st') && ready) go(Math.max(0, again));
    const c = t.dataset && t.dataset.c;
    if (c == 'x') credits();
    else if (c == 'f') full();
    else if (c == 'p') {
      bright(proj() ? 1.14 : 1.5);
      t.textContent = 'Brighter for a projector: ' + (proj() ? 'on' : 'off');
    } else if (c !== undefined && ready) go(+c);
  };
  if (!booted) return;
  // let the scene we left put its things away first, or it does so on top of this one
  await settle();
  if (token() != k) return;
  clearRun();
  clean();
  show();
}
// behind the title: the empty trench at dawn, seen slowly
function show() {
  fx.dark = 0;
  ST.light = light;
  light('dawn');
  U.uFogD.value = 0.011;
  P.world = 'trench';
  P.free = false;
  P.look = false;
  P.cam = ST.cam;
  P.arms = ST.arms;
  P.block = null;
  fx.exp = 1.6;
  for (const [k, x, z, y, c] of [
    ['brit/a/brodie', 5.2, -0.72, 0, 'stand'],
    ['brit/c/brodie', 7.6, -0.36, Math.PI, 'sit'],
    ['brit/b/brodie', 2.4, 0.55, 2.6, 'slump'],
  ])
    SC.man(k, x, z, y, c, { y: F.floorB(x, z) + (c == 'stand' ? 0.46 : 0) });
  P.rail = {
    t: 0,
    d: 1e9,
    f: () => {
      const t = G.t * 0.05;
      P.x = 0.95 + Math.sin(t) * 0.35;
      P.z = 0.42;
      P.y = F.floorB(1, 0.4);
      P.eye = 1.42 + Math.sin(t * 1.7) * 0.05;
      P.yaw = -Math.PI / 2 + 0.1 + Math.sin(t * 0.9) * 0.06;
      P.pitch = 0.02 + Math.sin(t * 1.3) * 0.02;
    },
  };
  let s = 0;
  every(dt => {
    s -= dt;
    if (s < 0) {
      s = 1.6;
      X.smoke(1 + Math.random() * 9, F.floorB(4, 0) + 0.5, 0.3, 1.8, { a: 0.12, life: 8 });
    }
  });
}
async function go(i) {
  if (!ready || busy || gone) return;
  busy = true;
  const b = UI.E.title.querySelector('.st');
  if (b) b.textContent = 'Loading';
  // ask for the mouse at once: the browser only gives it soon after a click
  IN.lock();
  try {
    await S.init();
    // however slow the computer is, the game begins. the sound then joins in when it is ready
    await Promise.race([decode(), new Promise(r => setTimeout(r, 25000))]);
    // a later part that is chosen at once may have to wait a little for its music
    for (let k = 0; i && k < 80 && !S.has('m_' + SONG[i]); k++) await new Promise(r => setTimeout(r, 100));
  } catch (x) {
    console.warn(x);
  }
  busy = false;
  again = -1;
  if (gone) return;
  IN.lock();
  cv.focus();
  anew();
  play(i);
}
let packs = [],
  dec = null;
const SONG = ['zero', 'zero', 'charge', 'fight', 'roll', 'd1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8']; // by part, then the deaths
async function decode() {
  if (!dec)
    dec = (async () => {
      for (const p of packs) {
        try {
          await S.decode(await p);
        } catch (e) {
          console.warn('sound', e); // one lost file must not take the voices with it
        }
      }
      await VO.ready();
      await MU.ready();
    })();
  return dec;
}
// show the machine everything once behind the closed curtain, so nothing has to be fetched in the middle of a fight
async function warm() {
  const c = ST.cam,
    a = ST.arms,
    men = [],
    ks = K.kinds();
  fx.dark = 1;
  ks.forEach((k, i) => {
    for (let l = 0; l < 3; l++) {
      const m = new K.Man({ kind: k, force: l, x: 20 + (i - 6) * 0.8, z: -12 - l * 1.5, y: F.ground(20, -13) });
      m.play('idle', 0);
      men.push(m);
    }
  });
  const things = [B.getSeam(), B.getCandle(), B.getMug(), CH.mkWatch()],
    nade = PR.put('stick_grenade', 20, F.ground(20, -9) + 0.5, -9);
  ST.S.add(nade);
  X.boom(20, F.ground(20, -30), -30, 1);
  X.muzzle(20, 1.6, -10, 1);
  X.streak(20, 1.6, -12, 1, 0, 0, 5);
  const fg = F.floorG(22.5, F.ZG) + 1.6,
    fb = F.floorB(17, 0.3) + 1.6,
    V = [
      [20, F.ground(20, -6) + 1.7, -6, 0, 'rifle'],
      [20, F.ground(20, -60) + 2.4, -60, 0, 'bare'],
      [20, F.ground(20, -138) + 2, -138, 0, 'rifle'],
      [22.5, fg, F.ZG, 1.57, 'rifle'],
      [22.5, fg, F.ZG, -1.57, 'rifle'],
      [13.9, fg, F.ZG - 0.4, 1.2, 'rifle'],
      [17, fb, 0.3, 0, 'bare'],
      [17, fb, 0.3, 1.57, 'none'],
      [17, fb, 0.3, -1.57, 'none'],
      [-2, F.floorB(-2, 26) + 1.6, 26, 0.6, 'none'],
      [24, F.ground(24, 56) + 1.6, 56, 0, 'none'],
    ];
  const round = async () => {
    for (const [x, y, z, w, h] of V) {
      a.show(h);
      if (h == 'bare') a.g.add(...things);
      c.position.set(x, y, z);
      c.rotation.set(0, w, 0, 'YXZ');
      c.updateMatrixWorld();
      X.update(0.02, c);
      ST.shN = 0;
      draw(0);
      if (h == 'bare') a.g.remove(...things);
      await new Promise(r => setTimeout(r, 0));
    }
  };
  try {
    await round();
    if (pick == 'auto' && (!G.test || Q.has('judge'))) {
      const [x, y, z, w, h] = V[0];
      a.show(h);
      c.position.set(x, y, z);
      c.rotation.set(0, w, 0, 'YXZ');
      c.updateMatrixWorld();
      judge();
      // the better pictures have smoothed edges, and some graphics drivers get everything ready anew for that: now, and not in the middle of a fight
      if (ST.Q.msaa) await round();
    }
  } finally {
    for (const m of men) m.remove();
    a.g.remove(...things);
    ST.S.remove(nade);
    X.clear();
    a.show('none');
    ST.shN = 0;
  }
}
// a plain sentence instead of the game
function cannot(t) {
  UI.E.title.innerHTML = `<div><h1>No Man's<br>Land</h1><p class="w">${t}</p></div>`;
  UI.show('title');
  window.READY = -1;
}
// can this browser draw it at all? asked before anything is fetched
function able() {
  try {
    const g = document.createElement('canvas').getContext('webgl2'),
      ok = g && (g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float'));
    if (!ok) return false;
    const e = g.getExtension('WEBGL_debug_renderer_info'),
      n = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER));
    if (/swiftshader|llvmpipe|softpipe|basic render|software/i.test(n) && !G.test)
      weak = 'This browser is not using the graphics chip, so the game will be very slow until you turn on hardware acceleration in its settings.';
    const l = g.getExtension('WEBGL_lose_context');
    l && l.loseContext();
    return true;
  } catch (e) {
    return false;
  }
}
async function start() {
  UI.init();
  const first = document.getElementById('first');
  first && first.remove();
  if (!able()) return cannot('This computer or browser cannot show the game, so try a newer Chrome or Edge, with hardware acceleration turned on in its settings.');
  IN.init(cv);
  I.sens = +store.get('sens', 1);
  fx.gam = 1 / +store.get('br', 1.14);
  try {
    again = +(sessionStorage.getItem('nml3_again') ?? -1);
    sessionStorage.removeItem('nml3_again');
  } catch (e) {}
  title();
  I.onunlock = () => {
    if (running && !G.paused && !G.test) pause(true);
  };
  I.ui = () => !running || G.paused;
  // Enter does what the big button does
  I.main = () => {
    const e = [UI.E.cred, UI.E.menu, UI.E.title].find(shown),
      b = e && e.querySelector('button.st:not([disabled]),button[data-a=go]' + (e === UI.E.cred ? ',button' : ''));
    if (b) b.click();
  };
  // the game goes on but the browser has kept the mouse (after Esc it does). say how to get it back
  let stray = 0;
  I.onstray = () => {
    if (!running || G.paused || stray > 3 || G.t < (I.strayT || 0) || shown(UI.E.hint) || shown(UI.E.pick)) return;
    stray++;
    I.strayT = G.t + 12;
    UI.hint([['Click', 'look with the mouse']], 5);
  };
  for (const n of ['keydown', 'pointerdown']) addEventListener(n, S.wake, true);
  cv.addEventListener('webglcontextlost', lost);
  // the bar follows the bytes for the most part, then the building
  let built = 0;
  const bar = k => {
      if (k) built = k;
      const b = document.querySelector('#load i'),
        q = Math.round(Math.min(1, 0.75 * Math.min(1, net.need ? net.got / net.need : 1) + 0.25 * built) * 100),
        t = UI.E.title.querySelector('.st');
      if (b) b.style.width = q + '%';
      if (t && !ready) t.textContent = 'Loading ' + q + '%';
    },
    iv = setInterval(bar, 300);
  packs = [S.pack('a/core.mp3', 'a/core.json'), S.pack('a/beds.mp3', 'a/beds.json')];
  const vo = VO.load(),
    mu = G.test ? MU.load(SONG.slice(1)) : null;
  try {
    // when the computer is to choose, get everything ready in the lightest picture and let judge() go up from there
    await boot(cv, k => bar(k * 0.8), { low: 1, mid: 1, high: 1 }[pick] ? pick : Q.get('q') || (G.test ? 'high' : 'low'));
  } catch (e) {
    console.error(e.stack || e);
    clearInterval(iv);
    return cannot(
      /fetch|network|load|[45]\d\d$/i.test(e.message || '')
        ? 'Part of the game did not arrive, so check the internet connection and load the page again.'
        : 'The game could not start. Load the page again first. If that does not help, try Chrome or Edge, and check that hardware acceleration is turned on in its settings.',
    );
  }
  P.cam = ST.cam;
  P.arms = ST.arms;
  // none of these may leave the page at Loading for ever
  await loadFoot().catch(e => console.warn('foot', e));
  await document.fonts.load('600 40px Say').catch(() => {});
  dress();
  if (!G.test || Q.has('warm')) {
    bar(0.9);
    const t0 = performance.now();
    try {
      await warm();
    } catch (e) {
      console.warn('warm', e);
    }
    G.warm = performance.now() - t0;
    if (pick == 'auto' && !G.took && !G.test) {
      // it could not be tried out: begin light and climb
      ups = 2;
      setStep((at0 = 2));
    }
    await pulse();
  }
  booted = true;
  await Promise.allSettled([...packs, vo, mu]);
  clearInterval(iv);
  bar(1);
  ready = net.done = true;
  title();
  window.READY = 1;
  if (!G.test) music();
}
// unpack the sound while the title is up, so that "Begin" begins at once. then fetch the music, that of the next part first. nobody waits for this
async function music() {
  try {
    await S.init();
    await decode();
    for (const n of SONG.slice(1)) {
      await MU.load([n]);
      MU.ready();
    }
  } catch (e) {
    console.warn(e);
  }
}
// a screen was pulled out or the driver stopped: everything on the graphics card is gone, so the page has to load again
function lost(ev) {
  ev && ev.preventDefault();
  gone = true;
  try {
    if (running) sessionStorage.setItem('nml3_again', chapter); // the big button then offers this part
  } catch (e) {}
  cut();
  clearRun();
  running = G.paused = false;
  S.allOff(0.2);
  IN.free();
  UI.clear();
  for (const k of ['menu', 'cred']) UI.show(k, false);
  const e = UI.E.title;
  e.innerHTML = `<div><h1>No Man's<br>Land</h1><p class="w">The picture stopped. This can happen when a screen is plugged in or pulled out. Load the game again, then go on with the part you were in.</p><button class="st">Load again</button></div>`;
  e.onclick = ev => {
    if (ev.target.classList.contains('st')) location.reload();
  };
  UI.show('title');
}
// a story that is cut short is not a fault
addEventListener('unhandledrejection', e => {
  if (e.reason instanceof Skip) e.preventDefault();
});
addEventListener('resize', () => {
  if (booted && !gone && innerWidth > 40 && innerHeight > 40) resize();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && running && !G.paused && !G.test) pause(true);
});
window.NM = {
  G,
  P,
  I,
  S,
  VO,
  UI,
  SC,
  W,
  TR,
  CH,
  FI,
  D,
  ST,
  F,
  U,
  K,
  WR,
  PR,
  X,
  RD,
  HD,
  fx,
  T,
  IN,
  PL,
  play,
  skip,
  update,
  draw,
  quality,
  resize,
  title,
  sound: async () => {
    await S.init();
    await decode();
  },
  step(n, dt = 1 / 30, each) {
    for (let i = 0; i < n; i++) {
      each && each(i);
      update(dt);
    }
  },
};
start().then(() => requestAnimationFrame(frame));
