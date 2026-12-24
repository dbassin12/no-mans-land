// everything lying about: ladders, dugout, latrine, crates, trees, grass, poppies, water
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as F from './field.js';
import { LADX, level, studs } from './world.js';
import { rng, clamp, ss, lerp, noise, fbm, TAU } from './util.js';
import { U, L, patch, bytes } from './gfx.js';
import * as TH from './things.js';
import { Heap } from './heap.js';
export const M = {};
const ld = new GLTFLoader();
export async function load(names, tick) {
  await Promise.all(
    names.map(async n => {
      const g = await ld.parseAsync(await bytes('m/' + n + '.glb'), '');
      g.scene.updateMatrixWorld(true);
      const ms = [];
      g.scene.traverse(o => {
        if (o.isMesh) {
          const q = o.geometry.clone();
          const p = q.attributes.position,
            f = new Float32Array(p.count * 3),
            v = new T.Vector3();
          for (let i = 0; i < p.count; i++) {
            v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
            f[i * 3] = v.x;
            f[i * 3 + 1] = v.y;
            f[i * 3 + 2] = v.z;
          }
          q.setAttribute('position', new T.BufferAttribute(f, 3));
          const nn = q.attributes.normal;
          if (nn) {
            const N = new Float32Array(nn.count * 3),
              nm = new T.Matrix3().getNormalMatrix(o.matrixWorld);
            for (let i = 0; i < nn.count; i++) {
              v.fromBufferAttribute(nn, i).applyMatrix3(nm).normalize();
              N[i * 3] = v.x;
              N[i * 3 + 1] = v.y;
              N[i * 3 + 2] = v.z;
            }
            q.setAttribute('normal', new T.BufferAttribute(N, 3));
          }
          q.computeBoundingBox();
          q.computeBoundingSphere();
          const m = o.material;
          m.normalScale && m.normalScale.set(1, 1);
          ms.push({ g: q, m });
        }
      });
      M[n] = ms;
      tick && tick();
    }),
  );
}
const mats = new Map();
export function mat(m, o = {}) {
  const k = m.uuid + JSON.stringify(o);
  if (mats.has(k)) return mats.get(k);
  const q = m.clone();
  if (q.transmission > 0) {
    q.transmission = 0;
    q.transparent = true;
    q.opacity = 0.35;
    q.depthWrite = false;
  }
  if (o.color) q.color.multiply(new T.Color(...o.color));
  if (o.rough !== undefined) q.roughness = o.rough;
  const ao = o.ao || 1;
  q.envMapIntensity = o.env || 1;
  patch(q, {
    key: 'prop',
    fpars: 'uniform sampler2DArray envC;',
    surf: `#include <map_fragment>\n${o.mud ? `{float g=texture(envC,vec3(vW.xz*.9+vW.y*.7,0.)).g/.075;vec3 mc=texture(envC,vec3(vW.xz*1.7+vW.y,1.)).rgb;diffuseColor.rgb=mix(diffuseColor.rgb,mc,smoothstep(${(1.25 - o.mud).toFixed(2)},${(1.75 - o.mud).toFixed(2)},g));}` : ''}${o.gray ? `{float y=dot(diffuseColor.rgb,vec3(.33));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(y),${o.gray.toFixed(2)});}` : ''}`,
    ...(ao < 1 ? { ao: ao.toFixed(2) } : {}),
    key2: 1,
  });
  q.customProgramCacheKey = () => 'prop' + (o.mud || 0) + '_' + ao + '_' + (o.gray || 0);
  mats.set(k, q);
  return q;
}
export function put(n, x, y, z, ry = 0, sc = 1, o = {}) {
  const g = new T.Group();
  for (const p of M[n]) {
    const m = new T.Mesh(p.g, mat(p.m, o));
    m.castShadow = o.cast !== false;
    m.receiveShadow = true;
    g.add(m);
  }
  g.position.set(x, y, z);
  g.rotation.set(o.rx || 0, ry, o.rz || 0, 'YXZ');
  g.scale.setScalar(sc);
  return g;
}
// a few heavy things are drawn one by one, so that what is out of sight costs nothing. small ones that lie about in numbers are picked out each frame by nearSmall
const small = [];
export function many(n, list, o = {}) {
  const G = new T.Group(),
    q = new T.Object3D();
  if (list.length < 7) {
    for (const l of list)
      for (const p of M[n]) {
        const m = new T.Mesh(p.g, mat(p.m, o));
        m.position.set(l[0], l[1], l[2]);
        m.rotation.set(l[5] || 0, l[3] || 0, l[6] || 0, 'YXZ');
        m.scale.setScalar(l[4] || 1);
        m.castShadow = o.cast !== false;
        m.receiveShadow = true;
        G.add(m);
      }
    return G;
  }
  for (const p of M[n]) {
    const m = new T.InstancedMesh(p.g, mat(p.m, o), list.length);
    list.forEach((l, i) => {
      q.position.set(l[0], l[1], l[2]);
      q.rotation.set(l[5] || 0, l[3] || 0, l[6] || 0, 'YXZ');
      q.scale.setScalar(l[4] || 1);
      q.updateMatrix();
      m.setMatrixAt(i, q.matrix);
    });
    m.castShadow = o.cast !== false;
    m.receiveShadow = true;
    m.computeBoundingSphere();
    if (!m.castShadow) {
      m.frustumCulled = false;
      small.push({ m, a: m.instanceMatrix.array.slice(), r: p.g.boundingSphere.radius * 1.3 + p.g.boundingSphere.center.length() });
    }
    G.add(m);
  }
  return G;
}
const FR = new T.Frustum(),
  PM = new T.Matrix4(),
  SP = new T.Sphere();
