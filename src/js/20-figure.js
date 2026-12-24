/* Soldiers. Every man is a small jointed figure drawn in profile, posed by angles and blended between poses.
   Units are metres. Limb angles are measured from straight down, body angles from straight up; plus is forward. */
const tones = (h, k = 1) => ({ b: h, s: mix(h, '#1b181b', .46 * k), l: mix(h, '#fff3d6', .24), fb: mix(h, '#16161c', .36), fs: mix(h, '#121118', .62) });
const KITS = {
  br: { tunic: tones('#8c7c53'), legs: tones('#7d6e49'), wrap: tones('#9a8b63'), boot: tones('#43352a'), web: '#b8ac86', webS: '#7d7355', coat: tones('#84714f') },
  de: { tunic: tones('#79827a'), legs: tones('#6d756d'), wrap: tones('#3a322c'), boot: tones('#3a322c'), web: '#4d4033', webS: '#2c241d', coat: tones('#727a74') },
  fr: { tunic: tones('#b0935a'), legs: tones('#b0935a'), wrap: tones('#7f93a8'), boot: tones('#4a3a2d'), web: '#5b4632', webS: '#38291c', coat: tones('#8ea2b6') }
};
const SKIN = { a: tones('#dca985'), b: tones('#e6b795'), c: tones('#c98f69'), d: tones('#7c5238') };
const HATC = { cap: tones('#83744c'), brodie: tones('#77754f'), brodieBag: tones('#96875c'), pickel: tones('#a2966f'), field: tones('#7f877d'), stahl: tones('#66706a'), fez: tones('#a03a2b'), wool: tones('#7a6a50'), hood: tones('#a59a7c') };
const WOOD = tones('#7a4f2c'), STEEL = tones('#8d9296');

function capsule(c, x1, y1, r1, x2, y2, r2) { const a = Math.atan2(y2 - y1, x2 - x1); c.moveTo(x1 + Math.cos(a + PI / 2) * r1, y1 + Math.sin(a + PI / 2) * r1); c.arc(x1, y1, r1, a + PI / 2, a - PI / 2); c.arc(x2, y2, r2, a - PI / 2, a + PI / 2); c.closePath(); }
function limb(c, x1, y1, r1, x2, y2, r2, t, far) {
  c.fillStyle = far ? t.fs : t.s; c.beginPath(); capsule(c, x1, y1, r1, x2, y2, r2); c.fill();
  c.fillStyle = far ? t.fb : t.b; c.beginPath(); capsule(c, x1 + r1 * .15, y1 - r1 * .2, r1 * .77, x2 + r2 * .15, y2 - r2 * .2, r2 * .77); c.fill();
}
const dn = (x, y, a, l) => [x + Math.sin(a) * l, y + Math.cos(a) * l];
const up = (x, y, a, l) => [x + Math.sin(a) * l, y - Math.cos(a) * l];

