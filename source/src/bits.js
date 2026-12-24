// small living things and hand props: rats, flies, lice, the mug, the candle, the watch, the dead man's hand
import * as T from 'three';
import * as F from './field.js';
import * as PR from './props.js';
import * as K from './crowd.js';
import * as X from './parts.js';
import * as S from './audio.js';
import { Hand, held, VM, texs } from './hands.js';
import { ST } from './stage.js';
import { G, every } from './core.js';
import { P } from './player.js';
import { clamp, lerp, damp, ss, rng, TAU, noise } from './util.js';
import { patch, U, bytes } from './gfx.js';
const r = rng(88),
  V = (x, y, z) => new T.Vector3(x, y, z);
export const rats = [];
export class Rat {
  constructor(path, o = {}) {
    this.g = PR.put('street_rat', 0, 0, 0, 0, o.sc || 1.15, { color: [1.25, 1.1, 0.98] });
    ST.S.add(this.g);
    this.path = path;
    this.i = 0;
    this.x = path[0][0];
    this.z = path[0][1];
    this.sp = o.sp || 1.9;
    this.wait = o.wait || 0;
    this.t = r() * 9;
    this.loop = o.loop;
    this.y0 = o.y0;
    this.yaw = 0;
    this.go = o.go !== false;
    rats.push(this);
    this.upd(0);
  }
  upd(dt) {
    this.t += dt;
    const p = this.path[this.i + 1];
    let v = 0;
    if (this.wait > 0) {
      this.wait -= dt;
    } else if (this.go && p) {
      const dx = p[0] - this.x,
        dz = p[1] - this.z,
        d = Math.hypot(dx, dz);
      v = this.sp * (0.55 + 0.45 * Math.sin(this.t * 2.1));
      if (d < v * dt + 0.02) {
        this.i++;
        this.x = p[0];
        this.z = p[1];
        this.wait = p[2] || 0;
        if (!this.path[this.i + 1]) {
          if (this.loop) {
            this.i = 0;
            this.path = [...this.path].reverse();
            this.wait = r.r(0.5, 4);
          } else this.gone = true;
        }
      } else {
        this.x += (dx / d) * v * dt;
        this.z += (dz / d) * v * dt;
        this.yaw = damp(this.yaw, Math.atan2(dx, dz), 12, dt);
      }
    }
    const y = this.y0 ?? F.foot(this.x, this.z) + 0.07;
    this.g.position.set(this.x, y + Math.abs(Math.sin(this.t * 16)) * 0.014 * clamp(v), this.z);
    this.g.rotation.set(Math.sin(this.t * 16) * 0.05 * clamp(v), this.yaw + Math.sin(this.t * 9) * 0.09 * clamp(v) + (v ? 0 : Math.sin(this.t * 2.3) * 0.1), 0);
  }
  remove() {
    ST.S.remove(this.g);
    const i = rats.indexOf(this);
    if (i >= 0) rats.splice(i, 1);
  }
}
// flies hang over the latrine and the dead
const FT = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const x = c.getContext('2d');
  x.scale(0.5, 0.5);
  x.translate(32, 32);
  x.fillStyle = 'rgb(38,36,31)';
  for (const s of [-1, 1]) {
    x.save();
    x.rotate(s * 0.6);
    x.beginPath();
    x.ellipse(0, 12, 5, 14, 0, 0, TAU);
    x.fill();
    x.restore();
  }
  x.fillStyle = 'rgb(9,8,7)';
  x.beginPath();
  x.ellipse(0, 1, 6.5, 12, 0, 0, TAU);
  x.fill();
  x.beginPath();
  x.arc(0, -12, 5, 0, TAU);
  x.fill();
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.generateMipmaps = false;
  t.minFilter = T.LinearFilter;
  return t;
})();
const FM = new T.PointsMaterial({ map: FT, size: 0.03, sizeAttenuation: true, alphaTest: 0.3 });
FM.onBeforeCompile = q => {
  q.vertexShader = q.vertexShader.replace('void main() {', 'varying float vR;void main() {vR=float(gl_VertexID)*2.4+position.x*7.+position.z*5.;');
  q.fragmentShader = q.fragmentShader
    .replace('void main() {', 'varying float vR;void main() {')
    .replace('#include <map_particle_fragment>', '{vec2 q=gl_PointCoord-.5;float a=cos(vR),b=sin(vR);diffuseColor*=texture2D(map,mat2(a,-b,b,a)*q+.5);}');
};
export class Flies {
  constructor(x, y, z, n = 26, R = 0.5) {
    const g = new T.BufferGeometry();
    this.p = new Float32Array(n * 3);
    g.setAttribute('position', new T.BufferAttribute(this.p, 3));
    this.m = new T.Points(g, FM);
    this.m.frustumCulled = false;
    this.c = [x, y, z];
    this.n = n;
    this.R = R;
    this.s = Array.from({ length: n }, () => [r() * 9, r() * 9, r.r(1.2, 3), r()]);
    ST.S.add(this.m);
    this.upd();
  }
  upd() {
    const t = G.t;
    for (let i = 0; i < this.n; i++) {
      const s = this.s[i];
      this.p[i * 3] = this.c[0] + (noise(s[0] + t * s[2], s[1]) - 0.5) * this.R * 3;
      this.p[i * 3 + 1] = this.c[1] + (noise(s[1], s[0] + t * s[2] * 1.1) - 0.5) * this.R * 2;
      this.p[i * 3 + 2] = this.c[2] + (noise(s[0] + t * s[2] * 0.9, s[1] + 40) - 0.5) * this.R * 3;
    }
    this.m.geometry.attributes.position.needsUpdate = true;
  }
  remove() {
    ST.S.remove(this.m);
  }
}
// things held in front of the eyes: lit and shaded like the hands that hold them, and hidden by the fingers in front of them
function prop(o, key, p = {}) {
  const u = { uOcc: VM.occ, stT: { value: texs().st }, woT: { value: texs().wo }, ...(p.uniforms || {}) };
  return held(
    patch(new T.MeshStandardMaterial(o), {
      ...p,
      key: 'h_' + key,
      uniforms: u,
      vpars: 'varying vec3 vO;varying vec2 vQ;' + (p.vpars || ''),
      vert: 'vO=position;vQ=uv;' + (p.vert || ''),
      fpars: 'uniform float uOcc;uniform sampler2D stT,woT;varying vec3 vO;varying vec2 vQ;float gR,gA=1.;vec2 gN=vec2(0.);' + (p.fpars || ''),
      ao: 'gA*uOcc',
    }),
  );
}
const cvs = (w, h, f) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  t.wrapS = T.RepeatWrapping;
  return t;
};
const blot = (g, q, x, y, R, sq = 1) => {
  g.beginPath();
  const n = 11,
    a0 = q() * 6;
  for (let i = 0; i <= n; i++) {
    const a = a0 + (i / n) * TAU,
      k = R * (0.62 + 0.55 * (i == n ? 0 : q()));
    g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * k, y + Math.sin(a) * k * sq);
  }
  g.closePath();
  g.fill();
};
let mug;
export function getMug() {
  if (mug) return mug;
  const g = new T.Group();
  // white enamel, chipped to the iron, never quite clean
  const skin = inside =>
    cvs(1024, 512, (c, w, h) => {
      const q = rng(inside ? 5 : 8);
      c.fillStyle = inside ? '#c9c0a6' : '#cbc5b2';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 240; i++) {
        c.fillStyle = `rgba(${q() < 0.5 ? '120,98,66' : '232,228,214'},${0.012 + q() * 0.022})`;
        blot(c, q, q() * w, q() * h, 14 + q() * 80, 0.7);
      }
      if (inside) {
        const l = c.createLinearGradient(0, 0, 0, h);
        l.addColorStop(0, 'rgba(96,58,26,.10)');
        l.addColorStop(0.2, 'rgba(96,58,26,.42)');
        l.addColorStop(0.28, 'rgba(78,44,18,.62)');
        l.addColorStop(1, 'rgba(70,40,18,.7)');
        c.fillStyle = l;
        c.fillRect(0, 0, w, h);
      } else {
        for (let i = 0; i < 6; i++) {
          const x = q() * w,
            L = 60 + q() * 260;
          const l = c.createLinearGradient(0, 0, 0, L);
          l.addColorStop(0, 'rgba(94,56,24,.62)');
          l.addColorStop(1, 'rgba(94,56,24,0)');
          c.fillStyle = l;
          c.fillRect(x, 0, 3 + q() * 7, L);
        }
        // mud from his hands: many thin touches, thicker towards the foot
        for (let i = 0; i < 420; i++) {
          const y = h - Math.pow(q(), 1.7) * h,
            R = 4 + q() * 40;
          c.fillStyle = `rgba(82,63,42,${0.02 + q() * 0.05 * (0.4 + y / h)})`;
          c.beginPath();
          c.ellipse(q() * w, y, R, R * (0.35 + q() * 0.5), q() * 3, 0, 7);
          c.fill();
        }
        for (let i = 0; i < 130; i++) {
          c.fillStyle = `rgba(66,48,31,${0.25 + q() * 0.5})`;
          blot(c, q, q() * w, h - q() * q() * h, 0.8 + q() * q() * 5);
        }
      }
      for (let i = 0; i < (inside ? 4 : 17); i++) {
        const x = q() * w,
          y = q() < 0.4 ? q() * 22 : q() < 0.75 ? h - q() * 40 : q() * h,
          R = 2.5 + q() * q() * 17;
        c.fillStyle = 'rgba(112,64,30,.30)';
        blot(c, q, x, y, R * 1.3, 0.9);
        c.fillStyle = '#23201d';
        blot(c, q, x, y, R, 0.9);
        c.fillStyle = 'rgba(96,52,26,.7)';
        blot(c, q, x + R * 0.2, y, R * 0.45, 0.9);
      }
      c.strokeStyle = 'rgba(60,48,34,.35)';
      for (let i = 0; i < 26; i++) {
        c.lineWidth = 0.6 + q();
        c.beginPath();
        const x = q() * w,
          y = q() * h;
        c.moveTo(x, y);
        c.lineTo(x + q.s() * 60, y + q.s() * 26);
        c.stroke();
      }
    });
  const EN = {
    surf: 'vec3 q=texture2D(map,vMapUv).rgb;float y=dot(q,vec3(.33)),a=texture2D(stT,vMapUv*vec2(2.,1.)).r;diffuseColor.rgb*=q*(.86+.22*a);gR=mix(.70,.20,smoothstep(.10,.34,y))+.10*a;gA=mix(.55,1.,smoothstep(0.,.02,vO.y));',
    rough: 'gR',
  };
  const out = prop({ map: skin(false) }, 'enam', EN),
    inn = prop({ map: skin(true), side: T.BackSide }, 'enamI', { ...EN, surf: EN.surf.replace(/gA=.*$/, 'gA=mix(.50,1.,smoothstep(.055,.086,vO.y));') }),
    rim = prop({ color: 0x1a2a48, roughness: 0.28 }, 'rim', {
      surf: 'float a=texture2D(stT,vQ*vec2(3.,.4)+.2).r;float k=smoothstep(.70,.76,a);diffuseColor.rgb=mix(diffuseColor.rgb*(.8+.4*a),vec3(.022,.018,.015),k);gR=mix(.26,.8,k);',
      rough: 'gR',
    }),
    tea = prop({ roughness: 0.08 }, 'tea', {
      surf: `vec2 p=vQ*2.-1.;float r=length(p);float a=texture2D(stT,p*.30+vec2(uTime*.006,.1)).r,b=texture2D(stT,p*.9-vec2(.3,uTime*.009)).r;
 vec3 c=mix(vec3(.088,.040,.016),vec3(.135,.068,.029),smoothstep(.70,1.,r+(a-.5)*.15));c*=.90+.20*a;
 float f=smoothstep(.56,.80,a*.7+b*.4);c=mix(c,(.5+.5*cos(6.283*(a*2.2+b*.7+vec3(0.,.33,.67))))*vec3(.19,.16,.155),f*.13); // petrol
 float bu=smoothstep(.93,.985,r)*smoothstep(.40,.62,texture2D(stT,p*5.3).r);c=mix(c,vec3(.24,.16,.09),bu*.35);
 gR=.06+bu*.4;gN=vec2(sin(p.x*7.+uTime*2.1)+sin(p.y*11.-uTime*1.7),cos(p.y*8.+uTime*1.9)+sin(p.x*13.+uTime*2.6))*.012;gA=1.5;diffuseColor.rgb=c;`,
      rough: 'gR',
      norm: 'normal=bump(normal,-vViewPosition,vQ,gN);',
    });
  const L = (p, m, n = 48) => new T.Mesh(new T.LatheGeometry(p.map(q => new T.Vector2(...q)), n), m);
  // v of the lathe runs from first to last point: outside from the rim down, inside from the rim down
  const o = L(
      [
        [0.0428, 0.0855],
        [0.0424, 0.07],
        [0.042, 0.045],
        [0.0416, 0.02],
        [0.0412, 0.006],
        [0.0398, 0.0014],
        [0.037, 0],
        [0, 0.0006],
      ],
      out,
    ),
    i = L(
      [
        [0.0416, 0.0855],
        [0.0411, 0.06],
        [0.0404, 0.03],
        [0.0392, 0.006],
        [0.036, 0.003],
        [0, 0.003],
      ],
      inn,
    );
  for (const m of [o, i]) {
    // the point order runs down, so the faces have to be turned round
    const ix = m.geometry.index.array;
    for (let k = 0; k < ix.length; k += 3) [ix[k + 1], ix[k + 2]] = [ix[k + 2], ix[k + 1]];
    m.geometry.computeVertexNormals();
    const n = m.geometry.attributes.normal,
      nn = 48 + 1,
      np = n.count / nn;
    for (let k = 0; k < np; k++)
      for (const c of ['X', 'Y', 'Z']) {
        const v = (n['get' + c](k) + n['get' + c](48 * np + k)) / 2;
        n['set' + c](k, v);
        n['set' + c](48 * np + k, v);
      }
  }
  const t = new T.Mesh(new T.TorusGeometry(0.0423, 0.0017, 8, 56), rim);
  t.rotation.x = Math.PI / 2;
  t.position.y = 0.0855;
  // the ear: a flat strap of iron
  const cv = new T.CatmullRomCurve3(
      [
        [0.0421, 0.0735],
        [0.054, 0.0745],
        [0.0655, 0.069],
        [0.0715, 0.057],
        [0.0705, 0.043],
        [0.0635, 0.03],
        [0.052, 0.021],
        [0.0416, 0.0175],
      ].map(q => V(q[0], q[1], 0)),
    ),
    N = 30,
    M = 12,
    P0 = [],
    I0 = [],
    U0 = [];
  for (let k = 0; k <= N; k++) {
    const c = cv.getPoint(k / N),
      d = cv.getTangent(k / N),
      nx = d.y,
      ny = -d.x;
    for (let j = 0; j <= M; j++) {
      const a = (j / M) * TAU,
        ca = Math.cos(a),
        sa = Math.sin(a),
        w = 0.0056 * Math.sign(ca) * Math.pow(Math.abs(ca), 0.55),
        h = 0.0017 * sa;
      P0.push(c.x + nx * h * -1, c.y + ny * h * -1, w);
      U0.push(0.4 + (j / M) * 0.12, k / N);
    }
  }
  for (let k = 0; k < N; k++)
    for (let j = 0; j < M; j++) {
      const a = k * (M + 1) + j,
        b = a + 1,
        c = a + M + 1,
        d = c + 1;
      I0.push(a, c, b, b, c, d);
    }
  const eg = new T.BufferGeometry();
  eg.setAttribute('position', new T.Float32BufferAttribute(P0, 3));
  eg.setAttribute('uv', new T.Float32BufferAttribute(U0, 2));
  eg.setIndex(I0);
  eg.computeVertexNormals();
  out.side = T.DoubleSide;
  const h = new T.Mesh(eg, out);
  const c = new T.Mesh(new T.CircleGeometry(0.0408, 48), tea);
  c.rotation.x = -Math.PI / 2;
  c.position.y = 0.066;
  g.add(o, i, t, h, c);
  g.userData.tea = c;
  return (mug = g);
}
let cand;
export function getCandle() {
  if (cand) return cand;
  const g = new T.Group();
  // a stub of tallow with runs down the side
  const cg = new T.CylinderGeometry(1, 1, 1, 30, 16, false),
    p = cg.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)),
      r0 = Math.hypot(p.getX(i), p.getZ(i)),
      v = 0.5 - p.getY(i); // 0 at the top
    let k = 0.0103 + 0.0006 * Math.sin(a * 2 + 1) - 0.0008 * ss(0.1, 0, v);
    for (const [b, w, l, d] of [
      [0.7, 0.24, 0.62, 0.0024],
      [2.5, 0.2, 0.36, 0.0019],
      [4.1, 0.28, 0.85, 0.0027],
      [5.4, 0.18, 0.5, 0.0016],
    ]) {
      const e = Math.atan2(Math.sin(a - b), Math.cos(a - b));
      k += d * Math.exp(-((e / w) ** 2)) * ss(l + 0.05, l - 0.04, v) * (0.55 + 0.6 * ss(l - 0.2, l, v));
    }
    const top = v < 0.001,
      dip = top ? -0.0028 * (1 - r0) - 0.0012 * Math.max(0, Math.sin(a - 4.1)) : 0;
    p.setXYZ(i, Math.cos(a) * k * r0, 0.0075 - v * 0.0825 + dip, Math.sin(a) * k * r0);
  }
  cg.computeVertexNormals();
  const wax = prop({ color: 0xcdbf97, roughness: 0.42 }, 'wax', {
    surf: 'float a=texture2D(stT,vO.xy*14.+vO.z*9.).r;diffuseColor.rgb*=.80+.32*a;float d=smoothstep(.62,.72,texture2D(stT,vO.zy*9.+.3).r);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.07,.045),d*.45);gR=.36+.3*a;',
    rough: 'gR',
    end: 'gl_FragColor.rgb+=vec3(1.,.40,.085)*(pow(smoothstep(-.050,.008,vO.y),2.2)*.42);',
  });
  const wk = prop({ color: 0x0b0907, roughness: 0.9, emissive: 0xff5a10, emissiveIntensity: 0.0 }, 'wick', { end: 'gl_FragColor.rgb+=vec3(2.6,.7,.1)*smoothstep(.0115,.0145,vO.y);' });
  const wg = new T.CylinderGeometry(0.0006, 0.0008, 0.011, 6, 4);
  wg.translate(0, 0.0095, 0);
  {
    const q = wg.attributes.position;
    for (let i = 0; i < q.count; i++) q.setX(i, q.getX(i) + Math.pow(Math.max(0, q.getY(i) - 0.004) / 0.011, 2) * 0.0026);
  }
  const f = new T.Mesh(
    new T.PlaneGeometry(0.046, 0.072),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { t: { value: 0 } },
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=mix(-gl_Position.w,gl_Position.z,.3);}',
      // a pointed drop: hot middle, orange skin, blue foot, and the glow it throws into the air
      fragmentShader:
        'varying vec2 v;uniform float t;void main(){vec2 p=(v-vec2(.5,.20))*vec2(.046,.072);float y=p.y/.036;p.x+=(sin(t*8.3+v.y*4.)*.0011+sin(t*19.+v.y*7.)*.0004)*max(y,0.)*(1.+y);float w=.0056*sqrt(clamp(y+.10,0.,1.)*1.9)*pow(clamp(1.-y,0.,1.),.62);float d=1.-smoothstep(w*.55,w+.0004,abs(p.x));d*=step(-.10,y)*smoothstep(1.,.90,y);float in_=1.-smoothstep(0.,w*.8+.0002,abs(p.x));vec3 c=mix(vec3(2.6,.72,.10),vec3(4.6,3.1,1.35),in_*smoothstep(-.02,.30,y)*(1.-smoothstep(.62,1.,y)*.6));c=mix(c,vec3(.10,.22,.95),(1.-smoothstep(-.08,.13,y))*.75);c*=mix(1.,.42,(1.-smoothstep(.0,.0016,abs(p.x)))*(1.-smoothstep(.10,.30,y)));float r=length(p-vec2(0.,.012));vec3 g=vec3(1.,.42,.10)*exp(-r*r/.00011)*.20*smoothstep(.0,.05,v.x)*smoothstep(1.,.95,v.x)*smoothstep(0.,.06,v.y);gl_FragColor=vec4(c*d+g,1.);}',
    }),
  );
  f.position.y = 0.032;
  g.add(new T.Mesh(cg, wax), new T.Mesh(wg, wk), f);
  g.userData.f = f;
  return (cand = g);
}
// a shirt seam, alive with lice. the cloth lies over his knee: its far edge rolls away and is never seen
const cz = (x, y) => Math.sin(x * 21 + y * 6) * 0.0052 + Math.sin(x * 47 + 1) * 0.0014 - Math.pow(Math.max(0, Math.abs(x) - 0.09), 2) * 3.2;
const SW = 0.5,
  SH = 0.29;
