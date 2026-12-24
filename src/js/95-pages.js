/* The roll call, the title page, the album and the notes on what is true. */
const Ending = {
  roll(gone) {
    const s = Camp.s, ids = Object.keys(s.men), dead = ids.filter(id => s.men[id].st === 'dead'), alive = ids.filter(id => s.men[id].st !== 'dead'); Snd.stopMusic(); Snd.amb({ wind: .25, larks: gone ? 0 : .2 }); UI.off(); let skip = false;
    UI.page(n => {
      n.append(el('h1', '', gone ? 'The section is gone' : 'The roll is called')); n.append(el('p', '', gone ? 'There is nobody left to send. Headquarters will make a new section with the same number.' : 'That afternoon the names are read out. Those who are there, answer.'));
      const g = el('div', 'roll'), cells = ids.map(id => { const c = el('div', 'flip'), i = el('div', 'inn'), f = UI.face(id, id === 'jack' && s.men.jack.st === 'home' ? false : undefined), b = cardBack(2.2, s.men[id].st === 'dead' ? [first(MEN[id].name), MEN[id].name.split(' ')[1]] : null); f.style.width = b.style.width = '100%'; b.className = 'bk'; i.append(f, b); c.append(i, el('div', 'nm', '&nbsp;'), el('div', 'ft', '')); g.append(c); return [id, c]; }); n.append(g);
      const tail = el('div'); tail.style.visibility = 'hidden'; const big = el('div', 'big', `${alive.length} of ${ids.length} came home`); tail.append(big); tail.append(gone ? UI.signB('Try that chapter again', CH[s.ch].when, () => { UI.closePage(); Camp.retry(); }, 'main') : UI.signB('What became of them', '', () => this.after(ids, dead), 'main')); if (gone) tail.append(UI.signB('Title page', '', () => Title.open())); n.append(tail);
      (async () => { await wait(900); for (const [id, c] of cells) { if (!c.isConnected) return; const d = s.men[id].st === 'dead'; c.classList.add(d ? 'gone' : 'show'); c.querySelector('.nm').textContent = MEN[id].name; c.querySelector('.ft').textContent = d ? s.men[id].fate : s.men[id].st === 'home' ? s.men[id].fate : 'Here.'; if (d) Snd.clunk(); else Snd.paper(); if (!skip && !Loop.manual) await wait(d ? 1250 : 800); } if (!Loop.manual) await wait(500); tail.style.visibility = ''; const b = tail.querySelector('button'); if (b && !V.touch) b.focus({ preventScroll: true }); if (!skip) tail.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); })(); n.addEventListener('click', () => (skip = true), { once: true });
    }, { cls: 'solid' }); $('#fade').style.opacity = 0; $('#fade').style.pointerEvents = 'none'; if (!gone) { const b = Store.get('homeBest', 0); if (alive.length / ids.length > b) Store.set('homeBest', alive.length / ids.length); Store.del('save'); }
  },
  after(ids, dead) {
    const s = Camp.s, made = s.flags.made; Snd.organ(TUNE_LINE, 74, .045, .6); UI.page(n => {
      n.append(el('h1', '', 'Afterward')); if (made === true) n.append(el('p', '', 'The message got there. Nobody in the forward post was hurt that morning. On other parts of the line, men were killed until the last minute.')); if (made === false) n.append(el('p', '', 'The message didn’t get there in time. The attack went in at two minutes to eleven. The crossroads would have been theirs at eleven anyway.'));
      ids.filter(id => s.men[id].st !== 'dead').forEach(id => { const f = el('div', 'fate'); f.append(UI.face(id, false)); f.append(el('p', '', `<b>${MEN[id].name}</b>${MEN[id].home(id === 'tom' ? dead.length : 0)}`)); n.append(f); });
      dead.forEach(id => { const f = el('div', 'fate'); f.append(cardBack(2, [first(MEN[id].name), MEN[id].name.split(' ')[1]])); f.append(el('p', '', `<b>${MEN[id].name}</b>${s.men[id].fate}`)); n.append(f); });
      const p = s.flags.post; if (p && p.length) { n.append(el('h2', '', 'Found in a drawer')); const c = el('div', 'fspc'); p.forEach(t => c.append(el('div', 'strike', t))); n.append(c); }
      const q = el('p', '', 'More than eight and a half million soldiers died in the First World War. People called it the war to end all wars.'); q.style.marginTop = '26px'; n.append(q); const fresh = [...new Set(s.fresh || [])]; if (fresh.length) { n.append(el('h2', '', 'New cards')); const a = el('div', 'album'); fresh.forEach(id => a.append(factRow(id))); n.append(a); }
      n.append(UI.signB('Play again', 'Different choices. Maybe more of them home.', () => { UI.closePage(); Snd.stopMusic(); Camp.start(); }, 'main'), UI.signB(`Cigarette cards: ${ALBUM.size} of ${Object.keys(CARDS).length}`, '', () => Title.album()), UI.signB('Title page', '', () => Title.open()));
    }, { cls: 'solid' });
  }
};

