// the player's own hands and rifle, and any other hand seen close up
import * as T from 'three';
import { patch, img, bytes } from './gfx.js';
import { clamp, damp, ss, noise } from './util.js';
import { P as ME } from './player.js';
let J,
  bin,
  tex = {};
export const VM = { occ: { value: 0.6 } };
export const texs = () => tex;
const tx = async (n, srgb, wrap) => {
  const t = new T.Texture(await img('tex/' + n + '.webp'));
  t.premultiplyAlpha = false;
  t.flipY = false;
  t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace;
  t.generateMipmaps = true;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.anisotropy = 8;
  if (wrap) t.wrapS = t.wrapT = T.RepeatWrapping;
  t.needsUpdate = true;
  return t;
};
export async function load() {
  const [b, j, fp, fpn, wo, wd, wdn, st] = await Promise.all([
    bytes('data/fp.bin'),
    fetch('data/fp.json').then(r => r.json()),
    tx('fp', true),
    tx('fp_n'),
    tx('wool', false, true),
    tx('fp_wood', true, true),
    tx('fp_wood_n', false, true),
    tx('fp_steel', false, true),
  ]);
  bin = b;
  J = j;
  tex = { fp, fpn, wo, wd, wdn, st };
}
// 17 bones of the hand, then lower sleeve, upper sleeve, and the hand itself
const NB_ = 20,
  V = (x, y, z) => new T.Vector3(x, y, z);
// at the outline a normal can point away from the eye, and a dotted black line follows
const FACE = '{vec3 q=normalize(vViewPosition);float d=dot(normal,q);if(d<.06)normal=normalize(normal+q*(.06-d));}';
const DEP = `gl_Position.z=mix(-gl_Position.w,gl_Position.z,uDep);`;
// anything carried in the hand is drawn in front of the world, like the hand
export function held(m) {
  const ob = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    ob && ob(s, r);
    s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position.z=mix(-gl_Position.w,gl_Position.z,.3);');
  };
  return m;
}
const unq = (q, n, w = 4) => {
  const s = new Uint16Array(bin, q.p, q.nv * w),
    o = new Float32Array(q.nv * 3);
  for (let i = 0; i < q.nv; i++) for (let k = 0; k < 3; k++) o[i * 3 + k] = q.lo[k] + (s[i * w + k] / 65535) * q.sz[k];
  return o;
};
const geos = {};
// one arm: skin (uv 0..1), khaki sleeve (v from 10, in metres from the cuff) and the grey shirt under it (v from 20)
function handGeo(s) {
  if (geos[s]) return geos[s];
  const L = s == 'L',
    m = L ? -1 : 1,
    p = [],
    n = [],
    uv = [],
    ao = [],
    bi = [],
    bw = [],
    f = [];
  const h = J.hand,
    hp = unq(h),
    hn = new Int8Array(bin, h.n, h.nv * 4),
    hu = new Uint16Array(bin, h.uv, h.nv * 2),
    hb = new Uint8Array(bin, h.bi, h.nv * 4),
    hw = new Uint8Array(bin, h.bw, h.nv * 4),
    hf = new Uint16Array(bin, h.f, h.nf * 3);
  for (let i = 0; i < h.nv; i++) {
    p.push(hp[i * 3] * m, hp[i * 3 + 1], hp[i * 3 + 2]);
    n.push((hn[i * 4] / 127) * m, hn[i * 4 + 1] / 127, hn[i * 4 + 2] / 127);
    uv.push(hu[i * 2] / 65535, hu[i * 2 + 1] / 65535);
    ao.push(1);
    for (let k = 0; k < 4; k++) {
      bi.push(hb[i * 4 + k]);
      bw.push(hw[i * 4 + k] / 255);
    }
  }
  for (let i = 0; i < hf.length; i += 3) L ? f.push(hf[i], hf[i + 2], hf[i + 1]) : f.push(hf[i], hf[i + 1], hf[i + 2]);
  // a ring shaped piece from sections [z, centre x, centre y, half width x, half width y, v]
  const ring = (R, N, U, bone, inside) => {
    const b0 = p.length / 3;
    R.forEach((q, i) => {
      for (let k = 0; k <= N; k++) {
        const a = (k / N) * Math.PI * 2,
          c = Math.cos(a),
          sn = Math.sin(a);
        p.push((q[1] + c * q[3]) * m, q[2] + sn * q[4], q[0]);
        const nx = c / q[3],
          ny = sn / q[4],
          l = Math.hypot(nx, ny);
        n.push((nx / l) * m, ny / l, 0);
        uv.push(...U(k / N, q, i));
        ao.push(q[6] ?? 1);
        bi.push(bone(q, i), 0, 0, 0);
        bw.push(1, 0, 0, 0);
      }
    });
    for (let i = 0; i < R.length - 1; i++)
      for (let k = 0; k < N; k++) {
        const a = b0 + i * (N + 1) + k,
          b = a + 1,
          c = a + N + 1,
          d = c + 1;
        (L ? [a, d, b, a, c, d] : [a, b, d, a, d, c]).forEach(x => f.push(x));
      }
  };
  // wrist: the skin goes on under the cuff
  ring(
    [
      [-0.021, -0.0085, 0.002, 0.0262, 0.0412, 0.1, 1],
      [-0.008, -0.0065, 0.001, 0.0238, 0.0362, 0.155, 1],
      [0.006, -0.004, 0, 0.0225, 0.0325, 0.215, 0.92],
      [0.04, 0, 0, 0.022, 0.027, 0.36, 0.4],
    ],
    20,
    (u, q) => [0.4 + 0.34 * Math.abs(u * 2 - 1), q[5]],
    (q, i) => (i < 3 ? 19 : 17),
  );
  // cuff of the grey flannel shirt
  ring(
    [
      [0.03, 0, 0, 0.028, 0.034, 0.03, 0.1],
      [-0.031, -0.006, 0.001, 0.0285, 0.0405, 0.003, 0.35],
      [-0.0335, -0.006, 0.001, 0.0298, 0.0418, 0.0015, 0.9],
      [-0.0325, -0.006, 0.001, 0.0308, 0.0428, 0, 1],
      [-0.02, -0.004, 0.001, 0.0318, 0.0418, 0.01, 0.95],
      [-0.004, -0.001, 0, 0.0325, 0.0395, 0.026, 0.55],
      [0.03, 0, 0, 0.032, 0.038, 0.05, 0.12],
    ],
    28,
    (u, q) => [u, 20 + q[5]],
    () => 17,
  );
  const S = J.sleeve[s],
    b0 = p.length / 3,
    sp = unq(S),
    sw = new Uint16Array(bin, S.p, S.nv * 4),
    sn = new Int8Array(bin, S.n, S.nv * 4),
    su = new Float32Array(bin, S.uv, S.nv * 2),
    sf = new Uint16Array(bin, S.f, S.nf * 3);
  for (let i = 0; i < S.nv; i++) {
    p.push(sp[i * 3], sp[i * 3 + 1], sp[i * 3 + 2]);
    n.push(sn[i * 4] / 127, sn[i * 4 + 1] / 127, sn[i * 4 + 2] / 127);
    ao.push(sn[i * 4 + 3] / 127);
    uv.push(su[i * 2], 10 + su[i * 2 + 1]);
    const w = sw[i * 4 + 3] / 65535;
    bi.push(17, 18, 0, 0);
    bw.push(1 - w, w, 0, 0);
  }
  for (const x of sf) f.push(x + b0);
  const g = new T.BufferGeometry(),
    A = (k, a, c) => g.setAttribute(k, new T.Float32BufferAttribute(a, c));
  A('position', p, 3);
  A('normal', n, 3);
  A('uv', uv, 2);
  A('ao1', ao, 1);
  g.setAttribute('bi', new T.Uint8BufferAttribute(bi, 4));
  A('bw', bw, 4);
  g.setIndex(new T.Uint16BufferAttribute(f, 1));
  return (geos[s] = g);
}
// finger shapes are kept for the right hand; the left one is a reflection
const FLIP = [1, -1, -1, -1, -1, 1, 1, 1, -1, 1, 1, 1];
const shapes = {};
function shape(s) {
  if (!shapes[s])
    shapes[s] = Object.fromEntries(
      Object.entries(J.poses).map(([k, v]) => {
        const a = new Float32Array(v);
        if (s == 'L') for (let i = 0; i < a.length; i++) a[i] *= i < 204 ? FLIP[i % 12] : i == 204 ? -1 : 1;
        return [k, a];
      }),
    );
  return shapes[s];
}
const KHAKI = [0.118, 0.093, 0.052];
const e0 = V(),
  e1 = V(),
  e2 = V(),
  e3 = V(),
  e4 = V(),
  m0 = new T.Matrix4();
