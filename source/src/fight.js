// chapter 4. their trench
import { ST, F, K, T, fx, X, PR, RD, HD, U } from './stage.js';
import { G, until, wait, every, tween, token } from './core.js';
import * as PL from './player.js';
import { P } from './player.js';
import * as S from './audio.js';
import * as VO from './vo.js';
import { say } from './vo.js';
import * as UI from './ui.js';
import { I } from './input.js';
import { man, walk, near, useAt, fade, fadeBg, solid, face, cast, drop, clearCast } from './scene.js';
import * as W from './war.js';
import { W0, sol, Sol, guns, lose } from './war.js';
import { bed, hush } from './trench.js';
import { death, intro, kindOf, begin, lastMan } from './death.js';
import { score } from './music.js';
import { clamp, lerp, damp, ss, rng, TAU } from './util.js';
const r = rng(211),
  V = (x, y, z) => new T.Vector3(x, y, z),
  Z = F.ZG;
export const GUN = { ammo: 10, cool: 0, re: 0, bombs: 0, on: false, stab: 0 };
const eye = () => [ST.cam.position.x, ST.cam.position.y, ST.cam.position.z];
// can one man in the trench see another
function see(ax, ay, az, bx, by, bz) {
  const d = Math.hypot(bx - ax, by - ay, bz - az),
    n = Math.ceil(d / 0.3);
  for (let i = 1; i < n; i++) {
    const t = i / n,
      x = lerp(ax, bx, t),
      y = lerp(ay, by, t),
      z = lerp(az, bz, t);
    if (F.sG.at(x, z) > 0.02 && y < F.ground(x, z) + 0.15) return false;
  }
  return true;
}
export function weapon(dt) {
  const g = GUN;
  if (!g.on || !P.alive || ST.arms.mode != 'rifle' || ST.arms.custom) return;
  g.cool -= dt;
  g.stab -= dt;
  if (g.re > 0) {
    g.re -= dt;
    P.hold = 'down';
    if (g.re <= 0) {
      g.ammo = 10;
    }
    return;
  }
  if ((I.hit.reload && g.ammo < 10) || (g.ammo <= 0 && g.cool <= 0)) {
    g.re = 2.3;
    S.play('bolt1', { bus: 'self', vol: 0.8, delay: 0.1 });
    S.play('clip1', { bus: 'self', vol: 0.9, delay: 0.35 });
    S.play('bolt2', { bus: 'self', vol: 0.8, delay: 1.75 });
    return;
  }
  if ((I.hit.fire || I.hit.click) && g.cool <= 0 && P.free) {
    const d = V(0, 0, -1).applyQuaternion(ST.cam.quaternion),
      e = eye();
    let c = null,
      cd = 9;
    for (const m of sol) {
      if (!m.ger || m.dead) continue;
      const dx = m.x - e[0],
        dz = m.z - e[2],
        q = Math.hypot(dx, dz);
      if (q < 2.5 && (dx * d.x + dz * d.z) / q > 0.55 && q < cd && see(e[0], e[1], e[2], m.x, m.y + 1.1, m.z)) {
        c = m;
        cd = q;
      }
    }
    if (c) {
      g.cool = 0.85;
      g.stab = 0.42;
      S.play('cloth', { bus: 'self', vol: 0.6 });
      const m = c,
        t = G.t + 0.13;
      every(() => {
        if (G.t < t) return;
        S.play('stab', { pos: [m.x, m.y + 1, m.z], vol: 1, ref: 4 });
        if (!m.dead) {
          W.kill(m, { dx: d.x, dz: d.z, f: 3, hit: 1, snd: true });
          ST.arms.blood(Math.max(0.45, ST.arms.R.u.uBld.value), 0.95);
          PL.jolt(0.35);
        }
        return false;
      });
      return;
    }
    g.cool = 1.25;
    g.ammo--;
    ST.arms.fire();
    S.play('shot', { bus: 'self', vol: 1, var: 0.03, trench: 0.5 });
    const bt = G.t + 0.42;
    every(() => {
      if (G.t < bt) return;
      S.play('bolt1', { bus: 'self', vol: 0.7, var: 0.06 });
      return false;
    });
    PL.jolt(0.32);
    P.kickP += 0.028;
    fx.flash = Math.max(fx.flash, 0.1);
    const mz = V(0.06, -0.1, -1.25).applyMatrix4(ST.cam.matrixWorld);
    X.muzzle(mz.x, mz.y, mz.z, 0.8);
    const sp = I.aim ? 0.004 : 0.014;
    d.x += r.s() * sp;
    d.y += r.s() * sp;
    d.z += r.s() * sp;
    d.normalize();
    let best = null,
      bt2 = 60;
    for (const m of sol) {
      if (m.dead || !m.ger) continue; // closest point between the shot and the man's spine
      const h = m.top;
      for (let k = 0; k < 6; k++) {
        const y = m.y + 0.25 + ((h - 0.35) * k) / 5,
          dx = m.x - e[0],
          dy = y - e[1],
          dz = m.z - e[2],
          t = dx * d.x + dy * d.y + dz * d.z;
        if (t < 0.4 || t > bt2) continue;
        const q = Math.hypot(dx - d.x * t, dy - d.y * t, dz - d.z * t);
        if (q < (I.aim ? 0.27 : 0.33) && see(e[0], e[1], e[2], m.x, y, m.z)) {
          best = m;
          bt2 = t;
          best.hk = k;
          break;
        }
      }
    }
    if (best) {
      W.kill(best, { dx: d.x, dz: d.z, f: 7, hit: best.hk >= 5 ? 3 : best.hk >= 3 ? 1 : 0, snd: true });
    } else {
      for (let t = 1; t < 40; t += 0.2) {
        const x = e[0] + d.x * t,
          y = e[1] + d.y * t,
          z = e[2] + d.z * t;
        if (y < F.foot(x, z) || (F.sG.at(x, z) > 0 && y < F.ground(x, z))) {
          X.kick(x - d.x * 0.2, y, z - d.z * 0.2, 0.6);
          S.play('dirt', { pos: [x, y, z], vol: 0.6, ref: 3 });
          break;
        }
      }
    }
  }
  P.hold = g.stab > 0 ? (g.stab > 0.22 ? 'stab' : 'back') : I.aim ? 'aim' : I.run && P.v > 1.7 ? 'run' : 'hip';
}
// bombs with a stick, and bombs without
export const bombs = [];
export function toss(x, y, z, vx, vy, vz, fuse, ger) {
  const m = PR.put('stick_grenade', x, y, z, 0, 1, {});
  ST.S.add(m);
  bombs.push({ m, x, y, z, vx, vy, vz, t: fuse, ger, rx: r() * 6 });
}
export function upBombs(dt) {
  for (let i = bombs.length - 1; i >= 0; i--) {
    const b = bombs[i];
    b.t -= dt;
    b.vy -= 9.8 * dt;
    let nx = b.x + b.vx * dt,
      nz = b.z + b.vz * dt;
    const s = F.sG.at(nx, nz);
    if (s > -0.05 && b.y < F.ground(nx, nz) - 0.1) {
      b.vx *= -0.3;
      b.vz *= -0.3;
      nx = b.x;
      nz = b.z;
    }
    b.x = nx;
    b.z = nz;
    b.y += b.vy * dt;
    const g = F.foot(b.x, b.z) + 0.04;
    if (b.y < g) {
      b.y = g;
      if (b.vy < -1.5) S.play('wood', { pos: [b.x, b.y, b.z], vol: 0.6, ref: 3 });
      b.vy *= -0.25;
      b.vx *= 0.5;
      b.vz *= 0.5;
    } else b.rx += dt * 11;
    b.m.position.set(b.x, b.y, b.z);
    b.m.rotation.set(b.rx, b.rx * 0.3, 0);
    if (b.t <= 0) {
      ST.S.remove(b.m);
      bombs.splice(i, 1);
      const { x, y, z } = b;
      X.bomb(x, y, z, 1);
      S.play('grenade', { pos: [x, y, z], vol: 1.1, ref: 10, var: 0.06, keep: true, trench: 0.4 });
      S.play('debris', { pos: [x, y, z], vol: 0.35, ref: 5, delay: 0.25, var: 0.15, trench: 0.4 });
      const d = Math.hypot(P.x - x, P.z - z);
      PL.jolt(clamp(0.95 - d / 12));
      if (d < 9) {
        W.stun(clamp(0.8 - d / 11), 2.2);
        PL.knock((P.x - x) / (d || 1), (P.z - z) / (d || 1), clamp(1 - d / 10));
        fx.lens = Math.min(0.5, fx.lens + 0.35 * (1 - d / 9));
        fx.flash = Math.max(fx.flash, 0.5 * Math.exp(-d / 3));
      }
      for (const m of sol) {
        if (m.dead) continue;
        const q = Math.hypot(m.x - x, m.z - z);
        if (q < 3.4 && see(x, y + 0.5, z, m.x, m.y + 0.9, m.z) && (m.ger || (b.ger && !m.safe))) W.kill(m, { blast: [x, y, z, 8] });
      }
      for (const m of [...cast])
        if (b.ger && !m.safe && !m.dead && Math.hypot(m.x - x, m.z - z) < 2.2) {
          m.spd = 0;
          m.top = 1.7;
          W.kill(m, { blast: [x, y, z, 8] });
          cast.delete(m);
        }
      if (P.alive && b.ger && see(x, y + 0.4, z, P.x, P.y + (P.down ? 0.4 : 1.2), P.z) && d < (P.down ? 1.5 : 3.2))
        hurtG('bomb', (P.x - x) / (d || 1), (P.z - z) / (d || 1));
    }
  }
}
let dead = false,
  hot = false, // he can only be hit while the fighting is going on, never while men are talking
  grace = 0; // and not in the first moments after a wound, or as the next man
