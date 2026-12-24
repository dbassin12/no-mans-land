// the man whose eyes you look through
import * as T from 'three';
import * as F from './field.js';
import * as WR from './wire.js';
import { I } from './input.js';
import { G } from './core.js';
import { clamp, lerp, damp, ss, noise, rng, TAU } from './util.js';
import * as S from './audio.js';
import * as X from './parts.js';
import { fx } from './post.js';
import { VM } from './hands.js';
export const P = {
  x: -7.4,
  z: 37,
  y: 0,
  yaw: 0,
  pitch: 0,
  eye: 1.62,
  want: 1.62,
  down: false,
  vx: 0,
  vz: 0,
  v: 0,
  ph: 0,
  air: 0,
  alive: true,
  free: false,
  look: true,
  world: 'trench',
  slow: 1,
  stam: 1,
  shake: 0,
  roll: 0,
  kickP: 0,
  kickR: 0,
  dip: 0,
  flT: 0,
  wound: 0,
  hurtT: 0,
  fear: 0,
  mudT: 0.4,
  grav: 0,
  rail: null,
  bob: 1,
  wire: 0,
  ammo: 10,
  arms: null,
  cam: null,
  lim: null,
  hold: 'down',
  rough: 0,
  lean: 0,
  h: 1.75,
  look0: null,
  stepS: 'mud',
};
const r = rng(41);
let last = 0,
  bh = 0,
  rail = null;
