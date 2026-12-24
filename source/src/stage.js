// loads and builds the whole place once, then draws it
import * as T from 'three';
import * as F from './field.js';
import * as W from './world.js';
import * as G3 from './gfx.js';
import * as K from './crowd.js';
import { Post, fx } from './post.js';
import * as WR from './wire.js';
import * as PR from './props.js';
import * as TH from './things.js';
import * as X from './parts.js';
import * as RD from './ragdoll.js';
import * as HD from './hands.js';
import * as LT from './litter.js';
import * as HP from './heap.js';
import { mgModel } from './war.js';
import { clamp, damp, rng, noise } from './util.js';
const U = G3.U;
export const ST = { q: null, wi: null, fine: [], k: 1 };
export const QS = {
  // far: how much of the usual distance small things are drawn to. an: how sharp the ground stays when seen flat
  low: { px: 0.62, msaa: 0, sh: 1024, shEvery: 3, phalf: true, crowd: 0.5, ao: false, far: 0.55, an: 2 },
  mid: { px: 0.8, msaa: 2, sh: 1536, shEvery: 2, phalf: true, crowd: 0.7, ao: true, far: 1, an: 4 },
  high: { px: 1, msaa: 4, sh: 2048, shEvery: 1, phalf: true, crowd: 1, ao: true, far: 1, an: 8 },
};
// a computer with 4 GB or less gets surfaces of half the size: a quarter of the memory
const TS = (navigator.deviceMemory || 8) <= 4 ? 512 : 1024;
export async function boot(cv, tick, qual = 'high') {
  const N = 15;
  let n = 0;
  const up = async () => {
    n++;
    tick && tick(n / N);
    await new Promise(r => setTimeout(r, 0));
  };
  const R = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance', stencil: false, preserveDrawingBuffer: !!ST.keep });
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFShadowMap;
  R.shadowMap.autoUpdate = false;
  R.outputColorSpace = T.LinearSRGBColorSpace;
  R.setPixelRatio(1);
  ST.R = R;
  F.build();
  await up();
  const env = ['soil', 'mud', 'chalk', 'grass', 'wall', 'planks', 'iron', 'sack', 'bark'];
  const seen = {};
  const big = n => (seen[n] = seen[n] || one(n));
  const one = async n => {
    const i = await G3.img('tex/' + n + '.webp');
    if (i.width == TS) return i;
    const q = await createImageBitmap(i, { resizeWidth: TS, resizeHeight: TS, premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    q.A = i.A;
    return q;
  };
  const sl = ['brit_body', 'ger_body', 'kit', 'h_wilf', 'h_sgt', 'h_off', 'h_a', 'h_b', 'h_c', 'h_d', 'h_ger1', 'h_ger2'];
  const P1 = Promise.all(env.map(big)),
    P2 = Promise.all(env.map(n => big(n + '_n'))),
    P3 = Promise.all(sl.map(n => big('s_' + n))),
    P4 = Promise.all(sl.map(n => big('s_' + n + '_n'))),
    P5 = Promise.all([G3.bytes('data/soldier.bin'), fetch('data/soldier.json').then(r => r.json())]),
    P6 = PR.load([
      'street_rat',
      'stick_grenade',
      'dead_tree_trunk',
      'tree_stump_01',
      'tree_stump_02',
      'wooden_crate_01',
      'wooden_crate_02',
      'wooden_bucket_01',
      'rusted_spade_01',
      'Lantern_01',
      'pot_enamel_01',
      'dry_branches_medium_01',
    ]),
    P7 = HD.load(),
    P8 = Promise.all([G3.img('tex/smoke.webp'), G3.img('tex/puff.webp')]);
  U.uMap.value = G3.smokeMap();
  U.envC.value = G3.texArray(R, await P1, true);
  await up();
  U.envN.value = G3.texArray(R, await P2, false);
  await up();
  U.manC.value = G3.texArray(R, await P3, true);
  await up();
  U.manN.value = G3.texArray(R, await P4, false);
  await up();
  const [bin, js] = await P5;
  await up();
  const S = new T.Scene();
  ST.S = S;
  S.add(G3.skyMesh());
  S.add(W.ground());
  await up();
  const bm = G3.builtMat(false),
    im = G3.builtMat(true);
  ST.bm = bm;
  ST.im = im;
  for (const k of ['B', 'G']) {
    const t = W.trench(k);
    S.add(W.cells(t.bl, bm));
    S.add(W.cells(t.we, bm, 14, new T.Group(), false));
    const fg = W.cells(t.fine, bm);
    S.add(fg);
    ST.fine.push(...fg.children);
    const hm = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: T.DoubleSide });
    hm.shadowSide = T.DoubleSide;
    const sm = new T.Mesh(t.sh.geo(), hm);
    sm.castShadow = true;
    // it only throws a shadow, so the picture itself need not go through its triangles
    const sg = sm.geometry;
    sg.setDrawRange(0, 0);
    sm.onBeforeShadow = () => sg.setDrawRange(0, Infinity);
    sm.onAfterShadow = () => sg.setDrawRange(0, 0);
    S.add(sm);
    S.add(W.bags(t.bagI, im));
    await up();
  }
  S.userData.im = im;
  await P6;
  await up();
  PR.place(S, W.Bld, bm);
  PR.clods(S, im);
  {
    const bl = new W.Bld();
    for (const [x, yaw] of [
      [27, Math.PI],
      [-18, Math.PI],
      [58, Math.PI],
    ])
      mgModel(bl, x, F.ground(x, F.ZG + 1.6) + 0.34, F.ZG + 1.45, yaw);
    const m = new T.Mesh(bl.geo(), bm);
    m.castShadow = m.receiveShadow = true;
    S.add(m);
  }
  ST.wi = WR.build(S, W.Bld, bm);
  await up();
  K.init(bin, js);
  K.build(S);
  RD.init();
  RD.rifles(S, K.kitMat(true), K.kitGeo('rifle0'), K.kitGeo('rifle1'));
  TH.arms(S, K);
  LT.build(S, W.Bld, bm);
  await up();
  const sun = new T.DirectionalLight(0xffffff, 5.2);
  sun.castShadow = true;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  S.add(sun, sun.target);
  ST.sun = sun;
  ST.pm = new T.PMREMGenerator(R);
  ST.es = new T.Scene();
  ST.es.add(G3.skyMesh(true, PIT));
  light();
  const cam = new T.PerspectiveCamera(62, 1, 0.05, 1600);
  ST.cam = cam;
  S.add(cam);
  await P7;
  ST.arms = new HD.Arms(cam);
  const lamp = new T.PointLight(0xffb060, 0, 4, 1.6);
  S.add(lamp);
  ST.lamp = lamp;
  ST.pt = G3.smokeSheet(R, ...(await P8));
  ST.lens = lens();
  quality(qual, true);
  await up();
  return ST;
}
// dirt on the eyes: blots of mud, drawn once
function lens() {
  const W1 = 640,
    H1 = 360,
    r = rng(4),
    im = { data: new Uint8Array(W1 * H1 * 4) },
    M = new Float32Array(W1 * H1),
    K1 = new Float32Array(W1 * H1);
  const nz = (x, y) => noise(x, y);
  for (let i = 0; i < 78; i++) {
    const a = r() * 6.28,
      d = 0.3 + 0.75 * Math.sqrt(r()),
      cx = W1 / 2 + Math.cos(a) * d * W1 * 0.52,
      cy = H1 / 2 + Math.sin(a) * d * H1 * 0.56,
      R = 1.2 + Math.pow(r(), 5) * 30,
      st = 1 + r() * 1.1,
      k = 0.25 + r() * 0.75,
      s0 = r() * 90,
      ca = Math.cos(a),
      sa = Math.sin(a);
    const x0 = Math.max(0, Math.floor(cx - R * 3)),
      x1 = Math.min(W1 - 1, Math.ceil(cx + R * 3)),
      y0 = Math.max(0, Math.floor(cy - R * 3)),
      y1 = Math.min(H1 - 1, Math.ceil(cy + R * 3));
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx,
          dy = y - cy,
          u = (dx * ca + dy * sa) / st,
          v = -dx * sa + dy * ca,
          an = Math.atan2(v, u),
          q = Math.sqrt(u * u + v * v) / R;
        // mud, not leaves: a rounded blot with a ragged, soft edge
        const e =
          0.84 +
          0.34 * (nz(s0 + Math.cos(an) * 1.3 + 4, s0 + Math.sin(an) * 1.3 + 4) - 0.4) +
          0.22 * (nz(s0 + Math.cos(an) * 3.6, s0 * 2 + Math.sin(an) * 3.6) - 0.4) +
          (nz(x * 0.3 + s0, y * 0.3) - 0.5) * 0.2;
        const t = clamp((e - q) * 1.9) * k;
        const i1 = y * W1 + x;
        if (t > M[i1]) {
          M[i1] = t;
          K1[i1] = k;
        }
      }
  }
  for (let i = 0; i < W1 * H1; i++) {
    const m = M[i],
      x = i % W1,
      y = (i / W1) | 0;
    im.data[i * 4] = m > 0 ? 100 + 155 * (1 - K1[i] * 0.9) : 0;
    im.data[i * 4 + 1] = 255 * clamp(0.5 + (nz(x * 0.018, y * 0.018) - 0.5) * 1.1 + (nz(x * 0.06 + 9, y * 0.06) - 0.5) * 0.55 + (nz(x * 0.2 + 3, y * 0.2) - 0.5) * 0.2);
    im.data[i * 4 + 3] = Math.min(255, m * 390);
  }
  const t = new T.DataTexture(im.data, W1, H1, T.RGBAFormat, T.UnsignedByteType);
  t.minFilter = t.magFilter = T.LinearFilter;
  t.colorSpace = T.NoColorSpace;
  t.needsUpdate = true;
  return t;
}
// the hours of the day. sun: where it stands, col and k: its colour and strength, zen, hor, gnd: the sky above, low down, and the ground,
// dirt: smoke the sun does not reach, ph: sunlight that comes through the smoke (see gfx), bank: how thick and how high it lies,
// low: how quickly the haze thins with height, env and pit: light from all around, on open ground and at the bottom of a trench,
// wall: how dark the trench walls are and how bright the sun lies on the top of one side, cols, fire: smoke and fires on the skyline
const HOUR = {
  // an hour before the attack: a low warm sun, cold air, mist in the hollows
  dawn: {
    sun: [0.52, 0.4, -0.8], col: [1, 0.75, 0.49], k: 7.2, zen: [0.16, 0.245, 0.395], hor: [0.57, 0.605, 0.655], gnd: [0.25, 0.215, 0.165], glow: 0.9,
    dirt: [0.17, 0.17, 0.175], ph: [0.05, 0.3, 0.6], bank: [0.3, 0.45], low: 0.075, env: 1.4, pit: 2.5, wall: [0.62, 0.62], cols: 0.35, fire: 0, wind: 0.5,
  },
  // half past seven, no man's land
  open: {
    sun: [0.35, 0.36, -0.86], col: [1, 0.8, 0.55], k: 7.4, zen: [0.13, 0.23, 0.42], hor: [0.74, 0.71, 0.66], gnd: [0.21, 0.175, 0.13], glow: 1,
    dirt: [0.27, 0.235, 0.195], ph: [0.07, 0.42, 0.9], bank: [1, 1], low: 0.055, env: 1.62, pit: 2.6, wall: [0.8, 0.7], cols: 0.55, fire: 0, wind: 1.5,
  },
  // the evening: still air, smoke lying low, fires a long way off
  dusk: {
    sun: [-0.955, 0.125, 0.1], col: [1, 0.57, 0.31], k: 5.6, zen: [0.082, 0.115, 0.205], hor: [0.5, 0.41, 0.36], gnd: [0.14, 0.11, 0.085], glow: 0.85,
    dirt: [0.2, 0.165, 0.15], ph: [0.1, 0.35, 0.5], bank: [0.55, 0.33], low: 0.1, env: 1.65, pit: 1.65, wall: [0.6, 0.5], cols: 0.86, fire: 1.5, wind: 0.12,
  },
};
const PIT = { value: new T.Vector3(0, 0.6, 0.9) },
  V3 = (a, q) => a.fromArray(q);
