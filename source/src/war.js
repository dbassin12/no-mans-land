// machine guns that really sweep, shells that really dig, and the men caught between them
import * as T from 'three';
import * as F from './field.js';
import * as W from './world.js';
import * as WR from './wire.js';
import * as K from './crowd.js';
import * as X from './parts.js';
import * as RD from './ragdoll.js';
import * as PR from './props.js';
import * as S from './audio.js';
import { G } from './core.js';
import { P, jolt, knock, flinch } from './player.js';
import { L } from './gfx.js';
import { fx } from './post.js';
import { ST } from './stage.js';
import { seat } from './debris.js';
import { clamp, lerp, damp, ss, rng, TAU, noise, fbm } from './util.js';
export const r = rng(1916);
const rv = rng(77); // chances that only change how things look, kept apart from the ones that decide who is hit
export const guns = [],
  shells = [],
  sol = [];
export const W0 = {
  on: false,
  rifles: 0,
  shellEvery: 0,
  shellNear: 0,
  shellT: 1,
  mgHit: 1,
  onPlayer: null,
  max: 46,
  spawn: null,
  near: 0,
  crackT: 0,
  moanT: 3,
  screamT: 0,
  count: true,
  smoke: 0,
  smokeT: 0,
  killRate: 1,
  stk: 0,
  st0: 0,
  st1: 0,
};
// ---- guns
export class Gun {
  constructor(o) {
    Object.assign(
      this,
      {
        x: 0,
        z: F.ZG + 1.75,
        a: 0,
        c: 0,
        w: 0.13,
        dir: 1,
        om: 0.075,
        t: 0,
        state: 'fire',
        left: 12,
        acc: 0,
        D: 110,
        main: false,
        aimAt: null,
        err: 0,
        snd: null,
        hush: 0,
        on: true,
      },
      o,
    );
    this.y = F.ground(this.x, this.z) + 0.34;
    guns.push(this);
  }
  update(dt) {
    if (!this.on || this.hold) {
      this.quiet();
      return;
    }
    this.t += dt;
    this.left -= dt;
    if (this.state == 'fire') {
      if (this.left <= 0) {
        this.state = 'load';
        this.left = this.main ? 4.6 * G.easy : r.r(3, 6);
        this.quiet();
        if (this.main) G.lull = this.left;
      }
    } else if (this.left <= 0) {
      this.state = 'fire';
      this.left = this.main ? r.r(9, 13) : r.r(8, 16);
      this.burst = 0;
    }
    // where the gunner is looking: wherever men are standing up
    let tx = this.c0 || this.x,
      tz = this.z + this.D;
    if (this.aimAt) {
      [tx, tz] = this.aimAt();
    } else {
      let b = null,
        bs = 1e9;
      for (const m of sol) {
        if (m.dead || m.low || m.z < this.z + 6) continue;
        const s = Math.abs(m.x - (this.lane ?? this.x)) * 1.0 + Math.abs(m.z - this.z - 90) * 0.25;
        if (s < bs) {
          bs = s;
          b = m;
        }
      }
      if (b) {
        tx = b.x;
        tz = b.z;
      }
    }
    const want = Math.atan2(tx - this.x, tz - this.z);
    this.c = damp(this.c, want, this.main ? 1.1 : 0.7, dt);
    const d = Math.hypot(tx - this.x, tz - this.z);
    this.D = damp(this.D, clamp(d, 12, 175), 1.5, dt);
    const w = this.w * clamp(60 / Math.max(this.D, 20), 0.55, 2.4),
      om = this.om * clamp(75 / Math.max(this.D, 20), 0.6, 2.6);
    this.a += this.dir * om * dt;
    if (this.a > this.c + w) {
      this.a = Math.min(this.a, this.c + w + 0.02);
      this.dir = -1;
    }
    if (this.a < this.c - w) {
      this.a = Math.max(this.a, this.c - w - 0.02);
      this.dir = 1;
    }
    if (this.state != 'fire') return;
    this.sound();
    this.acc += dt * 8.6;
    while (this.acc >= 1) {
      this.acc--;
      const a = this.a + r.s() * 0.0055,
        low = r() < 0.52;
      fire(this.x, this.y, this.z, a, low ? Math.max(9, this.D + r.r(-13, 9)) : this.D, low ? -0.08 : r.r(0.35, 1.25) + r.s() * 0.35, this);
      stitch(this, a);
    }
    if (r() < dt * 17) X.muzzle(this.x + Math.sin(this.a) * 0.7, this.y + 0.02, this.z + Math.cos(this.a) * 0.7, clamp(Math.abs(P.z - this.z) / 45, 0.9, 2.6));
  }
  sound() {
    if (!this.snd || this.snd.end) {
      const n = S.choose('mg');
      if (n)
        this.snd = S.play(n, {
          pos: [this.x, this.y, this.z],
          vol: this.main ? 1.0 : 0.62,
          ref: 26,
          loop: true,
          sos: false,
          rate: this.main ? 1 : r.r(0.92, 1.06),
          rev: 0.8,
          air: 260,
          off: r() * S.dur(n) * 0.6,
          keep: true,
        });
    } else if ((this.sm = (this.sm || 0) + 1) % 6 == 0) this.snd.move(this.x, this.y, this.z);
  }
  quiet(tail = true) {
    if (this.snd) {
      this.snd.stop(0.07);
      this.snd = null;
      if (tail) S.play('mgtail', { pos: [this.x, this.y, this.z], vol: this.main ? 1 : 0.62, ref: 26, rev: 0.8, air: 260 });
    }
  }
}
// what a bullet finds where it comes down: water, grass, chalk or plain earth
let pools = null;
function strike(x, z, ux, uz, k) {
  if (!pools) {
    pools = [];
    ST.S.traverse(o => {
      if (!o.isInstancedMesh || o.geometry.type != 'CircleGeometry') return;
      const a = o.instanceMatrix.array;
      for (let i = 0; i < o.count; i++) pools.push([a[i * 16 + 12], a[i * 16 + 13], a[i * 16 + 14], Math.hypot(a[i * 16], a[i * 16 + 1], a[i * 16 + 2])]);
    });
  }
  const g = F.ground(x, z);
  for (const p of pools) if (Math.abs(p[0] - x) < p[3] && g < p[1] && Math.hypot(p[0] - x, p[2] - z) < p[3]) return X.spurt(x, p[1], z, ux, uz, k, 'water');
  const h = g - F.base(x, z),
    gr = h > -0.16 && h < 0.42 ? (fbm(x * 0.16 + 7, z * 0.16, 3) - 0.42) * 4 * ss(-128, -10, z) : 0;
  X.spurt(x, g, z, ux, uz, k, rv() < gr ? 'grass' : rv() < 0.1 + ss(0.12, 0.5, h) * 0.45 ? 'chalk' : 'earth');
}
// the gun as the men in front of it see it. every round of the burst throws up earth on one line that runs in from the side and closes on
// the man the gunner is after, in step with the sweep. so it can be seen coming, seen to turn, and seen to come back. it hits nobody: fire() does that
const hidden = (g, ux, uz, t) => {
  const sl = (F.ground(g.x + ux * t, g.z + uz * t) - g.y) / t;
  for (let q = t - 0.7; q > t - 7 && q > 2; q -= 0.7) if (F.ground(g.x + ux * q, g.z + uz * q) > g.y + sl * q + 0.4) return true;
  return false;
};
function stitch(g, a) {
  const ux = Math.sin(a),
    uz = Math.cos(a),
    pd = Math.hypot(P.x - g.x, P.z - g.z),
    you = g.main && P.world == 'open' && Math.abs(g.D - pd) < 8,
    D = you ? Math.min(g.D, pd) : g.D,
    off = Math.abs(a - (you ? Math.atan2(P.x - g.x, P.z - g.z) : g.c)) * D,
    t1 = Math.max(4, D - lerp(1.2, 12.5, clamp(off / 11.5)) * (g.main ? 1 : 0.4) + rv.s() * 0.6);
  wood(g, a, ux, uz, D);
  if (Math.hypot(g.x + ux * t1 - P.x, g.z + uz * t1 - P.z) > 58) return;
  // if the ground there is hidden from the gun the round strikes the lip in front of it. so a man in a hole sees the edge jump
  let t = t1;
  for (let i = 0; i < 16 && hidden(g, ux, uz, t); i++) t -= 0.4;
  const x = g.x + ux * t,
    z = g.z + uz * t,
    dx = x - P.x,
    dz = z - P.z,
    d = Math.hypot(dx, dz);
  if (z > -2 || F.sG.at(x, z) < 0.2) return;
  strike(x, z, ux, uz, rv.r(0.95, 1.35));
  if (d < 18 && rv() < 0.8) S.play('dirt', { pos: [x, P.y, z], vol: 0.5, ref: 3, var: 0.18, rev: 0 });
  if (d < 2.7 && P.alive && P.world == 'open') {
    // close enough to throw it in your face
    X.fling(x, F.ground(x, z) + 0.15, z, 1.2 - d * 0.25);
    if (fx.lens < 0.34) fx.lens = Math.min(0.34, fx.lens + 0.06 * (2.9 - d));
    P.mudT = Math.min(0.95, P.mudT + 0.012);
  }
}
// on its way out through the wire it finds a post or a strand now and then
function wood(g, a, ux, uz, D) {
  if (P.z > -96 || P.z < -170) return;
  const sl = (F.ground(g.x + ux * D, g.z + uz * D) + 0.5 - g.y) / D;
  for (const p of WR.posts) {
    if (p[2] < -100 && Math.abs(p[0] - P.x) < 34) {
      const [al, lat] = hitN(p[0], p[2], ux, uz, g.x, g.z);
      if (al < 2 || al > D + 6 || Math.abs(lat) > (p[4] ? 0.016 : 0.045)) continue;
      const y = g.y + sl * al;
      if (y < p[1] + 0.05 || y > p[1] + p[3]) continue;
      p[4] ? X.spark(p[0], y, p[2], ux, uz, 1.3) : X.splinter(p[0], y, p[2], ux, uz, 1.3);
      return;
    }
  }
  if (rv() < 0.05) {
    const z = rv() < 0.5 ? rv.r(-155, -151.4) : rv.r(-162.8, -159.4),
      t = (z - g.z) / uz,
      x = g.x + ux * t,
      y = g.y + sl * t;
    if (t < D && WR.at(x, z) && y < F.ground(x, z) + 1.1 && y > F.ground(x, z)) X.spark(x, y, z, ux, uz, 0.9);
  }
}
const hitN = (x, z, ux, uz, ox, oz) => {
  const dx = x - ox,
    dz = z - oz;
  return [dx * ux + dz * uz, dx * uz - dz * ux];
};
// one bullet, followed over the real ground until it meets earth or a man
export function fire(gx, gy, gz, a, D, h, gun, o = {}) {
  const ux = Math.sin(a),
    uz = Math.cos(a);
  const ax = gx + ux * D,
    az = gz + uz * D,
    sl = (F.ground(ax, az) + h - gy) / D;
  let tm = 190,
    best = null,
    bt = 1e9;
  for (const m of sol) {
    if (m.dead || (gun && m.ger) || (!gun && !o.any && m.ger)) continue;
    const [al, lat] = hitN(m.x, m.z, ux, uz, gx, gz);
    if (al < 1 || al > 190 || Math.abs(lat) > 0.27) continue;
    const y = gy + sl * al;
    if (y < m.y + 0.04 || y > m.y + m.top) continue;
    if (al < bt && (!m.low || r() < 0.35)) {
      bt = al;
      best = m;
    }
  }
  let pl = false;
  if (P.world != 'trench' && P.alive && !o.noP) {
    const [al, lat] = hitN(P.x, P.z, ux, uz, gx, gz);
    if (al > 1 && al < 190) {
      const y = gy + sl * al,
        t = P.y + (P.down ? 0.36 : P.eye + 0.12),
        al2 = Math.abs(lat);
      if (al2 < 0.25 && y > P.y + 0.03 && y < t && al < bt && (!P.down || r() < 0.38)) {
        pl = true;
        bt = al;
      }
      W0.plat = lat;
      if (al2 < 3.2 && y < P.y + 3.4) {
        W0.missA = al;
        W0.miss = al2;
      } else W0.miss = 9;
    } else W0.miss = 9;
  } else W0.miss = 9;
  let gt = null;
  for (let t = 1.6; t < tm && t < bt + 0.6; t += 0.75) {
    const x = gx + ux * t,
      z = gz + uz * t,
      y = gy + sl * t;
    if (z > -1.2) break;
    if (y < F.ground(x, z) - 0.02 && !F.inG(x, z)) {
      gt = t - 0.4;
      break;
    }
  }
  if (gt !== null && gt < bt) {
    best = null;
    pl = false;
    const x = gx + ux * gt,
      z = gz + uz * gt,
      d = Math.hypot(x - P.x, z - P.z);
    // a gun already draws its own line, so only a stray of its rounds shows here
    const stray = gun && !gun.rifle;
    if (d < 48 && (!stray || rv() < 0.16)) {
      strike(x, z, ux, uz, stray ? 0.75 : rv.r(0.9, 1.25));
      if (d < 16 && !stray) S.play('dirt', { pos: [x, P.y, z], vol: 0.55, ref: 3, var: 0.18, rev: 0 });
    }
    bt = gt;
  }
  // crack of a near one
  if (W0.miss < 3.2 && bt >= W0.missA - 1.5 && !pl) {
    W0.near = 1;
    P.fear = Math.min(1, P.fear + 0.12);
    if (G.t > W0.crackT) {
      W0.crackT = G.t + 0.055;
      const s = W0.plat > 0 ? 1 : -1;
      S.play('crack', { pos: [P.x + s * W0.miss, P.y + 1.4, P.z - 1], vol: 0.95 * (1 - W0.miss * 0.2), ref: 2.2, var: 0.14, rev: 0.3 });
      if (W0.miss < 1.1) jolt(0.14);
      flinch(s, 1 - W0.miss / 3.4);
    }
    if (r() < 0.6) {
      const y = gy + sl * W0.missA;
      X.streak(gx + ux * W0.missA, y, gz + uz * W0.missA, ux, sl, uz, 9);
    }
  }
  if (pl) {
    W0.onPlayer && W0.onPlayer('gun', ux, uz, bt);
  } else if (best) {
    kill(best, { dx: ux, dz: uz, f: r.r(3, 6.5), hit: r.pick([0, 0, 1, 1, 1, 1, 3, 4, 7, 10, 13]), snd: true });
  }
  return best || pl;
}
// ---- shells. you hear them first
export function shell(x, z, k = 1, lead = 1.7, o = {}) {
  const d = Math.hypot(x - P.x, z - P.z);
  if (!o.kind) o = { ...o, kind: X.kindOf(k, rv()) }; // the small ones scream, the heavy ones come down like a train
  const rt = (o.big ? 0.85 : 1) * { whizz: 1.22, how: 1, big: 0.8 }[o.kind];
  const s = { x, z, k, t: lead, o };
  shells.push(s);
  if (d < 130 && !o.quiet) {
    const n = S.choose('whistle');
    if (n) {
      const q = r.r(0.92, 1.1) * rt,
        L = S.dur(n) / q;
      s.snd = S.play(n, {
        pos: [x, F.ground(x, z) + 8, z],
        vol: clamp(1.15 - d / 120, 0.15, 1),
        ref: 22,
        rate: q,
        delay: Math.max(0, lead - L),
        off: Math.max(0, L - lead) * q,
        keep: d < 30,
        rev: 0.4,
        tail: 0.03,
      });
    }
  }
  return s;
}
let lastDig = 0;
const digQ = [];
export function explode(x, z, k = 1, o = {}) {
  const y = F.ground(x, z),
    d = Math.hypot(x - P.x, z - P.z),
    far = d > 75;
  const tr = F.sB.at(x, z) < 0 || F.sG.at(x, z) < 0;
  const kind = o.kind || X.kindOf(k, rv()),
    wt = { whizz: 0.75, how: 1, big: 1.3 }[kind];
  X.boom(x, y, z, k * (far ? 1.25 : 1), { far: d > 46, kind });
  S.play(d < 16 ? 'boomn' : d < 60 ? 'boom' : 'boomf', {
    pos: [x, y + 1, z],
    vol: clamp(1.25 - d / 230, 0.25, 1.25) * Math.sqrt(k) * (kind == 'whizz' ? 0.85 : 1),
    ref: d < 16 ? 14 : 24,
    rate: { whizz: 1.28, how: 1, big: 0.82 }[kind],
    sos: true,
    var: 0.08,
    air: 240,
    keep: d < 40,
    rev: 0.9,
  });
  if (d < 34 && kind != 'whizz') S.play('debris', { pos: [x, y, z], vol: 0.8 * (1 - d / 40), ref: 8, delay: 0.55 + d * 0.012, var: 0.1 });
  jolt(clamp(1.3 * k * wt * Math.exp(-d / 13), 0, 1.3));
  if (d < 70) fx.flash = Math.max(fx.flash, 0.85 * k * wt * Math.exp(-d / 8));
  for (const m of sol) {
    if (m.dead) continue;
    const q = Math.hypot(m.x - x, m.z - z);
    if (q > 9 * k) continue;
    const seen = F.clear(x, y + 1.2, z, m.x, m.y + (m.low ? 0.3 : 1.1), m.z, 0.5);
    const R = (m.low ? 2.3 : 5.2) * k * (seen ? 1 : 0.45);
    if (q < R) {
      kill(m, { blast: [x, y, z, r.r(9, 15) * k * clamp(1.35 - q / R, 0.45, 1.2)], snd: r() < 0.4 });
    } else if (q < 8 * k && !m.low && !m.still) goDown(m, r.r(1.5, 4));
  }
  for (const m of K.men)
    if (m.rag && m.dyn >= 0 && m.dead) {
      const q = Math.hypot(m.x - x, m.z - z);
      if (q < 3.6 * k) m.rag.blast(x, y, z, r.r(6, 10) * k * (1 - q / (5 * k)));
    }
  if (!tr && d < 95 && !o.nodig) digQ.push([x, z, r.r(1.5, 2.5) * k, k]);
  if (P.alive && P.world != 'x') {
    const seen = F.clear(x, y + 1.3, z, P.x, P.y + (P.down ? 0.3 : 1.2), P.z, 0.4);
    const tch = P.world == 'trench' || P.world == 'ger';
    if (d < 14 && (!tch || d < 5)) {
      P.fear = 1;
    }
    // the blow of it, then the ears, then the earth coming down
    const hard = clamp(1.25 * k * wt * Math.exp(-d / 11)) * (seen ? 1 : 0.55);
    if (d < 34) knock((P.x - x) / (d || 1), (P.z - z) / (d || 1), hard);
    if (d < 16) {
      stun(clamp(1.15 - d / 17), lerp(4.6, 1, d / 16));
      if (d < 9) S.tone(true, 0.05 * (1 - d / 10));
    }
    if (d < 15 * wt) fall(d, wt);
    if (!tch && !o.safe) {
      const R = (P.down ? 2.2 : 5.6) * k * (seen ? 1 : 0.42);
      if (d < R) {
        W0.onPlayer && W0.onPlayer('shell', (P.x - x) / (d || 1), (P.z - z) / (d || 1), d, [x, y, z, k]);
      } else if (d < R * 1.7 && seen) {
        fx.lens = Math.max(fx.lens, 0.42);
        jolt(0.45);
      }
    }
    if (d < 15 && seen) {
      fx.lens = Math.min(0.6, fx.lens + 0.28 * (1 - d / 16));
      P.mudT = Math.min(0.95, P.mudT + 0.08);
    }
  }
}
// the ears and the eyes shut at once, and open again little by little. k is how much, s how long
export function stun(k, s) {
  if (!P.alive || (G.t < W0.st1 && k < S.A.muf)) return;
  Object.assign(W0, { stk: k, st0: G.t, st1: G.t + s, deaf: G.t + s });
  S.muffle(k);
}
// what went up comes down on you, for a second or two
let drops = [];
function fall(d, wt) {
  const q = clamp(1.2 - d / (15 * wt));
  fx.exp *= lerp(1, 0.6, q); // the light goes while the earth is in the air
  for (let i = 0, n = Math.round(3 + 7 * q * wt); i < n; i++) drops.push([G.t + rv.r(0.35, 0.7 + 1.1 * wt), q]);
}
function raining() {
  for (let i = drops.length - 1; i >= 0; i--) {
    const [t, q] = drops[i];
    if (G.t < t) continue;
    drops.splice(i, 1);
    if (!P.alive || G.t - t > 0.5) continue;
    X.shower(0.6 + q);
    if (rv() < 0.6 * q + 0.15) {
      S.play('dirt', { pos: [P.x + rv.s(), P.y + 0.5, P.z + rv.s()], vol: 0.45 + 0.4 * q, ref: 3, var: 0.2, rev: 0 });
      jolt(0.05 + 0.09 * q);
    }
    if (fx.lens < 0.55) fx.lens = Math.min(0.55, fx.lens + 0.025 * q);
  }
}
function doDig() {
  if (!digQ.length || G.t - lastDig < 0.12) return;
  lastDig = G.t;
  const [x, z, R, k] = digQ.shift();
  const box = F.dig(x, z, R, R * 0.42);
  F.craters.push({ x, z, r: R, d: R * 0.42, fresh: true });
  W.dug(box);
  WR.cut(x, z, R * 1.15);
  PR.scorch(x, z, R);
  seat(x, z, R * 2);
}
// ---- men
export class Sol extends K.Man {
  constructor(o) {
    super({ mud: r.r(0.3, 0.55), ...o });
    this.lane = this.x + r.s() * 1.5;
    this.mode = o.mode || 'run';
    this.st = o.st || 'go';
    this.stT = 0;
    this.dead = false;
    this.low = false;
    this.top = 1.72;
    this.spd = 0;
    this.lx = 0;
    this.nerve = r();
    this.still = o.still || false;
    this.sc = r.r(0.965, 1.035);
    this.y = F.foot(this.x, this.z);
    sol.push(this);
  }
}
export const CLP = { walk: ['rwalk', 1.5], run: ['rrun', 3.07], stoop: ['stoop', 3.07], charge: ['charge', 5.84], hurt: ['rhurt', 3.45] };
export function goDown(m, t) {
  if (m.dead || m.low) return;
  m.st = 'down';
  m.low = true;
  m.top = 0.42;
  m.stT = t;
  m.play('prone', 0.32);
}
// the number on the screen only ever goes down, and never below the floor for this part of the day
export const lose = (n = 1, floor = G.floor || 0) => {
  G.men = Math.min(G.men, Math.max(floor, G.men - n));
};
export function kill(m, o = {}) {
  if (m.dead || m.safe) return;
  const down = m.st == 'hurt'; // a wounded man was counted when he was hit
  m.dead = true;
  m.st = 'dead';
  const v = m.low ? 0 : m.spd;
  const vx = -Math.sin(m.yaw) * v,
    vz = -Math.cos(m.yaw) * v;
  m.blood = 1;
  const lo = m.low;
  const spot = {
    0: [0.05, 0.98, -0.14],
    1: [r.s() * 0.1, 1.32, -0.13],
    3: [0.03, 1.62, -0.07],
    4: [-0.17, 1.4, -0.07],
    7: [0.17, 1.4, -0.07],
    10: [-0.1, 0.72, -0.08],
    13: [0.1, 0.72, -0.08],
  }[o.hit] || [r.s() * 0.1, 1.25, -0.12];
  // the stain is small at first and spreads while he lies there
  m.wr = o.blast ? r.r(0.13, 0.2) : r.r(0.08, 0.14);
  m.wd = [...spot, W0.count ? 0.03 : m.wr]; // men who fell before you came are long past that
  if (o.blast) m.mud = Math.max(m.mud, 0.75);
  const d = Math.hypot(m.x - P.x, m.z - P.z);
  // the rifle first, while his hands are still where they held it
  const rx = vx * 0.8 + (o.blast ? r.s() * 3 : 0),
    ry = o.blast ? r.r(2, 5) : 0,
    rz = vz * 0.8 + (o.blast ? r.s() * 3 : 0);
  if (!lo && d < 120 && !RD.letGo(m, rx, ry, rz) && o.blast) RD.drop(m.x + 0.25, m.y + 1.05, m.z - 0.3, m.yaw + r.s(), rx, ry, rz);
  const hx = m.x,
    hy = m.y,
    hz = m.z,
    cy = Math.cos(m.yaw),
    sy = Math.sin(m.yaw);
  m.rag = new RD.Rag(
    m,
    o.blast
      ? { blast: o.blast, vx: vx * 0.4, vz: vz * 0.4 }
      : { vx, vz, hit: o.hit, style: o.style, f: lo ? 1 : o.f || 5, dx: o.dx || 0, dy: 0, dz: o.dz || 1, twitch: r() < 0.4 ? r.r(1, 4) : 0 },
  );
  if (d < 60 && !o.blast) X.hit(hx + spot[0] * cy + spot[2] * sy, hy + (lo ? 0.3 : spot[1]), hz - spot[0] * sy + spot[2] * cy, o.dx || 0, o.dz || 0, 1.15);
  if (d < 40 && o.snd) S.play('hit', { pos: [m.x, m.y + 1, m.z], vol: 0.7, ref: 4, var: 0.15 });
  if (o.snd && d < 70 && G.t > W0.screamT && r() < 0.55) {
    W0.screamT = G.t + r.r(1.2, 3.4);
    S.play('scream', { pos: [m.x, m.y + 1, m.z], vol: 0.75, ref: 9, var: 0.09, bus: 'world' });
  }
  if (!m.ger && W0.count && !down) lose();
  m.deadT = G.t;
  W0.onKill && W0.onKill(m, o);
}
export function wound(m) {
  if (m.dead) return;
  m.st = 'hurt';
  m.low = true;
  m.top = 0.36;
  m.blood = 1;
  m.wd = [r.s() * 0.1, r.r(0.6, 1.1), -0.1, 0.15];
  m.play('wounded', 0.5);
  m.crawl = r() < 0.35;
  X.hit(m.x, m.y + 0.95, m.z - 0.1, 0, 1, 1.1);
  const d = Math.hypot(m.x - P.x, m.z - P.z);
  if (d < 70) RD.drop(m.x + 0.4, m.y + 0.7, m.z - 0.2, m.yaw, 0, 0, -0.4);
  if (!m.ger && W0.count) lose();
}
const near = (m, d) => Math.abs(m.x - P.x) < d && Math.abs(m.z - P.z) < d;
function think(m, dt) {
  if (m.dead || m.still) {
    if (m.still && !m.dead) m.tick(dt);
    return;
  }
  m.tick(dt);
  const dp = Math.hypot(m.x - P.x, m.z - P.z);
  if (m.st == 'hurt') {
    m.spd = 0;
    if (m.crawl) {
      m.play('crawl', 0.4);
      m.z += 0.18 * dt;
      m.y = F.foot(m.x, m.z);
      m.yaw = damp(m.yaw, Math.PI, 0.8, dt);
    }
    return;
  }
  if (m.st == 'down') {
    m.spd = 0;
    m.stT -= dt;
    m.y = F.foot(m.x, m.z);
    if (m.stT <= 0) {
      m.st = 'go';
      m.low = false;
      m.top = 1.72;
      m.play(CLP[m.mode][0], 0.35);
    }
    return;
  }
  if (m.st == 'cut') {
    m.spd = 0;
    return;
  }
  // choose a line: drift to the gap in the wire as it comes near
  let gx = m.lane;
  if (m.z < -108 && m.z > -165 && !m.free) {
    let b = 0,
      bd = 1e9;
    for (const g of WR.GAPS) {
      const q = Math.abs(g[0] - m.x) + (m.z < -154 ? 0 : 0);
      if (q < bd) {
        bd = q;
        b = g[0];
      }
    }
    const second = m.z < -154.6;
    b += second ? 3.2 : 0;
    gx = lerp(m.lane, b + ((m.id % 5) - 2) * 0.42, ss(-108, -140, m.z));
  }
  let c = CLP[m.mode],
    v = c[1] * m.sc * (m.slowK || 1);
  let dx = clamp((gx - m.x) * 0.35, -0.9, 0.9) + noise(m.id * 3.1, G.t * 0.25) * 0.3 - 0.15,
    dz = -1;
  // around the deep holes and each other
  for (const h of F.HOLES) {
    const ex = m.x - h[0],
      ez = m.z - 1.2 - h[1];
    if (Math.abs(ex) < h[2] + 0.6 && ez < h[2] + 1 && ez > -h[2]) dx += (ex > 0 ? 1 : -1) * 0.55;
  }
  if (m.sepT === undefined || G.t > m.sepT) {
    m.sepT = G.t + 0.3;
    let sx = 0;
    for (const q of sol) {
      if (q === m || q.dead || Math.abs(q.z - m.z) > 1.6) continue;
      const e = m.x - q.x;
      if (Math.abs(e) < 1.0) sx += (e >= 0 ? 1 : -1) * (1 - Math.abs(e));
    }
    m.sx = sx;
  }
  dx += (m.sx || 0) * 0.6;
  if (WR.at(m.x + dx * 0.3, m.z - 0.7)) {
    v *= 0.0;
    m.wireT = (m.wireT || 0) + dt;
    const k = m.id % 3;
    m.play(k == 0 ? 'crouch' : k == 1 ? 'nerv' : 'wounded', 0.3);
    if (k == 2) {
      m.low = true;
      m.top = 0.5;
    }
    m.x += clamp(gx - m.x, -0.8, 0.8) * dt * 0.8;
    m.spd = 0;
    if (m.wireT > r.r(4, 30)) kill(m, { dx: r.s() * 0.3, dz: 1, f: 4, hit: 1, snd: true });
    m.y = F.ground(m.x, m.z);
    return;
  }
  const l = Math.hypot(dx, dz);
  dx /= l;
  dz /= l;
  const [sx, sz] = F.slope(m.x, m.z);
  v *= clamp(1 - (dx * sx + dz * sz) * 0.4, 0.5, 1.1);
  m.play(c[0], 0.35);
  m.rate = clamp(v / c[1], 0.6, 1.25);
  m.spd = v;
  m.x += dx * v * dt;
  m.z += dz * v * dt;
  const y = F.ground(m.x, m.z);
  m.y = damp(m.y, y, 16, dt);
  const ty = Math.atan2(-dx, -dz);
  m.yaw = damp(m.yaw, ty, 5, dt);
  // the men beside you are heard, not only seen
  if (dp < 11) {
    m.fs = (m.fs || r()) + v * dt;
    const sl = m.mode == 'walk' ? 0.78 : 1.06;
    if (m.fs > sl) {
      m.fs -= sl;
      S.play('run', { pos: [m.x, m.y, m.z], vol: 0.55, ref: 1.6, var: 0.12, rev: 0 });
      if (r() < 0.3) S.play('gear', { pos: [m.x, m.y + 1, m.z], vol: 0.4, ref: 1.5, var: 0.12, rev: 0 });
    }
  }
  if (dp < 1.0 && P.world == 'open') {
    const e = m.x - P.x || 0.1;
    m.x += Math.sign(e) * (1.0 - dp) * dt * 4;
  }
  // duck when it gets close
  if (!m.brave && r() < dt * (W0.duck || 0.1) * (m.mode == 'walk' ? 0.35 : 1) * (0.4 + m.nerve) && G.t > (m.dk || 0)) {
    m.dk = G.t + 6;
    if (guns.some(g => g.on && g.state == 'fire' && Math.abs(Math.atan2(m.x - g.x, m.z - g.z) - g.a) < 0.07)) goDown(m, r.r(1.5, 5.5));
  }
  if (m.z < F.ZG + 2.4) {
    m.arr = true;
    if (W0.onArrive) W0.onArrive(m);
    else {
      m.dead = true;
      m.st = 'gone';
      m.remove();
    }
  }
}
export function reset() {
  for (const g of guns) g.quiet(false);
  guns.length = 0;
  for (const s of shells) s.snd && s.snd.stop();
  shells.length = 0;
  for (const m of sol) {
    m.remove();
  }
  sol.length = 0;
  for (const m of [...K.men]) if (m.rag || m instanceof Sol) m.remove();
  RD.live.length = 0;
  RD.clearRifles();
  digQ.length = drops.length = 0;
  Object.assign(W0, {
    st1: 0,
    on: false,
    rifles: 0,
    shellEvery: 0,
    shellNear: 0,
    onPlayer: null,
    onKill: null,
    onArrive: null,
    spawn: null,
    near: 0,
    duck: 0.1,
    deaf: 0,
    smoke: 0,
    killRate: 1,
    count: true,
  });
}
let rfT = 0;
const V0 = new T.Vector3();
export function update(dt) {
  W0.near = Math.max(0, W0.near - dt * 1.6);
  if (G.lull > 0) G.lull -= dt;
  for (const g of guns) g.update(dt);
  for (let i = shells.length - 1; i >= 0; i--) {
    const s = shells[i];
    s.t -= dt;
    if (s.t <= 0) {
      shells.splice(i, 1);
      explode(s.x, s.z, s.k, s.o);
    }
  }
  doDig();
  if (W0.on && W0.shellEvery > 0) {
    W0.shellT -= dt;
    if (W0.shellT <= 0) {
      W0.shellT = W0.shellEvery * r.r(0.5, 1.5);
      const n = r() < W0.shellNear;
      let x, z;
      if (n) {
        const a = r() * TAU,
          d = r.r(7, 19);
        x = P.x + Math.cos(a) * d;
        z = P.z + Math.sin(a) * d - 3;
      } else {
        x = P.x + r.s() * 50;
        z = P.z - r.r(-22, 70);
      }
      if (z < -6 && z > F.ZG + 4) shell(x, z, n ? r.r(0.9, 1.15) : r.r(0.9, 1.5), r.r(1.5, 2.1));
    }
  }
  if (W0.on && W0.rifles > 0) {
    rfT -= dt;
    if (rfT <= 0) {
      rfT = r.r(0.1, 0.5) / W0.rifles;
      const gx = P.x + r.s() * 40,
        c = sol.filter(m => !m.dead && !m.ger && Math.abs(m.x - gx) < 40 && m.z > F.ZG + 8);
      const tP = P.world == 'open' && r() < 0.1 && !P.down;
      const t = tP ? P : c.length ? r.pick(c) : null;
      if (t) {
        const gz = F.ZG + 1.4,
          gy = F.ground(gx, gz) + 0.3,
          D = Math.hypot(t.x - gx, t.z - gz),
          a = Math.atan2(t.x - gx, t.z - gz) + (r.s() * 0.9) / D;
        S.play('riflef', { pos: [gx, gy, gz], vol: 0.6, ref: 22, var: 0.12, rev: 0.9, air: 220 });
        fire(gx, gy, gz, a, D, r.r(0.3, 1.6), { rifle: 1 });
      }
    }
  }
  for (let i = sol.length - 1; i >= 0; i--) {
    const m = sol[i];
    think(m, dt);
    if (m.dead && m.wd[3] < m.wr) m.wd[3] = Math.min(m.wr, m.wd[3] + dt * (0.012 + (m.wr - m.wd[3]) * 0.5));
    if (m.dead && (m.st == 'gone' || (G.t - m.deadT > 40 && Math.hypot(m.x - P.x, m.z - P.z) > 90))) {
      sol.splice(i, 1);
      if (m.st != 'gone') m.remove();
    }
  }
  // the hurt call out
  W0.moanT -= dt;
  if (W0.moanT <= 0) {
    W0.moanT = r.r(2.5, 6);
    const h = sol.filter(m => m.st == 'hurt' && !m.dead && near(m, 26));
    if (h.length) {
      const m = r.pick(h);
      S.play('moan', { pos: [m.x, m.y + 0.3, m.z], vol: 0.6, ref: 5, var: 0.1 });
    }
  }
  raining();
  if (G.t < W0.st1 && P.alive) {
    const q = W0.stk * (1 - ss(0.12, 1, (G.t - W0.st0) / (W0.st1 - W0.st0)));
    if (S.A.muf - q > 0.03) S.muffle(q);
  }
  if (W0.deaf && G.t > W0.deaf) {
    W0.deaf = 0;
    S.muffle(0);
    S.tone(false);
  }
  if (W0.smoke > 0) {
    W0.smokeT -= dt;
    if (W0.smokeT <= 0) {
      W0.smokeT = 0.22 / W0.smoke;
      const x = P.x + r.s() * 46,
        z = P.z - r.r(4, 60);
      if (z < -2 && z > F.ZG + 20) X.puffwall(x, z, r.r(7, 13), { a: 0.36 * W0.smoke });
    }
  }
  RD.update(dt);
  RD.upRifles(dt);
}
// a line of men; dir of advance is -z
export function line(z, x0, x1, n, mode, o = {}) {
  const ks = ['a', 'b', 'c', 'd', 'wilf', 'a', 'c', 'b', 'd', 'sgt'];
  for (let i = 0; i < n; i++) {
    const x = lerp(x0, x1, (i + 0.5) / n) + r.s() * 0.8;
    const m = new Sol({
      kind: 'brit/' + ks[(i * 7 + Math.floor(z)) % 10 < 0 ? 0 : Math.abs(i * 7 + Math.floor(z)) % 10] + '/brodie',
      x,
      z: z + r.s() * 1.2,
      yaw: 0,
      mode,
      ...o,
    });
    m.play(CLP[mode][0], 0);
  }
}
// the maxim gun itself
export function mgModel(bl, x, y, z, yaw = 0) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    R = [
      [c, 0, -s],
      [0, 1, 0],
      [s, 0, c],
    ],
    f = (a, b, d) => [x + c * a + s * d, y + b, z - s * a + c * d];
  const cyl = (a, b, d0, d1, rad, l, seg = 10, ao = 0.8) => {
    const o = [];
    for (const d of [d0, d1])
      for (let i = 0; i <= seg; i++) {
        const t = (i / seg) * TAU,
          nx = Math.cos(t),
          ny = Math.sin(t),
          q = f(a + nx * rad, b + ny * rad, d);
        o.push(bl.v(q[0], q[1], q[2], c * nx, ny, -s * nx, (i / seg) * 0.5, d * 0.7, l, ao, 0.15));
      }
    for (let i = 0; i < seg; i++) bl.quad(o[i], o[i + 1], o[i + seg + 2], o[i + seg + 1]);
    const m = f(a, b, d1),
      k = bl.v(m[0], m[1], m[2], s, 0, c, 0.2, 0.2, l, ao, 0.15);
    for (let i = 0; i < seg; i++) bl.i.push(o[seg + 1 + i], o[seg + 2 + i], k);
  };
  cyl(0, 0, -0.05, 0.66, 0.052, L.iron);
  cyl(0, 0, 0.66, 0.74, 0.034, L.iron);
  cyl(0, 0, 0.74, 0.8, 0.022, L.iron);
  bl.box(...f(0, -0.01, -0.27), 0.1, 0.16, 0.44, R, L.iron, 0.8, 0.15, 0.8);
  bl.box(...f(0, -0.02, -0.52), 0.13, 0.05, 0.05, R, L.planks, 0.8, 0.2);
  for (const q of [-0.055, 0.055]) bl.box(...f(q, 0.02, -0.55), 0.022, 0.12, 0.03, R, L.planks, 0.8, 0.2);
  bl.box(...f(0, -0.17, -0.15), 0.07, 0.18, 0.18, R, L.iron, 0.6, 0.3);
  for (const q of [-0.24, 0.24]) {
    bl.box(...f(q, -0.26, 0.1), 0.05, 0.06, 1.15, R, L.iron, 0.6, 0.5);
    bl.box(...f(q * 0.6, -0.2, -0.1), 0.2, 0.045, 0.05, R, L.iron, 0.6, 0.4);
  }
  bl.box(...f(-0.34, -0.16, -0.25), 0.18, 0.2, 0.34, R, L.planks, 0.7, 0.5, 0.8);
  bl.box(...f(-0.16, -0.05, -0.22), 0.24, 0.012, 0.07, R, L.sack, 0.8, 0.3);
}
