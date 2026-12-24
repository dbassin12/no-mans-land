/* Rules shared by every trip into no man's land. */
const LV = () => [{ see: .72, hit: .62, hp: 1, warn: 1.25 }, { see: 1, hit: 1, hp: 0, warn: 1 }, { see: 1.3, hit: 1.35, hp: -1, warn: .85 }][Opt.level];

class Mission {
  constructor(id, o = {}) { this.id = id; this.o = o; this.live = true; this.t = 0; this.goal = 1; this.alarm = 0; this.mode = 'play'; this.holes = []; this.wounded = []; this.team = []; this.belts = []; this.acts = []; this.said = {}; this.found = []; this.notes = []; this.calmT = 0; this.sweeps = []; this.boards = []; this.gunX = 110; this.gunY = 1.7; this.home = 1.4; this.lost = []; this.prog = 0; this.slowT = 0; this.heartT = 0; this.xmin = .4; this.xmax = 9e9; }
  /* set-up helpers */
  world(theme, x0, x1, seed, o = {}) { this.L = new Land(x0, x1, seed, o); this.W = new World({ theme, land: this.L, seed, guns: o.guns }); this.W.onBoom = (x, s) => this.blast(x, s); return this.W; }
  dig(list) { for (const [x, r, d, rim] of list) { this.L.crater(x, r, d, rim); this.holes.push({ x, r }); } }
  belt(x, w, seed, gap, rust) { const b = { x, w, cut: !!gap, k: `wire:${w}:${seed}`, r: rust ? ':r' : ':' }; b.b = this.W.prop('x', x, { z: -1 }); b.f = this.W.prop('x', x, { z: 1 }); b.set = c => { b.cut = c; b.b.k = `${b.k}:b:${c ? 'c' : ''}${b.r}`; b.f.k = `${b.k}:f:${c ? 'c' : ''}${b.r}`; }; b.set(b.cut); this.belts.push(b); return b; }
  tree(x, seed, h, k = '') { this.W.prop(`tree:${seed}:${h}${k ? ':' + k : ''}`, x, { tall: h, dy: -.06 }); }
  soldier(id, x, o = {}) { const w = MEN[id], st = Camp.s.men[id] || { nerve: 5, hp: 3 }; const m = newMan(Object.assign({ x, id, who: w, name: w.name, kit: Object.assign({ n: 'br' }, w.kit, eraKit(this.id)), hp: maxHp(id), hpm: maxHp(id), low: false, inv: 0, trick: w.trick, runK: 1 }, o)); return this.W.add(m); }
  card(x, id) { if (Camp.hasCard(id)) return; const it = this.W.item({ x, id, draw: (c, sx, sy, S) => { const b = Math.sin(this.t * 3) * .04, k = .5 + .5 * Math.sin(this.t * 2.2); c.save(); c.translate(sx, sy - (.2 + b) * S); c.rotate(-.12); c.fillStyle = '#6b5a35'; c.fillRect(-.12 * S, -.17 * S, .24 * S, .34 * S); c.fillStyle = '#efe4c4'; c.fillRect(-.1 * S, -.15 * S, .2 * S, .3 * S); c.fillStyle = '#a33a2a'; c.fillRect(-.075 * S, -.12 * S, .15 * S, .17 * S); c.restore(); }, glint: 1 }); this.W.lamps.push(it.lamp = { x, y: this.L.at(x) + .3, r: 1.6, c: '#ffe7a8', a: .55, g: .5 }); this.cards = (this.cards || []).concat(it); }
  say(m, txt, d = 2.6) { UI.say(m, txt, d); }
  once(k) { if (this.said[k]) return false; return this.said[k] = true; }
  hint(k, txt, d = 5) { if (this.once('h' + k)) UI.hint(txt, d); }

  enter() { this.build(); this.onResize(); Cam.x = this.P ? this.P.x : 0; Cam.y = 0; Cam.shake = 0; Cam.ax = this.axWant(); UI.play(this); if (this.start) this.start(); }
  leave() { UI.clearSay(); this.live = false; }
  axWant() { const d = this.camDir || this.goal; return V.portrait ? (d > 0 ? .3 : .7) : (d > 0 ? .33 : .67); }
  onResize() { Cam.gy = V.H * (V.portrait ? .56 : V.touch ? .64 : .72); }

