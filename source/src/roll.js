// chapter 5. who answers
import { ST, F, K, T, fx, X, U } from './stage.js';
import { G, until, wait, every, tween } from './core.js';
import * as PL from './player.js';
import { P } from './player.js';
import * as S from './audio.js';
import { say, has } from './vo.js';
import * as UI from './ui.js';
import { I } from './input.js';
import { man, fade, fadeBg, face, clearCast, cast, cameBack } from './scene.js';
import * as W from './war.js';
import { bed, hush } from './trench.js';
import { MEN, kindOf, begin } from './death.js';
import { score } from './music.js';
import { clamp, lerp, rng } from './util.js';
const r = rng(7);
export async function roll() {
  UI.clear();
  W.reset();
  clearCast();
  hush(1);
  ST.light('dusk');
  U.uFogD.value = 0.005;
  fx.exp = 1.75;
  fx.sat = 0.72;
  fx.dark = 1;
  fx.blood = fx.hurt = fx.lens = 0;
  S.muffle(0);
  S.space(false);
  S.bus('world', 1, 0.5);
  S.bus('amb', 1, 0.5);
  begin(4, G.fresh, 286);
  G.men = 286;
  const X0 = 24,
    Z0 = 56;
  P.world = 'x';
  PL.place(X0, Z0, 0);
  P.world = 'x';
  P.free = false;
  P.fear = 0.2;
  P.wound = 0;
  ST.arms.show('none');
  P.pitch = 0.02;
  P.rail = {
    t: 0,
    d: 1e9,
    f: () => {
      P.x = X0;
      P.z = Z0;
      P.y = F.ground(X0, Z0);
      P.eye = 1.6;
      P.yaw = clamp(P.yaw, -1.25, 1.25);
      P.pitch = clamp(P.pitch, -0.5, 0.35);
    },
  };
  // what is left of the company, in a hollow square, with the spaces where the others used to stand
  const at = (dx, dz, yaw, k, c, o) =>
    man(k, X0 + dx, Z0 + dz, yaw, c, { y: F.ground(X0 + dx, Z0 + dz), mud: 0.7, blood: r() < 0.6 ? 1 : 0, wd: [r.s() * 0.1, r.r(0.9, 1.6), -0.1, 0.12], ...o });
  const cpl = at(-0.25, -3.3, Math.PI, 'brit/d/brodie', 'idle', { blood: 1, wd: [0.068, 1.7, -0.052, 0.026], mud: 0.62 });
  const L = cameBack(at);
  const wk = at(11, -17, Math.PI / 2, 'brit/b/brodie', 'walkhurt');
  every(dt => {
    if (wk.dead || !cast.has(wk)) return false;
    wk.x -= 0.6 * dt;
    wk.y = F.ground(wk.x, wk.z);
  });
  let bt = 3;
  every(dt => {
    if (P.world != 'x') return false;
    bt -= dt;
    if (bt < 0) {
      bt = r.r(3, 8);
      const x = X0 + r.s() * 120;
      S.play('boomf', { pos: [x, 2, -190], vol: 0.35, ref: 60, rev: 0.9 });
      fx.flash = Math.max(fx.flash, 0.035);
    }
  });
  bed('drum', 0.1, { t: 4 });
  bed('lark', 0);
  fadeBg(0, 3);
  UI.sub('', 'That evening, behind the British line', 4);
  score.play('roll', { vol: 0.85 });
  await wait(4.4);
  cpl.play('talk', 0.4);
  await say('r00', { from: cpl });
  await wait(1);
  const me = G.me % 14;
  let gz = 0;
  const gaze = [
    [-4.4, 1.5, -5.4],
    [4.6, 1.4, -6.6],
    [-4.2, 1.5, -8.4],
    [3.2, 0.5, -6.4],
  ];
  const list = [...new Set([...G.played.map(i => i % 14)])].filter(i => i != me).slice(-9); // the men the class has been
  const row = [...list, 'finch', 'barnes', 'cole', 'ashby', me];
  const NM = { finch: 'n06', barnes: 'n14', cole: 'n15', ashby: 'n16' };
  const GONE = { finch: 'Bert Finch', barnes: 'Wilf Barnes, 16', cole: 'Sergeant Cole', ashby: 'Lieutenant Ashby' };
  for (const n of row) {
    const id = typeof n == 'number' ? 'n' + String(n).padStart(2, '0') : NM[n];
    if (n === 6 && !has('n06b')) continue;
    cpl.play('talkb', 0.4);
    P.look0 = null;
    await say(n === 6 ? 'n06b' : id, { from: cpl });
    if (n !== me) {
      const q = gaze[gz++ % 4];
      P.look0 = [X0 + q[0], P.y + q[1], Z0 + q[2], 0.9];
    } else P.look0 = [cpl.x, P.y + 1.5, cpl.z, 1.6];
    if (n === me) {
      UI.ask('SPACE', 'Answer');
      await until(() => I.hit.down || I.hit.use || I.hit.click, 40);
      UI.ask(null);
      await say('r03', { from: { x: P.x + 0.2, z: P.z, y: P.y }, name: 'You' });
      await wait(1.2);
    } else if (n == 'finch' && G.flags.bert == 'stayed') {
      await wait(0.8);
      await say('r02', { from: L[3] });
      await wait(0.8);
    } else if (n == 'barnes' && G.flags.told) {
      await wait(0.8);
      await say('r01', { from: L[0] });
      await wait(0.8);
    } else {
      const m = typeof n == 'number' ? MEN[n] : null;
      UI.sub('', (m ? `${m[1]}, ${m[2]}, ${m[3]} from ${m[4]}` : GONE[n]) + '. No answer.', 3);
      await wait(3);
    }
  }
  P.look0 = [cpl.x, P.y + 1.5, cpl.z, 1.2];
  cpl.play('idle', 0.5);
  await wait(1.2);
  await say('r04', { from: cpl });
  await wait(1.8);
  UI.clear();
  await fade(1, 2.4);
  P.look0 = null;
  hush(2);
  await UI.page('<div class="n">803</div><p class="t">men of the Rangers were sent into the attack at Gommecourt on 1 July 1916.</p>');
  await UI.page('<div class="n">286</div><p class="t">came out. The other 517 were dead, wounded or missing.</p>');
  await UI.page(
    '<p class="t">By nine that evening the Germans had their trench back.<br><br>It was the first day of the Battle of the Somme. Across the whole front 57,470 British soldiers were killed, wounded or missing. 19,240 of them were dead.</p>',
  );
  await UI.page(
    '<p class="q">This attack was a diversion. Its job was to make the Germans shoot at these men and not at the main attack.</p><p class="s">The division\'s own history says so, in 1921: “the rôle of the 56th Division was to induce the enemy to shoot at them with as many guns as could be gathered together”</p>',
  );
  UI.roll('<p class="q">The army called it a diversion.<br>What would you call it?</p>');
  await wait(5);
  UI.E.roll.innerHTML += '<p class="k"><kbd>ENTER</kbd> about this game</p>';
  await until(() => I.hit.use || I.hit.down || I.hit.click);
  UI.unroll();
  score.stop(3);
}
