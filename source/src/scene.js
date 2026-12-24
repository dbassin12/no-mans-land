// stage directions: men who walk, sit, talk and climb
import { ST, F, K, T, fx, X } from './stage.js';
import { G, until, wait, every, tween } from './core.js';
import { P } from './player.js';
import * as S from './audio.js';
import { clamp, lerp, damp, ss, rng, TAU } from './util.js';
import { I } from './input.js';
import * as UI from './ui.js';
export const cast = new Set();
const r = rng(61);
// how each man does "nothing": the story says idle or nervous, the man decides what that looks like
const WAYS = {
  'brit/b/brodie': [{ idle: 'thumbs', nerv: 'clutch' }],
  'brit/off/brodie': [{ idle: 'fold' }],
  'brit/wilf/brodie': [{ nerv2: 'clutch' }],
  'brit/a/brodie': [{ nerv: 'fold' }, { nerv: 'stand' }],
  'brit/c/brodie': [{ nerv: 'clutch' }],
  'brit/d/brodie': [{ nerv: 'stand', nerv2: 'clutch' }],
  'ger/ger1/feld': [{ idle: 'nerv2' }],
};
export function man(kind, x, z, yaw, clip, o = {}) {
  const m = new K.Man({
    kind,
    x,
    z,
    yaw,
    y: o.y ?? (/^sit/.test(clip) ? F.foot(x - Math.sin(yaw) * 0.38, z - Math.cos(yaw) * 0.38) : F.foot(x, z)),
    mud: r.r(0.35, 0.6),
    ...o,
  });
  const w = WAYS[kind];
  if (w) m.way = w[m.id % w.length];
  m.play(clip, 0);
  if (o.rest) rest(m);
  m.top = 1.72;
  m.st0 = true;
  cast.add(m);
  return m;
}
export const drop = m => {
  cast.delete(m);
  m.remove();
};
export function clearCast() {
  for (const m of [...cast]) m.remove();
  cast.clear();
}
// his back against the nearest trench wall
function rest(m) {
  const g = F.inB(m.x, m.z) ? F.sB : F.sG;
  for (let i = 0; i < 12; i++) {
    const [gx, gz] = F.grad(g, m.x, m.z),
      l = Math.hypot(gx, gz) || 1,
      d = -g.at(m.x, m.z) - 0.4;
    m.x += (gx / l) * d * 0.6;
    m.z += (gz / l) * d * 0.6;
    m.yaw = Math.atan2(gx, gz);
  }
  m.y = F.foot(m.x, m.z);
  m.ty = undefined;
}
// eyes and heads: a man looks at whoever is near, at a burst, or at nothing much. his body follows only if it must
const FIXED = /^(aim|fire|stab|drink|climb|prone|crawl|wounded|gunner|throw|handsup)$/,
  LOW = /^(sit|slump|knees|crouch|pray)/;
