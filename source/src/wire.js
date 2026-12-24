// barbed wire: pickets, strands, loose coils and barbs. strands can be cut, and the cut stays.
import * as T from 'three';
import * as F from './field.js';
import { rng, clamp, lerp, TAU } from './util.js';
import { U, L, SKY, FOG, builtMat } from './gfx.js';
import { Heap, stir, dull } from './heap.js';
const CELL = 0.5;
export let dens;
const gx0 = -70,
  gz0 = -166,
  gnx = 280,
  gnz = 360;
const gi = (x, z) => {
  const i = Math.floor((x - gx0) / CELL),
    j = Math.floor((z - gz0) / CELL);
  return i < 0 || j < 0 || i >= gnx || j >= gnz ? -1 : j * gnx + i;
};
export const at = (x, z) => {
  const k = gi(x, z);
  return k < 0 ? 0 : dens[k];
};
export const GAPS = [
  [19.5, 1.7],
  [-17, 1.4],
  [47, 1.5],
];
// where the men of the first waves were caught, in the first belt and in the second
export const CAUGHT = [
  [9.2, 13.4, 16.4, 23.1, 26.6, 31.5],
  [12.3, 17.6, 20.1, 26.8],
];
export const posts = []; // x, ground, z, height, iron or not: so that a bullet can find them
export let chunks = [];
export const snags = []; // points on the top strands where things can hang: x, y, z, belt
let cards = [],
  stakes = [],
  dens0;
const HAZE = `vec3 wire(vec3 c,vec3 w){return haze(c,w,cameraPosition);}`;
// one strand is a line that always faces you. dark against the sky, rust when it is close
function lineMat() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { ...U, res: { value: new T.Vector2(1280, 720) }, k: { value: 1 } },
    vertexShader: `attribute vec3 a,b;attribute float w;uniform vec2 res;uniform float k;varying float al;varying vec3 vW;varying float sd;
void main(){vec4 p=projectionMatrix*modelViewMatrix*vec4(a,1.),q=projectionMatrix*modelViewMatrix*vec4(b,1.);if(w<=0.||p.w<.05||q.w<.05){gl_Position=vec4(2.,2.,2.,1.);return;}vec2 s=p.xy/p.w*res,t=q.xy/q.w*res;vec2 d=t-s;float l=max(length(d),1e-4);d/=l;vec2 n=vec2(-d.y,d.x);vec4 o=mix(p,q,position.x);float px=w*k*projectionMatrix[1][1]*res.y*.5/o.w;float wd=max(px,1.3);al=pow(clamp(px/wd,0.,1.),.55);sd=position.y*2.;o.xy+=(n*position.y*wd+d*(position.x*2.-1.)*wd*.4)*2./res*o.w;vW=mix(a,b,position.x);gl_Position=o;}`,
    fragmentShader:
      SKY +
      FOG +
      HAZE +
      `varying float al;varying vec3 vW;varying float sd;void main(){float s=.4+.6*sqrt(max(0.,1.-sd*sd)),D=distance(vW,cameraPosition);vec3 v=normalize(cameraPosition-vW);float bk=pow(max(dot(-v,uSunDir),0.),8.),gl=pow(max(0.,1.-abs(sd*.8-.25)),4.);float ru=fract(sin(dot(floor(vW*9.),vec3(12.9,78.2,37.7)))*43758.5);vec3 c=mix(vec3(.010,.008,.007),vec3(.044,.024,.014)*(.45+.9*ru),smoothstep(5.,1.2,D))*(.6+s)+uSunCol*(bk*.09+.010)*gl*uGlow;gl_FragColor=vec4(wire(c,vW),al*.97);}`,
  });
}
// from further off the belt is a dark thicket: upright sheets on which many crossing strands are drawn at once
function cardMat() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: U,
    vertexShader: `attribute vec3 a,b;attribute float w;varying vec2 q;varying vec3 vW;void main(){if(w<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}vW=mix(a,b,position.x);float h=(position.y+.5)*w;vW.y+=h;q=vec2(vW.x+a.z*3.7,h);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
    fragmentShader:
      SKY +
      FOG +
      HAZE +
      `varying vec2 q;varying vec3 vW;vec2 h2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
