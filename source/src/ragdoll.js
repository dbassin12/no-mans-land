// how a man falls. sixteen points held together by bones, dropped onto the real ground.
import * as T from 'three';
import * as F from './field.js';
import * as K from './crowd.js';
import { clamp, rng } from './util.js';
const r = rng(17);
let BI,
  B,
  BB = {}; // bind joints
const PT = [
  'Pelvis',
  'Spine2',
  'Neck',
  'Head',
  'L UpperArm',
  'L Forearm',
  'L Hand',
  'R UpperArm',
  'R Forearm',
  'R Hand',
  'L Thigh',
  'L Calf',
  'L Foot',
  'R Thigh',
  'R Calf',
  'R Foot',
];
const CO = [
  [0, 1],
  [1, 2],
  [2, 3],
  [2, 4],
  [2, 7],
  [4, 7],
  [1, 4],
  [1, 7],
  [0, 4],
  [0, 7],
  [10, 13],
  [0, 10],
  [0, 13],
  [1, 10],
  [1, 13],
  [4, 10],
  [7, 13],
  [4, 13],
  [7, 10],
  [4, 5],
  [5, 6],
  [7, 8],
  [8, 9],
  [10, 11],
  [11, 12],
  [13, 14],
  [14, 15],
];
const RAD = [0.13, 0.13, 0.08, 0.12, 0.07, 0.05, 0.05, 0.07, 0.05, 0.05, 0.1, 0.07, 0.06, 0.1, 0.07, 0.06],
  MASS = [3, 3, 1.5, 1.4, 1.2, 0.7, 0.5, 1.2, 0.7, 0.5, 2, 1.2, 0.8, 2, 1.2, 0.8];
let len;
export const live = [];
export function init() {
  B = K.D.bind.map(p => new T.Vector3(...p));
  BI = {};
  K.BN.forEach((n, i) => (BI[n] = i));
  B[BI['Head']] = B[BI['Head']].clone();
  PT.forEach((n, i) => (BB[i] = B[BI[n]].clone()));
  BB[3].y += 0.09;
  BB[3].z -= 0.02;
  len = CO.map(([a, b]) => BB[a].distanceTo(BB[b]));
}
const tmp = new Float32Array(40 * 12),
  v = new T.Vector3(),
  w = new T.Vector3(),
  m4 = new T.Matrix4(),
  e = new T.Euler();
const mulp = (M, o, p, out) =>
  out.set(
    M[o] * p.x + M[o + 1] * p.y + M[o + 2] * p.z + M[o + 3],
    M[o + 4] * p.x + M[o + 5] * p.y + M[o + 6] * p.z + M[o + 7],
    M[o + 8] * p.x + M[o + 9] * p.y + M[o + 10] * p.z + M[o + 11],
  );
