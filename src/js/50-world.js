/* One stretch of the front: ground, men, weather, shells, flares and the picture of all of it. */
const hash1 = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

class World {
  constructor(o) {
    Tex.make();
    this.setTheme(o.theme, o.seed || 1); this.land = o.land; this.men = []; this.props = []; this.fx = []; this.flares = []; this.shells = []; this.tr = []; this.lights = []; this.lamps = []; this.zones = []; this.items = [];
    this.guns = o.guns || 0; this.rainAmt = this.T.rain || 0; this.onBoom = null; this.t = 0; this.fogs = []; this.vx = 0; this.under = [];
    const r = RNG((o.seed || 1) + 17); for (let i = 0; i < 9; i++) this.fogs.push({ u: r(), y: r.r(-.1, 1.5), s: r.r(4, 9), v: r.r(.1, .5), k: i % 3, a: r.r(.35, 1) });
  }
  setTheme(name, seed) { this.theme = name; this.T = THEMES[name]; this.back = new Backdrop(this.T, seed || this.back && this.back.seed || 1); this.ramp = null; this.amb = this.T.amb.slice(); }
  prop(k, x, o) { const p = Object.assign({ k, x, z: -1 }, o); this.props.push(p); return p; }
  item(o) { this.items.push(o); return o; }
  litter(a, b, seed, dens = 1) {
    const T = this.T, r = RNG(seed), n = Math.round((b - a) * dens);
    for (let i = 0; i < n * (T.frost ? 1.1 : T.grass ? 2.4 : .3); i++) this.prop(`tuft:${r.i(1, 7)}:${T.tuft || 'dry'}`, r.r(a, b), { flip: r.chance(.5), s: r.r(.7, 1.15), dy: -.03, soft: 1, z: r.chance(.72) ? -1 : 1 });
    if (T.poppy) for (let i = 0; i < n * T.poppy; i++) this.prop(`poppy:${r.i(1, 6)}`, r.r(a, b), { flip: r.chance(.5), soft: 1, z: r.chance(.6) ? -1 : 1, dy: -.03 });
    for (let i = 0; i < n * .5; i++) this.prop(`${T.chalk ? 'chalk' : 'clod'}:${r.i(1, 8)}`, r.r(a, b), { flip: r.chance(.5), soft: 1, z: r.chance(.8) ? -1 : 1, dy: -.03 });
    for (let i = 0; i < n * .16; i++) this.prop(`rock:${r.i(1, 9)}`, r.r(a, b), { soft: 1, dy: -.04 });
    for (let i = 0; i < n * .06; i++) this.prop(r.pick(['tin:1', 'tin:2', 'shell:s', 'stake:3', 'stake:5']), r.r(a, b), { flip: r.chance(.5), soft: 1 });
  }
  add(m) { m.y = m.y || this.land.at(m.x); this.men.push(m); if (!m.p) animate(m, 1); return m; }

