// spoken lines: who says them, from where, with mouths that move and words on the screen
import { G, until, wait, every, token, Skip } from './core.js';
import * as S from './audio.js';
import * as U from './ui.js';
import { P } from './player.js';
import { clamp } from './util.js';
let LN = {},
  pk = null;
export const WHO = {
  sgt: 'Sergeant Cole',
  bert: 'Bert',
  wilf: 'Wilf',
  lt: 'Lieutenant',
  cpl: 'Corporal',
  manA: '',
  manB: '',
  manC: '',
  manD: '',
  clerk: '',
  ger: '',
  boy: '',
};
export async function load(url = 'a/voice') {
  try {
    const j = await S.get(url + '.json').then(r => r.json());
    LN = j;
    pk = await S.get(url + '.mp3').then(r => r.arrayBuffer());
  } catch (e) {
    console.warn('no voices', e);
  }
}
export async function ready() {
  if (!pk) return;
  const J = {};
  for (const k in LN) {
    if (LN[k].no) continue;
    J['v_' + k] = [LN[k].s, LN[k].d, 1];
    if (LN[k].e) S.env[k] = LN[k].e;
  }
  await S.decode({ a: pk, j: J });
  pk = null;
}
export const text = k => (LN[k] ? LN[k].t : '');
export const has = k => !!LN[k];
let cur = null;
const talkers = new Set();
// speak a line. from: a man (his mouth moves) or a point; returns when it ends
export async function say(id, o = {}) {
  const l = LN[id];
  if (!l) {
    console.warn('line?', id);
    return;
  }
  const m = o.from;
  const src = m ? m.pos || [m.x, m.y + (m.low ? 0.4 : 1.55), m.z] : null;
  const d = l.d || 1.5;
  const h = S.play('v_' + id, {
    bus: l.w == 'clerk' ? 'self' : 'voice',
    vol: o.vol ?? 1,
    pos: src,
    ref: o.ref || (l.m == 'shout' ? 14 : 3.2),
    roll: o.roll || 0.7,
    trench: P.world == 'trench' ? 0.35 : 0,
    rev: l.m == 'shout' ? 0.5 : 0.15,
    air: o.air || 220,
    keep: true,
  });
  const t0 = G.t + (o.delay || 0);
  const w = o.name === undefined ? WHO[l.w] : o.name;
  const sid = o.nosub ? 0 : subs(w, l, d);
  const e = { id, m, t0, d, h };
  talkers.add(e);
  if (!o.bg) cur = e;
  S.duck(o.bg ? 0.4 : 1);
  try {
    if (o.async) return e;
    await until(() => G.t >= t0 + d + (o.gap ?? 0.18));
  } finally {
    if (!o.async) {
      end(e);
      if (sid && d > 1.7) U.unsub(SUBS[sid] || sid); // very short lines stay up long enough to read
    }
  }
  return e;
}
// long speeches are shown a sentence or two at a time
function subs(w, l, d) {
  if (l.t2 || l.t.length < 100) return U.sub(w, l.t2 ? l.t + ' <i>(' + l.t2 + ')</i>' : l.t, Math.max(d + 0.5, 2.3));
  const S0 = l.t.match(/[^.?!]+[.?!]+\s*/g) || [l.t],
    C = [];
  for (const q of S0) {
    if (C.length && (C[C.length - 1] + q).length < 96) C[C.length - 1] += q;
    else C.push(q);
  }
  const n = l.t.length,
    t0 = G.t,
    k = token();
  let a = 0;
  const first = U.sub(w, C[0].trim(), (d * C[0].length) / n + (C.length > 1 ? 0.05 : 0.5));
  a = C[0].length;
  let i = 1,
    last = first;
  every(() => {
    if (token() != k || i >= C.length || !U.isSub(last)) return false;
    if (G.t < t0 + (d * a) / n) return;
    last = U.sub(w, C[i].trim(), (d * C[i].length) / n + 0.4);
    a += C[i].length;
    i++;
    SUBS[first] = last;
  });
  SUBS[first] = first;
  return first;
}
const SUBS = {};
function end(e) {
  talkers.delete(e);
  if (e.m && e.m.jaw !== undefined) e.m.jaw = 0;
  if (cur == e) cur = null;
  if (!talkers.size) S.duck(0);
}
export function stop() {
  for (const e of talkers) {
    e.h && e.h.stop(0.08);
    end(e);
  }
  U.unsub();
}
export function tick() {
  for (const e of [...talkers]) {
    const t = G.t - e.t0;
    // a man who is killed stops in the middle of the word
    if (t > e.d + 0.1 || (e.m && e.m.dead)) {
      e.h && e.m && e.m.dead && e.h.stop(0.1);
      end(e);
      continue;
    }
    if (e.m && e.m.jaw !== undefined && !e.m.dead) e.m.jaw = clamp(S.level(e.id, t) * 1.15);
  }
}
