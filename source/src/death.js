// when you die: the form, the name, and the next man
import { ST, F, K, T, fx, X, RD } from './stage.js';
import { G, until, wait, tween } from './core.js';
import * as PL from './player.js';
import { P } from './player.js';
import * as S from './audio.js';
import * as VO from './vo.js';
import * as UI from './ui.js';
import * as W from './war.js';
import { I } from './input.js';
import { fade, fadeBg } from './scene.js';
import { score } from './music.js';
import { clamp, lerp, rng, ss } from './util.js';
export const MEN = [
  ['Private', 'Thomas Reed', 19, 'a clerk', 'Islington'],
  ['Private', 'Frederick Hayes', 22, 'a postman', 'Hackney'],
  ['Lance Corporal', 'William Marsh', 27, 'a schoolteacher', 'Camden Town'],
  ['Private', 'Samuel Levy', 20, 'a tailor', 'Whitechapel'],
  ['Private', 'Arthur Pike', 18, 'a milkman', 'Deptford'],
  ['Private', 'George Nolan', 31, 'a bus driver', 'Fulham'],
  ['Private', 'Harold Finlay', 24, 'a goalkeeper', 'Leyton'],
  ['Corporal', 'Robert Dunn', 29, 'a baker', 'Bow'],
  ['Private', 'Stanley Webb', 17, 'an errand boy', 'Poplar'],
  ['Private', 'Albert Cross', 25, 'a railway porter', "King's Cross"],
  ['Private', 'Ernest Lowe', 21, 'a bank clerk', 'Croydon'],
  ['Private', 'Joseph Hart', 23, 'a printer', 'Holborn'],
  ['Private', 'Charles Bright', 26, 'a gardener', 'Kew'],
  ['Private', 'Henry Doyle', 20, 'a student', 'Hammersmith'],
];
const FACE = ['a', 'c', 'b', 'd', 'wilf', 'b', 'a', 'c', 'wilf', 'd', 'a', 'c', 'b', 'd'];
export const kindOf = i => 'brit/' + FACE[i % 14] + '/brodie';
export const cur = () => MEN[G.me % 14];
// what killed him, in one line under the letter
const HOW = {
  gun: 'Killed by a machine gun that fired about 500 bullets a minute.',
  wire: 'Caught on the barbed wire, then hit by a machine gun.',
  shell: 'Killed by a shell. Shells killed more men in this war than anything else.',
  sniper: 'Killed by a sniper who was waiting for a head to show.',
  fight: 'Killed in the German trench.',
};
// starting a part again, or going back to one, begins it as it began the first time: the same men lost, the same number standing
const was = {};
export function begin(part, fresh, men) {
  const raw = G.men,
    old = was[part];
  if (fresh && was.game === G.flags && was.part >= part) {
    const q = was[part] || { me: 0, played: [], men, f: {} };
    G.me = q.me;
    G.played = [...q.played];
    G.men = q.men;
    for (const k in G.flags) delete G.flags[k];
    Object.assign(G.flags, q.f);
  } else if (fresh) G.men = was.part === part && old && old.raw === raw ? old.men : Math.min(raw, men);
  if (was.game !== G.flags) for (const k in was) delete was[k];
  was.game = G.flags;
  was.part = part;
  was[part] = { raw, me: G.me, played: [...G.played], men: G.men, f: { ...G.flags } };
}
// the last of the fourteen names is hit, but never killed: nobody comes back from the dead
export const lastMan = () => G.played.length >= MEN.length - 1;
export async function intro(d = 3.6) {
  const m = cur();
  UI.name(`${m[0]} ${m[1]}`, `${m[2]}, ${m[3]} from ${m[4]}`);
  await wait(d);
  UI.unname();
}
// the letter home. returns once it has been read
export async function death(o = {}) {
  const m = cur(),
    i = G.me % 14;
  G.played.push(G.me++); // both at once, so that leaving in the middle of the letter cannot bring him back
  UI.show('men', false);
  UI.ask(null);
  UI.unhint();
  VO.stop();
  fx.dark = 1;
  S.bus('world', 0.05, 0.5);
  S.bus('amb', 0.05, 0.5);
  await wait(0.35);
  UI.form(m, HOW[o.why]);
  score && score.death(G.played.length);
  const first = G.played.length <= 2;
  let skip = false;
  const id = 'c' + String(i + 1).padStart(2, '0');
  try {
    if (first) {
      if (VO.has('c00')) await VO.say('c00', { nosub: true, name: '', vol: 0.9, gap: 0.1 });
    }
    if (VO.has(id)) await VO.say(id, { nosub: true, name: '', vol: 0.9, gap: 0.3 });
    const t = G.t + (first ? 1.0 : 0.9);
    await until(() => I.hit.use || I.hit.fire || I.hit.click || G.t > t);
  } finally {
    UI.unform();
  }
  await wait(0.55);
  if (o.stay) {
    S.bus('world', 1, 1);
    S.bus('amb', 1, 1);
  }
}