  /* ---------- your man ---------- */
  control(dt) {
    const P = this.P, L = this.L; if (!P || P.out) return;
    P.inv = Math.max(0, P.inv - dt);
    if (P.busy) { P.busy.t += dt; P.vx = damp(P.vx, 0, 12, dt); P.x += P.vx * dt; P.y = this.groundY(P.x); const b = P.busy; if (b.act) P.act = b.act; if (b.tick) b.tick(b.t); if (b.t >= b.d) { P.busy = null; if (b.done) b.done(); } return; }
    let d = this.frozen ? 0 : In.r - In.l; if (d) this.moved = 1;
    if (!this.frozen) { if (In.toggleHit) this.stance(!P.low); if (In.downHit) this.stance(true); if (In.upHit) this.stance(false); if (In.trickHit) this.useTrick(); }
    P.getT = Math.max(0, (P.getT || 0) - dt);
    let sp = P.low ? 1.45 * (P.trick === 'quiet' ? 1.45 : 1) : 4.15 * (P.trick === 'quick' ? 1.22 : 1);
    if (P.carry) sp = P.low ? .95 : P.trick === 'strong' ? 3.5 : 2.45;
    if (this.speedMod) sp *= this.speedMod(P);
    const sl = L.slope(P.x) * d; if (!P.low) sp *= clamp(1 - sl * .55, .55, 1.12); if (P.getT > 0) sp *= .25;
    if (this.holding) d = 0;
    P.vx = damp(P.vx, d * sp, P.low ? 10 : 12, dt); if (P.slide > 0) { P.slide -= dt; P.vx = P.dir * 3.4 * (P.slide / .28); }
    if (Math.abs(P.vx) < .03) P.vx = 0; if (d) P.dir = d;
    let nx = clamp(P.x + P.vx * dt, this.xmin, this.xmax);
    for (const b of this.belts) if (!b.cut) { const a = b.x - b.w / 2 - .25, e = b.x + b.w / 2 + .25; if (P.x <= a + .02 && nx > a) { nx = a; if (Math.abs(P.vx) > 1.5 && this.once('w' + b.x + (this.t | 0))) { Snd.twang(); this.alarm += .08; } P.vx = 0; } if (P.x >= e - .02 && nx < e) { nx = e; P.vx = 0; } }
    P.x = nx; P.y = this.groundY(P.x); P.tilt = L.slope(P.x, .7);
    const v = Math.abs(P.vx), op = P.ph; P.ph += v * dt / (P.low ? .95 : P.carry ? 1.35 : v > 2.4 ? 2.35 : 1.5); if (((op * 2) | 0) !== ((P.ph * 2) | 0) && v > .4) this.step(P);
    P.runK = clamp(v / 4, .6, 1.08);
    if (P.carry) P.act = P.low ? (v > .15 ? 'crawl' : 'prone') : 'carry';
    else P.act = P.low ? (v > .15 ? 'crawl' : this.lit > .2 || this.underFire ? 'flat' : 'prone') : v > 2.2 ? 'run' : v > .25 ? 'walk' : 'stand';
    if (P.carry) { P.carry.x = P.x - P.dir * .75; P.carry.y = this.groundY(P.carry.x); P.carry.dir = P.dir; P.carry.tilt = L.slope(P.carry.x, .7); P.carry.hidden = !P.low; P.over = P.low ? null : (c => { const q = P.carry; q.sp = q.sp || POSE.slung(); c.save(); figure(c, q, q.sp); c.restore(); }); } else P.over = null;
    this.actions(dt);
  }
  stance(low) { const P = this.P; if (P.low === low || this.noLow) return; P.low = low; if (low) { if (Math.abs(P.vx) > 2.4 && !P.carry) P.slide = .28; Snd.cloth(); } else { P.getT = .24; P.slide = 0; Snd.cloth(); } }
  groundY(x) { let y = this.L.at(x); for (const b of this.boards) if (!b.gone && x > b.x - b.w / 2 && x < b.x + b.w / 2) y = Math.max(y, lerp(b.y0, b.y1, (x - b.x) / b.w + .5) + .1); return y; }
  step(m) { const w = this.L.waterAt(m.x), bd = this.boards.some(b => !b.gone && Math.abs(m.x - b.x) < b.w / 2); if (w > .05 && !bd) { Snd.foot('water'); this.W.splash(m.x, this.L.at(m.x) + w, 5); } else Snd.foot(m.low ? 'crawl' : bd ? 'board' : this.W.T.wet ? 'mud' : this.W.T.frost ? 'grass' : 'grass'); }

