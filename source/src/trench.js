// chapter 1. what a trench was like to live in
import { ST, F, K, T, fx, X, PR, RD, HD, U } from './stage.js';
import { G, until, wait, every, tween } from './core.js';
import * as PL from './player.js';
import { P } from './player.js';
import * as S from './audio.js';
import { say } from './vo.js';
import * as UI from './ui.js';
import { I } from './input.js';
import { man, walk, near, useAt, fade, fadeBg, look, solid, face, cast, drop, clearCast, climb } from './scene.js';
import * as B from './bits.js';
import { Rat, Flies, rats } from './bits.js';
import { clamp, lerp, damp, ss, rng, TAU } from './util.js';
import * as W from './war.js';
import { level } from './world.js';
const r = rng(71),
  V = (x, y, z) => new T.Vector3(x, y, z);
export const beds = {};
export function bed(n, vol, o = {}) {
  if (beds[n] && !beds[n].end) {
    beds[n].to(vol, o.t || 1.5);
    return beds[n];
  }
  if (vol <= 0) return;
  return (beds[n] = S.play(n, { bus: o.bus || 'amb', vol, loop: true, keep: true, fade: o.t || 1.5, rate: o.rate || 1 }));
}
export function hush(t = 0.8) {
  for (const k in beds) {
    beds[k] && beds[k].stop(t);
    delete beds[k];
  }
}
// if the story jumps, nothing may stay in the hands or hang in the air
let fl = [];
export function tidy() {
  ST.arms.g.remove(...held);
  held.clear();
  for (const f of fl) f.remove();
  fl = [];
}
const held = new Set();
const hold = (...m) => {
  for (const q of m) {
    ST.arms.g.add(q);
    held.add(q);
  }
};
// distant guns you feel more than hear, dust off the walls
const FOOT = 'Trench foot: feet kept cold and wet for days lose their blood supply, and the flesh can die. About 75,000 British soldiers were treated for it, most of them in winter.';
let dripT = 1;
let gunT = 0;
export function rumble(k) {
  return every(dt => {
    gunT -= dt;
    if (gunT <= 0) {
      gunT = r.r(1.1, 4.2) / k;
      const x = P.x + r.s() * 160,
        z = P.z - r.r(180, 420);
      S.play('boomf', { pos: [x, 2, z], vol: 0.5 * k, ref: 60, rate: r.r(0.7, 0.95), rev: 0.8, air: 200 });
      if (r() < 0.35) PL.jolt(0.1 * k);
    }
  });
}
let coughT = 5;
const coughs = () =>
  every(dt => {
    coughT -= dt;
    if (coughT < 0) {
      coughT = r.r(5, 13);
      const c = [...cast].filter(m => !m.dead && Math.hypot(m.x - P.x, m.z - P.z) < 14 && m != G.sgt);
      if (c.length) {
        const m = r.pick(c);
        S.play('cough', { pos: [m.x, m.y + 1.5, m.z], vol: 0.5, ref: 3, var: 0.12, trench: 0.4 });
      }
    }
  });