function hurtG(kind, dx, dz) {
  if (!P.alive || G.god || !hot || G.t < grace) return;
  if (!P.wound || lastMan()) {
    const old = P.wound;
    P.wound = 1;
    fx.blood = 0.8;
    fx.hurt = 0.5;
    PL.jolt(1);
    S.play('hit', { bus: 'self', vol: 1 });
    S.play('moan', { bus: 'self', vol: 0.8 });
    grace = G.t + 1.6;
    if (old) return;
    every(dt => {
      fx.hurt = Math.max(0, fx.hurt - dt * 0.12);
      fx.blood = Math.max(P.wound ? 0.3 : 0, fx.blood - dt * 0.08);
      return P.wound > 0;
    });
    return;
  }
  P.alive = false;
  P.free = false;
  dead = true;
  UI.unhint();
  VO.stop();
  UI.ask(null);
  S.play('hit', { bus: 'self', vol: 1.1 });
  fx.blood = 1;
  fx.hurt = 1;
  PL.jolt(1.2);
  S.muffle(0.85);
  const e0 = P.eye,
    p0 = P.pitch,
    s = r() < 0.5 ? -1 : 1;
  P.rail = {
    t: 0,
    d: 0.85,
    f: q => {
      const e = q * q;
      P.eye = lerp(e0, 0.18, e);
      P.want = 0.18;
      P.pitch = lerp(p0, 0.35, e);
      P.roll = s * 1.2 * e;
    },
    end: () => {
      S.play('fall', { bus: 'self', vol: 1 });
      P.rail = {
        t: 0,
        d: 1e9,
        f: () => {
          P.eye = 0.18;
          P.roll = s * 1.2;
        },
      };
    },
  };
  ST.arms.show('none');
}
// a German soldier in his own trench
export class Ger extends Sol {
  constructor(o) {
    super({ kind: r.pick(['ger/ger1/feld', 'ger/ger2/pickel', 'ger/ger1/stahl']), ger: true, still: true, mud: r.r(0.3, 0.5), ...o });
    this.path = o.path || null;
    this.i = 0;
    this.re = o.re ?? r.r(1.1, 1.8);
    this.st = 'go';
    this.mode = 'run';
    this.act = o.act || null;
    this.play(o.path ? 'rrun' : 'aim', 0.2);
  }
}
// without a mouse the rifle finds its man by itself once he is nearly in front
function steady(dt) {
  if ((I.mt || 0) < 1 || !GUN.on || !P.free || !P.alive || Math.abs(I.kbTurn) > 0.3) return;
  let b = null,
    bd = 1e9;
  for (const m of sol) {
    if (!m.ger || m.dead || m.calm) continue;
    const dx = m.x - P.x,
      dz = m.z - P.z,
      d = Math.hypot(dx, dz);
    if (d > 17 || d > bd || !see(m.x, m.y + 1.4, m.z, P.x, P.y + 1.4, P.z)) continue;
    const e = ((((Math.atan2(-dx, -dz) - P.yaw + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
    if (Math.abs(e) < 0.55) {
      b = e;
      bd = d;
    }
  }
  if (b !== null) {
    P.yaw += clamp(b, -1.7 * dt, 1.7 * dt);
    P.pitch += clamp(-0.02 - P.pitch, -dt, dt);
  }
}
function foes(dt) {
  for (const m of sol) {
    if (!m.ger || m.dead || m.calm) continue;
    const dx = P.x - m.x,
      dz = P.z - m.z,
      d = Math.hypot(dx, dz);
    const vis = P.alive && d < 26 && see(m.x, m.y + 1.5, m.z, P.x, P.y + (P.down ? 0.5 : 1.4), P.z);
    m.spd = 0;
    if (m.path && m.i < m.path.length && !(vis && d < (m.rush ? 1.7 : 9))) {
      const p = m.path[m.i],
        ex = p[0] - m.x,
        ez = p[1] - m.z,
        q = Math.hypot(ex, ez),
        v = m.rush ? 3.6 : 2.6;
      if (q < 0.2) {
        m.i++;
      } else {
        m.x += (ex / q) * v * dt;
        m.z += (ez / q) * v * dt;
        m.y = damp(m.y, F.foot(m.x, m.z), 14, dt);
        m.play('rrun', 0.2);
        m.rate = v / 3.07;
        m.spd = v;
        m.yaw = turn(m.yaw, Math.atan2(-ex, -ez), 9 * dt);
      }
      continue;
    }
    m.rate = 1;
    if (d < 26) m.yaw = turn(m.yaw, Math.atan2(-dx, -dz), 8 * dt);
    if (!vis) {
      m.play('aim', 0.25);
      m.w0 = 0;
      if (m.path && m.i >= m.path.length && d < 20 && (m.hunt = (m.hunt || 0) + dt) > 4) {
        m.path = [[P.x, P.z]];
        m.i = 0;
        m.hunt = 0;
      }
      continue;
    }
    if (m.nade && d > 5 && d < 17) {
      m.nade = false;
      m.play('throw', 0.15);
      m.busy = 1.3;
      say('g02', { from: m, async: true });
      const t = G.t + 0.55;
      every(() => {
        if (G.t < t) return;
        if (!m.dead) {
          const T0 = 1.05,
            tx = P.x + r.s() * 1.2,
            tz = P.z + r.s() * 0.3;
          toss(m.x, m.y + 1.8, m.z, (tx - m.x) / T0, 4.4, (tz - m.z) / T0, 2.5, true);
          UI.ask('SPACE', 'Bomb! Get down or get away');
          const q = G.t + 2.2;
          every(() => {
            if (G.t < q) return;
            UI.ask(null);
            return false;
          });
        }
        return false;
      });
      continue;
    }
    if (m.busy > 0) {
      m.busy -= dt;
      continue;
    }
    m.play('aim', 0.2);
    m.w0 = (m.w0 || 0) + dt;
    if (m.w0 > m.re * (G.easy || 1)) {
      m.w0 = -r.r(0.6, 1.2);
      m.play('fire', 0.05, 0);
      m.busy = 0.9;
      S.play('rifle', { pos: [m.x, m.y + 1.4, m.z], vol: 0.95, ref: 9, var: 0.06, trench: 0.5, rev: 0.5 });
      X.muzzle(m.x - Math.sin(m.yaw) * 1.0, m.y + 1.42, m.z - Math.cos(m.yaw) * 1.0, 1);
      const ph = clamp(0.72 - d * 0.035) * (P.v > 1.5 ? 0.6 : 1) * (P.down ? 0.55 : 1);
      if (r() < ph) hurtG('rifle', dx / d, dz / d);
      else {
        S.play('crack', { bus: 'self', vol: 0.55, trench: 0.5 });
        X.kick(P.x + (dx / d) * 0.8 + r.s() * 0.4, P.y + r.r(0.8, 1.9), P.z + (dz / d) * 0.4, 0.6);
        PL.jolt(0.2);
        PL.flinch(r() < 0.5 ? -1 : 1, 0.7);
      }
    }
  }
}
const turn = (a, b, k) => {
  const e = ((((b - a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
  return a + e * Math.min(1, k);
};
const left = () => sol.filter(m => m.ger && !m.dead && !m.calm).length;
const RT = [
    [32, Z - 3.6],
    [28.1, Z - 3.6],
    [28, Z - 0.6],
    [26.6, Z],
  ],
  LT = [
    [14, Z - 3.6],
    [18, Z - 3.6],
    [18, Z - 0.8],
    [19.4, Z],
  ];
// a stretch of their trench that is open for now
const only = (a, b) => (x, z) => (x > a && x < b ? [x, z] : [P.x, P.z]);
export async function fight(o = {}) {
  const tk = token();
  dead = hot = G.f1 = false;
  GUN.bombs = GUN.re = GUN.cool = 0;
  begin(3, o.fresh, 452);
  UI.unhint();
  G.easy = 1 + G.played.length * 0.1;
  P.wound = P.wound || 0;
  G.god = false;
  if (o.fresh) {
    UI.clear();
    W.reset();
    clearCast();
    ST.light();
    U.uFogD.value = 0.0055;
    PL.place(22.7, Z + 3.4, 0);
    P.world = 'open';
    P.arms = ST.arms;
    ST.arms.show('rifle');
    P.free = true;
    fadeBg(0, 1);
    bed('battle', 0.5);
  }
  UI.men(G.men);
  UI.show('men'); // also for a man who was brought here in the dark
  for (const g of guns) {
    g.on = false;
    g.quiet();
  }
  guns.length = 0;
  // the men right behind you get in beside you. the rest are out of it, and must not be left standing in the field
  for (const m of [...sol])
    if (!m.dead && !m.ger && (m.still || m.z > Z + 12)) {
      m.dead = true;
      m.st = 'gone';
      m.remove();
    }
  W0.on = true;
  W0.rifles = 0;
  W0.shellEvery = 5;
  W0.shellNear = 0;
  W0.onPlayer = null;
  W0.smoke = 0;
  P.lim = [18.6, 27.4, Z - 1, Z + 30];
  P.block = only(3, 43);
  P.hold = 'hip';
  GUN.on = true;
  GUN.ammo = 10;
  G.floor = 300;
  P.shellSafe = true;
  score.play('fight', { loop: true, vol: 0.6, fade: 1 });
  W0.onKill = null;
  W0.onArrive = null;
  const dx = P.x > 23.2 ? -4.6 : 4.8;
  const e1 = new Ger({ x: clamp(P.x + dx, 18.8, 27.2), z: Z + 0.05, yaw: 0, re: 2.4 });
  say('g01', { from: e1, async: true });
  const upd = every(dt => {
    if (P.world == 'open' && F.sG.at(P.x, P.z) < -0.12) P.world = 'ger';
    if (P.world == 'ger' && P.lim) {
      P.lim = null;
      S.hide(0);
      S.space(true);
    }
    weapon(dt);
    steady(dt);
    foes(dt);
    upBombs(dt);
    UI.men(G.men);
    P.fear = Math.max(0.5, P.fear - dt * 0.1);
    if (I.hit.use && GUN.bombs > 0 && P.free && P.alive && !GUN.lock) {
      GUN.bombs--;
      const d = V(0, 0, -1).applyQuaternion(ST.cam.quaternion),
        e = eye();
      toss(e[0] + d.x * 0.4, e[1] + 0.1, e[2] + d.z * 0.4, d.x * 8.4, 3.4 + d.y * 6, d.z * 8.4, 1.75, false);
      S.play('cloth', { bus: 'self', vol: 0.6 });
      UI.sub('', GUN.bombs ? `${GUN.bombs} bomb${GUN.bombs > 1 ? 's' : ''} left` : 'No bombs left', 2);
    }
  });
  // the same fight is going on in every bay along the line
  let dq = 1.2,
    calm = false;
  const din = every(dt => {
    dq -= dt;
    if (dq > 0) return;
    dq = r.r(0.35, 1.8) * (calm ? 3.4 : 1);
    const q = r(),
      s = r() < 0.5 ? -1 : 1,
      p = [P.x + s * r.r(13, 46), P.y + 1.5, Z + r.r(-14, 10)];
    if (q < 0.5) S.play('riflef', { pos: p, vol: 0.8, ref: 14, rev: 0.7, var: 0.1, trench: 0.15 });
    else if (q < 0.68) S.play('rifle', { pos: p, vol: 0.7, ref: 10, rev: 0.7, var: 0.08, air: 90 });
    else if (q < 0.8) S.play('boomf', { pos: p, vol: 0.75, ref: 20, rev: 0.8, var: 0.12 });
    else if (q < 0.88) S.play('grenade', { pos: p, vol: 0.8, ref: 9, rev: 0.8, var: 0.1, air: 80 });
    else S.play('scream', { pos: p, vol: 0.55, ref: 7, rev: 0.9, var: 0.1, air: 70 });
  });
  // everything here can be interrupted by dying, and the next man picks it up
  const phase = async f => {
    hot = true;
    for (;;) {
      let go = true; // once he is dead, what he was waiting for must not run on beside the next man
      const q = await Promise.race([f(() => go).then(() => 'ok'), until(() => dead).then(() => 'dead')]);
      go = false;
      if (q == 'ok' && !dead) break;
      await fall();
    }
    hot = false;
  };
  const fall = async () => {
    VO.stop();
    UI.ask(null);
    await wait(1.3);
    S.play('heart', { bus: 'self', vol: 0.9, len: 2.2 });
    fadeBg(1, 1.8);
    await wait(1.9);
    const px = P.x,
      pz = P.z,
      who = G.me;
    S.muffle(1);
    for (const b of bombs) ST.S.remove(b.m);
    bombs.length = 0;
    // the others deal with the ones who got him. if they were left, the next man would walk into the same rifles for ever
    for (const m of [...sol]) if (m.ger && !m.dead && !m.calm) W.kill(m, { f: 3, hit: 1, dz: -1 });
    const b = new Sol({ kind: kindOf(who), x: px, z: pz, yaw: P.yaw, mode: 'run' });
    b.play('stand', 0);
    const c = W0.count;
    W0.count = false;
    W.kill(b, { f: 3, hit: 1, dx: 0, dz: 0 });
    W0.count = c;
    for (let i = 0; i < 120; i++) b.rag && b.rag.step();
    b.rag && b.rag.write();
    lose();
    await death({ why: 'fight' });
    intro(4).catch(() => {});
    await wait(1.5);
    PL.place(23, Z + 0.05, P.yaw);
    P.world = 'ger';
    P.alive = true;
    P.arms = ST.arms;
    ST.arms.show('rifle');
    P.free = true;
    GUN.ammo = 10;
    GUN.re = 0;
    fx.blood = fx.hurt = fx.flash = 0;
    S.tone(false);
    S.bus('world', 1, 1);
    S.bus('amb', 1, 1);
    S.muffle(0);
    dead = false;
    grace = G.t + 3;
    UI.show('men');
    score.play('fight', { loop: true, vol: 0.6, fade: 1.5 });
    G.easy = 1 + G.played.length * 0.12;
    fadeBg(0, 0.9);
  };
  try {
    UI.hint(
      [
        ['Click F', 'shoot, or stab when close'],
        ['Right click C', 'aim'],
      ],
      9,
    );
    await phase(async go => {
      await until(() => P.world == 'ger' || e1.dead);
      await until(() => left() == 0, 22);
      if (!go()) return;
      if (!G.f1) {
        G.f1 = true;
        new Ger({ x: 32, z: Z - 3.6, path: RT.slice(1), re: 1.5 });
        setT(1.6, () => new Ger({ x: 14, z: Z - 3.6, path: LT.slice(1), re: 1.7, rush: true }));
      }
      await wait(2.2);
      await until(() => left() == 0, 45);
    });
    for (const m of sol) if (m.ger && !m.dead) W.kill(m, { f: 4, hit: 1, dz: -1 });
    G.f1 = false;
    UI.unhint();
    score.stop(3);
    W0.shellEvery = 9;
    await wait(0.8);
    const cpl = man('brit/d/brodie', 24.6, Z + 0.2, 1.2, 'crouch', { safe: true }),
      d2 = man('brit/c/brodie', 26.4, Z - 0.1, -1.2, 'crouch', { safe: true }),
      d3 = man('brit/a/brodie', 19.7, Z - 0.45, Math.PI / 2, 'aim', { safe: true, rad: 0.3 });
    cpl.watch = true;
    cpl.play('talk', 0.5);
    GUN.on = false;
    P.look0 = [24.6, F.floorG(24.6, Z) + 1.3, Z + 0.2, 2.4];
    setT(2.6, () => {
      P.look0 = null;
    });
    await say('g07', { from: cpl });
    // the boy
    await until(() => true);
    const boy = new Sol({ kind: 'ger/ger1/feld', ger: true, still: true, x: 12, z: Z + 0.75, yaw: 0, mud: 0.45 });
    boy.calm = boy.safe = true;
    boy.vis = false;
    boy.play('idle', 0);
    UI.hint([['', 'Go left, around the corner, and search the dugout.']], 12);
    await until(() => P.x < 15.0 && P.z > Z - 1.7, 40);
    P.free = false;
    UI.unhint();
    if (P.x >= 15.0 || Math.hypot(P.x - 13.75, P.z - Z + 0.42) > 4) {
      await fade(1, 0.4);
      PL.place(13.7, Z - 0.45, 1.2);
      P.world = 'ger';
      await fade(0, 0.4);
    } else {
      const x0 = P.x,
        z0 = P.z;
      PL.stance(false);
      await PL.goRail(0.9, k => {
        const e = k * k * (3 - 2 * k);
        P.x = lerp(x0, 13.75, e);
        P.z = lerp(z0, Z - 0.42, e);
        P.y = F.foot(P.x, P.z);
        P.yaw = turn(P.yaw, 1.15, 0.12);
        P.pitch = lerp(P.pitch, 0, 0.1);
      });
    }
    boy.vis = true;
    boy.x = 11.0;
    boy.z = Z + 0.72;
    boy.y = F.floorG(11, Z + 0.3);
    boy.play('handsup', 0);
    boy.yaw = Math.atan2(-(P.x - 11), -(P.z - boy.z));
    P.hold = 'down';
    const lp = ST.lamp;
    lp.color.setRGB(0.86, 0.93, 1);
    lp.intensity = 0;
    const bw = every(dt => {
      lp.intensity = damp(lp.intensity, boy.dead || bw.off ? 0 : 1.5, 2.5, dt);
      lp.position.set(P.x - 0.35, P.y + 2.0, P.z - 0.15);
      if (!boy.dead) {
        boy.rate = 0;
        boy.t = 1.85 + Math.sin(G.t * 1.25) * 0.48;
      }
      if (boy.dead) {
        if (lp.intensity < 0.02) {
          lp.color.set(0xffb060);
          lp.intensity = 0;
          return false;
        }
        return;
      }
      const tx = P.x - 1.62,
        tz = P.z + 0.1,
        dx = tx - boy.x,
        dz = tz - boy.z,
        l = Math.hypot(dx, dz);
      if (l > 0.04 && !bw.off) {
        const v = Math.min(l, dt * 0.62);
        boy.x += (dx / l) * v;
        boy.z += (dz / l) * v;
        boy.y = damp(boy.y, F.floorG(boy.x, boy.z), 8, dt);
      }
      boy.yaw = turn(boy.yaw, Math.atan2(-(P.x - boy.x), -(P.z - boy.z)), 0.1);
      if (bw.off && lp.intensity < 0.02) {
        lp.color.set(0xffb060);
        lp.intensity = 0;
        return false;
      }
    });
    calm = true;
    say('g04', { from: boy, async: true, name: 'German soldier' });
    const lk = every(() => {
      if (boy.dead || !P.look0b) return false;
      P.look0 = [boy.x, boy.y + 1.4, boy.z, 4];
    });
    P.look0b = true;
    P.look0 = [boy.x, boy.y + 1.4, boy.z, 4];
    await wait(2.6);
    await say('g05', { from: boy, name: 'German soldier' });
    P.hold = 'hip';
    const c = await UI.choose('He is seventeen. What do you do?', 'Take him prisoner.', 'Shoot him.');
    G.flags.boy = c == 1 ? 'spared' : 'shot';
    P.look0b = false;
    P.look0 = null;
    if (c == 1) {
      await say('g06', { from: boy, name: 'German soldier' });
      bw.off = true;
      P.hold = 'down';
      UI.fact('Some prisoners were spared. Some were shot. It came down to one man deciding in one second.', 8);
    } else {
      GUN.cool = 0;
      ST.arms.fire();
      S.play('shot', { bus: 'self', vol: 1, trench: 0.5 });
      const mz = V(0.06, -0.1, -1.25).applyMatrix4(ST.cam.matrixWorld);
      X.muzzle(mz.x, mz.y, mz.z, 0.8);
      PL.jolt(0.4);
      boy.spd = 0;
      boy.safe = false;
      W0.screamT = G.t + 9;
      W.kill(boy, { dx: Math.sin(P.yaw) * -1, dz: -Math.cos(P.yaw), f: 5, hit: 1, snd: true });
      S.muffle(0.6);
      await wait(3.2);
      S.muffle(0);
      UI.fact('He had his hands up. Killing a man who has surrendered was against the laws of war. It still happened, on both sides.', 10);
      await wait(0.8);
    }
    calm = false;
    P.free = true;
    UI.hint([['', 'Go right, back to the others.']], 10);
    await until(() => P.x > 18.4 && P.z > Z - 1.4, 35);
    if (P.x < 18.4 || P.z < Z - 1.4) {
      await fade(1, 0.4);
      PL.place(20.5, Z, -1.5);
      P.world = 'ger';
      await fade(0, 0.4);
    }
    UI.unhint();
    cpl.watch = true;
    cpl.play('idle', 0.4);
    d2.play('sitc', 0.5);
    d2.x = 26.4;
    d2.z = Z + 0.42;
    d2.yaw = 0;
    P.block = only(17.4, 28.6);
    P.look0 = [24.6, F.floorG(24.6, Z) + 1.55, Z + 0.2, 2.2];
    await say('g08', { from: cpl });
    P.look0 = [26.4, F.floorG(26.4, Z) + 1.1, Z + 0.4, 2.2];
    await say('g09', { from: d2 });
    P.look0 = null;
    await wait(1.6);
    await say('g10', { from: cpl });
    // they want it back
    GUN.on = true;
    GUN.bombs = 3;
    score.play('fight', { loop: true, vol: 0.7, fade: 0.6 });
    d2.z = Z - 0.1;
    d2.y = F.foot(26.4, Z - 0.1);
    d2.play('crouch', 0.3);
    say('g11', { from: d2, async: true });
    W0.shellEvery = 3;
    UI.hint(
      [
        ['E', 'throw a bomb'],
        ['Click', 'shoot'],
        ['SPACE', 'get down'],
      ],
      10,
    );
    const waves = [
      [1, 0],
      [0, 1],
      [1, 1],
      [1, 1],
    ];
    let w = 0,
      sent = -1;
    await phase(async go => {
      for (; w < waves.length;) {
        const [a, b] = waves[w];
        // each lot comes once, however many men it kills, so this always ends
        if (sent < w) {
          sent = w;
          for (let k = 0; k < a; k++) new Ger({ x: 36, z: Z - 3.6, path: RT, re: 1.5, nade: w > 0, rush: w == 3 });
          for (let k = 0; k < b; k++) new Ger({ x: 10.5, z: Z, path: [[13.8, Z - 0.2], ...LT], re: 1.6, nade: w > 1 && r() < 0.6 });
          if (w >= 2) setT(2.5, () => new Ger({ x: 36, z: Z - 3.6, path: RT, re: 1.6 }));
        }
        await wait(3);
        await until(() => left() == 0, 26);
        if (!go()) return;
        w++;
        lose(r.i(16, 30), 330);
        await wait(w == 4 ? 0.4 : 1.4);
        if (!go()) return;
      }
    });
    for (const m of sol) if (m.ger && !m.dead && !m.calm) W.kill(m, { f: 4, hit: 1, dz: -1 });
    GUN.on = false;
    UI.unhint();
    score.stop(2.5);
    GUN.bombs = 0;
    await wait(0.8);
    cpl.play('talkb', 0.4);
    await say('g12', { from: cpl });
    await wait(1.4);
    await say('g13', { from: cpl });
    await say('g14', { from: d2 });
    await wait(0.6);
    await fade(1, 2.2);
    UI.clear();
    // SPACE turns the page now, it must not throw him on the ground as well. and the class has to be able to talk over the fight
    P.free = false;
    S.bus('world', 0.25, 1.5);
    S.bus('amb', 0.4, 1.5);
    await UI.page(
      '<p class="q">Why they could not stay</p><p class="t">The Germans attacked from both sides. The bombs (hand grenades) ran out. Nobody could bring more across no man\'s land through the shells and machine guns.</p>',
    );
    S.bus('world', 1, 0.6);
    S.bus('amb', 1, 0.6);
    // the way back: heard and counted, not seen
    UI.men(G.men);
    UI.show('men');
    UI.sub('', "Then they had to go back across no man's land.", 8);
    const at = (x, z) => ({ x: P.x + x, y: P.y, z: P.z + z });
    for (let i = 0; i < 4; i++) S.play('mg1', { pos: [P.x - 14 + i * 10, 2, P.z + 6], vol: 0.8, ref: 30, rev: 0.8, delay: 0.3 + i * 1.35, len: 1.5, keep: true });
    setT(1.5, () => say('f15', { from: at(-7, 12), async: true, nosub: true }));
    setT(3.6, () => say('f08', { from: at(9, 22), async: true, nosub: true }));
    const n0 = Math.max(286, G.men);
    await tween(5.6, k => {
      G.men = Math.round(lerp(n0, 286, k));
      UI.men(G.men);
    });
    await wait(1.8);
    UI.clear();
  } finally {
    din();
    upd();
    for (const b of bombs) ST.S.remove(b.m);
    bombs.length = 0;
    // if he left in the middle, the next part, or this one again, has already begun and must be let alone
    if (token() == tk) {
      hot = false;
      GUN.on = false;
      GUN.bombs = 0;
      P.block = null;
      P.look0 = null;
      G.god = false;
      UI.unhint();
      UI.ask(null);
    }
  }
}
const setT = (s, f) => {
  const t = G.t + s,
    k = token();
  every(() => {
    if (token() != k) return false;
    if (G.t < t) return;
    f();
    return false;
  });
};