  /* things you can do where you stand: the nearest one gets the button */
  actions(dt) {
    const P = this.P; let best = null, bd = 9;
    for (const a of this.acts) { if (a.gone || (a.when && !a.when())) continue; const d = Math.abs((a.at ? a.at() : a.x) - P.x); if (d < (a.r || 1.1) && d < bd) { bd = d; best = a; } }
    if (P.carry && !(best && best.carryOk)) best = null;
    this.ctx = best; let k = 0; this.holding = false;
    if (best) { const need = typeof best.hold === 'function' ? best.hold() : best.hold || 0; if (In.act && !this.frozen && (need ? this.actArmed : In.actHit)) { if (!need) { best.fn(); this.ctx = null; } else { this.holding = true; if (best.low) P.low = true; this.prog += dt; if (best.pose) P.act = best.pose; if (best.tick) best.tick(dt, this.prog); k = this.prog / need; if (k >= 1) { this.prog = 0; this.actArmed = false; best.fn(); this.ctx = null; } } } else this.prog = Math.max(0, this.prog - dt * 2); } else this.prog = 0;
    if (!In.act) this.actArmed = true;
    UI.ctx(this.ctx ? (typeof this.ctx.label === 'function' ? this.ctx.label() : this.ctx.label) : null, k, best && best.hold ? 1 : 0);
  }
  wound(m, o = {}) { m.out = true; m.act = 'call'; m.low = true; m.rot = 0; m.gun = false; const w = Object.assign({ m, id: m.id, saved: false }, o); this.wounded.push(w); this.acts.push(w.a = { at: () => m.x, r: 1.45, hold: .7, pose: 'kneel', label: `Pick up ${m.name ? first(m.name) : 'him'}`, when: () => !this.noLift && !w.saved && !m.carried && !this.P.carry, fn: () => this.lift(w) }); return w; }
  lift(w) { const P = this.P; P.carry = w.m; w.m.carried = true; w.m.act = 'down'; P.low = false; P.gun = false; Snd.cloth(); if (this.onLift) this.onLift(w); }
  /* on a run nobody can be carried: the man on the ground sends you on */
  waveOn() { const P = this.P; if (!P || P.out) return; for (const w of this.wounded) if (!w.toldYou && !(w.m.fallT > 0) && Math.abs(w.m.x - P.x) < 2.6) { w.toldYou = 1; this.say(w.m, R.pick(['Take it. Go on!', 'Don’t stop for me. Go!', 'I’m all right. Run!']), 2.4); } }
  setDown() { const P = this.P, m = P.carry; if (!m) return null; P.carry = null; P.over = null; m.carried = false; m.hidden = false; P.gun = true; return m; }
  useTrick() { const P = this.P; if (P.trick === 'german' && !P.used && this.alarm > .35) { P.used = true; this.say(P, 'Nicht schießen! Kamerad!', 2.4); this.alarm = 0; this.mg = null; this.calmT = 5; UI.trick(null); this.notes.push('german'); } }