/* ---------- poses ---------- */
const NEUTRAL = { g: 1, py: .9, px: 0, tl: .04, hd: 0, t1: .1, s1: 0, f1: 0, t2: -.12, s2: -.1, f2: 0, u1: .1, l1: .35, u2: .1, l2: .45, ga: 0, gx: 0 };
const mk = o => Object.assign({}, NEUTRAL, { gm: 0 }, o);
const POSE = {
  stand: (t, m) => mk({ tl: .03 + Math.sin(t * 1.7 + m.seed) * .012, hd: Math.sin(t * .6 + m.seed * 3) * .05, t1: .1, s1: .02, t2: -.1, s2: -.08, u1: .12, l1: .62, u2: .34, l2: 1.25, ga: 1.22, gm: m.gun ? 4 : 0 }),
  idle: (t, m) => mk({ tl: .02 + Math.sin(t * 1.5 + m.seed) * .015, hd: Math.sin(t * .7 + m.seed * 3) * .08, t1: .08, t2: -.1, s2: -.06, u1: -.04, l1: .2, u2: .06, l2: .3, gm: m.gun ? 2 : 0 }),
  run(t, m) {
    const p = m.ph, a = TAU * p, k = m.runK == null ? 1 : m.runK;
    const leg = q => { const th = .34 + .78 * Math.cos(q) * k, d = ((q / TAU) % 1 + 1) % 1; const w = Math.max(0, 1 - Math.abs(d - .72) / .3); return [th, th - (.42 + 1.25 * w * w * (3 - 2 * w) * k)]; };
    const A = leg(a), B = leg(a + PI);
    return mk({ g: 1, py: .84, tl: .5 + .05 * Math.sin(a * 2), hd: .12, t1: A[0], s1: A[1], f1: A[0] < 0 ? .5 : -.1, t2: B[0], s2: B[1], f2: B[0] < 0 ? .5 : -.1, u1: .3 - .55 * Math.cos(a) * k, l1: .75 - .5 * Math.cos(a) * k, u2: .3 + .6 * Math.cos(a) * k, l2: 1.45 + .45 * Math.cos(a) * k, ga: .04 + .07 * Math.sin(a), gm: m.gun ? 1 : 0, hop: .035 });
  },
  walk(t, m) {
    const a = TAU * m.ph; const leg = q => { const th = .06 + .42 * Math.cos(q), d = ((q / TAU) % 1 + 1) % 1; const w = Math.max(0, 1 - Math.abs(d - .74) / .26); return [th, th - (.08 + .72 * w)]; };
    const A = leg(a), B = leg(a + PI);
    return mk({ tl: .07, hd: .02 + Math.sin(a * 2) * .02, t1: A[0], s1: A[1], f1: A[0] < -.1 ? .4 : 0, t2: B[0], s2: B[1], f2: B[0] < -.1 ? .4 : 0, u1: -.34 * Math.cos(a), l1: .2 - .3 * Math.cos(a), u2: .34 * Math.cos(a), l2: .3 + .3 * Math.cos(a), gm: m.gun ? 2 : 0 });
  },
  prone: (t, m) => mk({ g: 0, py: .15, tl: 1.47, hd: .74, t1: -1.5, s1: -1.52, f1: 1.4, t2: -1.44, s2: -1.5, f2: 1.4, u1: 1.0, l1: 1.62, u2: 1.2, l2: 1.6, ga: .03, gm: m.gun ? 1 : 0, gx: .1 }),
  flat: (t, m) => mk({ g: 0, py: .13, tl: 1.53, hd: 1.25, t1: -1.52, s1: -1.52, f1: 1.4, t2: -1.47, s2: -1.5, f2: 1.4, u1: 1.3, l1: 1.75, u2: 1.45, l2: 1.7, ga: .02, gm: m.gun ? 1 : 0, gx: .1 }),
  crawl(t, m) { const a = TAU * m.ph, s = Math.sin(a), q = Math.cos(a); return mk({ g: 0, py: .165 + .015 * Math.abs(s), tl: 1.42 + .04 * s, hd: .62, t1: -1.42 + .2 * s, s1: -1.62 - .16 * s, f1: 1.2, t2: -1.42 - .2 * s, s2: -1.62 + .16 * s, f2: 1.2, u1: 1.15 - .6 * s, l1: 1.55 - .32 * q, u2: 1.15 + .6 * s, l2: 1.55 + .32 * q, ga: .06 + .05 * s, gm: m.gun ? 1 : 0, gx: .1 }); },
  kneel: (t, m) => mk({ g: 0, py: .52, tl: .32, hd: .28, t1: 1.38, s1: .02, t2: -.22, s2: -1.45, f2: 1.2, u1: .75, l1: 1.25, u2: .85, l2: 1.4 }),
  cut: (t, m) => { const s = Math.sin(t * 9); return mk({ g: 0, py: .17, tl: 1.28, hd: .45, t1: -1.5, s1: -1.5, f1: 1.4, t2: -1.42, s2: -1.5, f2: 1.4, u1: 1.5, l1: 1.95 + .1 * s, u2: 1.6, l2: 2.0 - .1 * s, prop: 'cutters' }); },
  carry(t, m) { const o = POSE.walk(t, m); const st = Math.abs(m.vx) < .05; if (st) { o.t1 = .25; o.s1 = -.1; o.t2 = -.18; o.s2 = -.42; } return Object.assign(o, { tl: .42, hd: .1, u1: 1.1, l1: 2.5, u2: .55, l2: 1.05, gm: 0 }); },
  slung: () => mk({ g: 0, py: 0, tl: -2.35, hd: -2.7, t1: .75, s1: .12, t2: .62, s2: .02, u1: .12, l1: .05, u2: -.12, l2: -.2 }),
  down: (t, m) => { const w = Math.sin(t * 1.3 + m.seed); return mk({ g: 0, py: .14, tl: -1.36, hd: -.95 + .05 * w, t1: 2.08, s1: .52, f1: 0, t2: 1.5, s2: 1.5, u1: .5, l1: 1.3 + .1 * w, u2: -1.15, l2: -1.3 }); },
  call: (t, m) => { const w = Math.sin(t * 2.4 + m.seed); return mk({ g: 0, py: .14, tl: -1.3, hd: -.8, t1: 2.08, s1: .52, t2: 1.5, s2: 1.5, u1: 2.3 + .25 * w, l1: 2.75 + .35 * w, u2: -1.15, l2: -1.3 }); },
  dead: (t, m) => mk({ g: 0, py: .11, tl: 1.55, hd: 1.62, t1: -1.45, s1: -1.6, f1: 1.4, t2: -1.62, s2: -1.32, f2: 1.4, u1: 1.62, l1: 1.72, u2: 1.0, l2: 1.62 }),
  throwA: () => mk({ tl: -.3, hd: -.05, t1: .34, s1: .22, t2: -.4, s2: -.62, u1: -2.05, l1: -2.6, u2: 1.4, l2: 1.6, prop: 'bomb' }),
  throwB: () => mk({ tl: .46, hd: .25, t1: .62, s1: .1, t2: -.42, s2: -.8, u1: 1.75, l1: 1.55, u2: -.3, l2: .1 }),
  hit: () => mk({ tl: -.42, hd: -.5, t1: .5, s1: .1, t2: -.1, s2: -.5, u1: -.9, l1: -.4, u2: 1.3, l2: 2.0 }),
  climb: (t, m) => { const s = Math.sin(m.ph * TAU); return mk({ g: 0, py: .84, tl: .16, hd: -.12, t1: .85 + .5 * s, s1: -.35 + .3 * s, t2: .85 - .5 * s, s2: -.35 - .3 * s, u1: 2.25 - .45 * s, l1: 2.75 - .3 * s, u2: 2.25 + .45 * s, l2: 2.75 + .3 * s, gm: m.gun ? 2 : 0 }); },
  aim: (t, m) => mk({ tl: .2, hd: .16, t1: .3, s1: .02, t2: -.24, s2: -.36, u1: .95, l1: 1.95, u2: 1.32, l2: 1.62, ga: .0, gm: 3 }),
  peer: (t, m) => mk({ tl: .2 + Math.sin(t * .9 + m.seed) * .02, hd: .06, t1: .3, s1: .02, t2: -.2, s2: -.3, u1: .7, l1: 1.75, u2: 1.0, l2: 1.72, gm: 0 }),
  scope: (t, m) => mk({ tl: .1, hd: -.02 + Math.sin(t * .8) * .03, t1: .16, t2: -.16, s2: -.2, u1: .85, l1: 2.35, u2: .95, l2: 2.5 }),
  sit: (t, m) => mk({ g: 0, py: .5, tl: .14 + Math.sin(t * 1.3 + m.seed) * .012, hd: .1 + Math.sin(t * .5 + m.seed) * .08, t1: 1.42, s1: .06, t2: 1.32, s2: -.08, u1: .3, l1: 1.2, u2: .42, l2: 1.3 }),
  mug: (t, m) => { const d = Math.max(0, Math.sin(t * .8 + m.seed)) ** 6; return mk({ g: 0, py: .5, tl: .1, hd: .06 - .16 * d, t1: 1.42, s1: .06, t2: 1.32, s2: -.08, u1: .35 + .25 * d, l1: 1.55 + .85 * d, u2: .42, l2: 1.25, prop: 'mug' }); },
  write: (t, m) => mk({ g: 0, py: .5, tl: .3, hd: .55, t1: 1.45, s1: .02, t2: 1.35, s2: -.1, u1: .45, l1: 1.5 + Math.sin(t * 7) * .03, u2: .55, l2: 1.62, prop: 'paper' }),
  organ: (t, m) => mk({ g: 0, py: .5, tl: .12, hd: .02 + Math.sin(t * 1.1) * .07, t1: 1.42, s1: .06, t2: 1.32, s2: -.08, u1: .72, l1: 2.52 + Math.sin(t * 2.2) * .05, u2: .8, l2: 2.55, prop: 'organ' }),
  chat: (t, m) => mk({ g: 0, py: .5, tl: .34, hd: .6, t1: 1.42, s1: .06, t2: 1.32, s2: -.08, u1: .55, l1: 1.75 + Math.sin(t * 5) * .04, u2: .65, l2: 1.85, prop: 'shirt' }),
  doze: (t, m) => mk({ g: 0, py: .5, tl: .2 + Math.sin(t * .9) * .015, hd: .75 + Math.sin(t * .9) * .03, t1: 1.42, s1: .16, t2: 1.32, s2: .02, u1: .3, l1: 1.35, u2: .4, l2: 1.4 }),
  cook: (t, m) => mk({ g: 0, py: .4, tl: .46, hd: .3, t1: 1.62, s1: -.3, t2: 1.3, s2: -.75, f2: .5, u1: .85, l1: 1.2 + Math.sin(t * 3) * .05, u2: .8, l2: 1.05, prop: 'pan' }),
  dig: (t, m) => { const s = Math.sin(t * 2.6); return mk({ tl: .55 + .2 * s, hd: .4, t1: .5, s1: .05, t2: -.3, s2: -.5, u1: .75 - .3 * s, l1: 1.2 - .35 * s, u2: .5 - .3 * s, l2: .9 - .4 * s, prop: 'shovel' }); },
  shake: (t, m) => mk({ tl: .12, hd: .02, t1: .2, t2: -.18, s2: -.2, u1: .85, l1: 1.42 + Math.sin(t * 9) * .07, u2: -.05, l2: .12 }),
  wave: (t, m) => mk({ tl: 0, hd: -.05, t1: .1, t2: -.12, s2: -.1, u1: 2.0, l1: 2.7 + Math.sin(t * 6) * .32, u2: .05, l2: .2 }),
  hands: () => mk({ tl: -.02, hd: -.05, t1: .1, t2: -.12, s2: -.1, u1: 2.75, l1: 3.0, u2: 2.65, l2: 2.95 }),
  bow: () => mk({ tl: .82, hd: 1.0, t1: .04, t2: -.06, s2: -.04, u1: .55, l1: .9, u2: -.1, l2: .05, bare: 1, prop: 'helmet' }),
  bareTop: () => mk({ tl: .02, hd: .06, t1: .06, t2: -.08, s2: -.05, u1: .3, l1: .85, u2: -.02, l2: .1, bare: 1, prop: 'helmet' }),
  smoke: (t, m) => { const d = Math.max(0, Math.sin(t * .55 + m.seed)) ** 8; return mk({ tl: .0, hd: -.04, t1: .12, t2: -.14, s2: -.12, u1: .25 + .35 * d, l1: 1.0 + 1.5 * d, u2: .05, l2: .25, prop: 'cig', gm: m.gun ? 2 : 0 }); },
  kick: (t, m) => { const k = m.kt || 0, a = lerp(-.9, 1.25, sstep(0, .5, k)); return mk({ tl: -.05, hd: .1, t1: a, s1: a - (k < .3 ? .9 : .1), t2: 0, s2: -.12, u1: -.6, l1: -.2, u2: .7, l2: 1.0 }); },
  whistle: () => mk({ tl: .02, hd: -.04, t1: .16, t2: -.14, s2: -.16, u1: .8, l1: 2.55, u2: .3, l2: 1.6 }),
  lead: (t, m) => { const o = POSE.run(t, m); o.u1 = 1.9; o.l1 = 2.15; o.gm = 0; return o; },
  bear(t, m) { const o = POSE.walk(t, m); if (Math.abs(m.vx) < .05) { o.t1 = .16; o.s1 = -.06; o.t2 = -.14; o.s2 = -.3; } return Object.assign(o, { tl: .16, hd: .08, u1: .06, l1: .12, u2: .06, l2: .12, gm: 0 }); },
  lie: (t, m) => mk({ g: 0, py: .1, tl: -1.52, hd: -1.42 + Math.sin(t * 1.4) * .03, t1: 1.52, s1: 1.52, t2: 1.5, s2: 1.5, u1: 1.34, l1: 1.9, u2: 1.5, l2: 1.5 })
};
const PKEYS = Object.keys(NEUTRAL);
function blendPose(cur, tgt, k) { if (!cur) return Object.assign({ hop: 0 }, tgt); for (const q of PKEYS) cur[q] += (tgt[q] - cur[q]) * k; cur.hop = lerp(cur.hop || 0, tgt.hop || 0, k); cur.gm = tgt.gm; cur.prop = tgt.prop; cur.bare = tgt.bare; return cur; }

