// many small things in few drawings: only what lies near you and in front of you is drawn, and it shrinks away with distance
import * as T from 'three';
import * as F from './field.js';
import { clamp } from './util.js';
const all = [],
  v = new T.Vector3(),
  s = new T.Vector3(),
  q = new T.Quaternion(),
  e = new T.Euler(),
  m = new T.Matrix4();
// things lying flat, seen against a low sun, would shine like glass: take most of that off. both sides are drawn
export function dull(mat, key, fix = s => s) {
  const f = mat.onBeforeCompile;
  mat.onBeforeCompile = s => {
    f(s);
    s.fragmentShader = fix(s.fragmentShader).replace('#include <opaque_fragment>', 'outgoingLight-=reflectedLight.directSpecular*.8;\n#include <opaque_fragment>');
  };
  mat.customProgramCacheKey = () => key;
  mat.side = T.DoubleSide;
  return mat;
}
// the first place in a sorted list that is not below v
const from = (Z, v) => {
  let a = 0,
    b = Z.length;
  while (a < b) {
    const c = (a + b) >> 1;
    if (Z[c] < v) a = c + 1;
    else b = c;
  }
  return a;
};
export class Heap {
  // far: where it is gone. min: where it begins (for a plain shape that takes over from a fine one). next: a plainer heap takes over there, so nothing shrinks. loose: things in it may be put somewhere else later
  constructor(S, geo, mat, far, o = {}) {
    Object.assign(this, { S, geo, mat, far, min: 0, cast: false, M: [], C: [], D: [], R: [], P: [], n: 0 }, o);
    all.push(this);
  }
  // rot is a quaternion or [turn, tip, roll]. reach: how far off this one can still be seen. on: the spot of ground it stands on, if that is not straight below it
  add(x, y, z, rot = [0, 0, 0], sx = 1, sy = sx, sz = sx, col = [1, 1, 1], reach = this.far, on = [x, z]) {
    if (rot.isQuaternion) q.copy(rot);
    else q.setFromEuler(e.set(rot[1] || 0, rot[0], rot[2] || 0, 'YXZ'));
    m.compose(v.set(x, y, z), q, s.set(sx, sy, sz));
    this.M.push(...m.elements);
    this.C.push(col[0], col[1], col[2], (this.n * 0.618) % 1);
    this.D.push(y - F.ground(...on));
    this.P.push(...on);
    this.R.push(reach);
    return this.n++;
  }
  // move one that is already there, or hide it
  put(i, x, y, z, rot, sc = 1) {
    const k = i * 16;
    this.M[k + 15] = 0;
    if (x === undefined) return;
    this.M.set(m.compose(v.set(x, y, z), rot, s.setScalar(sc)).elements, k);
    this.D[i] = y - F.ground(x, z);
    this.P[i * 2] = x;
    this.P[i * 2 + 1] = z;
  }
  done() {
    const n = (this.cap = clamp(this.n, 1, 2600)); // more than are ever near you at once
    this.M = new Float32Array(this.M);
    // in order down the field, so that only the stretch around you has to be looked through
    this.ix = Uint32Array.from({ length: this.n }, (_, i) => i).sort((a, b) => this.P[a * 2 + 1] - this.P[b * 2 + 1]);
    this.Z = Float32Array.from(this.ix, i => this.P[i * 2 + 1]);
    this.most = this.R.reduce((a, b) => Math.max(a, b), this.far);
    const g = this.geo.clone();
    this.it = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    this.it.setUsage(T.DynamicDrawUsage);
    g.setAttribute('itint', this.it);
    const im = (this.im = new T.InstancedMesh(g, this.mat, n));
    im.instanceMatrix.setUsage(T.DynamicDrawUsage);
    im.frustumCulled = false;
    im.castShadow = this.cast;
    im.receiveShadow = true;
    im.count = 0;
    im.visible = false;
    this.S.add(im);
    return this;
  }
  draw(cx, cz, fx, fz, lim) {
    const { M, C, R, Z, ix, min, im } = this,
      A = im.instanceMatrix.array,
      I = this.it.array,
      m2 = min * min;
    let n = 0;
    if (this.off) {
      im.visible = false;
      return;
    }
    const w0 = Math.min(this.most * lim[0], lim[1]) + 3,
      b = this.loose ? Z.length : from(Z, cz + w0);
    for (let a = this.loose ? 0 : from(Z, cz - w0); a < b; a++) {
      const j = ix[a],
        k = j * 16,
        x = M[k + 12] - cx,
        z = M[k + 14] - cz,
        d2 = x * x + z * z,
        f = Math.min(R[j] * lim[0], lim[1]);
      if (d2 > f * f || d2 < m2 || M[k + 15] == 0) continue;
      if (n == this.cap) break;
      if (x * fx + z * fz < Math.abs(x * fz - z * fx) * lim[2] - lim[3]) continue;
      const d = Math.sqrt(d2),
        w = d > f * 0.8 && !this.next ? 1 - (d - f * 0.8) / (f * 0.2) : 1,
        o = n * 16;
      for (let i = 0; i < 12; i++) A[o + i] = M[k + i] * w;
      A[o + 12] = M[k + 12];
      A[o + 13] = M[k + 13];
      A[o + 14] = M[k + 14];
      A[o + 15] = 1;
      for (let i = 0; i < 4; i++) I[n * 4 + i] = C[j * 4 + i];
      n++;
    }
    im.count = n;
    im.visible = n > 0;
    if (!n) return;
    im.instanceMatrix.clearUpdateRanges();
    im.instanceMatrix.addUpdateRange(0, n * 16);
    im.instanceMatrix.needsUpdate = true;
    this.it.clearUpdateRanges();
    this.it.addUpdateRange(0, n * 4);
    this.it.needsUpdate = true;
  }
  // a shell has landed: what lay there is gone, what lay beside it lies on the new ground
  hit(x, z, R) {
    const { M, P } = this;
    for (let k = 0, j = 0; k < M.length; k += 16, j++) {
      const d = Math.hypot(P[j * 2] - x, P[j * 2 + 1] - z);
      if (d > R * 2.4) continue;
      if (d < R * 1.1 && !this.stay) M[k + 15] = 0;
      else M[k + 13] = F.ground(P[j * 2], P[j * 2 + 1]) + this.D[j];
    }
  }
}
let cx = 1e9,
  cz = 0,
  fx = 0,
  fz = 0,
  was = '',
  seen = -1;