function put(h) {
  V3(U.uSunDir.value, h.sun).normalize();
  V3(U.uSunCol.value, h.col);
  V3(U.uZen.value, h.zen);
  V3(U.uHor.value, h.hor);
  V3(U.uGnd.value, h.gnd);
  V3(U.uDirt.value, h.dirt);
  V3(U.uPh.value, h.ph);
  U.uGlow.value = h.glow;
  U.uBank.value.y = h.bank[1];
  U.uFogK.value = h.low;
  U.uCols.value = h.cols;
  U.uFire.value = h.fire;
  ST.sun.color.copy(U.uSunCol.value);
  ST.sun.intensity = h.k;
}
const mixH = (a, b, t) => {
  const o = {};
  for (const k in b) o[k] = Array.isArray(b[k]) ? b[k].map((v, i) => a[k][i] + (v - a[k][i]) * t) : a[k] + (b[k] - a[k]) * t;
  return o;
};
export function light(k) {
  const h = HOUR[k] || HOUR.open,
    was = ST.hour,
    old = [ST.eO, ST.eP];
  put(h);
  // what lights the shade: one picture of the open sky, one of the sky seen from the bottom of a trench
  PIT.value.set(0, ...h.wall);
  ST.eO = ST.pm.fromScene(ST.es, 0, 0.1, 100);
  PIT.value.x = 1;
  ST.eP = ST.pm.fromScene(ST.es, 0, 0.1, 100);
  ST.S.environment = null;
  for (const e of old) if (e) e.dispose();
  // climbing out of the trench the light turns slowly, behind a dark screen it changes at once
  ST.turn = h == HOUR.open && was && was != h && fx.dark < 0.5 ? { a: was, t: 0 } : null;
  if (ST.turn) put(was);
  else U.uBank.value.x = h.bank[0];
  ST.thick = h.bank[0]; // how thick the banks should become. the story may change it
  ST.hour = h;
  ST.shN = 0;
}
// a burst lights the smoke around it from the inside
export function flare(x, y, z, k = 1) {
  const f = U.uFlare.value;
  if (k > f.w) f.set(x, y, z, k);
}
let lt = 0,
  deep = null,
  ek = 1;