/* ---------- parts ---------- */
function drawGun(c, x, y, a, mode, bay) {
  c.save(); c.translate(x, y); c.rotate(-a);
  if (mode === 3) c.translate(.34, -.01); else if (mode === 4) c.translate(.2, 0); else c.translate(.12, 0);
  c.fillStyle = WOOD.s; c.beginPath(); c.moveTo(-.5, -.012); c.lineTo(-.5, .085); c.lineTo(-.25, .04); c.lineTo(-.1, .035); c.lineTo(.5, .02); c.lineTo(.5, -.026); c.lineTo(-.16, -.03); c.lineTo(-.28, -.018); c.closePath(); c.fill();
  c.fillStyle = WOOD.b; c.fillRect(-.12, -.026, .6, .022);
  c.fillStyle = STEEL.s; c.fillRect(.46, -.028, .13, .035); c.fillRect(-.14, .03, .1, .055);
  c.fillStyle = STEEL.b; c.fillRect(-.15, -.044, .16, .02);
  if (bay) { c.fillStyle = '#dfe5e6'; c.beginPath(); c.moveTo(.56, -.014); c.lineTo(.98, .0); c.lineTo(.56, .012); c.closePath(); c.fill(); }
  c.restore();
}
function drawHat(c, kind, sk) {   // in head space: centre of skull at 0,0, face toward +x
  const t = HATC[kind]; if (!t) { return; }
  if (kind === 'cap' || kind === 'field') {
    c.fillStyle = t.s; c.beginPath(); c.moveTo(-.118, -.03); c.quadraticCurveTo(-.175, -.13, -.085, -.15); c.lineTo(.1, -.158); c.quadraticCurveTo(.155, -.13, .12, -.06); c.lineTo(.108, -.036); c.closePath(); c.fill();
    c.fillStyle = t.b; c.beginPath(); c.moveTo(-.1, -.075); c.quadraticCurveTo(-.15, -.13, -.075, -.146); c.lineTo(.09, -.152); c.quadraticCurveTo(.135, -.125, .11, -.082); c.closePath(); c.fill();
    if (kind === 'field') { c.fillStyle = '#8e2f26'; c.fillRect(-.108, -.074, .222, .032); }
    else { c.fillStyle = '#2f2620'; c.beginPath(); c.moveTo(.085, -.052); c.quadraticCurveTo(.17, -.048, .19, -.012); c.quadraticCurveTo(.13, -.03, .085, -.03); c.closePath(); c.fill(); c.fillStyle = '#c9a552'; c.fillRect(.094, -.088, .02, .022); }
  } else if (kind === 'brodie' || kind === 'brodieBag') {
    c.fillStyle = t.s; c.beginPath(); c.ellipse(.005, -.062, .205, .034, -.05, 0, TAU); c.fill();
    c.fillStyle = t.b; c.beginPath(); c.moveTo(-.135, -.066); c.bezierCurveTo(-.13, -.2, .135, -.205, .14, -.074); c.closePath(); c.fill();
    c.fillStyle = t.l; c.beginPath(); c.ellipse(.055, -.142, .05, .017, .3, 0, TAU); c.fill();
    c.fillStyle = t.s; c.beginPath(); c.ellipse(.012, -.058, .2, .021, -.05, 0, PI); c.fill();
  } else if (kind === 'pickel') {
    c.fillStyle = t.s; c.beginPath(); c.moveTo(-.16, -.0); c.quadraticCurveTo(-.15, -.19, .0, -.19); c.quadraticCurveTo(.125, -.185, .13, -.06); c.lineTo(.18, -.03); c.lineTo(.1, -.034); c.lineTo(-.1, -.03); c.closePath(); c.fill();
    c.fillStyle = t.b; c.beginPath(); c.moveTo(-.12, -.05); c.quadraticCurveTo(-.11, -.175, .008, -.178); c.quadraticCurveTo(.108, -.172, .115, -.066); c.closePath(); c.fill();
    c.fillStyle = t.s; c.beginPath(); c.moveTo(-.026, -.18); c.lineTo(.0, -.262); c.lineTo(.026, -.18); c.closePath(); c.fill();
  } else if (kind === 'stahl') {
    c.fillStyle = t.s; c.beginPath(); c.moveTo(-.178, .035); c.quadraticCurveTo(-.15, -.02, -.146, -.06); c.bezierCurveTo(-.14, -.21, .13, -.215, .14, -.07); c.lineTo(.18, -.028); c.lineTo(.06, -.035); c.lineTo(.03, .02); c.quadraticCurveTo(-.08, .035, -.178, .035); c.closePath(); c.fill();
    c.fillStyle = t.b; c.beginPath(); c.moveTo(-.135, -.03); c.bezierCurveTo(-.13, -.195, .115, -.2, .124, -.072); c.quadraticCurveTo(0, -.04, -.135, -.03); c.closePath(); c.fill();
    c.fillStyle = t.l; c.beginPath(); c.ellipse(.04, -.147, .05, .016, .3, 0, TAU); c.fill();
  } else if (kind === 'fez') {
    c.fillStyle = t.s; c.beginPath(); c.moveTo(-.115, -.045); c.lineTo(-.095, -.185); c.lineTo(.07, -.19); c.lineTo(.1, -.06); c.closePath(); c.fill();
    c.fillStyle = t.b; c.beginPath(); c.moveTo(-.09, -.065); c.lineTo(-.076, -.18); c.lineTo(.062, -.184); c.lineTo(.09, -.074); c.closePath(); c.fill();
    c.strokeStyle = '#2b3a55'; c.lineWidth = .014; c.beginPath(); c.moveTo(-.02, -.19); c.quadraticCurveTo(-.13, -.18, -.14, -.06); c.stroke();
  } else if (kind === 'wool') {
    const o = (d, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(.082 - d, -.112 + d); c.quadraticCurveTo(.0, -.175 + d, -.085 + d, -.125 + d); c.quadraticCurveTo(-.15 + d, -.05, -.12 + d, .06); c.lineTo(-.08 + d, .15); c.lineTo(.07 - d, .16); c.quadraticCurveTo(.1 - d, .13, .07 - d, .1); c.quadraticCurveTo(.02 - d, .06, .036 - d, -.02); c.quadraticCurveTo(.05 - d, -.07, .098 - d, -.08); c.closePath(); c.fill(); }; o(0, t.s); o(.018, t.b);
  }
}
function drawHead(c, m, p) {
  const k = m.kit, t = SKIN[k.skin || 'a'], hat = p.bare ? null : k.hat;
  /* skull, jaw and nose in profile */
  if (k.mask === 'hood') {
    const h = HATC.hood; c.fillStyle = h.s; c.beginPath(); c.moveTo(-.12, -.08); c.quadraticCurveTo(-.1, -.165, .02, -.16); c.quadraticCurveTo(.13, -.15, .125, -.02); c.quadraticCurveTo(.125, .1, .1, .2); c.lineTo(-.13, .2); c.closePath(); c.fill();
    c.fillStyle = h.b; c.beginPath(); c.moveTo(-.09, -.08); c.quadraticCurveTo(-.07, -.145, .02, -.142); c.quadraticCurveTo(.11, -.13, .108, -.02); c.quadraticCurveTo(.105, .09, .08, .18); c.lineTo(-.1, .18); c.closePath(); c.fill();
    c.fillStyle = '#23211d'; c.beginPath(); c.arc(.085, -.02, .036, 0, TAU); c.fill(); c.fillStyle = '#8fa09a'; c.beginPath(); c.arc(.09, -.03, .014, 0, TAU); c.fill(); drawHat(c, hat, t); return;
  }
  c.fillStyle = t.s; c.beginPath(); c.moveTo(-.108, -.03); c.quadraticCurveTo(-.11, -.135, .0, -.135); c.quadraticCurveTo(.09, -.13, .098, -.05); c.lineTo(.102, -.022); c.lineTo(.14, .026); c.lineTo(.108, .04); c.lineTo(.113, .058); c.lineTo(.103, .07); c.lineTo(.107, .098); c.quadraticCurveTo(.075, .13, .035, .118); c.lineTo(-.045, .085); c.quadraticCurveTo(-.1, .05, -.108, -.03); c.closePath(); c.fill();
  c.fillStyle = t.b; c.beginPath(); c.moveTo(-.05, -.04); c.quadraticCurveTo(-.03, -.12, .03, -.12); c.quadraticCurveTo(.085, -.115, .09, -.045); c.lineTo(.096, -.02); c.lineTo(.132, .024); c.lineTo(.1, .034); c.lineTo(.1, .085); c.quadraticCurveTo(.07, .108, .038, .09); c.quadraticCurveTo(-.03, .05, -.05, -.04); c.closePath(); c.fill();
  /* hair, ear, eye, whiskers */
  c.fillStyle = k.hair || '#4a3524'; c.beginPath(); c.moveTo(-.112, .0); c.quadraticCurveTo(-.122, -.14, .0, -.142); if (hat) { c.lineTo(.0, -.06); c.quadraticCurveTo(-.05, -.05, -.05, .015); } else { c.quadraticCurveTo(.085, -.142, .098, -.078); c.quadraticCurveTo(.03, -.085, -.02, -.055); c.lineTo(-.04, .0); } c.lineTo(-.075, .05); c.closePath(); c.fill();
  c.fillStyle = t.s; c.beginPath(); c.ellipse(-.018, .008, .019, .03, 0, 0, TAU); c.fill();
  c.fillStyle = '#2a201a'; c.beginPath(); c.ellipse(.077, -.012, .011, .014, 0, 0, TAU); c.fill(); c.fillRect(.056, -.042, .04, .01);
  if (k.stache) { c.fillStyle = k.hair || '#4a3524'; c.beginPath(); c.ellipse(.099, .049, .03, .013, .15, 0, TAU); c.fill(); }
  if (k.specs) { c.strokeStyle = '#d8cfa9'; c.lineWidth = .008; c.beginPath(); c.arc(.08, -.01, .026, 0, TAU); c.moveTo(.055, -.012); c.lineTo(-.01, -.01); c.stroke(); }
  if (k.mask === 'pad') { c.fillStyle = '#d9d2bd'; c.beginPath(); c.moveTo(.05, .005); c.lineTo(.145, .012); c.lineTo(.125, .1); c.lineTo(.05, .11); c.closePath(); c.fill(); c.strokeStyle = '#d9d2bd'; c.lineWidth = .016; c.beginPath(); c.moveTo(.06, .02); c.lineTo(-.1, -.03); c.stroke(); }
  drawHat(c, hat, t);
}
function drawProp(c, kind, hx, hy, a, m) {
  c.save(); c.translate(hx, hy);
  if (kind === 'cutters') { c.rotate(-a + PI / 2 - .2); c.fillStyle = '#3c3f40'; c.fillRect(0, -.02, .26, .014); c.fillRect(0, .01, .26, .014); c.fillStyle = '#8b9092'; c.beginPath(); c.moveTo(.25, -.03); c.lineTo(.36, -.008); c.lineTo(.25, .03); c.closePath(); c.fill(); }
  else if (kind === 'mug') { c.fillStyle = '#cfcabb'; c.fillRect(-.01, -.075, .075, .085); c.strokeStyle = '#cfcabb'; c.lineWidth = .014; c.beginPath(); c.arc(-.012, -.03, .024, PI / 2, PI * 1.5); c.stroke(); c.fillStyle = 'rgba(255,255,255,.16)'; const w = Math.sin(Game.t * 3) * .02; c.beginPath(); c.ellipse(.03 + w, -.15, .022, .06, w * 4, 0, TAU); c.fill(); }
  else if (kind === 'paper') { c.rotate(-.35); c.fillStyle = '#e9e0c6'; c.fillRect(-.03, -.035, .17, .11); c.fillStyle = 'rgba(60,50,40,.55)'; for (let i = 0; i < 4; i++) c.fillRect(-.012, -.018 + i * .022, .12 - (i % 2) * .03, .005); }
  else if (kind === 'organ') { c.fillStyle = '#b9bec0'; c.fillRect(-.03, -.03, .09, .038); c.fillStyle = '#5b4632'; c.fillRect(-.03, -.016, .09, .012); }
  else if (kind === 'shirt') { c.fillStyle = '#b8b39c'; c.beginPath(); c.moveTo(-.14, -.06); c.lineTo(.12, -.09); c.lineTo(.15, .16); c.lineTo(.04, .2); c.lineTo(-.1, .17); c.closePath(); c.fill(); c.fillStyle = '#8f8a74'; c.fillRect(-.03, -.06, .012, .24); }
  else if (kind === 'pan') { c.fillStyle = '#2c2a29'; c.fillRect(0, -.012, .26, .018); c.beginPath(); c.ellipse(.36, 0, .13, .034, 0, 0, TAU); c.fill(); c.fillStyle = '#c0664a'; c.fillRect(.29, -.018, .06, .016); c.fillStyle = '#d98a62'; c.fillRect(.37, -.018, .06, .016); }
  else if (kind === 'shovel') { c.rotate(.78 - (a - 1.2) * .5); c.fillStyle = WOOD.b; c.fillRect(-.35, -.014, 1.0, .028); c.fillStyle = '#6c7073'; c.beginPath(); c.moveTo(.6, -.09); c.lineTo(.8, -.08); c.quadraticCurveTo(.92, 0, .8, .08); c.lineTo(.6, .09); c.closePath(); c.fill(); }
  else if (kind === 'helmet') { c.translate(.04, .08); c.rotate(PI); drawHat(c, m.kit.hat || 'stahl'); }
  else if (kind === 'cig') { c.fillStyle = '#efe9d8'; c.fillRect(.02, -.012, .06, .012); c.fillStyle = '#ff9a4d'; c.fillRect(.078, -.013, .014, .014); }
  else if (kind === 'bomb') { c.fillStyle = '#3e4436'; c.beginPath(); c.ellipse(0, -.05, .04, .054, 0, 0, TAU); c.fill(); }
  c.restore();
}

