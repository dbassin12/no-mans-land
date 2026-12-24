// what lay about in the two trenches: standing water, petrol cans, tins, tools, a dead pump, washing, bombs. all placed by hand
import * as T from 'three';
import * as F from './field.js';
import { level, bedAt, BOARDS } from './world.js';
import { L, SIDE, patch } from './gfx.js';
import { rng, clamp, lerp, TAU } from './util.js';
const r = rng(1916),
  O = new T.Object3D(),
  V = new T.Vector3(),
  M3 = new T.Matrix3();
// ---- a collector for small painted, metal, wooden and cloth things: one draw for all of them
const WOOD = 1,
  CLOTH = 2;
export class Kit {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
    this.k = [];
    this.i = [];
    this.m = new T.Matrix4();
    this.look([0.2, 0.2, 0.2]).at(0, 0, 0);
  }
  at(x, y, z, ry = 0, rx = 0, rz = 0, s = 1) {
    O.position.set(x, y, z);
    O.rotation.set(rx, ry, rz, 'YXZ');
    O.scale.setScalar(s);
    O.updateMatrix();
    this.m.copy(O.matrix);
    return this;
  }
  look(c, rough = 0.8, metal = 0, mud = 0.5, kind = 0) {
    this.col = c;
    this.sf = [rough, metal, mud, kind];
    return this;
  }
  // points and faces of one smooth piece
  part(P, I, N) {
    if (!N) {
      N = P.map(() => [0, 0, 0]);
      for (let i = 0; i < I.length; i += 3) {
        const [a, b, c] = [P[I[i]], P[I[i + 1]], P[I[i + 2]]],
          u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
          v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
          n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        for (const k of [I[i], I[i + 1], I[i + 2]]) for (let j = 0; j < 3; j++) N[k][j] += n[j];
      }
    }
    const o = this.p.length / 3;
    M3.getNormalMatrix(this.m);
    P.forEach((q, i) => {
      V.set(q[0], q[1], q[2]).applyMatrix4(this.m);
      this.p.push(V.x, V.y, V.z);
      const ger = V.z < -100,
        fl = ger ? F.floorG(V.x, V.z) : F.floorB(V.x, V.z),
        ao = (ger ? F.sG : F.sB).at(V.x, V.z) > 0.6 ? 1 : lerp(0.36, 1, Math.pow(clamp((V.y - fl) / 2.2), 0.8));
      V.set(...N[i])
        .applyMatrix3(M3)
        .normalize();
      this.n.push(V.x, V.y, V.z);
      const sh = q[3] ?? 1; // a point may bring its own shade
      this.c.push(this.col[0] * sh, this.col[1] * sh, this.col[2] * sh, ao * Math.min(1, sh));
      this.k.push(...this.sf);
    });
    for (const i of I) this.i.push(o + i);
    return this;
  }
  loft(R, wrap = true) {
    const P = R.flat(),
      m = R[0].length,
      I = [];
    for (let j = 0; j < R.length - 1; j++)
      for (let i = 0; i < (wrap ? m : m - 1); i++) {
        const a = j * m + i,
          b = j * m + ((i + 1) % m);
        I.push(a, a + m, b, b, a + m, b + m);
      }
    return this.part(P, I);
  }
  cap(R, up = 1, dy = 0) {
    const n = R.length,
      c = [0, 1, 2].map(k => R.reduce((s, q) => s + q[k], 0) / n);
    c[1] += dy;
    const I = [];
    for (let i = 0; i < n; i++) up > 0 ? I.push(n, (i + 1) % n, i) : I.push(n, i, (i + 1) % n);
    return this.part([...R, c], I);
  }
  ring(rad, y, n = 10) {
    return Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TAU) * rad, y, Math.sin((i / n) * TAU) * rad]);
  }
  lathe(pr, n = 10) {
    return this.loft(pr.map(q => this.ring(Math.max(q[0], 1e-4), q[1], n)));
  }
  tube(P, R, n = 6, flat = 1) {
    const G = P.map((p, i) => {
      const a = P[Math.max(0, i - 1)],
        b = P[Math.min(P.length - 1, i + 1)],
        d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        l = Math.hypot(...d) || 1,
        [x, y, z] = d.map(q => q / l),
        t = Math.abs(y) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      let e = [y * t[2] - z * t[1], z * t[0] - x * t[2], x * t[1] - y * t[0]];
      const m = Math.hypot(...e);
      e = e.map(q => q / m);
      const f = [y * e[2] - z * e[1], z * e[0] - x * e[2], x * e[1] - y * e[0]],
        q = typeof R == 'function' ? R(i / (P.length - 1)) : R;
      return Array.from({ length: n }, (_, k) => {
        const c = Math.cos((k / n) * TAU) * q,
          s = Math.sin((k / n) * TAU) * q * flat;
        return [p[0] + e[0] * c + f[0] * s, p[1] + e[1] * c + f[1] * s, p[2] + e[2] * c + f[2] * s];
      });
    });
    return this.loft(G);
  }
  sheet(nu, nv, f) {
    const P = [],
      I = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(f(i / nu, j / nv));
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = j * (nu + 1) + i,
          c = a + nu + 1;
        I.push(a, c, a + 1, a + 1, c, c + 1);
      }
    return this.part(P, I);
  }
  box(x, y, z, w, h, d) {
    for (const [n, u, v] of [
      [0, 1, 2],
      [1, 2, 0],
      [2, 0, 1],
    ])
      for (const s of [-1, 1]) {
        const D = [w / 2, h / 2, d / 2],
          P = [],
          N = [];
        for (const [a, b] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ]) {
          const q = [x, y, z];
          q[n] += s * D[n];
          q[u] += a * D[u];
          q[v] += b * D[v];
          P.push(q);
          const m = [0, 0, 0];
          m[n] = s;
          N.push(m);
        }
        this.part(P, s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2], N);
      }
    return this;
  }
  geo() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('normal', new T.BufferAttribute(new Float32Array(this.n), 3));
    g.setAttribute('kc', new T.BufferAttribute(new Float32Array(this.c), 4));
    g.setAttribute('ks', new T.BufferAttribute(new Float32Array(this.k), 4));
    g.setIndex(this.i);
    return g;
  }
}
const kitM = () =>
  patch(new T.MeshStandardMaterial({ side: T.DoubleSide }), {
    key: 'things',
    vpars: 'attribute vec4 kc,ks;varying vec4 vC,vK;varying vec3 vNw;',
    vert: 'vC=kc;vK=ks;vNw=normal;',
    fpars: `uniform sampler2DArray envC,envN;varying vec4 vC,vK;varying vec3 vNw;vec2 gN,gX,gY;float gR,gM;${SIDE}`,
    surf: `{vec3 dX=dFdx(vW),dY=dFdy(vW);Sd q=sd_(maj(abs(vNw)),vW,dX,dY);float kd=floor(vK.w+.5);vec3 col=vC.rgb;gR=vK.x;gM=vK.y;gX=q.x;gY=q.y;gN=vec2(0.);
 float g=textureGrad(envC,vec3(q.u*2.3,0.),q.x*2.3,q.y*2.3).g/.094,f=textureGrad(envC,vec3(q.u*9.,1.),q.x*9.,q.y*9.).g/.072;
 if(kd>1.5){vec4 n=textureGrad(envN,vec3(q.u*5.,7.),q.x*5.,q.y*5.);float c=textureGrad(envC,vec3(q.u*5.,7.),q.x*5.,q.y*5.).g/.117;col*=(.35+.65*c)*(.8+.2*g);gN=(n.xy*2.-1.)*.55;}
 else if(kd>.5){col*=.4+.6*textureGrad(envC,vec3(q.u.yx*1.6,5.),q.x.yx*1.6,q.y.yx*1.6).g/.077;}
 else{float ru=smoothstep(1.12,1.62,g*.62+f*.5);col=mix(col*(.82+.18*f),vec3(.098,.042,.018)*(.55+.5*f),ru*step(.001,vK.y));gM*=1.-ru*.85;gR=mix(gR,.86,ru);}
 float md=smoothstep(1.55-vK.z*1.25,1.95-vK.z*1.25,g*.75+f*.35+max(vNw.y,0.)*.12);col=mix(col,vec3(.078,.058,.036)*(.65+.35*f),md*.92);gR=mix(gR,.74,md);gM*=1.-md;diffuseColor.rgb=col;}`,
    rough: 'gR',
    metal: 'gM',
    norm: 'normal=bumpg(normal,-vViewPosition,gX,gY,gN);',
    ao: 'vC.a',
  });