ST.air = air;
function air(t) {
  const dt = clamp(t - lt, 0, 0.1),
    h = ST.hour,
    c = ST.cam.position,
    b = U.uBank.value;
  lt = t;
  b.z += h.wind * 0.96 * dt;
  b.w += h.wind * 0.28 * dt;
  U.uFlare.value.w *= Math.exp(-dt * 11);
  if (U.uFlare.value.w < 0.004) U.uFlare.value.w = 0;
  // the wire has to be plain to see through the periscope
  b.x = fx.scope > 0.5 ? 0.05 : damp(b.x, ST.thick, 0.45, dt);
  if (ST.turn) {
    const k = Math.min(1, (ST.turn.t += dt / 5));
    put(k < 1 ? mixH(ST.turn.a, h, k * k * (3 - 2 * k)) : h);
    if (k == 1) ST.turn = null;
  }
  // down in a trench the light comes from above and off the walls
  const d = (F.sB.at(c.x, c.z) < 0.15 || F.sG.at(c.x, c.z) < 0.15) && c.y < F.ground(c.x, c.z) + (deep ? 0.95 : 0.6);
  if (d !== deep) {
    ek = deep === null || fx.dark > 0.9 ? 1 : d ? 1.15 : 0.88;
    deep = d;
  }
  ek = damp(ek, 1, 1.6, dt);
  ST.S.environment = (d ? ST.eP : ST.eO).texture;
  ST.S.environmentIntensity = (d ? h.pit : h.env) * ek;
}
export function quality(name, force) {
  if (ST.q == name && !force) return;
  ST.q = name;
  const q = QS[name];
  ST.Q = q;
  const s = ST.sun.shadow;
  s.mapSize.set(q.sh, q.sh);
  if (s.map) {
    s.map.dispose();
    s.map = null;
  }
  const c = s.camera;
  c.left = -26;
  c.right = 26;
  c.top = 26;
  c.bottom = -26;
  c.near = 1;
  c.far = 140;
  c.updateProjectionMatrix();
  for (const x of [U.envC, U.envN, U.manC, U.manN]) G3.sharp(ST.R, x.value, q.an);
  if (!ST.post) {
    ST.post = new Post(ST.R, {});
    ST.post.lens = ST.lens;
    X.init(ST.post.pscene, ST.pt);
  }
  ST.post.q = { msaa: q.msaa, phalf: q.phalf };
  resize();
}
// ST.k: how far below its usual size a slow computer draws the picture (main.js decides)
export function resize() {
  const w = ST.w || innerWidth,
    h = ST.h || innerHeight,
    mx = ST.Q.px * Math.min(devicePixelRatio || 1, 1.5);
  let k = Math.min(mx, (1920 * ST.Q.px) / w, 1.5) * ST.k;
  k = Math.max(k, Math.min(1, 480 / w));
  const W0 = Math.round(w * k),
    H0 = Math.round(h * k);
  ST.R.setSize(W0, H0, false);
  ST.post.scale = 1;
  ST.post.size(W0, H0);
  X.bind(ST.post.main.depthTexture, ST.post.part.width, ST.post.part.height, 0.05, 1600);
  ST.cam.aspect = w / h;
  ST.cam.updateProjectionMatrix();
}
// what the ground hides is not drawn. standing in a trench you see your own bay and the sky; from the field you look into a trench only when you are close to it.
// what is left is drawn from near to far, the ground last, so nothing is painted twice. all of that has a renderOrder below 1: things that must come after the ground need 1 or more
function hide(c, Q) {
  const all = ST.cam.fov < 30,
    dn = !all && Math.min(F.sB.at(c.x, c.z), F.sG.at(c.x, c.z)) < 0.3 && c.y < F.base(c.x, c.z) - 0.35,
    d0 = (x, z, r) => Math.max(0, Math.hypot(x - c.x, z - c.z) - r);
  for (const m of W.cellL) {
    const s = m.geometry.boundingSphere,
      d = d0(s.center.x, s.center.z, s.radius),
      u = m.userData;
    if (u.lip === undefined) u.lip = F.base(s.center.x, s.center.z);
    const a = c.y - u.lip + 0.2; // eyes above the edge of that piece of trench
    m.renderOrder = 0.1 + d * 1e-4;
    m.visible = all || d < (a > 0 ? Math.min(72, 24 + 30 * Math.sqrt(a)) * (Q.far < 1 ? 0.7 : 1) : 24);
  }
  for (const { m } of W.bagL) {
    const d = d0(m.boundingSphere.center.x, m.boundingSphere.center.z, m.boundingSphere.radius);
    m.visible = !dn || d < 24;
    m.renderOrder = 0.2 + d * 1e-4;
  }
  for (const t of W.tiles) {
    const d = d0(t.cx, t.cz, 13.6);
    t.m.visible = !dn || d < 24;
    t.m.renderOrder = 0.3 + d * 1e-4;
  }
  if (dn) {
    for (const l of [PR.grass, PR.clod]) for (const m of l) if (m.visible && d0(m.boundingSphere.center.x, m.boundingSphere.center.z, m.boundingSphere.radius) > 24) m.visible = false;
    for (const q of WR.chunks) if (d0(q.c.x, q.c.z, 13) > 24) q.m.visible = q.b.visible = false;
  }
  PR.nearSmall(c, ST.cam, all ? 200 : dn ? 24 : Q.far < 1 ? 26 : 56, all ? 999 : dn ? 24 : Q.far < 1 ? 60 : 999);
  RD.nearRifles(c, ST.cam, all ? 999 : 24 * Q.far);
}
let n = 0;
const f = new T.Vector3(),
  sn = new T.Vector3(),
  q = new T.Quaternion(),
  up = new T.Vector3(0, 1, 0);