  /* ---------- small bits flying about ---------- */
  bit(o) { if (this.fx.length < 460) this.fx.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, t: 0, life: 1, s: .1, g: 0, dr: 0, k: 'dust', rot: Math.random() * TAU, vr: 0, a: 1, gr: 0, n: Math.random() * 3 | 0 }, o)); }
  spurt(x, y, n = 1) { for (let i = 0; i < 3 * n; i++) this.bit({ k: 'clod', x: x + (Math.random() - .5) * .1, y, vx: (Math.random() - .6) * 1.8, vy: 1.6 + Math.random() * 3, g: 10, life: .7, s: .018 + Math.random() * .035 }); this.bit({ k: 'puff', c: this.T.chalk ? '#b8ab8c' : '#6c5a46', x, y: y + .1, vx: -.2, vy: .9, life: .5, s: .16, gr: .8, a: .7 }); }
  muzzle(x, y) { this.lights.push({ x, y, r: 6, c: '#ffd596', a: .9, t: 0, life: .05 }); }
  tracer(x1, y1, x2, y2) { this.tr.push({ x1, y1, x2, y2, t: 0, life: .09 + Math.random() * .03 }); }
  splash(x, y, n = 8) { for (let i = 0; i < n; i++) this.bit({ k: 'drop', x: x + (Math.random() - .5) * .3, y, vx: (Math.random() - .5) * 2.4, vy: 1 + Math.random() * 2.6, g: 9, life: .6, s: .02 + Math.random() * .02 }); }
  flare(x, o = {}) { const f = { x, y: 1.5, fx: x + (o.from == null ? 26 : o.from), tx: x, ty: o.h || Math.min(12.5, (Cam.gy / V.S) * .9 + 1), t: 0, st: 0, i: 0, life: o.life || 8, sm: 0, drift: o.drift == null ? -.35 : o.drift }; this.flares.push(f); Snd.pop(); return f; }
  shell(x, o = {}) { const s = { x, t: 0, dur: o.dur || 1.35, size: o.size || 1, warn: o.warn !== false }; this.shells.push(s); const d = Math.abs(x - Cam.x); if (d < 32) Snd.whine(s.dur, clamp((x - Cam.x) / 14, -1, 1), clamp(1.2 - d / 28, .15, 1)); return s; }
  boom(x, size = 1) {
    const L = this.land, y = L.at(x), wet = L.waterAt(x) > .05, d = Math.abs(x - Cam.x), ck = this.T.chalk;
    Snd.boom(clamp(d / 34, 0, 1), clamp((x - Cam.x) / 16, -1, 1)); if (!Opt.calm) Cam.shake = Math.min(1.1, Cam.shake + clamp(1 - d / 26, 0, 1) * .85 * size);
    this.lights.push({ x, y: y + 1, r: 20 * size, c: '#ffb866', a: Opt.calm ? .5 : 1.5, t: 0, life: .34 });
    const near = d < 40 ? 1 : .3;
    for (let i = 0; i < 26 * near * size; i++) { const a = (Math.random() - .5) * 1.5, v = 5 + Math.random() * 10; this.bit({ k: 'clod', x: x + (Math.random() - .5), y: y + .2, vx: Math.sin(a) * v, vy: Math.cos(a) * v, g: 11, life: 2.2, s: .04 + Math.random() * .12, vr: (Math.random() - .5) * 12, ck: ck && Math.random() < .5 }); }
    const fan = (len, c, life, bk, sd) => this.bit({ k: 'fan', x, y: y - .12, life, len: len * size, c, n: sd + Math.random() * 90 | 0, bk });
    fan(5.2, ck ? '#8a7d64' : '#2f261f', .95, 1, 0); fan(3.7, ck ? '#b3a688' : '#46382c', .8, 1, 200); fan(2.0, ck ? '#d3c9ae' : '#5d4b3a', .6, 0, 400);
    for (let i = 0; i < 6 * near; i++) { const a = (Math.random() - .5) * 1.1, v = 2.6 + Math.random() * 6; this.bit({ k: 'bill', c: i < 4 ? (ck ? '#a0937a' : '#4d433b') : '#7f7a71', x: x + (Math.random() - .5) * 1.1, y: y + .5 + Math.random() * 1.1, vx: Math.sin(a) * v, vy: Math.cos(a) * v, life: .9 + Math.random() * .9, s: .5 + Math.random() * .5 * size, gr: 1, dr: 2.6, a: .8, vr: (Math.random() - .5) * .7, bk: 1 }); }
    for (let i = 0; i < 6 * near; i++) this.bit({ k: 'puff', c: ck ? '#a99c80' : '#574c43', x: x + (Math.random() - .5) * 1.6, y: y + .4 + Math.random() * 1.6, vx: (Math.random() - .5) * 2.4, vy: 1 + Math.random() * 2.6, life: 1.2 + Math.random() * 1.2, s: .7 + Math.random() * .6, gr: 1.1, dr: 2.2, a: .55, bk: i !== 3 });
    for (let i = 0; i < 12 * near; i++) { const a = Math.random() * PI - PI / 2, v = 5 + Math.random() * 12; this.bit({ k: 'spark', x, y: y + .4, vx: Math.sin(a) * v, vy: Math.cos(a) * v, g: 9, life: .4 + Math.random() * .5, s: .03 + Math.random() * .03 }); }
    if (wet) this.splash(x, y + .4, 26);
    L.crater(x, 1.5 * size + Math.random() * .7, .75 * size + Math.random() * .25);
    this.props = this.props.filter(p => !(p.soft && Math.abs(p.x - x) < 1.9 * size));
    if (this.onBoom) this.onBoom(x, size);
  }
  litAt(x, y) { let best = 0; for (const f of this.flares) { if (f.st !== 1) continue; const d = Math.hypot(f.x - x, f.y - y), a = f.i * sstep(27, 9, d); if (a > best && this.clear(f.x, f.y, x, y + .22)) best = a; } return best; }
  clear(x1, y1, x2, y2) { const n = Math.ceil(Math.abs(x2 - x1) / .3); for (let i = 1; i < n; i++) { const t = i / n; if (this.land.at(lerp(x1, x2, t)) > lerp(y1, y2, t) + .02) return false; } return true; }

  update(dt) {
    this.t += dt; this.back.update(dt, this.guns); Cam.shake = damp(Cam.shake, 0, 3.6, dt); { const q = Cam.shake * Cam.shake * .32 * V.S; Cam.sx = (Math.random() * 2 - 1) * q; Cam.sy = (Math.random() * 2 - 1) * q; }
    for (const f of this.flares) {
      f.t += dt;
      if (f.st === 0) { const u = clamp(f.t / .95, 0, 1); f.x = lerp(f.fx, f.tx, u); f.y = 1.5 + (f.ty - 1.5) * Math.sin(u * PI / 2); f.i = 0; if (Math.random() < .5) this.bit({ k: 'spark', x: f.x, y: f.y, vx: 0, vy: -.5, life: .35, s: .03 }); if (u >= 1) { f.st = 1; f.t = 0; } }
      else { const u = f.t / f.life; f.y -= dt * 1.0; f.x += f.drift * dt; f.i = sstep(0, .12, f.t) * (1 - sstep(.84, 1, u)) * (Opt.calm ? 1 : .93 + .07 * Math.sin(f.t * 47) * Math.sin(f.t * 31)); f.sm -= dt; if (f.sm < 0) { f.sm = .1; this.bit({ k: 'puff', c: '#c9ccc8', x: f.x, y: f.y + .2, vx: .2, vy: .5, life: 2.4, s: .2, gr: .5, a: .34 }); } if (Math.random() < .35) this.bit({ k: 'spark', x: f.x, y: f.y - .1, vx: (Math.random() - .5) * .8, vy: -.6, g: 2, life: .7, s: .026 }); if (u >= 1 || f.y < this.land.at(f.x)) f.dead = 1; }
    }
    this.flares = this.flares.filter(f => !f.dead);
    for (const s of this.shells) { s.t += dt; if (s.t >= s.dur) { s.dead = 1; this.boom(s.x, s.size); } } this.shells = this.shells.filter(s => !s.dead);
    for (const l of this.lights) l.t += dt; this.lights = this.lights.filter(l => l.t < l.life);
    for (const l of this.tr) l.t += dt; this.tr = this.tr.filter(l => l.t < l.life);
    const fx = this.fx; for (let i = fx.length - 1; i >= 0; i--) { const p = fx[i]; p.t += dt; if (p.t >= p.life) { fx[i] = fx[fx.length - 1]; fx.pop(); continue; } p.vy -= p.g * dt; if (p.dr) { const q = Math.exp(-p.dr * dt); p.vx *= q; p.vy *= q; p.vy += .5 * dt; } p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.s += p.gr * dt; if (p.g && p.k !== 'spark') { const y = this.land.at(p.x); if (p.y < y && p.vy < 0) { if (p.k === 'clod' && p.s > .07 && Math.random() < .5) { p.vy *= -.25; p.vx *= .4; p.y = y; } else { p.t = p.life; } } } }
    if (this.rainAmt && !Opt.calm) for (let i = 0; i < 5; i++) { const x = lerp(camL(), camR(), Math.random()); const w = this.land.waterAt(x); this.bit({ k: w ? 'ring' : 'drop', x, y: this.land.at(x) + w + .02, vx: (Math.random() - .5) * .5, vy: w ? 0 : .7 + Math.random() * .6, g: w ? 0 : 7, life: w ? .5 : .22, s: w ? .03 : .013, gr: w ? .5 : 0 }); }
  }

  /* ---------- drawing ---------- */
  rampOf() { if (this.ramp) return this.ramp; const a = [], T = this.T; for (let i = 0; i < 14; i++) a.push(mix(T.crust[0], T.crust[1], Math.pow(i / 13, 1.15))); return this.ramp = a; }
  drawGround(c) {
    const L = this.land, T = this.T, S = V.S, a = Math.max(L.x0, camL() - .4), b = Math.min(L.x1 - .3, camR() + .4), i0 = Math.max(0, Math.floor((a - L.x0) / L.dx)), i1 = Math.min(L.n - 1, Math.ceil((b - L.x0) / L.dx)), H = V.H;
    const jit = i => (hash1(i) - .5) * .05; const px = i => X(L.x0 + i * L.dx);
    this.sil = () => { c.beginPath(); c.moveTo(px(i0) - 9, H + 9); for (let i = i0; i <= i1; i++) c.lineTo(px(i), Y(L.h[i] + jit(i))); c.lineTo(px(i1) + 9, H + 9); c.closePath(); };
    const top = Y(.6), g = c.createLinearGradient(0, top, 0, top + 5.2 * S); g.addColorStop(0, T.ground[0]); g.addColorStop(.24, T.ground[1]); g.addColorStop(.95, T.ground[2]); g.addColorStop(1, T.ground[2]);
    c.save(); this.sil(); c.fillStyle = g; c.fill(); c.clip();
    if (!this.mudP) this.mudP = c.createPattern(Tex.mud, 'repeat');
    { const k = S / 92, n = Tex.mud.width * k; c.save(); const ox = ((X(0) % n) + n) % n - n, oy = ((Y(0) % n) + n) % n - n; c.translate(ox, oy); c.scale(k, k); c.fillStyle = this.mudP; c.globalAlpha = T.chalk ? .8 : .95; c.fillRect(0, 0, (V.W - ox) / k + 9, (H - oy) / k + 9); c.restore(); }
    for (const u of this.under) if (u.x > camL() - 5 && u.x < camR() + 5) u.draw(c, X(u.x), Y(u.y), S, u);
    c.restore();
    for (const q of L.cuts) blit(c, `cut:${q.kind}`, X(q.x), Y(0), q.flip ? { flip: 1 } : null);
    for (const p of L.pools) { if (p.b < camL() || p.a > camR()) continue; const y = Y(p.level), x0 = X(p.a), x1 = X(p.b), gr = c.createLinearGradient(0, y, 0, y + .9 * S); gr.addColorStop(0, T.water[0]); gr.addColorStop(.18, mix(T.water[0], T.water[1], .55)); gr.addColorStop(1, T.water[1]); c.fillStyle = gr; c.beginPath(); c.moveTo(x0, y); for (let x = p.a; x <= p.b; x += .2) c.lineTo(X(x), Y(L.at(x) - .03)); c.lineTo(x1, y); c.closePath(); c.fill(); c.strokeStyle = rgba('#ffffff', .5); c.lineWidth = Math.max(1, .018 * S); c.beginPath(); for (let i = 0; i < 5; i++) { const u = (hash1(i + p.x * 3) + this.t * .03 * (i % 2 ? 1 : -1) + 9) % 1, w = (x1 - x0) * (.05 + .12 * hash1(i + 9)); const xx = lerp(x0 + w, x1 - w, u), yy = y + (.02 + .05 * i) * S; c.moveTo(xx - w / 2, yy); c.lineTo(xx + w / 2, yy); } c.stroke(); }
    /* the lit skin of the earth */
    const ramp = this.rampOf(), nL = ramp.length, lx = T.rim.x, ly = -T.rim.y, lvl = Array.from({ length: nL }, () => []); let fl = null; for (const f of this.flares) if (f.st === 1 && (!fl || f.i > fl.i)) fl = f; if (fl) this.shadowCurve(fl, i0, i1);
    const inCut = x => L.cuts.some(q => (q.flip ? x > q.x - .1 && x < q.x + 2.2 : x > q.x - 2.2 && x < q.x + .1));
    for (let i = i0; i < i1; i++) { const x = L.x0 + i * L.dx; if (L.cuts.length && inCut(x)) continue; const dh = L.h[i + 1] - L.h[i], ln = Math.hypot(dh, L.dx), nx = -dh / ln, ny = L.dx / ln; let v = .16 + .5 * Math.max(0, nx * lx + ny * ly) + (hash1(i * 3 + 1) - .5) * .16; if (fl) { const ddx = fl.x - x, ddy = fl.y - L.h[i], d = Math.hypot(ddx, ddy); if (!(this.fs[i] > L.h[i] + .06)) v += fl.i * .85 * Math.max(0, (nx * ddx + ny * ddy) / d) * sstep(28, 6, d); } lvl[clamp(v * nL | 0, 0, nL - 1)].push(i); }
    for (let k = 0; k < nL; k++) { if (!lvl[k].length) continue; c.fillStyle = ramp[k]; c.beginPath(); for (const i of lvl[k]) { const t0 = .09 + .11 * hash1(i * 7), t1 = .09 + .11 * hash1((i + 1) * 7), xa = px(i) - .6, xb = px(i + 1) + .6; c.moveTo(xa, Y(L.h[i] + jit(i))); c.lineTo(xb, Y(L.h[i + 1] + jit(i + 1))); c.lineTo(xb, Y(L.h[i + 1] - t1)); c.lineTo(xa, Y(L.h[i] - t0)); c.closePath(); } c.fill(); }
    if (T.frost) { c.fillStyle = rgba('#f4faff', .55 * T.frost); c.beginPath(); for (let i = i0; i < i1; i++) { const x = L.x0 + i * L.dx; if (inCut(x)) continue; const k0 = sstep(.17, .05, Math.abs(L.h[i + 1] - L.h[i])), q0 = (.012 + .05 * hash1(i * 5)) * k0, q1 = (.012 + .05 * hash1(i * 5 + 5)) * k0, xa = px(i) - .5, xb = px(i + 1) + .5, ya = Y(L.h[i] + jit(i)), yb = Y(L.h[i + 1] + jit(i + 1)); c.moveTo(xa, ya - 1); c.lineTo(xb, yb - 1); c.lineTo(xb, yb + q1 * S); c.lineTo(xa, ya + q0 * S); c.closePath(); } c.fill(); }
    if (T.wet) { c.fillStyle = 'rgba(214,226,236,.5)'; c.beginPath(); for (let i = i0; i < i1; i++) if (hash1(i * 13) > .72) c.rect(px(i), Y(L.h[i] + jit(i)) + 1, L.dx * S * .8, Math.max(1, .016 * S)); c.fill(); }
  }
  shadowCurve(f, i0, i1) { const L = this.land; if (!this.fs || this.fs.length !== L.n) this.fs = new Float32Array(L.n); const q = clamp(Math.round((f.x - L.x0) / L.dx), i0, i1); for (const s of [1, -1]) { let best = -1e9; for (let i = q; s > 0 ? i <= i1 : i >= i0; i += s) { const d = Math.max(.4, Math.abs(L.x0 + i * L.dx - f.x)), sl = (L.h[i] - f.y) / d; if (sl >= best) { best = sl; this.fs[i] = L.h[i]; } else this.fs[i] = f.y + best * d; } } this.fi = [i0, i1]; }
  drawProps(c, z) { const a = camL() - 6, b = camR() + 6, sw = Math.sin(this.t * 1.3) * .04 * (this.T.wind + .3); for (const p of this.props) { if (p.z !== z || p.x < a || p.x > b || p.hide) continue; const y = Y((p.y != null ? p.y : this.land.at(p.x)) + (p.dy || 0)); const o = {}; let use = 0; if (p.flip) { o.flip = 1; use = 1; } if (p.s && p.s !== 1) { o.s = p.s; use = 1; } if (p.rot) { o.rot = p.rot; use = 1; } else if (p.soft && (p.k[0] === 't' && p.k[1] === 'u' || p.k[0] === 'p')) { o.rot = sw + Math.sin(this.t * 1.7 + p.x) * .02; use = 1; } blit(c, p.k, X(p.x), y, use ? o : null); } }
  rimFor(m) { let f = null, a = 0; for (const q of this.flares) { if (q.st !== 1) continue; const d = Math.hypot(q.x - m.x, q.y - m.y), v = q.i * sstep(28, 8, d); if (v > a) { a = v; f = q; } } for (const l of this.lights) { const d = Math.hypot(l.x - m.x, l.y - m.y); const v = (1 - l.t / l.life) * l.a * sstep(l.r, l.r * .2, d); if (v > a) { a = Math.min(1, v); f = l; } } const T = this.T.rim; if (f && a > .25) { const dx = f.x - m.x, dy = f.y - (m.y + .9), d = Math.hypot(dx, dy) || 1; return { c: f.c || '#fbfff0', a: a, x: dx / d, y: -dy / d }; } return { c: T.c, a: T.a, x: T.x, y: T.y }; }
  drawMen(c) { const a = camL() - 3, b = camR() + 3; const list = this.men.filter(m => m.x > a && m.x < b && !m.hidden).sort((p, q) => (p.z || 0) - (q.z || 0)); for (const m of list) { drawMan(c, m, X(m.x), Y(m.y), V.S, this.rimFor(m)); } }
  drawFx(c, add, bk) {
    const S = V.S;
    for (const p of this.fx) { const isAdd = p.k === 'spark'; if (isAdd !== add || (!add && !!p.bk !== !!bk)) continue; const x = X(p.x), y = Y(p.y); if (x < -200 || x > V.W + 200) continue; const u = p.t / p.life;
      if (p.k === 'fan') { const N = 15, g = Math.sin(Math.min(1, u * 2.3) * PI / 2), sg = Math.max(0, u - .4) * 1.1, H = k => hash1(p.n + k * 3.7), pt = (a, d) => c.lineTo(x + Math.sin(a) * d * S * (.78 + .5 * u), y - (Math.cos(a) * d * (1 - sg * .75)) * S); c.globalAlpha = 1 - sstep(.5, 1, u); c.fillStyle = p.c; c.beginPath(); c.moveTo(X(p.x - .95), Y(this.land.at(p.x - .95))); for (let i = 0; i < N; i++) { const a = (i / (N - 1) - .5) * 2.05 + (H(i) - .5) * .1, e = p.len * g * (.42 + .58 * H(i + 20)) * (1 - Math.abs(a) * .34); pt(a - .055, e * (.5 + .2 * H(i + 40))); pt(a, e); pt(a + .03, e * .93); pt(a + .07, e * (.42 + .16 * H(i + 60))); } for (let q = .95; q > -.9; q -= .3) c.lineTo(X(p.x + q), Y(this.land.at(p.x + q))); c.fill(); c.globalAlpha = 1; }
      else if (p.k === 'bill') { const q = p.s * S, im = Tex.billow(p.c)[p.n]; c.save(); c.globalAlpha = p.a * sstep(0, .06, u) * (1 - sstep(.35, 1, u)); c.translate(x, y); c.rotate(Math.sin(p.rot) * .5); c.drawImage(im, -q, -q, q * 2, q * 2); c.restore(); }
      else if (p.k === 'puff') { const q = p.s * S, im = Tex.puff(p.c)[p.n]; c.save(); c.globalAlpha = p.a * sstep(0, .08, u) * (1 - u) * (1 - u * .3); c.translate(x, y); c.rotate(p.rot); c.drawImage(im, -q, -q, q * 2, q * 2); c.restore(); }
      else if (p.k === 'clod') { c.fillStyle = p.ck ? '#cfc7b2' : (p.s > .08 ? '#2d241d' : '#41352a'); c.save(); c.translate(x, y); c.rotate(p.rot); const q = p.s * S; c.beginPath(); c.moveTo(-q, -q * .4); c.lineTo(-q * .2, -q * .8); c.lineTo(q, -q * .2); c.lineTo(q * .5, q * .7); c.lineTo(-q * .7, q * .5); c.fill(); c.restore(); }
      else if (p.k === 'drop') { c.fillStyle = 'rgba(205,218,228,.7)'; const q = p.s * S; c.fillRect(x - q / 2, y - q, q, q * 2); }
      else if (p.k === 'ring') { c.strokeStyle = `rgba(225,235,240,${.5 * (1 - u)})`; c.lineWidth = Math.max(1, .012 * S); c.beginPath(); c.ellipse(x, y, p.s * S * 1.6, p.s * S * .4, 0, 0, TAU); c.stroke(); }
      else if (p.k === 'spark') { c.strokeStyle = `rgba(255,${190 - u * 90 | 0},${110 - u * 90 | 0},${1 - u})`; c.lineWidth = Math.max(1, p.s * S); c.beginPath(); c.moveTo(x, y); c.lineTo(x - p.vx * .025 * S, y + p.vy * .025 * S); c.stroke(); }
      else if (p.k === 'leaf') { c.fillStyle = p.c; c.globalAlpha = 1 - u; c.fillRect(x, y, p.s * S, p.s * S * .5); c.globalAlpha = 1; } }
  }
  drawFog(c, front) { const T = this.T, S = V.S, w = camR() - camL(); for (let i = 0; i < this.fogs.length; i++) { if ((i % 3 === 0) !== front) continue; const f = this.fogs[i], span = w + 24, u = ((f.u * span + this.t * f.v * (T.wind + .3) - Cam.x * .9) % span + span) % span - 12, s = f.s * S; c.globalAlpha = clamp(.24 * T.fogA * f.a, 0, 1); c.drawImage(Tex.puff(T.fog)[f.k], u * S - s, Y(f.y) - s * .3, s * 2, s * .62); } c.globalAlpha = 1; }
  draw(c, hook) {
    const S = V.S, T = this.T; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    this.back.draw(c); this.drawFog(c, false); this.drawGround(c); this.drawProps(c, -1); if (hook && hook.back) hook.back(c); this.drawFx(c, false, 1); this.drawMen(c); for (const it of this.items) if (!it.gone && it.draw && it.x > camL() - 2 && it.x < camR() + 2) it.draw(c, X(it.x), Y(it.y != null ? it.y : this.land.at(it.x)), S, it); this.drawFx(c, false); if (hook && hook.mid) hook.mid(c); this.drawProps(c, 1); this.drawFog(c, true);
    const needs = this.flares.length || this.lights.length || this.lamps.length || Math.min(...this.amb) < .9;
    if (needs) {
      Light.begin();
      for (const f of this.flares) if (f.i > .01) { Light.add(X(f.x), Y(f.y), 30 * S, '#f3f8ea', f.i * 1.35); }
      let fl = null; for (const f of this.flares) if (f.st === 1 && (!fl || f.i > fl.i)) fl = f;
      if (fl && this.fs) { const [a, b] = this.fi, L = this.land, pts = []; for (let i = a; i <= b; i += 2) pts.push([X(L.x0 + i * L.dx), Y(this.fs[i])]); for (let i = b; i >= a; i -= 2) pts.push([X(L.x0 + i * L.dx), Y(L.h[i] - .5)]); Light.dark(pts, .8 * Math.min(1, fl.i)); this.castShadows(fl);
        const deep = []; for (let i = a; i <= b; i += 3) deep.push([X(L.x0 + i * L.dx), Y(L.h[i] - .32)]); deep.push([V.W + 60, V.H + 60], [-60, V.H + 60]); Light.dark(deep, .62); }
      for (const l of this.lights) Light.add(X(l.x), Y(l.y), l.r * S, l.c, l.a * (1 - l.t / l.life));
      for (const l of this.lamps) Light.add(X(l.x), Y(l.y), l.r * S, l.c || '#ffb35c', (l.a || .8) * (Opt.calm ? 1 : .92 + .08 * Math.sin(this.t * 13 + l.x) * Math.sin(this.t * 7.3)));
      if (T.moon) Light.add(V.W * T.moon[0], this.back.hz * T.moon[1] * 1.6, V.s * V.res * 3.2, '#ffffff', .75);
      if (this.star && Math.min(...this.amb) < .7) Light.add(X(this.star.x), Y(this.star.y + (this.star.low ? .3 : .9)), 3.4 * S, '#dfe8ff', .3);
      if (hook && hook.light) hook.light();
      Light.end(this.amb, c);
    }
    c.save(); c.globalCompositeOperation = 'lighter';
    if (T.moon) { const x = V.W * T.moon[0], y = this.back.hz * T.moon[1] * 1.6, r = .55 * S * T.moon[2]; glow(c, '#9db7de', x, y, r * 8, .5); c.fillStyle = 'rgba(240,244,250,.92)'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
    for (const f of this.flares) { const x = X(f.x), y = Y(f.y); if (f.st === 0) glow(c, '#ffcf9a', x, y, .5 * S, .9); else { glow(c, '#eaf4e0', x, y, 9 * S, f.i * .38); glow(c, '#ffffff', x, y, 1.5 * S, f.i); c.fillStyle = `rgba(255,255,255,${f.i})`; c.beginPath(); c.arc(x, y, .09 * S, 0, TAU); c.fill(); for (const p of this.land.pools) if (f.x > p.a - 6 && f.x < p.b + 6 && p.b > camL() && p.a < camR()) { const gx = clamp(f.x, p.a + .2, p.b - .2); c.save(); c.translate(X(gx), Y(p.level) + .06 * S); c.scale(1, .16); glow(c, '#ffffff', 0, 0, 1.6 * S, f.i * .7); c.restore(); } } }
    for (const l of this.lamps) glow(c, l.c || '#ffb35c', X(l.x), Y(l.y), (l.g || 1.1) * S, .5 * (l.a || .8));
    for (const l of this.lights) glow(c, l.c, X(l.x), Y(l.y), l.r * .2 * S, l.a * (1 - l.t / l.life) * .8);
    for (const q of this.tr) { const u = q.t / q.life, ln = Math.min(1, 3.6 / Math.max(.1, Math.abs(q.x2 - q.x1))), b = clamp(u * (1 + ln), 0, 1), a = clamp(u * (1 + ln) - ln, 0, 1); c.strokeStyle = 'rgba(255,214,150,.85)'; c.lineWidth = Math.max(1.2, .026 * S); c.beginPath(); c.moveTo(X(lerp(q.x1, q.x2, a)), Y(lerp(q.y1, q.y2, a))); c.lineTo(X(lerp(q.x1, q.x2, b)), Y(lerp(q.y1, q.y2, b))); c.stroke(); }
    this.drawFx(c, true); if (hook && hook.glow) hook.glow(c); c.restore();
    for (const s of this.shells) if (s.warn && s.x > camL() - 3 && s.x < camR() + 3) { const u = s.t / s.dur, x = X(s.x), y = Y(this.land.at(s.x)), r = lerp(3.4, 1.7, u) * S * s.size; c.strokeStyle = `rgba(255,86,48,${.35 + .6 * u})`; c.lineWidth = Math.max(1.5, .05 * S); c.beginPath(); c.ellipse(x, y, r, r * .2, 0, 0, TAU); c.stroke(); c.fillStyle = `rgba(255,70,36,${.1 + .22 * u})`; c.beginPath(); c.ellipse(x, y, r, r * .2, 0, 0, TAU); c.fill(); if (u > .72) { const k = (u - .72) / .28, yy = lerp(-V.H * .1, y, k); c.strokeStyle = 'rgba(30,24,22,.8)'; c.lineWidth = .1 * S; c.beginPath(); c.moveTo(x + (y - yy) * .16, yy); c.lineTo(x + (y - yy) * .16 + .14 * S, yy - .8 * S); c.stroke(); } }
    if (this.rainAmt) this.drawRain(c);
    if (hook && hook.over) hook.over(c);
    c.drawImage(this.back.vig, 0, 0, V.W, V.H);
    if (!V.touch || V.q > .8) { if (!this.grP) this.grP = c.createPattern(Tex.grain, 'repeat'); const ox = Opt.calm ? 0 : Math.random() * 128 | 0, oy = Opt.calm ? 0 : Math.random() * 128 | 0; c.save(); c.translate(-ox, -oy); c.fillStyle = this.grP; c.fillRect(0, 0, V.W + 128, V.H + 128); c.restore(); }
  }
  castShadows(f) { const S = V.S, a = camL() - 2, b = camR() + 2; const one = (x, h, w) => { const y = this.land.at(x), dx = x - f.x, d = Math.hypot(dx, f.y - y); if (d > 20 || Math.abs(dx) < .3 || f.y < y + h + .4) return; const k = 13 / d, x2 = x + dx * k, t2 = (y + h) + (y + h - f.y) * k, b2 = y + (y - f.y) * k; Light.dark([[X(x - w), Y(y + h)], [X(x + w), Y(y + h)], [X(x2), Y(t2)], [X(x2), Y(Math.min(b2, t2 - 1))], [X(x), Y(y)]], .2 * f.i); }; for (const p of this.props) if (p.tall && p.x > a && p.x < b) one(p.x, p.tall, .16); for (const m of this.men) if (m.x > a && m.x < b && m.p && m.p.tl < 1) one(m.x, 1.6, .16); }
  drawRain(c) { const n = Math.round(150 * this.rainAmt * clamp(V.w * V.h / 5e5, .7, 1.8)), W = V.W, H = V.H, S = V.S; c.strokeStyle = 'rgba(198,212,228,.27)'; c.lineWidth = Math.max(1, .016 * S); c.beginPath(); for (let i = 0; i < n; i++) { const sp = 1.4 + hash1(i) * .8, x = ((hash1(i * 3) * W * 1.3 - this.t * 230 * V.res * .4 * sp - Cam.x * S * (.6 + sp * .3)) % (W * 1.2) + W * 1.2) % (W * 1.2) - W * .1, y = (hash1(i * 7) * H + this.t * 900 * V.res * sp) % (H * 1.1) - H * .05, l = .55 * S * sp * .7; c.moveTo(x, y); c.lineTo(x - l * .2, y + l); } c.stroke(); }
}