export const inTrench = () => F.sB.at(P.x, P.z) < 0.05 || F.sG.at(P.x, P.z) < 0.05;
export function place(x, z, yaw = 0, o = {}) {
  Object.assign(
    P,
    { x, z, yaw, pitch: 0, vx: 0, vz: 0, air: 0, grav: 0, rail: null, down: false, want: 1.62, eye: 1.62, roll: 0, wire: 0, wound: 0, alive: true, slow: 1 },
    o,
  );
  P.y = F.foot(x, z);
}
export const pos = () => [P.x, P.y + P.eye, P.z];
export function jolt(k) {
  P.shake = Math.min(1.6, P.shake + k);
}
// a burst close by: it throws the body away from it and the head after, one swing that settles, not a long rattle. (dx, dz) points from the burst to you
export function knock(dx, dz, k) {
  const sn = Math.sin(P.yaw),
    cs = Math.cos(P.yaw),
    f = -(dx * sn + dz * cs),
    s = dx * cs - dz * sn,
    q = k * (P.down ? 0.4 : 1) * (P.world == 'open' ? 1 : 0.45);
  if (!P.rail && P.free) {
    P.vx += dx * 3.4 * q;
    P.vz += dz * 3.4 * q;
  }
  P.kickP = clamp(P.kickP + (f < 0 ? -f * 0.11 : -f * 0.08) * k, -0.13, 0.15);
  P.kickR = clamp(P.kickR - s * 0.14 * k, -0.16, 0.16);
  P.dip = Math.min(0.16, P.dip + 0.12 * q);
}
// a round goes by your ear: the head jerks down and away from it, and the sight closes in. side is -1 left, 1 right, k is how close
export function flinch(side, k) {
  if (G.t < P.flT || !P.alive) return;
  P.flT = G.t + 0.24;
  P.kickP = clamp(P.kickP - 0.03 * k, -0.1, 0.15);
  P.kickR = clamp(P.kickR + side * 0.045 * k, -0.1, 0.1);
  P.dip = Math.min(0.12, P.dip + 0.06 * k * (P.down ? 0.3 : 1));
  fx.tunnel = Math.max(fx.tunnel, 0.3 + 0.55 * k);
}
// a body can be hit between these heights
export const top = () => (P.down ? 0.34 : P.eye + 0.14);
export function stance(d) {
  if (P.down === d) return;
  P.down = d;
  P.want = d ? 0.3 : 1.62;
  if (P.world != 'trench') {
    S.play(d ? 'fall' : 'cloth', { bus: 'self', vol: d ? 0.7 : 0.5, var: 0.1 });
    if (d) {
      P.kickP -= 0.04;
      jolt(0.24);
    }
  } else {
    P.want = d ? 0.62 : 1.62;
    S.play('cloth', { bus: 'self', vol: 0.5, var: 0.1 });
  }
}
export function update(dt) {
  const p = P;
  if (p.look) {
    let lx = I.lx,
      ly = I.ly;
    const aim = I.aim && p.arms && p.arms.mode == 'rifle';
    if (aim) {
      lx *= 0.55;
      ly *= 0.55;
    }
    p.yaw += lx;
    // never more than one turn, or a man who has looked all round him is spun back again on the ladder
    if (p.yaw > Math.PI) p.yaw -= TAU;
    else if (p.yaw < -Math.PI) p.yaw += TAU;
    p.pitch = clamp(p.pitch + ly, -1.35, 1.25);
    if (p.look0) {
      // gentle pull towards something worth seeing
      const [tx, ty, tz, k] = p.look0,
        dx = tx - p.x,
        dy = ty - (p.y + p.eye),
        dz = tz - p.z,
        ty_ = Math.atan2(-dx, -dz),
        tp = Math.atan2(dy, Math.hypot(dx, dz));
      let e = ((((ty_ - p.yaw + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
      p.yaw += e * (1 - Math.exp(-k * dt));
      p.pitch += (tp - p.pitch) * (1 - Math.exp(-k * dt));
    }
  }
  let mvx = 0,
    mvz = 0,
    sp = 0;
  const open = p.world != 'trench';
  if (p.free && p.alive && !p.rail) {
    if (I.hit.down) stance(!p.down);
    const tr = p.world == 'trench';
    let max = tr ? (I.run ? 2.4 : 1.45) : p.down ? 0.85 : I.run && p.stam > 0.05 ? 4.3 : 3.05;
    if (p.down && tr) max = 0.7;
    max *= p.slow * (p.wound ? 0.72 : 1);
    if (I.f < 0) max *= 0.6;
    const f = I.f,
      s = I.s * 0.75,
      m = Math.hypot(f, s);
    const k = m > 1 ? 1 / m : 1;
    const sn = Math.sin(p.yaw),
      cs = Math.cos(p.yaw);
    mvx = (-sn * f + cs * s) * k * max;
    mvz = (-cs * f - sn * s) * k * max;
    if (open) {
      p.stam = clamp(p.stam + (I.run && m > 0.2 && !p.down ? -dt / 9 : dt / 7));
      const [gx, gz] = F.slope(p.x, p.z);
      const up = mvx * gx + mvz * gz;
      const q = clamp(1 - up * 0.16, 0.45, 1.15);
      mvx *= q;
      mvz *= q;
      // barbed wire holds you
      const w = WR.at(p.x + mvx * 0.12, p.z + mvz * 0.12) || WR.at(p.x, p.z);
      p.wire = damp(p.wire, w ? 1 : 0, w ? 14 : 6, dt);
      if (w) {
        mvx *= 0.1;
        mvz *= 0.1;
      }
    }
  }
  const ac = p.down ? 6 : open ? 5.5 : 9;
  p.vx = damp(p.vx, mvx, ac, dt);
  p.vz = damp(p.vz, mvz, ac, dt);
  if (p.rail) {
    const q = p.rail;
    q.t += dt;
    const k = clamp(q.t / q.d);
    q.f(k, dt);
    if (k >= 1) {
      p.rail = null;
      q.end && q.end();
    }
  } else {
    let nx = p.x + p.vx * dt,
      nz = p.z + p.vz * dt;
    const b0 = F.sB.at(p.x, p.z),
      g0 = F.sG.at(p.x, p.z);
    const keep = (g, m) => {
      const d = g.at(nx, nz);
      if (d > -m) {
        const [gx, gz] = F.grad(g, nx, nz),
          l = Math.hypot(gx, gz) || 1,
          k = d + m;
        nx -= (gx / l) * k;
        nz -= (gz / l) * k;
      }
    };
    if (p.world == 'trench') keep(F.sB, 0.3);
    else if (p.world == 'ger') keep(F.sG, 0.32);
    else {
      if (F.sB.at(nx, nz) < 0.5) {
        const [gx, gz] = F.grad(F.sB, nx, nz),
          l = Math.hypot(gx, gz) || 1,
          k = 0.5 - F.sB.at(nx, nz);
        nx += (gx / l) * k;
        nz += (gz / l) * k;
      }
      nx = clamp(nx, p.lim ? p.lim[0] : -14, p.lim ? p.lim[1] : 50);
      nz = clamp(nz, p.lim ? p.lim[2] : F.ZG - 1, p.lim ? p.lim[3] : -1.5);
    }
    if (p.block) {
      [nx, nz] = p.block(nx, nz);
    }
    p.x = nx;
    p.z = nz;
    const fy = F.foot(nx, nz);
    if (fy < p.y - 0.38 || p.grav < 0) {
      p.grav -= 9.8 * dt;
      p.y += p.grav * dt;
      if (p.y <= fy) {
        const hit = -p.grav;
        p.y = fy;
        p.grav = 0;
        if (hit > 2) {
          p.kickP -= 0.05 * hit;
          jolt(0.12 * hit);
          S.play('fall', { bus: 'self', vol: 0.8 });
          if (hit > 3.5 && p.onland) p.onland(hit);
        }
      }
    } else {
      p.grav = 0;
      p.y = damp(p.y, fy, fy > p.y ? 13 : 16, dt);
    }
  }
  p.v = Math.hypot(p.vx, p.vz);
  sp = p.v;
  p.eye = damp(p.eye, p.want, p.want < p.eye ? 11 : 6, dt);
  // strides and footfalls
  const len = p.down ? 1.0 : p.world == 'trench' ? 0.72 : sp > 3.4 ? 1.15 : 1.0,
    w = p.down ? 0.55 : 1;
  p.ph += (sp / len) * Math.PI * dt;
  const st = Math.floor(p.ph / Math.PI);
  if (st != last && sp > 0.3) {
    last = st;
    if (p.onstep) p.onstep(sp);
    else {
      const wt = p.world == 'trench';
      S.play(p.down ? 'crawl' : wt ? (p.stepS == 'wade' ? 'wade' : p.stepS == 'wood' ? 'wood' : 'mud') : 'run', {
        bus: 'self',
        vol: (p.down ? 0.35 : wt ? 0.5 : 0.55) * (0.55 + r() * 0.6),
        var: 0.12,
        rate: (wt ? 1 : 1.05) * (st % 2 ? 0.97 : 1.03),
        trench: wt ? 0.5 : 0,
        delay: r() * 0.045,
      });
      if (r() < (wt ? 0.38 : 0.5)) S.play('gear', { bus: 'self', vol: wt ? 0.15 + r() * 0.12 : 0.22, var: 0.14, delay: 0.02 + r() * 0.08, trench: wt ? 0.3 : 0 });
      if (!wt && !p.down) X.kick(p.x - p.vx * 0.1, F.ground(p.x, p.z), p.z + 0.5, 0.35);
    }
  }
  // the rest is what fear does to a body
  p.shake = Math.max(0, p.shake - dt * (1.1 + p.shake * 1.6));
  p.hurtT = Math.max(0, p.hurtT - dt);
  p.kickP = damp(p.kickP, 0, 6, dt);
  p.kickR = damp(p.kickR, 0, 5, dt);
  p.dip = damp(p.dip, 0, 4.5, dt);
  const T0 = G.t,
    sq = p.shake * p.shake,
    sh = (0.042 * sq) / (1 + 0.75 * sq), // strong at once, but it can never build up into something that makes a class sick
    b = clamp(sp / 3.2) * p.bob * (p.down ? 0.35 : 1),
    bx = Math.cos(p.ph) * 0.03 * b,
    by = -Math.abs(Math.sin(p.ph)) * 0.052 * b + 0.02 * b,
    br = Math.sin(T0 * 1.5) * 0.006 * (1 + p.fear * 1.6);
  bh = damp(bh, by + br, 30, dt);
  const c = p.cam;
  const sn = Math.sin(p.yaw),
    cs = Math.cos(p.yaw);
  if (!p.scopeOn) c.position.set(p.x + cs * bx, p.y + p.eye + bh - p.dip * Math.min(1, p.eye) + (noise(T0 * 15, 3) - 0.5) * sh * 2.2, p.z - sn * bx);
  p.lean = damp(p.lean, -I.s * 0.014 * clamp(sp) - clamp(I.lx * 0.6, -0.03, 0.03), 6, dt);
  const tre = p.fear * 0.0022;
  if (!p.scopeOn)
    c.rotation.set(
      p.pitch + p.kickP + (noise(T0 * 17, 9) - 0.5) * sh * 2 + Math.sin(p.ph * 2) * 0.005 * b + (noise(T0 * 9, 1) - 0.5) * tre * 4,
      p.yaw + (noise(T0 * 16, 17) - 0.5) * sh * 2 + Math.cos(p.ph) * 0.004 * b + (noise(T0 * 8, 5) - 0.5) * tre * 4,
      p.roll + p.lean + p.kickR + (noise(T0 * 13, 29) - 0.5) * sh * 2.4 + Math.cos(p.ph) * 0.007 * b,
      'YXZ',
    );
  c.updateMatrixWorld();
  S.A.listener[0] = c.position.x;
  S.A.listener[1] = c.position.y;
  S.A.listener[2] = c.position.z;
  S.A.yaw = p.yaw;
  VM.occ.value = damp(VM.occ.value, p.world == 'trench' || p.world == 'ger' ? 0.55 : 0.92, 4, dt);
}
// move on rails: climbing out, being carried, falling
export const goRail = (d, f) =>
  new Promise(ok => {
    P.rail = { t: 0, d, f, end: ok };
  });