  /* ---------- being seen ---------- */
  exposure(m, gx = this.gunX, gy = this.gunY) { const tall = m.low ? .4 : m.trick === 'small' ? 1.3 : 1.62, top = m.y + tall, h = this.L.hide(m.x, gx, gy); if (top <= h + .03) return 0; return clamp((top - Math.max(h, m.y)) / 1.62, 0, 1) * (m.low ? .55 : 1); }
  watch(dt) {
    const P = this.P; if (!P || P.out) { this.lit = 0; return; } const W = this.W; this.lit = W.litAt(P.x, P.y + (P.low ? .15 : .9)); const ex = this.exposure(P), mv = clamp(Math.abs(P.vx) / (P.low ? 1.3 : 3.6), 0, 1), near = sstep(62, 14, this.gunX - P.x); this.hidden = ex <= 0;
    let r = 0; if (ex > 0) { r = this.lit * (mv > .06 ? (P.low ? .4 + .5 * mv : 1.15 + 1.1 * mv) : (P.low ? 0 : .02)); r += (1 - this.lit) * mv * (P.low ? .0 : .015 + .13 * near); }
    if (P.trick === 'quiet') r *= .5; if (this.calmT > 0) { this.calmT -= dt; r = 0; } r *= LV().see * (this.eye || 1);
    this.alarm = clamp(this.alarm + (r > .012 ? r : -.13) * dt, 0, this.capAlarm || 1.001);
    if (this.alarm > .42 && !this.asked) { this.asked = true; UI.shout('Halt! Wer da?'); if (!W.flares.length && !this.noAutoFlare) W.flare(P.x + R.r(-2, 4), { life: 6.5 }); }
    if (this.alarm < .15) this.asked = false;
    if (this.alarm >= 1 && !this.mg) { this.fire(P.x, 4.4); this.alarm = .55; }
    if (P.trick === 'german' && !P.used) UI.trick(this.alarm > .35 ? 'Call out in German' : null);
    UI.alarm(this.alarm, this.lit > .15 && !this.hidden ? (mv > .06 ? 2 : 1) : 0);
    if (this.alarm > .5 || this.mg) { this.heartT -= dt; if (this.heartT < 0) { this.heartT = this.mg ? .62 : .95; Snd.heart(); } }
  }
  /* a machine gun fired at a place */
  fire(x, dur = 4, o = {}) { this.mg = Object.assign({ x, t: 0, dur, s: 0, lag: 0 }, o); }
  gunner(dt) {
    const g = this.mg; if (!g) { this.underFire = false; return; } g.t += dt; const P = this.P; this.underFire = P && Math.abs(P.x - g.x) < 7;
    if (P && !P.out && this.exposure(P) > 0 && !(P.low && Math.abs(P.vx) < .1)) g.x = damp(g.x, P.x, 2.2, dt); else g.x += Math.sin(g.t * 2.3 + 1) * dt * 1.4;
    g.s -= dt; while (g.s < 0) { g.s += .105; this.bullet(g.x + R.r(-1.7, 1.7), g.t > .55 / LV().hit, g.soft || 1); }
    if (g.t > g.dur) { this.mg = null; if (g.done) g.done(); }
  }
  bullet(ax, real, soft = 1) {
    const L = this.L, gx = this.gunX, gy = this.gunY + L.at(gx), ay = L.at(ax) + R.r(.05, 1.25), W = this.W; let hx = ax, hy = ay; const x0 = Math.min(gx, camR() + 4), k = (gy - ay) / (gx - ax);
    for (let x = x0; x > ax - 9; x -= .35) { const y = ay + k * (x - ax); if (y <= L.at(x)) { hx = x; hy = L.at(x); break; } hx = x; hy = y; }
    W.tracer(x0, ay + k * (x0 - ax), hx, hy); if (hx > ax - 8.6) W.spurt(hx, hy + .03); const pan = clamp((hx - Cam.x) / 12, -1, 1); if (R() < .5) Snd.dirt(pan); Snd.shot(clamp((gx - Cam.x) / 130, .15, .95), .6); if (Math.abs(hx - (this.P ? this.P.x : 0)) < 3 && R() < .5) Snd.zip(pan);
    if (!real) return; for (const m of this.targets()) { const d = Math.abs(m.x - ax); if (d > 1.9) continue; const e = this.exposure(m, gx, gy); if (e <= 0) continue; const still = m.low && Math.abs(m.vx) < .1; if (R() < .125 * e * (1 - d / 2.4) * soft * LV().hit * (still ? .3 : 1) * (m.trick === 'small' ? .6 : 1)) this.hurt(m, 1, 'mg'); }
  }
  /* where the next shell comes down: never right on a man who has to lie still at the wire */
  aim(a, b) { const P = this.P, x = P.x + R.r(a, b); if ((this.ctx && this.ctx.low) || P.inv > .4) { if (Math.abs(x - P.x) < 4.4) return P.x + (x < P.x ? -1 : 1) * R.r(4.4, 8); } return x; }
  targets() { const a = this.team.filter(m => !m.out); if (this.P && !this.P.out && !a.includes(this.P)) a.push(this.P); return a; }
  /* the beaten zone: bullets striking a strip of ground that travels along the field */
  sweep(dt) {
    for (const z of this.sweeps) {
      if (z.wait > 0) { z.wait -= dt; continue; } z.x += z.v * dt; if ((z.v < 0 && z.x < z.a) || (z.v > 0 && z.x > z.b)) { if (z.once) { z.dead = 1; continue; } if (z.back) { z.v *= -1; } else z.x = z.v < 0 ? z.b : z.a; z.wait = z.gap * (.75 + R() * .5); if (z.onTurn) z.onTurn(z); continue; }
      if (z.x < camL() - 9 || z.x > camR() + 12) { if (R() < .3) Snd.shot(.8, .7); continue; }
      z.s = (z.s || 0) - dt; while (z.s < 0) { z.s += .06; const ax = z.x + R.r(-z.w, z.w); this.bullet(ax, false); }
      for (const m of this.targets()) { const d = Math.abs(m.x - z.x); if (d > z.w + .25) continue; const e = this.exposure(m); if (e <= 0) continue; const p = m.low ? 1.9 * (Math.abs(m.vx) > .1 ? 1.7 : 1) : 3.4; if (R() < p * e * dt * LV().hit * (m === this.P ? 1 : this.mateLuck || .55) * (m.trick === 'small' ? .55 : 1)) this.hurt(m, 1, 'mg'); }
    } this.sweeps = this.sweeps.filter(z => !z.dead);
  }
  blast(x, size) { for (const m of this.targets().slice()) { const d = Math.abs(m.x - x) / size; if (d < 1.5) this.hurt(m, 2, 'shell'); else if (d < 3.3) { const hid = m.low || this.L.hide(m.x, x, this.L.at(x) + .8) > m.y + 1.2; if (!hid) this.hurt(m, 1, 'shell'); else if (m === this.P) this.near = 1; } } for (const b of this.boards) if (Math.abs(b.x - x) < b.w / 2 + .5 * size && !b.keep) this.breakBoard(b); for (const b of this.belts) if (!b.cut && Math.abs(b.x - x) < b.w / 2 && b.soft) b.set(true); }
  breakBoard(b) { b.gone = true; if (b.p) b.p.hide = true; for (let i = 0; i < 10; i++) this.W.bit({ k: 'clod', x: b.x + R.r(-1, 1), y: b.y0 + .3, vx: R.r(-4, 4), vy: R.r(4, 9), g: 11, life: 2, s: R.r(.05, .13), vr: 9 }); }
  hurt(m, n, why) {
    if (m.inv > 0 || m.out || this.safe) return; if (m.trick === 'lucky' && !m.used) { m.used = true; m.inv = 1.4; this.say(m, 'Missed! Hit the cigarette case.', 2.4); Snd.snip(); return; }
    m.hp -= n; m.inv = m === this.P ? 1.5 : 1; Snd.hurt(); this.W.bit({ k: 'puff', c: '#6c5a46', x: m.x, y: m.y + (m.low ? .2 : 1), life: .4, s: .2, gr: .6, a: .7 });
    if (m === this.P) { UI.hit(); if (!Opt.calm) Cam.shake = Math.max(Cam.shake, .7); UI.pips(m); if (this.prog) this.prog = 0; }
    if (m.hp <= 0) this.fall(m, why); else { m.low = true; if (m === this.P && m.hp === 1) this.hint('last', 'One more hit and he goes down. Stay in cover.', 4); }
  }
  fall(m, why) {
    if (m.carry) { const w = this.setDown(); if (w) { w.act = 'call'; } } m.out = true; m.vx = 0; m.over = null; m.fell = why; m.act = 'hit'; m.fallT = .5; this.wound(m, { mate: !!m.id }); this.team = this.team.filter(q => q !== m); UI.ctx(null);
    if (m.id) this.notes.push('down:' + m.id);
    if (m === this.P) { this.mode = 'down'; this.downT = 0; UI.note(`${first(m.name)} is hit.`, 2.4); this.mg = this.mg && Object.assign(this.mg, { dur: this.mg.t + 1.2 }); } else if (m.id) UI.note(`${first(m.name)} is hit.`, 2.4);
  }
  /* he is down: somebody else has to go */
  afterFall() { const left = this.reserve(); if (!left.length) { this.noOne(); return; } this.mode = 'pick'; UI.pickMan(`${first(this.P.name)} is lying out there. Who goes?`, left, id => { this.sendOut(id); }, this.pickNote); }
  reserve() { return Camp.fit().filter(id => id !== this.P.id && !this.wounded.some(w => w.id === id) && !this.team.some(m => m.id === id) && !(this.away || []).includes(id)); }
  sendOut(id) { const old = this.P; fade(true, 260).then(() => { this.P = this.soldier(id, this.home); this.P.dir = this.goal; this.mode = 'play'; this.alarm = 0; this.mg = null; this.W.flares = []; this.camDir = this.goal; Cam.x = this.P.x; this.P.inv = 2.5; UI.play(this); if (this.onSend) this.onSend(this.P, old); fade(false, 420); }); }
  noOne() { this.finish(false); }