export class Hand {
  constructor(side, o = {}) {
    this.s = side;
    this.world = !!o.world;
    this.B = new Float32Array(NB_ * 12);
    this.u = {
      uB: { value: Array.from({ length: NB_ * 3 }, () => new T.Vector4()) },
      uDep: { value: o.world ? 1 : 0.3 },
      uMud: { value: o.mud ?? 0.45 },
      uBld: { value: o.blood || 0 },
      uTin: { value: new T.Color(...(o.tint || [1, 1, 1])) },
      uCloth: { value: new T.Color(...(o.cloth || KHAKI)) },
      uDead: { value: o.dead || 0 },
      uOcc: o.world ? { value: o.occ ?? 0.7 } : VM.occ,
      uCut: { value: o.cut || 0 },
      uExt: { value: 0 },
    };
    const m = patch(new T.MeshStandardMaterial({ side: T.DoubleSide }), {
      key: 'hand',
      uniforms: { ...this.u, fpT: { value: tex.fp }, fpN: { value: tex.fpn }, woT: { value: tex.wo }, stT: { value: tex.st } },
      vpars: `attribute vec4 bi,bw;attribute float ao1;uniform vec4 uB[60];uniform float uDep;varying vec2 vT;varying float vA;varying vec3 vP;`,
      normalv:
        'vec4 SA=vec4(0.),SB=SA,SC=SA;for(int k=0;k<4;k++){int i=int(bi[k]+.5)*3;float w=bw[k];SA+=w*uB[i];SB+=w*uB[i+1];SC+=w*uB[i+2];}vec3 objectNormal=vec3(dot(SA.xyz,normal),dot(SB.xyz,normal),dot(SC.xyz,normal));',
      beginv: 'vec4 pq=vec4(position,1.);vec3 transformed=vec3(dot(SA,pq),dot(SB,pq),dot(SC,pq));',
      vert: 'vT=uv;vA=ao1;vP=transformed;',
      fpars: `uniform sampler2D fpT,fpN,woT,stT;uniform float uMud,uBld,uOcc,uCut,uDead;uniform vec3 uTin,uCloth;varying vec2 vT;varying float vA;varying vec3 vP;vec2 gN,gU;float gR,gA,gW,gS;`,
      surf: `if(uCut>0.&&vP.z>uCut)discard;vec3 col;gW=0.;gS=0.;
 if(vT.y<5.){ // skin
  vec4 c=texture2D(fpT,vT);vec3 n=texture2D(fpN,vT).xyz;float a=texture2D(stT,vT*1.15+.13).r,b=texture2D(stT,vT*4.7).r;col=c.rgb*uTin;
  if(uDead>0.){float y=dot(col,vec3(.3,.55,.15));col=mix(col,mix(vec3(y),col,.22)*vec3(1.0,1.03,.84),uDead);}
  float md=smoothstep(.80-uMud*.60,1.18-uMud*.60,c.a*.95+a*.30+b*.16);col=mix(col,vec3(.062,.044,.029)*(.75+b*.5),md*.88);
  gR=mix(n.z,.80,md*.8);gR-=.20*smoothstep(.60,.78,a)*(1.-md*.4);gN=(n.xy*2.-1.);
  if(uBld>0.){float q=smoothstep(1.02-uBld*.74,1.16-uBld*.62,a*.86+c.a*.22+b*.12);col=mix(col,mix(vec3(.17,.008,.005),vec3(.040,.002,.002),b*.6+c.a*.6),q*.95);gR=mix(gR,.24,q);}
  gU=vT;gA=vA*uOcc;col*=.45+.55*vA;gS=1.-md;
 }else{ // khaki serge, or the shirt
  bool sh=vT.y>15.;float s=vT.y-(sh?20.:10.);vec2 q=vec2(vT.x*6.,s/.0575);vec3 w=texture2D(woT,q).rgb;vec3 a=texture2D(stT,vec2(vT.x,s*3.1+.17)).rgb,b=texture2D(stT,vec2(vT.x*4.+.31,s*12.3)).rgb;
  col=(sh?vec3(.205,.188,.155):uCloth)*(.22+1.1*w.b);col*=.84+.34*a.r+.10*b.r;gN=(w.xy*2.-1.)*1.05;gA=vA;gR=.94;
  if(sh){col=mix(col,vec3(.075,.056,.037),smoothstep(.30,.75,a.g*.5+b.r*.5)*.55);col*=mix(1.,.78,smoothstep(.0012,.0,abs(s-.0045))*step(.3,abs(fract(vT.x*62.)-.5)));}
  else{ // hem, stitching and the seam along the arm
   float st=abs(s-.0105),da=smoothstep(.20,.32,abs(fract(vT.x*108.)-.5));col*=1.-.38*smoothstep(.0021,.0004,st);col=mix(col,vec3(.16,.13,.075),smoothstep(.0008,.0003,st)*da*.55);
   float sm=(fract(vT.x-.11+.5)-.5)*.33;col*=1.-.55*smoothstep(.0014,.0002,abs(sm));gN.x+=smoothstep(.0055,.0015,abs(sm-.0035))*sign(sm-.0035)*.38;
   gN.y+=smoothstep(.004,.0,abs(s-.0145))*.35-smoothstep(.0035,.0,abs(s-.0015))*.4;
   col*=mix(.66,1.06,smoothstep(.45,1.,vA));col=mix(col,col*vec3(1.22,1.2,1.12),smoothstep(.86,1.,vA)*b.r*.6);} // worn pale on the folds
  float lo=smoothstep(.075,.0,s)*.42+smoothstep(.20,.27,s)*smoothstep(.40,.30,s)*.20;
  float md=smoothstep(.80-uMud*.52,.98-uMud*.44,a.r*.52+b.r*.30+lo*(.35+uMud)+(1.-w.b)*.10);float th=smoothstep(.25,.9,md);
  col=mix(col,mix(vec3(.118,.088,.058),vec3(.058,.041,.027),max(smoothstep(.10,.0,s),a.g*1.4-.35))*(.75+b.r*.5),md*.92);gN*=1.-th*.72;gW=th*smoothstep(.10,.02,s);gR=mix(gR,mix(.86,.40,gW),md);
  if(uBld>0.){float k=smoothstep(1.0-uBld*.66,1.10-uBld*.56,a.r*.78+b.r*.24+clamp(.22-s*1.4,-.12,.20));col=mix(col,mix(vec3(.088,.006,.004),vec3(.028,.002,.002),b.r),k*.93);gR=mix(gR,.42,k);gW=max(gW,k*.6);}
  gU=q;gA*=uOcc;gS=-1.;
 }diffuseColor.rgb=col;`,
      rough: 'gR',
      norm: 'normal=bump(normal,-vViewPosition,gU,gN);' + FACE,
      ao: 'gA',
      spec: `{float nv=saturate(dot(normal,normalize(vViewPosition)));if(gS<0.){reflectedLight.directSpecular=min(reflectedLight.directSpecular*mix(.22,.8,gW),vec3(.34));reflectedLight.indirectSpecular*=mix(.35,1.,gW);float fz=pow(1.-nv,3.)*(1.-gW);reflectedLight.indirectDiffuse*=1.+fz*1.1;reflectedLight.directDiffuse*=1.+fz*.5;}
 #if NUM_DIR_LIGHTS>0
 else{float nl=saturate(dot(normal,directionalLights[0].direction));reflectedLight.directDiffuse*=mix(vec3(1.),mix(vec3(1.42,.90,.80),vec3(1.),smoothstep(.0,.42,nl)),max(gS,0.));}
 #endif
 }`,
    });
    const ob = m.onBeforeCompile;
    m.onBeforeCompile = s => {
      ob(s);
      s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n' + DEP);
    };
    this.m = new T.Mesh(handGeo(side), m);
    this.m.frustumCulled = false;
    this.m.receiveShadow = true;
    this.m.castShadow = false;
    this.m.matrixAutoUpdate = false;
    this.P = shape(side);
    this.cur = new Float32Array(this.P.rest);
    const B = this.u.uB.value;
    B[57].set(1, 0, 0, 0);
    B[58].set(0, 1, 0, 0);
    B[59].set(0, 0, 1, 0);
    this.sh = V(side == 'R' ? 0.2 : -0.2, -0.31, 0.1); // the shoulder, seen from the eye
    this.pose('rest');
    this.sleeve();
    (o.parent || null) && o.parent.add(this.m);
  }
  // blend towards a named shape
  pose(n, k = 1) {
    const a = this.P[n],
      c = this.cur;
    for (let i = 0; i < c.length; i++) c[i] += (a[i] - c[i]) * k;
    for (let i = 0; i < 51; i++) this.u.uB.value[i].set(c[i * 4], c[i * 4 + 1], c[i * 4 + 2], c[i * 4 + 3]);
    return this;
  }
  // place by wrist, finger direction, thumb direction
  at(w, f, t) {
    frame(this.m.matrix, w, f, t);
    this.m.matrixWorldNeedsUpdate = true;
    if (this.world) this.m.updateMatrixWorld(true);
    this.sleeve();
    return this;
  }
  // take hold of a thing: the hand goes where it was worked out to fit
  on(n, M, k = 1, slide) {
    const a = J.at[n];
    this.pose(n, k);
    e3.fromArray(a.w);
    if (slide) e3.z += slide;
    return this.at(e3.applyMatrix4(M).clone(), V(...a.f).transformDirection(M), V(...a.t).transformDirection(M));
  }
  // reach out for a thing: e 0 at his side, 1 there, g how far the fingers have closed on it
  reach(n, M, e, g) {
    const a = J.at[n],
      s = this.s == 'R' ? 1 : -1;
    this.u.uDep.value = 1; // true depth: what he takes hold of can be in front of his own fingers
    this.pose('flat', 1);
    if (g > 0) this.pose(n, g);
    return this.at(
      V(0.24 * s, -0.36, -0.25).lerp(V(...a.w).applyMatrix4(M), e),
      V(-0.25 * s, 0.1, -1).lerp(V(...a.f).transformDirection(M), e),
      V(0.1 * s, 1, 0.1).lerp(V(...a.t).transformDirection(M), e),
    );
  }
  // the arm in its sleeve: wrist and shoulder are known, the elbow hangs down and out between them, but no wrist bends too far
  sleeve() {
    const B = this.u.uB.value,
      c = this.cur,
      Z = e0.set(c[204], c[205], c[206]).normalize(),
      S = e1,
      L1 = J.l1 + 0.014;
    if (this.world) S.copy(Z).multiplyScalar(0.7);
    else {
      m0.copy(this.m.matrix).invert();
      S.copy(this.sh).applyMatrix4(m0);
      // a long reach is made by leaning, not by a longer arm
      const ln = clamp(S.length() - 0.5, 0, 0.42);
      if (ln > 0) S.copy(this.sh).setZ(this.sh.z - ln).applyMatrix4(m0);
      const D = Math.max(S.length(), 0.05),
        d = e2.copy(S).divideScalar(D),
        up = 0.29,
        x = clamp((L1 * L1 + D * D - up * up) / (2 * L1 * D), -1, 1),
        po = e3.set(this.sh.x * 2.4, -0.8, 0.1).transformDirection(m0);
      po.addScaledVector(d, -po.dot(d)).normalize();
      d.multiplyScalar(x).addScaledVector(po, Math.sqrt(1 - x * x));
      Z.lerp(d, 0.72).normalize();
      if (Z.z < 0.6) {
        const q = Math.hypot(Z.x, Z.y) || 1;
        Z.set((Z.x / q) * 0.8, (Z.y / q) * 0.8, 0.6);
      }
    }
    const far = Math.max(1, S.length() / 0.54),
      E = e2.copy(Z).multiplyScalar(L1 * far),
      U_ = S.sub(E),
      l = Math.max(U_.length(), 0.05);
    U_.divideScalar(l);
    // the elbow bends in the plane of lower and upper arm
    const cs = clamp(U_.dot(Z), -0.35, 1),
      Y = e3.copy(U_).addScaledVector(Z, -U_.dot(Z));
    if (Y.lengthSq() < 1e-5) Y.set(0.2, 1, 0).addScaledVector(Z, -Z.y - 0.2 * Z.x);
    Y.normalize();
    const X = e4.crossVectors(Y, Z),
      off = 0.014 * far;
    B[51].set(X.x, Y.x, Z.x * far, Z.x * off);
    B[52].set(X.y, Y.y, Z.y * far, Z.y * off);
    B[53].set(X.z, Y.z, Z.z * far, Z.z * off);
    // upper arm: turn by the difference to the angle it was sewn at, stretch it to reach
    const d = Math.acos(cs) - J.bend,
      ca = Math.cos(d),
      sa = Math.sin(d),
      k = clamp((l + 0.06) / J.l2, 0.85, 4) - 1,
      ub = Math.sin(J.bend),
      uc = Math.cos(J.bend);
    // y,z of the sleeve -> stretched along the sewn direction, then turned
    const a11 = 1 + k * ub * ub,
      a12 = k * ub * uc,
      a22 = 1 + k * uc * uc,
      r11 = ca * a11 + sa * a12,
      r12 = ca * a12 + sa * a22,
      r21 = -sa * a11 + ca * a12,
      r22 = -sa * a12 + ca * a22,
      l1 = J.l1,
      ez = L1 * far;
    for (let i = 0; i < 3; i++) {
      const x = X.getComponent(i),
        y = Y.getComponent(i),
        z = Z.getComponent(i),
        p = y * r11 + z * r21,
        q = y * r12 + z * r22;
      B[54 + i].set(x, p, q, z * ez - q * l1);
    }
  }
  set vis(v) {
    this.m.visible = v;
  }
}
const fx = V(),
  ft = V(),
  ff = V();