export function joints(m, out) {
  K.pose(m, tmp);
  m4.compose(v.set(m.x, m.y, m.z), new T.Quaternion().setFromEuler(e.set(m.pitch, m.yaw, m.roll, 'YXZ')), w.setScalar(m.sc));
  for (let i = 0; i < 16; i++) {
    mulp(tmp, BI[PT[i]] * 12, BB[i], out[i]);
    out[i].applyMatrix4(m4);
  }
  return out;
}
export class Rag {
  constructor(m, o = {}) {
    this.m = m;
    this.p = Array.from({ length: 16 }, () => new T.Vector3());
    joints(m, this.p);
    this.q = this.p.map(x => x.clone());
    const dt = 1 / 60;
    const vx = o.vx || 0,
      vz = o.vz || 0,
      vy = o.vy || 0;
    // every limb starts with the speed it had in the step he was taking: the foot on the ground stands, the other swings
    const run = Math.hypot(vx, vz) > 0.4 && !m.low && m.w >= 1;
    if (run) {
      const t = m.t;
      m.t = Math.max(0, t - dt * m.rate);
      joints(m, this.q);
      m.t = t;
    }
    this.p.forEach((p, i) => {
      const q = this.q[i];
      if (run && Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) > 0.12) q.copy(p);
      q.set(q.x - vx * dt, q.y - vy * dt, q.z - vz * dt);
    });
    this.n = 0;
    this.len = CO.map(([a, b]) => this.p[a].distanceTo(this.p[b])); // he starts in the very shape he had, and only then goes slack. anything else gives a kick
    this.hold = []; // what the muscles still hold together for a moment: [point, point, length, how firmly, until]
    this.plant = []; // a foot that has weight on it stays where it is until the body has gone past it
    this.grab = 0;
    if (o.hit !== undefined && !m.low) this.style(o, dt);
    if (o.blast) {
      const [bx, by, bz, f] = o.blast;
      for (let k = 0; k < 16; k++) {
        v.set(this.p[k].x - bx, this.p[k].y - by + 0.5, this.p[k].z - bz);
        const d = v.length();
        v.normalize();
        const g = ((f / (1 + d * d * 0.16)) * dt * (0.8 + r() * 0.5)) / Math.sqrt(MASS[k]);
        this.q[k].addScaledVector(v, -g);
        this.q[k].y -= g * 0.3;
        this.q[k].x += r.s() * g * 0.35;
        this.q[k].z += r.s() * g * 0.35;
      }
    }
    this.t = 0;
    this.still = 0;
    this.twitch = o.twitch || 0;
    this.ox = m.x;
    this.oz = m.z;
    this.oy = m.y;
    m.yaw = m.pitch = m.roll = 0;
    m.sc = 1;
    if (m.dyn < 0) m.dyn = K.dyn.take();
    if (m.dyn < 0) {
      // no room: retire the oldest fallen man far away
      let far = null;
      for (const x of K.men) if (x.dyn >= 0 && x.dead && x !== m && (!far || x.d > far.d)) far = x;
      if (far) {
        m.dyn = far.dyn;
        far.dyn = -1;
        far.remove();
      }
    }
    this.acc = 0;
    live.push(this);
    this.write();
  }
  // the bullet decides how he goes down. a bullet does not throw a man, it lets go of him: he keeps the speed he had, and falls by the part that failed
  style(o, dt) {
    const p = this.p,
      q = this.q,
      h = o.hit,
      v = Math.hypot(o.vx || 0, o.vz || 0),
      c = r(),
      st = o.style || (h == 3 ? 'drop' : h == 0 ? 'fold' : h == 4 || h == 7 ? 'spin' : h >= 10 ? 'leg' : v > 2.2 ? (c < 0.62 ? 'topple' : c < 0.86 ? 'drop' : 'spin') : c < 0.34 ? 'back' : c < 0.6 ? 'topple' : c < 0.82 ? 'drop' : 'fold');
    this.st = st;
    const push = (i, k) => {
        q[i].x -= o.dx * k * dt;
        q[i].z -= o.dz * k * dt;
      },
      keep = (a, b, k, t, to = 1) => this.hold.push([a, b, p[a].distanceTo(p[b]), k, t, to]), // 'to' under 1: they give way, down to that part of the length
      foot = (i, t) => {
        if (p[i].y < F.ground(p[i].x, p[i].z) + 0.2) this.plant.push([i, p[i].x, p[i].z, t]);
      },
      f = clamp((o.f || 4) / 5, 0.5, 1.5);
    if (st == 'drop') {
      // every string cut at once. he goes straight down, and the head last
      for (const i of [3, 2]) push(i, (h == 3 ? 1.6 : 0.5) * f);
      foot(12, 0.3);
      foot(15, 0.3);
      const s = r.s() * 1.1; // to one side
      for (const i of [1, 2, 3, 4, 7]) q[i].x -= s * dt;
    } else if (st == 'topple') {
      // the legs stop, the rest of him runs on
      for (const i of [1, 2, 4, 7]) push(i, 0.7 * f);
      const low = p[12].y < p[15].y ? 12 : 15; // the leg he stands on, and the one he was bringing forward
      for (const [a, b] of [[10, 12], [13, 15]]) keep(a, b, b == low ? 0.85 : 0.5, r.r(0.4, 0.6));
      for (const [a, b] of [[2, 11], [2, 14], [1, 11], [1, 14]]) keep(a, b, 0.75, r.r(0.34, 0.5));
      keep(11, 14, 0.4, 0.4, 0.6);
      foot(low, 0.45);
      const s = r.s() * 0.7;
      for (const i of [1, 2, 3, 4, 7]) q[i].x -= s * dt;
    } else if (st == 'back') {
      // stopped as if he had walked into something
      for (let i = 0; i < 16; i++) {
        q[i].x += (o.vx || 0) * dt * 0.75;
        q[i].z += (o.vz || 0) * dt * 0.75;
      }
      for (const i of [1, 2, 4, 7]) push(i, 2.1 * f);
      push(3, 1.2 * f);
      for (const [a, b] of [[10, 12], [13, 15]]) keep(a, b, 0.35, r.r(0.25, 0.45));
      foot(12, 0.55);
      foot(15, 0.55);
    } else if (st == 'spin') {
      // struck in the shoulder: that side stops, the other goes on, and he turns as he falls
      const a = h == 4 || (h != 7 && r() < 0.5) ? 4 : 7,
        b = 11 - a;
      push(a, 4.6 * f);
      push(a + 1, 5 * f);
      push(a + 2, 5.4 * f);
      push(b, -2.6 * f);
      push(b + 1, -2.2 * f);
      push(2, 0.8 * f);
      push(a == 4 ? 10 : 13, 1.5 * f);
      push(a == 4 ? 13 : 10, -1.2 * f);
      for (const [c1, d] of [[10, 12], [13, 15]]) keep(c1, d, 0.45, r.r(0.35, 0.55));
      for (const [c1, d] of [[2, 11], [2, 14]]) keep(c1, d, 0.25, 0.4);
    } else if (st == 'fold') {
      // in the belly: he stops, bends over it, holds it, sinks to his knees and then goes over
      for (let n = 0; n < 16; n++) {
        q[n].x += (p[n].x - q[n].x) * 0.55;
        q[n].z += (p[n].z - q[n].z) * 0.55;
      }
      const low = p[12].y < p[15].y ? 12 : 15,
        up = 27 - low;
      keep(low - 2, low, 0.6, r.r(0.8, 1.05), 0.5);
      keep(up - 2, up, 0.25, 0.6, 0.8);
      keep(11, 14, 0.35, 0.7, 0.45);
      for (const b of [11, 14]) keep(2, b, 0.42, r.r(0.8, 1), 0.8);
      foot(low, 0.9);
      this.grab = r.r(0.8, 1.2);
    } else {
      // a leg goes from under him
      const a = h == 13 || h == 14 ? 13 : 10,
        b = 23 - a;
      push(a, 1.2 * f);
      push(a + 1, 3.2 * f);
      push(a + 2, 2.6 * f);
      for (const [c1, d] of [[b, b + 2]]) keep(c1, d, 0.45, r.r(0.3, 0.5));
      for (const [c1, d] of [[2, b + 1]]) keep(c1, d, 0.3, 0.4);
      foot(b + 2, 0.45);
      const s = a == 10 ? -1 : 1; // over the side that failed
      for (const i of [1, 2, 3, 4, 7]) q[i].x -= s * 0.9 * dt * Math.sign(p[a].x - p[b].x || 1) * s;
    }
  }
  // muscles, planted feet, hands that go to the wound
  live(t) {
    const P = this.p;
    for (const [a, b, d0, k, e, to] of this.hold) {
      if (t >= e) continue;
      const d = d0 * (1 - (1 - to) * Math.min(1, (t / e) * 1.6));
      const p = P[a],
        q = P[b],
        x = q.x - p.x,
        y = q.y - p.y,
        z = q.z - p.z,
        l = Math.sqrt(x * x + y * y + z * z) || 1e-5,
        ma = 1 / MASS[a],
        mb = 1 / MASS[b],
        w = (((l - d) / l) * k * (1 - t / e)) / (ma + mb);
      p.x += x * w * ma;
      p.y += y * w * ma;
      p.z += z * w * ma;
      q.x -= x * w * mb;
      q.y -= y * w * mb;
      q.z -= z * w * mb;
    }
    for (const [i, x, z, e] of this.plant) {
      if (t >= e) continue;
      const k = 0.75 * (1 - t / e),
        p = P[i],
        g = F.foot(p.x, p.z) + RAD[i];
      p.x += (x - p.x) * k;
      p.z += (z - p.z) * k;
      p.y += (g - p.y) * k * 0.8;
    }
    if (t < this.grab) {
      // the belly, a hand's breadth in front of the spine
      const f = v.subVectors(P[13], P[10]).cross(w.subVectors(P[1], P[0])).normalize(),
        k = 0.1 * Math.min(1, t * 6);
      for (const i of [6, 9]) {
        const p = P[i],
          x = P[0].x * 0.55 + P[1].x * 0.45 + f.x * 0.15,
          y = P[0].y * 0.55 + P[1].y * 0.45 + f.y * 0.15,
          z = P[0].z * 0.55 + P[1].z * 0.45 + f.z * 0.15;
        p.x += (x - p.x) * k;
        p.y += (y - p.y) * k;
        p.z += (z - p.z) * k;
      }
    }
  }
  blast(bx, by, bz, f) {
    const dt = 1 / 60;
    for (let k = 0; k < 16; k++) {
      v.set(this.p[k].x - bx, this.p[k].y - by + 0.6, this.p[k].z - bz);
      const d = v.length() || 1;
      v.divideScalar(d);
      const g = ((f / (1 + d * d * 0.2)) * dt * (0.8 + r() * 0.5)) / Math.sqrt(MASS[k]);
      this.q[k].addScaledVector(v, -g);
      this.q[k].y -= g * 0.35;
    }
    this.t = 0;
    this.still = 0;
    if (!live.includes(this)) live.push(this);
  }
  step() {
    const dt = 1 / 60,
      P = this.p,
      Q = this.q;
    for (let i = 0; i < 16; i++) {
      const p = P[i],
        q = Q[i];
      let vx = (p.x - q.x) * 0.992,
        vy = (p.y - q.y) * 0.992,
        vz = (p.z - q.z) * 0.992;
      const s = Math.hypot(vx, vy, vz);
      if (s > 0.36) {
        const k = 0.36 / s;
        vx *= k;
        vy *= k;
        vz *= k;
      }
      q.copy(p);
      p.x += vx;
      p.y += vy - 9.8 * dt * dt;
      p.z += vz;
    }
    if (this.twitch > 0 && r() < 0.05) {
      const i = [6, 9, 11, 12, 14, 15, 3][Math.floor(r() * 7)];
      Q[i].x += r.s() * 0.02;
      Q[i].y -= r() * 0.024;
      Q[i].z += r.s() * 0.02;
    }
    const age = this.n++ / 60,
      ease = Math.min(1, age / 0.6),
      sl = ease * ease * (3 - 2 * ease);
    this.soft = Math.min(1, 0.04 + age / 0.35);
    for (let it = 0; it < 9; it++) {
      if (age < 1.3 && (it & 1) == 0) this.live(age);
      if (it == 3 || it == 6) this.bend();
      for (let c = 0; c < CO.length; c++) {
        const [a, b] = CO[c],
          p = P[a],
          q = P[b];
        const dx = q.x - p.x,
          dy = q.y - p.y,
          dz = q.z - p.z,
          d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-5,
          ma = 1 / MASS[a],
          mb = 1 / MASS[b],
          L = this.len[c] + (len[c] - this.len[c]) * sl,
          k = (d - L) / d / (ma + mb);
        p.x += dx * k * ma;
        p.y += dy * k * ma;
        p.z += dz * k * ma;
        q.x -= dx * k * mb;
        q.y -= dy * k * mb;
        q.z -= dz * k * mb;
      }
      // limits: nothing folds flat, knees and elbows bend one way
      this.min(4, 6, 0.24);
      this.min(7, 9, 0.24);
      this.min(10, 12, 0.34);
      this.min(13, 15, 0.34);
      this.min(3, 1, 0.33);
      this.min(3, 4, 0.2);
      this.min(3, 7, 0.2);
      this.min(11, 14, 0.13);
      this.min(12, 15, 0.12);
      this.min(5, 1, 0.17);
      this.min(8, 1, 0.17);
      this.min(6, 0, 0.16);
      this.min(9, 0, 0.16);
      this.min(11, 1, 0.36);
      this.min(14, 1, 0.36);
      this.max(3, 0, 0.8);
      for (let i = 0; i < 16; i++) {
        const p = P[i],
          R = RAD[i];
        const sb = F.sB.at(p.x, p.z),
          sg = F.sG.at(p.x, p.z);
        let g;
        if (sb < 0 || sg < 0) {
          const S = sb < 0 ? F.sB : F.sG,
            s = sb < 0 ? sb : sg,
            top = F.ground(p.x, p.z);
          if (s > -R && p.y < top - 0.05) {
            const [gx, gz] = F.grad(S, p.x, p.z);
            const l = Math.hypot(gx, gz) || 1;
            p.x -= (gx / l) * (s + R);
            p.z -= (gz / l) * (s + R);
          }
          g = F.foot(p.x, p.z);
        } else g = F.ground(p.x, p.z);
        if (p.y < g + R) {
          p.y = g + R;
          const q = Q[i],
            f = i == 12 || i == 15 ? 0.42 : it ? 0.03 : 0.22; // boots grip, cloth slides a little
          q.x += (p.x - q.x) * f;
          q.z += (p.z - q.z) * f;
          q.y = Math.min(q.y + (p.y - q.y) * 0.9, p.y + 0.01);
        }
      }
    }
    if (this.pin)
      for (const [i, x, y, z] of this.pin) {
        P[i].set(x, y, z);
        Q[i].copy(P[i]);
      }
    this.bend();
  }
  // knees forward, elbows back
  bend() {
    const P = this.p;
    const f = v.subVectors(P[13], P[10]).cross(w.subVectors(P[1], P[0])).normalize();
    for (const [a, b, c, s] of [
      [10, 11, 12, 1],
      [13, 14, 15, 1],
      [4, 5, 6, -1],
      [7, 8, 9, -1],
    ]) {
      const mx = (P[a].x + P[c].x) / 2,
        my = (P[a].y + P[c].y) / 2,
        mz = (P[a].z + P[c].z) / 2,
        d = ((P[b].x - mx) * f.x + (P[b].y - my) * f.y + (P[b].z - mz) * f.z) * s;
      if (d < 0.01) {
        const k = (0.01 - d) * 0.5 * s * this.soft;
        P[b].x += f.x * k;
        P[b].y += f.y * k;
        P[b].z += f.z * k;
      }
    }
  }
  min(a, b, d) {
    const p = this.p[a],
      q = this.p[b],
      x = q.x - p.x,
      y = q.y - p.y,
      z = q.z - p.z,
      l = Math.sqrt(x * x + y * y + z * z) || 1e-5;
    if (l < d) {
      const k = ((l - d) / l) * 0.5 * this.soft;
      p.x += x * k;
      p.y += y * k;
      p.z += z * k;
      q.x -= x * k;
      q.y -= y * k;
      q.z -= z * k;
    }
  }
  max(a, b, d) {
    const p = this.p[a],
      q = this.p[b],
      x = q.x - p.x,
      y = q.y - p.y,
      z = q.z - p.z,
      l = Math.sqrt(x * x + y * y + z * z) || 1e-5;
    if (l > d) {
      const k = ((l - d) / l) * 0.5 * this.soft;
      p.x += x * k;
      p.y += y * k;
      p.z += z * k;
      q.x -= x * k;
      q.y -= y * k;
      q.z -= z * k;
    }
  }
  update(dt) {
    this.acc = Math.min(this.acc + dt, 0.1);
    this.t += dt;
    if (this.twitch > 0) this.twitch -= dt;
    let mv = 0;
    while (this.acc >= 1 / 60) {
      this.acc -= 1 / 60;
      this.step();
      for (let i = 0; i < 16; i += 3) mv = Math.max(mv, this.p[i].distanceToSquared(this.q[i]));
    }
    if (mv < 4e-6 && this.t > 1.2 && this.twitch <= 0) this.still += dt;
    else this.still = 0;
    this.write();
    return this.still < 0.35 && this.t < 9;
  }
  write() {
    const m = this.m;
    if (m.dyn < 0) return;
    const A = K.dyn.row(m.dyn),
      P = this.p;
    m.x = P[0].x;
    m.z = P[0].z;
    m.y = P[0].y - 0.9;
    const O = [m.x, m.y, m.z];
    const fr = (x, y, o) => {
      const X = x.clone().normalize(),
        Y = y.clone().addScaledVector(X, -y.dot(X)).normalize(),
        Z = X.clone().cross(Y);
      o.makeBasis(X, Y, Z);
      return o;
    };
    const S = (a, b) => new T.Vector3().subVectors(P[b], P[a]),
      Bd = (a, b) => new T.Vector3().subVectors(BB[b], BB[a]);
    const qp = quat(fr(S(10, 13), S(0, 1), M1), fr(Bd(10, 13), Bd(0, 1), M2)),
      qc = quat(fr(S(4, 7), S(1, 2).lerp(S(0, 2), 0.6), M1), fr(Bd(4, 7), Bd(1, 2).lerp(Bd(0, 2), 0.6), M2));
    const btw = (q0, db, dc) => {
      const a = db.clone().applyQuaternion(q0).normalize();
      return new T.Quaternion().setFromUnitVectors(a, dc.normalize()).multiply(q0);
    };
    const set = (n, q, j) => {
      const b = BI[n] * 12,
        x = q.x,
        y = q.y,
        z = q.z,
        ww = q.w,
        J = B[BI[n]];
      const a = 1 - 2 * (y * y + z * z),
        c = 2 * (x * y - z * ww),
        d = 2 * (x * z + y * ww),
        e = 2 * (x * y + z * ww),
        f = 1 - 2 * (x * x + z * z),
        g = 2 * (y * z - x * ww),
        h = 2 * (x * z - y * ww),
        i = 2 * (y * z + x * ww),
        k = 1 - 2 * (x * x + y * y);
      A[b] = a;
      A[b + 1] = c;
      A[b + 2] = d;
      A[b + 3] = j.x - O[0] - (a * J.x + c * J.y + d * J.z);
      A[b + 4] = e;
      A[b + 5] = f;
      A[b + 6] = g;
      A[b + 7] = j.y - O[1] - (e * J.x + f * J.y + g * J.z);
      A[b + 8] = h;
      A[b + 9] = i;
      A[b + 10] = k;
      A[b + 11] = j.z - O[2] - (h * J.x + i * J.y + k * J.z);
    };
    set('Pelvis', qp, P[0]);
    let q = qp.clone().slerp(qc, 0.3),
      j = B[BI['Spine']].clone().sub(BB[0]).applyQuaternion(qp).add(P[0]);
    set('Spine', q, j);
    j = j.clone().add(B[BI['Spine1']].clone().sub(B[BI['Spine']]).applyQuaternion(q));
    q = qp.clone().slerp(qc, 0.65);
    set('Spine1', q, j);
    set('Spine2', qc, P[1]);
    const qn = btw(qc, Bd(2, 3), S(2, 3)),
      qh = qn;
    set('Neck', qc.clone().slerp(qn, 0.6), P[2]);
    const jh = B[BI['Head']].clone().sub(BB[2]).applyQuaternion(qn).add(P[2]);
    for (const n of ['Head']) set(n, qh, jh);
    const hb = BI['Head'] * 12;
    for (const n of ['jaw', 'lidL', 'lidR', 'brow']) A.copyWithin(BI[n] * 12, hb, hb + 12);
    for (const [s, a] of [
      ['L ', 4],
      ['R ', 7],
    ]) {
      const cj = B[BI[s + 'Clavicle']].clone().sub(BB[1]).applyQuaternion(qc).add(P[1]);
      set(s + 'Clavicle', qc, cj);
      const u = btw(qc, Bd(a, a + 1), S(a, a + 1));
      set(s + 'UpperArm', u, P[a]);
      const f = btw(u, Bd(a + 1, a + 2), S(a + 1, a + 2));
      set(s + 'Forearm', f, P[a + 1]);
      set(s + 'Hand', f, P[a + 2]);
      let jj = P[a + 2];
      for (const n of ['F1', 'F2', 'Th']) {
        const pr = n == 'F2' ? 'F1' : 'Hand',
          J = B[BI[s + n]]
            .clone()
            .sub(B[BI[s + 'Hand']])
            .applyQuaternion(f)
            .add(P[a + 2]);
        set(s + n, f, J);
      }
    }
    for (const [s, a] of [
      ['L ', 10],
      ['R ', 13],
    ]) {
      const u = btw(qp, Bd(a, a + 1), S(a, a + 1));
      set(s + 'Thigh', u, P[a]);
      const f = btw(u, Bd(a + 1, a + 2), S(a + 1, a + 2));
      set(s + 'Calf', f, P[a + 1]);
      const ft = f.clone().multiply(PF);
      set(s + 'Foot', ft, P[a + 2]);
      set(
        s + 'Toe0',
        ft,
        B[BI[s + 'Toe0']]
          .clone()
          .sub(B[BI[s + 'Foot']])
          .applyQuaternion(ft)
          .add(P[a + 2]),
      );
    }
    const rb = BI['rifle'] * 12;
    A.fill(0, rb, rb + 12);
    K.dyn.touch();
  }
}
const M1 = new T.Matrix4(),
  M2 = new T.Matrix4(),
  PF = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -0.45);
