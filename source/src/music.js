// the score: a slow theme that is only whole when the names are read
import * as S from './audio.js';
import { G } from './core.js';
let H = {},
  on = null,
  LP = {};
const L = {};
let lp = null;
export async function load(names) {
  await (lp =
    lp ||
    S.get('a/m.json')
      .then(r => r.json())
      .then(j => (LP = j))
      .catch(() => {}));
  for (const n of names) {
    try {
      L[n] = await S.get('a/m_' + n + '.mp3').then(r => r.arrayBuffer());
    } catch (e) {}
  }
}
// unpack what has arrived. may be called again while it is still at work
export async function ready() {
  for (const n in L) {
    const q = L[n];
    L[n] = null;
    if (q)
      try {
        S.add('m_' + n, await S.A.ctx.decodeAudioData(q));
      } catch (e) {}
  }
}
export const score = {
  play(n, o = {}) {
    if (!S.has('m_' + n)) return null;
    if (o.solo !== false && on && on.n != n) on.h.stop(o.x || 1.5);
    const q = LP[n];
    const h = S.play('m_' + n, {
      bus: 'music',
      vol: o.vol ?? 0.8,
      loop: !!o.loop,
      fade: o.fade || 0.02,
      keep: true,
      ls: q && o.loop ? q[0] : 0,
      le: q && o.loop ? q[0] + q[1] : 0,
      off: q && o.loop ? q[0] : o.off || 0,
    });
    if (!h) return null;
    const e = { n, h };
    if (o.solo !== false) on = e;
    H[n] = h;
    return h;
  },
  stop(t = 1.5) {
    if (on) {
      on.h.stop(t);
      on = null;
    }
  },
  death(k) {
    const n = 'd' + Math.min(8, ((k - 1) % 8) + 1);
    score.stop(0.4);
    const h = S.play('m_' + n, { bus: 'music', vol: 0.85, keep: true });
    if (h) on = { n, h };
  },
};