let seam;
export function getSeam() {
  if (seam) return seam;
  const q = rng(9);
  const t = cvs(1024, 594, (g, w, h) => {
    const X = x => (x / SW + 0.5) * w,
      Y = y => (0.5 - y / SH) * h,
      mm = w / SW / 1000;
    g.fillStyle = '#8d8a7c';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 300; i++) {
      const c = q() < 0.55 ? '64,54,40' : '176,172,156';
      g.fillStyle = `rgba(${c},${0.02 + q() * 0.045})`;
      blot(g, q, q() * w, q() * h, 20 + q() * 90, 0.7);
    }
    // stripes were woven in, sweat and mud came later
    g.fillStyle = 'rgba(58,62,70,.20)';
    for (let x = 0; x < w; x += 9.5 * mm) g.fillRect(x, 0, 1.5 * mm, h);
    for (const [x, y, R, a] of [
      [0.03, 0.03, 60, 0.16],
      [-0.1, -0.05, 90, 0.14],
      [0.12, -0.03, 70, 0.15],
      [-0.02, 0.07, 90, 0.12],
    ])
      for (let k = 0; k < 5; k++) {
        g.fillStyle = `rgba(86,66,38,${a / 2})`;
        blot(g, q, X(x), Y(y), R * (0.6 + k * 0.16), 0.7);
      }
    const band = (y, H, a) => {
      const l = g.createLinearGradient(0, Y(y + H), 0, Y(y - H));
      l.addColorStop(0, 'rgba(18,13,8,0)');
      l.addColorStop(0.5, `rgba(18,13,8,${a})`);
      l.addColorStop(1, 'rgba(18,13,8,0)');
      g.fillStyle = l;
      g.fillRect(0, Y(y + H), w, Y(y - H) - Y(y + H));
    };
    g.fillStyle = 'rgba(200,194,174,.13)';
    g.fillRect(0, Y(0.0085), w, Y(-0.0085) - Y(0.0085));
    band(0.0095, 0.0042, 0.62);
    band(-0.0095, 0.0048, 0.72);
    // two rows of stitches
    for (const y of [0.0066, -0.0066])
      for (let x = 0; x < w; x += 2.9 * mm) {
        const jy = Y(y) + q.s() * 0.5;
        g.lineCap = 'round';
        g.strokeStyle = 'rgba(26,20,14,.55)';
        g.lineWidth = 1.5 * mm;
        g.beginPath();
        g.moveTo(x, jy + 1);
        g.lineTo(x + 1.9 * mm, jy + 1.2);
        g.stroke();
        g.strokeStyle = 'rgb(186,176,148)';
        g.lineWidth = 0.75 * mm;
        g.beginPath();
        g.moveTo(x, jy);
        g.lineTo(x + 1.9 * mm, jy + 0.4);
        g.stroke();
      }
    // eggs glued along the folds, droppings, old blood
    for (let i = 0; i < 620; i++) {
      const e = q() < 0.62,
        x = q() * w,
        y = Y((q() < 0.5 ? 0.0092 : -0.0092) + (q() + q() - 1) * (e ? 0.0028 : 0.009));
      g.fillStyle = e ? `rgba(226,218,190,${0.6 + q() * 0.4})` : 'rgba(38,16,9,.8)';
      g.beginPath();
      g.ellipse(x, y, e ? 0.95 : 0.6 + q() * 0.7, e ? 1.7 : 0.7, q() * 3, 0, 7);
      g.fill();
    }
    for (let i = 0; i < 26; i++) {
      g.fillStyle = `rgba(70,20,11,${0.14 + q() * 0.3})`;
      blot(g, q, q() * w, Y(q.s() * 0.035), 2 + q() * q() * 15, 0.8);
    }
  });
  const G0 = new T.Group();
  const pg = new T.PlaneGeometry(SW, SH, 76, 48);
  {
    const p = pg.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i),
        y = p.getY(i),
        z = 0;
      // over the edge at the top and at both ends
      if (y > 0.062) {
        const a = Math.min((y - 0.062) / 0.026, 2.7);
        z -= 0.026 * (1 - Math.cos(a));
        y = 0.062 + 0.026 * Math.sin(a) + Math.sin(x * 26 + 1) * 0.0035 * Math.min(1, a);
      } else if (y < -0.04) z += Math.pow(-0.04 - y, 2) * 3;
      const e = Math.abs(x) - 0.165;
      if (e > 0) {
        const a = Math.min(e / 0.03, 2.4);
        z -= 0.03 * (1 - Math.cos(a));
        x = Math.sign(x) * (0.165 + 0.03 * Math.sin(a));
      }
      z += cz(x, Math.min(y, 0.062));
      // a raised double seam, and the cloth gathered under the thumb
      z += 0.0011 * ss(0.0092, 0.0072, Math.abs(y));
      const dx = x + 0.128,
        dy = y + 0.045,
        d = Math.hypot(dx, dy);
      z += 0.0045 * Math.exp(-Math.pow(d / 0.045, 2)) * Math.sin(Math.atan2(dy, dx) * 5 + 0.6) * ss(0, 0.02, d);
      p.setXYZ(i, x, y, z);
    }
    pg.computeVertexNormals();
  }
  const mt = prop({ map: t, side: T.DoubleSide }, 'flan', {
    surf: 'vec3 c=texture2D(map,vMapUv).rgb;vec3 w=texture2D(woT,vMapUv*vec2(8.7,5.04)).rgb;diffuseColor.rgb*=c*(.42+.82*w.b);gN=(w.xy*2.-1.)*.75;gR=.93;',
    rough: 'gR',
    norm: 'normal=bump(normal,-vViewPosition,vMapUv,gN);',
    spec: 'reflectedLight.directSpecular*=.25;',
  });
  const m = new T.Mesh(pg, mt);
  G0.add(m);
  // the lice themselves: pale, six legs, your blood inside
  const lp = [],
    li = [],
    lc = [],
    prof = [
      [0.0, 1.0],
      [0.17, 0.96],
      [0.2, 0.8],
      [0.17, 0.66],
      [0.36, 0.56],
      [0.42, 0.36],
      [0.4, 0.22],
      [0.58, 0.02],
      [0.66, -0.3],
      [0.6, -0.62],
      [0.4, -0.86],
      [0.0, -1.0],
    ],
    K8 = 9;
  prof.forEach(([r0, y]) => {
    for (let k = 0; k < K8; k++) {
      const a = (k / K8) * TAU,
        mid = Math.max(0, 1 - Math.abs(Math.cos(a) * r0) * 2.6) * ss(0.12, -0.12, y) * ss(-0.95, -0.7, y);
      lp.push(Math.cos(a) * r0 * 0.00125, y * 0.00185, Math.sin(a) * r0 * 0.0008 + 0.0004);
      lc.push(lerp(0.2, 0.05, mid), lerp(0.158, 0.007, mid), lerp(0.105, 0.006, mid));
    }
  });
  for (let i = 0; i < prof.length - 1; i++)
    for (let k = 0; k < K8; k++) {
      const a = i * K8 + k,
        b = i * K8 + ((k + 1) % K8);
      li.push(a, b, a + K8, b, b + K8, a + K8);
    }
  for (const s of [-1, 1])
    for (const [y, an] of [
      [0.58, 0.6],
      [0.42, 0.05],
      [0.28, -0.5],
    ]) {
      const n = lp.length / 3,
        dx = Math.cos(an) * s,
        dy = Math.sin(an),
        w = 0.00013,
        x0 = s * 0.0004,
        y0 = y * 0.00185;
      for (const [d, z] of [
        [0, 0.0004],
        [0.0006, 0.0008],
        [0.0012, 0],
      ]) {
        lp.push(x0 + dx * d - dy * w, y0 + dy * d + dx * w, z, x0 + dx * d + dy * w, y0 + dy * d - dx * w, z);
        lc.push(0.1, 0.075, 0.05, 0.1, 0.075, 0.05);
      }
      li.push(n, n + 1, n + 2, n + 1, n + 3, n + 2, n + 2, n + 3, n + 4, n + 3, n + 5, n + 4);
    }
  const bg = new T.BufferGeometry();
  bg.setAttribute('position', new T.Float32BufferAttribute(lp, 3));
  bg.setAttribute('color', new T.Float32BufferAttribute(lc, 3));
  bg.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((lp.length / 3) * 2), 2));
  bg.setIndex(li);
  bg.computeVertexNormals();
  const N = 46,
    lm = prop({ vertexColors: true, roughness: 0.32, side: T.DoubleSide }, 'louse');
  const L = new T.InstancedMesh(bg, lm, N);
  L.frustumCulled = false;
  G0.add(L);
  const A = [];
  for (let i = 0; i < N; i++)
    A.push({
      x: q.r(-0.14, 0.14),
      y: (q() < 0.78 ? (q() < 0.5 ? 0.0096 : -0.0096) : q.s() * 0.032) + q.s() * 0.0028,
      a: q() * 6.3,
      s: q.r(0.8, 1.35),
      v: q.r(0.2, 1),
      on: true,
    });
  seam = G0;
  G0.userData = { A, L, m };
  return G0;
}
const O = new T.Object3D();
export function lice(dt, fx) {
  const { A, L } = seam.userData;
  let pop = 0;
  A.forEach((b, i) => {
    if (b.on) {
      b.a += (noise(i * 3.3, G.t * 0.7) - 0.5) * dt * 5;
      const s = 0.0035 * b.v * (fx !== undefined && Math.abs(b.x - fx) < 0.03 ? 5 : 1);
      b.x += -Math.sin(b.a) * s * dt;
      b.y += Math.cos(b.a) * s * dt;
      if (Math.abs(b.y) > 0.04) b.a += Math.PI * dt * 4;
      if (fx !== undefined && b.x < fx + 0.004 && b.x > fx - 0.05) {
        b.on = false;
        pop++;
      }
    }
    const x = b.x,
      y = b.y;
    O.position.set(x, y, cz(x, y) + 0.0011 * ss(0.0092, 0.0072, Math.abs(y)) + 0.0003);
    O.rotation.set(0, 0, b.a);
    O.scale.setScalar(b.on ? b.s : 0);
    O.updateMatrix();
    L.setMatrixAt(i, O.matrix);
  });
  L.instanceMatrix.needsUpdate = true;
  return pop;
}
export const resetLice = () => {
  if (seam) for (const b of seam.userData.A) b.on = true;
};
// the lieutenant's watch, lent for one minute: a nickel case, worn, with a domed glass
export function watchBody(face) {
  const g = new T.Group(),
    st = texs().st,
    L = (p, m, n = 56) => new T.Mesh(new T.LatheGeometry(p.map(q => new T.Vector2(...q)), n), m);
  const MS = 'float a=texture2D(stT,vO.xz*vec2(17.,17.)+vO.y*9.).r;vec3 s=texture2D(stT,vO.xy*31.+vO.z*13.).rgb;diffuseColor.rgb*=.72+.42*a;gR=s.g-.10+.22*smoothstep(.45,.8,a);float d=smoothstep(.35,.9,s.b);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.06,.04),d*.6);';
  const metal = prop({ color: 0xa89f8e, metalness: 1, side: T.DoubleSide }, 'nick', { surf: MS, rough: 'clamp(gR,.14,1.)' }),
    dl = prop({ map: face, roughness: 0.42 }, 'dial', { surf: 'vec3 c=texture2D(map,vMapUv).rgb;float r=length(vQ-.5)*2.;diffuseColor.rgb*=c*(.90-.30*smoothstep(.80,1.,r))*(.90+.16*texture2D(stT,vQ*.6).r);gR=.42;', rough: 'gR' }),
    gl = prop({ color: 0, roughness: 0.04, transparent: true, blending: T.AdditiveBlending, depthWrite: false }, 'glas', {
      surf: 'float a=texture2D(stT,vO.xz*23.).r;gR=.035+.25*smoothstep(.72,.9,a);',
      rough: 'gR',
    });
  const c = L(
      [
        [0.0238, 0.0052],
        [0.0247, 0.0062],
        [0.0259, 0.0056],
        [0.0265, 0.0036],
        [0.0266, 0.0008],
        [0.0258, -0.0018],
        [0.0228, -0.0042],
        [0.016, -0.0058],
        [0.008, -0.0063],
        [0.0001, -0.0064],
      ].reverse(),
      metal,
    ),
    gs = L(
      [
        [0.0001, 0.0084],
        [0.008, 0.0081],
        [0.015, 0.0074],
        [0.0205, 0.0064],
        [0.0238, 0.0054],
      ].reverse(),
      gl,
    );
  c.rotation.x = gs.rotation.x = Math.PI / 2;
  gs.renderOrder = 2;
  const f = new T.Mesh(new T.CircleGeometry(0.0239, 56), dl);
  f.position.z = 0.0046;
  const kn = new T.CylinderGeometry(0.0036, 0.0036, 0.0058, 40, 1),
    kp = kn.attributes.position;
  for (let i = 0; i < kp.count; i++) {
    const r0 = Math.hypot(kp.getX(i), kp.getZ(i));
    if (r0 < 0.001) continue;
    const a = Math.atan2(kp.getZ(i), kp.getX(i)),
      k = i % 2 ? 0.91 : 1;
    kp.setX(i, Math.cos(a) * r0 * k);
    kp.setZ(i, Math.sin(a) * r0 * k);
  }
  kn.computeVertexNormals();
  const cr = new T.Mesh(kn, metal),
    nk = new T.Mesh(new T.CylinderGeometry(0.0023, 0.003, 0.006, 16), metal),
    bw = new T.Mesh(new T.TorusGeometry(0.0072, 0.00105, 10, 30), metal);
  nk.position.y = 0.0286;
  cr.position.y = 0.0338;
  bw.position.y = 0.0375;
  bw.scale.set(1, 1.08, 1);
  g.add(c, gs, f, nk, cr, bw);
  return g;
}
// the hand in the wall
let jack;
export function getJack() {
  if (jack) return jack;
  // a Frenchman of 1914: iron blue greatcoat cloth, two winters in the ground
  jack = new Hand('R', { world: true, mud: 0.78, dead: 1, tint: [0.8, 0.81, 0.76], cloth: [0.036, 0.039, 0.046], occ: 0.85 });
  ST.S.add(jack.m);
  jack.pose('stiff');
  return jack;
}
export const pouring = (x, y, z) => {};
export function steam(x, y, z, k = 1) {
  X.add({
    x,
    y,
    z,
    vx: r.s() * 0.03,
    vy: r.r(0.1, 0.22),
    vz: r.s() * 0.03,
    drag: 0.4,
    s0: 0.02 * k,
    s1: 0.13 * k,
    tile: 8 + r.i(0, 7),
    soft: 0.05,
    cr: 0.75,
    cg: 0.75,
    cb: 0.72,
    a: 0.16,
    life: 1.5,
    fi: 0.3,
    fo: 0.7,
    wind: 0.05,
  });
}
export function breathfog() {}