// tins and branches: only those in view, and tins (under 30 cm) only while they are more than a dot
export function nearSmall(c, cam, tin, big) {
  FR.setFromProjectionMatrix(PM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  for (const { m, a, r } of small) {
    const A = m.instanceMatrix.array,
      far = r < 0.3 ? tin : big;
    let n = 0;
    for (let i = 0; i < a.length; i += 16) {
      if (Math.hypot(a[i + 12] - c.x, a[i + 14] - c.z) > far) continue;
      SP.center.set(a[i + 12], a[i + 13], a[i + 14]);
      SP.radius = r;
      if (!FR.intersectsSphere(SP)) continue;
      for (let k = 0; k < 16; k++) A[n * 16 + k] = a[i + k];
      n++;
    }
    m.count = n;
    m.visible = n > 0;
    if (n) m.instanceMatrix.needsUpdate = true;
  }
}
export function waterMat(open) {
  return patch(
    new T.MeshStandardMaterial({
      color: open ? 0x2b2317 : 0x1c160e,
      roughness: 0.07,
      metalness: 0,
      transparent: true,
      opacity: 0.94,
      envMapIntensity: open ? 0.75 : 0.26,
    }),
    {
      key: 'water' + (open ? 1 : 0),
      ao: '1.',
      spec: `{float y=dot(reflectedLight.indirectSpecular,vec3(.33));reflectedLight.indirectSpecular=mix(vec3(y),reflectedLight.indirectSpecular,.35)*vec3(1.0,.93,.80)*${open ? '.95' : '1.05'};}`,
      fpars: `float wn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1,0),vec2(127.1,311.7)),dot(i+vec2(0,1),vec2(127.1,311.7)),dot(i+vec2(1,1),vec2(127.1,311.7))))*43758.5453);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}float wh(vec2 p){float t=uTime*.6;return wn(p*5.3+t*.7)*.6+wn(mat2(.8,-.6,.6,.8)*p*13.1-t)*.28+wn(mat2(.6,.8,-.8,.6)*p*29.+t*1.3)*.12;}`,
      norm: `{vec2 p=vW.xz;float e=.02;float a=wh(p),b=wh(p+vec2(e,0.)),c=wh(p+vec2(0.,e));vec3 w=normalize(vec3((a-b)*.55,1.,(a-c)*.55));normal=normalize((viewMatrix*vec4(w,0.)).xyz);}`,
      surf: `{float q=wn(vW.xz*1.7)*.6+wn(vW.xz*6.1)*.4;diffuseColor.rgb*=.55+.9*q;float sc=smoothstep(.66,.80,wn(vW.xz*2.6+3.)*.55+wn(vW.xz*11.)*.45);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.060,.040),sc*.7);}`,
    },
  );
}
export function place(S, Bld, bm) {
  const r = rng(77),
    bl = new Bld();
  // ladders out of the trench
  for (const x of LADX) {
    const zf = -0.46,
      zt = -1.12,
      y0 = F.floorB(x, -0.5) - 0.02,
      h = F.ground(x, -1.5) - y0 + 0.42,
      dy = h,
      dz = zt - zf,
      l = Math.hypot(dy, dz),
      Y = [0, dy / l, dz / l],
      Zx = [0, -dz / l, dy / l];
    for (const s of [-0.21, 0.21]) bl.box(x + s, y0 + dy / 2, (zf + zt) / 2, 0.065, l, 0.06, [[1, 0, 0], Y, Zx], L.planks, 0.75, 0.45, 0.6);
    const n = Math.floor(l / 0.3);
    for (let k = 0; k < n; k++) {
      const t = (k + 0.6) / n;
      bl.box(x + r.s() * 0.01, y0 + dy * t + Zx[1] * 0.035, zf + dz * t + Zx[2] * 0.035, 0.52, 0.05, 0.035, [[1, r.s() * 0.03, 0], Y, Zx], L.planks, 0.8, 0.55, 0.7);
    }
  }
  // dugout mouths: timber frame round darkness
  const mouth = (x, z, ry, y, w = 0.86, h = 1.25) => {
    const c = Math.cos(ry),
      s = Math.sin(ry),
      R = [
        [c, 0, -s],
        [0, 1, 0],
        [s, 0, c],
      ],
      f = (a, b, d) => [x + c * a + s * d, y + b, z - s * a + c * d];
    let p = f(0, h / 2, -0.02);
    bl.box(...p, w, h, 0.02, R, L.mud, 0.0, 0.0);
    for (const q of [-1, 1]) {
      p = f((q * w) / 2, h / 2 + 0.02, 0.04);
      bl.box(...p, 0.12, h + 0.1, 0.12, R, L.planks, 0.7, 0.5, 0.6);
    }
    p = f(0, h + 0.05, 0.05);
    bl.box(...p, w + 0.36, 0.14, 0.15, R, L.planks, 0.75, 0.45, 0.6);
    p = f(0, 0.03, 0.1);
    bl.box(...p, w, 0.06, 0.22, R, L.planks, 0.5, 0.9, 0.6);
  };
  mouth(5.6, 0.77, Math.PI, F.floorB(5.6, 0.8) + 0.02);
  mouth(-7.02 + 0, 37, (Math.PI / 2) * 1, F.floorB(-7.5, 37) + 0.46, 1.0, 0.72);
  mouth(-2.56, 27.6, Math.PI / 2, F.floorB(-2, 27.6) + 0.5, 0.95, 0.66);
  for (const x of [12, 33, -8]) mouth(x, F.ZG + 0.81, Math.PI, F.floorG(x, F.ZG) + 0.02, 0.95, 1.45);
  // latrine: plank over buckets, sacking screen
  {
    const y = F.floorB(-11.6, 17.9);
    bl.box(-11.6, y + 0.46, 18.55, 1.15, 0.05, 0.3, null, L.planks, 0.7, 0.6, 0.6);
    for (const s of [-0.55, 0.55]) bl.box(-11.6 + s, y + 0.22, 18.55, 0.06, 0.46, 0.28, null, L.planks, 0.5, 0.9);
    bl.box(-10.75, y + 0.95, 16.72, 0.03, 1.9, 0.06, null, L.planks, 0.8, 0.5);
    bl.box(-9.9, y + 0.95, 16.72, 0.03, 1.9, 0.06, null, L.planks, 0.8, 0.5);
    bl.box(
      -10.32,
      y + 1.15,
      16.74,
      0.9,
      1.25,
      0.012,
      [
        [1, 0.02, 0],
        [-0.02, 1, 0],
        [0, 0, 1],
      ],
      L.sack,
      0.75,
      0.5,
      1.6,
    );
  }
  bl.box(2.2, F.floorB(2.2, 0.8) + 1.12, 0.8, 0.9, 0.035, 0.2, null, L.planks, 0.8, 0.4, 0.6);
  const m = new T.Mesh(bl.geo(), bm);
  m.castShadow = m.receiveShadow = true;
  S.add(m);
  const lay = (n, k, o) => S.add(many(n, k, o));
  {
    const a = [],
      b = [],
      c = [],
      d = [],
      e = [];
    for (let i = 0; i < 5; i++) {
      const x = [-9, 33, -24, 48, 4][i],
        z = [-27, -79, -108, -46, -118][i];
      a.push([x, F.ground(x, z) - 0.12, z, r() * 6, 1]);
    }
    for (let i = 0; i < 4; i++) {
      const x = [36, -15, 1, -38][i],
        z = [-24, -44, -92, -66][i];
      b.push([x, F.ground(x, z) - 0.1, z, r() * 6, 1]);
    }
    for (let i = 0; i < 2; i++) {
      const x = [29, -19][i],
        z = [-57, -84][i];
      c.push([x, F.ground(x, z) + 0.05, z, r() * 6, 1]);
    }
    for (let i = 0; i < 16; i++) {
      const x = r.r(-40, 55),
        z = r.r(-140, -10);
      d.push([x, F.ground(x, z) - 0.02, z, r() * 6, r.r(0.7, 1.2)]);
    }
    lay('tree_stump_01', a, { color: [0.62, 0.56, 0.5], mud: 0.35 });
    lay('tree_stump_02', b, { color: [0.62, 0.56, 0.5], mud: 0.35 });
    lay('dead_tree_trunk', c, { color: [0.6, 0.55, 0.5], mud: 0.3 });
    lay('dry_branches_medium_01', d, { color: [0.6, 0.55, 0.5], cast: false });
  }
  // clutter in the trench
  const fy = (x, z) => F.floorB(x, z) + 0.08;
  lay(
    'wooden_crate_01',
    [
      [3.4, fy(3.4, 0.6), 0.62, 0.1, 1],
      [15.9, fy(16, 0.6), 0.6, Math.PI, 1],
      [-2.45, fy(-2.4, 20), 20.5, 1.6, 0.9],
    ],
    { mud: 0.6, color: [0.5, 0.66, 0.72], ao: 0.5 },
  );
  lay(
    'wooden_crate_02',
    [
      [4.35, fy(4.3, 0.6), 0.63, 3.0, 0.8],
      [21.3, fy(21.3, 0.6), 0.58, 0.05, 0.85],
    ],
    { mud: 0.6, color: [0.44, 0.62, 0.72], ao: 0.5 },
  );
  lay(
    'wooden_bucket_01',
    [
      [-11.86, F.floorB(-11.8, 18.3) + 0.05, 18.42, 0.3, 0.85],
      [-11.3, F.floorB(-11.3, 18.3) + 0.05, 18.45, 1.4, 0.85],
      [-10.9, F.floorB(-10.9, 17.6) + 0.02, 17.7, 2, 0.8],
      [-9.3, F.floorB(-9.3, 15.68) + 0.05, 15.68, 2.6, 0.85],
      [-9.68, F.floorB(-9.68, 15.72) + 0.05, 15.72, 0.7, 0.8],
    ],
    { mud: 0.75, color: [0.6, 0.5, 0.4], ao: 0.5, cast: false },
  );
  lay(
    'rusted_spade_01',
    [
      [8.42, F.floorB(8.5, 0.75) + 0.47, 1.18, 1.4, 1, -0.1],
      [0.44, F.floorB(0.4, 2.9) + 0.47, 2.95, -1.5, 1, -0.1],
    ],
    { mud: 0.6, ao: 0.6 },
  );
  lay(
    'Lantern_01',
    [
      [2.0, F.floorB(2.2, 0.8) + 1.14, 0.8, 0.4, 1],
      [-6.95, F.floorB(-7.5, 36) + 0.02, 35.9, 1, 1],
    ],
    { color: [0.7, 0.65, 0.6] },
  );
  lay('pot_enamel_01', [[2.45, F.floorB(2.2, 0.8) + 1.14, 0.8, 1.4, 0.8]], { mud: 0.3, gray: 0.95, color: [0.2, 0.19, 0.17] });
  // a drowned rat by the latrine, and another at the bend
  lay(
    'street_rat',
    [
      [-6.9, level(-6.9, 17.0) - 0.02, 17.0, 0.9, 1.1, 0, 1.45],
      [-3.75, level(-3.75, 31.35) - 0.02, 31.35, 2.4, 1.0, 0, -1.5],
    ],
    { mud: 0.75, color: [0.62, 0.55, 0.48], ao: 0.6, cast: false },
  );
  TH.place(S, Bld, bm);
  TH.water(S);
  TH.water(S, true);
  // standing water in the trench bottom and in the deeper holes
  {
    const wm = waterMat(),
      c = 0.4,
      nx = Math.round(120 / c),
      z0 = -1,
      nz = Math.round(46 / c),
      p = [],
      ix = [],
      id = {};
    const at = (i, j) => {
      const k = j * 1000 + i;
      if (id[k] === undefined) {
        const x = -60 + i * c,
          z = z0 + j * c;
        id[k] = p.length / 3;
        p.push(x, F.base(x, z) - F.DB + 0.004 + 0.03 * (noise(x * 0.35, z * 0.35) - 0.45) + (z > 8 ? 0.022 : 0), z);
      }
      return id[k];
    };
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++)
        if (Math.abs(-60 + (i + 0.5) * c - 5.9) > 19.2 && F.sB.at(-60 + (i + 0.5) * c, z0 + (j + 0.5) * c) < 0.1) ix.push(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i, j), at(i + 1, j + 1), at(i + 1, j));
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    const w = new T.Mesh(g, wm);
    w.receiveShadow = true;
    w.renderOrder = 1;
    S.add(w);
    const cg = new T.CircleGeometry(1, 28);
    cg.rotateX(-Math.PI / 2);
    const ps = F.craters.filter(q => q.water),
      im = new T.InstancedMesh(cg, waterMat(true), ps.length),
      o = new T.Object3D();
    ps.forEach((q, i) => {
      o.position.set(q.x, q.water, q.z);
      o.scale.setScalar(q.r * 0.95);
      o.rotation.y = i;
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
      im.setColorAt(i, new T.Color(0.85 + (i % 3) * 0.15, 1.5, 0.75)); // green with weeks of standing
    });
    im.renderOrder = 1;
    im.computeBoundingSphere();
    S.add(im);
  }
  // dry grass, weeds and poppies that the shells missed
  {
    const g = new T.BufferGeometry(),
      p = [],
      n = [],
      cl = [],
      ix = [];
    const rr = rng(8);
    for (let b = 0; b < 16; b++) {
      const a = rr() * TAU,
        d = rr() * 0.17,
        x = Math.cos(a) * d,
        z = Math.sin(a) * d,
        h = rr.r(0.12, 0.4),
        w = 0.0052,
        la = rr() * TAU,
        ln = rr.r(0.05, 0.24),
        o = p.length / 3;
      const sx = Math.cos(la + 1.57) * w,
        sz = Math.sin(la + 1.57) * w;
      p.push(
        x - sx,
        0,
        z - sz,
        x + sx,
        0,
        z + sz,
        x - sx * 0.7 + Math.cos(la) * ln * 0.4,
        h * 0.6,
        z - sz * 0.7 + Math.sin(la) * ln * 0.4,
        x + sx * 0.7 + Math.cos(la) * ln * 0.4,
        h * 0.6,
        z + sz * 0.7 + Math.sin(la) * ln * 0.4,
        x + Math.cos(la) * ln,
        h,
        z + Math.sin(la) * ln,
      );
      for (let k = 0; k < 5; k++) {
        n.push(0, 1, 0);
        const q = [0.35, 0.35, 0.8, 0.8, 1.15][k];
        cl.push(q, q, q);
      }
      ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4);
    }
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(cl, 3));
    g.setIndex(ix);
    const g2 = g.clone();
    g2.setIndex(ix.slice(0, ((ix.length * 3) / 8) | 0).filter((_, i, a) => i < a.length - (a.length % 9)));
    const gm = patch(new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.9 }), {
      key: 'grass',
      vpars: 'uniform float uTime;',
      vert: `{vec3 iw=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;float s=sin(uTime*1.7+iw.x*.6+iw.z*.4)*.05+sin(uTime*4.1+iw.x*2.)*.02;transformed.x+=s*position.y*2.;}`,
      end: '{vec3 vd=normalize(vW-cameraPosition);float b=pow(max(dot(vd,uSunDir),0.),4.);gl_FragColor.rgb+=diffuseColor.rgb*uSunCol*b*1.6*uGlow;}',
    });
    const by = {};
    const add = (x, z, s) => {
      const k = Math.floor(x / 22) + ',' + Math.floor(z / 22);
      (by[k] = by[k] || []).push([x, F.ground(x, z) - 0.02, z, s]);
    };
    // in front of the line it grows in litter.js
    for (let i = 0; i < 2600; i++) {
      const x = r.r(-40, 45),
        z = r.r(1.6, 46);
      if (F.sB.at(x, z) < 0.75 || r() > (fbm(x * 0.16 + 7, z * 0.16, 3) - 0.4) * 4) continue;
      add(x, z, r.r(0.6, 1.3));
    }
    const o = new T.Object3D(),
      col = new T.Color();
    let tot = 0;
    for (const k in by) {
      const A = by[k],
        m = new T.InstancedMesh(g, gm, A.length);
      A.forEach((q, i) => {
        o.position.set(q[0], q[1], q[2]);
        o.rotation.set(r.s() * 0.15, r() * 6.28, r.s() * 0.15);
        o.scale.set(q[3], q[3] * r.r(0.6, 1.2), q[3]);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
        const t = r();
        col.setRGB(lerp(0.1, 0.24, t), lerp(0.105, 0.185, t), lerp(0.035, 0.08, t));
        m.setColorAt(i, col);
      });
      m.receiveShadow = true;
      m.computeBoundingSphere();
      m.userData.far = 62;
      S.add(m);
      grass.push(m);
      m.userData.hi = g;
      m.userData.lo = g2;
      tot += A.length;
    }
    // poppies
    const pg = new T.BufferGeometry(),
      pp = [],
      pn = [],
      pc = [],
      pi = [];
    {
      const st = (a, b, c) => {
        pp.push(a, b, c);
        pn.push(0, 1, 0);
      };
      st(-0.003, 0, 0);
      st(0.003, 0, 0);
      st(0.004, 0.4, 0);
      st(-0.002, 0.4, 0);
      for (let i = 0; i < 4; i++) pc.push(0.05, 0.09, 0.03);
      pi.push(0, 1, 2, 0, 2, 3);
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * TAU,
          o = pp.length / 3,
          c = Math.cos(a),
          s = Math.sin(a);
        st(0, 0.4, 0);
        st(c * 0.042 - s * 0.022, 0.425, s * 0.042 + c * 0.022);
        st(c * 0.05, 0.44, s * 0.05);
        st(c * 0.042 + s * 0.022, 0.425, s * 0.042 - c * 0.022);
        for (let i = 0; i < 4; i++) pc.push(i ? 0.62 : 0.03, i ? 0.03 : 0.01, i ? 0.018 : 0.01);
        pi.push(o, o + 1, o + 2, o, o + 2, o + 3);
      }
    }
    pg.setAttribute('position', new T.Float32BufferAttribute(pp, 3));
    pg.setAttribute('normal', new T.Float32BufferAttribute(pn, 3));
    pg.setAttribute('color', new T.Float32BufferAttribute(pc, 3));
    pg.setIndex(pi);
    const A = [];
    for (let i = 0; i < 4000 && A.length < 420; i++) {
      const cx = [8, 24, -12, 36, 14, -26][i % 6],
        cz = [-8, -12, -15, -22, -37, -30][i % 6],
        x = cx + r.s() * r() * 9,
        z = cz + r.s() * r() * 6,
        h = F.ground(x, z) - F.base(x, z);
      if (h < -0.15 || F.sB.at(x, z) < 1) continue;
      A.push([x, F.ground(x, z) - 0.02, z]);
    }
    const m = new T.InstancedMesh(pg, gm, A.length);
    A.forEach((q, i) => {
      o.position.set(...q);
      o.rotation.set(r.s() * 0.2, r() * 6.28, r.s() * 0.2);
      o.scale.setScalar(r.r(0.7, 1.2));
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, col.setRGB(1, 1, 1));
    });
    m.computeBoundingSphere();
    S.add(m);
    poppy.push(m);
  }
}
export const grass = [];
// clods and stones thrown up by the shells. they sit where the ground is, and are blown away with it
export const clod = [];
export function clods(S, im) {
  const r = rng(512);
  const shape = (d, sd) => {
    const g0 = new T.IcosahedronGeometry(1, d),
      p0 = g0.attributes.position,
      key = new Map(),
      p = [],
      ix = [];
    for (let i = 0; i < p0.count; i++) {
      const v = [p0.getX(i), p0.getY(i), p0.getZ(i)],
        k = v.map(q => q.toFixed(3)).join();
      let id = key.get(k);
      if (id === undefined) {
        id = p.length / 3;
        key.set(k, id);
        const n = 0.62 + 0.75 * noise(v[0] * 1.7 + sd, v[1] * 1.7 + v[2] * 1.3 + sd) + 0.25 * (noise(v[0] * 4 + sd * 2, v[2] * 4 + v[1] * 3) - 0.5);
        p.push(v[0] * n, v[1] * n * 0.72, v[2] * n);
      }
      ix.push(id);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    const u = [],
      l = [];
    for (let i = 0; i < p.length; i += 3) {
      u.push(p[i] * 0.16 + p[i + 1] * 0.09 + sd, p[i + 2] * 0.16 + p[i + 1] * 0.07);
      l.push(L.soil, clamp(0.62 + p[i + 1] * 0.55, 0.3, 1), 0.3);
    }
    g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
    g.setAttribute('lay', new T.Float32BufferAttribute(l, 3));
    return g;
  };
  const hi = [1, 2].map(k => shape(1, k * 3.7)),
    lo = [1, 2].map(k => shape(0, k * 3.7)),
    by = {};
  const add = (x, y, z, s, k, l = 1) => {
    const c = Math.floor(x / 12) + ',' + Math.floor(z / 12) + ',' + k;
    (by[c] = by[c] || []).push([x, y, z, s, l]);
  };
  // out in the open only the near ones are drawn, and the small ones only from close by. lumps of chalk lie where a new hole threw them
  const near = new Heap(S, hi[0], im, 7, { cast: true, stay: true, next: true }),
    far = new Heap(S, lo[0], im, 46, { min: 7, stay: true }),
    open = (x, y, z, q) => {
      const v = r.r(0.62, 1.15),
        c = r() < 0.05 + F.chalk(x, z) * 0.85 ? 1 : 0,
        rot = [r() * 6, r() * 6, r() * 6],
        sc = [q * r.r(0.8, 1.35), q * r.r(0.65, 1), q * r.r(0.8, 1.35)],
        col = [v * (1 + c * 1.9), v * (1 + c * 2.3), v * (1 + c * 3.1)];
      near.add(x, y, z, rot, ...sc, col);
      far.add(x, y, z, rot, ...sc, col, clamp(q * 520, 13, 46));
    };
  for (let i = 0; i < 19000; i++) {
    const x = r.r(-24, 52),
      z = r.r(-177, -1.4);
    if (F.sB.at(x, z) < 0.55 || F.sG.at(x, z) < 0.55) continue;
    const h = F.ground(x, z) - F.base(x, z);
    if (r() > 0.35 + ss(0.02, 0.35, h) * 0.9 + ss(-0.1, -0.5, h) * 0.35) continue;
    const s = 0.022 + 0.13 * Math.pow(r(), 3.6) + (h > 0.15 ? 0.03 * r() : 0);
    open(x, F.ground(x, z) - s * 0.18, z, s);
  }
  for (const c of F.craters) {
    if (c.r < 1.2 || c.old == 1 || c.z > -2 || c.z < -178 || c.x < -24 || c.x > 52) continue;
    const n = Math.round(c.r * 9);
    for (let i = 0; i < n; i++) {
      const a = r() * TAU,
        d = c.r * r.r(0.78, 1.5),
        x = c.x + Math.cos(a) * d,
        z = c.z + Math.sin(a) * d;
      if (F.sB.at(x, z) < 0.6 || F.sG.at(x, z) < 0.6) continue;
      const s = 0.035 + 0.2 * Math.pow(r(), 2.6) * Math.min(1, c.r / 2.4);
      open(x, F.ground(x, z) - s * 0.22, z, s);
    }
  }
  near.done();
  far.done();
  for (const [g, S1, fl, N] of [
    [F.sB, F.segB, F.floorB, 2600],
    [F.sG, F.segG, F.floorG, 1500],
  ])
    for (let i = 0; i < N; i++) {
      const q = S1[Math.floor(r() * S1.length)],
        t = r(),
        x = lerp(q.ax, q.bx, t) + r.s() * q.w,
        z = lerp(q.az, q.bz, t) + r.s() * q.w,
        d = g.at(x, z);
      if (d < -0.42 || d > -0.04 || x < -18 || x > 44) continue;
      const s = 0.014 + 0.055 * Math.pow(r(), 3);
      add(x, fl(x, z) + ss(-0.42, 0.05, d) * 0.17 + 0.01, z, s, i & 1);
    }
  for (const q of studs) {
    const c = (q[2] < -100 ? 'G' : 'B') + (Math.abs(q[2]) < 5 ? 1 : 0) + ',,0,w';
    (by[c] = by[c] || []).push(q);
  }
  const o = new T.Object3D();
  let n = 0;
  for (const c in by) {
    const A = by[c],
      k = +c.split(',')[2],
      m = new T.InstancedMesh(lo[k].clone(), im, A.length),
      t = new Float32Array(A.length * 4);
    A.forEach((b, i) => {
      o.position.set(b[0], b[1], b[2]);
      o.rotation.set(r() * 6, r() * 6, r() * 6);
      const q = b[3];
      o.scale.set(q * r.r(0.8, 1.35), q * r.r(0.65, 1), q * r.r(0.8, 1.35));
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      const v = r.r(0.62, 1.15) * b[4],
        ch = r() < 0.1 ? (c.endsWith('w') ? 1.3 : 1.75) : 1;
      t[i * 4] = v * ch;
      t[i * 4 + 1] = v * ch;
      t[i * 4 + 2] = v * ch * (ch > 1 ? 1.08 : 1);
      t[i * 4 + 3] = r();
    });
    m.geometry.setAttribute('itint', new T.InstancedBufferAttribute(t, 4));
    const h = c.endsWith('w') ? m.geometry : hi[k].clone();
    h.setAttribute('itint', m.geometry.attributes.itint);
    m.userData.hi = h;
    m.userData.wall = c.endsWith('w');
    m.userData.lo = m.geometry;
    m.receiveShadow = true;
    m.castShadow = false;
    m.computeBoundingSphere();
    n += A.length;
    S.add(m);
    clod.push(m);
  }
  return n;
}
export function nearClods(c, q) {
  for (const m of clod) {
    const s = m.boundingSphere,
      d = Math.hypot(s.center.x - c.x, s.center.z - c.z) - s.radius;
    m.visible = d < (q > 0.7 ? 46 : 26);
    const g = d < 5 && q > 0.6 ? m.userData.hi : m.userData.lo;
    if (m.geometry !== g) m.geometry = g;
    m.castShadow = d < 9 && q > 0.6 && !m.userData.wall;
  }
}
export function near(c, k = 1) {
  for (const g of grass) {
    const s = g.boundingSphere.center;
    const d = Math.hypot(s.x - c.x, s.z - c.z);
    g.visible = d < g.userData.far * (k < 1 ? 0.7 : 1);
    const q = d > 27 * k ? g.userData.lo : g.userData.hi;
    if (q && g.geometry !== q) g.geometry = q;
  }
}
const zm = new T.Matrix4(),
  zv = new T.Vector3();
export function scorch(x, z, R) {
  for (const m of clod) {
    const s = m.boundingSphere;
    if (Math.hypot(s.center.x - x, s.center.z - z) > s.radius + R * 2) continue;
    const a = m.instanceMatrix.array;
    let h = false;
    for (let i = 0; i < m.count; i++) {
      const k = i * 16,
        d = Math.hypot(a[k + 12] - x, a[k + 14] - z);
      if (d < R * 2) {
        if (F.sB.at(a[k + 12], a[k + 14]) < 0.3 || F.sG.at(a[k + 12], a[k + 14]) < 0.3) continue;
        a[k + 13] = F.ground(a[k + 12], a[k + 14]) - 0.012;
        h = true;
      }
    }
    if (h) m.instanceMatrix.needsUpdate = true;
  }
  for (const g of [...grass, ...poppy]) {
    const s = g.boundingSphere;
    if (Math.hypot(s.center.x - x, s.center.z - z) > s.radius + R) continue;
    const a = g.instanceMatrix.array;
    let h = false;
    for (let i = 0; i < g.count; i++) {
      const k = i * 16,
        dx = a[k + 12] - x,
        dz = a[k + 14] - z,
        d = Math.hypot(dx, dz);
      if (d < R * 1.75) {
        if (d < R * 1.1 || a[k + 5] == 0) {
          if (a[k + 5] != 0) {
            a[k] = a[k + 1] = a[k + 2] = a[k + 4] = a[k + 5] = a[k + 6] = a[k + 8] = a[k + 9] = a[k + 10] = 0;
            h = true;
          }
        } else {
          a[k + 13] = F.ground(a[k + 12], a[k + 14]) - 0.02;
          h = true;
        }
      }
    }
    if (h) g.instanceMatrix.needsUpdate = true;
  }
}
export const poppy = [];
