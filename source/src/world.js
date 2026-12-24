// builds the battlefield you see: ground tiles, trench walls, boards, sandbags, water, wire
import * as T from 'three';
import * as F from './field.js';
import { clamp, lerp, ss, rng, noise, fbm, TAU } from './util.js';
import { U, L, groundMat, builtMat, patch, WETH } from './gfx.js';
const { C, NX, NZ, X0, Z0 } = F;
let AO, SPL;
const CH = 48; // cells per tile
export const tiles = [];
export const group = new T.Group();
function aoAt(i, j, f) {
  const k = j * NX + i,
    h = F.H[k] + 0.05;
  let s = 0;
  for (let d = 0; d < 8; d++) {
    const a = (d * Math.PI) / 4,
      cx = Math.cos(a),
      cz = Math.sin(a);
    let m = 0;
    for (const r of [1, 2, 4, 7, 11]) {
      const u = clamp(Math.round(i + cx * r), 0, NX - 1),
        v = clamp(Math.round(j + cz * r), 0, NZ - 1);
      const t = (F.H[v * NX + u] - h) / (r * C);
      if (t > m) m = t;
    }
    s += 1 - m / Math.sqrt(1 + m * m);
  }
  return s / 8;
}
function region(i0, i1, j0, j1) {
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) {
      const k = j * NX + i,
        x = X0 + i * C,
        z = Z0 + j * C;
      AO[k] = aoAt(i, j);
      const b = F.base(x, z),
        h = F.H[k] - b,
        ck = F.CK[k] / 255, // torn earth and chalk from a new hole
        gd = F.sG.at(x, z),
        near = ss(-152, -26, z) * (1 - ss(-6, 2, z)),
        n = fbm(x * 0.16 + 7, z * 0.16, 3),
        m = noise(x * 0.7 + 3, z * 0.7);
      const sl =
        Math.abs((F.H[Math.min(k + 1, NX * NZ - 1)] - F.H[Math.max(k - 1, 0)]) / (2 * C)) +
        Math.abs((F.H[Math.min(k + NX, NX * NZ - 1)] - F.H[Math.max(k - NX, 0)]) / (2 * C));
      // rough grass where no shell has torn it, down into the old holes too
      let gr = clamp((n - 0.36) * 4.4) * near * (1 - ss(0.3, 0.75, sl)) * (h > -0.12 || (ck < 0.05 && h > -0.75) ? 1 : 0) * (h < 0.35 ? 1 : 0) * (1 - ss(0.1, 0.34, ck));
      if (z > 4) gr = clamp((n - 0.45) * 4) * 0.8 * (1 - ss(0.2, 0.5, sl)) * (h > -0.1 ? 1 : 0);
      const mud = clamp(ss(-0.1, -0.75, h) * 1.2 + (m - 0.62) * 1.4) * (1 - gr * 0.5) * (1 - ck * 0.75),
        // the bank in front of their trench is fresh white spoil
        par = z > F.ZG - 1 && gd < 7 ? ss(-0.2, 0.4, gd) * (1 - ss(2.4, 6.5, gd + (n - 0.5) * 5)) * (0.62 + 0.6 * m) : 0,
        ch = clamp(Math.max((ss(0.1, 0.42, h) * 0.9 * (n + 0.35) + ss(0.45, 0.9, sl) * 0.55 * (m + 0.2)) * 0.8 * (1 - gr), ck * (0.24 + 1.1 * noise(x * 1.15 + 9, z * 1.15)), par));
      SPL[k * 4] = Math.round(255 * clamp((0.75 - gr * 0.7) * (1 - Math.max(ck * 0.45, par * 0.8))));
      SPL[k * 4 + 1] = Math.round(255 * clamp(mud));
      SPL[k * 4 + 2] = Math.round(255 * ch);
      SPL[k * 4 + 3] = Math.round(255 * clamp(gr));
    }
}
// how thick the grass is here, 0 to 1
export const grassAt = (x, z) => {
  const i = Math.round((x - X0) / C),
    j = Math.round((z - Z0) / C);
  return i < 0 || j < 0 || i >= NX || j >= NZ ? 0 : SPL[(j * NX + i) * 4 + 3] / 255;
};
let idx0, idx1;
function fill(t) {
  const { i0, j0, pos, nor, spl, ah } = t,
    n = CH + 1;
  let p = 0,
    q = 0,
    s = 0,
    a = 0;
  for (let j = 0; j <= CH; j++)
    for (let i = 0; i <= CH; i++) {
      const u = Math.min(i0 + i, NX - 1),
        v = Math.min(j0 + j, NZ - 1),
        k = v * NX + u,
        x = X0 + (i0 + i) * C,
        z = Z0 + (j0 + j) * C;
      pos[p++] = x;
      pos[p++] = F.H[k];
      pos[p++] = z;
      const l = F.H[v * NX + Math.max(u - 1, 0)],
        r = F.H[v * NX + Math.min(u + 1, NX - 1)],
        d = F.H[Math.max(v - 1, 0) * NX + u],
        e = F.H[Math.min(v + 1, NZ - 1) * NX + u];
      let nx = (l - r) / (2 * C),
        nz = (d - e) / (2 * C),
        m = 1 / Math.sqrt(nx * nx + 1 + nz * nz);
      nor[q++] = nx * m;
      nor[q++] = m;
      nor[q++] = nz * m;
      for (let c = 0; c < 4; c++) spl[s++] = SPL[k * 4 + c];
      ah[a++] = AO[k];
      ah[a++] = Math.min(F.sB.at(x, z), F.sG.at(x, z));
    }
}
function makeIdx(st) {
  const n = CH + 1,
    o = [];
  for (let j = 0; j < CH; j += st)
    for (let i = 0; i < CH; i += st) {
      const a = j * n + i,
        b = a + st,
        c = a + st * n,
        d = c + st;
      if ((i / st + j / st) & 1) o.push(a, c, b, b, c, d);
      else o.push(a, c, d, a, d, b);
    }
  return new T.BufferAttribute(new Uint16Array(o), 1);
}
export function ground() {
  AO = new Float32Array(NX * NZ);
  SPL = new Uint8Array(NX * NZ * 4);
  region(0, NX - 1, 0, NZ - 1);
  idx0 = makeIdx(1);
  idx1 = makeIdx(3);
  const mat = groundMat();
  for (let j0 = 0; j0 < NZ - 1; j0 += CH)
    for (let i0 = 0; i0 < NX - 1; i0 += CH) {
      const n = (CH + 1) ** 2,
        t = { i0, j0, pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), spl: new Uint8Array(n * 4), ah: new Float32Array(n * 2) };
      fill(t);
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(t.pos, 3));
      g.setAttribute('normal', new T.BufferAttribute(t.nor, 3));
      g.setAttribute('splat', new T.BufferAttribute(t.spl, 4, true));
      g.setAttribute('ah', new T.BufferAttribute(t.ah, 2));
      g.setIndex(idx0);
      g.computeBoundingSphere();
      const m = new T.Mesh(g, mat);
      m.receiveShadow = true;
      m.matrixAutoUpdate = false;
      t.m = m;
      t.cx = X0 + (i0 + CH / 2) * C;
      t.cz = Z0 + (j0 + CH / 2) * C;
      t.lod = 0;
      tiles.push(t);
      group.add(m);
    }
  // far country out to the horizon
  {
    const g = new T.PlaneGeometry(1600, 1600, 80, 80);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position,
      n = p.count,
      sp = new Uint8Array(n * 4),
      ah = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      let x = p.getX(i),
        z = p.getZ(i) - 90;
      const ins = x > F.X0 - 6 && x < F.X1 + 6 && z > F.Z0 - 6 && z < F.Z1 + 6;
      let y = F.base(clamp(x, -90, 90), clamp(z, -240, 64)) + (fbm(x * 0.012, z * 0.012, 3) - 0.5) * 7 * ss(80, 260, Math.max(Math.abs(x), Math.abs(z + 90) - 40)) - 0.25;
      if (ins) y -= 6;
      p.setXYZ(i, x, y, z);
      sp[i * 4] = 160;
      sp[i * 4 + 3] = Math.round(200 * ss(0.35, 0.6, noise(x * 0.05, z * 0.05)) * (z > -60 ? 1 : 0.35));
      sp[i * 4 + 2] = 50;
      ah[i * 2] = 1;
      ah[i * 2 + 1] = 9;
    }
    g.computeVertexNormals();
    g.setAttribute('splat', new T.BufferAttribute(sp, 4, true));
    g.setAttribute('ah', new T.BufferAttribute(ah, 2));
    const m = new T.Mesh(g, mat);
    m.frustumCulled = false;
    group.add(m);
  }
  return group;
}
export function lod(cam, far = 1) {
  for (const t of tiles) {
    const d = Math.hypot(t.cx - cam.x, t.cz - cam.z),
      l = d > 62 * far ? 1 : 0;
    if (l !== t.lod) {
      t.lod = l;
      t.m.geometry.setIndex(l ? idx1 : idx0);
    }
  }
}
export function dug(b) {
  const [i0, i1, j0, j1] = b;
  region(Math.max(0, i0 - 6), Math.min(NX - 1, i1 + 6), Math.max(0, j0 - 6), Math.min(NZ - 1, j1 + 6));
  for (const t of tiles) {
    if (t.i0 > i1 + 7 || t.i0 + CH < i0 - 7 || t.j0 > j1 + 7 || t.j0 + CH < j0 - 7) continue;
    fill(t);
    const a = t.m.geometry.attributes;
    a.position.needsUpdate = a.normal.needsUpdate = a.splat.needsUpdate = a.ah.needsUpdate = true;
  }
}
// ---- how high the water stands above the average floor, set by hand along the way the player walks: x, z, height.
// the boards lie 9 cm up, so .11 is over them and .05 is beside them. lower where men sleep or Wilf shows his foot
const FLOOD = [
  [-7.5, 43, 0.07],
  [-7.5, 39.6, 0.055],
  [-7.5, 37.4, 0.07],
  [-7.5, 35, 0.096],
  [-5, 32.3, 0.118],
  [-2.4, 30, 0.085],
  [-2, 27.2, 0.03],
  [-2, 25.4, 0.035],
  [-2, 23.4, 0.08],
  [-4.2, 21.2, 0.112],
  [-6.5, 18.8, 0.115],
  [-6.5, 16.2, 0.1],
  [-9, 16, 0.1],
  [-11.6, 17.4, 0.125],
  [-6.5, 14.4, 0.045],
  [-6.3, 12.6, 0.075],
  [-4, 11, 0.112],
  [-2, 9, 0.092],
  [-2, 7, 0.08],
  [-2, 5.2, 0.094],
  [-2, 3.6, 0.086],
  [-8, 3.4, 0.08],
  [0, 3.2, 0.06],
  [0, 1, 0.05],
  [2.4, 0.2, 0.07],
  [4.2, 0.2, 0.045],
  [5.8, 0.2, 0.02],
  [7.4, 0.2, 0.03],
  [8.8, 0.6, 0.07],
  [9, 2.4, 0.115],
  [11, 3.4, 0.075],
  [13, 2.4, 0.112],
  [13.6, 0.5, 0.06],
  [15.6, 0.2, 0.075],
  [17.9, 0.2, 0.035],
  [20.4, 0.2, 0.06],
  [22.2, 0.9, 0.1],
  [24, 3.4, 0.08],
];
const FLOODG = [
  [17.9, F.ZG - 2.6, 0.05],
  [16.2, F.ZG - 3.6, 0.02],
  [14.2, F.ZG - 2.6, 0.055],
  [13, F.ZG - 0.2, 0.02],
  [28, F.ZG - 2.6, 0.05],
  [22, F.ZG, 0.0],
];
export function level(x, z, ger) {
  let L0 = ger ? 0.002 + 0.02 * (noise(x * 0.35, z * 0.35) - 0.5) : 0.004 + 0.03 * (noise(x * 0.35, z * 0.35) - 0.45) + (z > 8 ? 0.022 : 0),
    s = 0,
    t = 0;
  for (const q of ger ? FLOODG : FLOOD) {
    const d = (q[0] - x) ** 2 + (q[1] - z) ** 2;
    if (d > 12) continue;
    const w = Math.exp(-d / 2.4);
    s += w * q[2];
    t += w;
  }
  if (t > 1e-6) L0 = lerp(L0, s / t, ss(0.05, 0.45, t));
  return F.base(x, z) - (ger ? F.DG : F.DB) + L0;
}
// the trodden floor as it really lies: banked up at the sides, trampled in the middle
export const bedAt = (x, z, ger) => {
  const s = (ger ? F.sG : F.sB).at(x, z);
  return (ger ? F.floorG : F.floorB)(x, z) + ss(-0.42, 0.05, s) * 0.17 + (fbm(x * 2.3 + 5, z * 2.3, 3) - 0.42) * 0.1 + (noise(x * 7.1, z * 7.1 + 3) - 0.5) * 0.022;
};
// the boards as laid: middle, long axis, cross axis, half length, sideways shift
export const BOARDS = { B: [], G: [] };
// ---- built geometry collector: position, normal, uv, layer/ao/mud
export class Bld {
  constructor() {
    this.p = [];
    this.n = [];
    this.u = [];
    this.l = [];
    this.i = [];
  }
  v(x, y, z, nx, ny, nz, u, v, l, a, m) {
    this.p.push(x, y, z);
    this.n.push(nx, ny, nz);
    this.u.push(u, v);
    this.l.push(l, a, m);
    return this.p.length / 3 - 1;
  }
  quad(a, b, c, d) {
    this.i.push(a, b, c, a, c, d);
  }
  box(cx, cy, cz, w, h, d, M, l, ao = 0.8, mud = 0.3, us = 0.45, cut = 1) {
    // M: 3x3 column axes [xx,xy,xz, yx,..] as array of vec3
    const X = M ? M[0] : [1, 0, 0],
      Y = M ? M[1] : [0, 1, 0],
      Z = M ? M[2] : [0, 0, 1];
    const f = (a, b, c) => [
      cx + (X[0] * a * w) / 2 + (Y[0] * b * h) / 2 + (Z[0] * c * d) / 2,
      cy + (X[1] * a * w) / 2 + (Y[1] * b * h) / 2 + (Z[1] * c * d) / 2,
      cz + (X[2] * a * w) / 2 + (Y[2] * b * h) / 2 + (Z[2] * c * d) / 2,
    ];
    const o = Math.random() * 3;
    const F6 = [
      [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1], Z, 1, w, h],
      [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1], Z, -1, w, h],
      [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1], X, 1, d, h],
      [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1], X, -1, d, h],
      [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1], Y, 1, w, d],
      [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1], Y, -1, w, d],
    ];
    for (const q of F6) {
      const n = q[4],
        s = q[5];
      let uw = q[6] * us,
        vh = q[7] * us;
      const rot = uw > vh;
      const id = q.slice(0, 4).map((c, k) => {
        const P = f(...c),
          uu = k == 1 || k == 2 ? uw : 0,
          vv = k > 1 ? vh : 0;
        return this.v(P[0], P[1], P[2], n[0] * s, n[1] * s, n[2] * s, o + (rot ? vv : uu), o * 0.7 + (rot ? uu : vv), typeof l == 'function' ? l(...P) : l, ao * (q[4] === Y && s < 0 ? 0.5 : 1), mud);
      });
      this.quad(...id);
    }
  }
  // a rough round pole or cable through a list of points
  tube(P, R, sg, l, ao = 0.8, mud = 0.3, us = 1.1, rough = 0, caps = false, rnd = Math.random) {
    const n = P.length,
      o0 = this.p.length / 3,
      uo = rnd() * 5,
      ph = rnd() * TAU;
    let ax = [0, 0, 1];
    const D = i => {
      const a = P[Math.max(0, i - 1)],
        b = P[Math.min(n - 1, i + 1)],
        x = b[0] - a[0],
        y = b[1] - a[1],
        z = b[2] - a[2],
        m = Math.hypot(x, y, z) || 1;
      return [x / m, y / m, z / m];
    };
    let len = 0;
    for (let i = 0; i < n; i++) {
      const d = D(i);
      if (i) len += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]);
      const t0 = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      let e = [d[1] * t0[2] - d[2] * t0[1], d[2] * t0[0] - d[0] * t0[2], d[0] * t0[1] - d[1] * t0[0]];
      let m = Math.hypot(...e);
      e = e.map(v => v / m);
      const f = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]];
      const r0 = typeof R == 'function' ? R(i / (n - 1)) : R,
        a0 = typeof ao == 'function' ? ao(i / (n - 1)) : ao,
        m0 = typeof mud == 'function' ? mud(i / (n - 1)) : mud,
        l0 = typeof l == 'function' ? l(...P[i]) : l;
      for (let k = 0; k <= sg; k++) {
        const a = ((k % sg) / sg) * TAU + ph,
          c = Math.cos(a),
          q = Math.sin(a),
          r1 = r0 * (1 + (rough ? (noise((k % sg) * 1.7 + uo, i * 1.3 + uo) - 0.5) * rough : 0));
        const nx = e[0] * c + f[0] * q,
          ny = e[1] * c + f[1] * q,
          nz = e[2] * c + f[2] * q;
        this.v(P[i][0] + nx * r1, P[i][1] + ny * r1, P[i][2] + nz * r1, nx, ny, nz, uo + (k / sg) * r0 * TAU * us * 1.6, uo * 0.7 + len * us, l0, a0, m0);
      }
    }
    for (let i = 0; i < n - 1; i++)
      for (let k = 0; k < sg; k++) {
        const a = o0 + i * (sg + 1) + k,
          b = a + 1,
          c = a + sg + 1,
          d = c + 1;
        this.i.push(a, b, c, b, d, c);
      }
    if (caps) {
      for (const [i, s] of [
        [n - 1, 1],
        [0, -1],
      ]) {
        const d = D(i).map(v => v * s),
          r0 = typeof R == 'function' ? R(i / (n - 1)) : R;
        const c = this.v(
          P[i][0] + d[0] * r0 * 0.15,
          P[i][1] + d[1] * r0 * 0.15,
          P[i][2] + d[2] * r0 * 0.15,
          ...d,
          uo,
          uo,
          L.planks,
          typeof ao == 'function' ? 1 : ao,
          0.35,
        );
        const o = this.p.length / 3;
        for (let k = 0; k <= sg; k++) {
          const q = o0 + i * (sg + 1) + k;
          this.v(
            this.p[q * 3],
            this.p[q * 3 + 1],
            this.p[q * 3 + 2],
            ...d,
            uo + Math.cos((k / sg) * TAU) * 0.03,
            uo + Math.sin((k / sg) * TAU) * 0.03,
            L.planks,
            0.9,
            0.35,
          );
        }
        for (let k = 0; k < sg; k++) s > 0 ? this.i.push(c, o + k, o + k + 1) : this.i.push(c, o + k + 1, o + k);
      }
    }
  }
  geo() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('normal', new T.BufferAttribute(new Float32Array(this.n), 3));
    g.setAttribute('uv', new T.BufferAttribute(new Float32Array(this.u), 2));
    g.setAttribute('lay', new T.BufferAttribute(new Float32Array(this.l), 3));
    g.setIndex(this.p.length / 3 > 65535 ? new T.BufferAttribute(new Uint32Array(this.i), 1) : new T.BufferAttribute(new Uint16Array(this.i), 1));
    g.computeBoundingSphere();
    return g;
  }
}
export const cellL = []; // every piece of a trench, so that stage.js can leave out those the ground hides
// one set of vertices, many small index lists, so what is behind you costs nothing
export function cells(bl, mat, size = 14, G = new T.Group(), cast = true) {
  const g = bl.geo(),
    p = bl.p,
    ix = bl.i,
    by = new Map();
  for (let i = 0; i < ix.length; i += 3) {
    const a = ix[i] * 3,
      k = Math.floor(p[a] / size) + ',' + Math.floor(p[a + 2] / size);
    let l = by.get(k);
    if (!l) by.set(k, (l = []));
    l.push(ix[i], ix[i + 1], ix[i + 2]);
  }
  const big = p.length / 3 > 65535;
  for (const l of by.values()) {
    const q = new T.BufferGeometry();
    for (const n in g.attributes) q.setAttribute(n, g.attributes[n]);
    q.setIndex(new T.BufferAttribute(big ? new Uint32Array(l) : new Uint16Array(l), 1));
    let x0 = 1e9,
      y0 = 1e9,
      z0 = 1e9,
      x1 = -1e9,
      y1 = -1e9,
      z1 = -1e9;
    for (const i of l) {
      const x = p[i * 3],
        y = p[i * 3 + 1],
        z = p[i * 3 + 2];
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
      z0 = Math.min(z0, z);
      z1 = Math.max(z1, z);
    }
    q.boundingSphere = new T.Sphere(new T.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2);
    const m = new T.Mesh(q, mat);
    m.castShadow = cast;
    m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    G.add(m);
    if (size < 20) cellL.push(m); // bigger pieces stand on open ground
  }
  return G;
}
// trace the trench edge
function contours(g) {
  const segs = new Map(),
    { nx, nz, x0, z0, c, a } = g,
    key = (i, j, e) => (j * nx + i) * 2 + e,
    pt = {};
  const ed = (i, j, e) => {
    const k = key(i, j, e);
    if (!pt[k]) {
      const v0 = a[j * nx + i],
        v1 = e ? a[(j + 1) * nx + i] : a[j * nx + i + 1],
        t = v0 / (v0 - v1);
      pt[k] = [x0 + (i + (e ? 0 : t)) * c, z0 + (j + (e ? t : 0)) * c];
    }
    return k;
  };
  const next = new Map();
  for (let j = 0; j < nz - 1; j++)
    for (let i = 0; i < nx - 1; i++) {
      const A = a[j * nx + i] < 0,
        B = a[j * nx + i + 1] < 0,
        D = a[(j + 1) * nx + i] < 0,
        E = a[(j + 1) * nx + i + 1] < 0,
        m = A | (B << 1) | (E << 2) | (D << 3);
      if (m == 0 || m == 15) continue;
      const n = () => ed(i, j, 0),
        e = () => ed(i + 1, j, 1),
        s = () => ed(i, j + 1, 0),
        w = () => ed(i, j, 1);
      const S = {
        1: [[n, w]],
        2: [[e, n]],
        3: [[e, w]],
        4: [[s, e]],
        5: [
          [n, w],
          [s, e],
        ],
        6: [[s, n]],
        7: [[s, w]],
        8: [[w, s]],
        9: [[n, s]],
        10: [
          [e, n],
          [w, s],
        ],
        11: [[e, s]],
        12: [[w, e]],
        13: [[n, e]],
        14: [[w, n]],
      }[m];
      for (const [p, q] of S) next.set(p(), q());
    }
  const out = [];
  while (next.size) {
    let [k0] = next.keys(); // start of an open line if there is one
    const ends = new Set(next.values());
    for (const k of next.keys())
      if (!ends.has(k)) {
        k0 = k;
        break;
      }
    let k = k0,
      l = [];
    while (next.has(k)) {
      l.push(pt[k]);
      const n = next.get(k);
      next.delete(k);
      k = n;
    }
    l.push(pt[k]);
    if (l.length > 6) out.push(l);
  }
  return out;
}
function resample(l, d) {
  const o = [l[0]];
  let acc = 0;
  for (let i = 1; i < l.length; i++) {
    let [ax, az] = l[i - 1],
      [bx, bz] = l[i],
      L = Math.hypot(bx - ax, bz - az);
    while (acc + L >= d) {
      const t = (d - acc) / L;
      ax += (bx - ax) * t;
      az += (bz - az) * t;
      o.push([ax, az]);
      L = Math.hypot(bx - ax, bz - az);
      acc = 0;
    }
    acc += L;
  }
  return o;
}
export const walls = { B: [], G: [] };
// lumps of stone and clay standing out of the bare cut earth: x, y, z, size, how much light gets there
export const studs = [];
export function trench(kind) {
  const Bk = kind == 'B',
    g = Bk ? F.sB : F.sG,
    floor = Bk ? F.floorB : F.floorG,
    D = Bk ? F.DB : F.DG,
    r = rng(Bk ? 5 : 6);
  const bl = new Bld(),
    we = new Bld(),
    sh = new Bld(),
    fine = new Bld();
  const bagI = [];
  const posts = [];
  // how near a point stands to the water: 0 dry, 0.4 at its edge
  const hole = (x, z) => (Bk ? (Math.abs(x - 5.6) < 0.5 && z > 0.5) || (Math.abs(z - 27.6) < 0.55 && x < -2.3 && x > -3) : z > F.ZG + 0.5 && [12, 33, -8].some(q => Math.abs(x - q) < 0.56));
  const damp = (x, y, z) => 0.4 * clamp(1 - (y - (Bk ? level(x, z) : level(x, z, true) - 0.05)) / WETH);
  // floor
  {
    const c = 0.13,
      x0 = -71,
      x1 = 71,
      z0 = Bk ? -1.4 : F.ZG - 40,
      z1 = Bk ? 47 : F.ZG + 1.6,
      nx = Math.round((x1 - x0) / c),
      nz = Math.round((z1 - z0) / c),
      id = new Int32Array((nx + 1) * (nz + 1)).fill(-1);
    const gt = (i, j) => {
      const k = j * (nx + 1) + i;
      if (id[k] < 0) {
        const x = x0 + i * c,
          z = z0 + j * c,
          s = g.at(x, z),
          y = bedAt(x, z, !Bk);
        const e = 0.15,
          nX = (floor(x - e, z) - floor(x + e, z)) / (2 * e),
          nZ = (floor(x, z - e) - floor(x, z + e)) / (2 * e),
          m = 1 / Math.hypot(nX, 1, nZ);
        id[k] = bl.v(x, y, z, nX * m, m, nZ * m, x * 0.45, z * 0.45, L.mud + damp(x, y, z), 0.3 + 0.42 * ss(0, -0.5, s), 1);
      }
      return id[k];
    };
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const x = x0 + (i + 0.5) * c,
          z = z0 + (j + 0.5) * c;
        if (g.at(x, z) < 0.35) bl.i.push(gt(i, j), gt(i, j + 1), gt(i + 1, j + 1), gt(i, j), gt(i + 1, j + 1), gt(i + 1, j));
      }
    // light it as it lies, not as if it were flat
    const N = new Float32Array(bl.p.length),
      q = bl.p;
    for (let i = 0; i < bl.i.length; i += 3) {
      const a = bl.i[i] * 3,
        b = bl.i[i + 1] * 3,
        c = bl.i[i + 2] * 3,
        ux = q[b] - q[a],
        uy = q[b + 1] - q[a + 1],
        uz = q[b + 2] - q[a + 2],
        vx = q[c] - q[a],
        vy = q[c + 1] - q[a + 1],
        vz = q[c + 2] - q[a + 2],
        nx = uy * vz - uz * vy,
        ny = uz * vx - ux * vz,
        nz = ux * vy - uy * vx;
      for (const k of [a, b, c]) {
        N[k] += nx;
        N[k + 1] += ny;
        N[k + 2] += nz;
      }
    }
    for (let i = 0; i < N.length; i += 3) {
      const m = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1;
      for (let k = 0; k < 3; k++) bl.n[i + k] = N[i + k] / m;
    }
  }
  const lines = contours(g),
    r2 = rng(Bk ? 15 : 16);
  const inPlay = Bk ? (x, z) => x > -15.5 && x < 32 : (x, z) => x > 2 && x < 44 && z > F.ZG - 6;
  const face = (x, y, z, t) => {
    // how far the cut earth stands out from the true line of the wall
    const a = x + z,
      b = x - z;
    let o = (fbm(a * 0.9, y * 1.1 + x * 0.5, 3) - 0.5) * 0.36 + (noise(a * 3.1 + b, y * 3.3) - 0.5) * 0.15;
    const row = Math.floor(y * 3.6 + noise(a * 1.3, b * 1.3) * 1.4),
      ph = noise(row * 7.7, Math.floor(a * 2.2) * 0.7 + b * 0.1) * 6.28;
    o += 0.026 * Math.abs(Math.sin(a * 8.2 + b * 1.7 + ph)) - 0.013; // spade cuts
    const c = noise(a * 8.3 + b * 2.1, y * 8.9),
      d = noise(a * 17 + b * 3, y * 18 + 4);
    o -= 0.055 * ss(0.6, 0.86, c) * (1 - t * 0.3);
    o -= 0.022 * ss(0.55, 0.9, d);
    o += 0.045 * ss(0.68, 0.92, noise(a * 5.2 + 9, y * 5.7 + b * 2));
    if (Bk) {
      const d = Math.hypot(x + 2.72, z - 6.9);
      if (d < 1.1) o = lerp(-0.02 + o * 0.25, o, ss(0.3, 1.1, d));
    }
    return o;
  };
  for (const ln of lines) {
    const P = resample(ln, 0.3);
    if (P.length < 8) continue;
    const n = P.length;
    const nrm = Q => {
      const n = Q.length,
        N = Q.map(p => {
          let [gx, gz] = F.grad(g, p[0], p[1]);
          const m = Math.hypot(gx, gz) || 1;
          return [gx / m, gz / m];
        });
      for (let k = 0; k < 2; k++) {
        const M = N.map((q, i) => {
          const a = N[Math.max(0, i - 1)],
            b = N[Math.min(n - 1, i + 1)];
          let x = a[0] + q[0] * 2 + b[0],
            z = a[1] + q[1] * 2 + b[1];
          const m = Math.hypot(x, z) || 1;
          return [x / m, z / m];
        });
        N.splice(0, n, ...M);
      }
      return N;
    };
    const N = nrm(P);
    const W = { P, N, front: null };
    walls[kind].push(W);
    // the cut wall itself. close work where the player walks, plain work elsewhere
    const Fp = resample(ln, 0.1),
      Fn = nrm(Fp),
      keep = [];
    for (let i = 0; i < Fp.length; i++) {
      const near = inPlay(...Fp[i]);
      if (near || i % 3 == 0 || i == Fp.length - 1) keep.push(i);
    }
    const rows = 24,
      cols = keep.length,
      X = new Float32Array(cols * (rows + 1) * 3),
      base0 = we.p.length / 3;
    for (let q = 0; q < cols; q++) {
      const i = keep[q],
        [x, z] = Fp[i],
        [nx, nz] = Fn[i],
        yf = floor(x, z) - 0.12,
        yt = F.ground(x + nx * 0.35, z + nz * 0.35) + 0.02,
        h = yt - yf;
      for (let k = 0; k <= rows; k++) {
        const t = k / rows,
          y = yf + h * t;
        const off = Math.max(-0.1 + t * 0.13 + face(x, y, z, t) * (1 - t * 0.3), t < 0.86 ? -0.15 : -0.3) + (k == rows ? 0.44 : k == rows - 1 ? 0.1 : 0),
          ox = x + nx * off,
          oz = z + nz * off,
          w = (q * (rows + 1) + k) * 3;
        X[w] = ox;
        X[w + 1] = k == rows ? F.ground(ox, oz) + 0.015 : y + (noise(x * 6 + z * 5, y * 6) - 0.5) * 0.03;
        X[w + 2] = oz;
      }
    }
    const at = (q, k) => {
      const w = (clamp(q, 0, cols - 1) * (rows + 1) + clamp(k, 0, rows)) * 3;
      return [X[w], X[w + 1], X[w + 2]];
    };
    for (let q = 0; q < cols; q++) {
      const i = keep[q],
        [nx, nz] = Fn[i],
        [x, z] = Fp[i];
      const top = (noise(x * 0.7 + 3, z * 0.7) - 0.5) * 0.1,
        lv = Bk ? level(x, z) : level(x, z, true) - 0.05;
      for (let k = 0; k <= rows; k++) {
        const t = k / rows,
          [px, py, pz] = at(q, k),
          a = at(q - 1, k),
          b = at(q + 1, k),
          c = at(q, k - 1),
          d = at(q, k + 1);
        const ux = b[0] - a[0],
          uy = b[1] - a[1],
          uz = b[2] - a[2],
          vx = d[0] - c[0],
          vy = d[1] - c[1],
          vz = d[2] - c[2];
        let mx = uy * vz - uz * vy,
          my = uz * vx - ux * vz,
          mz = ux * vy - uy * vx;
        if (mx * -nx + mz * -nz < 0) {
          mx = -mx;
          my = -my;
          mz = -mz;
        }
        const m = Math.hypot(mx, my, mz) || 1;
        // hollows are darker than ridges
        const av = [(a[0] + b[0] + c[0] + d[0]) / 4 - px, (a[2] + b[2] + c[2] + d[2]) / 4 - pz],
          cv = -(av[0] * nx + av[1] * nz);
        const cav = clamp(1 - Math.max(0, cv) * 16, 0.45, 1) * clamp(1 + Math.max(0, -cv) * 6, 1, 1.25);
        const loam = ss(0.8 + top, 0.88 + top, t);
        if (k > 2 && k < rows - 1 && inPlay(x, z) && !hole(px, pz) && r2() < (t > 0.55 ? 0.075 : 0.03)) {
          const big = t > 0.62 ? 0.034 : 0.012,
            s0 = 0.012 + big * Math.pow(r2(), 2.4);
          studs.push([px + nx * s0 * 0.25 + r2.s() * 0.03, py + r2.s() * 0.04, pz + nz * s0 * 0.25 + r2.s() * 0.03, s0, lerp(0.55, 1.05, t) * clamp(cav, 0.65, 1.1)]);
        }
        we.v(
          px,
          py,
          pz,
          mx / m,
          my / m,
          mz / m,
          Bk ? 0 : ss(0.38, 0.52, noise(x * 0.4, z * 0.4 + 5)),
          0,
          L.wall + (k < 12 ? 0.4 * clamp(1 - (py - lv) / WETH) : 0),
          lerp(0.3, 0.98, Math.pow(t, 1.05)) * cav,
          Math.max(lerp(1.0, 0.2, ss(0, 0.5, t)), loam * 0.62),
        );
      }
    }
    for (let q = 0; q < cols - 1; q++)
      for (let k = 0; k < rows; k++) {
        const a = base0 + q * (rows + 1) + k,
          b = a + rows + 1;
        we.quad(a + 1, b + 1, b, a);
      }
    {
      let pr = null;
      for (let i = 0; i < n; i++) {
        const [x, z] = P[i],
          [nx, nz] = N[i],
          yf = floor(x, z) - 0.3,
          yt = F.ground(x + nx * 0.66, z + nz * 0.66) - 0.03;
        const o = [0.4, 0.46, 0.64, 1.3].map((o, k) =>
          sh.v(x + nx * o, k < 3 ? lerp(yf, yt, k / 2) : F.ground(x + nx * o, z + nz * o) - 0.1, z + nz * o, 0, 1, 0, 0, 0, 0, 1, 0),
        );
        if (pr) for (let k = 0; k < 3; k++) sh.quad(pr[k + 1], o[k + 1], o[k], pr[k]);
        pr = o;
      }
    }
    // what holds it up: iron, planks, woven hurdles, sandbags or nothing, in stretches between rough poles
    let i = 1;
    while (i < n - 6) {
      const len = r.i(8, 14),
        e = Math.min(n - 2, i + len);
      const front = N[i][1] < -0.7;
      const roll = r(),
        mid = P[Math.min(n - 1, i + 4)],
        play = inPlay(...mid);
      const jackHere = Bk && P.slice(i, e + 1).some(q => Math.hypot(q[0] + 2.72, q[1] - 6.9) < 1.0);
      const type = jackHere
        ? 'bare'
        : Bk
          ? roll < 0.2
            ? 'iron'
            : roll < 0.45
              ? 'planks'
              : roll < 0.66
                ? 'hurdle'
                : roll < 0.84
                  ? 'bags'
                  : 'bare'
          : roll < 0.52
            ? 'planks'
            : roll < 0.8
              ? 'hurdle'
              : 'iron';
      let q1 = e;
      for (let q = i + 1; q <= e; q++)
        if (N[q][0] * N[i][0] + N[q][1] * N[i][1] < 0.86) {
          q1 = q - 1;
          break;
        }
      if (q1 - i >= 4) {
        const lo = 0.03,
          hi = type == 'iron' ? r.r(1.2, 1.6) : type == 'bags' ? r.r(1.1, 1.75) : r.r(1.35, Bk ? 1.8 : 2.1),
          off = -0.17;
        const pt = (q, o, y) => {
          const a = Math.floor(q),
            f = q - a,
            A = P[a],
            B = P[Math.min(n - 1, a + 1)],
            Na = N[a],
            Nb = N[Math.min(n - 1, a + 1)],
            x = lerp(A[0], B[0], f),
            z = lerp(A[1], B[1], f),
            nx = lerp(Na[0], Nb[0], f),
            nz = lerp(Na[1], Nb[1], f);
          return [x + nx * o, floor(x, z) + y, z + nz * o];
        };
        if (type == 'iron') {
          // sheets, each hung a little crooked
          let q = i;
          while (q < q1) {
            const w = Math.min(3, q1 - q),
              dy = r.s() * 0.09,
              tl = r.s() * 0.05,
              ou = r.r(0, 0.05),
              h = hi + r.s() * 0.12,
              uo = r() * 3;
            let pa = -1,
              pb = -1,
              pm = -1;
            const st = w * 4;
            for (let k = 0; k <= st; k++) {
              const u = q + (k / st) * w,
                cor = Math.sin((((k / st) * w * 0.3) / 0.076) * TAU) * 0.0,
                y0 = lo + dy + tl * (k / st - 0.5),
                [nx, nz] = N[Math.round(u)] || N[q],
                A0 = pt(u, off - ou + cor, y0),
                B0 = pt(u, off - ou + 0.05 + cor, y0 + h + Math.sin(k * 1.7 + uo) * 0.008),
                A = bl.v(...A0, -nx, 0, -nz, uo + u * 0.3 * 0.75, uo, L.iron + damp(...A0), 0.36, 1),
                gap = hole(A0[0], A0[2]),
                mt = 0.45 / h,
                M0 = A0.map((q, i) => lerp(q, B0[i], mt)),
                Mv = bl.v(...M0, -nx, 0, -nz, uo + u * 0.3 * 0.75, uo + 0.45 * 0.75, L.iron + damp(...M0), lerp(0.36, 0.85, mt), lerp(1, 0.25, mt)),
                Bv = bl.v(...B0, -nx, 0.05, -nz, uo + u * 0.3 * 0.75, uo + h * 0.75, L.iron, 0.85, 0.25);
              if (pa >= 0 && !gap) {
                bl.quad(pb, Bv, Mv, pm);
                bl.quad(pm, Mv, A, pa);
              }
              pa = gap ? -1 : A;
              pm = Mv;
              pb = Bv;
            }
            q += w;
          }
        }
        if (type == 'planks') {
          let y = lo;
          while (y < hi) {
            const w = r.r(0.13, 0.22);
            if (r() < 0.09) {
              y += w;
              continue;
            }
            const s0 = i + (r() < 0.25 ? r.i(0, 2) : 0) - r() * 0.4,
              s1 = q1 - (r() < 0.25 ? r.i(0, 2) : 0) + r() * 0.4,
              o0 = r.r(-0.03, 0.012),
              bow = r.s() * 0.035,
              tilt = r.s() * 0.022,
              sl = r.s() * 0.05,
              uo = r() * 4,
              th = 0.03,
              m = Math.max(3, Math.round((s1 - s0) * 1.2)),
              v0 = r.i(0, 8) / 9 + 0.008,
              snap = r() < 0.07 ? r.r(0.3, 0.7) : 9,
              age = r.r(0.62, 1.12);
            let pa = null;
            for (let k = 0; k <= m; k++) {
              const t = k / m;
              if (t > snap) break;
              const u = clamp(lerp(s0, s1, t), 0, n - 1),
                [nx, nz] = N[Math.round(u)],
                yy = y + sl * (t - 0.5) + Math.sin(t * 9 + uo) * 0.004,
                f = off + o0 + bow * Math.sin(t * Math.PI);
              const vs = [
                [f + th, yy, 0],
                [f, yy, 1],
                [f + tilt, yy + w, 1],
                [f + tilt + th, yy + w, 0],
              ].map(([o, h2, fr], j) => {
                const q = pt(u, o, h2);
                const e = j == 1 || j == 2 ? 1 : 0.25;
                return bl.v(
                  ...q,
                  -nx * e,
                  j == 3 ? 0.9 : j == 0 ? -0.9 : j == 2 ? 0.18 : -0.12,
                  -nz * e,
                  v0 + (j > 1 ? 0.092 : 0),
                  uo + u * 0.3 * 0.5,
                  L.planks + damp(...q),
                  age * lerp(0.36, 0.95, y / 2) * (j == 0 ? 0.55 : j == 3 ? 0.8 : 1),
                  lerp(0.95, 0.16, ss(0, 1.0, y)),
                );
              });
              if (pa) {
                for (let j = 0; j < 3; j++) bl.quad(pa[j + 1], vs[j + 1], vs[j], pa[j]);
              }
              pa = vs;
            }
            y += w + r.r(0.004, 0.028);
          }
        }
        if (type == 'hurdle') {
          const st = [];
          for (let u = i; u <= q1 + 0.01; u += 1.05) st.push(u);
          const dy = play ? 0.0265 : 0.07;
          for (let y = lo + 0.02, k = 0; y < hi; y += dy * r.r(0.85, 1.2), k++) {
            const s0 = i - 0.12 - r() * r() * 0.6,
              s1 = st[st.length - 1] + 0.12 + r() * r() * 0.6,
              pts = [],
              R0 = (play ? 1 : 1.9) * r.r(0.0105, 0.0165),
              m = Math.max(4, Math.round((s1 - s0) * (play ? 1.9 : 1)));
            const par = k % 2 ? 1 : -1,
              jy = r.s() * 0.012,
              skew = r.s() * 0.03;
            for (let q = 0; q <= m; q++) {
              const u = clamp(lerp(s0, s1, q / m), 0, n - 1.01);
              pts.push(pt(u, off - 0.012 + 0.021 * par * Math.cos(((u - i) / 1.05) * Math.PI), y + jy + skew * (q / m - 0.5) + Math.sin(u * 2.3 + k) * 0.007));
            }
            fine.tube(pts, t => R0 * (1 - 0.35 * t), play ? 5 : 3, y < 0.7 ? (a, b, c) => L.bark + damp(a, b, c) : L.bark, lerp(0.42, 0.95, y / 1.8), lerp(0.9, 0.12, ss(0, 0.9, y)), 1.4, 0.3, false, r);
          }
          for (const u of st) {
            const a = pt(u, off - 0.01, -0.05),
              b = pt(u, off + 0.03, hi + r.r(0.04, 0.28));
            bl.tube(
              [a, [(a[0] + b[0]) / 2 + r.s() * 0.01, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 + r.s() * 0.01], b],
              t => 0.022 * (1 - 0.25 * t),
              6,
              (a, b, c) => L.bark + damp(a, b, c) * 0.6,
              t => lerp(0.5, 1, t),
              t => lerp(0.9, 0.15, t),
              1.2,
              0.3,
              true,
              r,
            );
          }
        }
        if (type == 'bags') {
          const R1 = Math.floor(hi / 0.122),
            L0 = (q1 - i) * 0.3;
          for (let k = 0; k < R1; k++) {
            let d = (k % 2 ? 0.235 : 0) - 0.05;
            while (d < L0) {
              const u = clamp(i + d / 0.3, 0, n - 1.01),
                q = pt(u, -0.13 + k * 0.011, 0.055 + k * 0.122),
                [nx, nz] = N[Math.round(u)];
              const inl = clamp(1 - (Math.abs(q[0]) - 40) / 20);
              if (r() > 0.015 && inl > 0)
                bagI.push([
                  q[0] + nx * r.s() * 0.012,
                  q[1],
                  q[2] + nz * r.s() * 0.012,
                  Math.atan2(nx, nz) + r.s() * 0.09,
                  r.s() * 0.07,
                  r.s() * 0.05,
                  r.r(0.95, 1.06),
                  k,
                  lerp(0.55, 1, k / R1),
                ]);
              d += r.r(0.44, 0.5);
            }
          }
        }
        if (type != 'bare' && type != 'bags')
          for (let q = i; q <= q1; q += r.i(3, 4)) {
            const h = hi + r.r(0.05, 0.4),
              le = r.s() * 0.05,
              li = r.s() * 0.04,
              R0 = r.r(0.038, 0.056),
              a = pt(q, off - 0.055, -0.1),
              b = pt(clamp(q + le * 3, 0, n - 1.01), off - 0.055 + li + 0.02, h);
            const m = [lerp(a[0], b[0], 0.5) + r.s() * 0.014, lerp(a[1], b[1], 0.5), lerp(a[2], b[2], 0.5) + r.s() * 0.014];
            if (hole(m[0], m[2])) {
              r();
              r(); // the same luck as before for everything after this
              continue;
            }
            const a1 = a.map((q, i) => lerp(q, m[i], clamp(0.62 / Math.max(0.7, m[1] - a[1]))));
            bl.tube(
              play ? [a, a1, m, b] : [a, m, b],
              t => R0 * (1.08 - 0.22 * t),
              play ? 9 : 6,
              (a, b, c) => L.bark + damp(a, b, c) * (play ? 1 : 0.5),
              t => lerp(0.42, 1, t),
              t => lerp(1, 0.18, ss(0, 0.6, t)),
              1.1,
              0.22,
              true,
              r,
            );
          }
      }
      i = q1 + 1 + (r() < 0.3 ? 2 : 0);
    }
    // field telephone lines pegged along the wall
    if (play_(P, inPlay))
      for (let c = 0; c < 2; c++) {
        let pts = [];
        const y0 = (Bk ? 1.62 : 1.9) + c * 0.055 + r.s() * 0.02;
        let q = 2 + c * 3;
        while (q < n - 2) {
          const seg = r.i(5, 9),
            yA = y0 + r.s() * 0.05;
          for (let k = 0; k < seg && q < n - 2; k++, q++) {
            const t = k / seg,
              [nx, nz] = N[q],
              s = 4 * t * (1 - t);
            pts.push([P[q][0] + nx * -0.215, floor(P[q][0], P[q][1]) + yA - s * r.r(0.05, 0.08), P[q][1] + nz * -0.215]);
          }
        }
        if (pts.length > 4) fine.tube(pts, 0.0031, 3, L.mud, 0.7, 0, 3, 0, false, r);
      }
    // sandbags along the lip, laid like bricks
    {
      const Q = resample(ln, 0.47),
        m = Q.length;
      for (let k = 0; k < 4; k++) {
        let q = 0;
        for (let i = 1; i < m - 1; i++) {
          let [px, pz] = Q[i];
          const [bx, bz] = Q[i + 1] || Q[i];
          if (k % 2) {
            px = (px + bx) / 2;
            pz = (pz + bz) / 2;
          }
          if (Math.abs(px) > 60) continue;
          let [nx, nz] = F.grad(g, px, pz);
          const mm = Math.hypot(nx, nz) || 1;
          nx /= mm;
          nz /= mm;
          const front = nz * (Bk ? -1 : 1) > 0.35,
            lay = front ? (Bk ? 3 : 4) : pz < 8 || !Bk ? 2 : noise(px, pz) > 0.55 ? 1 : 0;
          if (k >= lay || r() < 0.03 + k * 0.05) continue;
          if (Bk && front && pz < 0 && LADX.some(l => Math.abs(px - l) < 0.62)) continue;
          const o = 0.2 + k * 0.045,
            x = px + nx * o,
            z = pz + nz * o,
            y = F.ground(px + nx * 0.4, pz + nz * 0.4) - 0.015 + k * 0.128,
            ry = Math.atan2(nx, nz);
          bagI.push([x, y, z, ry + r.s() * 0.1, r.s() * 0.06, r.s() * 0.05, r.r(0.97, 1.1), k]);
          if (front && k < 2)
            bagI.push([px + nx * (o + 0.29), y - 0.02 - k * 0.01, pz + nz * (o + 0.29), ry + r.s() * 0.2, r.s() * 0.1, r.s() * 0.08, r.r(0.95, 1.1), k]);
        }
      }
    }
  }
  // boards underfoot
  const S = Bk ? F.segB : F.segG;
  const doneB = new Set();
  for (const s of S) {
    const Ln = Math.hypot(s.bx - s.ax, s.bz - s.az),
      dx = (s.bx - s.ax) / Ln,
      dz = (s.bz - s.az) / Ln;
    if (Math.abs(s.ax) > 58) continue;
    for (let d = 0.1; d < Ln - 0.3; d += 1.86) {
      if (r() < (Bk ? 0.08 : 0.03)) continue;
      const m = Math.min(0.93, (Ln - d) / 2),
        cx = s.ax + dx * (d + m),
        cz = s.az + dz * (d + m),
        y = floor(cx, cz) + 0.075 + r.s() * 0.012,
        ro = r.s() * 0.05,
        tl = r.s() * 0.035;
      const X = [dx * Math.cos(ro) - dz * Math.sin(ro), tl, dz * Math.cos(ro) + dx * Math.sin(ro)],
        Zx = [-X[2], r.s() * 0.04, X[0]],
        Y = [0, 1, 0];
      const off = Bk ? r.s() * 0.05 : 0;
      BOARDS[kind].push({ x: cx, y, z: cz, X, Z: Zx, m, off });
      for (const sd of [-0.2, 0.2])
        bl.box(cx + Zx[0] * (sd + off), y - 0.03 + Zx[1] * sd, cz + Zx[2] * (sd + off), m * 2 - 0.06, 0.06, 0.06, [X, Y, Zx], L.planks + damp(cx, y - 0.03, cz), 0.4, 0.95);
      const nS = Math.floor((m * 2) / 0.125);
      for (let k = 0; k < nS; k++) {
        if (r() < 0.05) continue;
        const t = -m + 0.07 + k * 0.125;
        bl.box(
          cx + X[0] * t + Zx[0] * off,
          y + 0.012 + X[1] * t + r.s() * 0.004,
          cz + X[2] * t + Zx[2] * off,
          0.082,
          0.024,
          0.56 + r.s() * 0.02,
          [X, Y, Zx],
          L.planks + damp(cx, y + 0.012 + X[1] * t, cz),
          0.62,
          0.62,
          0.5,
        );
      }
    }
  }
  // fire step
  for (let k = -5; k < 5; k++) {
    const x0 = (Bk ? k * F.BP : k * F.GP + 4) + 0.7,
      x1 = x0 + (Bk ? 7.6 : 8.6),
      z = Bk ? -0.7 : F.ZG + 0.8,
      h = Bk ? 0.46 : 0.5;
    for (let x = x0; x < x1; x += 1.25) {
      const w = Math.min(1.23, x1 - x),
        y = floor(x + w / 2, z);
      bl.box(x + w / 2, y + h - 0.025, z, w, 0.05, 0.5, null, L.planks, 0.72, 0.5, 0.5);
      bl.box(x + w / 2, y + h / 2 - 0.05, z + (Bk ? 0.24 : -0.24), w, h - 0.05, 0.03, null, (a, b, c) => L.planks + damp(a, b, c), 0.5, 0.85, 0.5);
      bl.box(x + 0.05, y + h / 2, z + (Bk ? 0.27 : -0.27), 0.07, h, 0.05, null, (a, b, c) => L.planks + damp(a, b, c), 0.5, 0.9, 0.5);
    }
  }
  return { bl, bagI, posts, we, sh, fine };
}
const play_ = (P, f) => P.some(p => f(p[0], p[1]));
export const LADX = [15.2, 17.9, 20.6];
export function bagGeo(nu = 16, nv = 9) {
  const p = [],
    u = [],
    l = [],
    ix = [];
  const e = (v, q) => Math.sign(v) * Math.pow(Math.abs(v), q);
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const a = (i / nu) * TAU,
        b = (j / nv - 0.5) * Math.PI,
        cb = e(Math.cos(b), 0.38),
        sb = e(Math.sin(b), 0.62),
        ca = e(Math.cos(a), 0.42),
        sa = e(Math.sin(a), 0.62);
      let x = 0.252 * cb * ca,
        z = 0.142 * cb * sa,
        y = 0.07 * sb;
      const end = Math.abs(x) / 0.252,
        cor = Math.abs(ca) * Math.abs(sa); // slumped in the middle, pinched where it is sewn, ears at the corners
      y *= 1 - 0.34 * ss(0.72, 1, end) * (1 - cor * 0.4);
      y += 0.01 * Math.cos(x * 10) - 0.012 + 0.007 * (noise((i % nu) * 1.9 + j * 0.7, j * 2.3) - 0.5) * 2;
      z *= 1 - 0.1 * ss(0.6, 1, end) + 0.05 * (noise((i % nu) * 2.7, j * 1.7 + 4) - 0.5);
      x *= 1 + 0.045 * cor * ss(0.6, 1, end) + 0.02 * (noise((i % nu) * 1.3 + 8, j) - 0.5);
      p.push(x, y, z);
      u.push(x * 5.6 + 0.5 + z * 0.8, z * 5.6 + y * 5.2 + 0.5);
      l.push(L.sack, 0.5 + 0.5 * clamp((y / 0.07) * 0.5 + 0.5), 0.36);
    }
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i,
        b = a + 1,
        c = a + nu + 1,
        d = c + 1;
      ix.push(a, c, b, b, c, d);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
  g.setAttribute('lay', new T.Float32BufferAttribute(l, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  const n = g.attributes.normal;
  for (let j = 0; j <= nv; j++) {
    const a = j * (nu + 1),
      b = a + nu;
    const x = n.getX(a) + n.getX(b),
      y = n.getY(a) + n.getY(b),
      z = n.getZ(a) + n.getZ(b),
      m = Math.hypot(x, y, z) || 1;
    n.setXYZ(a, x / m, y / m, z / m);
    n.setXYZ(b, x / m, y / m, z / m);
  }
  return g;
}
export function bags(list, mat, r = rng(21)) {
  // split by stretch, and three shapes by distance
  const L3 = [bagGeo(), bagGeo(8, 4), bagGeo(5, 3)],
    by = {};
  {
    // far off, on a weak computer: a plain block
    const g = new T.BoxGeometry(0.47, 0.12, 0.26);
    g.translate(0, -0.006, 0);
    g.setAttribute('lay', new T.Float32BufferAttribute(Array.from({ length: 24 }, () => [L.sack, 0.8, 0.36]).flat(), 3));
    L3.push(g);
  }
  for (const b of list) {
    const k = Math.floor(b[0] / 12) + ',' + Math.floor(b[2] / 12);
    (by[k] = by[k] || []).push(b);
  }
  const o = new T.Object3D(),
    G = new T.Group();
  for (const k in by) {
    const A = by[k],
      t = new Float32Array(A.length * 4),
      im = new T.InstancedBufferAttribute(t, 4),
      gs = L3.map(g => {
        const q = new T.BufferGeometry();
        for (const n in g.attributes) q.setAttribute(n, g.attributes[n]);
        q.setIndex(g.index);
        q.setAttribute('itint', im);
        return q;
      }),
      m = new T.InstancedMesh(gs[1], mat, A.length);
    A.forEach((b, i) => {
      o.position.set(b[0], b[1], b[2]);
      o.rotation.set(b[4], b[3], b[5], 'YXZ');
      o.scale.set(b[6], b[6] * r.r(0.92, 1.12), b[6]);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      const v = r.r(0.66, 1.12) * (b[8] || 1);
      t[i * 4] = v * r.r(0.94, 1.04);
      t[i * 4 + 1] = v;
      t[i * 4 + 2] = v * r.r(0.9, 1.04);
      r();
      const ger = b[2] < -100,
        inn = (ger ? F.sG : F.sB).at(b[0], b[2]) < 0.1;
      t[i * 4 + 3] = inn ? -clamp(1 - (b[1] - level(b[0], b[2], ger) - 0.02) / WETH) : 0;
    });
    m.receiveShadow = true;
    m.computeBoundingSphere();
    G.add(m);
    bagL.push({ m, gs });
  }
  return G;
}
export const bagL = [];
export function bagLod(c, low) {
  for (const { m, gs } of bagL) {
    const s = m.boundingSphere,
      d = Math.hypot(s.center.x - c.x, s.center.z - c.z) - s.radius;
    const g = gs[d < 1.5 && !low ? 0 : d < 17 ? 1 : low && d > 34 ? 3 : 2];
    if (m.geometry !== g) m.geometry = g;
    m.castShadow = d < (low ? 7 : 14);
  }
}