// ---- colours
const TIN = [0.3, 0.285, 0.25],
  GREEN = [0.052, 0.066, 0.036],
  RED = [0.16, 0.026, 0.016],
  IRON = [0.045, 0.042, 0.038],
  KHAKI = [0.15, 0.112, 0.058],
  ASH = [0.15, 0.115, 0.07],
  PAPER = [0.34, 0.29, 0.2],
  WOOL = [0.17, 0.16, 0.14],
  FELD = [0.085, 0.098, 0.078];
const dim = (c, k) => c.map(v => v * k); // lighter or darker, same colour
const rr = (w, d, q, y, dx = 0) => {
  const o = [];
  for (const [sx, sz, a0] of [
    [1, 1, 0],
    [-1, 1, 1],
    [-1, -1, 2],
    [1, -1, 3],
  ])
    for (const t of [0, 0.5, 1]) {
      const a = (a0 + t) * (Math.PI / 2);
      o.push([dx + sx * (w / 2 - q) + Math.cos(a) * q, y, sz * (d / 2 - q) + Math.sin(a) * q]);
    }
  return o;
};
// two gallon petrol can, the kind the drinking water came up in
function can(k, x, y, z, ry, col = GREEN, rx = 0, rz = 0) {
  k.at(x, y, z, ry, rx, rz).look(col, 0.55, 0.25, 0.62);
  k.loft([rr(0.232, 0.15, 0.02, 0), rr(0.238, 0.156, 0.02, 0.006), rr(0.238, 0.156, 0.02, 0.014), rr(0.23, 0.148, 0.02, 0.018), rr(0.23, 0.148, 0.02, 0.272)]);
  k.loft([rr(0.237, 0.155, 0.02, 0.272), rr(0.237, 0.155, 0.02, 0.281), rr(0.215, 0.133, 0.02, 0.29)]).cap(rr(0.215, 0.133, 0.02, 0.29), 1, 0.003);
  for (const s of [-1, 1]) {
    for (const yy of [0.055, 0.235]) k.box(0, yy, s * 0.0745, 0.17, 0.007, 0.004);
    for (const xx of [-0.085, 0.085]) k.box(xx, 0.145, s * 0.0745, 0.007, 0.187, 0.004);
  }
  k.tube(
    [
      [-0.088, 0.288, 0],
      [-0.08, 0.318, 0],
      [-0.055, 0.327, 0],
      [0.01, 0.327, 0],
      [0.032, 0.318, 0],
      [0.038, 0.288, 0],
    ],
    0.007,
    5,
  );
  k.look([0.24, 0.16, 0.06], 0.42, 0.75, 0.4);
  k.m.multiply(new T.Matrix4().makeTranslation(0.078, 0.288, 0));
  k.lathe(
    [
      [0.016, 0],
      [0.016, 0.014],
      [0.022, 0.014],
      [0.022, 0.03],
      [0.0001, 0.031],
    ],
    9,
  );
}
// an empty jam or bully beef tin, opened with a jack knife
function tin(k, x, y, z, ry, rx, rz, kind) {
  k.at(x, y, z, ry, rx, rz).look(TIN, 0.5, 0.55, 0.52);
  if (kind) {
    const a = rr(0.094, 0.056, 0.013, 0),
      b = rr(0.08, 0.045, 0.012, 0.088);
    k.loft([a, b]).cap(a, -1);
    k.look([0.05, 0.036, 0.022], 0.6, 0.2, 0.3).loft([rr(0.077, 0.042, 0.012, 0.088), rr(0.086, 0.05, 0.012, 0.01)]);
    k.cap(rr(0.086, 0.05, 0.012, 0.012), 1);
    k.look(TIN, 0.45, 0.6, 0.4).sheet(3, 2, (u, v) => [(u - 0.5) * 0.074, 0.088 + v * 0.032, -0.022 + v * (0.01 - v * 0.028)]);
  } else {
    k.lathe([
      [0.0365, 0],
      [0.0385, 0.002],
      [0.037, 0.006],
      [0.037, 0.1],
      [0.0385, 0.104],
    ]).cap(k.ring(0.0365, 0.001), -1);
    k.look([0.05, 0.034, 0.02], 0.6, 0.2, 0.3).lathe([
      [0.0365, 0.104],
      [0.0355, 0.01],
    ]);
    k.cap(k.ring(0.0355, 0.012), 1);
    if (r() < 0.55)
      k.look(r() < 0.5 ? [0.27, 0.2, 0.12] : [0.2, 0.075, 0.045], 0.95, 0, 0.62).lathe([
        [0.0377, 0.02 + r() * 0.012],
        [0.0377, 0.074 + r() * 0.012],
      ]);
    const h = k.m.clone();
    k.m.multiply(new T.Matrix4().makeTranslation(0, 0.104, -0.036)).multiply(new T.Matrix4().makeRotationX(-r.r(0.9, 2)));
    k.look(TIN, 0.45, 0.6, 0.4).part(
      [[0, 0, 0.036], ...k.ring(0.036, 0).map(q => [q[0], 0, q[2] + 0.036])],
      Array.from({ length: 10 }, (_, i) => [0, ((i + 1) % 10) + 1, i + 1]).flat(),
    );
    k.m.copy(h);
  }
}
const kid = (w, d, y, b = 0.026) =>
  Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * TAU,
      x = (Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.9) * w) / 2;
    return [x, y, (Math.sin(a) * d) / 2 - b * Math.pow((2 * x) / w, 2)];
  });