// Wilf's foot, on the end of Wilf's leg
let foot, FA;
export async function loadFoot() {
  const [b, j] = await Promise.all([bytes('data/foot.bin'), fetch('data/foot.json').then(r => r.json())]);
  const g = new T.BufferGeometry(),
    nn = new Int8Array(b, j.n, j.nv * 3),
    N = new Float32Array(j.nv * 3);
  for (let i = 0; i < N.length; i++) N[i] = nn[i] / 127;
  const c8 = new Uint8Array(b, j.c, j.nv * 4),
    C = new Float32Array(j.nv * 3);
  for (let i = 0; i < j.nv; i++) for (let k = 0; k < 3; k++) C[i * 3 + k] = Math.pow(c8[i * 4 + k] / 255, 2.1) * 0.92;
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(b, 0, j.nv * 3), 3));
  g.setAttribute('normal', new T.BufferAttribute(N, 3));
  g.setAttribute('color', new T.BufferAttribute(C, 3));
  g.setIndex(new T.BufferAttribute(new Uint16Array(b, j.f, j.nf * 3), 1));
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.34 });
  patch(m, { key: 'foot' });
  foot = new T.Mesh(g, m);
  foot.castShadow = foot.receiveShadow = true;
  foot.matrixAutoUpdate = false;
  foot.frustumCulled = false;
  foot.visible = false;
  ST.S.add(foot);
  FA = new Float32Array(K.NB * 12);
}
const M4 = new T.Matrix4(),
  M5 = new T.Matrix4();
