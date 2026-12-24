/* The ground, the sky and the light. World y grows upward in metres; 0 is flat ground. */
const THEMES = {
  /* colours are what you would see at noon; `amb` then darkens the whole picture */
  night14: { amb: [.37, .44, .62], sky: ['#3a4766', '#56657f', '#8a94a4'], cloud: ['#93a0b4', .55], moon: [.74, .2, .62], stars: 1, far: '#7b8698', near: '#4c4f57', fog: '#8c9aae', fogA: .5, ground: ['#6f6353', '#4a4037', '#211c1a'], crust: ['#4a4138', '#a59b8b'], water: ['#8392a4', '#39424f'], rim: { c: '#b4ccf4', a: .72, x: .55, y: -.8 }, frost: .8, tuft: 'frost', trees: 1, vig: .62, wind: .3 },
  dawn14: { amb: [1, .97, .95], sky: ['#86a3c2', '#c5cdd2', '#f3dcb8'], cloud: ['#fff3e2', .75], sun: [.8, .47, '#ffe3b0'], far: '#b9c2c9', near: '#85827e', fog: '#eee6da', fogA: .75, ground: ['#81735f', '#55493d', '#27211d'], crust: ['#8d8576', '#f1f3ef'], water: ['#dfe6e6', '#8b9aa3'], rim: { c: '#ffe9c4', a: .32, x: .8, y: -.5 }, frost: 1, tuft: 'frost', trees: 1, vig: .22, wind: .12 },
  gas15: { amb: [1, .95, .84], sky: ['#6d8ba0', '#b9b996', '#f0c987'], cloud: ['#ffe7bd', .6], sun: [.16, .5, '#ffd591'], far: '#a9a98c', near: '#6d6750', fog: '#dcc795', fogA: .5, ground: ['#7a6547', '#523f2d', '#241b16'], crust: ['#5f4d37', '#b79d6d'], water: ['#c9b987', '#6a6a55'], rim: { c: '#ffe0a0', a: .34, x: -.8, y: -.5 }, tuft: 'green', grass: .55, trees: 1, vig: .25, wind: .35 },
  day16: { amb: [1, 1, .98], sky: ['#4f8cc6', '#9cc3dc', '#e9ecd6'], cloud: ['#ffffff', .8], sun: [.84, .16, '#fff6cf'], far: '#a7b7a4', near: '#75845b', fog: '#e8ead2', fogA: .45, ground: ['#97876a', '#8f8772', '#3a342b'], crust: ['#7d7355', '#d8cfb0'], water: ['#b9c9c9', '#6d7b78'], rim: { c: '#fff4cf', a: .26, x: .6, y: -.75 }, tuft: 'green', grass: 1, poppy: .5, chalk: 1, trees: .45, vig: .16, wind: .2 },
  dusk16: { amb: [.86, .7, .68], sky: ['#4a4f77', '#a36f78', '#f0a565'], cloud: ['#ffb98a', .75], sun: [.14, .53, '#ff9d55'], far: '#8b7880', near: '#5c4d47', fog: '#d89a7c', fogA: .5, ground: ['#8d7a62', '#7d7364', '#2f2824'], crust: ['#6d5d4b', '#d6bd9a'], water: ['#e0a27c', '#6d5a5f'], rim: { c: '#ffbf85', a: .42, x: -.85, y: -.4 }, tuft: 'dry', grass: .4, poppy: .3, chalk: 1, trees: .7, vig: .35, wind: .15 },
  mud17: { amb: [.50, .53, .60], sky: ['#434b57', '#5c6470', '#828789'], cloud: ['#aab0b5', .7], far: '#757b82', near: '#4d4a46', fog: '#8b9096', fogA: .75, ground: ['#5e5140', '#40372e', '#1c1816'], crust: ['#3f372d', '#8f8472'], water: ['#8b949a', '#33383b'], rim: { c: '#c0d0e4', a: .6, x: .3, y: -.95 }, trees: 1.7, vig: .55, wind: .6, rain: 1, wet: 1 },
  mist18: { amb: [.93, .95, .97], sky: ['#97a3ad', '#bdc3c5', '#dcdad2'], cloud: ['#eef0ee', .8], sun: [.78, .4, '#f7f0dd'], far: '#c2c7c8', near: '#98988f', fog: '#e2e3de', fogA: 1.1, ground: ['#7a6b50', '#524535', '#241e19'], crust: ['#5d553f', '#a99f7b'], water: ['#ccd3d3', '#7f8a8c'], rim: { c: '#ffffff', a: .2, x: .4, y: -.8 }, tuft: 'dry', grass: .9, trees: 0, farm: 1, vig: .24, wind: .15 },
  patrol: { amb: [.34, .40, .54], sky: ['#38435c', '#525d72', '#7e8593'], cloud: ['#8b95a6', .6], moon: [.26, .17, .6], stars: 1, far: '#717a89', near: '#494a4e', fog: '#838d9c', fogA: .55, ground: ['#695a48', '#463b31', '#1e1916'], crust: ['#433a30', '#9c907d'], water: ['#7d8a99', '#333a44'], rim: { c: '#b0c8f0', a: .68, x: -.5, y: -.8 }, trees: 1.2, vig: .62, wind: .35 }
};

