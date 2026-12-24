// time, waiting, and the shared state of the game
export const G = {
  t: 0,
  dt: 0,
  real: 0,
  slow: 1,
  paused: false,
  chapter: 0,
  mode: 'title',
  men: 803,
  played: [],
  me: 0,
  seed: 7,
  diff: 1,
  flags: {},
  q: 1,
  test: false,
  ents: [],
};
export class Skip extends Error {}
let tok = 0,
  waits = [];
export const token = () => tok;
export function cut() {
  tok++;
  const w = waits;
  waits = [];
  for (const q of w) q.no(new Skip('skip'));
}
export function step() {
  if (!waits.length) return;
  const w = waits;
  waits = [];
  for (const q of w) {
    let done = false;
    try {
      done = q.f();
    } catch (e) {
      q.no(e);
      continue;
    }
    if (done) q.ok(done);
    else waits.push(q);
  }
}
export const until = (f, max) => {
  const t = G.t + (max || 1e9),
    k = tok;
  return new Promise((ok, no) => {
    waits.push({ f: () => f() || (G.t >= t ? 'late' : false), ok: v => (k == tok ? ok(v) : no(new Skip('skip'))), no });
  });
};
export const wait = s => {
  const t = G.t + s;
  return until(() => G.t >= t);
};
// things that run every frame until they return false
const run = new Set();
export const every = f => {
  run.add(f);
  return () => run.delete(f);
};
export function runAll(dt) {
  for (const f of [...run]) {
    // one broken helper is dropped. it must never stop the whole picture
    try {
      if (f(dt) === false) run.delete(f);
    } catch (e) {
      run.delete(f);
      console.error(e.stack || e);
      G.err = String(e.stack || e);
    }
  }
}
export const clearRun = () => run.clear();
// after a cut the old scene still has to put its things away. wait for that before setting a new one
export async function settle() {
  for (let i = 0; i < 60; i++) await null;
}
// smooth a value over time
export const tween = (s, f, ease = x => x * x * (3 - 2 * x)) => {
  const a = G.t;
  return until(() => {
    const k = Math.min(1, (G.t - a) / s);
    f(ease(k));
    return k >= 1;
  });
};
