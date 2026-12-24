// every file is asked for under a number made from its contents (build.mjs), so an old copy in the browser never mixes with a new one, and after an update only what changed is fetched again
import { DefaultLoadingManager } from 'three';
const f = window.fetch.bind(window),
  N = typeof FV == 'undefined' ? {} : FV,
  v = u => (/^[a-z]+:|\?/.test(u) ? u : u + '?v=' + (N[u] || VER));
export const net = { done: false, got: 0, need: typeof NEED == 'undefined' ? 0 : NEED }; // bytes that have arrived, and bytes to fetch before the start, for the loading bar
// read whole and counted here. when the school's wifi drops out half way, the file is simply asked for again
window.fetch = async (u, o) => {
  if (typeof u != 'string') return f(u, o);
  for (let i = 1; ; i++) {
    const c = [];
    let n = 0;
    try {
      const r = await f(v(u), o);
      if (r.status > 499) throw new Error(u + ' ' + r.status);
      if (!r.ok || !r.body) return r;
      if (net.done) c.push(await r.blob()); // the bar is gone: in one piece, so that a slow computer is not asked a hundred times
      else {
        const q = r.body.getReader();
        for (let a; !(a = await q.read()).done; ) {
          c.push(a.value);
          n += a.value.length;
          net.got += a.value.length;
        }
      }
      return new Response(new Blob(c), { headers: r.headers });
    } catch (e) {
      net.got -= n;
      if (i > 4) throw e;
      await new Promise(k => setTimeout(k, 700 * i));
    }
  }
};
DefaultLoadingManager.setURLModifier(v);