const Cam = { x: 0, y: 0, ax: .36, gy: 0, sx: 0, sy: 0, shake: 0 };
const X = x => (x - Cam.x) * V.S + V.W * Cam.ax + Cam.sx;
const Y = y => Cam.gy - (y - Cam.y) * V.S + Cam.sy;
const camL = () => Cam.x - V.W * Cam.ax / V.S, camR = () => Cam.x + V.W * (1 - Cam.ax) / V.S;

class Land {
  constructor(x0, x1, seed, o = {}) {
    this.dx = .2; this.x0 = x0; this.x1 = x1; this.n = Math.ceil((x1 - x0) / this.dx) + 2; this.h = new Float32Array(this.n); this.seed = seed;
    const a = Noise1(seed), b = Noise1(seed + 5), c = Noise1(seed + 9), k = o.rough == null ? 1 : o.rough;
    for (let i = 0; i < this.n; i++) { const x = x0 + i * this.dx; this.h[i] = (a(x / 13) * .42 + b(x / 3.4) * .13 + c(x / .8) * .035) * k; }
    this.pools = []; this.cuts = [];
  }
  i(x) { return clamp((x - this.x0) / this.dx, 0, this.n - 2); }
  at(x) { const q = this.i(x), i = q | 0; return this.h[i] + (this.h[i + 1] - this.h[i]) * (q - i); }
  slope(x, w = .5) { return Math.atan2(this.at(x + w) - this.at(x - w), w * 2); }
  each(a, b, f) { const i0 = Math.max(0, Math.floor((a - this.x0) / this.dx)), i1 = Math.min(this.n - 1, Math.ceil((b - this.x0) / this.dx)); for (let i = i0; i <= i1; i++) this.h[i] = f(this.x0 + i * this.dx, this.h[i]); }
  flat(a, b, y = 0, e = 2) { this.each(a - e, b + e, (x, h) => lerp(y, h, x < a ? sstep(a, a - e, x) : x > b ? sstep(b, b + e, x) : 0)); }
  crater(x, r, d, rim) {
    const base = this.at(x), rm = rim == null ? d * .26 : rim;
    this.each(x - r * 1.9, x + r * 1.9, (px, h) => { const u = Math.abs(px - x) / r; if (u < 1) { const t = base * (1 - u * u) + h * u * u + rm * u * u - d * (1 - u * u); return Math.min(h + rm * u * u, t); } const v = (u - 1) / .9; return h + rm * (1 - v) * (1 - v) * (v < 1 ? 1 : 0); });
    this.fixPools();
  }
  pool(x, fill = .6) { const p = { x, fill }; this.pools.push(p); this.fixPool(p); return p; }
  fixPools() { this.pools.forEach(p => this.fixPool(p)); }
  fixPool(p) {   // find the bottom, then fill to part of the lower rim
    let i = Math.round(this.i(p.x)); for (let k = 0; k < 30; k++) { if (this.h[i + 1] < this.h[i]) i++; else if (this.h[i - 1] < this.h[i]) i--; else break; }
    let l = i, r = i, hl = this.h[i], hr = this.h[i]; while (l > 0 && i - l < 40 && this.h[l - 1] >= hl - .03) { l--; hl = Math.max(hl, this.h[l]); } while (r < this.n - 1 && r - i < 40 && this.h[r + 1] >= hr - .03) { r++; hr = Math.max(hr, this.h[r]); }
    p.lo = this.h[i]; p.level = p.lo + (Math.min(hl, hr) - p.lo) * p.fill; l = r = i; while (l > 0 && this.h[l] < p.level) l--; while (r < this.n - 1 && this.h[r] < p.level) r++; p.a = this.x0 + l * this.dx; p.b = this.x0 + r * this.dx;
  }
  waterAt(x) { for (const p of this.pools) if (x > p.a && x < p.b) { const d = p.level - this.at(x); if (d > .02) return d; } return 0; }
  /* how high above x you must be before someone at gx,gy can see you */
  hide(x, gx, gy) { let best = -9; const s = gx > x ? 1 : -1; for (let q = x + s * .3; s > 0 ? q < gx - 1 : q > gx + 1; q += s * (Math.abs(q - x) > 14 ? 1.2 : .3)) { const y = gy + (this.at(q) - gy) * (gx - x) / (gx - q); if (y > best) best = y; } return best; }
}