const step = () => {
  P.onstep = sp => {
    // it sounds the way it looks: water where the water stands over the boards
    const wl = level(P.x, P.z),
      cm = wl - F.foot(P.x, P.z) > -0.025;
    const w = cm ? (r() < 0.68 ? 'wade' : 'wood') : r() < 0.55 ? 'wood' : 'mud';
    S.play(w, { bus: 'self', vol: w == 'wade' ? 0.42 : 0.36, var: 0.1, trench: 0.25 });
    if (w == 'wade' && r() < 0.6) {
      const s = Math.sin(P.yaw),
        c = Math.cos(P.yaw);
      X.splash(P.x - s * 0.4, wl + 0.01, P.z - c * 0.4);
    }
    if (r() < 0.25) S.play('gear', { bus: 'self', vol: 0.13, var: 0.1 });
  };
};
// where the men of the platoon are at dawn
export function people(st) {
  const M = {};
  const add = (n, ...a) => (M[n] = man(...a));
  add('sgt', 'brit/sgt/brodie', -7.85, 35.7, Math.PI * 0.9, 'idle', { tint: [1, 1, 1] });
  G.sgt = M.sgt;
  add('bert', 'brit/b/brodie', -1.55, 7.3, Math.PI * 0.35, 'idle', { tint: [1.02, 1, 0.96] });
  add('wilf', 'brit/wilf/bare', 5.9, -0.36, Math.PI, 'sit', { mud: 0.55, rad: 0.5 });
  add('sl1', 'brit/c/brodie', -2.42, 26.4, -Math.PI / 2, 'slump', { rad: 0.3, shut: true });
  add('sl2', 'brit/d/brodie', -6.05, 14.6, Math.PI / 2, 'sitc', { y: F.floorB(-6.05, 14.6) - 0.05, rad: 0.35 });
  add('com1', 'brit/a/brodie', -8.0, 40.2, -0.6, 'scratch', { rad: 0.4 });
  add('com2', 'brit/a/brodie', -2.38, 22.55, 2.32, 'cough', { rad: 0.3 });
  add('w1', 'brit/a/brodie', 1.7, -0.72, 0, 'stand', { y: F.floorB(1.7, -0.7) + 0.46, rad: 0.4 });
  add('w2', 'brit/c/brodie', 8.35, -0.36, Math.PI, 'sitb', { rad: 0.45 });
  add('t1', 'brit/d/brodie', 10.4, 3.75, 0.2, 'talk', { rad: 0.42 });
  add('t2', 'brit/a/brodie', 11.7, 3.1, 2.7, 'lean', { rad: 0.42, rest: true });
  add('lt', 'brit/off/brodie', 18.15, 0.05, 0.3, 'idle', { mud: 0.18, rad: 0.45 });
  add('b1', 'brit/c/brodie', 14.4, -0.36, Math.PI, 'sitc', { rad: 0.45 });
  add('b2', 'brit/b/brodie', 20.7, -0.36, Math.PI, 'sit', { rad: 0.45 });
  add('b3', 'brit/a/brodie', 22.3, 0.1, 1.2, 'lean', { rad: 0.42, rest: true });
  return M;
}
function shirt(on) {
  const a = ST.arms;
  if (!on) {
    a.g.remove(B.getSeam(), B.getCandle());
    a.custom = null;
    a.show('none');
    ST.lamp.intensity = 0;
    return;
  }
  a.show('bare');
  B.resetLice();
  const s = B.getSeam(),
    c = B.getCandle();
  hold(s, c);
  s.scale.setScalar(1);
  const st = { k: 0, burn: 0, pops: 0 };
  a.custom = (dt, A) => {
    st.k = damp(st.k, st.out ? 0 : 1, 5, dt);
    const br = Math.sin(G.t * 1.6) * 0.002;
    s.position.set(-0.005, -0.085 - 0.25 * (1 - st.k) + br, -0.235);
    s.rotation.set(-0.42, 0.04, 0.03);
    const fx_ = st.burn > 0 ? lerp(-0.15, 0.15, st.burn) : undefined;
    const x = fx_ === undefined ? 0.17 : fx_;
    const pops = B.lice(dt, fx_);
    if (pops) {
      st.pops += pops;
      for (let i = 0; i < Math.min(3, pops); i++) S.play('pop', { bus: 'self', vol: 0.55, var: 0.2, delay: i * 0.05 });
    }
    const p = V(x, 0.006, 0.03)
      .applyEuler(s.rotation)
      .add(s.position);
    c.position.set(p.x + Math.sin(G.t * 7) * 0.001, p.y - 0.045, p.z);
    c.userData.f.material.uniforms.t.value = G.t;
    const wp = c.localToWorld(V(0, 0.05, 0.0));
    ST.lamp.position.copy(wp);
    ST.lamp.intensity = (0.1 + 0.018 * Math.sin(G.t * 23) + 0.012 * Math.sin(G.t * 41)) * st.k;
    c.updateMatrix();
    A.R.on('candle', c.matrix);
    A.L.pose('pinch', 1).at(V(-0.145, s.position.y - 0.055, -0.175), V(0.1, 0.42, -0.85), V(0.8, 0.45, 0.2));
  };
  return st;
}
async function shake() {
  const a = ST.arms,
    J = B.getJack();
  a.show('bare');
  a.L.vis = false;
  let k = 0,
    g = 0;
  const M = new T.Matrix4(),
    x0 = P.x,
    z0 = P.z;
  a.custom = (dt, A) => A.R.reach('clasp', M.copy(ST.cam.matrixWorld).invert().multiply(J.m.matrix), ss(0, 1, k), g);
  try {
    // a step to the side, so that he stands in front of the hand
    await tween(0.75, x => {
      k = x;
      P.x = lerp(x0, -1.74, x);
      P.z = lerp(z0, 7.16, x);
    });
    S.play('cloth', { bus: 'self', vol: 0.4 });
    await tween(0.22, x => (g = x));
    const y0 = J.m.matrix.elements[13];
    await tween(
      0.9,
      x => {
        J.m.matrix.elements[13] = y0 + Math.sin(x * Math.PI * 4) * 0.018;
        J.m.matrixWorldNeedsUpdate = true;
      },
      x => x,
    );
    J.m.matrix.elements[13] = y0;
    J.m.matrixWorldNeedsUpdate = true;
    await tween(0.18, x => (g = 1 - x));
    await tween(0.6, x => (k = 1 - x));
  } finally {
    a.custom = null;
    a.show('none');
  }
}
async function drink() {
  const a = ST.arms,
    m = B.getMug();
  a.show('bare');
  a.L.vis = false;
  hold(m);
  let k = 0,
    t = 0,
    lv = 1,
    st = 0;
  m.userData.tea.visible = true;
  a.custom = (dt, A) => {
    const e = ss(0, 1, k),
      q = ss(0, 1, t);
    m.position.set(lerp(0.1, 0.012, q), lerp(-0.34, lerp(-0.135, -0.052, q), e), lerp(-0.27, -0.115, q));
    m.rotation.set(lerp(0, 0.95, q), -0.5, lerp(0, 0, q));
    m.userData.tea.position.y = 0.066 * lv;
    st -= dt;
    if (st < 0 && q < 0.5) {
      st = 0.16;
      const w = m.localToWorld(V(0, 0.09, 0));
      B.steam(w.x, w.y, w.z);
    }
    m.updateMatrix();
    A.R.on('mug', m.matrix);
  };
  try {
    await tween(0.8, x => (k = x));
    await wait(0.3);
    await tween(0.7, x => (t = x));
    S.play('wade', { bus: 'self', vol: 0.16, rate: 1.9 });
    await wait(0.5);
    await tween(0.7, x => {
      lv = 1 - x * 0.55;
    });
    await tween(0.6, x => (t = 1 - x));
    await wait(0.35);
  } finally {
  }
  return async () => {
    await tween(0.5, x => (k = 1 - x));
    a.custom = null;
    a.g.remove(m);
    a.show('none');
  };
}
export { shirt, shake, drink };
export async function run() {
  const ch = G.flags;
  UI.clear();
  W.reset();
  clearCast();
  for (const q of [...rats]) q.remove();
  ST.light('dawn');
  U.uFogD.value = 0.0085;
  fx.exp = 1.7;
  fx.sat = 0.92;
  fx.dark = 1;
  G.floor = 0;
  tidy();
  const M = people();
  B.wear(M.wilf);
  const J = B.getJack();
  {
    const y = F.floorB(-2, 7) + 1.24;
    J.at(V(-2.6, y + 0.05, 6.9), V(0.95, -0.24, 0.12), V(0.05, 0.95, -0.2));
    J.vis = true;
  }
  fl.push(
    new Flies(-11.4, F.floorB(-11.4, 18) + 0.9, 18, 40, 0.55),
    new Flies(-8.2, F.floorB(-8, 16) + 1.2, 16, 16, 0.7),
    new Flies(-2.5, F.floorB(-2, 7) + 1.3, 6.9, 12, 0.22),
  );
  every(() => {
    for (const f of fl) if (Math.hypot(f.c[0] - P.x, f.c[2] - P.z) < 16) f.upd();
  });
  const stopR = rumble(0.8),
    stopC = coughs();
  step();
  bed('drum', 0.95);
  bed('wind', 0.75);
  bed('flies', 0.0);
  bed('lark', 0.07, { t: 3 });
  const drips = every(dt => {
    dripT -= dt;
    if (dripT > 0) return;
    dripT = r.r(0.15, 1.3);
    const a = r() * 6.28,
      d = r.r(0.6, 4);
    S.play('drip', { pos: [P.x + Math.cos(a) * d, P.y + r.r(0.1, 1), P.z + Math.sin(a) * d], vol: r.r(0.35, 1), ref: 1.4, var: 0.25, trench: 0.8, rev: 0 });
  });
  S.space(true);
  const flv = every(() => {
    const d = Math.min(Math.hypot(P.x + 11, P.z - 17.5), Math.hypot(P.x + 2.6, P.z - 6.9) * 1.9);
    bed('flies', 0.3 * clamp(1.25 - d / 8), { t: 0.3 });
  });
  // the funk hole
  PL.place(-7.02, 37, Math.PI / 2);
  P.world = 'trench';
  P.free = false;
  P.look = true;
  P.fear = 0;
  P.arms = ST.arms;
  ST.arms.show('none');
  P.pitch = -0.12;
  const fy = F.floorB(-7.4, 37);
  P.yaw = 0.24;
  P.pitch = -0.34;
  P.rail = {
    t: 0,
    d: 1e9,
    f: () => {
      P.x = -7.18;
      P.z = 38.3;
      P.y = fy;
      P.eye = 0.78;
      P.want = 0.78;
      P.pitch = clamp(P.pitch, -0.6, 0.5);
      P.yaw = clamp(P.yaw, -0.25, 1.3);
    },
  };
  const lap = lapSheet(-7.18, fy, 38.3);
  const rat = new Rat(
    [
      [-7.21, 37.99],
      [-7.62, 38.25],
      [-7.9, 38.9],
      [-7.7, 41.5],
    ],
    { y0: fy + 0.55, go: false, sc: 1.7 },
  );
  rat.yaw = 1.2;
  rat.g.rotation.y = rat.yaw;
  M.sgt.x = -7.62;
  M.sgt.z = 36.75;
  face(M.sgt, -7.2, 38.2);
  await wait(0.5);
  fadeBg(0, 2.4);
  S.play('rat', { bus: 'self', vol: 0.55, trench: 0.5 });
  S.play('scurry', { bus: 'self', vol: 0.3, trench: 0.3 });
  await wait(1.1);
  S.play('rat', { bus: 'self', vol: 0.6, trench: 0.5 });
  await wait(0.9);
  S.play('rat', { bus: 'self', vol: 0.55, rate: 0.9 });
  M.sgt.play('talk', 0.4);
  await say('s01', { from: M.sgt });
  rat.go = true;
  S.play('scurry', { bus: 'self', vol: 0.5 });
  S.play('rat', { bus: 'self', vol: 0.7, trench: 0.5 });
  every(() => {
    if (rat.i >= 1) rat.y0 = lerp(rat.y0, fy + 0.08, 0.08);
    if (rat.gone) {
      rat.remove();
      return false;
    }
  });
  await say('s02', { from: M.sgt });
  UI.fact('True. Soldiers wrote home about rats the size of cats. The rats ate the dead.', 8);
  // up
  P.rail = null;
  tween(0.9, k => {
    lap.scale.y = 1 - k * 0.86;
    lap.position.y = fy * (k * 0.86) + 0.03 * k;
  })
    .then(() => {})
    .catch(() => {});
  await PL.goRail(1.3, k => {
    const e = k * k * (3 - 2 * k);
    P.x = lerp(-7.18, -7.45, e);
    P.z = lerp(38.3, 38.0, e);
    P.y = fy;
    P.eye = lerp(0.78, 1.62, e);
    P.want = 1.62;
  });
  P.y = F.foot(P.x, P.z);
  S.play('gear', { bus: 'self', vol: 0.3 });
  P.free = true;
  let gate = (x, z) => z < 41 && z > M.sgt.z - 0.2;
  P.block = (a, b) => solid(gate)(a, b);
  await say('s03', { from: M.sgt });
  UI.hint(
    [
      ['W A S D', 'walk'],
      ['Mouse', 'look'],
      ['← →', 'turn without a mouse'],
    ],
    10,
  );
  // along the communication trench
  const ratl = [
    new Rat(
      [
        [-7.95, 33.8],
        [-6.9, 34.7],
        [-5.2, 33.0],
        [-3.3, 31.5],
        [-2.6, 29.0],
        [-2.55, 25.0],
      ],
      { wait: 2, sp: 2.1 },
    ),
    new Rat(
      [
        [-6.2, 20.6],
        [-7.05, 18.2],
        [-7.0, 16.4],
        [-9.0, 16.3],
        [-11.0, 17.4],
      ],
      { loop: true, wait: 3 },
    ),
    new Rat(
      [
        [-1.5, 10.4],
        [-1.5, 5.2],
        [-3.2, 3.8],
        [-4, 3.9],
      ],
      { loop: true, wait: 1 },
    ),
  ];
  const w1 = walk(
    M.sgt,
    [
      [-7.5, 34.8],
      [-2.2, 30.0],
      [-2, 27.8],
      [-2, 24.6],
    ],
    { lead: 4.5, speed: 1.25, rate: 1.2 },
  );
  await wait(1.0);
  await say('s04', { from: M.sgt });
  let talk1 = null,
    talk2 = null;
  every(() => {
    if (!near(M.com2.x, M.com2.z, 1.9)) return;
    M.com2.watch = true;
    M.com2.play('talkc', 0.4);
    talk1 = say('s25', { from: M.com2 }).then(() => {
      M.com2.watch = false;
      M.com2.play('cough', 0.6);
    });
    // the story itself must still hear that it was cut, or it goes on talking in the next part
    talk1.catch(() => {});
    return false;
  });
  await w1;
  await walk(
    M.sgt,
    [
      [-2, 23.6],
      [-6.4, 19.2],
      [-6.4, 17.6],
    ],
    { lead: 4, speed: 1.25, rate: 1.2 },
  );
  M.sgt.watch = true;
  await until(() => near(-6.5, 18, 3.2));
  if (talk1) await talk1;
  M.sgt.play('talkb', 0.3);
  await say('s05', { from: M.sgt });
  every(() => {
    if (!near(M.sl2.x, M.sl2.z, 1.8)) return;
    talk2 = say('s22', { from: M.sl2 });
    talk2.catch(() => {});
    return false;
  });
  await walk(
    M.sgt,
    [
      [-6.5, 14.4],
      [-6.4, 13.1],
      [-2.2, 9.2],
      [-2, 5.0],
      [-1.7, 3.6],
    ],
    { lead: 4.6, speed: 1.25, rate: 1.2 },
  );
  M.sgt.watch = true;
  // nobody goes on past Jack yet, but a man close on the sergeant's heels may already be past him
  gate = (x, z) => z > 4.6 || z > P.z - 1e-3;
  await until(() => near(-2, 7.2, 2.2) || P.z < 5.4);
  if (talk2) await talk2;
  M.bert.watch = true;
  // Jack
  say('s06', { from: M.bert, async: true });
  P.look0 = [-2.5, F.floorB(-2, 7) + 1.2, 6.95, 2.2];
  await wait(1.6);
  P.look0 = null;
  M.bert.play('talkc', 0.3);
  await say('s07', { from: M.bert });
  // the way on is closed here, so the question must show wherever he has stopped
  await useAt(-2.3, 7, 3.4, 'Shake his hand', { max: 25 });
  if (near(-2.3, 7, 3.5)) {
    P.free = false;
    P.look0 = [-2.6, F.floorB(-2, 7) + 1.2, 6.95, 5];
    try {
      if (near(-2.3, 7, 1.5)) await wait(0.3);
      else {
        const x0 = P.x,
          z0 = P.z;
        await PL.goRail(1, k => {
          const e = k * k * (3 - 2 * k);
          P.x = lerp(x0, -1.95, e);
          P.z = lerp(z0, 7.35, e);
          P.y = F.foot(P.x, P.z);
        });
      }
      await shake();
    } finally {
      P.look0 = null;
      P.free = true;
    }
  }
  UI.fact("True. On the Somme a dead man's hand stuck out of a trench wall, and the living shook it as they went by.", 8);
  // the fire trench
  M.bert.watch = false;
  gate = (x, z) => x < 9.4 && (z < 6 ? x > -9.5 : x > -3);
  walk(
    M.sgt,
    [
      [-0.3, 3.4],
      [0, 0.6],
      [1.2, 0.35],
      [7.4, 0.38],
      [8.9, 0.9],
      [9.0, 3.0],
    ],
    { lead: 9, speed: 1.3, rate: 1.25 },
  )
    .then(() => {
      M.sgt.watch = true;
      M.sgt.play('idle', 0.3);
    })
    .catch(() => {});
  await walk(
    M.bert,
    [
      [-2, 4.2],
      [-1.6, 3.45],
      [-0.2, 3.3],
      [0, 0.7],
      [1.2, 0.3],
      [3.3, 0.46], // to one side, so that he does not block the way on
    ],
    { clip: 'walk', speed: 1.45, rate: 1.35 },
  );
  M.bert.play('idle', 0.3);
  M.bert.watch = true;
  // (or he has run on past Bert, and would wait there for ever)
  await until(() => near(3.3, 0.3, 2.3) || (P.x > 3 && P.z < 4.2));
  // lice
  const st = shirt(true);
  P.free = false;
  S.play('cloth', { bus: 'self', vol: 0.6 });
  try {
    await say('s08', { from: M.bert });
    UI.ask('E', 'Hold to burn the lice');
    await until(() => {
      if (I.use || I.hit.use || (st.burn > 0 && st.burn < 0.03)) st.burn = Math.min(1, st.burn + G.dt / 3.4);
      return st.burn >= 1;
    }, 30);
    UI.ask(null);
    await wait(0.6);
    UI.fact(`You killed ${Math.max(st.pops, 40)} lice. By tomorrow the eggs in the seams will hatch and they will all be back.`, 8);
    st.out = true;
    await wait(0.7);
  } finally {
    shirt(false);
    P.free = true;
    UI.ask(null);
  }
  // Wilf
  M.wilf.lid0 = 0.1;
  await until(() => near(5.7, 0.3, 2.1) || (P.x > 7.6 && P.z < 4.2));
  P.free = false;
  PL.stance(false);
  const fl0 = ST.lamp;
  try {
    fl0.color.setRGB(0.92, 0.95, 1);
    fl0.position.set(6.5, F.floorB(6.5, 0.4) + 1.35, 0.62);
    tween(1.2, k => {
      fl0.intensity = k * 0.42;
    });
    P.look0 = [5.96, F.floorB(5.8, 0) + 0.13, 0.02, 3];
    {
      const x0 = P.x,
        z0 = P.z,
        e0 = P.eye;
      await PL.goRail(2.0, k => {
        const e = k * k * (3 - 2 * k);
        P.x = lerp(x0, 6.62, e);
        P.z = lerp(z0, 0.56, ss(0, 0.35, k));
        P.y = F.foot(P.x, P.z);
        P.eye = lerp(e0, 0.92, ss(0.45, 1, k));
        P.want = P.eye;
      });
      P.rail = {
        t: 0,
        d: 1e9,
        f: () => {
          P.eye = 0.92;
          P.want = 0.92;
        },
      };
    }
    say('s09', { from: M.wilf, async: true });
    await wait(3.4);
    P.look0 = [5.95, F.floorB(5.8, 0) + 1.12, -0.3, 2.2];
    await wait(1.6); // he finishes one sentence before the next
    await say('s10', { from: M.wilf });
    await say('s11', { from: M.wilf });
  } finally {
    fl0.intensity = 0;
    fl0.color.set(0xffb060);
    P.look0 = null;
    P.rail = null;
    P.want = 1.62;
    P.free = true;
  }
  const c = await UI.choose('Wilf is sixteen. Do you tell the sergeant about his foot?', 'Tell the sergeant.', 'Keep his secret.');
  ch.told = c == 1;
  if (c == 1) {
    M.sgt.watch = false;
    await walk(
      M.sgt,
      [
        [8.8, 0.8],
        [6.9, 0.45],
      ],
      { speed: 1.4, rate: 1.3 },
    );
    face(M.sgt, 5.9, -0.3);
    M.sgt.play('talk', 0.3);
    await say('s12a', { from: M.sgt });
    say('s13a', { from: M.wilf, async: true });
    await wait(1.2);
    const b1 = man('brit/d/brodie', 0.4, 1.2, 0, 'walk');
    await walk(
      b1,
      [
        [1.2, 0.35],
        [5.0, 0.35],
      ],
      { speed: 1.6, rate: 1.5 },
    );
    M.wilf.kind = 'brit/wilf/bare';
    M.wilf.play('walkhurt', 0.4);
    walk(
      b1,
      [
        [1.2, 0.35],
        [0, 0.8],
        [0, 3.4],
        [-3, 3.4],
        [-8, 3.4],
      ],
      { speed: 0.85, rate: 0.85 },
    )
      .then(() => drop(b1))
      .catch(() => {});
    M.wilf.y = F.floorB(5, 0.3);
    walk(
      M.wilf,
      [
        [5, 0.3],
        [1.2, 0.35],
        [0, 0.8],
        [0, 3.4],
        [-3, 3.4],
        [-7, 3.4],
      ],
      { clip: 'walkhurt', speed: 0.85, rate: 1.15 },
    )
      .then(() => {
        drop(M.wilf);
      })
      .catch(() => {});
    UI.fact(FOOT, 9);
  } else {
    await say('s12b', { from: M.wilf });
    UI.fact(FOOT, 9);
  }
  // tea
  gate = (x, z) => x < 9.4 && (z < 6 ? x > -9.5 : x > -3);
  if (!near(7.2, 0.3, 2.4)) {
    M.bert.watch = false;
    walk(
      M.bert,
      [
        [4.6, 0.42],
        [6.9, 0.42],
      ],
      { speed: 1.3, rate: 1.2 },
    )
      .then(() => {
        M.bert.watch = true;
      })
      .catch(() => {});
  } else M.bert.watch = true;
  await until(() => near(6.9, 0.4, 2.2), 20);
  await say('s14', { from: M.bert });
  await useAt(P.x, P.z, 9, 'Drink your tea', { max: 20 });
  P.free = false;
  const done = await drink();
  P.free = true;
  // the shell
  const sx = 11.0,
    sz = 3.4;
  let dn = false;
  const ty = F.floorB(sx, sz);
  W.shells.length = 0;
  S.play('whistle2', { pos: [sx, 4, sz], vol: 0.9, ref: 16, keep: true });
  say('s15', { from: M.sgt, async: true });
  await done();
  UI.ask('SPACE', 'Get down!');
  P.look0 = [sx, ty + 1, sz, 1.2];
  const T1 = G.t + 1.55;
  await until(() => {
    if (I.hit.down || P.down) dn = true;
    return G.t >= T1;
  });
  P.look0 = null;
  UI.ask(null);
  X.boom(sx, ty + 0.4, sz, 0.85);
  S.play('boomn', { pos: [sx, 1, sz], vol: 1.1, ref: 12, keep: true });
  S.play('debris', { pos: [sx, 1, sz], vol: 0.9, ref: 9, delay: 0.5 });
  PL.jolt(dn ? 1.0 : 1.5);
  S.muffle(1);
  S.tone(true, 0.05);
  fx.flash = 0.5;
  fx.lens = dn ? 0.45 : 0.8;
  for (const n of ['t1', 't2']) {
    const m = M[n];
    W.kill(Object.assign(m, { spd: 0, low: false, top: 1.7 }), { blast: [sx + r.s() * 0.3, ty, sz + 0.2, 8], snd: false });
    cast.delete(m);
  }
  G.men = 803;
  for (let i = 0; i < 14; i++) X.smoke(r.r(6, 14), F.floorB(8, 1) + r.r(0.4, 1.6), r.r(-0.5, 4), r.r(1.6, 2.8), { c: X.earth, a: 0.55, life: r.r(4, 8) });
  if (!dn) {
    PL.stance(true);
    fx.hurt = 0.5;
    P.pitch = -0.4;
  }
  M.wilf.play && !M.wilf.dead && !ch.told && M.wilf.play('crouch', 0.2);
  M.bert.watch = false;
  M.bert.play('crouch', 0.2);
  M.sgt.play('crouch', 0.2);
  M.w1.play('crouch', 0.2);
  M.w2.play('crouch', 0.2);
  await wait(2.4);
  S.muffle(0.45);
  S.tone(false);
  fx.hurt = 0;
  await wait(0.9);
  S.muffle(0);
  S.play('moan', { pos: [sx, ty + 0.5, sz], vol: 0.8, ref: 5 });
  const sb = man('brit/a/brodie', 13.6, 3.2, Math.PI / 2, 'crouch');
  say('s16', { from: sb, async: true });
  await wait(1.6);
  M.sgt.play('talk', 0.4);
  M.sgt.watch = true;
  await say('s17', { from: M.sgt });
  M.bert.play('idle', 0.5);
  M.w1.play('stand', 0.5);
  M.w2.play('sitb', 0.5);
  if (!ch.told) M.wilf.play('sit', 0.5);
  if (P.down) {
    UI.hint([['SPACE', 'get down or get up']], 6);
  }
  // past the dead to the officer
  gate = (x, z) => x < 22.2 && x > -9.5;
  M.sgt.watch = false;
  {
    let t0 = 0;
    every(() => {
      if (!t0 && near(sx, sz, 2.6)) {
        t0 = G.t;
        P.look0 = [sx, ty + 0.15, sz, 1.6];
      }
      if (t0 && G.t - t0 > 1.7) {
        P.look0 = null;
        return false;
      }
    });
  }
  fl.push(new Flies(11, ty + 0.5, 3.4, 14, 0.4));
  await walk(
    M.sgt,
    [
      [9.05, 1.6],
      [9.4, 3.3],
      [12.7, 3.4],
      [13, 1.2],
      [14.2, 0.42],
      [16.4, 0.42],
    ],
    { lead: 5.5, speed: 1.3, rate: 1.25 },
  );
  M.sgt.watch = true;
  walk(
    M.bert,
    [
      [8.7, 0.6],
      [9.1, 3.2],
      [12.7, 3.4],
      [13, 1.2],
      [14.6, 0.45],
      [15.6, 0.5],
    ],
    { speed: 1.35, rate: 1.3 },
  )
    .then(() => {
      M.bert.watch = true;
    })
    .catch(() => {});
  await until(() => near(17.6, 0.2, 2.6) || P.x > 17.6);
  M.lt.watch = true;
  M.lt.play('talkb', 0.3);
  await say('s18', { from: M.lt });
  const p = await UI.choose("How do you look at no man's land?", 'Use the periscope.', 'Put your head up and look.');
  if (p == 2) {
    await sniper(M);
    ch.sniped = true;
  }
  await periscope(M);
  drips();
  stopR();
  flv();
  for (const q of [...ratl]) q.remove();
  P.onstep = null;
  return M;
}
// your own knees under a groundsheet
function lapSheet(x, y, z) {
  const old = ST.S.getObjectByName('lap');
  if (old) ST.S.remove(old);
  const nx = 26,
    nz = 34,
    p = [],
    u = [],
    l = [],
    ix = [];
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const a = (i / nx - 0.5) * 2,
        t = j / nz,
        Z = 0.1 - t * 1.12;
      const kn = Math.exp(-(((t - 0.4) / 0.2) ** 2)),
        leg = Math.exp(-(((Math.abs(a) - 0.36) / 0.27) ** 2));
      const kn2 = Math.exp(-(((t - 0.46) / 0.235) ** 2)),
        mid = 1 - 0.16 * Math.exp(-((a / 0.24) ** 2)),
        sh = ss(1, 0.62, Math.abs(a));
      let h =
        (lerp(0.5, 0.27, ss(0, 0.24, t)) * (1 - ss(0.3, 0.62, t)) + kn2 * 0.405 * mid + (t > 0.55 ? lerp(0, 0.13, ss(0.55, 0.8, t)) * mid : 0)) * Math.pow(sh, 0.6) +
        0.011 * Math.sin(a * 8 + t * 13) +
        0.007 * Math.sin(a * 19 - t * 27);
      if (t > 0.62) h = Math.max(h * lerp(1, 0.55, ss(0.62, 1, t)), 0.05);
      p.push(x + a * 0.34, y + Math.max(0.03, h), z + Z);
      u.push(a * 0.55, t * 1.6);
      l.push(7, 0.62 + 0.3 * kn, 0.72);
    }
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const q = j * (nx + 1) + i;
      ix.push(q, q + 1, q + nx + 1, q + 1, q + nx + 2, q + nx + 1);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
  g.setAttribute('lay', new T.Float32BufferAttribute(l, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  const m = new T.Mesh(g, ST.bm);
  m.name = 'lap';
  m.castShadow = m.receiveShadow = true;
  ST.S.add(m);
  return m;
}
async function periscope(M) {
  P.free = false;
  P.look = false;
  const c = ST.cam,
    ofov = c.fov;
  await fade(1, 0.35);
  const y = F.ground(17.9, -1.4) + 0.75;
  const by = Math.atan2(F.ground(17.9, -152) + 0.55 - y, 150.4);
  let a = 0.1,
    b = by;
  P.rail = { t: 0, d: 1e9, f: () => {} };
  fx.scope = 1;
  const oe = fx.exp;
  fx.exp = 1.12;
  c.fov = 11;
  c.updateProjectionMatrix();
  const wk = ST.wi.mat.uniforms.k,
    fd = U.uFogD.value;
  wk.value = 2.6;
  U.uFogD.value = 0.003;
  const s = every(dt => {
    a = clamp(a + I.lx * 0.18 + Math.sin(G.t * 0.23) * 0.0004, -0.32, 0.36);
    b = clamp(b + I.ly * 0.12, by - 0.05, by + 0.03);
    c.position.set(17.9, y, -1.6);
    c.rotation.set(b + Math.sin(G.t * 1.1) * 0.0008, a + Math.cos(G.t * 0.8) * 0.0008, 0, 'YXZ');
    c.updateMatrixWorld();
  });
  P.scopeOn = true;
  fadeBg(0, 0.35);
  try {
    UI.fact('A periscope is two mirrors in a box. You can look over the top without showing your head to the sniper.', 9);
    UI.hint([['Mouse', 'look around']], 4);
    await wait(1.0);
    await say('s19', { from: { x: 18.6, z: -0.4, y: P.y, low: false } });
    await tween(1.2, k => {
      a = lerp(a, 0.052, k * 0.2);
      b = lerp(b, by + 0.0005, k * 0.2);
      c.fov = lerp(11, 5.4, k);
      c.updateProjectionMatrix();
    });
    await wait(0.8);
    await say('s20', { from: { x: 16.9, z: -0.4, y: P.y } });
    await wait(0.6);
    await say('s21', { from: { x: 18.6, z: -0.4, y: P.y } });
    await wait(0.8);
    await fade(1, 0.35);
  } finally {
    s();
    wk.value = 1;
    U.uFogD.value = fd;
    fx.scope = 0;
    fx.exp = oe;
    c.fov = ofov;
    c.updateProjectionMatrix();
    P.rail = null;
    P.look = true;
    P.scopeOn = false;
  }
  // still dark: zero hour opens the picture again. he must stand where he is let move there
  PL.place(17.9, 0.45, 0);
  P.free = true;
}
async function sniper(M) {
  P.free = false;
  PL.stance(false);
  P.yaw = ((((P.yaw + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
  const y = F.foot(17, 0.2);
  const x0 = P.x,
    z0 = P.z,
    e0 = P.eye;
  M.bert.watch = true;
  await PL.goRail(1.5, k => {
    const e = k * k * (3 - 2 * k);
    P.x = lerp(x0, 17.0, e);
    P.z = lerp(z0, -0.74, e);
    P.y = lerp(y, y + 0.46, e);
    P.eye = lerp(e0, 2.48, ss(0.35, 1, e));
    P.want = P.eye;
    P.pitch = lerp(P.pitch, 0, 0.08);
    P.yaw = lerp(P.yaw, 0, 0.08);
  });
  const T2 = G.t + 1.6;
  P.rail = {
    t: 0,
    d: 1e9,
    f: () => {
      P.x = 17;
      P.z = -0.74;
      P.y = y + 0.46;
      P.eye = 2.48;
      P.yaw = lerp(P.yaw, clamp(P.yaw, -0.5, 0.5), 0.2);
    },
  };
  await until(() => G.t > T2);
  S.play('crack3', { bus: 'self', vol: 1.2 });
  S.play('hit', { bus: 'self', vol: 1 });
  S.play('riflef', { vol: 0.7, delay: 0.42, rev: 1 });
  fx.flash = 0.6;
  fx.blood = 1;
  fx.hurt = 1;
  PL.jolt(1.2);
  X.blood(17, P.y + 2.4, -0.6, 0, 1, 1.2);
  S.muffle(1);
  await PL.goRail(0.85, k => {
    const e = k * k;
    P.x = 17;
    P.z = lerp(-0.74, 0.35, e);
    P.y = lerp(y + 0.46, F.floorB(17, 0.3), e);
    P.eye = lerp(2.48, 0.22, e);
    P.pitch = lerp(0, 0.9, e);
    P.roll = lerp(0, 0.8, e);
  });
  S.play('fall', { bus: 'self', vol: 0.9 });
  P.rail = {
    t: 0,
    d: 1e9,
    f: () => {
      P.eye = 0.22;
      P.pitch = 0.9;
      P.roll = 0.8;
    },
  };
  await wait(1.5);
  await fade(1, 1);
  const { death, intro } = await import('./death.js');
  await death({ why: 'sniper', stay: true });
  intro(4).catch(() => {});
  await wait(1.6);
  PL.place(16.9, 0.35, 0.4);
  P.fear = 0.3;
  fx.blood = 0;
  fx.hurt = 0;
  S.muffle(0);
  P.free = false;
  UI.fact('You are the next man now. That is what the periscope is for: looking without showing your head.', 9);
  fadeBg(0, 1);
  await wait(0.8);
}
