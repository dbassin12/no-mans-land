// chapters 2 and 3. zero hour, and the way across
import { ST, F, K, T, fx, X, PR, RD, HD, U, WR, flare } from './stage.js';
import { G, until, wait, every, tween, token } from './core.js';
import * as PL from './player.js';
import { P } from './player.js';
import * as S from './audio.js';
import { say, has } from './vo.js';
import * as VO from './vo.js';
import * as UI from './ui.js';
import { I } from './input.js';
import { man, walk, near, useAt, fade, fadeBg, look, solid, face, cast, drop, clearCast, climb } from './scene.js';
import * as SC from './scene.js';
import * as W from './war.js';
import { W0, sol, Sol, Gun, guns, shell, line, kill, goDown, wound, lose } from './war.js';
import { bed, hush, beds, people } from './trench.js';
import { death, intro, cur, kindOf, MEN, begin, lastMan } from './death.js';
import { score } from './music.js';
import * as LT from './litter.js';
import { watchBody } from './bits.js';
import { clamp, lerp, damp, ss, rng, TAU } from './util.js';
const r = rng(103),
  V = (x, y, z) => new T.Vector3(x, y, z);
const BAY = [
  ['sgt', 'brit/sgt/brodie', 19.15, 0.45, 0.5, 'idle'],
  ['bert', 'brit/b/brodie', 17.0, 0.45, -0.25, 'nerv'],
  ['wilf', 'brit/wilf/brodie', 16.45, -0.15, -0.1, 'nerv2'],
  ['lt', 'brit/off/brodie', 18.75, -0.05, 0.45, 'idle'],
  ['pray1', 'brit/c/brodie', 15.25, 0.15, 0, 'pray'],
  ['pray2', 'brit/a/brodie', 20.75, 0.1, 0.1, 'pray'],
  ['q1', 'brit/d/brodie', 14.6, 0.55, -0.3, 'nerv'],
  ['q2', 'brit/c/brodie', 21.5, 0.5, 0.3, 'nerv'],
  ['q3', 'brit/a/brodie', 15.8, 0.75, 0.1, 'crouch'],
  ['q4', 'brit/d/brodie', 20.0, 0.75, -0.1, 'nerv2'],
];
export function bayMen() {
  const M = {};
  for (const [n, k, x, z, y, c] of BAY) {
    if (n == 'wilf' && G.flags.told) continue;
    M[n] = man(k, x, z, y, c, { rad: 0.36 });
  }
  M.lt.mud = 0.18;
  return M;
}
// chapter 2
export async function zero(M0) {
  UI.clear();
  // coming from part 1 an hour goes by in the dark, so nobody stands where the lieutenant is about to stand
  if (M0 && M0.lt) await fade(1, 0.9);
  W.reset();
  clearCast();
  ST.light('dawn');
  U.uFogD.value = 0.0085;
  PL.place(17.9, 0.45, 0);
  P.world = 'trench';
  fx.dark = 1;
  S.space(true);
  WR.mend();
  const M = bayMen();
  P.block = solid((x, z) => x > 17.0 && x < 18.8);
  P.arms = ST.arms;
  G.men = 803;
  P.fear = 0.35;
  bed('drum', 0.75);
  bed('barrage', 0.55, { t: 3 });
  bed('lark', 0);
  const shk = every(dt => {
    if (G.flags.quiet) return false;
    if (r() < dt * 1.6) PL.jolt(r.r(0.06, 0.24));
    if (r() < dt * 0.9) {
      const x = 17.9 + r.s() * 4;
      X.kick(x, F.ground(x, 0.9) - 0.2, 0.95, 0.5);
    }
  });
  let ov = every(dt => {
    if (G.flags.quiet) return false;
    if (r() < dt * 0.7) S.play('over', { pos: [P.x + r.s() * 30, 40, -20], vol: 0.7, ref: 40, var: 0.1, rev: 0.6 });
  });
  G.flags.quiet = false;
  score.play('zero', { vol: 0.75, x: 3 });
  const cd = UI.card('Zero hour', 'Gommecourt, France, 1 July 1916. It is 7.25 in the morning. The attack starts at 7.30.', 4.6);
  await wait(0.5);
  fallen();
  await cd;
  fadeBg(0, 1.6);
  await wait(1);
  M.sgt.play('talk', 0.2);
  await say('z01', { from: M.sgt });
  ST.arms.show('rifle');
  P.hold = 'up';
  S.play('bolt', { bus: 'self', vol: 0.8 });
  for (let i = 0; i < 7; i++) S.play('bolt', { pos: [r.r(14, 22), 1.2, 0.3], vol: 0.55, ref: 3, var: 0.12, delay: r.r(0.2, 1.7), trench: 0.4 });
  await wait(1.6);
  M.sgt.watch = true;
  P.look0 = [19.15, F.floorB(19, 0.4) + 1.6, 0.45, 2.2];
  await say('z02', { from: M.sgt });
  P.look0 = null;
  await wait(0.4);
  if (M.wilf) {
    M.wilf.watch = true;
    P.look0 = [M.wilf.x, F.floorB(16.5, 0) + 1.5, M.wilf.z, 2];
    await say('z03', { from: M.wilf });
    P.look0 = null;
    M.wilf.watch = false;
    face(M.wilf, 16.4, -4);
  } else {
    M.bert.watch = true;
    P.look0 = [17, F.floorB(17, 0.4) + 1.6, 0.45, 2];
    await say('z03b', { from: M.bert });
    P.look0 = null;
    M.bert.watch = false;
    face(M.bert, 17, -4);
  }
  await say('z04a', { from: M.pray1, ref: 4 });
  await say('z04b', { from: M.pray2, ref: 4 });
  M.lt.play('talkb', 0.4);
  const w = watch(M.lt);
  await say('z05', { from: M.lt });
  // the last minute
  S.play('heart', { bus: 'self', vol: 0.0001 });
  const hb = S.play('heart', { bus: 'self', vol: 0.75, loop: true, fade: 2.5, keep: true });
  P.look0 = [18.75, F.floorB(18.5, 0) + 1.5, -0.05, 1.6];
  await wait(5.4);
  P.look0 = null;
  G.flags.quiet = true;
  hush(0.5);
  score.stop(0.6);
  await wait(0.5);
  bed('lark', 0.55, { t: 0.6 });
  bed('drum', 0.12, { t: 2.5 }); // the guns do not stop. they lift to targets farther back
  UI.sub('', 'Our guns lift to targets farther back. For a moment you can hear birds.', 4.6);
  await wait(6.0);
  await say('z06', { from: M.lt });
  await wait(1.1);
  w();
  S.play('whistle_off1', { pos: [18.75, 1.6, -0.05], vol: 0.9, ref: 3, keep: true, trench: 0.5 });
  S.play('whistle_off2', { pos: [2, 1.6, 0], vol: 0.7, ref: 8, delay: 0.35 });
  S.play('whistle_off3', { pos: [42, 1.6, 0], vol: 0.6, ref: 9, delay: 0.6 });
  await wait(1.0);
  hb && hb.stop(1);
  bed('lark', 0.0, { t: 1 });
  bed('battle', 0.5, { t: 3 });
  bed('drum', 0.35, { t: 3 });
  say('z07', { from: M.sgt, async: true });
  // the first men go up
  Smoke();
  U.uFogD.value = 0.0062;
  for (const [z, n] of [
    [-26, 16],
    [-44, 14],
  ])
    line(z, -14, 46, n, 'walk', { brave: true });
  const a = climb(M.pray1, 15.2, { t: 2.2 }),
    b = climb(M.q4, 20.6, { t: 2.3 });
  a.then(() => go(M.pray1)).catch(() => {});
  await wait(1.4);
  const c = climb(M.lt, 17.9, { t: 2.2 });
  await b;
  // one of them never leaves the ladder
  S.play('mg1', { pos: [27, 2, F.ZG], vol: 0.9, ref: 40, rev: 0.8, keep: true, len: 1.7 });
  await wait(0.55);
  if (!M.q4.dead) {
    M.q4.spd = 0;
    M.q4.low = false;
    M.q4.top = 1.7;
    S.play('hit', { pos: [20.6, 1, -1], vol: 1, ref: 4 });
    W.kill(M.q4, { dx: -0.1, dz: 1, f: 9, hit: 1 });
    M.q4.rag &&
      M.q4.rag.p.forEach((p, i) => {
        M.q4.rag.q[i].z -= 0.055;
        M.q4.rag.q[i].y -= 0.01;
      });
    cast.delete(M.q4);
    X.blood(20.5, F.ground(20.6, -1.5) + 1.2, -1.2, 0, 1, 1.4);
  }
  G.men = 803 - r.i(9, 16);
  await c;
  go(M.lt);
  climb(M.bert, 17.9, { t: 2.1 })
    .then(() => go(M.bert, 'run'))
    .catch(() => {});
  await wait(1.0);
  climb(M.q1, 15.2, { t: 2.2 })
    .then(() => go(M.q1))
    .catch(() => {});
  await wait(1.4);
  if (M.wilf)
    climb(M.wilf, 17.9, { t: 2.2 })
      .then(() => go(M.wilf))
      .catch(() => {});
  M.sgt.play('talkb', 0.2);
  await wait(1.2);
  P.look0 = [17.9, F.ground(17.9, -1.2) + 0.6, -1.5, 2.4];
  await say('z08', { from: M.sgt });
  P.look0 = null;
  UI.ask('W', 'Climb');
  await until(() => I.f > 0.3 || I.hit.use);
  UI.ask(null);
  await up(17.9);
  clearCast();
}
// hand a walking man over to the war
function go(m, mode = 'walk') {
  cast.delete(m);
  const s = Object.create(null);
  const q = new Sol({ kind: m.kind, x: m.x, z: m.z, yaw: 0, mode, brave: false, mud: m.mud });
  q.play(W.CLP[mode][0], 0);
  m.remove();
  return q;
}
let WT;
export const noWatch = () => {
  WT && WT.g.parent && WT.g.parent.remove(WT.g);
};
function dial() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d'),
    t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return {
    t,
    draw(sec) {
      g.save();
      g.clearRect(0, 0, 512, 512);
      g.translate(256, 256);
      const q = g.createRadialGradient(-40, -60, 30, 0, 0, 256);
      q.addColorStop(0, '#f4ecd6');
      q.addColorStop(1, '#cdbf9b');
      g.fillStyle = q;
      g.beginPath();
      g.arc(0, 0, 254, 0, 7);
      g.fill();
      g.fillStyle = '#17120c';
      g.strokeStyle = '#17120c';
      for (let i = 0; i < 60; i++) {
        g.save();
        g.rotate((i * Math.PI) / 30);
        g.fillRect(-(i % 5 ? 1.5 : 4), -236, i % 5 ? 3 : 8, i % 5 ? 12 : 24);
        g.restore();
      }
      g.font = '600 54px Head,serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => {
        if (i == 6) return;
        const a = (i * Math.PI) / 6;
        g.fillText(n, Math.sin(a) * 176, -Math.cos(a) * 176 + 4);
      });
      g.save();
      g.translate(0, 118);
      g.lineWidth = 3;
      g.beginPath();
      g.arc(0, 0, 58, 0, 7);
      g.stroke();
      for (let i = 0; i < 12; i++) {
        g.save();
        g.rotate((i * Math.PI) / 6);
        g.fillRect(-1.5, -56, 3, 9);
        g.restore();
      }
      g.rotate((sec * Math.PI) / 30);
      g.fillRect(-2, -50, 4, 64);
      g.restore();
      const m = 29 + sec / 60;
      g.save();
      g.rotate(((7 + m / 60) * Math.PI) / 6);
      g.beginPath();
      g.moveTo(-9, 18);
      g.lineTo(-7, -110);
      g.lineTo(0, -132);
      g.lineTo(7, -110);
      g.lineTo(9, 18);
      g.fill();
      g.restore();
      g.save();
      g.rotate((m * Math.PI) / 30);
      g.beginPath();
      g.moveTo(-6, 24);
      g.lineTo(-4.5, -190);
      g.lineTo(0, -212);
      g.lineTo(4.5, -190);
      g.lineTo(6, 24);
      g.fill();
      g.restore();
      g.beginPath();
      g.arc(0, 0, 11, 0, 7);
      g.fill();
      g.restore();
      t.needsUpdate = true;
    },
  };
}
export function mkWatch() {
  if (!WT) {
    const d = dial(),
      g = watchBody(d.t);
    WT = { g, d };
  }
  WT.d.draw(47);
  return WT.g;
}
export function watch(lt) {
  const a = ST.arms;
  mkWatch();
  const old = [P.hold, a.mode];
  a.g.add(WT.g);
  const t0 = G.t;
  let k = 0,
    out = false,
    ls = -1;
  a.show('bare');
  a.L.vis = false;
  a.mud(0.12);
  const s0 = G.t;
  a.custom = (dt, A) => {
    k = damp(k, out ? 0 : 1, out ? 6 : 4, dt);
    const e = ss(0, 1, k),
      br = Math.sin(G.t * 1.7) * 0.0016 + (Math.sin(G.t * 13) + Math.sin(G.t * 17.3)) * 0.0006,
      y = lerp(-0.26, -0.036, e) + br;
    WT.g.position.set(0.012, y, -0.205);
    WT.g.rotation.set(-0.22, -0.1, 0.05);
    const sec = Math.min(59.5, 47 + (G.t - s0) * 1.0),
      q = Math.floor(sec * 5) / 5;
    if (q != ls) {
      ls = q;
      WT.d.draw(q);
    }
    WT.g.updateMatrix();
    A.R.on('watch', WT.g.matrix);
  };
  const tk = S.play('tick', { bus: 'self', vol: 0.8, loop: true, fade: 0.4, keep: true });
  return () => {
    out = true;
    tk && tk.stop(0.3);
    const t = G.t + 0.7;
    every(() => {
      if (G.t < t) return;
      a.g.remove(WT.g);
      if (a.mode == 'bare') {
        a.custom = null;
        a.mud(0.45);
        a.show('rifle');
      }
      return false;
    });
  };
}
// the smoke screen: banks lying across the way at several distances, with gaps between them, and every burst lighting it from inside
export function Smoke() {
  const q = rng(716),
    live = new Set();
  for (const [z, n] of [
    [-19, 2],
    [-36, 3],
    [-58, 3],
    [-82, 2],
  ])
    for (let b = 0; b < n; b++) {
      const x = 17 + ((b + 0.5) / n - 0.5) * 96 + q.s() * 14,
        dz = q.s() * 6;
      for (let i = 0; i < 4; i++) X.puffwall(x + (i - 1.5) * 8 + q.s() * 3, z + dz + q.s() * 5, q.r(8, 13), { a: 0.34, t: 2 + q() * 5 });
    }
  W0.smoke = 1;
  ST.thick = 1.3;
  every(() => {
    if (P.world == 'ger' || P.world == 'x') return false;
    for (const s of W.shells) live.add(s);
    for (const s of live)
      if (!W.shells.includes(s)) {
        live.delete(s);
        flare(s.x, F.ground(s.x, s.z) + 1.5, s.z, 2.4);
      }
  });
}
// up the ladder yourself
export async function up(x = 17.9) {
  P.free = false;
  P.block = null;
  const y0 = F.floorB(x, -0.4),
    y1 = F.ground(x, -1.9);
  const x0 = P.x,
    z0 = P.z,
    a = ST.arms;
  let hk = 0;
  a.show('rifle');
  P.hold = 'slope';
  let lh = 0;
  a.custom = (dt, A) => {
    A.R.vis = false;
    A.rf.m.visible = false;
    A.L.vis = true;
    A.R.vis = true;
    const c = ST.cam;
    const k = hk;
    for (const [H, s, o] of [
      [A.L, -1, 0],
      [A.R, 1, 0.5],
    ]) {
      const p = (k * 3.2 + o) % 1,
        n = Math.floor(k * 3.2 + o),
        rg = Math.min(8, 2 + n * 1.0),
        yy = y0 + 0.95 + rg * 0.3 - 0,
        zz = lerp(-0.46, -1.12, clamp((yy - y0) / (y1 - y0 + 0.4)));
      const reach = p < 0.35 ? Math.sin((p / 0.35) * Math.PI) * 0.1 : 0;
      const w = c.worldToLocal(V(x + s * 0.155, yy + 0.012 + reach * 0.7, zz + 0.07 + reach));
      H.pose('fist', 1).at(w, V(0, 0.25, -1), V(-s * 0.95, 0.25, 0));
    }
  };
  await PL.goRail(0.5, k => {
    P.x = lerp(x0, x, k);
    P.z = lerp(z0, -0.02, k);
    P.y = F.floorB(P.x, P.z);
    P.yaw = lerp(P.yaw, 0, 0.2);
    P.pitch = lerp(P.pitch, 0.25, 0.12);
  });
  for (let i = 0; i < 4; i++) S.play('wood', { bus: 'self', vol: 0.6, delay: 0.25 + i * 0.5, var: 0.1 });
  S.play('panic', { bus: 'self', vol: 0.5, len: 3 });
  await PL.goRail(2.35, k => {
    hk = k;
    const e = k + Math.sin(k * Math.PI * 8) * 0.014;
    P.x = x;
    P.z = lerp(-0.02, -1.15, ss(0.2, 1, e));
    P.y = lerp(y0, y1, e);
    P.eye = 1.62 + Math.sin(k * Math.PI * 8) * 0.03;
    P.pitch = lerp(0.3, -0.02, ss(0.3, 1, k));
    P.yaw *= 0.95;
    P.roll = Math.sin(k * Math.PI * 4) * 0.03;
  });
  a.custom = null;
  a.show('rifle');
  P.hold = 'down';
  P.world = 'open';
  await PL.goRail(0.6, k => {
    P.z = lerp(-1.15, -1.9, k);
    P.y = F.ground(x, P.z);
    P.roll *= 0.8;
  });
  P.roll = 0;
  P.free = true;
}
// ---- chapter 3
// the men of the first waves, who went before you. worked out while the screen is dark, shown when you climb out
const LEFT = [];
function fallen() {
  for (const m of LEFT) if (W.sol.includes(m) === false && m.rag) m.remove();
  LEFT.length = 0;
  LT.after(false);
  const q = rng(1701),
    cnt = W0.count;
  W0.count = false;
  const ks = ['a', 'b', 'c', 'd', 'a', 'c', 'wilf', 'b'],
    // what he was doing when he was hit. how he lies follows from it
    was = ['rrun', 'rwalk', 'stoop', 'rrun', 'crouch', 'prone', 'rrun', 'crawl', 'stoop', 'wounded'];
  const put = (x, z, o = {}) => {
    if (LEFT.some(m => Math.hypot(m.x - x, m.z - z) < 1.3)) return false;
    const c = o.hang ? ['stoop', 'wounded', 'stoop'][o.way] : was[LEFT.length % was.length];
    const m = new Sol({ kind: 'brit/' + ks[LEFT.length % 8] + '/brodie', x, z, yaw: o.hang ? q.r(-0.5, 0.5) : q.r(-1.1, 1.1), mode: 'run', mud: q.r(0.4, 0.8) });
    m.play(c, 0, q() * 2);
    m.spd = 0;
    if (o.blast) W.kill(m, { blast: [x + q.s() * 1.4, F.ground(x, z) + 0.1, z + q.s() * 1.4, q.r(7, 11)] });
    else W.kill(m, o.hang ? { f: 0, hit: 1, dz: 1 } : { f: q.r(3, 8), hit: q.pick([0, 1, 1, 3, 10, 13]), dx: q.s() * 0.9, dz: q.r(0.3, 1) });
    const g = m.rag;
    g.twitch = 0;
    if (o.hang) {
      const y = F.ground(x, z),
        h = o.hang,
        s = q() < 0.5 ? -1 : 1;
      g.pin = [
        // his chest on the top strand, one arm hooked over it, his legs gone under him
        [
          [1, x, y + h + 0.08, z],
          [s > 0 ? 8 : 5, x + s * 0.4, y + h + 0.11, z - 0.16],
        ],
        // fallen back into the coils
        [
          [0, x, y + 0.42, z - 0.1],
          [1, x + s * 0.33, y + 0.53, z - 0.2],
          [s > 0 ? 9 : 6, x + s * 0.7, y + 0.9, z + 0.12],
        ],
        // doubled over the top strand
        [
          [0, x, y + h, z],
          [1, x + s * 0.05, y + h - 0.23, z - 0.27],
        ],
      ][o.way];
      g.p.forEach((p, i) => {
        p.x += q.s() * 0.02;
        g.q[i].copy(p);
      });
    }
    RD.settle(g, o.blast ? 3.4 : 2.6);
    const li = RD.live.indexOf(g);
    if (li >= 0) RD.live.splice(li, 1);
    g.write();
    m.keep = true;
    m.st = 'gone2';
    const i = sol.indexOf(m);
    if (i >= 0) sol.splice(i, 1);
    // nobody comes to rest on his head. and the bottom of a shelter hole is kept for the living
    if ((!o.hang && g.p.some(p => p.y - F.ground(p.x, p.z) > 0.5)) || F.HOLES.some(h => Math.hypot(h[0] - m.x, h[1] - m.z) < 1.4)) {
      m.remove();
      return false;
    }
    m.vis = false;
    m.held = o.hang && WR.at(m.x, m.z);
    LEFT.push(m);
    return true;
  };
  // some got as far as a shell hole and died on its side
  const hs = [...F.HOLES, ...F.craters.filter(c => c.r > 1.7 && !c.water).map(c => [c.x, c.z, c.r])].filter(h => h[0] > 3 && h[0] < 37 && h[1] < -26 && h[1] > -146);
  for (let i = 0; i < 40 && LEFT.length < 14; i++) {
    const h = q.pick(hs),
      a = q() * TAU,
      d = h[2] * q.r(0.55, 0.92);
    put(h[0] + Math.cos(a) * d, h[1] + Math.sin(a) * d, { blast: i % 5 == 4 });
  }
  for (let i = 0; i < 40 && LEFT.length < 30; i++) put(q.r(2, 38), -26 - 118 * Math.pow(q(), 0.8), { blast: i % 6 == 5 });
  for (let i = 0; i < 30 && LEFT.length < 40; i++) put(q.r(6, 34), -142.5 - q() * 6.5);
  let w = 0;
  for (const [z, xs] of [
    [-151.6, WR.CAUGHT[0]],
    [-159.7, WR.CAUGHT[1]],
  ])
    for (const x of xs) put(x + q.s() * 0.6, z + q.s() * 0.25, { hang: q.r(0.78, 0.98), way: [0, 1, 0, 1, 0, 2, 0, 1, 0, 1][w++ % 10] });
  W0.count = cnt;
  // their rifles lie by them and never move again, so they need not be worked out one by one
  RD.clearRifles();
  LT.beside(LEFT);
}
// a man who hangs on the wire falls when it is cut or blown away
function letGo() {
  for (const m of LEFT) {
    const g = m.rag;
    if (!g || !g.pin || !m.held || WR.at(m.x, m.z)) continue;
    g.pin = null;
    g.t = g.still = 0;
    if (!RD.live.includes(g)) RD.live.push(g);
  }
}
const showFallen = v => {
  for (const m of LEFT) m.vis = v;
  LT.after(v);
};
export const clearField = () => showFallen(false);
export const CH = { t0: 0, died: false, why: '', cp: 0, grace: 0 };
function guns3() {
  new Gun({
    x: 27,
    main: true,
    lane: 19,
    om: 0.062,
    w: 0.15,
    left: 4,
    aimAt: () => {
      const hid = P.down || !P.alive;
      CH.hid = hid ? (CH.hid || 0) + G.gdt : 0;
      if (CH.hid > 3.2 || (W0.smoke > 0.6 && P.z > -24)) {
        const t = G.t * 0.13;
        return [P.x + Math.sin(t * 2.1) * 22 - 6, P.z + Math.cos(t) * 9];
      }
      return [P.x + Math.sin(G.t * 0.7) * 1.6, P.z];
    },
  });
  new Gun({ x: -18, lane: -8, left: 9 });
  new Gun({ x: 58, lane: 44, left: 11 });
}
export async function cross(o = {}) {
  begin(2, o.fresh, 803);
  if (o.fresh) {
    CH.bert = 0; // started again: Bert is out there again, and the wire is whole
    WR.mend();
  }
  CH.cuts = 0;
  UI.unhint();
  UI.men(G.men);
  UI.show('men');
  W0.on = true;
  W0.rifles = 0.55;
  W0.shellEvery = 2.6;
  W0.shellNear = 0.0;
  W0.duck = 0.1;
  G.easy = 1 + G.played.length * 0.12;
  G.floor = 430;
  S.space(false);
  P.lim = [1, 40, F.ZG - 1, -1.5];
  CH.bert = CH.bert || 0;
  ST.light();
  P.fear = 0.8;
  if (o.fresh) {
    W.reset();
    clearCast();
    U.uFogD.value = 0.0062;
    PL.place(17.9, -2.2, 0);
    P.world = 'open';
    P.free = true;
    P.arms = ST.arms;
    ST.arms.show('rifle');
    P.hold = 'down';
    bed('battle', 0.55);
    bed('drum', 0.35);
    Smoke();
    for (const [z, n] of [
      [-14, 12],
      [-28, 16],
      [-48, 14],
    ])
      line(z, -14, 46, n, 'walk');
    W0.on = true;
    W0.rifles = 0.55;
    W0.shellEvery = 2.6;
    fadeBg(0, 1);
  }
  if (!LEFT.length || !LEFT[0].rag || !K.men.includes(LEFT[0])) fallen();
  showFallen(true);
  guns3();
  W0.onPlayer = hurt;
  S.muffle(0);
  bed('battle', 0.62);
  score.play('charge', { loop: true, vol: 0.62, fade: 2 });
  const pant = S.play('pant', { bus: 'self', vol: 0.7 * 0.34, loop: true, fade: 3, keep: true });
  UI.hint(
    [
      ['W', 'run'],
      ['SPACE', 'get down'],
      ['SHIFT', 'sprint'],
    ],
    9,
  );
  say('f16', { from: pt(-6, -8), async: true, ref: 14 });
  const done = [];
  const once = (k, f) => {
    if (!done.includes(k)) {
      done.push(k);
      f();
    }
  };
  let waveT = 2,
    sayT = 0,
    lull = 0,
    airT = 1.5,
    farT = 0.8,
    hidT = 0;
  CH.wave = 0;
  const cries = ['f05', 'f08', 'f22', 'f15', 'f23', 'f06', 'f25', 'f24', 'f07'].filter(x => x != 'f07' || !G.flags.told);
  let ci = 0;
  const upd = every(dt => {
    G.gdt = dt;
    UI.men(G.men);
    const z = P.z;
    UI.show('men', fx.dark < 0.6);
    if (!P.alive || fx.dark > 0.6) {
      lull = 1;
      return;
    }
    // smoke thins and the guns find their range
    W0.smoke = clamp(1 + z / 60) * 0.9;
    U.uFogD.value = damp(U.uFogD.value, lerp(0.0045, 0.0062, clamp(1 + z / 70)), 0.3, dt);
    ST.thick = lerp(0.72, 1.3, clamp(1 + z / 70));
    W0.shellNear = z < -26 ? 0.34 : 0.05;
    W0.shellEvery = z < -26 ? 2.3 : 3.4;
    W0.rifles = z < -60 ? 0.9 : 0.5;
    if (pant && pant.g) pant.to(0.18 + 0.3 * (1 - P.stam) + 0.12 * P.fear, 0.4);
    P.fear = Math.max(0.35, P.fear - dt * 0.12);
    // the sky and the far ground are never still
    hidT -= dt;
    if (hidT <= 0) {
      hidT = 0.12;
      const g = guns.find(q => q.main) || { x: 27, z: F.ZG + 1.75, y: F.ground(27, F.ZG + 1.75) + 0.34 };
      S.hide(P.alive && !F.clear(P.x, P.y + P.eye, P.z, g.x, g.y + 0.1, g.z, 0.5) ? 1 : 0);
    }
    airT -= dt;
    if (airT <= 0) {
      airT = r.r(1.6, 4.2);
      const ax = P.x + r.s() * 62,
        az = P.z - r.r(14, 85);
      if (az > F.ZG + 6) {
        const ay = F.ground(ax, az) + r.r(9, 22);
        X.air(ax, ay, az, r.r(0.8, 1.3));
        S.play('boomf', { pos: [ax, ay, az], vol: 0.75, ref: 26, rev: 0.9, var: 0.15, sos: true });
      }
    }
    farT -= dt;
    if (farT <= 0) {
      farT = r.r(0.7, 1.9);
      const fxx = P.x + r.s() * 95,
        fz = Math.max(F.ZG - 26, P.z - r.r(60, 150));
      X.boom(fxx, F.ground(clamp(fxx, -76, 76), fz), fz, r.r(1.1, 1.8), { far: true });
      flare(fxx, 3, fz, r.r(1.2, 2.2));
      if (r() < 0.5) S.play('boomf', { pos: [fxx, 2, fz], vol: 0.45, ref: 40, rev: 0.9, var: 0.15 });
    }
    // more men come from behind
    waveT -= dt;
    const alive = sol.filter(m => !m.dead && !m.ger && m.st != 'hurt').length;
    if (waveT < 0 && alive < W0.max * ST.Q.crowd) {
      waveT = r.r(4, 7);
      CH.wave++;
      const back = z > -46 ? -2.4 : z + r.r(24, 34);
      const n = Math.round(r.r(6, 10));
      line(back, P.x - 20, P.x + 22, n, z < -70 || CH.wave > 3 ? (r() < 0.5 ? 'stoop' : 'run') : 'walk');
    }
    const kills = sol.filter(m => m.dead && G.t - m.deadT < 30).length;
    if (r() < dt * 0.35) {
      const c = sol.filter(m => !m.dead && m.st == 'go' && Math.hypot(m.x - P.x, m.z - P.z) < 30 && !m.keep);
      if (c.length) wound(r.pick(c));
    }
    if (!CH.hush) {
      if (z < -15)
        once('mg', () => {
          say('f02', { from: pt(5, -4), async: true });
          setTimeout2(2.2, () => say('f01', { from: pt(-4, -3), async: true }));
        });
      if (z < -24)
        once('hole', () => {
          say('f10', { from: pt(3, -5), async: true });
          UI.hint(
            [
              ['SPACE', 'get down in the shell holes'],
              ['', 'Watch the dirt jump. Run when the gun swings away.'],
            ],
            10,
          );
        });
      if (z < -46)
        once('f03', () => {
          say('f03', { from: pt(2, 8), async: true });
        });
      if (z < -98) once('f13', () => say('f13', { from: pt(-5, -3), async: true }));
      if (z < -137)
        once('wire', () => {
          say('f04', { from: pt(-3, -6), async: true });
          UI.hint(
            [
              ['E', 'hold to cut the wire'],
              ['', 'There is a gap to your right. A machine gun is aimed at it.'],
            ],
            12,
          );
        });
      if (z < -141) once('gap', () => setTimeout2(5, () => say('f11', { from: pt(5, -4), async: true })));
      // the gunner has to change belts
      if (G.lull > 0 && lull <= 0 && G.t > sayT && z < -20) {
        sayT = G.t + 16;
        lull = 1;
        say(['f09', 'f18', 'f19', 'f20'][(CH.gs = (CH.gs ?? -1) + 1) % 4], { from: pt(4, -2), async: true });
      }
      if (!(G.lull > 0)) lull = 0;
      if (P.down && !(G.lull > 0) && z < -24 && G.t > (CH.kd || 0) && P.alive) {
        CH.kd = G.t + r.r(22, 34);
        say('f21', { from: pt(-3, 1.5), async: true });
      }
      if (G.t > CH.cry && z < -34) {
        CH.cry = G.t + r.r(8, 15);
        const m = sol.filter(m => m.st == 'hurt' && !m.dead && Math.hypot(m.x - P.x, m.z - P.z) < 24);
        if (m.length && ci < cries.length) {
          say(cries[ci++], { from: r.pick(m), async: true, bg: true, ref: 9 });
        }
      }
    }
    wire(dt);
  });
  CH.cry = G.t + 9;
  CH.hush = false;
  try {
    while (true) {
      const ev = await until(() => CH.died || (CH.bert == 0 && P.z < -60 && P.z > -100 && 'bert') || (F.sG.at(P.x, P.z) < 0.6 && 'trench'));
      if (CH.died) {
        CH.died = false;
        await dieHere();
        continue;
      }
      if (ev == 'bert') {
        CH.bert = 1;
        await bert();
        continue;
      }
      if (ev == 'trench') {
        if (P.x < 18.6 || P.x > 27.4) {
          // the fight is in the middle bay. a man who got in far down the line is brought there in the dark
          CH.grace = G.t + 9;
          await fade(1, 0.35);
          PL.place(clamp(P.x, 19.6, 26.4), F.ZG + 2, 0);
          fadeBg(0, 0.9);
        }
        break;
      }
    }
  } finally {
    upd();
    cutBar(0);
    pant && pant.stop(0.5);
    UI.ask(null);
  }
  UI.unhint();
}
const setTimeout2 = (s, f) => {
  const t = G.t + s,
    k = token(),
    m = G.me;
  every(() => {
    if (token() != k || G.me != m || !P.alive) return false;
    if (G.t < t) return;
    f();
    return false;
  });
};
const pt = (dx, dz) => ({ x: P.x + dx, z: P.z + dz, y: P.y, low: false });
// cutting your own way through
let cutT = 0;
function cutBar(k) {
  let b = UI.E.hold;
  if (!b) {
    b = document.createElement('div');
    b.id = 'hold';
    b.style.transform = 'scaleX(0)';
    document.getElementById('ui').appendChild(b);
    UI.E.hold = b;
  }
  b.style.transform = `scaleX(${k})`;
}
function wire(dt) {
  letGo();
  const s = Math.sin(P.yaw),
    c = Math.cos(P.yaw);
  let w = null;
  for (const d of [0.35, 0.7, 1.1])
    if (WR.at(P.x - s * d, P.z - c * d)) {
      w = [P.x - s * d, P.z - c * d];
      break;
    }
  if (P.wire > 0.3 && !CH.caught) {
    CH.caught = true;
    S.play('cloth', { bus: 'self', vol: 0.8 });
    PL.jolt(0.2);
  }
  if (P.wire < 0.05) CH.caught = false;
  if (w && P.alive && P.free) {
    UI.ask('E', cutT > 0 ? 'Cutting' : 'Hold to cut the wire');
    if (I.use) {
      if (cutT == 0) {
        S.play('cloth', { bus: 'self', vol: 0.4 });
      }
      const o = cutT;
      cutT += dt / (P.down ? 3.4 : 2.6);
      if (Math.floor(o * 4) != Math.floor(cutT * 4)) {
        S.play('snip', { bus: 'self', vol: 0.9, var: 0.1 });
        PL.jolt(0.06);
      }
      cutBar(cutT);
      P.slow = 0.05;
      if (cutT >= 1) {
        WR.cut(w[0], w[1], 1.25);
        S.play('snip', { bus: 'self', vol: 1, rate: 0.7 });
        cutT = 0;
        cutBar(0);
        P.slow = 1;
        CH.cuts = (CH.cuts || 0) + 1;
        if (CH.cuts == 1) UI.fact('It stays cut. The next man can use your gap.', 6);
      }
    } else {
      P.slow = 1;
      if (cutT > 0) {
        cutT = Math.max(0, cutT - dt * 0.25);
        cutBar(cutT);
      }
    }
  } else {
    if (cutT > 0) {
      cutT = 0;
      cutBar(0);
    }
    P.slow = 1;
    if (!CH.other) UI.ask(null);
  }
}
// what a bullet or a shell does to you
export function hurt(kind, dx, dz, d, ex) {
  if (!P.alive || G.god || G.t < CH.grace) return;
  if ((kind == 'gun' && ((!P.wound && r() < 0.32) || G.played.length >= 10)) || lastMan()) {
    const old = P.wound;
    P.wound = 1;
    fx.blood = 0.75;
    fx.hurt = 0.45;
    PL.jolt(1.0);
    S.play('hit', { bus: 'self', vol: 1 });
    S.play('moan', { bus: 'self', vol: 0.8 });
    PL.stance(true);
    P.vx = P.vz = 0;
    P.fear = 1;
    UI.sub('', 'You are hit. Not badly enough to stop.', 3);
    if (old) return;
    every(dt => {
      fx.hurt = Math.max(0, fx.hurt - dt * 0.06);
      fx.blood = Math.max(P.wound ? 0.2 : 0, fx.blood - dt * 0.05);
      return P.wound > 0;
    });
    return;
  }
  P.alive = false;
  P.free = false;
  CH.died = true;
  CH.why = kind == 'gun' && P.z < -150 && WR.at(P.x, P.z) ? 'wire' : kind;
  UI.unhint();
  VO.stop();
  UI.ask(null);
  cutT = 0;
  cutBar(0);
  S.play('hit', { bus: 'self', vol: 1.1 });
  fx.blood = 1;
  fx.hurt = 1;
  PL.jolt(1.3);
  X.blood(P.x, P.y + (P.down ? 0.3 : 1.2), P.z - 0.2, dx, dz, 1.3);
  if (kind == 'shell') {
    fx.flash = 0.9;
    S.tone(true, 0.06);
  }
  S.muffle(0.85);
  const e0 = P.eye,
    p0 = P.pitch,
    s = r() < 0.5 ? -1 : 1,
    x0 = P.x,
    z0 = P.z,
    L = P.down ? 0.3 : 0.95,
    k = kind == 'shell' ? 2.2 : 0.9;
  P.rail = {
    t: 0,
    d: L,
    f: q => {
      const e = q * q;
      P.x = x0 + dx * k * q;
      P.z = z0 + dz * k * q;
      const g = F.ground(P.x, P.z);
      P.y = g + (kind == 'shell' ? Math.sin(q * Math.PI) * 1.1 : 0);
      P.eye = lerp(e0, 0.16, e);
      P.want = 0.16;
      P.pitch = lerp(p0, kind == 'shell' ? 0.5 : 0.25, e);
      P.roll = lerp(0, s * 1.25, e);
    },
    end: () => {
      S.play('fall', { bus: 'self', vol: 1 });
      P.rail = {
        t: 0,
        d: 1e9,
        f: () => {
          P.eye = 0.16;
          P.roll = s * 1.25;
        },
      };
    },
  };
  ST.arms.show('none');
  RD.drop(P.x + 0.2, P.y + 1, P.z - 0.4, P.yaw);
}
async function dieHere() {
  VO.stop();
  const who = G.me;
  await wait(1.5);
  const hb = S.play('heart', { bus: 'self', vol: 0.9, loop: false, len: 2.4, keep: true });
  fadeBg(1, 2.1);
  await wait(2.2);
  const px = P.x,
    pz = P.z;
  lose();
  S.muffle(1);
  const wh = guns.map(g => g.on);
  guns.forEach(g => {
    g.on = false;
    g.quiet();
  });
  W0.on = false;
  shells: for (const s of W.shells) s.snd && s.snd.stop();
  W.shells.length = 0;
  // your body stays where it fell
  const b = new Sol({ kind: kindOf(who), x: px, z: pz, yaw: P.yaw, mode: 'run' });
  b.play('rrun', 0);
  const cnt = W0.count;
  W0.count = false;
  W.kill(b, { dx: 0, dz: 1, f: 4, hit: 1 });
  W0.count = cnt;
  b.keep = true;
  for (let i = 0; i < 150; i++) b.rag && b.rag.step();
  b.rag && b.rag.write();
  await death({ why: CH.why });
  // his name first, on black, then the field comes back
  intro(4.4).catch(() => {});
  await wait(1.7);
  // the next man: whoever is still alive and furthest on, otherwise one in the nearest hole
  let best = null,
    bs = 1e9;
  for (const m of sol) {
    if (m.dead || m.ger || m.still || m.st == 'hurt' || m.z > pz + 7 || m.z < pz - 26 || m.x < 2 || m.x > 38 || (m.z < -150 && pz > -140)) continue;
    const q = Math.hypot(m.x - px, m.z - pz) + (m.low ? 0 : 4);
    if (q < bs) {
      bs = q;
      best = m;
    }
  }
  let x, z;
  if (best) {
    x = best.x;
    z = best.z;
    const i = sol.indexOf(best);
    sol.splice(i, 1);
    best.remove();
  } else {
    let h = null,
      hd = 1e9;
    for (const q of F.HOLES) {
      if (q[0] < 2 || q[0] > 38) continue;
      const dd = Math.abs(q[1] - pz + 3) + Math.abs(q[0] - px) * 0.4;
      if (q[1] < pz + 9 && dd < hd) {
        hd = dd;
        h = q;
      }
    }
    [x, z] = h ? [h[0], h[1]] : [px, pz + 2];
  }
  // start him with a chance: in the nearest hole if one is close
  for (const h of [...F.HOLES, ...F.craters.filter(c => c.r > 1.5).map(c => [c.x, c.z, c.r, c.d])])
    if (Math.hypot(h[0] - x, h[1] - z) < h[2] + 2.6 && h[1] > -150) {
      x = h[0] + r.s() * 0.3;
      z = h[1] + 0.2;
      break;
    }
  if (z < -150 && z > -165 && WR.at(x, z)) {
    z = -148.5;
  }
  PL.place(x, z, 0);
  P.world = 'open';
  P.alive = true;
  CH.grace = G.t + 3.4; // nobody dies before he has seen where he is
  PL.stance(true);
  P.eye = 0.3;
  P.stam = 1;
  P.arms = ST.arms;
  ST.arms.show('rifle');
  P.hold = 'down';
  fx.blood = 0;
  fx.hurt = 0;
  fx.lens = 0.15;
  fx.flash = 0;
  S.tone(false);
  S.bus('world', 1, 1.5);
  S.bus('amb', 1, 1.5);
  G.easy = 1 + G.played.length * 0.14;
  score.play('charge', { loop: true, vol: 0.62, fade: 2.5 });
  guns.forEach((g, i) => {
    g.on = wh[i];
    g.state = 'load';
    g.left = 2.6 + i;
  });
  W0.on = true;
  W0.shellT = 3;
  S.muffle(0.5);
  setTimeout2(1.6, () => S.muffle(0));
  fadeBg(0, 1.3);
  await wait(0.9);
  P.free = true;
  if (G.played.length == 1) UI.hint([['', 'You are the next man.'], ['W', 'keep going']], 7);
}
// Bert is hit
async function bert() {
  const tk = token();
  // if a man died on his way to him, Bert is still lying where he was
  let m = sol.includes(CH.b) && !CH.b.dead ? CH.b : null;
  if (m && P.z < m.z - 4) {
    CH.bert = 2; // the next man is already past him
    return;
  }
  if (!m) {
    const h = [...F.HOLES].filter(q => q[0] > 2 && q[0] < 38 && q[1] < P.z + 3).sort((a, b) => Math.hypot(a[0] - P.x, a[1] - P.z) - Math.hypot(b[0] - P.x, b[1] - P.z))[0];
    if (!h) {
      return;
    }
    const s = Math.sign(P.x - h[0]) || 1;
    m = new Sol({ kind: 'brit/b/brodie', x: h[0] - s * 0.5, z: h[1] + 0.35, yaw: s > 0 ? -1.7 : 1.7, mode: 'run', still: true, brave: true });
  }
  m.safe = true; // a stray shell must not kill him in the middle of a sentence
  m.low = true;
  m.top = 0.3;
  m.blood = 1;
  m.wd = [-0.02, 1.06, -0.13, 0.17];
  m.play('wounded', 0);
  m.y = F.foot(m.x, m.z);
  m.keep = true;
  m.mud = 0.6;
  CH.b = m;
  CH.other = true;
  CH.bn = 0;
  CH.bc = 0;
  const call = every(() => {
    if (m.dead || CH.bert > 1) return false;
    if (G.t > (CH.bc || 0)) {
      CH.bn = (CH.bn || 0) + 1;
      CH.bc = G.t + Math.min(15, 6 + CH.bn * 1.5);
      say(CH.bn % 2 ? 'f12' : 'f14', { from: m, async: true, ref: 9, name: 'Bert' });
    }
  });
  UI.sub('', 'Bert is in the shell hole ahead. He is hit.', 4);
  const near_ = await until(() => CH.died || (near(m.x, m.z, 2.5) && 'y') || (P.z < m.z - 13 && 'past'));
  CH.bert = 2;
  call();
  if (near_ != 'y' || !P.alive) {
    CH.other = false;
    if (!P.alive) CH.bert = 0; // he did not get there. the next man still can
    else if (near_ == 'past') {
      G.flags.bert = 'left';
      say('d04', { from: m, async: true, ref: 18 });
    }
    return;
  }
  G.god = true;
  CH.hush = true;
  guns.forEach(g => (g.hold = true));
  PL.stance(true);
  P.free = false;
  P.look0 = [m.x, m.y + 0.25, m.z, 3];
  await wait(0.7);
  try {
    await say('d01', { from: m });
    const c = await UI.choose('Your orders are to leave the wounded. What do you do?', 'Stay and stop the bleeding.', 'Follow orders. Leave him and go on.');
    if (c == 1) {
      G.flags.bert = 'stayed';
      {
        const x0 = P.x,
          z0 = P.z,
          dx = x0 - m.x,
          dz = z0 - m.z,
          l = Math.hypot(dx, dz) || 1,
          x1 = m.x + (dx / l) * 0.62,
          z1 = m.z + (dz / l) * 0.62,
          e0 = P.eye;
        S.play('crawl', { bus: 'self', vol: 0.6 });
        await PL.goRail(1.1, k => {
          const e = k * k * (3 - 2 * k);
          P.x = lerp(x0, x1, e);
          P.z = lerp(z0, z1, e);
          P.y = F.ground(P.x, P.z);
          P.eye = lerp(e0, 0.86, e);
          P.want = 0.86;
        });
        P.rail = {
          t: 0,
          d: 1e9,
          f: () => {
            P.eye = 0.86;
            P.want = 0.86;
          },
        };
      }
      say('d03', { from: m, async: true });
      const a = ST.arms;
      a.show('bare');
      let k = 0;
      const w = V(m.x, m.y + 0.22, m.z);
      a.R.u.uExt.value = a.L.u.uExt.value = 3.4;
      a.custom = (dt, A) => {
        k = Math.min(1, k + dt * 1.6);
        const c = ST.cam,
          pr = Math.sin(G.t * 2.4) * 0.012,
          e = ss(0, 1, k);
        c.updateMatrixWorld();
        const wc = c.worldToLocal(w.clone()),
          uq = V(0, 1, 0).transformDirection(c.matrixWorldInverse);
        for (const [H, s] of [
          [A.L, -1],
          [A.R, 1],
        ]) {
          const f = wc
              .clone()
              .sub(V(s * 0.34, -0.66, -0.18))
              .normalize(),
            bk = uq.clone().addScaledVector(f, -uq.dot(f)).normalize(),
            t = s > 0 ? bk.clone().cross(f) : f.clone().cross(bk);
          const q = wc
            .clone()
            .addScaledVector(f, -0.075)
            .addScaledVector(bk, 0.03 + (s > 0 ? 0.03 : 0) - pr);
          q.x += s * 0.022;
          H.pose('flat', 1)
            .pose('open', 0.25)
            .at(V(s * 0.22, -0.36, -0.22).lerp(q, e), f, t);
        }
        a.blood(Math.min(0.8, 0.25 + k * 0.5));
      };
      await wait(3.2);
      UI.fact('While you hold him, the rest of your wave goes on without you.', 7);
      for (const q of sol) if (!q.dead && !q.still && q.st != 'hurt' && r() < 0.55) q.z -= 18;
      await fade(1, 0.8);
      await wait(0.9);
      lose(r.i(24, 40));
      P.look0 = null;
      await fade(0, 0.8);
      await say('f05', { from: pt(-2, 1) });
      a.custom = null;
      a.show('rifle');
    } else {
      G.flags.bert = 'left';
      await say('d02', { from: m });
      P.look0 = null;
      setTimeout2(2.5, () => say('d04', { from: m, async: true, ref: 18 }));
    }
  } finally {
    ST.arms.R.u.uExt.value = ST.arms.L.u.uExt.value = 2.2;
    // if he left in the middle, for the title or another part, that has already begun and must be let alone
    if (token() == tk) {
      P.look0 = null;
      P.rail = null;
      P.want = P.down ? 0.3 : 1.62;
      ST.arms.custom = null;
      ST.arms.show('rifle');
      P.free = true;
      CH.other = false;
      guns.forEach(g => (g.hold = false));
      const hq = G.t + (G.flags.bert == 'left' ? 6 : 1.2);
      every(() => {
        if (G.t < hq) return;
        CH.hush = false;
        return false;
      });
      const t = G.t + 2.2;
      every(() => {
        if (G.t < t) return;
        G.god = false;
        return false;
      });
    }
  }
}