// a mess tin, blackened by the fire, hung on a nail
function mess(k, x, y, z, ry, tilt = 0.06) {
  k.at(x, y, z, ry, 0, tilt).look([0.062, 0.058, 0.048], 0.55, 0.45, 0.34);
  k.loft([kid(0.15, 0.08, 0), kid(0.158, 0.088, 0.008), kid(0.16, 0.09, 0.115)]).cap(kid(0.15, 0.08, 0), -1);
  k.look([0.1, 0.095, 0.08], 0.5, 0.5, 0.34)
    .loft([kid(0.168, 0.098, 0.1), kid(0.168, 0.098, 0.15), kid(0.156, 0.088, 0.158)])
    .cap(kid(0.156, 0.088, 0.158), 1);
  k.look(IRON, 0.5, 0.6, 0.2).tube(
    [
      [-0.082, 0.1, -0.018],
      [-0.07, 0.2, -0.01],
      [0, 0.248, 0],
      [0.07, 0.2, -0.01],
      [0.082, 0.1, -0.018],
    ],
    0.0026,
    4,
  );
}
// groundsheet or blanket nailed up at its top edge, hanging in folds
function hang(k, x, y, z, ry, w, h, col, o = {}) {
  const ph = r() * 9,
    pin = o.pin || [0, 0.36, 0.7, 1],
    D = o.deep || 1;
  k.at(x, y, z, ry).look(col, o.rough || 0.9, 0, o.mud || 0.5, CLOTH);
  k.sheet(o.nu || Math.max(8, Math.ceil(w * 46)), o.nv || 11, (u, v) => {
    let sag = 0;
    for (let i = 0; i < pin.length - 1; i++) if (u >= pin[i] && u <= pin[i + 1]) sag = Math.sin(((u - pin[i]) / (pin[i + 1] - pin[i])) * Math.PI) * (pin[i + 1] - pin[i]);
    const pull = o.pull ? lerp(1, o.pull, Math.sin(v * Math.PI * 0.55)) : 1,
      a = u * w * 25 + ph + Math.sin(v * 2.4 + ph) * 0.9 + Math.sin(u * 7 + ph * 2) * 1.6,
      f = Math.pow(0.5 + 0.5 * Math.cos(a), 1.5) * (0.62 + 0.38 * Math.sin(u * 9.3 + ph * 1.7 + v * 1.9)) + 0.12 * Math.sin(u * w * 61 + v * 4 + ph);
    return [
      (u - 0.5) * w * pull + Math.sin(a) * 0.012 * v,
      -v * h - sag * 0.09 * (1 - v * 0.8) + Math.sin(u * 9 + ph) * 0.014 * v,
      0.01 + f * (0.012 + 0.046 * Math.pow(v, 0.55)) * D + Math.sin(v * 7 + u * 5 + ph) * 0.006 * v,
      lerp(1, clamp(0.5 + 0.7 * f, 0.4, 1.15), Math.min(1, 0.35 + v * 1.6)),
    ];
  });
}
function sock(k, x, y, z, ry, s = 1) {
  k.at(x, y, z, ry + r.s() * 0.25, 0, r.s() * 0.08, s).look(dim(WOOL, r.r(0.7, 1.1)), 0.98, 0, 0.45, CLOTH);
  k.tube(
    [
      [0, 0.02, 0],
      [0.002, -0.1, 0.004],
      [0.004, -0.23, 0.006],
      [0.012, -0.275, 0.008],
      [0.05, -0.3, 0.008],
      [0.11, -0.315, 0.004],
      [0.142, -0.31, 0],
    ],
    t => lerp(0.046, 0.036, t) * (t > 0.95 ? 0.4 : 1) * (t < 0.05 ? 0.9 : 1),
    8,
    0.34,
  );
}
const lean = (k, x, y, z, yaw, tilt, f) => {
  k.at(x, y, z, yaw, -tilt);
  f();
};
// pickaxe, head up
function pick(k, x, y, z, yaw, tilt) {
  lean(k, x, y, z, yaw, tilt, () => {
    k.look([0.15, 0.1, 0.055], 0.7, 0, 0.5, WOOD).tube(
      [
        [0, 0, 0],
        [0, 0.35, 0],
        [0, 0.72, 0],
        [0, 0.93, 0],
      ],
      t => lerp(0.017, 0.022, t),
      7,
      0.75,
    );
    k.look(IRON, 0.6, 0.55, 0.5).tube(
      Array.from({ length: 9 }, (_, i) => {
        const t = i / 4 - 1;
        return [t * 0.29, 0.9 - t * t * 0.055, 0];
      }),
      t => lerp(0.024, 0.005, Math.pow(Math.abs(t * 2 - 1), 1.3)),
      6,
      0.8,
    );
  });
}
// long handled shovel
function shovel(k, x, y, z, yaw, tilt, roll = 0) {
  k.at(x, y, z, yaw, -tilt, roll);
  k.look([0.16, 0.11, 0.06], 0.7, 0, 0.45, WOOD).tube(
    [
      [0, 0.27, 0],
      [0, 0.6, 0.004],
      [0, 0.92, 0],
    ],
    0.0165,
    7,
  );
  k.tube(
    [
      [-0.055, 0.925, 0],
      [0.055, 0.925, 0],
    ],
    0.014,
    6,
  );
  k.look([0.1, 0.095, 0.088], 0.5, 0.6, 0.62).sheet(6, 6, (u, v) => {
    const a = u * 2 - 1,
      w = 0.098 * (v > 0.75 ? lerp(1, 0.72, (v - 0.75) * 4) : 1);
    return [a * w, 0.29 - v * 0.29 - (1 - a * a) * 0.012 * (v > 0.9 ? 1 : 0), a * a * 0.022 - 0.012 + Math.sin(v * 3) * 0.008];
  });
  k.tube(
    [
      [0, 0.24, -0.006],
      [0, 0.38, 0],
    ],
    0.021,
    7,
  );
}
// stone jar of rum
function jar(k, x, y, z) {
  k.at(x, y, z, r() * 6).look([0.33, 0.27, 0.18], 0.32, 0, 0.42);
  k.lathe(
    [
      [0.082, 0],
      [0.09, 0.01],
      [0.092, 0.16],
      [0.092, 0.19],
    ],
    14,
  );
  k.look([0.105, 0.048, 0.018], 0.28, 0, 0.35).lathe(
    [
      [0.092, 0.19],
      [0.088, 0.222],
      [0.066, 0.256],
      [0.036, 0.278],
      [0.028, 0.29],
      [0.031, 0.308],
      [0.024, 0.312],
    ],
    14,
  );
  k.look([0.2, 0.13, 0.07], 0.9, 0, 0.2).lathe([
    [0.021, 0.306],
    [0.021, 0.324],
    [0.0001, 0.326],
  ]);
  k.look([0.105, 0.048, 0.018], 0.28, 0, 0.3).tube(
    [
      [0.03, 0.296, 0],
      [0.066, 0.3, 0],
      [0.082, 0.275, 0],
      [0.076, 0.245, 0],
    ],
    0.0085,
    6,
  );
}
const bottle = (k, x, y, z, c, rx = 0) => {
  k.at(x, y, z, r() * 6, rx).look(c, 0.12, 0, 0.3);
  k.lathe(
    [
      [0.034, 0],
      [0.037, 0.008],
      [0.037, 0.17],
      [0.03, 0.2],
      [0.014, 0.235],
      [0.0135, 0.285],
      [0.0165, 0.287],
      [0.0165, 0.299],
      [0.012, 0.3],
    ],
    10,
  );
};
// open wooden box: k takes what is inside, b the wood
function crate(b, x, y, z, ry, w, h, d, lid) {
  const c = Math.cos(ry),
    s = Math.sin(ry),
    R = [
      [c, 0, -s],
      [0, 1, 0],
      [s, 0, c],
    ],
    f = (a, e, g) => [x + c * a + s * g, y + e, z - s * a + c * g],
    t = 0.015;
  b.box(...f(0, t / 2, 0), w, t, d, R, L.planks, 0.3, 0.45, 0.6);
  for (const q of [-1, 1]) {
    b.box(...f(0, h / 2, (q * (d - t)) / 2), w, h, t, R, L.planks, 0.62, 0.42, 0.6);
    b.box(...f((q * (w - t)) / 2, h / 2, 0), t, h, d - 2 * t, R, L.planks, 0.58, 0.42, 0.6);
    b.box(...f((q * (w + 0.02)) / 2, h * 0.62, 0), 0.02, 0.045, d * 0.8, R, L.planks, 0.6, 0.5, 0.6);
  }
  if (lid) {
    const a = lid[2] ?? 1.15,
      Y = [s * Math.cos(a), Math.sin(a), c * Math.cos(a)],
      Z = [s * Math.sin(a), -Math.cos(a), c * Math.sin(a)];
    b.box(...f(lid[0], (d / 2) * Math.sin(a), lid[1]), w, d, t, [R[0], Y, Z], L.planks, 0.6, 0.4, 0.6);
  }
  return f;
}
const mills = (k, x, y, z, ry, rx = 0) => {
  k.at(x, y, z, ry, rx).look([0.042, 0.04, 0.036], 0.55, 0.4, 0.22);
  k.lathe(
    [
      [0.012, 0],
      [0.024, 0.008],
      [0.0305, 0.026],
      [0.0305, 0.04],
      [0.022, 0.062],
      [0.012, 0.072],
      [0.012, 0.088],
      [0.0001, 0.09],
    ],
    8,
  );
  k.box(0.021, 0.056, 0, 0.004, 0.062, 0.012);
};
// stick bomb, lying down
const stick = (k, x, y, z, ry) => {
  k.at(x, y, z, ry, Math.PI / 2).look([0.17, 0.12, 0.07], 0.75, 0, 0.3, WOOD);
  k.lathe(
    [
      [0.013, -0.17],
      [0.0105, -0.14],
      [0.0115, 0.05],
      [0.014, 0.06],
    ],
    7,
  );
  k.look([0.06, 0.064, 0.055], 0.5, 0.45, 0.3).lathe(
    [
      [0.0001, 0.06],
      [0.031, 0.061],
      [0.0325, 0.066],
      [0.0325, 0.15],
      [0.03, 0.155],
      [0.0001, 0.157],
    ],
    9,
  );
};
// the pump that gave up on Tuesday, handle in the air, hoses still out
function pump(k, b, x, z, ry) {
  const y = bedAt(x, z) + 0.03,
    c = Math.cos(ry),
    s = Math.sin(ry),
    R = [
      [c, 0.04, -s],
      [0, 1, 0],
      [s, 0, c],
    ];
  b.box(x, y, z, 0.46, 0.05, 0.24, R, L.planks + 0.3, 0.5, 0.7, 0.6);
  k.at(x, y + 0.025, z, ry, 0, 0.03).look(IRON, 0.6, 0.5, 0.52);
  k.lathe(
    [
      [0.1, 0],
      [0.1, 0.02],
      [0.066, 0.024],
      [0.066, 0.36],
      [0.084, 0.364],
      [0.084, 0.39],
      [0.052, 0.394],
    ],
    14,
  ).cap(k.ring(0.052, 0.385, 14), 1);
  k.box(-0.085, 0.43, 0, 0.022, 0.24, 0.05);
  k.tube(
    [
      [0, 0.38, 0],
      [0, 0.61, 0],
    ],
    0.009,
    6,
  );
  k.tube(
    [
      [-0.13, 0.5, 0],
      [0, 0.605, 0],
      [0.2, 0.75, 0],
      [0.36, 0.86, 0],
    ],
    0.013,
    6,
    0.7,
  );
  k.tube(
    [
      [0.05, 0.31, 0],
      [0.13, 0.31, 0],
      [0.17, 0.285, 0],
    ],
    0.031,
    8,
  );
  k.look([0.085, 0.058, 0.034], 0.7, 0, 0.45, WOOD).tube(
    [
      [0.31, 0.825, 0],
      [0.47, 0.935, 0],
    ],
    0.018,
    7,
  );
}
const hose = (k, P, q = 0.027) => {
  const c = new T.CatmullRomCurve3(P.map(p => new T.Vector3(...p)));
  k.at(0, 0, 0)
    .look([0.028, 0.026, 0.024], 0.7, 0, 0.6)
    .tube(
      c.getPoints(P.length * 5).map(p => [p.x, p.y, p.z]),
      q,
      7,
    );
};
const wire = (k, a, b, sag, n = 9) =>
  k
    .at(0, 0, 0)
    .look([0.03, 0.027, 0.022], 0.8, 0, 0.2)
    .tube(
      Array.from({ length: n + 1 }, (_, i) => {
        const t = i / n;
        return [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - 4 * sag * t * (1 - t), lerp(a[2], b[2], t)];
      }),
      0.0034,
      3,
    );
