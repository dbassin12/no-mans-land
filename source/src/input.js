// keyboard, mouse and an optional gamepad. everything can be done without a mouse
import { clamp } from './util.js';
export const I = { f: 0, s: 0, run: false, lx: 0, ly: 0, aim: false, fire: false, use: false, hit: {}, lock: false, sens: 1, inv: 1, any: false, kbTurn: 0 };
const K = {};
let mx = 0,
  my = 0,
  cv,
  wantLock = false,
  tries = 0,
  asked = 0,
  again = 0;
const down = new Set(); // the real keys that are down now: two keys can mean the same thing
const M = {
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'dn',
  ArrowDown: 'dn',
  KeyA: 'sl',
  KeyD: 'sr',
  ArrowLeft: 'tl',
  ArrowRight: 'tr',
  KeyQ: 'tl',
  ShiftLeft: 'run',
  ShiftRight: 'run',
  Space: 'down',
  KeyE: 'use',
  Enter: 'use',
  NumpadEnter: 'use',
  KeyF: 'fire',
  KeyR: 'reload',
  KeyC: 'aim',
  Digit1: 'c1',
  Digit2: 'c2',
  Digit3: 'c3',
  Numpad1: 'c1',
  Numpad2: 'c2',
  Numpad3: 'c3',
  Escape: 'pause',
  KeyP: 'pause',
  KeyN: 'skip',
  KeyG: 'bomb',
  PageUp: 'lu',
  PageDown: 'ld',
};
export const press = a => {
  I.hit[a] = true;
  I.any = true;
};
export function init(c) {
  cv = c;
  // on the title and in the menu the buttons and sliders get their own keys
  const own = e => I.ui && I.ui() && e.target.closest && e.target.closest('button,input,a');
  addEventListener('keydown', e => {
    // in the game Tab would send the keyboard away to the browser's own buttons
    if (e.code == 'Tab' && !(I.ui && I.ui())) e.preventDefault();
    const a = M[e.code];
    if (!a) return;
    if (e.ctrlKey || e.metaKey) return;
    if (a != 'pause' && own(e)) return;
    e.preventDefault();
    if (a == 'use' && !e.repeat && e.code != 'KeyE' && I.ui && I.ui() && I.main) {
      I.main();
      return;
    }
    if (!K[a] && !e.repeat) press(a);
    K[a] = true;
    down.add(e.code);
  });
  addEventListener('keyup', e => {
    // a Mac does not say when a key comes up while Cmd is held
    if (e.key == 'Meta') clearKeys();
    down.delete(e.code);
    const a = M[e.code];
    if (a) {
      K[a] = [...down].some(c => M[c] == a);
      if (!own(e)) e.preventDefault();
    }
  });
  addEventListener('blur', () => {
    clearKeys();
    I.fire = I.aim = false;
  });
  // in the game the side buttons of a mouse would leave the page
  for (const n of ['mousedown', 'mouseup'])
    addEventListener(n, e => {
      if (e.button > 2 && !(I.ui && I.ui())) e.preventDefault();
    });
  cv.addEventListener('mousedown', e => {
    if (wantLock && document.pointerLockElement !== cv) {
      lock();
      // if the browser keeps refusing the mouse, a click still counts as a click
      if (tries < 4) return;
    }
    if (e.button == 0) {
      I.mf = true;
      press('fire');
      press('click');
    }
    if (e.button == 2) I.ma = true;
  });
  addEventListener('mouseup', e => {
    if (e.button == 0) I.mf = false;
    if (e.button == 2) I.ma = false;
  });
  addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('mousemove', e => {
    if (document.pointerLockElement === cv) {
      const a = clamp(e.movementX, -180, 180),
        b = clamp(e.movementY, -180, 180);
      mx += a;
      my += b;
    } else if (wantLock && I.onstray && performance.now() - asked > 2500) I.onstray();
  });
  document.addEventListener('pointerlockchange', () => {
    const had = I.lock;
    I.lock = document.pointerLockElement === cv;
    if (I.lock) tries = 0;
    // the browser may hand over the mouse late, when a menu is already open. give it straight back
    if (I.lock && !wantLock) document.exitPointerLock();
    if (had && !I.lock && wantLock && I.onunlock) I.onunlock();
  });
}
export function lock() {
  wantLock = true;
  if (document.pointerLockElement === cv) return;
  tries++;
  asked = performance.now();
  request();
  // for about a second after Esc a browser says no. ask once more after that
  clearTimeout(again);
  again = setTimeout(() => {
    if (wantLock && document.pointerLockElement !== cv && document.hasFocus()) request();
  }, 1400);
}
function request() {
  try {
    const p = cv.requestPointerLock({ unadjustedMovement: true });
    if (p && p.catch)
      p.catch(() => {
        try {
          const q = cv.requestPointerLock();
          q && q.catch && q.catch(() => {});
        } catch (e) {}
      });
  } catch (e) {
    try {
      cv.requestPointerLock();
    } catch (e2) {}
  }
}
export function free() {
  wantLock = false;
  clearTimeout(again);
  if (document.pointerLockElement) document.exitPointerLock();
}
export const held = a => !!K[a];
export const setKey = (a, v) => {
  if (v && !K[a]) press(a);
  K[a] = v;
};
export const clearKeys = () => {
  for (const k in K) K[k] = false;
  down.clear();
  I.mf = I.ma = false;
};
let gp0 = {};
const pad = () => {
  try {
    return navigator.getGamepads ? [...navigator.getGamepads()].find(q => q && q.connected && q.mapping == 'standard') : null;
  } catch (e) {
    return null; // a page inside another page may not be allowed to look
  }
};
export function poll(dt) {
  let f = (K.up ? 1 : 0) - (K.dn ? 1 : 0),
    s = (K.sr ? 1 : 0) - (K.sl ? 1 : 0),
    run = !!K.run,
    aim = !!K.aim || !!I.ma,
    fire = !!K.fire || !!I.mf,
    use = !!K.use;
  const tt = (K.tr ? 1 : 0) - (K.tl ? 1 : 0);
  I.kbTurn += (tt - I.kbTurn) * Math.min(1, dt * 9);
  I.mt = mx || my ? 0 : (I.mt || 0) + dt;
  let lx = -mx * 0.0021 * I.sens - I.kbTurn * 1.9 * dt,
    ly = -my * 0.0021 * I.sens * I.inv + ((K.lu ? 1 : 0) - (K.ld ? 1 : 0)) * 1.1 * dt;
  mx = my = 0;
  const g = pad();
  if (g) {
    const d = v => (Math.abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84);
    s += d(g.axes[0]);
    f -= d(g.axes[1]);
    const rx = d(g.axes[2]),
      ry = d(g.axes[3]);
    lx -= rx * Math.abs(rx) * 2.9 * dt;
    ly -= ry * Math.abs(ry) * 2.0 * dt * I.inv;
    const b = i => g.buttons[i] && g.buttons[i].pressed;
    run = run || b(10) || b(5);
    aim = aim || b(6);
    fire = fire || b(7);
    use = use || b(2);
    const mp = { 0: 'use', 1: 'down', 2: 'use', 3: 'c2', 7: 'fire', 9: 'pause', 12: 'c1', 13: 'c2', 14: 'c1', 15: 'c2', 4: 'bomb' };
    for (const i in mp) {
      const p = b(i);
      if (p && !gp0[i]) press(mp[i]);
      gp0[i] = p;
    }
  }
  I.f = clamp(f, -1, 1);
  I.s = clamp(s, -1, 1);
  I.run = run;
  I.aim = aim;
  I.fire = fire;
  I.use = use;
  I.lx = lx;
  I.ly = ly;
}
export function flush() {
  I.hit = {};
  I.any = false;
}