ST.shN = 0;
export function draw(t) {
  const { R, S, cam, sun, post, wi, Q } = ST;
  U.uTime.value = t;
  W.lod(cam.position, Q.far);
  W.bagLod(cam.position, Q.far < 1);
  WR.near(cam.position, Q.far);
  PR.near(cam.position, Q.far);
  PR.nearClods(cam.position, Q.crowd);
  HP.near(cam, Q.crowd > 0.6 ? 1 : 0.6);
  hide(cam.position, Q);
  for (const m of ST.fine) {
    const s = m.geometry.boundingSphere,
      d = Math.hypot(s.center.x - cam.position.x, s.center.z - cam.position.z) - s.radius;
    if (d >= 34 * Q.far) m.visible = false;
    m.castShadow = d < 8 * Q.far;
  }
  wi.mat.uniforms.res.value.set(post.w, post.h);
  K.update(cam, Q.crowd);
  // the shadow box follows, snapped to its own grid so edges don't crawl
  if (n++ % Q.shEvery == 0) {
    f.set(0, 0, -13).applyQuaternion(cam.quaternion);
    f.y = 0;
    f.normalize().multiplyScalar(13).add(cam.position);
    const tx = 52 / Q.sh;
    const d = U.uSunDir.value,
      rx = new T.Vector3().crossVectors(up, d).normalize(),
      uy = new T.Vector3().crossVectors(d, rx);
    const a = f.dot(rx),
      b = f.dot(uy);
    f.addScaledVector(rx, Math.round(a / tx) * tx - a).addScaledVector(uy, Math.round(b / tx) * tx - b);
    sun.target.position.copy(f);
    sun.position.copy(f).addScaledVector(d, 70);
    sun.target.updateMatrixWorld();
    sun.updateMatrixWorld();
    R.shadowMap.needsUpdate = true;
  }
  air(t);
  post.render(S, cam);
}
export { F, W, U, K, WR, PR, X, RD, HD, fx, T };