/* ---------- distance: sky, clouds, ridges and ruins ---------- */
class Backdrop {
  constructor(T, seed) { this.T = T; this.seed = seed; this.ver = -1; this.flash = []; this.ft = 1; this.t = 0; }
  build() {
    this.ver = V.ver; const T = this.T, W = V.W, H = V.H, S = V.S;
    const tint = (src, col) => { const c = newCanvas(src.width, src.height), g = c.getContext('2d'); g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return c; };
    this.cl = tint(Tex.cloud, T.cloud[0]);
    const hz = Cam.gy - 1.7 * S; this.hz = hz; this.sky = newCanvas(W, H); const g = this.sky.getContext('2d'), q = g.createLinearGradient(0, 0, 0, hz); q.addColorStop(0, T.sky[0]); q.addColorStop(.58, T.sky[1]); q.addColorStop(1, T.sky[2]); g.fillStyle = q; g.fillRect(0, 0, W, H);
    if (T.stars) { const r = RNG(this.seed); for (let i = 0; i < 130; i++) { const y = r() * r() * hz * .9; g.fillStyle = `rgba(255,255,255,${r.r(.3, 1)})`; const s = r.r(.6, 1.5) * V.res; g.fillRect(r() * W, y, s, s); } }
    this.lay = []; const defs = T.farm ? [[.05, .1, .9, 0], [.13, .26, .8, 1], [.3, .5, .7, 2], [.56, .78, .55, 3]] : [[.05, .12, .9, 0], [.14, .3, .8, 1], [.3, .52, .65, 2], [.55, .8, .5, 3]];
    defs.forEach(([p, z, , kind], n) => this.lay.push(this.layer(p, z, kind, n)));
    this.vig = newCanvas(64, 64); { const v = this.vig.getContext('2d'), a = v.createRadialGradient(32, 30, 12, 32, 32, 46); a.addColorStop(0, 'rgba(0,0,0,0)'); a.addColorStop(1, `rgba(4,4,8,${T.vig})`); v.fillStyle = a; v.fillRect(0, 0, 64, 64); }
  }
  layer(p, z, kind, n) {
    const T = this.T, S = V.S, TW = Math.round(Math.max(V.W * 1.2, 30 * S * (.6 + z))), up = 5.5 * S * (.35 + z), dn = 3.2 * S, c = newCanvas(TW, up + dn), g = c.getContext('2d'), r = RNG(this.seed * 7 + n * 131), k = S * z;
    const col = mix(T.far, T.near, sstep(0, 1, z)), base = up; g.translate(0, base);
    const N = 9 + n * 5, no = Array.from({ length: N }, () => r()), N2 = N * 5, n2 = Array.from({ length: N2 }, () => r());
    const f = x => { const u = ((x / TW) % 1 + 1) % 1; const s = (a, q) => { const v = u * q, i = v | 0, t = v - i, w = t * t * (3 - 2 * t); return lerp(a[i % q], a[(i + 1) % q], w); }; return -(s(no, N) * .85 + s(n2, N2) * .16) * k * (kind === 0 ? 1.3 : .75); };
    const wrap = (x, fn) => { for (const o of [-TW, 0, TW]) { if (x + o > -9 * k && x + o < TW + 9 * k) { g.save(); g.translate(x + o, f(x)); g.scale(k, k); fn(); g.restore(); } } };
    const dark = mix(T.far, T.near, clamp(z + .12, 0, 1)), TT = [mix(dimHex(T.near, .72), T.far, 1 - z), col, mix(T.near, T.far, .2 + (1 - z) * .8)];
    if (T.farm) {
      if (kind === 1) { wrap(TW * .3, () => { g.fillStyle = dark; g.fillRect(-.9, -4.6, 1.8, 4.8); g.beginPath(); g.moveTo(-1.1, -4.5); g.lineTo(0, -8.6); g.lineTo(1.1, -4.5); g.fill(); g.fillRect(-3.8, -2.6, 3.4, 2.8); }); for (let i = 0; i < 5; i++) { const s = r.r(.75, 1.15); wrap(TW * (.36 + i * .07), () => { g.scale(s, s); g.fillStyle = dark; g.fillRect(-2, -2, 4, 2.4); g.beginPath(); g.moveTo(-2.3, -1.9); g.lineTo(-1.2, -3.5); g.lineTo(1.2, -3.5); g.lineTo(2.3, -1.9); g.fill(); }); } }
      if (kind >= 1) for (let i = 0; i < 7 + n * 2; i++) { const sd = r.i(1, 999), h = r.r(3, 5.2); wrap(r() * TW, () => { const q = RNG(sd); const go = (x, y, a, l, w) => { const ex = x + Math.sin(a) * l, ey = y - Math.cos(a) * l; g.strokeStyle = dark; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke(); if (w < .05) return; for (let j = 0; j < 3; j++) go(ex, ey, a + q.r(-.7, .7), l * q.r(.6, .8), w * .55); }; go(0, .2, q.r(-.08, .08), h * .32, .22); }); }
    } else {
      if (kind === 1 && T.trees >= .4) { wrap(TW * .22, () => { poly(g, [[-1.5, .3], [-1.5, -4.2], [-1.1, -5.6], [-.7, -4.4], [-.2, -6.8], [.3, -4.9], [.7, -5.4], [1.0, -3.0], [1.5, -2.4], [1.5, .3]], dark); g.fillStyle = mix(T.sky[2], T.far, .4); g.fillRect(-.6, -3.6, .5, 1.1); poly(g, [[1.4, .3], [1.6, -2.0], [2.8, -1.5], [3.3, -2.1], [4.3, -.9], [4.6, .3]], dark); poly(g, [[-4.8, .3], [-4.5, -1.3], [-3.4, -2.1], [-2.7, -1.2], [-1.4, -1.8], [-1.4, .3]], dark); }); }
      const nt = Math.round((3 + n * 2.6) * T.trees); for (let i = 0; i < nt; i++) { const sd = r.i(1, 9999), h = r.r(1.8, 4.6) * (kind === 3 ? 1 : 1.15); wrap(r() * TW, () => paintTree(g, RNG(sd), h, TT)); }
      if (T.grass > .8 && kind >= 1) for (let i = 0; i < 10; i++) { const s = r.r(.6, 1.3); wrap(r() * TW, () => { g.fillStyle = mix(T.near, T.far, .3); for (let q = 0; q < 7; q++) { g.beginPath(); g.ellipse((q - 3) * .5 * s, -.5 * s - (q % 3) * .22, .6 * s, .62 * s, 0, 0, TAU); g.fill(); } }); }
      if (kind >= 2) for (let i = 0; i < 9 * (T.trees ? 1 : .4); i++) { const x = r() * TW, h = r.r(.7, 1.2), a = r.r(-.2, .2), x2 = x + r.r(1.4, 2.4) * k; wrap(x, () => { g.strokeStyle = TT[0]; g.lineWidth = .07; g.beginPath(); g.moveTo(0, .1); g.lineTo(a, -h); g.stroke(); g.lineWidth = .016; for (let q = 0; q < 3; q++) { g.beginPath(); g.moveTo(a * .8, -h * (.9 - q * .3)); g.quadraticCurveTo((x2 - x) / k / 2, -h * (.5 - q * .2), (x2 - x) / k, -h * (.85 - q * .3) + (f(x2) - f(x)) / k); g.stroke(); } }); }
    }
    { const q = g.createLinearGradient(0, -k * 1.1, 0, dn); q.addColorStop(0, col); q.addColorStop(1, mix(T.near, T.ground[1], .4 + z * .4)); g.fillStyle = q; g.beginPath(); g.moveTo(0, dn); for (let x = 0; x <= TW; x += 3) g.lineTo(x, f(x) + (r() - .5) * .03 * k); g.lineTo(TW, dn); g.fill(); }
    if (kind >= 1) { g.save(); for (let i = 0; i < 26; i++) { const x = r() * TW, y = f(x) + r.r(.12, 1.4) * k, w = r.r(.4, 1.5) * k; g.fillStyle = rgba(T.ground[2], .3); g.beginPath(); g.ellipse(x, y, w, w * .17, 0, 0, TAU); g.fill(); g.fillStyle = rgba(T.crust[1], .16); g.beginPath(); g.ellipse(x, y - w * .12, w * 1.05, w * .1, 0, 0, TAU); g.fill(); } g.restore(); }
    { const a = T.fogA * lerp(.62, .22, z), q = g.createLinearGradient(0, -k * 2.4, 0, k * 1.6); q.addColorStop(0, rgba(T.fog, 0)); q.addColorStop(.62, rgba(T.fog, clamp(a, 0, .95))); q.addColorStop(1, rgba(T.fog, clamp(a * .75, 0, .9))); g.globalCompositeOperation = 'source-atop'; g.fillStyle = q; g.fillRect(0, -k * 2.4, TW, k * 2.4 + dn); g.globalCompositeOperation = 'source-over'; }
    return { c, p, z, TW, up };
  }
  update(dt, guns) { this.t += dt; if (guns > 0 && (this.ft -= dt) < 0) { this.ft = lerp(3.2, .16, guns) * (.3 + Math.random() * 1.3); this.flash.push({ x: Math.random(), t: 0, d: .16 + Math.random() * .2, s: .5 + Math.random() }); } for (const f of this.flash) f.t += dt; if (this.flash.length) this.flash = this.flash.filter(f => f.t < f.d * 3); }
  draw(c) {
    if (this.ver !== V.ver) this.build();
    const T = this.T, W = V.W, H = V.H; const oy = (Cam.y * V.S) * .25 + Cam.sy * .3; c.drawImage(this.sky, 0, 0);
    if (T.sun) { const x = W * T.sun[0], y = this.hz * T.sun[1] * 1.6; glow(c, T.sun[2], x, y, H * .42, .85); glow(c, '#ffffff', x, y, H * .06, .95); }
    const cw = Math.round(Math.max(W * 1.5, H * 1.4)), ch = this.hz * .8, sh = Math.round(((this.t * 5 * V.res * (T.wind + .2) + Cam.x * V.S * .02) % cw + cw) % cw); c.globalAlpha = T.cloud[1]; for (const o of [-sh, cw - sh]) if (o < W && o + cw > 0) c.drawImage(this.cl, o, this.hz * .04, cw, ch); c.globalAlpha = 1;
    for (const f of this.flash) { const a = f.t < .05 ? 1 : Math.max(0, 1 - (f.t - .05) / f.d) * (Math.sin(f.t * 60) * .25 + .75); c.save(); c.globalCompositeOperation = 'lighter'; c.translate(f.x * W, this.hz); c.scale(1.6, .75); glow(c, '#ffb469', 0, 0, H * .23 * f.s, a * (T.amb[0] > .7 ? .3 : .85)); c.restore(); }
    for (const l of this.lay) { const sx = ((Cam.x * V.S * l.p) % l.TW + l.TW) % l.TW, y = lerp(this.hz, Cam.gy, l.z * .74) - l.up + oy * l.z * 2 + Cam.sy * l.z; for (let x = -sx; x < W; x += l.TW) c.drawImage(l.c, Math.round(x), Math.round(y)); }
  }
}
function dimHex(h, f) { const c = hex(h); return '#' + c.map(v => clamp(Math.round(v * f), 0, 255).toString(16).padStart(2, '0')).join(''); }

