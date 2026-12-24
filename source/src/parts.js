// smoke, dust, flying earth, sparks, bullets passing, blood in the air
import * as T from 'three';
import * as F from './field.js';
import { U, SKY, FOG } from './gfx.js';
import { ST } from './stage.js';
import * as DB from './debris.js';
import { clamp, lerp, rng, TAU } from './util.js';
const N = 2600,
  r = rng(3);
let geo,
  mesh,
  mat,
  A,
  B,
  C,
  D,
  n = 0;
const P = [];
const free = [];
// tiles: 0-7 thick smoke, 8-15 thin smoke, 16-23 clusters of clods, 24-31 jets of earth, 32-35 what a bullet throws up
export function init(pscene, tex) {
  const rows = Math.max(8, Math.round((tex.image ? tex.image.height : 2048) / 256));
  geo = new T.InstancedBufferGeometry();
  const q = new T.PlaneGeometry(1, 1);
  geo.index = q.index;
  geo.setAttribute('position', q.attributes.position);
  geo.setAttribute('uv', q.attributes.uv);
  const at = k => {
    const a = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4);
    a.setUsage(T.DynamicDrawUsage);
    geo.setAttribute(k, a);
    return a;
  };
  A = at('a');
  B = at('b');
  C = at('c');
  D = at('d');
  mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    premultipliedAlpha: true,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    blendSrcAlpha: T.OneFactor,
    blendDstAlpha: T.OneMinusSrcAlphaFactor,
    uniforms: { ...U, tx: { value: tex }, dep: { value: null }, nf: { value: new T.Vector2(0.05, 1600) }, pxs: { value: new T.Vector2(1, 1) } },
    vertexShader: `attribute vec4 a,b,c,d;varying vec2 v;varying vec4 vc;varying vec3 vW;varying vec4 vk;varying float vz;varying vec3 L;varying vec2 loc;uniform vec3 uSunDir;void main(){vec3 cx=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),cy=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);float s=sin(b.x),k=cos(b.x);vec2 p=vec2(position.x*k-position.y*s,position.x*s+position.y*k)*a.w;vec3 X=cx,Y=cy;
  if(d.w>0.){vec3 dir=normalize(d.xyz);vec3 vw=normalize(a.xyz-cameraPosition);X=normalize(cross(dir,vw));Y=dir;p=vec2(position.x*a.w,position.y*d.w);}
  vec3 w=a.xyz+X*p.x+Y*p.y;vW=w;vec4 q=viewMatrix*vec4(w,1.);vz=-q.z;gl_Position=projectionMatrix*q;float t=b.y;v=(vec2(mod(t,4.),${rows - 1}.-floor(t/4.))+vec2(uv.x,uv.y))/vec2(4.,${rows}.);loc=uv;vc=c;vk=b;vec3 l=vec3(dot(uSunDir,X),dot(uSunDir,Y),dot(uSunDir,normalize(cameraPosition-a.xyz)));float cs=cos(-b.x),sn=sin(-b.x);L=d.w>0.?l:vec3(l.x*cs-l.y*sn,l.x*sn+l.y*cs,l.z);}`,
    fragmentShader:
      SKY +
      FOG +
      `precision highp sampler2D;uniform sampler2D tx;uniform highp sampler2D dep;uniform vec2 nf,pxs;varying vec2 v;varying vec2 loc;varying vec4 vc,vk;varying vec3 vW;varying float vz;varying vec3 L;
 void main(){vec2 uv=gl_FragCoord.xy/pxs;float z=texture2D(dep,uv).r;float sd=nf.x*nf.y/(nf.y-z*(nf.y-nf.x));float so=clamp((sd-vz)/max(vk.w,.001),0.,1.);so*=clamp((vz-.25)/max(vk.w*.6,.05),0.,1.);if(so<=0.)discard;
  vec4 t=texture2D(tx,vec2(v.x,1.-v.y));
  if(vk.z>2.5){vec2 q=(loc-.5)*2.;float rr=length(q),an=atan(q.y,q.x)+vk.x*3.;float na=.5+.22*cos(an*2.+vk.y*1.7)+.2*cos(an*3.-vk.y*2.9)+.12*cos(an*7.+vk.y*4.1);float sp=.20+.85*pow(clamp(na,0.,1.),2.6);float g=clamp(1.-rr/sp,0.,1.);g=pow(g,1.35)*(.5+1.1*t.g);float a=g*vc.a*so;gl_FragColor=vec4((vc.rgb+vec3(4.,3.2,2.2)*g*g)*a,0.);return;}
  if(vk.z>1.5){float qd=dot(loc-.5,loc-.5);float g=exp(-qd*18.)*smoothstep(.25,.06,qd);float a=g*vc.a*so;gl_FragColor=vec4(vc.rgb*a,a*.0);return;}
  if(vk.z<-.5){float g=smoothstep(.5,.0,abs(loc.x-.5))*smoothstep(0.,.25,loc.y)*smoothstep(1.,.6,loc.y);float a=g*vc.a*so;gl_FragColor=vec4(vc.rgb*a,a*.35);return;}
  float fr=clamp(-vk.z*2.,0.,1.);float al=t.a*(fr>0.?mix(1.,smoothstep(fr*.62,fr*.62+.34,t.a*(.34+.46*(t.r+t.b)+.2*t.g)),min(1.,fr*2.2)):1.)*vc.a*so;if(al<.003)discard;float li=t.r*max(L.x,0.)+t.b*max(-L.x,0.)+t.g*max(L.y,0.)+ (.5-.35*t.a)*max(L.z,0.);float back=max(-L.z,0.);li+=back*(pow(1.-t.a*.92,2.)*1.5+.06);vec3 amb=mix(uHor,uZen,.4)*(.42+.35*t.g);vec3 col=vc.rgb*(amb+uSunCol*uGlow*li*1.9);col+=vc.rgb*max(vk.z,0.)*vec3(9.,3.4,.9)*t.g;vec3 w=vW;col=haze(col,w,cameraPosition);gl_FragColor=vec4(col*al,al);}`,
  });
  mesh = new T.Mesh(geo, mat);
  mesh.frustumCulled = false;
  pscene.add(mesh);
  for (let i = 0; i < N; i++) P.push({ on: false });
  for (let i = N - 1; i >= 0; i--) free.push(i);
}
export function bind(depth, w, h, near, far) {
  mat.uniforms.dep.value = depth;
  mat.uniforms.nf.value.set(near, far);
  mat.uniforms.pxs.value.set(w, h);
}
export function add(o) {
  if (!free.length) return null;
  const i = free.pop(),
    p = P[i];
  Object.assign(
    p,
    {
      on: true,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      g: 0,
      drag: 0,
      s0: 0.2,
      s1: 1,
      rot: r() * TAU,
      vr: 0,
      tile: 0,
      glow: 0,
      soft: 0.5,
      cr: 1,
      cg: 1,
      cb: 1,
      a: 1,
      life: 1,
      t: 0,
      fi: 0.05,
      fo: 0.6,
      len: 0,
      wind: 1,
      dx: 0,
      dy: 0,
      dz: 0,
      floor: false,
      delay: 0,
      base: false,
      hug: 0,
      lg: 0,
      fray: 0,
      spin: 0,
      tip: 0,
    },
    o,
  );
  p.i = i;
  if (p.base) {
    p.bx = p.x;
    p.by = p.y;
    p.bz = p.z;
    p.len = p.l0;
  }
  return p;
}
export const wind = { x: 0.9, z: 0.25 };
const V = new T.Vector3();
const ord = [];
export function update(dt, cam) {
  lamp(dt);
  DB.update(dt);
  ord.length = 0;
  for (const p of P) {
    if (!p.on) continue;
    if (p.delay > 0) {
      p.delay -= dt;
      continue;
    }
    p.t += dt;
    if (p.t >= p.life) {
      p.on = false;
      free.push(p.i);
      continue;
    }
    const k = Math.exp(-p.drag * dt);
    p.vx = p.vx * k + (1 - k) * wind.x * p.wind;
    p.vy = p.vy * k;
    p.vz = p.vz * k + (1 - k) * wind.z * p.wind;
    p.vy -= p.g * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
    p.rot += p.vr * dt;
    if (p.hug) p.y = F.ground(p.x, p.z) + p.hug * (1 + p.lg * Math.min(1, (p.t / p.life) * 1.6));
    else if (p.floor) {
      const g = F.foot(p.x, p.z);
      if (p.y < g) {
        if (g - p.y > 0.6) p.t = p.life;
        p.y = g;
        p.vy *= -0.2;
        p.vx *= 0.4;
        p.vz *= 0.4;
        p.vr *= 0.3;
        p.spin = 0;
      }
    }
    if (p.tip) {
      p.dx += wind.x * p.tip * dt;
      p.dz += wind.z * p.tip * dt;
    }
    if (p.spin) {
      const c = Math.cos(p.spin * dt),
        q = Math.sin(p.spin * dt),
        a = p.dx,
        b = p.dy;
      p.dx = a * c - b * q;
      p.dy = a * q + b * c;
    }
    if (p.base) {
      const q = 1 - Math.pow(1 - Math.min(1, p.t / p.up), 2.4);
      p.len = p.l0 + (p.l1 - p.l0) * q;
      const f = Math.max(0, p.t - p.up * 0.8);
      p.x = p.bx + p.dx * p.len * 0.5 + f * wind.x * 0.5;
      p.y = p.by + p.dy * p.len * 0.5 - f * f * 3.2;
      p.z = p.bz + p.dz * p.len * 0.5 + f * wind.z * 0.5;
    }
    V.set(p.x - cam.position.x, p.y - cam.position.y, p.z - cam.position.z);
    p.d = V.lengthSq();
    ord.push(p);
  }
  ord.sort((a, b) => b.d - a.d);
  let i = 0;
  for (const p of ord) {
    const t = p.t / p.life,
      k = i * 4,
      e = 1 - Math.pow(1 - t, p.pow || 2.2),
      sz = p.s0 + (p.s1 - p.s0) * e;
    // a cloud you are standing in would be drawn over the whole picture again and again: let the nearest layers go
    let near = 1;
    if (sz > 1.4 && !p.base && p.glow < 1.5) {
      near = clamp((Math.sqrt(p.d) / Math.max(sz, p.len * (1 + p.lg * e) * 0.55) - 0.35) / 0.65);
      if (near < 0.03) continue;
    }
    A.array[k] = p.x;
    A.array[k + 1] = p.y;
    A.array[k + 2] = p.z;
    A.array[k + 3] = sz;
    B.array[k] = p.rot;
    B.array[k + 1] = p.tile;
    B.array[k + 2] = p.glow > 0 && p.glow < 1.5 ? p.glow * Math.max(0, 1 - t * (p.gf || 6)) : p.fray ? -0.49 * p.fray * clamp((t - 0.25) / 0.75) : p.glow;
    B.array[k + 3] = p.soft;
    C.array[k] = p.cr;
    C.array[k + 1] = p.cg;
    C.array[k + 2] = p.cb;
    C.array[k + 3] = p.a * near * clamp(p.t / p.fi) * clamp((1 - t) / p.fo);
    D.array[k] = p.dx;
    D.array[k + 1] = p.dy;
    D.array[k + 2] = p.dz;
    D.array[k + 3] = p.len * (1 + p.lg * e);
    i++;
  }
  n = i;
  geo.instanceCount = n;
  mesh.visible = n > 0;
  for (const a of [A, B, C, D]) {
    a.clearUpdateRanges();
    a.addUpdateRange(0, n * 4);
    a.needsUpdate = true;
  }
}
export const count = () => n;
export function clear() {
  for (const p of P)
    if (p.on) {
      p.on = false;
      free.push(p.i);
    }
  if (FL.on) lamp(9);
  DB.clear();
}
// the flash of a burst lights the ground and the men round it for a moment
const FL = { on: false, t: 0, d: 0.1, k: 0 };
export function flash(x, y, z, k, c = [1, 0.62, 0.3], d = 0.16) {
  const l = ST.lamp;
  if (!l || (!FL.on && l.intensity > 0) || (FL.on && FL.k * (1 - FL.t / FL.d) > k)) return;
  Object.assign(FL, { on: true, t: 0, d, k });
  l.position.set(x, y, z);
  l.color.setRGB(c[0], c[1], c[2]);
  l.distance = 14 + 32 * Math.min(1.4, k);
  l.intensity = 520 * k;
}
function lamp(dt) {
  if (!FL.on) return;
  const l = ST.lamp;
  FL.t += dt;
  const q = 1 - FL.t / FL.d;
  if (q > 0) l.intensity = 520 * FL.k * q * q;
  else {
    FL.on = false;
    l.intensity = 0;
    l.distance = 4;
    l.color.set(0xffb060);
  }
}
const R = (a, b) => a + (b - a) * r();
// ---- recipes
export const earth = [0.2, 0.165, 0.125],
  pale = [0.46, 0.42, 0.36],
  black = [0.085, 0.078, 0.072];
