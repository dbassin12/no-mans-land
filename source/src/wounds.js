// linen on the men who came back: a field dressing round the head, an arm in a sling.
// both are built once, in the soldier's own upright shape, and move with his bones
const HEAD = 5,
  CHEST = 3;
function grid(P, nu, nv, wrap, bone, ao) {
  // rows of points -> a two sided piece of cloth in the same form as the packed parts
  const id = (i, j) => (wrap ? i % nu : i) + j * nu,
    n = P.length / 3,
    N = new Float32Array(n * 3),
    f = [],
    m = wrap ? nu : nu - 1;
  for (let j = 0; j < nv - 1; j++)
    for (let i = 0; i < m; i++) {
      const a = id(i, j),
        b = id(i + 1, j),
        c = id(i + 1, j + 1),
        d = id(i, j + 1);
      f.push(a, b, c, a, c, d);
    }
  for (let k = 0; k < f.length; k += 3) {
    const [a, b, c] = [f[k] * 3, f[k + 1] * 3, f[k + 2] * 3],
      ux = P[b] - P[a],
      uy = P[b + 1] - P[a + 1],
      uz = P[b + 2] - P[a + 2],
      vx = P[c] - P[a],
      vy = P[c + 1] - P[a + 1],
      vz = P[c + 2] - P[a + 2],
      x = uy * vz - uz * vy,
      y = uz * vx - ux * vz,
      z = ux * vy - uy * vx;
    for (const q of [a, b, c]) {
      N[q] += x;
      N[q + 1] += y;
      N[q + 2] += z;
    }
  }
  const nv2 = n * 2,
    pos = new Float32Array(nv2 * 3),
    nor = new Int8Array(nv2 * 3),
    F2 = [];
  for (let i = 0; i < n; i++) {
    const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1;
    for (let a = 0; a < 3; a++) {
      pos[i * 3 + a] = pos[(n + i) * 3 + a] = P[i * 3 + a];
      nor[i * 3 + a] = (N[i * 3 + a] / l) * 127;
      nor[(n + i) * 3 + a] = -nor[i * 3 + a];
    }
  }
  for (let k = 0; k < f.length; k += 3) F2.push(f[k], f[k + 1], f[k + 2], n + f[k], n + f[k + 2], n + f[k + 1]);
  const bi = new Uint8Array(nv2 * 4),
    bw = new Uint8Array(nv2 * 4),
    uv = new Uint16Array(nv2 * 2).fill(40000),
    A = new Uint8Array(nv2);
  for (let i = 0; i < nv2; i++) {
    bi[i * 4] = bone;
    bw[i * 4] = 255;
    A[i] = ao[i % n];
  }
  return { pos, nor, uv, ao: A, bi, bw, f: new Uint16Array(F2), layer: 2, nv: nv2, linen: true };
}
const join = ps => {
  let n = 0;
  const o = { layer: 2, linen: true, nv: ps.reduce((a, p) => a + p.nv, 0) };
  for (const k of ['pos', 'nor', 'uv', 'ao', 'bi', 'bw']) {
    o[k] = new ps[0][k].constructor(ps.reduce((a, p) => a + p[k].length, 0));
    let q = 0;
    for (const p of ps) {
      o[k].set(p[k], q);
      q += p[k].length;
    }
  }
  const f = [];
  for (const p of ps) {
    for (const i of p.f) f.push(i + n);
    n += p.nv;
  }
  o.f = new Uint16Array(f);
  return o;
};
// two turns of bandage laid on the shape of this man's own head
export function bandage(head, lod = 0) {
  const nu = lod ? 16 : 34,
    H = head.pos,
    out = [];
  const reach = (a, y) => {
    const dx = Math.sin(a),
      dz = -Math.cos(a);
    let r = 0.07;
    for (let i = 0; i < H.length; i += 3) {
      if (Math.abs(H[i + 1] - y) > 0.016) continue;
      const x = H[i],
        z = H[i + 2] + 0.004,
        l = Math.hypot(x, z);
      if (l > 1e-4 && (x * dx + z * dz) / l > 0.962) r = Math.max(r, l);
    }
    return r;
  };
  for (const [front, back, side, wide, off] of [
    [1.736, 1.708, 0.004, 0.025, 0.0035],
    [1.749, 1.694, -0.011, 0.021, 0.0065],
  ]) {
    const nv = 5,
      R = [],
      P = [],
      ao = [];
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = (i / nu) * Math.PI * 2,
          t = (j / (nv - 1)) * 2 - 1,
          y = (front + back) / 2 + ((front - back) / 2) * Math.cos(a) + side * Math.sin(a) - t * wide + 0.0015 * Math.sin(a * 7 + j);
        R.push([a, y, reach(a, y), t]);
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const [a, y, , t] = R[j * nu + i];
        let r = 0;
        for (const k of [-1, 0, 1]) r = Math.max(r, R[j * nu + ((i + k + nu) % nu)][2] - Math.abs(k) * 0.0015);
        r += off * (1 - 0.75 * t * t * t * t) + 0.0012 * Math.sin(a * 13 + j * 2.1);
        P.push(Math.sin(a) * r, y, -Math.cos(a) * r - 0.004);
        ao.push(Math.abs(t) > 0.9 ? 150 : 225);
      }
    out.push(grid(P, nu, nv, true, HEAD, ao));
  }
  return join(out);
}
// a triangular bandage: under the left forearm, up across the chest, round the neck
export function sling() {
  const E = [-0.25, 1.158, -0.03],
    H = [0.085, 1.192, -0.213],
    nu = 11,
    nv = 13,
    fl = Math.hypot(H[0] - E[0], H[2] - E[2]),
    fx = (H[2] - E[2]) / fl,
    fz = -(H[0] - E[0]) / fl,
    P = [],
    ao = [];
  const arm = [
    [-0.044, 0.022],
    [-0.036, -0.032],
    [0.0, -0.06],
    [0.038, -0.04],
    [0.058, 0.0],
    [0.056, 0.036],
  ];
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const u = i / (nu - 1),
        ax = E[0] + (H[0] - E[0]) * u,
        ay = E[1] + (H[1] - E[1]) * u,
        az = E[2] + (H[2] - E[2]) * u,
        s = Math.max(0, (j - 5) / (nv - 6)),
        [o, h] = arm[Math.min(j, 5)],
        end = 1 - 0.35 * Math.pow(Math.abs(u * 2 - 1), 6);
      let x = ax + fx * o * end,
        y = ay + h * end,
        z = az + fz * o * end;
      if (s > 0) {
        const tx = -0.112 + 0.06 * u,
          ty = 1.478 + 0.006 * u,
          tz = -0.052 - 0.036 * u,
          b = Math.sin(Math.PI * Math.min(1, s * 1.15)) * 0.03,
          c = 0.0055 * Math.sin(u * 19 + s * 2.5) * Math.sin(Math.PI * s);
        x += (tx - x) * s + fx * (b + c);
        y += (ty - y) * s;
        z += (tz - z) * s + fz * (b + c);
      }
      P.push(x, y, z);
      ao.push(j < 2 ? 110 : 175 + 55 * s);
    }
  const strap = [
      [0.052, 1.196, -0.17],
      [0.06, 1.26, -0.17],
      [0.068, 1.33, -0.158],
      [0.076, 1.4, -0.136],
      [0.082, 1.458, -0.094],
      [0.08, 1.487, -0.04],
      [0.062, 1.492, 0.022],
      [0.03, 1.488, 0.06],
      [0, 1.486, 0.068],
      [-0.03, 1.488, 0.06],
      [-0.064, 1.492, 0.022],
      [-0.086, 1.487, -0.032],
    ],
    Q = [],
    qa = [];
  for (const [x, y, z] of strap)
    for (let i = 0; i < 4; i++) {
      const t = i / 3 - 0.5,
        fr = y < 1.47 ? 1 : 0;
      Q.push(x + t * 0.046 * fr, y + (fr ? 0 : t * -0.03), z - (Math.abs(t) < 0.3 ? 0.005 : 0));
      qa.push(215);
    }
  return join([grid(P, nu, nv, false, CHEST, ao), grid(Q, 4, strap.length, false, CHEST, qa)]);
}