/* ---------- the light: one small dark sheet laid over the picture ---------- */
const Light = {
  cv: null, k: 7,
  begin() { const w = Math.ceil(V.W / this.k) + 1, h = Math.ceil(V.H / this.k) + 1; if (!this.cv || this.cv.width !== w || this.cv.height !== h) { this.cv = newCanvas(w, h); this.c = this.cv.getContext('2d'); } const c = this.c; c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.setTransform(1 / this.k, 0, 0, 1 / this.k, 0, 0); },
  add(x, y, r, col, a) { const c = this.c; c.globalCompositeOperation = 'lighter'; while (a > 0) { glow2(c, col, x, y, r, Math.min(1, a)); a -= 1; } },
  dark(pts, a) { const c = this.c; c.globalCompositeOperation = 'source-over'; c.fillStyle = `rgba(0,0,0,${a})`; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fill(); },
  end(amb, main) { const c = this.c; c.globalCompositeOperation = 'lighter'; c.fillStyle = rgb(amb.map(v => clamp(v * 255, 0, 255))); c.fillRect(0, 0, V.W + 9, V.H + 9); main.save(); main.setTransform(1, 0, 0, 1, 0, 0); main.globalCompositeOperation = 'multiply'; main.imageSmoothingEnabled = true; main.imageSmoothingQuality = 'high'; main.drawImage(this.cv, 0, 0, this.cv.width * this.k, this.cv.height * this.k); main.restore(); }
};
const wide = {};
function glow2(c, col, x, y, r, a) { let g = wide[col]; if (!g) { const n = 128; g = newCanvas(n, n); const q = g.getContext('2d'), v = hex(col), e = q.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 10; i++) { const u = i / 10; e.addColorStop(u, rgb(v, Math.pow(1 - u, 1.7) * (1 - .25 * u))); } q.fillStyle = e; q.fillRect(0, 0, n, n); wide[col] = g; } c.globalAlpha = a; c.drawImage(g, x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; }