export function smoke(x, y, z, s, o = {}) {
  const c = o.c || pale;
  return add({
    x,
    y,
    z,
    vx: R(-0.4, 0.4),
    vy: R(0.1, 0.5),
    vz: R(-0.4, 0.4),
    drag: 0.6,
    s0: s * 0.55,
    s1: s * 1.35,
    vr: R(-0.12, 0.12),
    tile: 8 + Math.floor(r() * 8),
    soft: s * 0.35,
    cr: c[0],
    cg: c[1],
    cb: c[2],
    a: 0.5,
    life: R(7, 12),
    fi: 1.2,
    fo: 0.55,
    pow: 1.4,
    ...o,
  });
}
export const last = { n: 0, x: 0, z: 0 }; // the latest burst, so that men can turn their heads to it
// ---- shells. every size has its own shape, timing and weight
const t8 = n => n + Math.floor(r() * 8),
  tone = (c, q) => ({ cr: c[0] * q, cg: c[1] * q, cb: c[2] * q });
// jets: [how many, height from, to, lean from, to]
const SH = {
  // 77 mm, the whizz-bang: a crack, a low quick fan of dirt thrown on past the hole, a scrap of grey smoke
  whizz: { jets: [[3, 3.2, 5, 0.05, 0.35], [7, 1.7, 3.7, 0.35, 1.3]], up: [0.12, 0.22], life: [0.6, 1.0], foot: 0.3, on: 0.42, lumps: 4, lv: [4, 9], smoke: 9, ring: 9, rv: 10, hang: 0, chips: 14, fl: 0.7, ear: 0.24 },
  // 10.5 cm howitzer: a ragged brown crown, taller than a house
  how: { jets: [[3, 7, 10.5, 0, 0.15], [7, 4, 8, 0.16, 0.62], [5, 2.4, 4.4, 0.7, 1.45]], up: [0.34, 0.58], life: [1.3, 2.1], foot: 0.7, on: 0.08, lumps: 11, lv: [5, 13], smoke: 13, ring: 14, rv: 13, hang: 4, chips: 26, fl: 0.85, ear: 0.2 },
  // 15 cm, the five-nine: a black column higher than the trees that stands, leans and rains earth
  big: { jets: [[4, 13, 19, 0, 0.13], [8, 7, 13, 0.13, 0.48], [7, 3.4, 7, 0.6, 1.35]], up: [0.7, 1.15], life: [2.1, 3.3], foot: 1.5, on: 0.04, lumps: 11, lv: [8, 17], smoke: 18, ring: 18, rv: 17, hang: 5, chips: 28, rain: 18, fl: 1.35, ear: 0.13 },
};
export const kindOf = (k, q = r()) => (k < 1.02 ? (q < 0.52 ? 'whizz' : q < 0.92 ? 'how' : 'big') : k < 1.28 ? (q < 0.28 ? 'whizz' : q < 0.7 ? 'how' : 'big') : q < 0.12 ? 'whizz' : q < 0.4 ? 'how' : 'big');
export function boom(x, y, z, k = 1, o = {}) {
  if (!o.far) Object.assign(last, { n: last.n + 1, x, z });
  const pit = F.sB.at(x, z) < 0.2 || F.sG.at(x, z) < 0.2, // inside a trench nothing can run out along the ground
    kind = o.kind || (pit ? 'how' : kindOf(k)),
    S = SH[kind],
    far = o.far,
    big = kind == 'big',
    wz = kind == 'whizz',
    dn = (far ? 0.46 : 1) * (0.55 + 0.45 * (ST.Q ? ST.Q.crowd : 1)),
    N = n => Math.max(1, Math.round(n * dn)),
    ec = o.c || earth,
    sm = wz ? [0.3, 0.285, 0.265] : big ? [0.05, 0.046, 0.043] : [0.12, 0.103, 0.085],
    lx = R(-0.12, 0.12),
    lz = R(-0.1, 0.1) + S.on;
  // flash
  add({ x, y: y + 0.8 * k, z, s0: (wz ? 1.3 : 2) * k, s1: (big ? 9 : wz ? 5 : 6.5) * k, life: big ? 0.13 : 0.085, fi: 0.001, fo: 0.8, a: far ? 0.8 : 1.2, glow: 3, tile: Math.floor(r() * 16), cr: 6, cg: wz ? 3.4 : big ? 2.1 : 2.7, cb: wz ? 1.4 : 0.7, soft: 1 });
  add({ x, y: y + 0.8 * k, z, s0: 2 * k, s1: (big ? 14 : 9) * k, life: big ? 0.18 : 0.12, fi: 0.001, fo: 1, a: far ? 0.16 : 0.26, glow: 2, cr: 7, cg: 3.4, cb: 1.2, soft: 2 });
  if (!far) flash(x, y + 1.7 * k, z, S.fl * k * (pit ? 0.25 : 1), wz ? [1, 0.74, 0.44] : [1, 0.56, 0.24], big ? 0.24 : 0.15);
  // jets of torn earth, rooted in the hole
  for (const [n, h0, h1, w0, w1] of S.jets)
    for (let i = 0, m = N(n); i < m; i++) {
      const a = ((i + r()) / m) * TAU,
        w = R(w0, w1),
        dx = Math.cos(a) * w + lx,
        dz = Math.sin(a) * w + lz,
        l = Math.hypot(dx, 1, dz),
        H = R(h0, h1) * k,
        up = R(S.up[0], S.up[1]) * lerp(1.1, 0.75, clamp(w)),
        wd = H * R(0.36, 0.56),
        ft = S.foot * k * (w1 < 0.2 ? 0.45 : 1),
        q = Math.cos(a) * ft * R(0.2, 1),
        e = Math.sin(a) * ft * R(0.2, 1);
      add({ base: true, x: x + q + dx * 0.4 * k, y: y - 0.35 * k, z: z + e + dz * 0.4 * k, dx: dx / l, dy: 1 / l, dz: dz / l, l0: H * 0.16, l1: H, up, s0: wd * 0.42, s1: wd * 1.2, tile: t8(24), soft: 0.45 * k, ...tone(ec, S.ear * R(0.7, 1.25)), a: R(0.86, 1), life: R(S.life[0], S.life[1]), fi: 0.008, fo: 0.55, pow: 1.6, glow: i < 2 ? 0.8 : 0, gf: 14, wind: 0 });
    }
  // broken lumps that fly ahead of the jets
  for (let i = 0; i < (far ? 3 : N(S.lumps)); i++) {
    const a = r() * TAU,
      e = R(0.5, 1),
      dx = Math.cos(a) * (1.15 - e) * 0.95 + lx,
      dz = Math.sin(a) * (1.15 - e) * 0.95 + lz,
      l = Math.hypot(dx, e, dz),
      sp = R(S.lv[0], S.lv[1]) * k * (0.45 + e * 0.65);
    add({ x: x + dx * 0.5 * k, y: y + 0.3 * k, z: z + dz * 0.5 * k, vx: (dx / l) * sp, vy: (e / l) * sp, vz: (dz / l) * sp, g: 10.5, drag: 0.8, s0: R(0.5, 0.9) * k, s1: R(1.1, 2.3) * k, vr: R(-1.4, 1.4), tile: t8(16), soft: 0.3 * k, ...tone(ec, S.ear * R(0.7, 1.4)), a: R(0.7, 0.95), life: R(0.45, big ? 1.1 : 0.8), fi: 0.01, fo: 0.7, pow: 1.3, wind: 0.2 });
  }
  // smoke: a grey scrap, a brown trunk, or a black column. the higher it is the more the wind has it
  const top = big ? 14 : wz ? 2.4 : 7;
  if (!wz)
    for (let i = 0, m = (big ? 6 : 4) - (far ? 1 : 0); i < m; i++) {
      // the trunk itself, long pieces that overlap from the hole to the crown and tip over with the wind
      const h = ((i + 0.5) / m) * top * k,
        L = ((top * k) / m) * R(2.1, 2.7),
        up = big ? 0.5 : 0.35;
      add({ x: x + lx * h * 0.3, y: y + 0.3 + h * 0.1, z: z + lz * h * 0.3, vx: (lx * h * 0.7) / up, vy: (h * 0.9) / up, vz: (lz * h * 0.7) / up, drag: 1 / up, g: -0.3 / up, dx: lx * 0.6 + R(-0.08, 0.08), dy: 1, dz: lz * 0.6, len: L * 0.42, lg: 1.9, s0: (big ? 2.2 : 1.5) * k, s1: (big ? R(4.8, 6.2) : R(3.4, 4.4)) * (0.8 + (i / m) * 0.45) * k, tile: t8(8), soft: 1.1 * k, ...tone(sm, R(0.8, 1.25)), a: R(0.78, 0.98), life: big ? R(8, 13) : R(5, 8), fi: big ? 0.5 : 0.32, fo: 0.94, pow: 2.4, wind: 0.35 + h * 0.12, tip: 0.055, fray: 0.9 });
    }
  if (!wz)
    for (let i = 0; i < (far ? 2 : big ? 4 : 3); i++) add({ x: x + R(-0.7, 0.7) * S.foot * k, y: y + R(0.5, big ? 2.6 : 1.3) * k, z: z + R(-0.7, 0.7) * S.foot * k, vx: R(-0.3, 0.3), vy: R(0.1, 0.5), vz: R(-0.3, 0.3), drag: 0.8, s0: 1.6 * k, s1: (big ? R(4.4, 6.2) : R(3, 4.2)) * k, vr: R(-0.12, 0.12), tile: t8(8), soft: 1.2 * k, ...tone(sm, R(0.8, 1.4)), a: R(0.7, 0.92), life: big ? R(8, 12) : R(5, 7.5), fi: 0.35, fo: 0.95, pow: 2, wind: R(0.25, 0.5), fray: 1 });
  for (let i = 0, m = N(S.smoke); i < m; i++) {
    const h = Math.pow((i + r()) / m, 0.8),
      a = r() * TAU,
      thick = r() < (big ? 0.34 : 0.28), // thick billows roll up first and tear, thin ones stay
      dg = big ? 1.5 : wz ? 3.8 : 1.7,
      out = (wz ? R(2.5, 7) : R(0.7, 2.6)) * k,
      hh = h * top * k;
    add({
      x: x + Math.cos(a) * S.foot * 0.8 * k * r() + lx * hh * 0.5,
      y: y + 0.4 + hh * 0.12,
      z: z + Math.sin(a) * S.foot * 0.8 * k * r() + lz * hh * 0.5,
      vx: Math.cos(a) * out + lx * hh,
      vy: hh * dg * R(0.75, 1.1) + (wz ? R(-0.5, 2) : 0),
      vz: Math.sin(a) * out + lz * hh,
      g: big ? -0.6 : -0.35,
      drag: dg,
      s0: (wz ? R(0.4, 0.8) : R(0.9, 1.6) * (big ? 1.2 : 1)) * k,
      s1: (wz ? R(1.7, 2.9) : (big ? R(3.4, 5.6) : R(2.4, 4)) * (0.75 + h * 0.45) * (thick ? 0.9 : 1.25)) * k,
      vr: R(-0.4, 0.4),
      tile: t8(thick ? 0 : 8),
      soft: (wz ? 0.5 : 1) * k,
      ...tone(sm, R(0.7, 1.4)),
      a: (wz ? R(0.45, 0.7) : thick ? R(0.42, 0.66) : R(0.62, 0.92)) * (1 - h * 0.15),
      life: wz ? R(2, 4.4) : (big ? R(9, 16) : R(6, 11)) * (thick ? 0.36 : 1),
      fi: wz ? 0.03 : 0.16,
      fo: 0.95,
      pow: big ? 3 : 2.6,
      wind: 0.4 + hh * 0.12,
      fray: 1,
      glow: h < 0.3 && !wz ? 0.5 : 0,
      gf: 30,
    });
  }
  // a ring of dust runs out along the ground
  if (!pit)
    for (let i = 0, m = far ? 5 : N(S.ring); i < m; i++) {
      const a = ((i + r() * 0.8) / m) * TAU,
        v = S.rv * k * R(0.75, 1.2),
        h = (big ? R(1.3, 2.3) : wz ? R(0.5, 0.9) : R(0.9, 1.6)) * k;
      add({ x: x + Math.cos(a) * 0.8 * k, y, z: z + Math.sin(a) * 0.8 * k, vx: Math.cos(a) * v, vz: Math.sin(a) * v + S.on * 4, drag: big ? 2.1 : 2.7, hug: h * 0.45, lg: 0.7, dy: 1, len: h * 1.5, s0: h * 1.3, s1: h * R(3, 4.6), tile: t8(8), soft: h * 0.6, ...tone([0.2, 0.172, 0.138], R(0.45, 1.05)), a: R(0.2, 0.38), life: big ? R(2.6, 5) : R(1.5, 3), fi: 0.07, fo: 0.88, pow: 2, wind: 0.5, fray: 0.8 });
    }
  // what is left hanging in the air
  for (let i = 0, m = N(S.hang); i < m && S.hang; i++) {
    const h = R(0.8, big ? 9 : 5) * k;
    add({ x: x + R(-1.6, 1.6) * k, y: y + h, z: z + R(-1.6, 1.6) * k, vx: R(-0.4, 0.4), vy: R(0.1, 0.7), vz: R(-0.4, 0.4), drag: 0.5, s0: 2.4 * k, s1: R(4.5, big ? 8 : 6.5) * k, vr: R(-0.14, 0.14), tile: t8(8), soft: 2.2 * k, ...tone(big ? [0.12, 0.108, 0.095] : [0.2, 0.175, 0.145], R(0.85, 1.2)), a: big ? 0.5 : 0.42, life: big ? R(13, 21) : R(8, 14), fi: 0.9, fo: 0.88, pow: 1.4, delay: R(0.15, 0.6), wind: 0.5 + h * 0.13, fray: 1 });
  }
  if (far) return;
  // solid clods
  if (big) DB.toss(x, y, z, 26, [1.5, 9 * k], [8 * k, 21 * k], [0.03, 0.19 * k], { wide: 1.2, on: 0.6 });
  else if (wz) DB.toss(x, y, z, 6, [2, 7 * k], [3, 9 * k], [0.025, 0.09 * k], { on: 4 });
  else DB.toss(x, y, z, pit ? 10 : 15, [1.5, (pit ? 4 : 8) * k], [6 * k, 15 * k], [0.03, 0.14 * k], { on: 1 });
  // small stuff, and for the heavy one a long rain of it
  for (let i = 0, m = N(S.chips + (S.rain || 0)); i < m; i++) {
    const late = i >= N(S.chips),
      a = r() * TAU,
      s = R(1.5, wz ? 8 : 10) * k * (late ? 0.5 : 1),
      up = (late ? R(17, 27) : wz ? R(2.5, 10) : R(6, 18)) * k,
      sz = (0.018 + Math.pow(r(), 4) * 0.085) * (late ? 1.3 : 1) * k;
    add({ x: x + Math.cos(a) * R(0, 0.8) * k, y: y + 0.4, z: z + Math.sin(a) * R(0, 0.8) * k, vx: Math.cos(a) * s, vy: up, vz: Math.sin(a) * s + S.on * 9, g: 11, drag: 0.2, s0: sz, s1: sz, vr: R(-9, 9), tile: t8(0), soft: 0.05, ...tone([0.055, 0.044, 0.033], R(0.7, 1.5)), a: 1, life: late ? R(3, 5.4) : R(1.4, 3), fi: 0.01, fo: 0.05, floor: true, wind: 0.05 });
  }
}
// a stick bomb in a trench: a hard white crack, grey smoke that fills the bay, dirt shaken off the walls
export function bomb(x, y, z, k = 1) {
  add({ x, y: y + 0.4, z, s0: 0.7 * k, s1: 3.6 * k, life: 0.07, fi: 0.001, fo: 0.8, a: 1.3, glow: 3, tile: Math.floor(r() * 16), cr: 7, cg: 4.4, cb: 2, soft: 0.4 });
  add({ x, y: y + 0.4, z, s0: 1 * k, s1: 5 * k, life: 0.1, fi: 0.001, fo: 1, a: 0.32, glow: 2, cr: 7, cg: 4, cb: 1.7, soft: 0.8 });
  flash(x, y + 0.9, z, 0.13 * k, [1, 0.8, 0.52], 0.13);
  for (let i = 0; i < 9; i++) {
    const a = r() * TAU,
      w = i < 3 ? R(0, 0.3) : R(0.3, 1.2),
      l = Math.hypot(w, 1),
      H = R(1.2, i < 3 ? 3.2 : 2.2) * k;
    add({ base: true, x, y: y - 0.08, z, dx: (Math.cos(a) * w) / l, dy: 1 / l, dz: (Math.sin(a) * w) / l, l0: H * 0.2, l1: H, up: R(0.09, 0.16), s0: H * 0.25, s1: H * R(0.6, 0.85), tile: t8(24), soft: 0.12, ...tone(earth, R(0.26, 0.46)), a: 0.95, life: R(0.5, 0.95), fi: 0.004, fo: 0.6, pow: 1.5, wind: 0, glow: i < 3 ? 0.8 : 0, gf: 14 });
  }
  for (let i = 0; i < 15; i++) {
    const a = r() * TAU,
      v = R(1.5, 7) * k,
      c = R(0.8, 1.25);
    add({ x, y: y + R(0.2, 0.7), z, vx: Math.cos(a) * v, vy: R(0.3, 3.4), vz: Math.sin(a) * v * 0.6, g: -0.25, drag: 3.4, s0: R(0.3, 0.6) * k, s1: R(1.3, 2.5) * k, vr: R(-0.5, 0.5), tile: t8(r() < 0.4 ? 0 : 8), soft: 0.5, ...tone([0.17, 0.158, 0.143], c), a: R(0.4, 0.66), life: R(2.6, 5.6), fi: 0.02, fo: 0.92, pow: 2.6, wind: 0.35, fray: 1 });
  }
  for (let i = 0; i < 22; i++) {
    const a = r() * TAU,
      s = R(1.5, 9) * k,
      sz = R(0.008, 0.03);
    add({ x, y: y + 0.2, z, vx: Math.cos(a) * s, vy: R(1.5, 7), vz: Math.sin(a) * s, g: 10, drag: 0.4, s0: sz, s1: sz, vr: R(-9, 9), tile: t8(0), soft: 0.03, ...tone([0.06, 0.048, 0.036], R(0.7, 1.6)), a: 1, life: R(0.8, 1.6), fi: 0.01, fo: 0.08, floor: true, wind: 0 });
  }
  DB.toss(x, y, z, 4, [1.5, 5], [2, 6], [0.02, 0.07]);
  // a little later the walls let go
  for (let i = 0; i < 10; i++) add({ x: x + R(-2.6, 2.6), y: y + R(1.7, 2.3), z: z + (r() < 0.5 ? -1 : 1) * R(0.6, 0.95), vy: R(-0.4, 0.1), g: 5.5, drag: 0.8, s0: R(0.12, 0.25), s1: R(0.4, 0.8), vr: R(-1, 1), tile: t8(r() < 0.5 ? 16 : 8), soft: 0.15, ...tone(earth, R(0.7, 1.4)), a: R(0.3, 0.55), life: R(0.7, 1.2), fi: 0.05, fo: 0.7, delay: R(0.08, 0.4), wind: 0.1 });
}
// ---- bullets
// what a round throws up where it strikes. s says what it struck: earth, grass, chalk or water. (dx, dz) is the way it was going
export function spurt(x, y, z, dx, dz, k = 1, s = 'earth') {
  const c = ST.cam ? ST.cam.position : { x, z },
    off = Math.hypot(x - c.x, z - c.z) > 22, // far off a stem and its dust are enough
    wa = s == 'water',
    ch = s == 'chalk',
    dk = wa ? [0.5, 0.5, 0.47] : ch ? [0.42, 0.4, 0.35] : [0.066, 0.053, 0.039];
  for (let i = 0; i < (off ? 1 : 3); i++) {
    const t = i ? R(0.35, 0.95) : R(0.02, 0.24),
      sx = R(-0.24, 0.24),
      ax = dx * t + sx,
      az = dz * t + R(-0.12, 0.12),
      l = Math.hypot(ax, 1, az),
      H = (i ? R(0.5, 0.95) : R(1.15, 1.7) * (wa ? 1.35 : 1)) * k;
    add({ base: true, x, y: y - 0.05, z, dx: ax / l, dy: 1 / l, dz: az / l, l0: H * 0.3, l1: H, up: R(0.075, 0.12), s0: H * 0.3, s1: H * R(0.55, 0.85), tile: 32 + Math.floor(r() * 4), soft: 0.05, ...tone(dk, R(0.8, 1.25)), a: wa ? 0.75 : 1, life: R(0.3, 0.46) * (wa ? 1.5 : 1), fi: 0.004, fo: 0.5, pow: 1.6, wind: 0 });
  }
  // the dust stays a moment longer, so the eye can follow the line of the gun
  add({ x: x + dx * 0.1, y: y + 0.16, z: z + dz * 0.1, vx: dx * 0.5, vy: R(0.5, 1), vz: dz * 0.5, drag: 1.7, dx: R(-0.25, 0.25) + 0.15, dy: 1, dz: 0, len: 0.5 * k, lg: 1, s0: 0.22 * k, s1: R(0.8, 1.2) * k, tile: t8(8), soft: 0.2, ...tone(wa ? [0.6, 0.6, 0.57] : ch ? [0.5, 0.48, 0.43] : [0.3, 0.258, 0.205], R(0.8, 1.15)), a: wa ? 0.32 : R(0.4, 0.54), life: R(1.2, 1.9), fi: 0.03, fo: 0.9, pow: 2.6, wind: 0.8, fray: 0.8 });
  if (off) return;
  for (let i = 0; i < 4; i++) {
    const a = r() * TAU,
      v = R(0.4, 2) * k,
      sz = R(0.008, 0.022) * k,
      w = !wa && r() < (ch ? 0.8 : 0.22);
    add({ x, y: y + 0.05, z, vx: Math.cos(a) * v + dx * 1.2, vy: R(2, 5.4) * k, vz: Math.sin(a) * v + dz * 1.2, g: 10, s0: sz, s1: sz, vr: R(-9, 9), tile: t8(0), soft: 0.02, ...tone(w ? [0.5, 0.48, 0.42] : wa ? [0.45, 0.45, 0.43] : [0.06, 0.048, 0.036], 1), a: 1, life: R(0.5, 1), fi: 0.01, fo: 0.1, floor: true, wind: 0 });
  }
  if (s == 'grass')
    for (let i = 0; i < 4; i++) {
      const a = r() * TAU;
      add({ x: x + R(-0.12, 0.12), y: y + R(0.08, 0.2), z: z + R(-0.12, 0.12), vx: Math.cos(a) * R(0.3, 1.5) + dx, vy: R(1.6, 3.6), vz: Math.sin(a) * R(0.3, 1.5) + dz, g: 7, drag: 1.6, dx: R(-1, 1), dy: R(-0.6, 1), dz: R(-0.4, 0.4), len: R(0.1, 0.24), s0: 0.012, s1: 0.012, spin: R(-12, 12), tile: t8(0), soft: 0.02, ...tone([0.3, 0.27, 0.12], R(0.7, 1.2)), a: 1, life: R(0.6, 1.1), fi: 0.01, fo: 0.2, floor: true, wind: 0.6 });
    }
}
// a round that meets iron: wire, a picket, a plate
export function spark(x, y, z, dx = 0, dz = 1, k = 1) {
  add({ x, y, z, s0: 0.1 * k, s1: 0.2 * k, life: 0.05, fi: 0.001, fo: 0.8, a: 1, glow: 2, cr: 9, cg: 6, cb: 2.6, soft: 0.05 });
  for (let i = 0; i < 4; i++) {
    const a = R(-1.2, 1.2),
      b = R(-0.5, 1.1),
      vx = dx * 5 + Math.cos(a) * a * 6,
      vz = dz * 5 + R(-3, 3),
      l = Math.hypot(vx, b * 6, vz) || 1;
    add({ x, y, z, vx, vy: b * 6, vz, g: 9, drag: 1.5, dx: vx / l, dy: (b * 6) / l, dz: vz / l, len: R(0.1, 0.24) * k, s0: 0.011 * k, s1: 0.006 * k, glow: -1, cr: 8, cg: 4.4, cb: 1.5, a: 1, life: R(0.1, 0.22), fi: 0.001, fo: 0.7, soft: 0.05, wind: 0 });
  }
}
// or wood: pale splinters off a post
export function splinter(x, y, z, dx = 0, dz = 1, k = 1) {
  for (let i = 0; i < 8; i++) {
    const w = R(0.007, 0.018) * k;
    add({ x, y, z, vx: dx * R(0.5, 4) + R(-1.8, 1.8), vy: R(-0.4, 3.4), vz: dz * R(0.5, 4) + R(-1.4, 1.4), g: 9.5, drag: 0.5, dx: R(-1, 1), dy: R(-1, 1), dz: R(-0.5, 0.5), len: R(0.05, 0.17) * k, s0: w, s1: w, spin: R(-16, 16), tile: t8(0), soft: 0.03, ...tone([0.36, 0.28, 0.18], R(0.6, 1.2)), a: 1, life: R(0.5, 1), fi: 0.005, fo: 0.12, floor: true, wind: 0 });
  }
  add({ x, y, z, vx: dx, vy: 0.3, vz: dz, drag: 2, s0: 0.08 * k, s1: R(0.4, 0.6) * k, tile: t8(8), soft: 0.1, ...tone([0.42, 0.36, 0.28], 1), a: 0.4, life: R(0.5, 0.9), fi: 0.01, fo: 0.85, wind: 0.6, fray: 0.6 });
}
// a clod coming down
export function tap(x, y, z, k = 1) {
  add({ x, y: y + 0.06 * k, z, vy: R(0.2, 0.6), drag: 1.6, s0: 0.12 * k, s1: R(0.45, 0.8) * k, tile: t8(8), soft: 0.12, ...tone([0.36, 0.31, 0.245], R(0.8, 1.1)), a: 0.4, life: R(0.6, 1.1), fi: 0.02, fo: 0.88, wind: 0.6, fray: 0.6 });
  for (let i = 0; i < 2; i++) add({ x, y: y + 0.04, z, vx: R(-1.2, 1.2), vy: R(1, 2.4) * k, vz: R(-1.2, 1.2), g: 10, s0: 0.014 * k, s1: 0.014 * k, tile: t8(0), soft: 0.02, cr: 0.06, cg: 0.048, cb: 0.036, a: 1, life: 0.5, fi: 0.01, fo: 0.1, floor: true, wind: 0 });
}
// ---- what happens in front of your own eyes
// dirt off a near strike, flung at the face
export function fling(x, y, z, k = 1) {
  const c = ST.cam;
  if (!c) return;
  const ex = c.position.x - x,
    ey = c.position.y - y,
    ez = c.position.z - z,
    d = Math.hypot(ex, ey, ez) || 1;
  for (let i = 0; i < 9 * k; i++) {
    const v = R(6, 12),
      sz = R(0.004, 0.017);
    add({ x: x + ex * 0.12, y: y + ey * 0.12 + 0.05, z: z + ez * 0.12, vx: (ex / d) * v + R(-1.6, 1.6), vy: (ey / d) * v + R(0.3, 2.4), vz: (ez / d) * v + R(-1.6, 1.6), g: 9, s0: sz, s1: sz, vr: R(-9, 9), tile: t8(r() < 0.7 ? 0 : 16), soft: 0.02, ...tone([0.05, 0.04, 0.03], R(0.8, 1.6)), a: 1, life: R(0.35, 0.7), fi: 0.01, fo: 0.1, wind: 0 });
  }
}
// earth from a shell pattering down round your head, one breath of it
export function shower(k = 1) {
  const c = ST.cam;
  if (!c) return;
  const m = c.matrixWorld.elements,
    fx = -m[8],
    fz = -m[10],
    l = Math.hypot(fx, fz) || 1;
  for (let i = 0; i < 7 * k; i++) {
    const d = R(0.45, 2.6),
      s = R(-0.75, 0.75) * (0.4 + d),
      sz = 0.004 + Math.pow(r(), 3) * 0.028;
    add({ x: c.position.x + (fx / l) * d - (fz / l) * s, y: c.position.y + R(0.6, 1.9), z: c.position.z + (fz / l) * d + (fx / l) * s, vx: R(-0.5, 0.5), vy: R(-6, -2.5), vz: R(-0.5, 0.5), g: 9.8, s0: sz, s1: sz, vr: R(-8, 8), tile: t8(r() < 0.6 ? 0 : 16), soft: 0.02, ...tone([0.05, 0.04, 0.03], R(0.8, 1.6)), a: 1, life: R(0.35, 0.8), fi: 0.01, fo: 0.1, floor: true, wind: 0 });
  }
}
export function kick(x, y, z, k = 1) {
  for (let i = 0; i < 3; i++) {
    const dx = R(-0.24, 0.24),
      dz = R(-0.24, 0.24),
      l = Math.hypot(dx, 1, dz),
      H = (i ? R(0.35, 0.75) : R(0.7, 1.25)) * k;
    add({
      base: true,
      x,
      y: y - 0.04,
      z,
      dx: dx / l,
      dy: 1 / l,
      dz: dz / l,
      l0: H * 0.15,
      l1: H,
      up: R(0.14, 0.24),
      s0: H * 0.22,
      s1: H * R(0.5, 0.8),
      tile: 24 + Math.floor(r() * 8),
      soft: 0.06,
      cr: 0.062,
      cg: 0.05,
      cb: 0.037,
      a: R(0.8, 1),
      life: R(0.42, 0.7),
      fi: 0.005,
      fo: 0.6,
      pow: 1.5,
      wind: 0,
    });
  }
  for (let i = 0; i < 9; i++) {
    const a = r() * TAU,
      s = R(0.4, 1.8) * k;
    add({
      x,
      y: y + 0.05,
      z,
      vx: Math.cos(a) * s,
      vy: R(1.8, 4.6) * k,
      vz: Math.sin(a) * s,
      g: 10,
      s0: R(0.008, 0.024) * k,
      s1: R(0.008, 0.02) * k,
      tile: Math.floor(r() * 8),
      soft: 0.02,
      cr: 0.06,
      cg: 0.048,
      cb: 0.036,
      a: 1,
      life: R(0.5, 0.9),
      fi: 0.01,
      fo: 0.1,
      floor: true,
      wind: 0,
    });
  }
  for (let i = 0; i < 2; i++)
    add({
      x,
      y: y + 0.12,
      z,
      vy: R(0.2, 0.7),
      drag: 1.4,
      s0: 0.18 * k,
      s1: R(0.6, 1.0) * k,
      tile: 8 + Math.floor(r() * 8),
      soft: 0.2,
      cr: 0.34,
      cg: 0.29,
      cb: 0.23,
      a: 0.24,
      life: R(0.9, 1.4),
      fi: 0.03,
      fo: 0.8,
    });
}
export function streak(x, y, z, dx, dy, dz, L = 7) {
  add({ x, y, z, dx, dy, dz, len: L * 0.4, s0: 0.006, s1: 0.006, glow: -1, cr: 1.5, cg: 1.35, cb: 1.1, a: 0.12, life: 0.034, fi: 0.001, fo: 1, soft: 2.4 });
}
export function muzzle(x, y, z, k = 1) {
  const q = R(0.75, 1.2) * k;
  add({ x, y, z, s0: 0.34 * q, s1: 0.74 * q, life: 0.05, fi: 0.001, fo: 0.9, a: 1.1, glow: 3, tile: Math.floor(r() * 16), cr: 5.5, cg: 2.6, cb: 0.8, soft: 0.05 });
  add({ x, y, z, s0: 0.5 * q, s1: 1.1 * q, life: 0.05, fi: 0.001, fo: 1, a: 0.07, glow: 2, cr: 6, cg: 3.2, cb: 1.3, soft: 0.2 });
  for (let i = 0; i < 3; i++)
    add({
      x,
      y,
      z,
      vx: R(-0.5, 0.5),
      vy: R(0.1, 0.6),
      vz: R(-0.5, 0.5),
      drag: 2.4,
      s0: 0.06 * k,
      s1: R(0.3, 0.75) * k,
      tile: 8 + Math.floor(r() * 8),
      soft: 0.1,
      cr: 0.5,
      cg: 0.48,
      cb: 0.45,
      a: 0.2,
      life: R(0.5, 1.1),
      fi: 0.02,
      fo: 0.8,
    });
}
// a man is hit: dust and cloth jump off him, a few dark drops go on past him. nothing more than that
export function hit(x, y, z, dx = 0, dz = 0, k = 1) {
  for (let i = 0; i < 3; i++) {
    const s = i ? 1 : -0.7; // one small puff back out of the front, two on through
    add({ x: x + dx * 0.1 * s, y, z: z + dz * 0.1 * s, vx: dx * s * R(0.8, 2.6) + R(-0.4, 0.4), vy: R(0, 0.7), vz: dz * s * R(0.8, 2.6) + R(-0.4, 0.4), g: 0.6, drag: 4, s0: 0.07 * k, s1: R(0.34, 0.55) * k, vr: R(-2, 2), tile: t8(8), soft: 0.08, ...tone(i == 2 ? [0.06, 0.02, 0.016] : [0.13, 0.108, 0.08], R(0.8, 1.2)), a: i == 2 ? 0.6 : 0.8, life: R(0.4, 0.75), fi: 0.008, fo: 0.88, pow: 2.6, wind: 0.6, fray: 0.7 });
  }
  for (let i = 0; i < 4; i++) {
    const sz = R(0.008, 0.02) * k;
    add({ x, y, z, vx: dx * R(1, 3.6) + R(-0.7, 0.7), vy: R(0.2, 1.7), vz: dz * R(1, 3.6) + R(-0.7, 0.7), g: 9, drag: 0.4, s0: sz, s1: sz, tile: t8(0), soft: 0.03, cr: 0.05, cg: 0.003, cb: 0.002, a: 1, life: R(0.5, 0.9), fi: 0.01, fo: 0.1, floor: true, wind: 0 });
  }
  for (let i = 0; i < 3; i++) add({ x, y, z, vx: dx * R(-0.5, 2) + R(-0.8, 0.8), vy: R(0.3, 1.6), vz: dz * R(-0.5, 2) + R(-0.8, 0.8), g: 4, drag: 2.4, dx: R(-1, 1), dy: R(-1, 1), dz: R(-0.5, 0.5), len: R(0.02, 0.05), s0: 0.016, s1: 0.016, spin: R(-14, 14), tile: t8(0), soft: 0.03, cr: 0.1, cg: 0.085, cb: 0.05, a: 1, life: R(0.5, 0.9), fi: 0.01, fo: 0.15, floor: true, wind: 0.4 });
}
// your own blood, or a wound at arm's length
export function blood(x, y, z, dx = 0, dz = 0, k = 1) {
  hit(x, y, z, dx, dz, k);
  for (let i = 0; i < 6; i++) {
    const sz = R(0.012, 0.03) * k;
    add({ x, y, z, vx: dx * R(0.5, 3) + R(-1.2, 1.2), vy: R(0.4, 2.4), vz: dz * R(0.5, 3) + R(-1.2, 1.2), g: 9, drag: 0.4, s0: sz, s1: sz, tile: t8(0), soft: 0.03, cr: 0.055, cg: 0.002, cb: 0.002, a: 1, life: R(0.6, 1), fi: 0.01, fo: 0.1, floor: true, wind: 0 });
  }
}
export function splash(x, y, z) {
  for (let i = 0; i < 8; i++)
    add({
      x,
      y,
      z,
      vx: R(-1, 1),
      vy: R(1, 2.6),
      vz: R(-1, 1),
      g: 9,
      s0: 0.03,
      s1: 0.05,
      tile: Math.floor(r() * 8),
      soft: 0.03,
      cr: 0.3,
      cg: 0.27,
      cb: 0.22,
      a: 0.8,
      life: 0.6,
      fi: 0.01,
      fo: 0.3,
      wind: 0,
    });
}
// a shrapnel shell: it bursts white in the air, and a moment later the ground below is whipped in a long oval
export function air(x, y, z, k = 1) {
  const cy = ST.cam ? Math.hypot(x - ST.cam.position.x, z - ST.cam.position.z) : 50;
  add({ x, y, z, s0: 1.2 * k, s1: R(4, 5.4) * k, life: 0.075, fi: 0.001, fo: 0.8, a: 1.1, glow: 3, tile: Math.floor(r() * 16), cr: 6.5, cg: 3.6, cb: 1.4, soft: 1 });
  add({ x, y, z, s0: 1.2 * k, s1: 7 * k, life: 0.1, fi: 0.001, fo: 1, a: 0.2, glow: 2, cr: 7, cg: 4.4, cb: 2.2, soft: 1 });
  // the ball of smoke: thick and white, thrown forward a little, then pulled out by the wind
  for (let i = 0; i < 13; i++) {
    const a = r() * TAU,
      b = R(-1, 1),
      q = Math.sqrt(1 - b * b),
      v = R(1, 7) * k,
      c = R(0.9, 1.08);
    add({ x, y, z, vx: Math.cos(a) * q * v, vy: b * v * 0.7 - 1.4, vz: Math.sin(a) * q * v + 3.5, g: -0.12, drag: 4.4, s0: R(0.6, 1.2) * k, s1: R(2.4, 4.3) * k, vr: R(-0.35, 0.35), tile: t8(i < 5 ? 0 : 8), soft: 0.6, ...tone([0.56, 0.545, 0.52], c), a: R(0.4, 0.68), life: R(7, 14), fi: 0.02, fo: 0.93, pow: 4.5, wind: R(0.9, 1.6), fray: 1 });
  }
  const h = y - F.ground(x, z);
  if (h < 3) return;
  const cx = x + R(-0.15, 0.15) * h,
    cz = z + h * R(0.6, 0.85),
    n = cy < 45 ? 22 : 11;
  for (let i = 0; i < n; i++) {
    const a = r() * TAU,
      q = Math.sqrt(r()),
      px = cx + Math.cos(a) * q * h * 0.36,
      pz = cz + Math.sin(a) * q * h * 0.66;
    if (F.sB.at(px, pz) < 0.3 || F.sG.at(px, pz) < 0.3) continue;
    const g = F.ground(px, pz),
      H = R(0.5, 1.1),
      dl = 0.05 + (h / 260) * 2 + r() * 0.13;
    add({ base: true, x: px, y: g - 0.05, z: pz, dx: R(-0.2, 0.2), dy: 0.95, dz: R(0.1, 0.4), l0: H * 0.3, l1: H, up: 0.09, s0: H * 0.3, s1: H * 0.7, tile: 32 + Math.floor(r() * 4), soft: 0.05, ...tone([0.07, 0.056, 0.042], R(0.8, 1.2)), a: 1, life: R(0.32, 0.5), fi: 0.004, fo: 0.5, pow: 1.6, wind: 0, delay: dl });
    add({ x: px, y: g + 0.2, z: pz, vy: R(0.3, 0.7), vz: 0.6, drag: 1.4, s0: 0.25, s1: R(0.9, 1.5), vr: R(-0.4, 0.4), tile: t8(8), soft: 0.2, ...tone([0.42, 0.37, 0.3], R(0.85, 1.1)), a: 0.5, life: R(1.3, 2.4), fi: 0.03, fo: 0.9, pow: 2.4, delay: dl, wind: 0.8, fray: 0.8 });
  }
}
// drifting smoke: long torn pieces lying low, that keep their shape while the wind carries them
export function puffwall(x, z, s = 9, o = {}) {
  const w = s * 1.75;
  return smoke(x, F.ground(x, z) + s * R(0.22, 0.4), z, w, {
    s0: w * 0.85,
    s1: w * 1.3,
    a: 0.36,
    life: R(12, 19),
    fi: 3,
    vy: R(0.02, 0.16),
    rot: R(-0.2, 0.2) + (r() < 0.5 ? Math.PI : 0),
    vr: R(-0.012, 0.012),
    soft: s * 0.5,
    c: [0.6, 0.57, 0.52],
    ...o,
  });
}