function quat(c, b) {
  return new T.Quaternion().setFromRotationMatrix(c.clone().multiply(b.clone().transpose()));
}
export function update(dt, cam) {
  for (let i = live.length - 1; i >= 0; i--) {
    if (!live[i].update(dt)) live.splice(i, 1);
  }
}
export const settle = (rag, s = 4) => {
  for (let t = 0; t < s; t += 1 / 60) rag.step();
  rag.write();
};
// ---- loose rifles and helmets on the ground
let RM,
  RF,
  RA,
  RN = 0;
const RC = 110,
  rf = [];
const qd = new T.Object3D();
export function rifles(scene, mat, geo, geo1) {
  const mk = g => {
    g.setAttribute('itint', new T.InstancedBufferAttribute(new Float32Array(RC * 4).fill(1), 4));
    const m = new T.InstancedMesh(g, mat, RC);
    m.receiveShadow = true;
    m.frustumCulled = false;
    m.count = 0;
    scene.add(m);
    return m;
  };
  RM = mk(geo);
  RM.castShadow = true;
  RF = mk(geo1);
  RA = new Float32Array(RC * 16);
}
const FR = new T.Frustum(),
  PM = new T.Matrix4(),
  SP = new T.Sphere();
// those near you in full with a shadow, those farther off in plain, those out of sight not at all
export function nearRifles(c, cam, far = 24) {
  if (!RM) return;
  FR.setFromProjectionMatrix(PM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  let a = 0,
    b = 0;
  for (let i = 0; i < rf.length * 16; i += 16) {
    const d = Math.hypot(RA[i + 12] - c.x, RA[i + 14] - c.z);
    if (d > 110) continue;
    SP.center.set(RA[i + 12], RA[i + 13], RA[i + 14]);
    SP.radius = 1.3;
    if (!FR.intersectsSphere(SP)) continue;
    const q = d < far ? RM : RF,
      k = (d < far ? a++ : b++) * 16;
    for (let j = 0; j < 16; j++) q.instanceMatrix.array[k + j] = RA[i + j];
  }
  RM.count = a;
  RF.count = b;
  for (const m of [RM, RF]) {
    m.visible = m.count > 0;
    if (m.count) m.instanceMatrix.needsUpdate = true;
  }
}
// the rifle leaves the hands from where they held it, with the speed the man had
const mr = new T.Matrix4(),
  pr = new T.Vector3(),
  sr = new T.Vector3();
export function letGo(m, vx = 0, vy = 0, vz = 0) {
  K.pose(m, tmp);
  const k = BI['rifle'] * 12;
  if (tmp[k + 7] < -1) return null;
  m4.compose(v.set(m.x, m.y, m.z), new T.Quaternion().setFromEuler(e.set(m.pitch, m.yaw, m.roll, 'YXZ')), w.setScalar(m.sc));
  mr.set(tmp[k], tmp[k + 1], tmp[k + 2], tmp[k + 3], tmp[k + 4], tmp[k + 5], tmp[k + 6], tmp[k + 7], tmp[k + 8], tmp[k + 9], tmp[k + 10], tmp[k + 11], 0, 0, 0, 1).premultiply(m4);
  const o = drop(0, 0, 0, 0, vx, vy, vz);
  mr.decompose(pr, o.q, sr);
  pr.add(v.copy(MID).applyQuaternion(o.q));
  Object.assign(o, { x: pr.x, y: pr.y, z: pr.z, vx: vx + r.s() * 0.25, vy: vy + r.r(0, 0.35), vz: vz + r.s() * 0.25 });
  o.w.set(r.s() * 1.6, r.s() * 1.4, r.s() * 1.6);
  return o;
}
const MID = new T.Vector3(0.01, -0.05, 0.42); // where it balances
export function drop(x, y, z, yaw, vx = 0, vy = 0, vz = 0) {
  const o = rf.length < RC ? { i: rf.length } : rf[RN++ % RC];
  if (rf.length < RC) rf.push(o);
  Object.assign(o, {
    x,
    y,
    z,
    vx: vx + r.s() * 0.6,
    vy: vy + r.r(0.3, 1.2),
    vz: vz + r.s() * 0.6,
    q: new T.Quaternion().setFromEuler(new T.Euler(r.r(-0.4, 0.6), yaw, r.s() * 0.5, 'YXZ')),
    w: new T.Vector3(r.s() * 4, r.s() * 2.5, r.s() * 4),
    on: true,
    t: 0,
  });
  return o;
}
const n0 = new T.Vector3(),
  ax = new T.Vector3(),
  q0 = new T.Quaternion(),
  fw = new T.Vector3();
export function upRifles(dt) {
  if (!RM) return;
  for (const o of rf) {
    if (!o.on) continue;
    o.t += dt;
    o.vy -= 9.8 * dt;
    o.x += o.vx * dt;
    o.y += o.vy * dt;
    o.z += o.vz * dt;
    const a = o.w.length();
    if (a > 1e-3) {
      ax.copy(o.w).divideScalar(a);
      o.q.premultiply(q0.setFromAxisAngle(ax, a * dt));
    }
    {
      const a1 = F.sB.at(o.x, o.z),
        a2 = F.sG.at(o.x, o.z),
        S1 = Math.abs(a1) < Math.abs(a2) ? F.sB : F.sG,
        q = S1 == F.sB ? a1 : a2;
      if (q > -0.12 && q < 0.95 && o.y < F.ground(o.x, o.z) + 0.4) {
        const [gx, gz] = F.grad(S1, o.x, o.z),
          l = Math.hypot(gx, gz) || 1,
          k = Math.min(0.95 - q, dt * 5);
        o.x += (gx / l) * k;
        o.z += (gz / l) * k;
        o.y = Math.max(o.y, F.ground(o.x, o.z) + 0.03);
      }
    }
    const g = F.foot(o.x, o.z) + 0.035;
    if (o.y < g) {
      o.y = g;
      o.vy = Math.abs(o.vy) > 1 ? -o.vy * 0.18 : 0;
      o.vx *= 0.55;
      o.vz *= 0.55;
      o.w.multiplyScalar(0.45);
      const [sx, sz] = F.inB(o.x, o.z) || F.inG(o.x, o.z) ? [0, 0] : F.slope(o.x, o.z);
      n0.set(-sx, 1, -sz).normalize();
      fw.set(0, 0, -1).applyQuaternion(o.q);
      fw.addScaledVector(n0, -fw.dot(n0)).normalize();
      const X = fw.clone().cross(n0).normalize();
      M1.makeBasis(n0.clone().multiplyScalar(1), X.clone().multiplyScalar(-1), fw.clone().multiplyScalar(-1));
      if (M1.determinant() < 0) M1.makeBasis(n0, X, fw.clone().multiplyScalar(-1));
      q0.setFromRotationMatrix(M1);
      o.q.slerp(q0, 0.35);
      if (Math.abs(o.vy) < 0.1 && o.t > 1.2) {
        o.q.copy(q0);
        o.on = false;
      }
    }
    qd.position.copy(v.copy(MID).applyQuaternion(o.q).negate()).add(w.set(o.x, o.y, o.z));
    qd.quaternion.copy(o.q);
    qd.scale.setScalar(1);
    qd.updateMatrix();
    qd.matrix.toArray(RA, o.i * 16);
  }
}
export function clearRifles() {
  rf.length = 0;
  RN = 0;
}