export function frame(M, w, f, t) {
  ff.copy(f).normalize();
  ft.copy(t).addScaledVector(ff, -t.dot(ff)).normalize();
  fx.crossVectors(ff, ft);
  M.makeBasis(fx, ft, ff.clone().negate());
  M.setPosition(w);
  return M;
}
// ---- the rifle in detail
const RIF = {
  vpars: 'attribute vec4 ed,mm;uniform vec2 uBolt;uniform float uDep;centroid varying vec2 vT;centroid varying vec4 vE;centroid varying vec3 vP;centroid varying float vA;',
  normalv:
    'float tg=floor(mm.x*.1+.01);vec3 objectNormal=normal;if(tg==1.){float c=cos(uBolt.x),s=sin(uBolt.x);objectNormal.xy=vec2(normal.x*c-normal.y*s,normal.x*s+normal.y*c);}',
  beginv:
    'vec3 transformed=position;if(tg==1.){float c=cos(uBolt.x),s=sin(uBolt.x),y=position.y-.001;transformed.xy=vec2(position.x*c-y*s,position.x*s+y*c+.001);}if(tg>.5&&tg<2.5)transformed.z+=uBolt.y;',
  vert: 'vT=uv;vE=vec4(ed.xyz,mm.x-tg*10.+(tg>2.5?.25:0.));vA=mm.y/255.;vP=position;',
  fpars: `uniform sampler2D wdT,wdN,stT;uniform float uBld,uMud,uOcc;centroid varying vec2 vT;centroid varying vec4 vE;centroid varying vec3 vP;centroid varying float vA;vec2 gN;float gR,gA,gM;`,
  surf: `float mt=floor(vE.w+.5),e=min(vE.x,min(vE.y,vE.z)),pw=length(fwidth(vP))*.6;vec3 col;vec3 a=texture2D(stT,vP.zy*vec2(2.3,3.1)+vP.x*2.7).rgb,b=texture2D(stT,vP.zx*vec2(9.,11.)+vP.y*7.).rgb;gM=0.;
 if(mt<.5){vec4 c=texture2D(wdT,vT);vec3 n=texture2D(wdN,vT).rgb;col=c.rgb;gR=c.a;gN=n.xy*2.-1.;float w=smoothstep(.0034+pw,.0003-pw,e+(b.r-.5)*.005);col=mix(col,col*1.55+vec3(.020,.012,.006),w*.75);gR-=w*.07;}
 else{vec3 s=texture2D(stT,vT).rgb;gN=vec2(0.);float w=max(smoothstep(.0021+pw,.0002-pw*1.5,e+(.52-s.r)*.0052)*clamp(.0011/pw,.25,1.),smoothstep(.74,.98,s.r)*.42);
  if(mt<1.5){col=mix(vec3(.036,.039,.048),vec3(.33,.32,.30),w);gR=mix(s.g+.02,s.g-.08,w);gM=.95;float r=smoothstep(.12,.75,s.b);col=mix(col,vec3(.115,.055,.027),r*.72);gM-=r*.55;gR+=r*.3;}
  else if(mt<2.5){float bl=step(vP.z,-.013);col=mix(vec3(.33,.325,.31),vec3(.55,.54,.51),w)*(.82+.26*s.r);gR=s.g-.07;gM=1.;float r=smoothstep(.35,1.,s.b)*(1.-bl*.7);col=mix(col,vec3(.13,.095,.065),r*.55);gR+=r*.25;col=mix(col,vec3(.66,.655,.63),bl*.75);gR=mix(gR,.23,bl*.7);}
  else if(mt<3.5){col=vec3(.46,.29,.095)*(.55+.7*s.r);gR=s.g-.04;gM=1.;}else{col=vec3(.010);gR=.9;}}
 float md=smoothstep(.79-uMud*.36,.85-uMud*.34,a.r*.34+b.r*.36+texture2D(stT,vP.zy*vec2(17.,21.)+vP.x*19.).r*.22+(1.-vA)*.30)*step(fract(vE.w+.01),.1);col=mix(col,mix(vec3(.105,.079,.053),vec3(.056,.040,.027),smoothstep(.35,.62,a.g+b.r*.2))*(.7+b.r*.6),md*.93);gM*=1.-md;gR=mix(gR,.80-.35*smoothstep(.40,.50,a.g),md);gN*=1.-md*.8;
 if(uBld>0.){float k=smoothstep(.02,-.16,vP.z)*smoothstep(.74-uBld*.45,.86-uBld*.42,a.r*.7+b.r*.35);col=mix(col,mix(vec3(.13,.006,.004),vec3(.05,.002,.002),b.r),k*.95);gR=mix(gR,.2,k);gM*=1.-k;}
 gA=vA*uOcc;diffuseColor.rgb=col;`,
};
export class Rifle {
  constructor() {
    const q = J.rifle,
      g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(unq(q), 3));
    const n4 = new Int8Array(bin, q.n, q.nv * 4);
    g.setAttribute('normal', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(n4, 4), 3, 0, true));
    g.setAttribute('uv', new T.Float16BufferAttribute(new Uint16Array(bin, q.uv, q.nv * 2), 2));
    g.setAttribute('ed', new T.Float16BufferAttribute(new Uint16Array(bin, q.e, q.nv * 4), 4));
    g.setAttribute('mm', new T.BufferAttribute(new Uint8Array(bin, q.m, q.nv * 4), 4));
    this.u = { uDep: { value: 0.3 }, uBolt: { value: new T.Vector2() }, uBld: { value: 0 }, uMud: { value: 0.35 }, uOcc: VM.occ };
    const m = patch(new T.MeshStandardMaterial(), {
      key: 'rifle1',
      ...RIF,
      uniforms: { ...this.u, wdT: { value: tex.wd }, wdN: { value: tex.wdn }, stT: { value: tex.st } },
      rough: 'clamp(gR,.16,1.)',
      metal: 'gM',
      norm: 'normal=bump(normal,-vViewPosition,vT,gN);' + FACE,
      ao: 'gA',
      // a glint may dazzle, but one bright line must not break up into steps
      spec: 'reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(2.2));reflectedLight.indirectSpecular=min(reflectedLight.indirectSpecular,vec3(1.1));',
    });
    const ob = m.onBeforeCompile;
    m.onBeforeCompile = s => {
      ob(s);
      s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n' + DEP);
    };
    this.m = new T.Mesh(g, m);
    this.m.frustumCulled = false;
    this.m.receiveShadow = true;
    this.m.matrixAutoUpdate = false;
    // an empty case, thrown out by the bolt: same material, so nothing new to load in the middle of a fight
    const lg = new T.LatheGeometry(
        [
          [0.0001, 0],
          [0.0066, 0],
          [0.0066, 0.0016],
          [0.0056, 0.002],
          [0.006, 0.0035],
          [0.0052, 0.041],
          [0.0043, 0.045],
          [0.0043, 0.056],
          [0.0036, 0.056],
          [0.0034, 0.03],
        ].map(p => new T.Vector2(...p)),
        10,
      ).toNonIndexed(),
      c = lg.attributes.position.count,
      fa = (v, k) => new T.Float32BufferAttribute(new Float32Array(c * k).map((_, i) => v[i % k]), k);
    lg.translate(0, -0.028, 0);
    lg.setAttribute('ed', fa([0.03, 0.03, 0.03, 0], 4));
    lg.setAttribute('mm', fa([33, 255, 0, 0], 4));
    this.cs = new T.Mesh(lg, m);
    this.cs.frustumCulled = false;
    this.cs.visible = false;
    this.cv = V();
  }
}
// rifle placed by its grip: where, which way the muzzle goes, which way is up
const GR = V(0, -0.04, 0.88),
  rx = V(),
  ry = V(),
  rz = V();