/* the figure itself, feet at 0,0, facing +x, in metres (y grows downward) */
function figure(c, m, p) {
  const k = m.kit, K = KITS[k.n || 'br'], coat = k.coat, tn = coat ? K.coat : K.tunic;
  let py = p.py;
  const th = .43, sh = .43, fl = .075;
  if (p.g > .01) { const a = Math.cos(p.t1) * th + Math.cos(p.s1) * sh, b = Math.cos(p.t2) * th + Math.cos(p.s2) * sh; py = lerp(p.py, Math.max(a, b) + fl + (p.hop || 0) * Math.abs(Math.sin((m.ph || 0) * TAU)), p.g); }
  const P = [p.px, -py], C = up(P[0], P[1], p.tl, .47), N = up(P[0], P[1], p.tl, .55);
  const leg = (t, s, f, far) => {
    const q = dn(P[0] + (far ? -.015 : .012), P[1], t, th), a = dn(q[0], q[1], s, sh);
    limb(c, P[0], P[1] - .01, .098, q[0], q[1], .07, K.legs, far);
    limb(c, q[0], q[1], .066, a[0], a[1], .05, K.wrap, far);
    if (K.wrap !== K.boot && !far) { c.strokeStyle = K.wrap.s; c.lineWidth = .011; c.beginPath(); for (let i = 1; i < 5; i++) { const u = i / 5, x = lerp(q[0], a[0], u), y = lerp(q[1], a[1], u); c.moveTo(x - .05, y + .018); c.lineTo(x + .05, y - .018); } c.stroke(); }
    c.save(); c.translate(a[0], a[1]); c.rotate(-s * .85 + f * .6);
    c.fillStyle = far ? K.boot.fs : K.boot.s; c.beginPath(); c.moveTo(-.055, -.05); c.lineTo(.045, -.05); c.lineTo(.07, .005); c.quadraticCurveTo(.175, .02, .175, .062); c.lineTo(.17, .078); c.lineTo(-.06, .078); c.closePath(); c.fill();
    if (!far) { c.fillStyle = K.boot.b; c.beginPath(); c.moveTo(-.035, -.04); c.lineTo(.035, -.04); c.lineTo(.06, .012); c.quadraticCurveTo(.14, .02, .15, .045); c.lineTo(-.04, .045); c.closePath(); c.fill(); }
    c.restore(); return q;
  };
  const S1 = up(P[0], P[1], p.tl, .46);
  const arm = (u, l, far) => {
    const s = [S1[0] + (far ? .02 : -.012), S1[1] + .012], e = dn(s[0], s[1], u, .285), h = dn(e[0], e[1], l, .25);
    limb(c, s[0], s[1], .07, e[0], e[1], .053, tn, far); limb(c, e[0], e[1], .052, h[0], h[1], .042, tn, far);
    const t = SKIN[k.skin || 'a']; const g = dn(h[0], h[1], l, .045); c.fillStyle = far ? t.fb : t.b; c.beginPath(); c.arc(g[0], g[1], .04, 0, TAU); c.fill();
    return g;
  };
  const farHand = [0, 0];
  if (p.gm === 2) { c.save(); const q = up(P[0], P[1], p.tl, .3); drawGun(c, q[0] - .15, q[1], PI / 2 + .16 - p.tl, 1, false); c.restore(); }
  const h2 = arm(p.u2, p.l2, true); farHand[0] = h2[0]; farHand[1] = h2[1];
  if (k.pack && !m.noPack) { const q = up(P[0], P[1], p.tl, .33); c.save(); c.translate(q[0], q[1]); c.rotate(p.tl); c.fillStyle = K.webS; c.fillRect(-.31, -.17, .2, .32); c.fillStyle = K.web; c.fillRect(-.295, -.15, .17, .27); c.fillStyle = K.webS; c.fillRect(-.24, -.15, .02, .27); c.restore(); }
  const q2 = leg(p.t2, p.s2, p.f2, true), q1 = leg(p.t1, p.s1, p.f1, false);
  /* skirts of the tunic, or a greatcoat to the knee */
  { const L = coat ? .86 : .4, a = [lerp(P[0], q1[0], L), lerp(P[1], q1[1], L)], b = [lerp(P[0], q2[0], L), lerp(P[1], q2[1], L)]; const f = a[0] > b[0] ? a : b, r = a[0] > b[0] ? b : a; const w = coat ? .125 : .11;
    const wa = up(P[0], P[1], p.tl, .06), nx = Math.cos(p.tl), ny = Math.sin(p.tl);
    const quad = (o, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(wa[0] - nx * (w + .01 - o), wa[1] - ny * (w - o)); c.lineTo(wa[0] + nx * (w + .01 - o), wa[1] + ny * (w - o)); c.lineTo(f[0] + w * .85 - o, f[1] + .02); c.lineTo(r[0] - w * .85 + o, r[1] + .035); c.closePath(); c.fill(); };
    if (Math.abs(p.tl) < 1.1 || coat) { quad(0, tn.s); quad(.028, tn.b); } }
  /* body */
  limb(c, P[0], P[1] - .02, .122, C[0], C[1], .138, tn, false);
  { c.save(); const q = up(P[0], P[1], p.tl, .05); c.translate(q[0], q[1]); c.rotate(p.tl);
    c.fillStyle = K.webS; c.fillRect(-.128, -.022, .256, .05); c.fillStyle = K.web; c.fillRect(-.12, -.018, .24, .036);
    if (k.n !== 'de') { c.strokeStyle = K.web; c.lineWidth = .036; c.beginPath(); c.moveTo(.055, -.02); c.lineTo(.005, -.44); c.stroke(); c.fillStyle = K.web; for (const x of [.03, .085]) c.fillRect(x, -.085, .046, .066); c.fillStyle = K.webS; c.fillRect(.03, -.056, .1, .008); }
    else { c.fillStyle = K.webS; c.fillRect(.02, -.012, .1, .062); c.fillStyle = '#b9bcae'; c.fillRect(.108, -.012, .02, .026); }
    c.fillStyle = k.n === 'de' ? '#4a5049' : '#6d6a52'; c.beginPath(); c.ellipse(-.075, .075, .05, .066, 0, 0, TAU); c.fill();
    if (k.box) { c.fillStyle = K.webS; c.fillRect(.02, -.34, .15, .17); c.fillStyle = K.web; c.fillRect(.03, -.33, .13, .145); }
    if (k.brass) { c.fillStyle = '#d9b85f'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(.105, -.12 - i * .1, .011, 0, TAU); c.fill(); } }
    c.restore(); }
  /* neck, scarf, head */
  { const t = SKIN[k.skin || 'a'], nt = up(N[0], N[1], lerp(p.tl, p.hd, .5), .07); c.fillStyle = t.s; c.beginPath(); capsule(c, N[0], N[1] + .02, .055, nt[0], nt[1], .05); c.fill();
    if (k.scarf) { c.fillStyle = mix(k.scarf, '#000000', .35); c.beginPath(); c.ellipse(N[0] + .01, N[1] + .008, .1, .056, p.tl, 0, TAU); c.fill(); c.fillStyle = k.scarf; c.beginPath(); c.ellipse(N[0] + .015, N[1] - .004, .088, .04, p.tl, 0, TAU); c.fill(); }
    else { c.fillStyle = tn.s; c.beginPath(); c.ellipse(N[0], N[1] + .02, .085, .036, p.tl, 0, TAU); c.fill(); }
    const hc = up(nt[0], nt[1], p.hd, .095); c.save(); c.translate(hc[0], hc[1]); c.rotate(p.hd); c.scale(1.12, 1.12); drawHead(c, m, p); c.restore(); }
  if (m.over) { c.save(); c.translate(C[0] - .05, C[1] - .09); m.over(c); c.restore(); }
  if (p.gm === 1 || p.gm === 4) { const s = S1, e = dn(s[0], s[1], p.u1, .285), h = dn(e[0], e[1], p.l1, .29); drawGun(c, h[0] + p.gx, p.tl > 1 ? Math.min(h[1], -.075) : h[1] + .01, p.ga, p.gm, m.bay); }
  if (p.gm === 3) drawGun(c, S1[0] + .1, S1[1] + .0, p.ga, 3, m.bay);
  const h1 = arm(p.u1, p.l1, false);
  if (p.prop) drawProp(c, p.prop, h1[0], h1[1], p.l1, m);
  m.hand = h1; m.head = [N[0], N[1] - .2];
}