const turnTo = (m, x, z) => ((((Math.atan2(-(x - m.x), -(z - m.z)) - m.yaw + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
let bursts = 0;
const burst = { x: 0, z: 0, t: -99 };
function heads(m, dt) {
  let y = 0,
    p = 0,
    k = 5;
  if (!m.shut && !FIXED.test(m.clip)) {
    const d = Math.hypot(P.x - m.x, P.z - m.z),
      e = turnTo(m, P.x, P.z),
      ago = G.t - burst.t;
    m.gz = (m.gz ?? r() * 3) - dt;
    if (m.gz < 0) {
      m.gz = r.r(1.4, 5);
      m.gy = r() < 0.3 ? 0 : r.s() * 0.6;
      m.gp = r() < 0.15 ? 0.16 : -r() * 0.16;
      m.gl = r() < 0.6;
    }
    if (m.jaw > 0.03) m.tk0 = G.t;
    y = m.gy || 0;
    p = m.gp || 0;
    k = 2.4;
    if (!m.bow && (m.watch || G.t - (m.tk0 ?? -9) < 1.2 || (d < 2.7 && Math.abs(e) < 1.8 && m.gl && m.clip != 'pray'))) {
      y = clamp(e, -1.15, 1.15);
      p = clamp(Math.atan2(P.y + P.eye - m.y - (LOW.test(m.clip) ? 0.95 : 1.6), Math.max(d, 0.6)) + 0.1, -0.5, 0.5);
      k = 6;
    } else if (m.bow) p -= 0.12;
    const s = Math.hypot(burst.x - m.x, burst.z - m.z);
    if (ago >= 0 && ago < 2.6 && s < 70) {
      y = clamp(turnTo(m, burst.x, burst.z), -1.1, 1.1);
      p = 0.04;
      k = 6;
      if (ago < 0.5 && s < 30) {
        p = -0.55; // he ducks first
        k = 17;
      }
    }
  }
  m.hy = damp(m.hy || 0, y, k, dt);
  m.hp = damp(m.hp || 0, p, k, dt);
}
export const face = (m, x, z) => {
  m.ty = Math.atan2(-(x - m.x), -(z - m.z));
};
export function tick(dt) {
  if (X.last.n != bursts) {
    bursts = X.last.n;
    Object.assign(burst, X.last, { t: G.t });
  }
  for (const m of cast) {
    if (m.dead) continue;
    m.tick(dt);
    heads(m, dt);
    if (m.ty !== undefined) {
      const e = ((((m.ty - m.yaw + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
      m.yaw += e * (1 - Math.exp(-(m.tk || 5) * dt));
    }
    if (m.watch) {
      const e = Math.abs(turnTo(m, P.x, P.z));
      if (e > 0.75) m.sw = true;
      if (m.sw) face(m, P.x, P.z);
      if (e < 0.2) m.sw = false;
    }
    if (m.blink === undefined) m.blink = r() * 4;
    m.blink -= dt;
    if (m.blink < 0) m.blink = r.r(1.8, 5);
    m.lid = m.shut ? 1 : m.blink < 0.13 ? 1 : (m.lid0 ?? 0.1 + (m.id % 4) * 0.035); // nobody here has slept
  }
}
// walk along points; if lead, wait for the player to keep up
export async function walk(m, path, o = {}) {
  const c = o.clip || 'walk',
    v = o.speed || { walk: 1.01, rwalk: 1.5, stoop: 3.07, rrun: 3.07, walkhurt: 0.71 }[c] || 1;
  m.play(c, 0.3);
  let i = 0;
  const old = m.watch;
  m.watch = false;
  m.ty = undefined;
  const stop = every(dt => {
    const p = path[i];
    if (!p) return false;
    const dx = p[0] - m.x,
      dz = p[1] - m.z,
      d = Math.hypot(dx, dz);
    // he waits for a man who falls behind, not for one who has run on ahead
    const e0 = path[path.length - 1],
      far = o.lead && Math.hypot(m.x - P.x, m.z - P.z) > o.lead && Math.hypot(e0[0] - P.x, e0[1] - P.z) > Math.hypot(e0[0] - m.x, e0[1] - m.z);
    if (far) {
      if (m.clip == c) {
        m.play(o.idle || 'idle', 0.3);
      }
      face(m, P.x, P.z);
      return;
    }
    if (m.clip != c) m.play(c, 0.3);
    m.ty = undefined;
    const st = Math.min(d, v * (o.rate || 1) * dt);
    m.rate = o.rate || 1;
    if (d < 0.12) {
      i++;
      return;
    }
    m.x += (dx / d) * st;
    m.z += (dz / d) * st;
    m.y = damp(m.y, F.foot(m.x, m.z), 14, dt);
    m.fs = (m.fs || 0) + st;
    if (m.fs > 0.72) {
      m.fs = 0;
      if (Math.hypot(m.x - P.x, m.z - P.z) < 14) {
        const bd = F.inB(m.x, m.z) && F.foot(m.x, m.z) - F.floorB(m.x, m.z) > 0.012;
        S.play(bd ? 'wood' : 'mud', { pos: [m.x, m.y, m.z], vol: bd ? 0.9 : 0.6, ref: 1.8, var: 0.12, trench: 0.45, rev: 0 });
        if (r() < 0.35) S.play('gear', { pos: [m.x, m.y + 1, m.z], vol: 0.45, ref: 1.6, var: 0.12, trench: 0.4, rev: 0 });
      }
    }
    const ty = Math.atan2(-dx, -dz),
      e = ((((ty - m.yaw + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
    m.yaw += e * (1 - Math.exp(-6 * dt));
  });
  try {
    await until(() => i >= path.length);
  } finally {
    stop();
    m.rate = 1;
  }
  m.play(o.end || 'idle', 0.35);
  m.watch = old;
}
// up a ladder and away
export async function climb(m, x, o = {}) {
  const y0 = F.floorB(x, -0.5),
    y1 = F.ground(x, -1.6);
  m.play('climb', 0.2);
  m.x = x;
  m.z = -0.4;
  m.yaw = 0;
  m.ty = undefined;
  const T0 = o.t || 2.3;
  await tween(
    T0,
    k => {
      m.y = lerp(y0, y1 - 0.05, k);
      m.z = lerp(-0.42, -1.25, k);
    },
    x => x,
  );
  if (m.dead) return;
  m.y = y1;
  m.z = -1.5;
}
// wait until the player is close (and maybe presses the key)
export const near = (x, z, d = 1.7) => Math.hypot(P.x - x, P.z - z) < d;
export async function useAt(x, z, d, label, o = {}) {
  const k = o.key || 'E';
  try {
    await until(() => {
      const n = near(x, z, d);
      UI.ask(n ? k : null, label);
      return n && (I.hit.use || (o.click && I.hit.click));
    }, o.max);
  } finally {
    UI.ask(null);
  }
}
export async function fade(to, s = 1) {
  const a = fx.dark;
  await tween(
    s,
    k => {
      fx.dark = lerp(a, to, k);
    },
    x => x,
  );
}
export const fadeBg = (to, s = 1) => {
  const a = fx.dark,
    t = G.t;
  every(() => {
    const k = clamp((G.t - t) / s);
    fx.dark = lerp(a, to, k);
    return k < 1;
  });
};
// a slow look towards something, then the player's eyes are his own again
export async function look(x, y, z, s = 1.6, k = 2.6) {
  P.look0 = [x, y, z, k];
  try {
    await wait(s);
  } finally {
    P.look0 = null;
  }
}
// men are solid, and some stretches are closed for now
export function solid(gate) {
  return (nx, nz) => {
    for (const m of cast) {
      if (m.ghost || m.dead) continue;
      const dx = nx - m.x,
        dz = nz - m.z,
        d = Math.hypot(dx, dz),
        R = m.rad || 0.44;
      if (d < R && d > 1e-3) {
        nx = m.x + (dx / d) * R;
        nz = m.z + (dz / d) * R;
      }
    }
    // a closed stretch keeps a man out. it must never hold one who is already past the line when it closes
    if (gate && !gate(nx, nz) && gate(P.x, P.z)) {
      if (gate(nx, P.z)) return [nx, P.z];
      if (gate(P.x, nz)) return [P.x, nz];
      return [P.x, P.z];
    }
    return [nx, nz];
  };
}
// what is left of the company at the roll call. at(dx, dz, yaw, kind, clip, extra) puts a man on the ground there
export function cameBack(at) {
  const hd = (x, y, z, R) => ({ blood: 1, wd: [x, y, z, R] }),
    no = { blood: 0 };
  const L = [
    at(-3.5, -4.6, -2.05, 'brit/a/band', 'stand', hd(0.07, 1.73, -0.05, 0.027)),
    at(-5.2, -6.9, -1.75, 'brit/b/slingb', 'sling', hd(-0.33, 1.31, 0.02, 0.075)),
    at(-4.0, -10.4, -1.1, 'brit/c/brodie', 'stand', no),
    at(3.7, -4.9, 2.2, 'brit/b/band', 'stand', hd(-0.055, 1.728, -0.072, 0.024)),
    at(5.3, -8.6, 1.9, 'brit/a/bare', 'fold', no),
    // two who sit against each other
    at(2.05, -6.9, 2.75, 'brit/a/brodie', 'knees', { ...no, roll: -0.06 }),
    at(1.5, -7.0, 2.95, 'brit/b/bare', 'slump', { ...hd(0.1, 1.2, -0.12, 0.06), roll: 0.18, shut: true }),
    at(-2.3, -9.2, -2.5, 'brit/d/brodie', 'knees', no),
    at(1.35, 0.1, 0.35, 'brit/c/sling', 'sling', hd(-0.4, 1.24, 0.02, 0.06)),
    at(-3.4, 0.1, 0, 'brit/d/brodie', 'stand', no),
  ];
  for (const m of L) {
    m.bow = true; // eyes on the ground
    m.mud = r.r(0.62, 0.82);
    if (LOW.test(m.clip)) m.y -= 0.035;
  }
  return L;
}