export function wear(m, on = true) {
  m.foot = on;
  m.blood = on ? 2 : 0;
  m.wd[3] = 0;
  if (!on && foot) foot.visible = false;
}
export function tickFoot() {
  if (!foot) return;
  let w = null;
  for (const m of K.men)
    if (m.foot) {
      w = m;
      break;
    }
  foot.visible = !!w && w.vis !== false;
  if (!w) return;
  K.pose(w, FA);
  const b = K.BN.indexOf('L Foot') * 12;
  M4.set(FA[b], FA[b + 1], FA[b + 2], FA[b + 3], FA[b + 4], FA[b + 5], FA[b + 6], FA[b + 7], FA[b + 8], FA[b + 9], FA[b + 10], FA[b + 11], 0, 0, 0, 1);
  O.position.set(w.x, w.y, w.z);
  O.rotation.set(w.pitch, w.yaw, w.roll, 'YXZ');
  O.scale.setScalar(w.sc);
  O.updateMatrix();
  foot.matrix.multiplyMatrices(O.matrix, M4);
  foot.matrixWorldNeedsUpdate = true;
}
// painted boards
export function sign(text, x, y, z, yaw, w = 0.62, h = 0.15, roll = 0, col = '#e6dfc8') {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = Math.round((1024 * h) / w);
  const g = c.getContext('2d'),
    q = rng(text.length * 7 + 3);
  g.fillStyle = '#4b3a27';
  g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 220; i++) {
    g.fillStyle = `rgba(${q() < 0.5 ? '20,13,7' : '120,98,70'},${q() * 0.16})`;
    g.fillRect(q() * c.width - 300, q() * c.height, q() * 900, 1 + q() * 3.5);
  }
  const L = text.split('|'),
    fs = (c.height / L.length) * 0.74;
  g.fillStyle = col;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  let k = fs;
  g.font = `600 ${k}px Say,sans-serif`;
  const mw = Math.max(...L.map(t => g.measureText(t).width));
  if (mw > c.width * 0.9) {
    k *= (c.width * 0.9) / mw;
    g.font = `600 ${k}px Say,sans-serif`;
  }
  L.forEach((t, i) => {
    const yy = (c.height * (i + 0.54)) / L.length;
    for (const [a, b] of [
      [0, 0],
      [1.5, 0.5],
    ]) {
      g.globalAlpha = a ? 0.5 : 0.94;
      g.fillText(t, c.width / 2 + a, yy + b);
    }
  });
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'multiply';
  for (let i = 0; i < 150; i++) {
    g.fillStyle = `rgba(58,42,26,${q() * 0.5})`;
    g.beginPath();
    g.ellipse(q() * c.width, q() * q() * c.height + c.height * 0.3, q() * 46, q() * 14, 0, 0, 7);
    g.fill();
  }
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  const m = new T.MeshStandardMaterial({ map: t, roughness: 0.9 }),
    e = new T.MeshStandardMaterial({ color: 0x3a2c1c, roughness: 0.95 });
  patch(m, { key: 'cloth' });
  patch(e, { key: 'plain' });
  const G0 = new T.Mesh(new T.BoxGeometry(w, h, 0.022), [e, e, e, e, m, e]);
  G0.position.set(x, y, z);
  G0.rotation.set(0, yaw, roll);
  G0.castShadow = G0.receiveShadow = true;
  const s = new T.Mesh(new T.BoxGeometry(0.045, 1.0, 0.045), e);
  s.position.set(0, -0.42, -0.03);
  s.castShadow = true;
  G0.add(s);
  ST.S.add(G0);
  return G0;
}
export function dress() {
  const fy = (x, z) => F.floorB(x, z);
  sign('WHISKY STREET', -7.62, fy(-7.5, 35.1) + 1.62, 34.55, 0.3, 0.66, 0.15, 0.03);
  sign('SNIPER|KEEP LOW', -1.42, fy(-2, 10) + 1.52, 9.75, -0.62, 0.44, 0.24, -0.05, '#e8d9b0');
  sign('LATRINE', -6.93, fy(-6.8, 16.6) + 1.7, 17.12, 0.28, 0.46, 0.14, 0.04);
  sign('TO FIRE TRENCH', -5.9, fy(-6.3, 18.7) + 1.6, 19.0, -0.25, 0.58, 0.13, -0.03);
  sign('GAS ALARM', 12.35, fy(12.4, 3) + 1.55, 2.86, Math.PI - 0.3, 0.42, 0.13, 0.02);
}