  /* mates who come along: they copy you a moment later and make for the nearest hole */
  follow(dt) {
    const P = this.P; this.team.forEach((m, i) => { if (m === P || m.out) return; m.inv = Math.max(0, m.inv - dt); if (m.script) { m.script(m, dt); return; }
      const gap = m.gap || (i + 1) * 1.5, tx = P.x - this.goal * gap, lag = m.react || .22 + i * .05, risk = this.sweeps.some(z => { if (z.wait > 0) return false; const e = Math.abs(m.x - z.x) - z.w; return e < .5 || (sign(m.x - z.x) === sign(z.v) && e / Math.abs(z.v) < .62 - lag); }), want = P.low || risk; if (m.low !== want) { m.wait = (m.wait == null ? (risk ? lag * .4 : lag) : m.wait) - dt; if (m.wait <= 0) { m.low = want; m.wait = null; } } else m.wait = null;
      let goalX = tx; const sh = this.W.shells.find(s => Math.abs(s.x - m.x) < 3.7 * s.size && s.t > (m.react || .22) + .1); if (sh) { const e = m.x - sh.x, left = sh.dur - sh.t; m.low = left < .3 && Math.abs(e) > 1.65 * sh.size; m.wait = null; goalX = m.low ? m.x : sh.x + (Math.abs(e) < .4 ? -this.goal : sign(e)) * 4.2 * sh.size; } else if (m.low) { let h = null, bd = 2.6; for (const q of this.holes) { const d = Math.abs(q.x - m.x); if (d < bd) { bd = d; h = q; } } goalX = h ? clamp(m.x, h.x - .5, h.x + .5) : m.x; }
      const d = goalX - m.x, sp = m.low ? 1.7 : Math.abs(d) > 3 ? 4.9 : 4.1; m.vx = damp(m.vx, Math.abs(d) < .35 ? 0 : sign(d) * Math.min(sp, Math.abs(d) * 3), 9, dt); m.x += m.vx * dt; m.y = this.groundY(m.x); m.tilt = this.L.slope(m.x, .7); const v = Math.abs(m.vx); m.ph += v * dt / (m.low ? .95 : 2.35); if (v > .3) m.dir = sign(m.vx); else m.dir = this.goal; m.runK = clamp(v / 4, .6, 1.05); m.act = m.low ? (v > .15 ? 'crawl' : 'prone') : v > 2 ? 'run' : v > .25 ? 'walk' : 'stand'; });
  }

