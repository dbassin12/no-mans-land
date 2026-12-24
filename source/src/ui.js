// words on the screen. everything is sized for the back row of a classroom
import { G, until, wait } from './core.js';
import { I, press } from './input.js';
const $ = (id, html = '', cls = 'off') => {
  const d = document.createElement('div');
  d.id = id;
  d.className = cls;
  d.innerHTML = html;
  return d;
};
export const E = {};
let root;
export function init() {
  root = document.getElementById('ui');
  for (const k of ['men', 'hint', 'fact', 'ask', 'aim', 'name', 'card', 'roll', 'form', 'pick', 'sub', 'title', 'menu', 'cred']) root.appendChild((E[k] = $(k)));
  E.men.innerHTML = '<b>803</b><span>of 803 men still standing</span>';
}
const on = (e, v) => e.classList.toggle('off', !v);
export const show = (k, v = true) => on(E[k], v);
let subT = 0,
  hintT = 0,
  factT = 0,
  subId = 0;
export function sub(who, text, dur = 3) {
  E.sub.innerHTML = (who ? `<b>${who}:</b> ` : '') + text;
  on(E.sub, true);
  subT = G.t + dur;
  return ++subId;
}
export const isSub = id => id === subId;
export function unsub(id) {
  if (id === undefined) subId++;
  if (id === undefined || id == subId) {
    on(E.sub, false);
    subT = 0;
  }
}
export function hint(list, dur = 9) {
  E.hint.innerHTML = list
    .map(
      ([k, t]) =>
        `<span>${k
          .split(' ')
          .filter(Boolean)
          .map(q => `<kbd>${q}</kbd>`)
          .join(' ')} ${t}</span>`, // no key: just words
    )
    .join('');
  on(E.hint, true);
  hintT = G.t + dur;
}
export const unhint = () => {
  on(E.hint, false);
  hintT = 0;
};
export function ask(k, t) {
  if (!k) {
    on(E.ask, false);
    E.ask.t = '';
    return;
  }
  if (E.ask.t !== k + t) {
    E.ask.innerHTML = `<kbd>${k}</kbd><span>${t}</span>`;
    E.ask.t = k + t;
  }
  on(E.ask, true);
}
export function fact(t, dur = 8) {
  E.fact.innerHTML = t;
  on(E.fact, true);
  factT = G.t + dur;
}
export const unfact = () => {
  on(E.fact, false);
  factT = 0;
};
export function men(n) {
  E.men.firstChild.textContent = n;
}
export async function card(a, b, dur = 3.6) {
  E.card.innerHTML = `<div><h2>${a}</h2>${b ? `<p>${b}</p>` : ''}</div>`;
  on(E.card, true);
  await wait(dur);
  on(E.card, false);
}
export async function choose(q, a, b, note = '') {
  E.pick.innerHTML = `<h3>${q}</h3><div><button data-k="c1"><b>1</b><span>${a}</span></button><button data-k="c2"><b>2</b><span>${b}</span></button></div><p>${note || 'Class decides. Call it out, then press 1 or 2.'}</p>`;
  for (const e of E.pick.querySelectorAll('button')) e.onclick = () => press(e.dataset.k);
  on(E.pick, true);
  G.pick = true;
  let r = 0;
  const s0 = G.slow;
  try {
    await until(() => {
      if (I.hit.c1) r = 1;
      if (I.hit.c2) r = 2;
      return r;
    });
  } finally {
    on(E.pick, false);
    G.pick = false;
    G.slow = s0;
  }
  return r;
}
const RANK = { Private: 'Private', Corporal: 'Corporal', 'Lance Corporal': 'Lance Corporal' };
export function form(m, how) {
  const [rk, nm, age, job, home] = m;
  const no = String(2100 + ((nm.length * 977 + age * 131) % 6800));
  E.form.innerHTML = `<header><span>Territorial Force Record Office, London</span><span>Army Form B. 104—82</span></header><p>Sir or Madam,</p><p>It is my painful duty to inform you that a report has been received from the War Office notifying the death of:</p><div class="ln">No.<span>${no}</span></div><div class="ln">Rank<span>${rk}</span></div><div class="ln">Name<span>${nm}</span></div><div class="ln">Regiment<span>London Regiment (The Rangers)</span></div><p style="margin-top:.8em">which occurred in the Field, France, on the <em>1st July 1916.</em></p><p>The report is to the effect that he was <em>Killed in Action.</em></p>`;
  const jb = job.replace(/^an? /, '');
  E.form.innerHTML += `<div class="who">${age} years old. ${job[0].toUpperCase() + job.slice(1)} from ${home}.${how ? `<small>${how}</small>` : ''}</div>`;
  on(E.form, true);
}
export const unform = () => on(E.form, false);
export function name(a, b) {
  E.name.innerHTML = `<b>${a}</b><span>${b}</span>`;
  on(E.name, true);
}
export const unname = () => on(E.name, false);
export function roll(html) {
  E.roll.innerHTML = html;
  on(E.roll, true);
}
export const unroll = () => on(E.roll, false);
// a black page the class can talk about. it stays until someone presses a key
export async function page(html) {
  roll(html + '<p class="k"><kbd>SPACE</kbd> go on</p>');
  const t = G.t + 1.2;
  await until(() => G.t > t && (I.hit.use || I.hit.down || I.hit.click));
  unroll();
  await wait(0.9);
}
export function clear() {
  for (const k of ['sub', 'ask', 'hint', 'fact', 'card', 'pick', 'form', 'name', 'roll', 'men', 'aim']) on(E[k], false);
  subT = hintT = factT = 0;
}
export function tick() {
  if (subT && G.t > subT) {
    on(E.sub, false);
    subT = 0;
  }
  if (hintT && G.t > hintT) {
    on(E.hint, false);
    hintT = 0;
  }
  if (factT && G.t > factT) {
    on(E.fact, false);
    factT = 0;
  }
}