export const stir = () => (cx = 1e9);
// k: how much of the usual distance to draw to
export function near(cam, k = 1) {
  if (seen < 0) seen = F.craters.length;
  for (; seen < F.craters.length; seen++) {
    const c = F.craters[seen];
    for (const h of all) h.hit(c.x, c.z, c.r);
    cx = 1e9;
  }
  const p = cam.position,
    E = cam.matrixWorld.elements,
    l = Math.hypot(E[8], E[10]) || 1,
    x = -E[8] / l,
    z = -E[10] / l,
    wide = l < 0.75,
    // with your head below the edge of a trench you see little of the field, but a periscope or a sight sees far
    deep = cam.fov > 30 && Math.min(F.sB.at(p.x, p.z), F.sG.at(p.x, p.z)) < 0.3 && p.y < F.base(p.x, p.z) - 0.35,
    now = k + (wide ? 'w' : '') + (deep ? 'd' : '') + (cam.fov < 30 ? 's' : '');
  if (Math.abs(p.x - cx) + Math.abs(p.z - cz) < 0.35 && x * fx + z * fz > 0.9985 && now == was) return;
  was = now;
  cx = p.x;
  cz = p.z;
  fx = x;
  fz = z;
  // how far, at most how far, how narrow the view is, and how much behind you still counts (all of it when you look steeply up or down)
  const sight = cam.fov < 30,
    lim = [sight ? 1.6 : k, deep ? 24 : 1e9, sight ? 1.6 : 0.58, wide ? 1e9 : 4];
  for (const h of all) h.draw(cx, cz, fx, fz, lim);
}
