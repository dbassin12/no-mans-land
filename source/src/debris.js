// lumps of earth that are really thrown: they tumble, come down with a thud of dust, and lie there for a while
import * as T from 'three';
import * as F from './field.js';
import * as PR from './props.js';
import * as S from './audio.js';
import { ST } from './stage.js';
import { tap } from './parts.js';
import { rng, TAU } from './util.js';
const N = 160,
  r = rng(29),
  L = [],
  O = new T.Object3D(),
  q0 = new T.Quaternion(),
  ax = new T.Vector3();
let M,
  tint,
  nx = 0,
  snd = 0;
function make() {
  const c = PR.clod[0];
  if (!c || !ST.im) return false;
  const g = c.userData.hi.clone();
  tint = new T.InstancedBufferAttribute(new Float32Array(N * 4).fill(1), 4);
  tint.setUsage(T.DynamicDrawUsage);
  g.setAttribute('itint', tint);
  // drawn last and left out of the depth picture: smoke would cut a bright rim round every lump otherwise
  const m = ST.im.clone();
  m.onBeforeCompile = ST.im.onBeforeCompile;
  m.customProgramCacheKey = ST.im.customProgramCacheKey;
  m.depthWrite = false;
  M = new T.InstancedMesh(g, m, N);
  M.renderOrder = 3;
  M.instanceMatrix.setUsage(T.DynamicDrawUsage);
  M.castShadow = M.receiveShadow = true;
  M.frustumCulled = false;
  M.count = 0;
  ST.S.add(M);
  return true;
}
// n lumps from one place. out and up are speeds, size is half their width, all as [least, most]
export function toss(x, y, z, n, out, up, size, o = {}) {
  if (!M && !make()) return;
  for (let j = 0; j < n; j++) {
    const i = nx++ % N,
      a = r() * TAU,
      v = r.r(out[0], out[1]),
      s = size[0] + (size[1] - size[0]) * Math.pow(r(), 2.6),
      c = r.r(0.6, 1.1),
      ch = r() < 0.12 ? 1.9 : 1,
      d = r() * (o.wide || 0.5);
    L[i] = {
      x: x + Math.cos(a) * d,
      y: y + 0.2,
      z: z + Math.sin(a) * d,
      vx: Math.cos(a) * v,
      vy: r.r(up[0], up[1]),
      vz: Math.sin(a) * v + (o.on || 0),
      q: new T.Quaternion().setFromEuler(new T.Euler(r() * 6, r() * 6, r() * 6)),
      w: [r.s() * 9, r.s() * 5, r.s() * 9],
      s: [s * r.r(0.8, 1.35), s * r.r(0.6, 1), s * r.r(0.8, 1.35)],
      h: s,
      on: true,
      b: 0,
    };
    tint.array.set([c * ch, c * ch, c * ch * (ch > 1 ? 1.08 : 1), r()], i * 4);
  }
  tint.needsUpdate = true;
  M.count = Math.min(nx, N);
}
export function update(dt) {
  if (!M || !M.count) return;
  let ch = false;
  const c = ST.cam.position;
  snd -= dt;
  for (let i = 0; i < M.count; i++) {
    const p = L[i];
    if (!p.on) continue;
    ch = true;
    p.vy -= 9.8 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
    const w = Math.hypot(...p.w);
    if (w > 0.01) p.q.premultiply(q0.setFromAxisAngle(ax.set(p.w[0] / w, p.w[1] / w, p.w[2] / w), w * dt));
    const g = F.foot(p.x, p.z) + p.h * 0.3;
    if (p.y < g) {
      if (g - p.y > 0.7) {
        // the side of a trench
        p.x -= p.vx * dt * 1.5;
        p.z -= p.vz * dt * 1.5;
        p.vx *= -0.2;
        p.vz *= -0.2;
      } else {
        const d = Math.hypot(p.x - c.x, p.z - c.z);
        if (p.b++ == 0 && p.vy < -3 && d < 32) {
          if (p.h > 0.04) tap(p.x, g - p.h * 0.3, p.z, 0.7 + p.h * 5);
          if (d < 13 && snd <= 0) {
            snd = 0.07;
            S.play('dirt', { pos: [p.x, g, p.z], vol: Math.min(0.7, 0.25 + p.h * 3), ref: 3, var: 0.2, rev: 0 });
          }
        }
        p.y = g;
        p.vy = p.vy < -2 ? -p.vy * 0.2 : 0;
        p.vx *= 0.5;
        p.vz *= 0.5;
        for (let k = 0; k < 3; k++) p.w[k] *= 0.45;
        if (Math.abs(p.vy) < 0.1 && Math.hypot(p.vx, p.vz) < 0.25) p.on = false;
      }
    }
    put(i, p);
  }
  if (ch) M.instanceMatrix.needsUpdate = true;
}
function put(i, p) {
  O.position.set(p.x, p.y, p.z);
  O.quaternion.copy(p.q);
  O.scale.set(p.s[0], p.s[1], p.s[2]);
  O.updateMatrix();
  M.setMatrixAt(i, O.matrix);
}
// the ground has moved: what lay there moves with it
export function seat(x, z, R) {
  if (!M) return;
  for (let i = 0; i < M.count; i++) {
    const p = L[i];
    if (p.on || Math.hypot(p.x - x, p.z - z) > R) continue;
    p.y = F.foot(p.x, p.z) + p.h * 0.3;
    put(i, p);
  }
  M.instanceMatrix.needsUpdate = true;
}
export function clear() {
  nx = 0;
  L.length = 0;
  if (M) M.count = 0;
}