class TitleScene {
  constructor() { this.t = 0; }
  enter() {
    const L = this.L = new Land(-40, 90, 77); [[-14, 1.8, .8], [-7, 1.5, .7], [1, 2.2, 1.1], [8.5, 1.7, .8], [15, 2.4, 1.2], [22, 1.6, .8], [30, 2.1, 1], [38, 1.8, .9]].forEach(a => L.crater(...a)); L.pool(15, .5); L.pool(1, .3); const W = this.W = new World({ theme: 'patrol', land: L, seed: 41, guns: .35 }); W.litter(-30, 60, 6); [[-9.5, 3, 4.6], [5.4, 7, 3.4], [11.6, 2, 5.2], [26, 5, 4]].forEach(([x, s, h]) => W.prop(`tree:${s}:${h}`, x, { tall: h, dy: -.06 })); for (const [x, w, s] of [[-3.4, 4, 3], [19.4, 4.4, 5]]) { W.prop(`wire:${w}:${s}:b`, x); W.prop(`wire:${w}:${s}:f`, x, { z: 1 }); } W.prop('memorial', 9.9); W.prop('cart', 33);
    const kit = (id, o) => Object.assign({ n: 'br' }, MEN[id].kit, { hat: 'brodie' }, o); this.men = [['penny', 3.4, 1], ['solly', 1.2, 1], ['dai', -1.0, 1], ['tom', -6.4, 0]].map(([id, x, low]) => W.add(newMan({ x, low: !!low, act: low ? 'crawl' : 'run', kit: kit(id), ph: Math.random() }))); this.nf = .4; W.under.push({ x: 4, draw: drawMiners, y: -3.1 }); this.onResize(); Snd.amb({ wind: .7, guns: .35 });
  }
  onResize() { Cam.gy = V.H * (V.portrait ? .6 : .74); Cam.ax = .5; Cam.x = V.portrait ? 4 : 4.6; Cam.y = 0; Cam.sx = Cam.sy = Cam.shake = 0; }
  update(dt) { this.t += dt; const W = this.W, lit = W.flares.some(f => f.st === 1 && f.i > .15); this.men.forEach((m, i) => { const sp = lit ? 0 : m.low ? .75 : 2.1; m.vx = damp(m.vx, sp, 6, dt); m.x += m.vx * dt; if (m.x > 34) m.x = -26 - i * 2; m.y = this.L.at(m.x); m.tilt = this.L.slope(m.x, .7); m.ph += m.vx * dt / (m.low ? .95 : 1.9); m.runK = .7; m.act = m.low ? (m.vx > .12 ? 'crawl' : 'flat') : m.vx > .5 ? 'run' : 'stand'; animate(m, dt); }); if (!W.flares.length && (this.nf -= dt) < 0) { this.nf = 4.5 + Math.random() * 3; W.flare(Cam.x + (Math.random() * 7 - 1), { life: 9, h: V.portrait ? 8.6 : 6.2, from: 22 }); } W.update(dt); }
  draw(c) { this.W.draw(c); }
}
const Title = {
  open() {
    UI.closePanel(); UI.off(); Snd.stopMusic(); Snd.unhush(); show_($('#candle'), false); $('#tags').innerHTML = ''; Camp.s = null; Camp.eraId = 't16'; const go = () => { this.page(); }; if (Game.scene instanceof TitleScene) { go(); return; } UI.closePage(); Game.go(new TitleScene(), { out: Game.scene ? 280 : 0, in: 420 }).then(go); if (!Game.scene || Loop.manual) go();
  },
  page() {
    const sv = Camp.saved(), best = Store.get('best', 0); UI.page(n => {
      n.id = 'title'; const t = el('div', 'top'); t.append(el('h1', '', 'No<br>Man’s<br>Land'), el('p', 'sub', 'Eight men. Four years in the trenches. Get as many home as you can.')); const v = el('nav'); if (sv) { v.append(UI.signB(`Carry on: ${CH[sv.ch].when}`, '', () => { this.leave(); Camp.resume(); }, 'main')); v.append(UI.signB('Start again from 1914', '', () => { this.leave(); Camp.start(); })); } else v.append(UI.signB('Join up', 'The whole war, in about half an hour', () => { this.leave(); Camp.start(); }, 'main'));
      v.append(UI.signB('Night patrol', best ? `Endless. Your best is ${best} yards` : 'Endless. How far can you get?', () => Camp.night())); const r = el('div', 'row'); r.append(UI.signB(`Cards ${ALBUM.size}/${Object.keys(CARDS).length}`, '', () => this.album(), 'center'), UI.signB('Options', '', () => this.options(), 'center'), UI.signB('What’s true', '', () => this.about(), 'center')); v.append(r); n.append(t, v);
    }, { cls: 'clear', raw: true });
  },
  leave() { UI.closePage(); },
  back(n) { n.append(UI.signB('Back', '', () => (Game.scene instanceof TitleScene ? this.page() : this.open()), 'main')); },
  album() { UI.page(n => { n.append(el('h1', '', 'Cigarette cards')); n.append(el('p', '', 'Cigarette packets came with picture cards, and people collected them. These turn up in no man’s land and in the trench. Everything on them is true.')); const a = el('div', 'album'); Object.keys(CARDS).forEach(id => { if (ALBUM.has(id)) { a.append(factRow(id)); return; } const f = el('div', 'fact off'); f.append(cardBack(1.6)); const t = el('div'); t.append(el('h3', '', 'Not found yet')); f.append(t); a.append(f); }); n.append(a); const s = el('div'); s.style.height = '18px'; n.append(s); this.back(n); }, { cls: 'solid' }); },
  options() { UI.page(n => { n.append(el('h1', '', 'Options')); UI.options(n); n.append(el('h2', '', 'Controls'), el('p', '', UI.controls())); this.back(n); }, { cls: 'solid' }); },
  about() {
    UI.page(n => {
      n.append(el('h1', '', 'What’s true')); n.append(el('p', '', 'The eight men are invented. The places, the dates and the events are real. The section goes where real London battalions went: Ploegsteert in December 1914, Ypres in 1915, Gommecourt on the first day of the Somme, Glencorse Wood in 1917, and the country south of Mons on the last morning.'));
      n.append(el('p', '', 'These things in the game happened: the singing on Christmas Eve, wet cloths against gas, headquarters insisting the wire was cut, Londoners running out of bombs in a trench they had taken, an hour’s truce for the wounded on the evening of 1 July 1916, duckboards the German guns had measured, the order that came at half past seven in the morning, and the machine-gunner who took off his helmet and bowed.')); n.append(el('p', '', 'What the game leaves out: most of the waiting, most of the noise, the smell, and nearly all of the blood.'));
      n.append(el('h2', '', 'Read more'), el('p', '', 'Most of the facts on the cards come from these.')); SOURCES.forEach(([t, u]) => { const p = el('p', '', `<a href="${u}" target="_blank" rel="noopener">${t}</a>`); p.style.marginBottom = '7px'; n.append(p); }); n.append(el('p', '', 'Pictures and sound are drawn and played by the page itself. The song is “Silent Night”, by Franz Gruber, 1818. The typefaces are League Gothic and Goudy Bookletter 1911.')); this.back(n);
    }, { cls: 'solid' });
  }
};
const SOURCES = [
  ['Imperial War Museums: The real story of the Christmas Truce', 'https://www.iwm.org.uk/history/the-real-story-of-the-christmas-truce'],
  ['Imperial War Museums: Life in the trenches', 'https://www.iwm.org.uk/history/first-world-war/western-front/life-in-the-trenches'],
  ['C. H. Dudley Ward, The 56th Division (1921), on Gommecourt, Glencorse Wood and Mons', 'https://www.gutenberg.org/ebooks/50379'],
  ['John Buchan, The History of the South African Forces in France (1920), on the last gunner', 'https://www.gutenberg.org/ebooks/76673'],
  ['Australian War Memorial: Rain and mud, 1917', 'https://www.awm.gov.au/articles/blog/rain-mud-the-ypres-passchendaele-offensive'],
  ['Trench foot: the medical response, Wilderness and Environmental Medicine (2006)', 'https://pubmed.ncbi.nlm.nih.gov/17219792/'],
  ['Canadian War Museum: The Field Service Postcard', 'https://www.warmuseum.ca/field-service-postcard'],
  ['1914-1918 Online: Chinese workers on the Western Front', 'https://encyclopedia.1914-1918-online.net/article/labour-china/'],
  ['National Museum of American Jewish Military History: Abraham Krotoshinsky', 'https://nmajmh.org/2017/06/over-there-abraham-krotoshinsky/'],
  ['Forces News: The last day of the war', 'https://www.forcesnews.com/news/tri-service/last-british-death-world-war-one'],
  ['Imperial War Museums: The Battle of the Somme', 'https://www.iwm.org.uk/history/what-was-the-battle-of-the-somme'],
  ['National Army Museum: Sport and the Football Battalion', 'https://www.nam.ac.uk/node/383'],
  ['Jewish Museum London: The Jewish chaplain, Michael Adler', 'https://jewishmuseum.org.uk/?p=9554'],
  ['National Museum of African American History and Culture: The Harlem Hellfighters', 'https://nmaahc.si.edu/explore/stories/remembering-harlem-hellfighters']
];