const fB = (x, z) => F.floorB(x, z),
  fG = (x, z) => F.floorG(x, z);
// ---- where the rifles stand: x, z, height above the floor, yaw it leans to, tilt, roll. the last number: seen from close by
const RIFLES = [
  [-2.38, 25.74, 0.02, Math.PI / 2, 0.11, 0.2, 1],
  [-1.6, 24.22, 0.03, -Math.PI / 2, 0.1, -0.3, 1],
  [-6.78, 12.8, 0.02, Math.PI / 2, 0.09, 0.2, 1],
  [3.86, -0.53, 0.46, 0.04, 0.12, 0.3, 1],
  [4.06, -0.52, 0.46, -0.05, 0.13, -0.2, 1],
  [4.24, -0.54, 0.46, 0.02, 0.11, 0.6, 1],
  [7.22, -0.52, 0.46, 0.03, 0.12, 0.1, 1],
  [7.42, -0.53, 0.46, -0.08, 0.12, -0.4, 1],
  [13.42, -0.48, 0.46, 0.05, 0.07, 0.2, 0],
  [13.62, -0.47, 0.46, -0.03, 0.08, -0.3, 0],
  [16.14, -0.48, 0.46, 0.02, 0.07, 0.3, 1],
  [16.33, -0.47, 0.46, -0.05, 0.08, 0, 1],
  [19.42, -0.52, 0.46, 0.05, 0.12, 0.5, 0],
];
export function arms(S, K) {
  // all joined into one piece for each trench: one draw
  const join = L0 => {
    const at = { position: [], normal: [], uv: [], lay: [] },
      ix = [];
    for (const [name, f] of L0) {
      const g = K.kitGeo(name);
      f();
      O.scale.setScalar(1);
      O.updateMatrix();
      g.applyMatrix4(O.matrix);
      const o = at.position.length / 3;
      for (const n in at) for (const v of g.attributes[n].array) at[n].push(v);
      for (const v of g.index.array) ix.push(v + o);
    }
    const g = new T.BufferGeometry();
    for (const n in at) g.setAttribute(n, new T.Float32BufferAttribute(at[n], n == 'uv' ? 2 : 3));
    g.setIndex(ix);
    g.computeBoundingSphere();
    const m = new T.Mesh(g, mat);
    m.receiveShadow = true;
    S.add(m);
  };
  const mat = K.kitMat(false);
  const rifle = ([x, z, h, yaw, tilt, roll, near]) => [
    near ? 'rifle0' : 'rifle1',
    () => {
      O.rotation.set(Math.PI / 2 - tilt, yaw, roll, 'YXZ');
      V.set(0, -0.06, 1.129).applyEuler(O.rotation);
      O.position.set(x - V.x, F.floorB(x, z) + h - V.y, z - V.z);
    },
  ];
  const hat = (n, x, y, z, ry, rx, rz) => [
    n,
    () => {
      O.rotation.set(rx, ry, rz, 'YXZ');
      V.set(0, -1.711, 0).applyEuler(O.rotation);
      O.position.set(x + V.x, y + V.y, z + V.z);
    },
  ];
  join([
    ...RIFLES.map(rifle),
    hat('cap_brodie1', 7.02, fB(7, -0.7) + 0.462, -0.62, 0.7, 0, 0.03),
    hat('cap_brodie1', 12.62, level(12.6, 2.9) + 0.045, 2.86, 2, Math.PI + 0.25, 0.2),
    hat('cap_brodie0', -2.38, fB(-2.4, 25.1) + 0.05, 25.1, 1, 0.1, -0.12),
  ]);
  join([hat('cap_pickel0', 25.95, fG(25.6, F.ZG - 0.76) + 1.357, F.ZG - 0.765, 2.9, 0, 0.02)]);
}
// ---- everything that does not move
export function place(S, Bld, bm) {
  const k = new Kit(),
    b = new Bld(),
    Z = F.ZG,
    H = Math.PI / 2;
  // the first corner: the dead pump, one hose in the water, the other over the top
  pump(k, b, -7.9, 35.0, -1.45);
  {
    const y = bedAt(-7.9, 35) + 0.05;
    hose(k, [
      [-7.88, y + 0.29, 35.16],
      [-7.89, y + 0.24, 35.36],
      [-7.97, y + 0.42, 35.52],
      [-8.03, y + 1.1, 35.6],
      [-8.08, y + 1.7, 35.64],
      [-8.24, F.ground(-8.6, 35.7) - 0.04, 35.68],
      [-8.6, F.ground(-8.6, 35.7) + 0.0, 35.72],
      [-9.2, F.ground(-9.2, 36) - 0.02, 36],
    ]);
    hose(k, [
      [-7.92, y + 0.05, 34.8],
      [-7.9, y + 0.05, 34.55],
      [-7.78, bedAt(-7.78, 34.22) + 0.04, 34.22],
      [-7.5, bedAt(-7.5, 33.9) + 0.03, 33.9],
      [-7.1, bedAt(-7.1, 33.58) - 0.02, 33.58],
    ]);
  }
  // over the funk holes: groundsheets
  hang(k, -7.09, fB(-7.5, 37) + 1.29, 36.72, -H, 0.66, 1.0, KHAKI, { pull: 0.74, mud: 0.5 });
  hang(k, -2.44, fB(-2, 27.6) + 1.2, 27.36, H, 0.52, 0.8, [0.088, 0.08, 0.06], { pull: 0.8, deep: 0.8 });
  hang(k, 5.3, fB(5.6, 0.8) + 1.3, 0.635, Math.PI, 0.56, 1.1, KHAKI, { pull: 0.68, mud: 0.5, deep: 0.8 });
  // a sacking curtain on a wire in front of the buckets, drawn half back
  wire(k, [-12.55, fB(-11.6, 16.9) + 1.76, 16.92], [-10.7, fB(-11.6, 16.9) + 1.76, 16.92], 0.05);
  hang(k, -12.05, fB(-11.6, 16.9) + 1.73, 16.92, 0, 0.66, 1.36, [0.16, 0.12, 0.07], { mud: 0.6, deep: 1.2, pull: 0.9 });
  // hung on nails and posts
  mess(k, -7.9, fB(-7.5, 40) + 1.32, 40, H);
  mess(k, 2.15, fB(2.1, -0.6) + 1.22, -0.58, 0);
  mess(k, 6.95, fB(6.9, -0.6) + 1.18, -0.58, 0.1, -0.05);
  mess(k, -6.09, fB(-6.5, 15.5) + 1.08, 15.46, -H);
  hang(k, -2.465, fB(-2, 24.5) + 1.5, 24.55, H, 0.26, 0.5, [0.19, 0.17, 0.14], { nu: 6, nv: 6, pin: [0, 1] });
  // socks that will not dry, on a string by Wilf
  {
    const y = fB(5.5, 0.6) + 1.42,
      a = [4.88, y + 0.05, 0.64],
      c = [6.98, y, 0.64];
    wire(k, a, c, 0.06);
    for (const [t, s] of [
      [0.36, 1],
      [0.43, 1],
      [0.6, 0.95],
      [0.68, 0.96],
    ]) {
      const x = lerp(a[0], c[0], t);
      sock(k, x, lerp(a[1], c[1], t) - 0.24 * t * (1 - t) - 0.012, 0.632, r.s() * 0.2, s);
    }
    hang(k, lerp(a[0], c[0], 0.84), y - 0.035, 0.645, Math.PI, 0.27, 0.46, [0.2, 0.185, 0.16], { nu: 6, nv: 7, pin: [0, 1] });
  }
  // water cans
  can(k, 7.88, fB(7.8, 0.6) + 0.01, 0.66, 0.15, RED);
  can(k, 7.58, fB(7.6, 0.6) + 0.0, 0.64, -0.3);
  can(k, 7.27, fB(7.2, 0.7) + 0.095, 0.7, 0.12, GREEN, 0, H * 0.96);
  can(k, -2.46, fB(-2.4, 28.35) + 0.03, 28.42, 1.5);
  can(k, -6.13, bedAt(-6.13, 18.32) + 0.02, 18.3, -1.5, RED, 0.06);
  // something to sit on
  b.box(-6.0, fB(-6, 14.6) + 0.19, 14.6, 0.28, 0.4, 0.46, [[1, 0, 0.05], [0, 1, 0], [-0.05, 0, 1]], (p, q, z) => L.planks + 0.4 * clamp(1 - (q - level(p, z)) / 0.5), 0.5, 0.5, 0.6);
  // tools
  pick(k, -1.55, bedAt(-1.55, 27.35), 27.35, -H, 0.1);
  shovel(k, -1.56, bedAt(-1.56, 28.35) - 0.03, 28.35, -H, 0.1, 0.05);
  shovel(k, -6.98, bedAt(-7, 18.2) - 0.03, 18.2, H, 0.09, -0.06);
  shovel(k, 0.42, bedAt(0.42, 2.3) - 0.03, 2.28, -H, 0.09, 0.04);
  pick(k, 0.45, bedAt(0.45, 2.55), 2.52, -H - 0.1, 0.1);
  shovel(k, 14.0, bedAt(14, 0.6) - 0.02, 0.6, Math.PI, 0.1, 0.07);
  // boxes of bombs and rounds, open for the morning
  {
    let f = crate(b, 14.75, fB(14.7, 0.6) + 0.06, 0.55, 0.1, 0.42, 0.17, 0.26, [0.03, 0.15, 1.42]);
    for (let i = 0; i < 12; i++) {
      const p = f(-0.155 + (i % 6) * 0.062, 0.05 + (i == 4 ? -0.02 : 0), i < 6 ? -0.058 : 0.058);
      if (i != 9) mills(k, p[0], p[1], p[2], r() * 6, r.s() * 0.12);
    }
    f = crate(b, 19.2, fB(19.2, 0.6) + 0.06, 0.62, -0.12, 0.42, 0.17, 0.26, [0.46, 0.1, 1.38]);
    for (let i = 0; i < 12; i++) {
      const p = f(-0.155 + (i % 6) * 0.062, 0.05, i < 6 ? -0.058 : 0.058);
      if (i < 5 || i == 7 || i == 8) mills(k, p[0], p[1], p[2], r() * 6, r.s() * 0.12);
    }
    f = crate(b, 16.05, fB(16, 0.6) + 0.07, 0.57, 0.12, 0.46, 0.23, 0.25, [0.04, 0.145, 1.42]);
    k.look([0.15, 0.125, 0.08], 0.95, 0, 0.35, CLOTH);
    for (const [a, e, g, w] of [
      [-0.1, 0.17, 0, 0.5],
      [0.09, 0.18, 0.02, -0.4],
      [0, 0.215, -0.01, 1.3],
    ]) {
      const p = f(a, e, g);
      k.at(p[0], p[1], p[2], w).tube(
        Array.from({ length: 9 }, (_, i) => [Math.cos((i / 8) * TAU * 0.92) * 0.075, Math.sin(i * 1.7) * 0.006, Math.sin((i / 8) * TAU * 0.92) * 0.05]),
        0.023,
        5,
        0.6,
      );
    }
    crate(b, 1.4, fB(1.4, 0.6) + 0.05, 0.58, 0.06, 0.46, 0.23, 0.25);
    b.box(1.45, fB(1.4, 0.6) + 0.29, 0.57, 0.47, 0.018, 0.26, [[0.98, 0.02, -0.2], [0, 1, 0], [0.2, 0, 0.98]], L.planks, 0.6, 0.4, 0.6);
  }
  jar(k, 17.35, fB(17.3, 0.66) + 0.06, 0.66);
  // empty sandbags in a heap, waiting to be filled
  for (let i = 0; i < 5; i++)
    b.box(-6.02 + r.s() * 0.03, bedAt(-6.02, 13.2) + 0.03 + i * 0.034, 13.3 + r.s() * 0.04, 0.3, 0.036, 0.52, [[1, r.s() * 0.06, r.s() * 0.1], [0, 1, 0], [r.s() * 0.1, 0, 1]], L.sack, 0.5 + i * 0.06, 0.4, 1.7);
  for (let i = 0; i < 4; i++)
    b.box(20.05 + r.s() * 0.04, fB(20, 0.6) + 0.06 + i * 0.034, 0.62 + r.s() * 0.03, 0.52, 0.036, 0.3, [[1, r.s() * 0.05, r.s() * 0.1], [0, 1, 0], [r.s() * 0.1, 0, 1]], L.sack, 0.5 + i * 0.06, 0.4, 1.7);
  // boards broken and patched with whatever there was
  for (const [x, z, a, w, d] of [
    [-2.02, 9.05, 0.2, 0.62, 0.17],
    [-4.7, 31.95, 0.95, 0.9, 0.15],
    [-6.47, 17.1, 1.38, 1.05, 0.19],
    [9.02, 1.85, 0.12, 0.66, 0.16],
    [-2.0, 23.3, 1.7, 0.95, 0.17],
  ]) {
    const y = fB(x, z) + 0.118,
      c = Math.cos(a),
      s = Math.sin(a);
    b.box(x, y, z, w, 0.022, d, [[c, 0.03, -s], [0, 1, 0], [s, -0.02, c]], L.planks + 0.4 * clamp(1 - (y - level(x, z)) / 0.5), 0.6, 0.35, 0.5);
  }
  // telephone wire: over the trench from lip to lip, and one end a shell has cut
  for (const [x0, z0, x1, z1] of [
    [-3.75, 22.62, -2.9, 21.3],
    [-6.98, 13.75, -5.95, 13.05],
    [8.15, 2.1, 9.8, 2.4],
  ]) {
    const y = Math.min(fB(x0, z0), fB(x1, z1)) + 2.24;
    wire(k, [x0, y + 0.06, z0], [x1, y, z1], 0.1);
    wire(k, [x0, y - 0.02, z0 + 0.03], [x1, y + 0.05, z1 - 0.02], 0.15);
  }
  k.at(0, 0, 0)
    .look([0.03, 0.027, 0.022], 0.8, 0, 0.2)
    .tube(
      [
        [10.3, fB(10.3, 2.8) + 1.66, 2.84],
        [10.38, fB(10.3, 2.8) + 1.3, 2.88],
        [10.36, fB(10.3, 2.8) + 0.8, 2.9],
        [10.48, fB(10.3, 2.8) + 0.42, 2.94],
        [10.62, fB(10.3, 2.8) + 0.3, 3.02],
      ],
      0.0034,
      3,
    );
  // the latrine buckets are full, and more wait by the way in
  for (const [x, z, s] of [
    [-11.86, 18.42, 0.85],
    [-11.3, 18.45, 0.85],
    [-10.9, 17.7, 0.8],
    [-9.3, 15.68, 0.85],
    [-9.68, 15.72, 0.8],
  ])
    k.at(x, fB(x, z) + 0.05 + 0.262 * s, z, r() * 6, 0, 0, s)
      .look([0.052, 0.034, 0.014], 0.3, 0, 0.12)
      .cap(k.ring(0.148, 0, 16), 1, 0.012);
  // paper trodden into the muck
  for (const [x, z, n, R] of [
    [-11.4, 17.7, 9, 0.5],
    [-8.6, 16, 6, 0.6],
    [-6.6, 16.7, 4, 0.5],
  ])
    for (let i = 0; i < n; i++) {
      const px = x + r.s() * R,
        pz = z + r.s() * R;
      if (F.sB.at(px, pz) > -0.12) continue;
      const a = r() * 6,
        q = r() * 9;
      k.at(px, Math.max(level(px, pz), bedAt(px, pz)) + 0.007, pz, a)
        .look(dim(PAPER, r.r(0.35, 0.85)), 0.95, 0, 0.55)
        .sheet(3, 3, (u, v) => [(u - 0.5) * 0.13, Math.sin(u * 5 + q) * Math.sin(v * 6 + q) * 0.007, (v - 0.5) * 0.1]);
    }
  tins(k);
  flotsam(k);
  const kg = new Kit(),
    bg = new Bld(),
    km = kitM();
  german(kg, bg, Z, H);
  for (const [q, m] of [
    [k, km],
    [b, bm],
    [kg, km],
    [bg, bm],
  ]) {
    const e = new T.Mesh(q.geo(), m);
    e.geometry.computeBoundingSphere();
    e.receiveShadow = true;
    e.castShadow = q === bg; // only the squared timber on their side stands in the sun
    S.add(e);
  }
}
// thrown down empty: a few in every corner where men eat, more at the foot of the walls
function tins(k) {
  const at = (x, z, g) => {
    const s = (g ? F.sG : F.sB).at(x, z);
    if (s > -0.13 && s < 0.4) return;
    const out = s >= 0.4,
      wy = out ? -99 : level(x, z, g),
      y = Math.max(out ? F.ground(x, z) + 0.01 : bedAt(x, z, g) + 0.005, wy - 0.03),
      up = r() < 0.3;
    tin(k, x, up ? y : y + 0.03, z, r() * 6, up ? r.s() * 0.15 : H2 + r.s() * 0.25, up ? r.s() * 0.15 : r() * 6, r() < 0.42);
  };
  const H2 = Math.PI / 2;
  for (const [x, z, n, R] of [
    [-7.98, 38.6, 3, 0.25],
    [-7.05, 35.4, 3, 0.3],
    [-3.5, 31.45, 3, 0.35],
    [-1.55, 26.2, 3, 0.3],
    [-2.4, 24.1, 2, 0.2],
    [-3.55, 21.4, 3, 0.4],
    [-5.95, 17.4, 4, 0.35],
    [-7.0, 14.6, 3, 0.3],
    [-5.2, 11.9, 2, 0.4],
    [-1.5, 8.4, 3, 0.25],
    [-2.5, 5.0, 2, 0.2],
    [-0.4, 3.9, 3, 0.3],
    [0.5, 2.0, 2, 0.25],
    [3.0, 0.62, 3, 0.22],
    [5.0, 0.55, 3, 0.25],
    [6.7, 0.55, 3, 0.25],
    [8.55, 1.6, 3, 0.25],
    [9.5, 3.85, 3, 0.3],
    [12.4, 3.9, 3, 0.35],
    [13.4, 1.6, 2, 0.25],
    [18.4, 0.62, 3, 0.25],
    [21.4, 0.5, 3, 0.25],
  ])
    for (let i = 0; i < n; i++) at(x + r.s() * R, z + r.s() * R);
  // and over the top, in front
  for (let i = 0; i < 30; i++) at(r.r(-25, 30), r.r(-9, -2.2));
}
// bits of straw, wood and paper riding on the water
function flotsam(k) {
  for (const [x, z, n, R] of [
    [-7.4, 35, 16, 0.6],
    [-5.2, 32.4, 14, 0.7],
    [-2.2, 30, 8, 0.5],
    [-4, 21.4, 12, 0.7],
    [-6.5, 18.6, 16, 0.55],
    [-7.8, 16, 12, 0.8],
    [-11.6, 17.4, 14, 0.6],
    [-4, 11, 12, 0.7],
    [-2, 8.6, 10, 0.5],
    [-2, 5.4, 14, 0.6],
    [-1.4, 3.5, 10, 0.6],
    [2.2, 0.2, 8, 0.5],
    [9, 2.4, 14, 0.6],
    [12.9, 2.6, 12, 0.6],
    [21.8, 1, 8, 0.5],
  ])
    for (let i = 0; i < n; i++) {
      const px = x + r.s() * R,
        pz = z + r.s() * R,
        y = level(px, pz);
      if (y - bedAt(px, pz) < 0.015 || F.sB.at(px, pz) > -0.15) continue;
      const q = r();
      k.at(px, y + 0.002, pz, r() * 6, r.s() * 0.06, r.s() * 0.06);
      if (q < 0.62) k.look(dim(ASH, r.r(0.6, 1.5)), 0.9, 0, 0.2, WOOD).box(0, 0, 0, r.r(0.03, 0.12), 0.004, r.r(0.003, 0.009));
      else if (q < 0.86) k.look(dim(PAPER, r.r(0.35, 0.75)), 0.95, 0, 0.5).box(0, 0, 0, r.r(0.02, 0.05), 0.002, r.r(0.02, 0.04));
      else k.look([0.12, 0.08, 0.045], 0.9, 0, 0.3, WOOD).box(0, 0, 0, r.r(0.08, 0.2), 0.014, r.r(0.02, 0.05));
    }
}
// ---- their side: squared timber, shelves, everything in its place
function german(k, b, Z, H) {
  const post = (x, z, h, w = 0.11) => b.box(x, fG(x, z) + h / 2 - 0.05, z, w, h + 0.1, w, null, (p, q, s) => L.planks + 0.4 * clamp(1 - (q - fG(x, z) - 0.02) / 0.5), 0.72, 0.34, 0.6);
  // a heavy rail along the back wall, and frames over the way to the dugout, clear of a man's head
  for (const [x0, x1, z, h] of [
    [19.35, 22.65, Z - 0.76, 1.6],
    [23, 26.55, Z - 0.76, 1.66],
    [5.1, 12.7, Z - 0.76, 1.7],
  ]) {
    const n = Math.ceil((x1 - x0) / 1.9);
    for (let i = 0; i < n; i++) {
      const a = lerp(x0, x1, i / n),
        c = lerp(x0, x1, (i + 1) / n),
        x = (a + c) / 2;
      b.box(x, fG(x, z) + h, z, c - a - 0.01, 0.1, 0.06, null, L.planks, 0.85, 0.2, 0.6);
    }
  }
  for (const x of [15.2, 16.8]) {
    for (const z of [Z - 4.25, Z - 2.95]) post(x, z, 2.34);
    b.box(x, fG(x, Z - 3.6) + 2.36, Z - 3.6, 0.12, 0.13, 1.62, null, L.planks, 0.9, 0.25, 0.6);
  }
  // the dugout they came up from: a blanket against gas, pulled to one side, and the top step
  {
    const x = 12,
      y = fG(x, Z + 0.7);
    hang(k, x + 0.33, y + 1.47, Z + 0.68, Math.PI, 0.46, 1.3, [0.05, 0.052, 0.043], { pull: 0.62, mud: 0.3, deep: 0.8 });
    b.box(x, y + 0.045, Z + 0.6, 1.0, 0.06, 0.2, null, L.planks + 0.2, 0.5, 0.7, 0.6);
  }
  // shelf on the back wall: bottles, a helmet, a candle end
  {
    const x = 25.6,
      z = Z - 0.765,
      y = fG(x, z) + 1.34;
    b.box(x, y, z, 1.0, 0.03, 0.15, null, L.planks, 0.85, 0.25, 0.6);
    for (const s of [-0.42, 0.42]) b.box(x + s, y - 0.09, z - 0.04, 0.03, 0.17, 0.05, null, L.planks, 0.7, 0.3, 0.6);
    bottle(k, x - 0.36, y + 0.016, z, [0.022, 0.04, 0.018]);
    bottle(k, x - 0.25, y + 0.016, z + 0.01, [0.05, 0.03, 0.012]);
    mess(k, x - 0.05, y + 0.016, z, 0.2, 0);
    k.at(x + 0.12, y + 0.016, z + 0.03)
      .look([0.5, 0.45, 0.34], 0.6, 0, 0.1)
      .lathe([
        [0.013, 0],
        [0.012, 0.055],
        [0.0001, 0.058],
      ]);
  }
  bottle(k, 13.65, bedAt(13.65, Z - 0.55, true) + 0.035, Z - 0.6, [0.022, 0.04, 0.018], H);
  bottle(k, 16.7, bedAt(16.7, Z - 4.1, true) + 0.03, Z - 4.08, [0.05, 0.03, 0.012], H);
  // coats and a bread bag on pegs
  hang(k, 24.2, fG(24.2, Z - 0.7) + 1.58, Z - 0.735, 0, 0.42, 1.02, FELD, { nu: 10, pin: [0, 0.5, 1], pull: 1.2, mud: 0.5 });
  hang(k, 20.75, fG(20.7, Z - 0.7) + 1.54, Z - 0.735, 0, 0.3, 0.32, [0.13, 0.11, 0.075], { nu: 8, nv: 6, pin: [0, 1] });
  hang(k, 11.2, fG(11.2, Z - 0.7) + 1.62, Z - 0.735, 0, 0.44, 1.05, FELD.map(q => q * 0.85), { nu: 10, pin: [0, 0.5, 1], pull: 1.2, mud: 0.5 });
  // belt boxes for the machine gun, stacked, and an open case of stick bombs
  const belt = (x, y, z, ry) => {
    k.at(x, y, z, ry).look([0.062, 0.07, 0.052], 0.55, 0.3, 0.42);
    k.box(0, 0.12, 0, 0.42, 0.24, 0.095).box(0, 0.243, 0, 0.43, 0.012, 0.105);
    k.look(IRON, 0.5, 0.6, 0.3).tube(
      [
        [-0.06, 0.25, 0],
        [-0.05, 0.275, 0],
        [0.05, 0.275, 0],
        [0.06, 0.25, 0],
      ],
      0.005,
      4,
    );
    k.box(0.212, 0.18, 0, 0.008, 0.06, 0.03).box(-0.212, 0.18, 0, 0.008, 0.06, 0.03);
  };
  {
    const y = fG(26.4, Z - 0.6) + 0.08;
    belt(26.35, y, Z - 0.66, 0.03);
    belt(26.33, y, Z - 0.55, -0.02);
    belt(26.36, y + 0.255, Z - 0.61, 0.05);
    belt(19.05, fG(19, Z - 0.6) + 0.07, Z - 0.62, 0.35);
  }
  for (const [x, z, ry] of [
    [21.9, Z - 0.6, 0.05],
    [15.9, Z - 3.1, Math.PI - 0.08],
  ]) {
    const y = fG(x, z) + 0.07;
    const f = crate(b, x, y, z, ry, 0.5, 0.2, 0.3, [0.05, -0.17, 1.72]);
    for (let i = 0; i < 7; i++) stick(k, ...f(-0.19 + i * 0.063, 0.165 + (i % 3) * 0.006, 0), ry + (i % 2 ? Math.PI : 0) + r.s() * 0.05);
  }
  // tools hung up, not thrown down
  shovel(k, 14.57, bedAt(14.57, Z - 1.35, true) - 0.02, Z - 1.3, -H, 0.08, 0.03);
  shovel(k, 14.58, bedAt(14.57, Z - 1.1, true) - 0.02, Z - 1.02, -H, 0.09, -0.04);
  pick(k, 18.56, bedAt(18.56, Z - 3.1, true), Z - 3.1, -H, 0.09);
  // spare wire on its stake
  k.look([0.05, 0.036, 0.026], 0.7, 0.4, 0.4);
  for (let j = 0; j < 5; j++) {
    const R = 0.17 + r() * 0.03;
    k.at(17.45, fG(17.4, Z - 1.6) + 1.24 + r.s() * 0.02, Z - 1.61 + r.s() * 0.02, H, 0, r() * 6).tube(
      Array.from({ length: 19 }, (_, i) => [Math.cos((i / 18) * TAU) * R, Math.sin((i / 18) * TAU) * R, r.s() * 0.012 - 0.03 + j * 0.012]),
      0.0028,
      3,
    );
  }
  for (const [x, z, n, R] of [
    [14.5, Z - 3.1, 3, 0.35],
    [18.2, Z - 1.6, 2, 0.25],
    [22.2, Z + 0.32, 2, 0.2],
    [26.9, Z - 0.3, 2, 0.3],
  ])
    for (let i = 0; i < n; i++) {
      const px = x + r.s() * R,
        pz = z + r.s() * R;
      if (F.sG.at(px, pz) < -0.15) tin(k, px, bedAt(px, pz, true) + 0.032, pz, r() * 6, H, r() * 6, r() < 0.3);
    }
}
// ---- standing water. a small map says how deep it is, which way the trench runs, and how far across we are
export function water(S, ger) {
  const [x0, z0, x1, z1] = ger ? [2, F.ZG - 7, 36, F.ZG + 1.4] : [-13.4, -1.4, 25.2, 44.4],
    c = 0.1,
    w = Math.round((x1 - x0) / c),
    h = Math.round((z1 - z0) / c),
    d = new Uint8Array(w * h * 4),
    g = ger ? F.sG : F.sB,
    top = new Float32Array(w * h).fill(-99),
    e8 = v => Math.round(255 * clamp(v));
  for (const q of BOARDS[ger ? 'G' : 'B']) {
    if (q.x < x0 - 1 || q.x > x1 + 1 || q.z < z0 - 1 || q.z > z1 + 1) continue;
    for (let j = Math.max(0, Math.floor((q.z - 1 - z0) / c)); j < Math.min(h, (q.z + 1 - z0) / c); j++)
      for (let i = Math.max(0, Math.floor((q.x - 1 - x0) / c)); i < Math.min(w, (q.x + 1 - x0) / c); i++) {
        const dx = x0 + (i + 0.5) * c - q.x,
          dz = z0 + (j + 0.5) * c - q.z,
          t = dx * q.X[0] + dz * q.X[2],
          s = dx * q.Z[0] + dz * q.Z[2] - q.off;
        if (Math.abs(t) < q.m && Math.abs(s) < 0.29) top[j * w + i] = q.y + 0.022 + q.X[1] * t;
      }
  }
  const sg = ger ? F.segG : F.segB;
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const x = x0 + (i + 0.5) * c,
        z = z0 + (j + 0.5) * c,
        k = (j * w + i) * 4;
      if (g.at(x, z) > 0.25) {
        d[k + 1] = d[k + 2] = d[k + 3] = 128;
        continue;
      }
      let m = 1e9,
        lat = 0,
        tx = 1,
        tz = 0;
      for (const s of sg) {
        const ex = s.bx - s.ax,
          ez = s.bz - s.az,
          l = Math.hypot(ex, ez),
          t = clamp(((x - s.ax) * ex + (z - s.az) * ez) / (l * l)),
          q = Math.hypot(x - s.ax - ex * t, z - s.az - ez * t) - s.w;
        if (q < m) {
          m = q;
          const f = ex > 1e-4 || (Math.abs(ex) < 1e-4 && ez > 0) ? 1 : -1;
          tx = (ex / l) * f;
          tz = (ez / l) * f;
          lat = (x - s.ax) * -tz + (z - s.az) * tx;
        }
      }
      d[k] = e8((level(x, z, ger) - Math.max(bedAt(x, z, ger), top[j * w + i]) + 0.06) / 0.26);
      d[k + 1] = e8(lat / 2.4 + 0.5);
      d[k + 2] = e8(tx * 0.5 + 0.5);
      d[k + 3] = e8(tz * 0.5 + 0.5);
    }
  const tex = new T.DataTexture(d, w, h, T.RGBAFormat, T.UnsignedByteType);
  tex.minFilter = tex.magFilter = T.LinearFilter;
  tex.needsUpdate = true;
  const p = [],
    ix = [],
    id = {},
    q = 0.4,
    nx = Math.round((x1 - x0) / q),
    nz = Math.round((z1 - z0) / q);
  const v = (i, j) => {
    const k = j * 1000 + i;
    if (id[k] === undefined) {
      const x = x0 + i * q,
        z = z0 + j * q;
      id[k] = p.length / 3;
      p.push(x, level(x, z, ger), z);
    }
    return id[k];
  };
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) if (g.at(x0 + (i + 0.5) * q, z0 + (j + 0.5) * q) < 0.22) ix.push(v(i, j), v(i, j + 1), v(i + 1, j + 1), v(i, j), v(i + 1, j + 1), v(i + 1, j));
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  geo.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => (i % 3 == 1 ? 1 : 0)), 3));
  geo.setIndex(ix);
  geo.computeBoundingSphere();
  const m = new T.Mesh(
    geo,
    patch(new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.05, metalness: 0, transparent: true }), {
      key: 'twater' + (ger ? 1 : 0),
      uniforms: { wm: { value: tex }, wb: { value: new T.Vector4(x0, z0, 1 / (w * c), 1 / (h * c)) } },
      fpars: `uniform sampler2D wm;uniform vec4 wb;float gD,gL,gF;vec2 gT;
float wn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1,0),vec2(127.1,311.7)),dot(i+vec2(0,1),vec2(127.1,311.7)),dot(i+vec2(1,1),vec2(127.1,311.7))))*43758.5453);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
float wh(vec2 p){float t=uTime*.35;return wn(p*3.1+t*.5)*.62+wn(mat2(.8,-.6,.6,.8)*p*9.7-t)*.26+wn(mat2(.6,.8,-.8,.6)*p*27.+t*1.2)*.08;}
vec2 drip(vec2 p){vec2 i=floor(p),f=fract(p)-.5;float h=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5453);float t=fract(uTime*.31+h*7.);vec2 d=f-(vec2(fract(h*91.7),fract(h*57.3))-.5)*.4;float l=length(d),a=l-t*.36;return d/max(l,1e-3)*sin(a*105.)*exp(-abs(a)*30.)*(1.-t)*step(h,.45);}`,
      surf: `{vec4 q=texture2D(wm,(vW.xz-wb.xy)*wb.zw);gD=q.r*.26-.06;if(gD<-.02)discard;gL=(q.g-.5)*2.4;gT=normalize(q.ba*2.-1.+1e-4);
 float n1=wn(vW.xz*1.25),n2=wn(vW.xz*3.6+9.),n3=wn(vW.xz*15.),n4=wn(vW.xz*47.);float e=smoothstep(.055,.0,gD);
 vec3 c=mix(vec3(.084,.056,.029),vec3(.042,.029,.015),smoothstep(0.,.11,gD))*(.78+.44*n1);
 float sf=n1*.36+n2*.30+n3*.21+n4*.13+e*.04;gF=smoothstep(.60,.70,sf);float fo=smoothstep(.66,.84,n3*.35+n4*.65)*smoothstep(.55,.64,sf);
 c=mix(c,vec3(.086,.068,.040)*(.7+.6*n4),gF*.8);c=mix(c,vec3(.20,.176,.132),fo*.8);gF=max(gF,fo*.7);
 diffuseColor=vec4(c,max(1.-exp(-max(gD,0.)*29.),gF*.55*smoothstep(.0,.025,gD)));}`,
      rough: 'mix(.045,.62,gF)',
      norm: `{vec2 p=vW.xz;float e=.02,a=wh(p),b=wh(p+vec2(e,0.)),c=wh(p+vec2(0.,e));vec2 s=vec2(a-b,a-c)*.42+drip(p*.9)*.075;normal=normalize((viewMatrix*vec4(normalize(vec3(s.x,1.,s.y)),0.)).xyz);}`,
      ao: '.5',
      // the walls stand close on both sides: only a strip of sky gets down to the water
      spec: `{vec3 V=normalize(vViewPosition),R=inverseTransformDirection(reflect(-V,normal),viewMatrix);float l=dot(R.xz,vec2(-gT.y,gT.x)),t=dot(R.xz,gT),up=max(R.y,.01);float hh=min((1.-sign(l)*gL)/max(abs(l),.02),9./max(abs(t),.02))*up;float sky=smoothstep(1.35,2.4,hh),c=1.-clamp(dot(normal,V),0.,1.),F3=.04+.96*pow(c,5.),F=.075+.925*pow(c,4.);
 vec3 s=reflectedLight.indirectSpecular*4.*F/F3;s=mix(vec3(dot(s,vec3(.33))),s,.55)*vec3(1.,.95,.86);reflectedLight.indirectSpecular=mix(F*vec3(.085,.062,.038)*(.25+.75*smoothstep(.1,1.6,hh)),s*${ger ? '.7' : '.95'},sky)*(1.-gF*.8);}`,
      end: `{float F=(.075+.925*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),4.))*(1.-gF),a=diffuseColor.a,b=1.-(1.-a)*(1.-F);gl_FragColor=vec4((totalSpecular+totalDiffuse*a*(1.-F))/max(b,.02),b*smoothstep(-.012,.004,gD));}`,
    }),
  );
  m.receiveShadow = true;
  m.renderOrder = 1;
  S.add(m);
  return m;
}