export function rT(M, g, ax, tp) {
  rz.copy(ax).normalize().negate();
  ry.copy(tp).addScaledVector(rz, -tp.dot(rz)).normalize();
  rx.crossVectors(ry, rz);
  M.makeBasis(rx, ry, rz);
  const o = GR.clone().applyMatrix4(M);
  M.setPosition(g.x - o.x, g.y - o.y, g.z - o.z);
  return M;
}
const HOLD = {
  // grip point, muzzle direction, top
  hip: [
    [0.155, -0.215, -0.3],
    [-0.115, 0.075, -1],
    [-0.12, 1, 0.05],
  ],
  run: [
    [0.165, -0.255, -0.3],
    [-0.42, 0.36, -0.85],
    [-0.35, 0.9, 0.2],
  ],
  aim: [
    [0, -0.0745, -0.2],
    [0, 0.0, -1],
    [0, 1, 0],
  ],
  prone: [
    [0.12, -0.135, -0.26],
    [-0.075, 0.015, -1],
    [-0.15, 1, 0],
  ],
  down: [
    [0.17, -0.4, -0.24],
    [-0.55, 0.55, -0.62],
    [-0.3, 0.8, 0.4],
  ],
  port: [
    [0.2, -0.31, -0.3],
    [-0.66, 0.66, -0.36],
    [-0.3, 0.5, 0.8],
  ],
  stab: [
    [0.1, -0.16, -0.62],
    [-0.075, 0.05, -1],
    [-0.12, 1, 0],
  ],
  back: [
    [0.17, -0.21, -0.17],
    [-0.12, 0.05, -1],
    [-0.12, 1, 0],
  ],
  up: [
    [0.3, -0.37, -0.44],
    [0.07, 0.98, -0.1],
    [-0.5, 0.1, 1],
  ],
  slope: [
    [0.24, -0.62, -0.1],
    [0.1, 0.9, 0.4],
    [0, 0, 1],
  ],
};
// the lower position the rifle drops to while the bolt is worked from the shoulder
const WORK = [
  [0.05, -0.148, -0.41],
  [-0.12, 0.05, -1],
  [-0.4, 0.9, 0.05],
];
const h1 = x => {
  const s = Math.sin(x * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};
const wob = (t, k) => (noise(t, k) - 0.5) * 2;
export class Arms {
  constructor(cam) {
    this.g = new T.Group();
    cam.add(this.g);
    this.R = new Hand('R', { parent: this.g });
    this.L = new Hand('L', { parent: this.g });
    this.rf = new Rifle();
    this.g.add(this.rf.m, this.rf.cs);
    this.mode = 'none';
    this.hold = 'hip';
    const h = HOLD.down;
    this.p = V(...h[0]);
    this.a = V(...h[1]);
    this.t = V(...h[2]);
    this.kick = 0;
    this.bolt = 0;
    // weight: place and angle (up, left, roll) hang on springs
    this.o = V();
    this.ov = V();
    this.r = V();
    this.rv = V();
    this.fl = 0;
    this.ls = 0;
    this.lv = 0;
    this.ly = 0;
    this.wk = 0;
    this.lg = 0;
    this.M = new T.Matrix4();
    this.custom = null;
    this.vis(false);
  }
  vis(v) {
    this.rf.m.visible = v;
    this.R.vis = v;
    this.L.vis = v;
  }
  show(mode) {
    this.mode = mode;
    const tn = mode == 'bare' ? 1.06 : 0.86;
    for (const h of [this.R, this.L]) {
      h.u.uTin.value.setRGB(tn, tn, tn);
      h.u.uDep.value = 0.3;
    }
    this.vis(mode == 'rifle');
    this.rf.cs.visible = false;
    if (mode == 'bare') {
      this.R.vis = true;
      this.L.vis = true;
    }
  }
  blood(b, steel) {
    this.R.u.uBld.value = this.L.u.uBld.value = Math.max(b, 0);
    if (steel !== undefined) this.rf.u.uBld.value = steel;
  }
  mud(m) {
    this.R.u.uMud.value = this.L.u.uMud.value = m;
    this.rf.u.uMud.value = m * 0.8;
  }
  fire() {
    this.kick = 1;
    this.bolt = 1.25;
    // into the shoulder, muzzle up, a little to one side
    this.ov.z += 1.75;
    this.ov.y += 0.18;
    this.rv.x += 2.5 + Math.random() * 0.5;
    this.rv.y += (Math.random() - 0.35) * 0.7;
    this.rv.z += (Math.random() - 0.5) * 1.6;
  }
  get busy() {
    return this.bolt > 0;
  }
  update(dt, s) {
    // s: v speed, ph stride phase, lx ly look change, hold
    // a shell close by: the shake of the head jumps, and the whole man shrinks
    const js = ME.shake - this.ls;
    this.ls = ME.shake;
    // (his own shot is a kick, not a fright)
    if (js > 0.2 && this.kick < 0.5 && s.hold != 'stab') this.fl = Math.min(1, Math.max(this.fl, js * 1.05));
    this.fl = Math.max(0, this.fl - dt * (1.1 + this.fl * 1.4));
    if (this.mode == 'none') return;
    if (this.custom) {
      this.custom(dt, this);
      return;
    }
    if (this.mode != 'rifle') return;
    const nm = s.hold || this.hold,
      h = HOLD[nm],
      k = 1 - Math.exp(-(s.k || 9) * dt),
      aim = nm == 'aim',
      am = aim ? 0.3 : 1,
      v = clamp(s.v / 3.4, 0, 1.25);
    this.kick = Math.max(0, this.kick - dt * 5.5);
    // working the bolt
    let bx = 0,
      bz = 0,
      hk = 0,
      wk = 0;
    if (this.bolt > 0) {
      const q0 = 1.25 - this.bolt;
      this.bolt -= dt;
      const q = 1.25 - this.bolt,
        at = t => q0 < t && q >= t;
      hk = ss(0.2, 0.38, q) * (1 - ss(1.0, 1.2, q));
      bx = ss(0.4, 0.49, q) * (1 - ss(0.88, 0.97, q));
      bz = ss(0.51, 0.63, q) * (1 - ss(0.72, 0.86, q)) * 0.088;
      wk = ss(0.1, 0.34, q) * (1 - ss(1.0, 1.22, q));
      if (at(0.42)) this.rv.z += 0.55;
      if (at(0.52)) {
        this.ov.z += 0.42;
        this.rv.x += 0.75;
        this.rv.y -= 0.35;
      }
      if (at(0.61)) this.eject();
      if (at(0.74)) {
        this.ov.z -= 0.45;
        this.rv.x -= 0.7;
      }
      if (at(0.89)) this.rv.z -= 0.7;
      if (this.onbolt && !this.bd && q > 0.5) {
        this.bd = true;
        this.onbolt();
      }
    } else this.bd = false;
    e0.fromArray(h[0]);
    e1.fromArray(h[1]);
    e2.fromArray(h[2]);
    this.p.lerp(e0, k);
    this.a.lerp(e1, k);
    this.t.lerp(e2, k);
    // where the weight wants to be. turning leaves the rifle a little behind, starting and stopping swing it
    const fear = clamp(s.shake || 0),
      tired = 1 - clamp(ME.stam ?? 1),
      id = 1 / Math.max(dt, 0.004),
      lx = clamp(s.lx * id, -5, 5),
      ly = clamp(s.ly * id, -4, 4),
      ey = ME.y + ME.eye,
      vy = clamp((ey - this.ly) * id, -3, 3),
      ac = clamp((s.v - this.lv) * id, -12, 12);
    this.ly = ey;
    this.lv = s.v;
    const br = s.time * (1.55 + tired * 2.2 + fear * 0.7),
      ba = 0.0024 + tired * 0.0042 + fear * 0.0012,
      f = this.fl * this.fl * (3 - 2 * this.fl),
      om = aim ? 0.42 : 1;
    const tp = e0.set(-lx * 0.0068, -vy * 0.012 + ly * 0.005 - f * 0.036, ac * -0.0016 + f * 0.05).multiplyScalar(om),
      tr = e1.set(-ly * 0.022 - f * 0.11 - vy * 0.02, -lx * 0.026 + f * 0.06, lx * 0.03 + f * 0.24).multiplyScalar(om);
    const n = dt > 0.02 ? 3 : 2,
      d = dt / n;
    for (let i = 0; i < n; i++) {
      this.ov.addScaledVector(this.o, -235 * d).addScaledVector(tp, 235 * d);
      this.ov.multiplyScalar(Math.exp(-19 * d));
      this.o.addScaledVector(this.ov, d);
      this.rv.addScaledVector(this.r, -165 * d).addScaledVector(tr, 165 * d);
      this.rv.multiplyScalar(Math.exp(-15 * d));
      this.r.addScaledVector(this.rv, d);
    }
    // the stride: dropped hard on each footfall, lifted slowly, never two steps the same
    const st = Math.floor(s.ph / Math.PI),
      u = s.ph / Math.PI - st,
      sd = st % 2 ? 1 : -1,
      run = nm == 'run' ? 1 : 0.62,
      w1 = (st % 2 ? 1.12 : 0.8) * (0.82 + 0.36 * h1(st)),
      w0 = ((st + 1) % 2 ? 1.12 : 0.8) * (0.82 + 0.36 * h1(st - 1)),
      ww = w0 + (w1 - w0) * ss(0, 0.2, u),
      dr = u < 0.26 ? Math.sin((u / 0.26) * 1.5708) : 0.5 + 0.5 * Math.cos(((u - 0.26) / 0.74) * Math.PI),
      sw = Math.sin(s.ph) * (0.9 + 0.2 * h1(st + 40)),
      bv = v * run * am;
    const p = e2.copy(this.p),
      a = e3.copy(this.a).normalize(),
      t = e4.copy(this.t);
    this.wk = aim || nm == 'prone' ? wk : wk * 0.35;
    if (this.wk > 0.001) {
      p.lerp(ff.fromArray(WORK[0]), this.wk);
      a.lerp(ff.fromArray(WORK[1]), this.wk).normalize();
      t.lerp(ff.fromArray(WORK[2]), this.wk);
    }
    const tm = s.time,
      tq = (0.35 + 0.65 * fear) * fear * (aim ? 0.75 : 1);
    p.add(this.o);
    p.x += sw * 0.017 * bv + (wob(tm * 9.1, 3) * 0.0011 + wob(tm * 2.1, 8) * 0.0016) * tq;
    p.y += (-dr * 0.030 * ww + 0.012) * bv + Math.sin(br) * ba * am + (wob(tm * 10.3, 21) * 0.0013 + wob(tm * 2.6, 13) * 0.0015) * tq;
    p.z += dr * 0.012 * ww * bv;
    // angles: up, left, roll
    const pi = this.r.x + (-dr * 0.030 * ww + 0.012) * bv + Math.sin(br - 0.7) * ba * 1.5 * am + (wob(tm * 9.7, 31) * 0.0055 + wob(tm * 3.1, 35) * 0.004) * tq,
      ya = this.r.y - sw * 0.03 * bv + (wob(tm * 8.9, 41) * 0.005 + wob(tm * 2.4, 45) * 0.004) * tq,
      ro = this.r.z + sw * 0.045 * bv + sd * dr * 0.018 * ww * bv + wob(tm * 7.7, 51) * 0.007 * tq;
    // turn the muzzle and the top of the rifle about the eye's own axes
    a.y += pi;
    a.x -= ya;
    t.x += -ro;
    // the rifle swings about the hands, not about its butt
    p.y -= pi * 0.10;
    p.x += ya * 0.10;
    this.rf.u.uBolt.value.set(bx * 1.12, bz);
    rT(this.M, p, a, t);
    this.rf.m.matrix.copy(this.M);
    this.rf.m.matrixWorldNeedsUpdate = true;
    this.grip(hk, bx, bz, dt, s.lg, nm);
    this.L.vis = nm != 'up';
    // the case in the air
    const c = this.rf.cs;
    if (c.visible) {
      this.rf.cv.y -= 9.8 * dt;
      c.position.addScaledVector(this.rf.cv, dt);
      c.rotation.x += 21 * dt;
      c.rotation.z += 13 * dt;
      if (c.position.y < -0.9) c.visible = false;
    }
  }
  eject() {
    const c = this.rf.cs;
    c.position.set(0.012, 0.016, 0.735).applyMatrix4(this.M);
    c.rotation.set(1.4, 0.3, 0.2);
    this.rf.cv.set(1.15 + Math.random() * 0.4, 1.35 + Math.random() * 0.35, 0.35 + Math.random() * 0.3);
    c.visible = true;
  }
  grip(hk = 0, bx = 0, bz = 0, dt = 1, lg, nm) {
    const M = this.M,
      a = J.at.rifR,
      b = J.at.bolt,
      kf = 1 - Math.exp(-dt * 14);
    const w = V(...a.w),
      f = V(...a.f),
      t = V(...a.t);
    if (hk > 0) {
      // the hand follows the knob round and back
      const an = bx * 1.12,
        c = Math.cos(an),
        s = Math.sin(an),
        q = ff.set(b.w[0], b.w[1] - 0.001, b.w[2]),
        w2 = V(q.x * c - q.y * s, q.x * s + q.y * c + 0.001, q.z + bz),
        tn = an * 0.55,
        c2 = Math.cos(tn),
        s2 = Math.sin(tn),
        rz_ = u => V(u[0] * c2 - u[1] * s2, u[0] * s2 + u[1] * c2, u[2]),
        f2 = rz_(b.f),
        t2 = rz_(b.t);
      // keep the thumb and finger on the knob although the wrist turns less than the bolt
      const kn = V(0.0395, -0.036, 0.8125),
        rel = V(b.w[0] - kn.x, b.w[1] - kn.y, b.w[2] - kn.z),
        r2 = rz_([rel.x, rel.y, rel.z]);
      w2.set(kn.x * c - kn.y * s + r2.x, kn.x * s + kn.y * c + 0.001 + r2.y, kn.z + bz + r2.z);
      w.lerp(w2, hk);
      w.x += Math.sin(hk * Math.PI) * 0.018 * (bx < 0.5 ? 1 : 0.6);
      f.lerp(f2, hk);
      t.lerp(t2, hk);
      this.R.pose(hk > 0.45 ? 'bolt' : 'rifR', 1 - Math.exp(-dt * 26));
    } else this.R.pose('rifR', kf);
    this.R.at(w.applyMatrix4(M), f.transformDirection(M), t.transformDirection(M));
    this.lg = damp(this.lg, (lg || (nm == 'aim' || nm == 'prone' ? 0.52 : 0.545)) - 0.56, 8, dt);
    this.L.on('rifL', M, kf, this.lg);
  }
}