  /* ---------- the clock tick ---------- */
  update(dt) {
    this.t += dt; if (this.slowT > 0) { this.slowT -= dt; dt *= .3; }
    const W = this.W; if (this.mode === 'play') this.control(dt); if (this.script) this.script(dt); if (this.stealth && this.mode === 'play') this.watch(dt); this.gunner(dt); this.sweep(dt); this.follow(dt);
    if (this.mode === 'down') { this.downT += dt; if (this.downT > 2.1) this.afterFall(); }
    for (const m of W.men) { if (m.fallT > 0) { m.fallT -= dt; if (m.fallT <= 0) { m.act = 'call'; m.dir = m.dir || 1; } } if (m.out && !m.carried) m.y = this.groundY(m.x); animate(m, dt, m.act === 'hit' ? 18 : m.low ? 12 : 14); if (m.out) m.tilt = -this.L.slope(m.x, .7) * -1; }
    if (this.cards && this.P && !this.P.out) for (const it of this.cards) if (!it.gone && Math.abs(it.x - this.P.x) < .8) { it.gone = true; W.lamps = W.lamps.filter(l => l !== it.lamp); this.found.push(it.id); Camp.addCard(it.id); UI.gotCard(it.id); }
    W.update(dt); this.camera(dt); UI.follow();
  }
  camera(dt) { const P = this.P; if (!P) return; Cam.ax = damp(Cam.ax, this.axWant(), 1.6, dt); Cam.x = damp(Cam.x, (this.camX != null ? this.camX : P.x + P.vx * .12), 7, dt); Cam.y = damp(Cam.y, clamp(P.y * .55, -1.1, .8), 3, dt); if (this.edgeL != null) Cam.x = Math.max(Cam.x, this.edgeL + V.W * Cam.ax / V.S); if (this.edgeR != null) Cam.x = Math.min(Cam.x, this.edgeR - V.W * (1 - Cam.ax) / V.S); }
  draw(c) { this.W.star = this.P && !this.P.out ? this.P : null; this.W.draw(c, this.hook || (this.hook = { back: this.drawBack ? q => this.drawBack(q) : null, mid: this.drawMid ? q => this.drawMid(q) : null, glow: this.drawGlow ? q => this.drawGlow(q) : null, light: () => { for (const w of this.wounded) if (!w.saved && !w.m.hidden && w.m.x > camL() - 2 && w.m.x < camR() + 2) Light.add(X(w.m.x), Y(w.m.y + .4), 2.4 * V.S, '#ffeccb', .34); }, over: q => this.drawOver(q) })); }
  drawOver(c) {
    if (this.drawTop) this.drawTop(c); const P = this.P, S = V.S; if (!P) return;
    /* a ring that fills while you hold the button, and an arrow over men who need you */
    if (this.prog > 0 && this.ctx) { const need = typeof this.ctx.hold === 'function' ? this.ctx.hold() : this.ctx.hold; const x = X(P.x), y = Y(P.y + (P.low ? 1 : 2.15)), r = .24 * S; c.lineWidth = .085 * S; c.strokeStyle = 'rgba(0,0,0,.55)'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.strokeStyle = '#f4f7ea'; c.beginPath(); c.arc(x, y, r, -PI / 2, -PI / 2 + TAU * clamp(this.prog / need, 0, 1)); c.stroke(); }
    for (const w of this.wounded) { if (w.saved || w.m.carried || w.quiet) continue; const x = X(w.m.x), y = Y(w.m.y + 1.15) + Math.sin(this.t * 3.2) * .06 * S; if (x < -20 || x > V.W + 20) continue; c.fillStyle = 'rgba(0,0,0,.5)'; c.beginPath(); c.moveTo(x - .15 * S, y - .15 * S); c.lineTo(x + .15 * S, y - .15 * S); c.lineTo(x, y + .07 * S); c.fill(); c.fillStyle = '#ffe9b0'; c.beginPath(); c.moveTo(x - .11 * S, y - .13 * S); c.lineTo(x + .11 * S, y - .13 * S); c.lineTo(x, y + .03 * S); c.fill(); }
  }
  finish(ok) { if (this.done) return; this.done = true; this.mode = 'end'; this.ok = ok; const saved = this.wounded.filter(w => w.saved && w.id && MEN[w.id]).map(w => w.id), lost = this.wounded.filter(w => !w.saved && w.id && MEN[w.id]).map(w => w.id).concat(this.lost); this.after({ id: this.id, ok, lead: this.P.id, saved, lost, found: this.found, notes: this.notes, hp: this.P.hp }); }
  after(r) { Camp.afterMission(r); }
}
const first = n => n.split(' ')[0];