/* draw a man on the world, with a thin edge of light toward whatever is lighting him */
const FIGB = { a: null, b: null, k: 0 };
function drawMan(c, m, sx, sy, S, lite) {
  const p = m.p; if (!p) return;
  const w = 3.9, h = 3.1, ox = 1.95, oy = 2.3, W = Math.ceil(w * S), H = Math.ceil(h * S);
  if (FIGB.k !== S) { FIGB.a = newCanvas(W, H); FIGB.b = newCanvas(W, H); FIGB.k = S; }
  const put = q => { q.translate(ox * S, oy * S); q.scale(S * (m.dir || 1), S); const lie = clamp(Math.abs(p.tl) - .6, 0, .8) / .8, ro = (m.rot || 0) * (m.dir || 1) - (m.tilt || 0) * lie * (m.dir || 1); if (ro) q.rotate(ro); if (m.sink) { q.beginPath(); q.rect(-2, -3, 4, 3.005 - 0); q.clip(); q.translate(0, m.sink); } figure(q, m, p); };
  if (!lite || lite.a <= .02) { c.save(); c.translate(sx - ox * S, sy - oy * S); if (m.alpha != null) c.globalAlpha *= m.alpha; put(c); c.restore(); return; }
  const A = FIGB.a.getContext('2d'), B = FIGB.b.getContext('2d');
  A.setTransform(1, 0, 0, 1, 0, 0); A.clearRect(0, 0, W, H); A.save(); put(A); A.restore();
  const X = Math.round(sx - ox * S), Y = Math.round(sy - oy * S);
  c.save(); if (m.alpha != null) c.globalAlpha *= m.alpha; c.drawImage(FIGB.a, X, Y);
  const d = Math.max(1.2, .02 * S);
  B.setTransform(1, 0, 0, 1, 0, 0); B.globalCompositeOperation = 'source-over'; B.clearRect(0, 0, W, H); B.drawImage(FIGB.a, 0, 0);
  B.globalCompositeOperation = 'source-in'; B.fillStyle = lite.c; B.fillRect(0, 0, W, H);
  B.globalCompositeOperation = 'destination-out'; B.drawImage(FIGB.a, -lite.x * d, -lite.y * d);
  c.globalAlpha *= lite.a; c.globalCompositeOperation = 'lighter'; c.drawImage(FIGB.b, X, Y); c.restore();
}
let manSeed = 1;
const newMan = o => Object.assign({ x: 0, y: 0, dir: 1, vx: 0, ph: Math.random(), seed: (manSeed++ * 1.713) % 6.28, gun: true, kit: { n: 'br', hat: 'cap' }, act: 'stand', p: null, rot: 0 }, o);
function animate(m, dt, rate = 13) { const f = POSE[m.act] || POSE.stand; m.p = blendPose(m.p, f(Game.t, m), 1 - Math.exp(-rate * dt)); }