float ln(float d,float hw,float px){return max(0.,min(d+.5*px,hw)-max(d-.5*px,-hw))/px;}
void main(){float px=max(max(fwidth(q.x),fwidth(q.y)),.004),f=smoothstep(8.,17.,distance(vW,cameraPosition))*smoothstep(.007,.017,px);if(f<=0.)discard;float hw=.0068*(1.+px*18.),o=1.;
for(int i=0;i<5;i++){float t=float(i),c=q.x*.5+t*.37,s=fract(c),y=.16+t*.235+(h2(vec2(floor(c),t)).x-.5)*.16-(.05+.12*h2(vec2(floor(c),t+9.)).y)*4.*s*(1.-s);o*=1.-ln(q.y-y,hw,px);}
for(int i=0;i<3;i++){float t=float(i),k=i==1?-1.35:(i==0?1.1:.7),P=.95+t*.3,u=(q.x*k+q.y*(1.2-t*.2)+sin(q.x*2.3+t)*.13)/P;o*=1.-ln((fract(u)-.5)*P/1.6,hw,px);}
vec2 g=q/vec2(.55,.6),id=floor(g);for(int i=-1;i<=1;i++)for(int j=-1;j<=0;j++){vec2 c=id+vec2(i,j),r=h2(c);float d=length((g-c-vec2(r.x,.3+.5*r.y))*vec2(.55,.6)*vec2(1.,1.15))-(.26+.2*r.y);o*=1.-ln(d,hw,px)*step(r.x*r.y,.55);}
float P=fract(q.x*.46+.1*sin(floor(q.x*.46)*7.)),pl=(P-.5)/.46+(q.y-.6)*(h2(vec2(floor(q.x*.46),3.)).x-.5)*.5;float tp=.95+.55*h2(vec2(floor(q.x*.46),5.)).y,A=1.-o;A*=1.-smoothstep(.95,1.45,q.y+.14*sin(q.x*3.1));A=max(A,ln(pl,.026,px)*step(q.y,tp));A*=f;if(A<.012)discard;gl_FragColor=vec4(wire(vec3(.016,.012,.009)+uSunCol*.004,vW),A*.95);}`,
  });
}
// pickets: a rough stake, an iron one screwed into the ground, and a plain shape for both from further off
function stakeGeos(Bld, r) {
  const wood = new Bld(),
    iron = new Bld(),
    far = new Bld();
  wood.tube(
    [
      [0, -0.16, 0],
      [0.012, 0.36, -0.008],
      [-0.008, 0.72, 0.01],
      [0.004, 1, 0],
    ],
    t => 0.046 - 0.012 * t,
    6,
    L.bark,
    t => lerp(0.4, 0.85, t),
    t => lerp(1, 0.25, t * 1.6),
    1.3,
    0.4,
    true,
    r,
  );
  iron.tube(
    [
      [0, -0.16, 0],
      [0.004, 0.5, 0.003],
      [0, 1, 0],
    ],
    0.0095,
    4,
    L.iron,
    0.7,
    0.25,
    2,
    0,
    false,
    r,
  );
  for (const [y, R] of [
    [0.36, 0.034],
    [0.67, 0.034],
    [0.985, 0.03],
  ]) {
    const p = [];
    for (let i = 0; i <= 9; i++) {
      const a = (i / 9) * TAU * 0.93;
      p.push([Math.cos(a) * R - R * 0.4, y + (i / 9 - 0.5) * 0.02, Math.sin(a) * R]);
    }
    iron.tube(p, 0.0075, 3, L.iron, 0.8, 0.15, 2, 0, false, r);
  }
  far.tube(
    [
      [0, -0.1, 0],
      [0, 1, 0],
    ],
    0.042,
    3,
    L.bark,
    0.55,
    0.4,
    1.3,
    0,
    false,
    r,
  );
  return [wood.geo(), iron.geo(), far.geo()];
}
// a wooden knife rest: two crosses on a pole, wound with wire
function restGeo(Bld, r) {
  const b = new Bld(),
    bar = (p, q, R) => b.tube([p, [(p[0] + q[0]) / 2 + r.s() * 0.02, (p[1] + q[1]) / 2 + r.s() * 0.02, (p[2] + q[2]) / 2 + r.s() * 0.02], q], R, 5, L.bark, 0.7, 0.4, 1.3, 0.3, true, r);
  bar([-1.55, 0.62, 0], [1.55, 0.6, 0.03], 0.045);
  for (const x of [-1.15, 1.1]) {
    bar([x, -0.12, -0.55], [x + 0.05, 1.26, 0.52], 0.04);
    bar([x + 0.08, -0.12, 0.55], [x + 0.03, 1.3, -0.5], 0.04);
  }
  return b.geo();
}
// torn cloth: two or three strips in deep folds, bunched where the barbs hold it
function ragGeo(Bld, sd) {
  const r = rng(sd),
    b = new Bld(),
    ny = 6;
  for (const [x0, w0, h0, tw] of [
    [-0.045, 0.1, 0.34, 0.5],
    [0.04, 0.085, 0.24, -0.6],
    [0.0, 0.05, 0.44, 0.2],
  ]) {
    const id = [];
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= 3; i++) {
        const u = i / 3 - 0.5,
          v = j / ny,
          a = tw * v * 1.6 + x0 * 8,
          w = w0 * (0.55 + 0.75 * Math.sin(v * 2.6 + 0.25)) * (j == ny ? 0.55 : 1),
          fold = Math.cos(u * 9 + v * 3 + x0 * 40) * 0.022 * (0.5 + v),
          x = x0 + u * w * Math.cos(a) - fold * Math.sin(a) + Math.sin(v * 4 + sd) * 0.02 * v,
          z = u * w * Math.sin(a) + fold * Math.cos(a) + 0.03 * v,
          y = -v * h0 + r.s() * 0.012 * (j ? 1 : 0),
          s = Math.sin(u * 9 + v * 3 + x0 * 40) * 0.85;
        id.push(b.v(x, y, z, s * Math.cos(a) - Math.sin(a) * 0.5, 0.12, s * Math.sin(a) + Math.cos(a) * 0.5, u * 0.5 + x0 * 5, v * 1.9, L.sack, 0.4 + 0.45 * v, 0.45 + 0.35 * r()));
      }
    for (let j = 0; j < ny; j++) for (let i = 0; i < 3; i++) if (j < 3 || r() > 0.16) b.quad(id[j * 4 + i], id[j * 4 + i + 1], id[j * 4 + i + 5], id[j * 4 + i + 4]);
  }
  return b.geo();
}
export function build(scene, Bld, bm) {
  dens = new Float32Array(gnx * gnz);
  const r = rng(31),
    G = new T.Group(),
    mat = lineMat(),
    cmat = cardMat(),
    im = scene.userData.im || builtMat(true);
  G.userData.mat = mat;
  const base = new T.PlaneGeometry(1, 1);
  base.translate(0.5, 0, 0);
  const [gw, gi_, gf] = stakeGeos(Bld, r),
    wood = new Heap(scene, gw, im, 17, { cast: true, next: true }),
    iron = new Heap(scene, gi_, im, 17, { cast: true, next: true }),
    far = new Heap(scene, gf, im, 62, { min: 17 }),
    rest = new Heap(scene, restGeo(Bld, r), im, 60, { cast: true });
  stakes = [wood, iron, far, rest];
  // every stretch of a belt is one drawing: main strands first, then the tangle, then the barbs, so that less can be drawn from further off
  const cs = {};
  const key = (x, bt) => Math.floor(x / 15) + ',' + bt;
  const add = (bt, l, a, b, w) => {
    const k = key(a[0], bt),
      c = (cs[k] = cs[k] || [0, 1, 2].map(() => ({ a: [], b: [], w: [] }))),
      q = c[l];
    q.a.push(a[0], a[1], a[2]);
    q.b.push(b[0], b[1], b[2]);
    q.w.push(w);
  };
  const barb = (bt, m) => {
    for (let e = 0; e < 2; e++) {
      const v = [r.s(), r.s(), r.s()],
        l = 0.032 / (Math.hypot(...v) || 1);
      add(bt, 2, [m[0] - v[0] * l, m[1] - v[1] * l, m[2] - v[2] * l], [m[0] + v[0] * l, m[1] + v[1] * l, m[2] + v[2] * l], 0.0056);
    }
  };
  const inPlay = x => x > -16 && x < 56;
  // sag below nought is wire that springs up between its ends
  const strand = (bt, l, p, q, sag, w = 0.0085, st = 0.45, kink = 0.012) => {
    const len = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]),
      n = Math.max(2, Math.ceil(len / st)),
      jx = r.s() * 0.07,
      jz = r.s() * 0.07;
    let a = p;
    for (let i = 1; i <= n; i++) {
      const t = i / n,
        s = 4 * t * (1 - t),
        k = i < n ? kink : 0,
        b = [p[0] + (q[0] - p[0]) * t + jx * s + r.s() * k, p[1] + (q[1] - p[1]) * t - sag * s + r.s() * k, p[2] + (q[2] - p[2]) * t + jz * s + r.s() * k];
      b[1] = Math.max(b[1], F.ground(b[0], b[2]) + 0.03);
      add(bt, l, a, b, w);
      if (inPlay(a[0])) {
        const u = r();
        barb(bt, [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]);
        if (l == 0 && u > 0.93 && a[1] - F.ground(a[0], a[2]) > 0.55) snags.push([...a, bt]);
      }
      a = b;
    }
  };
  // a coil thrown down along the belt, squashed and pulled about
  const coil = (bt, cx, cz, R, len, tn, turn) => {
    const y0 = F.ground(cx, cz),
      m = 10,
      c = Math.cos(turn),
      s = Math.sin(turn);
    let a = null;
    for (let k = 0; k <= tn * m; k++) {
      const t = k / (tn * m),
        an = t * tn * TAU,
        R1 = R * (0.82 + 0.3 * Math.sin(an * 0.31 + cx)),
        al = (t - 0.5) * len + Math.sin(an * 0.37) * 0.07,
        ac = Math.cos(an) * R1 * 1.05,
        x = cx + al * c - ac * s,
        z = cz + al * s + ac * c,
        b = [x, Math.max(y0 + R1 * 0.86 + Math.sin(an) * R1, F.ground(x, z) + 0.02), z];
      if (a) {
        add(bt, 1, a, b, 0.0078);
        if (k % 2 == 0 && inPlay(x)) barb(bt, b);
      }
      a = b;
    }
  };
  const post = (x, z, h, ty) => {
    const y = F.ground(x, z),
      tip = r.s() * (r() < 0.2 ? 0.5 : 0.2),
      yaw = r() * TAU,
      rot = new T.Quaternion().setFromEuler(new T.Euler(tip, yaw, r.s() * 0.12, 'YXZ')),
      up = new T.Vector3(0, 1, 0).applyQuaternion(rot),
      th = ty ? 1 : r.r(0.75, 1.3),
      c = r.r(0.5, 0.95);
    (ty ? iron : wood).add(x, y, z, rot, th, h, th, ty ? [c * 0.75, c * 0.62, c * 0.55] : [c, c * 0.95, c * 0.88]);
    posts.push([x + up.x * h * 0.5, y, z + up.z * h * 0.5, h, ty]);
    far.add(x, y, z, rot, ty ? 0.36 : th, h, ty ? 0.36 : th, [c * 0.7, c * 0.66, c * 0.62]);
    return hh => [x + up.x * h * hh, y + up.y * h * hh, z + up.z * h * hh];
  };
  // two German belts, one British
  const BELTS = [
    [-151.5, 3, 1.7, GAPS, 2.3, 0.75],
    [-159.5, 3, 1.6, GAPS.map(g => [g[0] + 3.2, g[1]]), 2.3, 0.75],
    [
      -11.5,
      2,
      1.4,
      [
        [15.2, 1.6],
        [17.9, 1.6],
        [20.6, 1.6],
        [2, 1.8],
        [31, 1.8],
        [-22, 1.8],
        [45, 1.8],
        [-10, 1.8],
        [-40, 1.8],
      ],
      2.8,
      0.2,
    ],
  ];
  BELTS.forEach(([z0, rows, dz, gap], bt) => {
    const ger = z0 < -60,
      N = ger ? 5 : 3,
      zt = z0 + 0.5,
      zb = z0 - (rows - 1) * dz - 0.5,
      sp = ger ? 1.95 : 2.4,
      open = (x, m = 0) => gap.some(g => Math.abs(x - g[0]) < g[1] + m),
      P = [];
    for (let i = 0; i < N; i++) {
      P.push([]);
      for (let x = -66; x < 66; x += sp) {
        const px = x + r.s() * 0.45 + ((i % 2) * sp) / 2,
          pz = lerp(zt, zb, i / (N - 1)) + r.s() * 0.28;
        P[i].push(open(px, 0.05) || r() < 0.09 ? null : post(px, pz, ger ? r.r(0.95, 1.62) : r.r(0.9, 1.35), r() < (ger ? 0.5 : 0.35)));
      }
    }
    for (let i = 0; i < N; i++)
      for (let j = 0; j < P[i].length - 1; j++) {
        const a = P[i][j],
          b = P[i][j + 1],
          c = i < N - 1 && P[i + 1][j],
          d = i < N - 1 && P[i + 1][j + 1],
          play = a && inPlay(a(0)[0]);
        if (a && b) {
          for (const h of [0.2, 0.42, 0.66, 0.92]) if (r() < 0.92) strand(bt, h > 0.6 ? 0 : 1, a(h + r.s() * 0.06), b(h + r.s() * 0.06), r() < 0.15 ? r.r(0.2, 0.42) : r.r(0.02, 0.17));
          if (r() < 0.55) strand(bt, 1, a(0.95), b(0.2), 0.05);
          if (r() < 0.55) strand(bt, 1, a(0.2), b(0.95), 0.05);
        }
        if (a && c) {
          strand(bt, 1, a(0.93), c(0.25), 0.08);
          if (r() < 0.75) strand(bt, 1, a(0.3), c(0.95), 0.08);
          if (r() < 0.6) strand(bt, 1, a(0.66), c(0.6), 0.14);
        }
        if (a && d && r() < 0.75) strand(bt, 1, a(0.9), d(0.55), 0.1);
        // loose ends, sprung and knotted
        if (play && ger)
          for (let q = 0; q < 2; q++) {
            const e = P[clamp(i + r.i(-1, 1), 0, N - 1)][clamp(j + r.i(-1, 1), 0, P[i].length - 1)];
            if (!e || e == a) continue;
            const u = a(r.r(0.25, 1)),
              w = e(r.r(0.15, 1)),
              m = [(u[0] + w[0]) / 2 + r.s() * 0.45, (u[1] + w[1]) / 2 + r.s() * 0.3, (u[2] + w[2]) / 2 + r.s() * 0.4];
            strand(bt, 1, u, m, r.s() * 0.2, 0.0075, 0.32, 0.03);
            strand(bt, 1, m, w, r.s() * 0.2, 0.0075, 0.32, 0.03);
          }
      }
    // coils on top and between
    const nc = ger ? 330 : 60;
    for (let q = 0; q < nc; q++) {
      const cx = r.r(-65, 65),
        cz = lerp(zt, zb, r()) + r.s() * 0.2,
        len = r.r(1.3, 2.9);
      if (open(cx, 0.55 + len * 0.3) || (!inPlay(cx) && r() < 0.5)) continue;
      coil(bt, cx, cz, r.r(0.32, 0.62), len, r.i(4, 7), r.s() * 0.45);
    }
    // thick where men were caught (charge.js hangs them there)
    if (ger)
      for (const x of CAUGHT[bt])
        for (let q = 0; q < 3; q++) coil(bt, x + r.s() * 0.5, zt - 0.1 - q * 0.35, r.r(0.42, 0.6), r.r(1.5, 2.3), r.i(5, 7), r.s() * 0.3);
    // what the shells tore loose: broken pickets and ends of wire, on the ground before and behind
    for (let q = 0; q < (ger ? 34 : 14); q++) {
      const x = r.r(-12, 50),
        z = r() < 0.7 ? zt + r.r(0.6, 6) : zb - r.r(0.6, 2.4),
        h = r.r(0.35, 1.2),
        y = F.ground(x, z),
        th = r.r(0.8, 1.2),
        c = r.r(0.45, 0.85),
        rot = new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 2 + r.s() * 0.16, r() * TAU, 0, 'YXZ')),
        ty = r() < 0.35;
      if (F.sB.at(x, z) < 1 || F.sG.at(x, z) < 1) continue;
      (ty ? iron : wood).add(x, y + 0.045, z, rot, th, h, th, [c, c * 0.93, c * 0.85]);
      let a = [x + r.s(), 0, z + r.s()],
        w = r() * TAU;
      for (let k = 0; k < 7; k++) {
        w += r.s() * 1.5;
        const b = [a[0] + Math.cos(w) * 0.42, 0, a[2] + Math.sin(w) * 0.42];
        a[1] = F.ground(a[0], a[2]) + 0.03 + (k % 3 == 1 ? r() * 0.16 : 0);
        b[1] = F.ground(b[0], b[2]) + 0.03 + (k % 3 == 0 ? r() * 0.16 : 0);
        strand(bt, 1, a, b, -0.04, 0.0075, 0.25, 0.02);
        a = b;
      }
    }
    // sheets for the view from further off
    const A = [],
      B = [],
      W = [];
    for (let i = 0; i < N; i++)
      for (let x = -66; x < 66; x++) {
        if (open(x + 0.5, 0.1)) continue;
        const z = lerp(zt, zb, i / (N - 1));
        A.push(x, F.ground(x, z) - 0.03, z);
        B.push(x + 1, F.ground(x + 1, z) - 0.03, z);
        W.push(ger ? 1.55 : 1.35);
      }
    const cm = new T.Mesh(inst(base, A, B, W), cmat);
    cm.renderOrder = 4;
    cards.push({ m: cm, z: z0 });
    G.add(cm);
    // knife rests where the pickets were thin
    if (ger)
      for (const x of bt ? [-7, 7.5, 14.2, 29.5, 39] : [-11, 3.4, 11.3, 26.8, 34.5, 43]) {
        const z = lerp(zt, zb, r.r(0.25, 0.75)),
          [sx, sz] = F.slope(x, z);
        rest.add(x, F.ground(x, z), z, [r.s() * 0.35, sz * 0.6, sx * 0.6 + r.s() * 0.1], 1, r.r(0.92, 1.06), 1, [0.72, 0.68, 0.62]);
        for (let q = 0; q < 9; q++) {
          const y = F.ground(x, z),
            t0 = [x + r.s() * 1.4, y + r.r(0.3, 1.25), z + r.s() * 0.45],
            t1 = [x + r.s() * 1.4, y + r.r(0.3, 1.25), z + r.s() * 0.45];
          strand(bt, 1, t0, t1, r.s() * 0.12, 0.0075, 0.4, 0.03);
        }
      }
  });
  // what holds you, as before: the ground under each belt, all but the gaps
  for (const [z0, rows, dz, gap] of BELTS)
    for (let x = gx0; x < 70; x += CELL)
      for (let z = z0 - (rows - 1) * dz - 0.8; z < z0 + 0.8; z += CELL) {
        if (gap.some(g => Math.abs(x + 0.25 - g[0]) < g[1] - 0.2)) continue;
        const k = gi(x + 0.1, z);
        if (k >= 0 && x < 66.5 && x > -66.5) dens[k] = 1;
      }
  // cloth left on the barbs
  {
    const dm = dull(builtMat(true), 'litter');
    const rag = new Heap(scene, ragGeo(Bld, 3), dm, 40),
      cl = [
        [0.62, 0.6, 0.4],
        [0.5, 0.5, 0.36],
        [0.42, 0.47, 0.42],
        [0.7, 0.66, 0.52],
      ],
      S = snags.filter(s => s[3] < 2 && s[0] > -4 && s[0] < 44);
    for (let i = 0; i < 40 && S.length; i++) {
      const s = S.splice(Math.floor(r() * S.length), 1)[0],
        k = r.r(0.75, 1.35),
        c = r.pick(cl),
        v = r.r(0.24, 0.5);
      rag.add(s[0], s[1] + 0.015, s[2], [r.s() * 1.1 + (r() < 0.5 ? Math.PI : 0), r.s() * 0.15, r.s() * 0.3], k * r.r(0.6, 1.1), k, k, c.map(q => q * v));
    }
    rag.done();
    stakes.push(rag);
  }
  for (const h of [wood, iron, far, rest]) h.done();
  let n = 0;
  for (const k in cs) {
    const c = cs[k],
      g = inst(base, c.flatMap(q => q.a), c.flatMap(q => q.b), c.flatMap(q => q.w)),
      A = g.attributes.a.array,
      o = new T.Vector3();
    for (let i = 0; i < A.length; i += 3) o.add({ x: A[i], y: A[i + 1], z: A[i + 2] });
    o.divideScalar(A.length / 3);
    let R = 0;
    for (let i = 0; i < A.length; i += 3) R = Math.max(R, Math.hypot(A[i] - o.x, A[i + 1] - o.y, A[i + 2] - o.z));
    g.boundingSphere = new T.Sphere(o, R + 0.6);
    const m = new T.Mesh(g, mat);
    m.renderOrder = 5;
    chunks.push({ m, b: {}, c: o, n: [c[0].w.length, c[0].w.length + c[1].w.length, A.length / 3] });
    n += A.length / 3;
    G.add(m);
  }
  dens0 = dens.slice();
  scene.add(G);
  return { group: G, mat, n };
}
function inst(base, a, b, w) {
  const g = new T.InstancedBufferGeometry();
  g.index = base.index;
  g.setAttribute('position', base.attributes.position);
  g.setAttribute('a', new T.InstancedBufferAttribute(new Float32Array(a), 3));
  g.setAttribute('b', new T.InstancedBufferAttribute(new Float32Array(b), 3));
  g.setAttribute('w', new T.InstancedBufferAttribute(new Float32Array(w), 1));
  g.instanceCount = w.length;
  g.boundingSphere = new T.Sphere(new T.Vector3(0, 2, a[2]), 75);
  return g;
}
// k: how much of the usual distance to draw to. beyond the strands the dark sheets stand in for them
export function near(cam, k = 1) {
  for (const c of chunks) {
    const d = Math.hypot(c.c.x - cam.x, c.c.z - cam.z) / k;
    c.m.visible = d < 52;
    if (d < 52) c.m.geometry.instanceCount = c.n[d < 20 ? 2 : d < 36 ? 1 : 0];
  }
  for (const c of cards) c.m.visible = Math.abs(cam.z - c.z) < (c.z < -60 ? 165 : 70);
}
// something from elsewhere that hangs on the wire, and goes when it is cut
export const hang = h => stakes.push(h);
// whole again, for the next class
export function mend() {
  if (!dens0) return;
  dens.set(dens0);
  for (const { m } of [...chunks, ...cards])
    if (m.whole) {
      m.geometry.attributes.w.array.set(m.whole);
      m.geometry.attributes.w.needsUpdate = true;
      m.whole = null;
    }
  for (const h of stakes)
    if (h.whole) {
      h.M.set(h.whole);
      for (let k = 0; k < h.M.length; k += 16) h.M[k + 13] = F.ground(h.M[k + 12], h.M[k + 14]) + h.D[k / 16]; // the ground may lie lower now
    }
  for (const p of posts) p[3] = Math.abs(p[3]);
  stir();
}
export function cut(x, z, rad) {
  const r2 = rad * rad;
  for (const m of [...chunks.filter(c => Math.hypot(c.c.x - x, c.c.z - z) < 18), ...cards.filter(c => Math.abs(c.z - z) < 14)].map(c => c.m)) {
    const g = m.geometry,
      a = g.attributes.a.array,
      b = g.attributes.b.array,
      w = g.attributes.w;
    let hit = false;
    for (let i = 0; i < w.count; i++) {
      const X = (a[i * 3] + b[i * 3]) / 2 - x,
        Z = (a[i * 3 + 2] + b[i * 3 + 2]) / 2 - z;
      if (X * X + Z * Z * 0.55 < r2 && w.array[i] > 0) {
        if (!m.whole) m.whole = w.array.slice();
        w.array[i] = 0;
        hit = true;
      }
    }
    if (hit) w.needsUpdate = true;
  }
  // pickets in the way are pushed over, knife rests dragged aside, cloth goes with the wire
  for (const h of stakes) {
    const M = h.M;
    for (let k = 0; k < M.length; k += 16) {
      const X = M[k + 12] - x,
        Z = M[k + 14] - z,
        d = Math.sqrt(X * X + Z * Z * 0.55);
      if (h == stakes[3] ? d > rad + 1 : d > rad) continue;
      if (!h.whole) h.whole = h.M.slice();
      if (h == stakes[3]) M[k + 12] = x + (X < 0 ? -1 : 1) * (rad + 1.7);
      else if (stakes.indexOf(h) > 3) M[k + 15] = 0;
      else {
        const l = Math.hypot(M[k + 4], M[k + 5], M[k + 6]),
          s = Math.hypot(M[k], M[k + 1], M[k + 2]),
          e = X < 0 ? -1 : 1;
        M.set([0, s, 0, 0, e * l * 0.93, l * 0.09, l * 0.35, 0, s * 0.35, 0, -s * 0.93 * e, 0], k);
        M[k + 13] = F.ground(M[k + 12], M[k + 14]) + 0.06;
      }
    }
  }
  for (const p of posts) if ((p[0] - x) ** 2 + (p[2] - z) ** 2 * 0.55 < r2) p[3] = -Math.abs(p[3]);
  stir();
  for (let i = -6; i <= 6; i++)
    for (let j = -6; j <= 6; j++) {
      const px = x + i * CELL * 0.5,
        pz = z + j * CELL * 0.5;
      if ((px - x) ** 2 + (pz - z) ** 2 * 0.55 < r2 * 0.9) {
        const k = gi(px, pz);
        if (k >= 0) dens[k] = 0;
      }
    }
}
