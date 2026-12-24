// what lies between the trenches: rough grass, what an attack leaves behind, and what stands on the skyline
import * as T from 'three';
import * as F from './field.js';
import * as K from './crowd.js';
import { cells, grassAt } from './world.js';
import { U, L, patch, builtMat } from './gfx.js';
import { Heap, stir, dull } from './heap.js';
import { snags, hang } from './wire.js';
import { rng, clamp, lerp, ss, noise, fbm, TAU } from './util.js';
const up = new T.Vector3(0, 1, 0),
  nv = new T.Vector3(),
  qa = new T.Quaternion(),
  qb = new T.Quaternion(),
  eu = new T.Euler();
// lying on the slope: turned by yaw, then tipped to the ground. side: 1 lies on its side
export function lie(x, z, yaw, side = 0, tip = 0) {
  const [sx, sz] = F.slope(x, z);
  nv.set(-sx, 1, -sz).normalize();
  qa.setFromUnitVectors(up, nv);
  return new T.Quaternion().copy(qa).multiply(qb.setFromEuler(eu.set(tip, yaw, side * Math.PI * 0.5, 'YXZ')));
}
// two pieces drawn as one
function join(a, b) {
  const g = new T.BufferGeometry(),
    n = a.attributes.position.count;
  for (const k in a.attributes) {
    const A = a.attributes[k],
      B = b.attributes[k],
      f = new Float32Array(A.array.length + B.array.length);
    f.set(A.array);
    f.set(B.array, A.array.length);
    g.setAttribute(k, new T.BufferAttribute(f, A.itemSize));
  }
  g.setIndex([...a.index.array, ...Array.from(b.index.array, i => i + n)]);
  return g;
}
// one piece cut out of the soldiers' kit, set down on its lowest point
function piece(name, box) {
  const g = K.kitGeo(name),
    p = g.attributes.position.array,
    ix = g.index.array,
    keep = [];
  if (box)
    for (let i = 0; i < ix.length; i += 3) {
      const c = [0, 1, 2].map(a => (p[ix[i] * 3 + a] + p[ix[i + 1] * 3 + a] + p[ix[i + 2] * 3 + a]) / 3);
      if (c.every((v, a) => v > box[a * 2] && v < box[a * 2 + 1])) keep.push(ix[i], ix[i + 1], ix[i + 2]);
    }
  else keep.push(...ix);
  const id = new Map(),
    I = keep.map(v => {
      if (!id.has(v)) id.set(v, id.size);
      return id.get(v);
    }),
    o = new T.BufferGeometry();
  for (const n in g.attributes) {
    const a = g.attributes[n],
      q = new Float32Array(id.size * a.itemSize);
    for (const [v, k] of id) for (let c = 0; c < a.itemSize; c++) q[k * a.itemSize + c] = a.array[v * a.itemSize + c];
    o.setAttribute(n, new T.BufferAttribute(q, a.itemSize));
  }
  o.setIndex(I);
  o.computeBoundingBox();
  const b = o.boundingBox;
  o.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
  return o;
}
// a sandbag that has burst: a flat wrinkled lump, one end torn open
function burst() {
  const p = [],
    u = [],
    l = [],
    ix = [],
    nx = 11,
    nz = 7;
  for (let i = 0; i <= nx; i++)
    for (let j = 0; j <= nz; j++) {
      const a = i / nx,
        b = j / nz,
        t = ss(0.35, 1, a),
        n = noise(a * 5 + 3, b * 4 + 9),
        e = (1 - Math.pow(Math.abs(2 * b - 1), 3)) * (1 - Math.pow(Math.abs(2 * a - 1), 7)),
        x = lerp(-0.27, 0.36, a) + (n - 0.5) * 0.06 * (i == nx ? 2.4 : 1),
        z = (b - 0.5) * lerp(0.27, 0.42, t) * (1 - 0.16 * ss(0.16, 0, a)) + (noise(a * 7, b * 3 + 20) - 0.5) * 0.05,
        y = -0.02 + e * (0.1 * (1 - 0.72 * t) + 0.03 * (n - 0.4)) + 0.016 * Math.sin(b * 17 + a * 6) * t * e;
      p.push(x, y, z);
      u.push(x * 5.6 + 0.5, z * 5.6 + 0.3);
      l.push(L.sack, 0.35 + 0.65 * e, 0.42 + 0.3 * n);
    }
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const a = i * (nz + 1) + j,
        b = a + 1,
        c = a + nz + 1,
        d = c + 1;
      ix.push(a, b, c, b, d, c);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
  g.setAttribute('lay', new T.Float32BufferAttribute(l, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
let late = [],
  own = null;
// kit that only lies there once the first waves have gone over
export function after(v) {
  for (const h of late) h.off = !v;
  stir();
}
// a rifle by each man who fell
export function beside(men, r = rng(77)) {
  if (!own) return;
  men.forEach((m, i) => {
    if (i >= own.n) return;
    const a = r() * TAU,
      d = r.r(0.55, 1.25),
      x = m.x + Math.cos(a) * d,
      z = m.z + Math.sin(a) * d,
      q = lie(x, z, r() * TAU, r() < 0.5 ? 1 : -1);
    if (F.sB.at(x, z) < 0.4 || F.sG.at(x, z) < 0.4) return;
    own.lo.put(own.i + i, x, F.ground(x, z) + 0.03, z, q);
    own.hi.put(own.i + i, x, F.ground(x, z) + 0.03, z, q);
  });
  stir();
}
// ---- rough grass: a patch of blades at a time, with poppies in some of them
function grassGeo(sd, n, w, curved, pop) {
  const r = rng(sd),
    p = [],
    nn = [],
    c = [],
    f = [],
    ix = [];
  const v = (x, y, z, k, fl, col) => {
    p.push(x, y, z);
    nn.push(0, 1, 0);
    c.push(col[0] * k, col[1] * k, col[2] * k);
    f.push(fl);
    return p.length / 3 - 1;
  };
  for (let i = 0; i < n; i++) {
    const a = r() * TAU,
      d = Math.sqrt(r()) * 0.64,
      x = Math.cos(a) * d,
      z = Math.sin(a) * d,
      tall = r() < 0.15,
      h = (tall ? r.r(0.28, 0.5) : r.r(0.1, 0.31)) * (1.12 - d * 0.5),
      la = r() * TAU,
      ln = h * (tall ? r.r(0.12, 0.6) : r.r(0.45, 1.25)),
      W = w * r.r(0.7, 1.35),
      sx = Math.cos(la + 1.57) * W,
      sz = Math.sin(la + 1.57) * W,
      dx = Math.cos(la) * ln + 0.04,
      dz = Math.sin(la) * ln,
      col = r() < 0.34 ? [1.5, 1.28, 0.95] : r() < 0.2 ? [0.72, 0.95, 0.7] : [1, 1, 1];
    const o = v(x - sx, -0.03, z - sz, 0.3, 0, col);
    v(x + sx, -0.03, z + sz, 0.3, 0, col);
    if (i < n * curved) {
      v(x - sx * 0.75 + dx * 0.38, h * 0.62, z - sz * 0.75 + dz * 0.38, 0.8, 0, col);
      v(x + sx * 0.75 + dx * 0.38, h * 0.62, z + sz * 0.75 + dz * 0.38, 0.8, 0, col);
      v(x + dx, h * 0.98, z + dz, 1.12, 0, col);
      ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4);
    } else {
      v(x + dx * 0.7, h, z + dz * 0.7, 1.1, 0, col);
      ix.push(o, o + 1, o + 2);
    }
  }
  for (let i = 0; i < pop; i++) {
    const a = r() * TAU,
      d = Math.sqrt(r()) * 0.6,
      x = Math.cos(a) * d,
      z = Math.sin(a) * d,
      h = r.r(0.34, 0.56),
      g = [0.6, 0.9, 0.55],
      red = [5.2, 0.27, 0.13],
      o = v(x - 0.004, 0, z, 0.6, 1, g);
    v(x + 0.004, 0, z, 0.6, 1, g);
    v(x + 0.02, h, z, 1, 1, g);
    ix.push(o, o + 1, o + 2);
    const m = pop > 2 ? 5 : 3,
      cc = v(x + 0.02, h - 0.012, z, 0.12, 1, red),
      R = pop > 2 ? 0.034 : 0.042,
      tl = r.s() * 0.5;
    const ring = [];
    for (let k = 0; k < m; k++) {
      const q = (k / m) * TAU + i,
        rr = R * (k % 2 ? 0.82 : 1.08);
      ring.push(v(x + 0.02 + Math.cos(q) * rr, h + 0.017 + Math.cos(q) * rr * tl, z + Math.sin(q) * rr, 0.82 + 0.3 * r(), 1, red));
    }
    for (let k = 0; k < m; k++) ix.push(cc, ring[k], ring[(k + 1) % m]);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nn, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  g.setAttribute('pf', new T.Float32BufferAttribute(f, 1));
  g.setIndex(ix);
  return g;
}
function grass(S) {
  const r = rng(808),
    m = patch(new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.95 }), {
      key: 'roughgrass',
      vpars: 'uniform float uTime;attribute vec4 itint;attribute float pf;varying vec4 vI;',
      vert: `vI=vec4(pf>.5?vec3(.16):itint.rgb,position.y);if(pf>.5&&itint.a<.5)transformed=vec3(0.);{vec3 iw=instanceMatrix[3].xyz;float s=sin(uTime*1.5+iw.x*.5+iw.z*.35)*.09+sin(uTime*3.7+iw.x*1.9+position.x*3.)*.035;transformed.x+=s*max(position.y,0.);}`,
      fpars: 'varying vec4 vI;',
      surf: 'diffuseColor.rgb*=vI.rgb;',
      end: '{vec3 vd=normalize(vW-cameraPosition);float b=pow(max(dot(vd,uSunDir),0.),5.);gl_FragColor.rgb+=diffuseColor.rgb*uSunCol*b*.55*uGlow*smoothstep(.05,.4,vI.a);}',
    }),
    hi = new Heap(S, grassGeo(5, 84, 0.0064, 0.28, 3), m, 14.5, { next: true }),
    lo = new Heap(S, grassGeo(6, 28, 0.016, 0, 2), m, 58, { min: 14.5 });
  for (let gx = -46; gx < 64; gx += 1.04)
    for (let gz = -140; gz < -2.4; gz += 1.04) {
      const x = gx + r.s() * 0.5,
        z = gz + r.s() * 0.5,
        g = grassAt(x, z);
      if (r() > g * 1.5 - 0.2 || F.sB.at(x, z) < 0.95) continue;
      const far = Math.max(0, Math.abs(x - 18) - 26);
      if (r() < far * 0.025) continue;
      const t = fbm(x * 0.12 + 40, z * 0.12, 2) * 0.7 + r() * 0.3,
        pop = noise(x * 0.11 + 3, z * 0.11 + 60) + r() * 0.35 > 0.86 ? 1 : 0,
        c = [lerp(0.095, 0.2, t), lerp(0.108, 0.165, t), lerp(0.034, 0.07, t)],
        s = r.r(0.72, 1.2),
        q = lie(x, z, r() * TAU),
        y = F.ground(x, z) - 0.01;
      for (const h of [hi, lo]) {
        const i = h.add(x, y, z, q, s, s * r.r(0.75, 1.2), s, c);
        h.C[i * 4 + 3] = pop;
      }
    }
  hi.done();
  lo.done();
  return hi.n;
}
// ---- a tree after a week of shelling: a torn trunk, a few stumps of boughs
function tree(b, x, y, z, h, R, r, sg = 5) {
  const lx = r.s() * 0.16,
    lz = r.s() * 0.16,
    k1 = r.s() * 0.2,
    k2 = r.s() * 0.2,
    at = t => [x + lx * h * t + k1 * Math.sin(t * 3) * 0.6, y + h * t, z + lz * h * t + k2 * Math.sin(t * 3.4) * 0.6];
  b.tube([at(-0.05), at(0.07), at(0.45), at(1)], t => R * (t < 0.2 ? 1.35 - t * 1.6 : 1.03 - 0.5 * t), sg, L.bark, t => 0.3 + 0.3 * t, 0.15, 0.8, 0.4, false, r);
  const top = at(1);
  for (let i = 0; i < 4; i++) {
    const a = r() * TAU,
      l = R * r.r(1.5, 6.5);
    b.tube(
      [
        [top[0] + Math.cos(a) * R * 0.3, top[1] - R * 0.8, top[2] + Math.sin(a) * R * 0.3],
        [top[0] + Math.cos(a) * R * 0.75 + r.s() * R * 0.6, top[1] + l, top[2] + Math.sin(a) * R * 0.75],
      ],
      t => R * 0.3 * (1 - t) + 0.006,
      3,
      L.planks,
      0.6,
      0,
      1,
      0,
      false,
      r,
    );
  }
  const n = h > 3.2 ? r.i(2, 5) : r.i(0, 2);
  for (let i = 0; i < n; i++) {
    const t = r.r(0.38, 0.95),
      p = at(t),
      a = r() * TAU,
      l = r.r(0.5, 0.95 + h * 0.2),
      up1 = r() < 0.24 ? -0.75 : r.r(0.25, 1.1),
      q = [p[0] + Math.cos(a) * l * 0.55, p[1] + up1 * l * 0.4, p[2] + Math.sin(a) * l * 0.55],
      e = [q[0] + Math.cos(a + r.s()) * l * 0.5, q[1] + (up1 + r.s() * 0.5) * l * 0.55, q[2] + Math.sin(a + r.s()) * l * 0.5],
      R1 = R * r.r(0.26, 0.42) * (1.15 - t * 0.5);
    b.tube([p, q, e], w => R1 * (1 - 0.72 * w) + 0.008, 3, L.bark, 0.5, 0.05, 1, 0, false, r);
    if (r() < 0.55) b.tube([q, [q[0] + r.s() * l * 0.5, q[1] + r.r(0.1, 0.5) * l, q[2] + r.s() * l * 0.5]], w => R1 * 0.5 * (1 - 0.8 * w) + 0.006, 3, L.bark, 0.5, 0.05, 1, 0, false, r);
  }
}
// a farm that stood behind the German line: one gable, a stretch of wall, the bricks of the rest
function ruin(b, x0, z0, yaw, r) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    M = [
      [c, 0, -s],
      [0, 1, 0],
      [s, 0, c],
    ],
    y0 = F.ground(clamp(x0, -76, 76), clamp(z0, -236, 60)) - 0.4,
    w = (a, d) => [x0 + c * a + s * d, z0 - s * a + c * d],
    box = (a, y, d, wx, h, dz, l = L.wall, ao = 0.55, m = 0.12) => {
      const [x, z] = w(a, d);
      b.box(x, y0 + y + h / 2, z, wx, h, dz, M, l, ao, m, 0.42);
    };
  // the gable end faces us
  const st = 0.46;
  for (let a = -4.2; a < 4.2; a += st) {
    const roof = 4.1 + (4.2 - Math.abs(a + 0.2)) * 0.98,
      torn = a > 0.9 ? 5.2 - (a - 0.9) * 1.55 + noise(a * 2.1, 3) * 0.9 : roof - noise(a * 3.3, 9) * 0.35,
      top = Math.max(1.2, Math.min(roof, torn)),
      holes = [
        [-2.7, -1.35, 1.3, 3.0],
        [-0.75, 0.55, 4.5, 5.7],
        [1.35, 2.5, 0, 2.35],
      ].filter(h => a + st / 2 > h[0] && a + st / 2 < h[1]);
    let y = 0;
    for (const h of holes) {
      if (h[2] > y) box(a + st / 2, y, 0, st + 0.01, Math.min(top, h[2]) - y, 0.5, noise(a, y) > 0.55 ? L.chalk : L.wall);
      y = h[3] + r.s() * 0.1;
    }
    if (top > y) box(a + st / 2, y, 0, st + 0.01, top - y, 0.5 + r() * 0.03, noise(a * 1.3, y + 4) > 0.5 ? L.chalk : L.wall);
  }
  // the long wall going back, broken down in steps
  for (let d = 0.3; d < 9; d += 0.6) box(-4.0, 0, -d, 0.5, Math.max(0.5, 3.9 - d * 0.28 - noise(d * 1.7, 2) * 1.9), 0.62);
  for (let a = 4.6; a < 15; a += 0.7) {
    const h = 2.3 * noise(a * 0.9, 7) * ss(16, 6, a);
    if (h > 0.45) box(a, 0, 0.1, 0.72, h, 0.45);
  }
  // rafters still up, and rubble
  for (const [a, y, d, a1, y1, d1] of [
    [-4, 4.2, -0.3, -0.4, 7.9, -0.5],
    [-4, 4.1, -2.2, -1.2, 6.6, -2.4],
    [-3.9, 3.8, -4.4, -2.4, 5.4, -4.2],
    [-0.4, 7.7, -0.3, -0.9, 7.2, -3.4],
  ]) {
    const [x, z] = w(a, d),
      [x1, z1] = w(a1, d1);
    b.tube(
      [
        [x, y0 + y, z],
        [x1, y0 + y1, z1],
      ],
      0.085,
      4,
      L.bark,
      0.4,
      0,
      1,
      0,
      false,
      r,
    );
  }
  for (let i = 0; i < 46; i++) {
    const a = r.r(-5, 14),
      d = r.r(-6, 2.6),
      q = r.r(0.25, 0.75),
      t = r() * 3;
    const [x, z] = w(a, d);
    b.box(
      x,
      y0 + 0.35 + q * 0.2 + Math.max(0, 0.9 - Math.abs(a - 3) * 0.2) * r(),
      z,
      q * 1.4,
      q * 0.7,
      q,
      [
        [Math.cos(t), 0.2, -Math.sin(t)],
        [-0.2, 1, 0.1],
        [Math.sin(t), -0.1, Math.cos(t)],
      ],
      r() < 0.4 ? L.chalk : L.wall,
      0.55,
      0.15,
      0.42,
    );
  }
}
export function build(S, Bld, bm) {
  const r = rng(1916),
    st = { grass: grass(S) };
  // ---- skyline
  {
    const b = new Bld(),
      gy = (x, z) => (Math.abs(x) < 77 && z > -237 ? F.ground(x, z) : F.base(clamp(x, -90, 90), clamp(z, -240, 60)) - 0.3);
    for (let i = 0; i < 218; i++) {
      // Gommecourt wood on the left hand, thick at its edge, and the park behind the line
      const wood = i < 160,
        x = wood ? -4 - Math.pow(r(), 1.15) * 128 : r.r(-2, 150),
        z = wood ? -203 - Math.pow(r(), 1.5) * 62 : r.r(-335, -252);
      if (F.sG.at(x, z) < 1.6) continue;
      const low = r() < 0.26,
        h = low ? r.r(1.2, 3) : r.r(4.2, 11.5) * (wood ? 1 : 1.1);
      tree(b, x, gy(x, z), z, h, (low ? r.r(0.16, 0.3) : 0.1 + h * 0.021) * r.r(0.8, 1.25), r);
    }
    ruin(b, 40, -215, 0.32, r);
    S.add(cells(b, bm, 120, new T.Group(), false));
    st.sky = b.i.length / 3;
  }
  {
    // a few that stood alone in the open
    const b = new Bld();
    for (const [x, z, h] of [
      [-9, -34, 4.6],
      [38, -28, 2.3],
      [-23, -58, 5.8],
      [31.5, -64, 3.1],
      [47, -52, 5.2],
      [5.4, -83, 2.0],
      [-13, -101, 3.6],
      [44, -97, 4.4],
      [33, -113, 2.4],
      [-33, -124, 5.5],
      [57, -118, 4.9],
      [2.6, -121, 1.7],
      [-46, -84, 5],
      [61, -78, 3.4],
    ])
      tree(b, x, F.ground(x, z), z, h, r.r(0.14, 0.24), r, 7);
    const m = new T.Mesh(b.geo(), bm);
    m.castShadow = m.receiveShadow = true;
    S.add(m);
  }
  // ---- timber and earth: these lay there before anyone went over
  const lm = dull(builtMat(true), 'litter'),
    H = (g, far, o) => new Heap(S, g, lm, far, o),
    bag = H(burst(), 34),
    plank = (() => {
      const b = new Bld();
      b.box(0, 0.02, 0, 1.9, 0.036, 0.19, null, L.planks, 0.85, 0.35, 0.6);
      return H(b.geo(), 36);
    })(),
    shard = (() => {
      const b = new Bld(),
        p = [
          [-0.5, 0.02, -0.12],
          [0.1, 0, -0.3],
          [0.55, 0.05, 0.02],
          [0.05, 0.02, 0.28],
          [0.02, 0.24, -0.02],
        ];
      for (const [i, j] of [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 0],
      ]) {
        const n = new T.Vector3(...p[j]).sub(new T.Vector3(...p[4])).cross(new T.Vector3(...p[i]).sub(new T.Vector3(...p[4]))).normalize();
        if (n.y < 0) n.negate();
        b.i.push(b.v(...p[i], n.x, n.y, n.z, 0.1, 0.2, L.iron, 0.9, 0.1), b.v(...p[4], n.x, n.y, n.z, 0.2, 0.3, L.iron, 0.9, 0.1), b.v(...p[j], n.x, n.y, n.z, 0.3, 0.2, L.iron, 0.9, 0.1));
      }
      return H(b.geo(), 13);
    })(),
    dud = (() => {
      const b = new Bld(),
        P = [];
      for (let i = 0; i <= 6; i++) P.push([0, 0.075, -0.3 + i * 0.1]);
      b.tube(P, t => 0.076 * (t < 0.52 ? 1 : Math.sqrt(Math.max(0.02, 1 - Math.pow((t - 0.52) / 0.5, 2)))) + (t > 0.13 && t < 0.2 ? 0.004 : 0), 9, L.iron, 0.8, 0.2, 2, 0, true, r);
      return H(b.geo(), 26);
    })();
  // z bands: thick by our wire, thin in the middle, thick again in front of theirs
  const spot = (wide = 0) => {
    const k = r();
    const z = k < 0.3 ? r.r(-19, -5) : k < 0.58 ? r.r(-137, -20) : k < 0.92 ? r.r(-150, -137) : r.r(-168, -164);
    return [r.r(1 - wide, 39 + wide), z];
  };
  const put = (n, f, wide) => {
    for (let i = 0, g = 0; i < n && g < n * 9; g++) {
      const [x, z] = spot(wide);
      if (F.sB.at(x, z) < 0.7 || F.sG.at(x, z) < 0.7) continue;
      if (f(x, z, F.ground(x, z), i) !== false) i++;
    }
  };
  put(66, (x, z, y) => {
    const v = r.r(0.55, 1);
    bag.add(x, y + 0.012, z, lie(x, z, r() * TAU), r.r(0.85, 1.15), r.r(0.7, 1.3), r.r(0.85, 1.2), [v, v * 0.96, v * 0.86]);
  }, 8);
  put(34, (x, z, y) => {
    const v = r.r(0.6, 1.05);
    plank.add(x, y + 0.005, z, lie(x, z, r() * TAU, 0, r.s() * 0.05), r.r(0.35, 1.1), 1, r.r(0.6, 1), [v, v * 0.97, v * 0.92]);
  }, 8);
  // the bridges that were laid over our own trenches in the night, pulled aside
  for (const [x, z, a] of [
    [12.1, -3.6, 0.25],
    [23.3, -4.3, 1.9],
    [5.2, -4.6, 1.25],
    [30.4, -3.5, 0.9],
    [18.9, -26.6, 1.1],
  ]) {
    const q = lie(x, z, a),
      on = (px, py, pz, turn, sx, sz) => {
        const p = new T.Vector3(px, py, pz).applyQuaternion(q),
          v = r.r(0.72, 0.98);
        plank.add(x + p.x, F.ground(x, z) + p.y, z + p.z, q.clone().multiply(qb.setFromAxisAngle(up, turn)), sx, 1.1, sz, [v, v * 0.95, v * 0.87], 44);
      };
    for (const [pz, o] of [
      [-0.22, 0.04],
      [0, -0.07],
      [0.22, 0.02],
    ])
      on(o, 0.075, pz, r.s() * 0.02, 1.42, 1.02);
    for (const px of [-1.05, 0.05, 1.1]) on(px, 0.03, 0, Math.PI / 2 + r.s() * 0.05, 0.36, 0.5);
  }
  for (let i = 0; i < 520; i++) {
    const [x, z] = spot(2),
      s = 0.035 + Math.pow(r(), 3) * 0.13;
    shard.add(x, F.ground(x, z) + s * 0.05, z, lie(x, z, r() * TAU, 0, r.s() * 0.5), s, s * r.r(0.6, 1.4), s, [0.6, 0.55, 0.5]);
  }
  // shells that did not go off
  put(13, (x, z, y) => {
    const s = r.r(0.62, 1.25);
    dud.add(x, y - 0.045 * s, z, lie(x, z, r() * TAU, 0, r.r(-0.35, 0.25)), s, s, s, [0.8, 0.7, 0.6]);
  });
  // the tape that marked where to form up, on its pegs, trodden and torn
  {
    const b = new Bld(),
      zt = x => -6.6 + Math.sin(x * 0.13) * 0.8 + Math.sin(x * 0.41 + 2) * 0.25;
    let o = null;
    for (let x = -22; x < 58; x += 0.45) {
      const z = zt(x),
        t = ((x + 22) / 5.2) % 1,
        gone = noise(x * 0.33 + 9, 4) > 0.72 || (x > 16.6 && x < 19.4),
        y = F.ground(x, z) + 0.025 + 0.13 * Math.pow(Math.abs(t * 2 - 1), 3),
        w = 0.026;
      if (gone) {
        o = null;
        continue;
      }
      const k = Math.sin(x * 5.1) * 0.02,
        n = [b.v(x, y + k, z - w, 0, 1, 0, x * 0.9, 0.1, L.sack, 0.95, 0.1), b.v(x, y, z + w, 0, 1, 0, x * 0.9, 0.16, L.sack, 0.95, 0.1)];
      if (o) b.quad(o[0], o[1], n[1], n[0]);
      if (t < 0.45 / 5.2) b.box(x, y - 0.03, z, 0.028, 0.32, 0.028, null, L.planks, 0.7, 0.4);
      o = n;
    }
    const g = b.geo();
    g.setAttribute('itint', new T.InstancedBufferAttribute(new Float32Array([2.9, 4.1, 8, 0.5]), 4));
    const m = new T.InstancedMesh(g, lm, 1);
    m.setMatrixAt(0, new T.Matrix4());
    m.receiveShadow = true;
    m.boundingSphere = new T.Sphere(new T.Vector3(18, 0, -6.6), 42);
    m.name = 'tape';
    S.add(m);
    st.tape = m;
  }
  for (const h of [bag, plank, shard, dud]) h.done();
  // ---- what the first waves dropped
  const km = dull(K.kitMat(true), 'kitlitter', f => f.replace('diffuseColor.rgb=col;', 'gR=max(gR,.62);diffuseColor.rgb=col*vI.rgb;'));
  const KH = (g, far, o) => {
      const h = new Heap(S, g, km, far, o);
      late.push(h);
      return h;
    },
    hi = KH(K.kitGeo('rifle0'), 7, { cast: true, loose: true, next: true }),
    lo = KH(K.kitGeo('rifle1'), 46, { min: 7, loose: true }),
    hat = KH(piece('cap_brodie1'), 30, { cast: true }),
    pack = KH(piece('brit_kit0', [-0.2, 0.2, 1.0, 1.42, 0.158, 0.3]), 30, { cast: true }),
    hav = KH(join(piece('brit_kit0', [0.13, 0.3, 0.78, 1.0, -0.05, 0.2]), piece('brit_kit0', [-0.3, -0.13, 0.8, 1.04, -0.2, 0.03]).translate(0.24, 0, 0.09)), 22),
    str = (() => {
      const b = new Bld(),
        q = 0.27;
      for (const z of [-q, q])
        b.tube(
          [
            [-1.15, 0.13, z],
            [0, 0.125, z * 1.03],
            [1.15, 0.13, z],
          ],
          0.021,
          5,
          L.planks,
          0.8,
          0.2,
          1.4,
          0,
          true,
          r,
        );
      const id = [];
      for (let i = 0; i <= 7; i++)
        for (let j = 0; j <= 3; j++) {
          const x = -0.9 + (i / 7) * 1.8,
            v = j / 3,
            y = 0.135 - Math.sin(v * Math.PI) * (0.055 + 0.018 * Math.sin(i * 1.4));
          id.push(b.v(x, y, lerp(-q, q, v), 0, 1, (v - 0.5) * 0.7, x * 1.3, v * 0.75, L.sack, 0.72 + 0.25 * Math.abs(v - 0.5), 0.3));
        }
      for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) b.quad(id[i * 4 + j], id[i * 4 + j + 1], id[i * 4 + j + 5], id[i * 4 + j + 4]);
      for (const x of [-0.8, 0.8]) for (const z of [-q, q]) b.box(x, 0.06, z, 0.035, 0.12, 0.03, null, L.iron, 0.6, 0.4);
      const h = H(b.geo(), 40);
      late.push(h);
      return h;
    })();
  const dirt = () => {
      const v = r.r(0.5, 0.95);
      return [v, v * 0.94, v * 0.84];
    },
    gun = (x, y, z, q) => {
      const c = dirt();
      hi.add(x, y, z, q, 1, 1, 1, c);
      return lo.add(x, y, z, q, 1, 1, 1, c);
    };
  put(28, (x, z, y) => gun(x, y + 0.03, z, lie(x, z, r() * TAU, r() < 0.5 ? 1 : -1)) + 1);
  // stood in the ground by the bayonet to mark where a man lies, his helmet on the butt
  put(12, (x, z, y, i) => {
    const [sx, sz] = F.slope(x, z);
    if (Math.hypot(sx, sz) > 0.35 || y - F.base(x, z) < -0.3) return false;
    const yaw = r() * TAU,
      t = r.r(-0.32, 0.32),
      q = new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2 + t, yaw, r() * TAU, 'YXZ')),
      top = new T.Vector3(0, 0, 1.1).applyQuaternion(q),
      py = y + 0.24;
    gun(x, py, z, q);
    if (i % 5 < 2) hat.add(x + top.x, py + top.y - 0.07, z + top.z, [r() * TAU, r.s() * 0.22, r.s() * 0.3], 1, 1, 1, dirt(), hat.far, [x, z]);
  });
  put(34, (x, z, y) => {
    const over = r() < 0.45;
    hat.add(x, y + (over ? 0.115 : -0.01), z, over ? lie(x, z, r() * TAU, 2, r.s() * 0.3) : lie(x, z, r() * TAU, 0, r.s() * 0.25), 1, 1, 1, dirt());
  });
  put(24, (x, z, y) => {
    const t = r.r(-1.62, -1.25);
    pack.add(x, y + 0.035, z, lie(x, z, r() * TAU, 0, t), 1, 1, 1, dirt());
  });
  put(26, (x, z, y) => hav.add(x, y + 0.055, z, lie(x, z, r() * TAU, r() < 0.5 ? 1 : -1, r.s() * 0.2), 1, 1, 1, dirt()) + 1);
  for (const [x, z, a] of [
    [11.6, -15.6, 0.7],
    [24.5, -36.4, 1.9],
    [15.2, -143.6, 2.6],
  ])
    str.add(x, F.ground(x, z) + 0.01, z, lie(x, z, a), 1, 1, 1, [1.05, 1, 0.9]);
  // caught in the wire: a haversack by its strap, a helmet, and the tins they hung there to rattle
  {
    const q = snags.filter(s => s[3] < 2 && s[0] > -2 && s[0] < 42),
      tin = H(
        (() => {
          const b = new Bld();
          b.tube(
            [
              [0, -0.13, 0],
              [0, -0.02, 0],
            ],
            0.037,
            8,
            L.iron,
            0.8,
            0.3,
            3,
            0,
            true,
            r,
          );
          return b.geo();
        })(),
        24,
      ),
      take = () => q.splice(Math.floor(r() * q.length), 1)[0];
    for (let i = 0; i < 24 && q.length; i++) {
      const [x, y, z] = take();
      if (i < 7) hav.add(x, y - 0.24, z, [r() * TAU, r.s() * 0.3, r.s() * 0.35], 1, 1, 1, dirt());
      else if (i < 11) hat.add(x, y - 0.1, z, [r() * TAU, r.r(0.6, 1.2), r.s() * 0.5], 1, 1, 1, dirt());
      else tin.add(x, y, z, [r() * TAU, r.s() * 0.35, r.s() * 0.35], r.r(0.8, 1.05), r.r(0.75, 1.1), undefined, [0.6, 0.5, 0.42]);
    }
    tin.done();
    for (const h of [tin, hav, hat]) hang(h);
  }
  // places kept for the rifles of the men who lie there
  own = { hi, lo, i: hi.n, n: 56 };
  for (let i = 0; i < own.n; i++) gun(0, -50, 0, new T.Quaternion());
  for (const h of late) h.done();
  for (let i = 0; i < own.n; i++) {
    hi.put(own.i + i);
    lo.put(own.i + i);
  }
  after(true); // shown while the machine warms up. the title hides it again until the first waves have gone
  return st;
}
