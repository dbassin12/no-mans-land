/* The campaign: who is in the section, what happens to them, and what comes next. */
const CH = [
  { t: 't14', m: 'm14', when: '24 December 1914', where: 'Ploegsteert Wood, Belgium', line: 'Everyone said it would be over by Christmas.', short: 'Ploegsteert, December\u00a01914' },
  { t: 't15', m: 'm15', when: 'May 1915', where: 'Near Ypres, Belgium', line: 'The maps say Ypres. The soldiers say Wipers.', short: 'Ypres, May\u00a01915' },
  { t: 't16', m: 'm16', when: '30 June 1916', where: 'Gommecourt, on the Somme, France', line: 'The guns have been firing for seven days.', short: 'Gommecourt, 1\u00a0July\u00a01916' },
  { t: 't17', m: 'm17', when: 'August 1917', where: 'Glencorse Wood, near Ypres, Belgium', line: 'It has rained almost every day this month.', short: 'Glencorse Wood, August\u00a01917' },
  { t: 't18', m: 'm18', when: '11 November 1918', where: 'South of Mons, Belgium', line: 'Half past seven in the morning. A message has come.', short: 'near Mons, 11\u00a0November\u00a01918' }
];
const ALBUM = new Set(Store.get('cards', []));

const Camp = {
  s: null, eraId: 't14',
  era() { return this.eraId; },
  hasCard: id => ALBUM.has(id),
  addCard(id) { if (!ALBUM.has(id)) { ALBUM.add(id); Store.set('cards', [...ALBUM]); if (Camp.s) (Camp.s.fresh = Camp.s.fresh || []).push(id); return true; } return false; },
  give(id) { if (this.addCard(id)) UI.toast(`New card: ${CARDS[id].t}`, 2.6); },
  man: () => ({ st: 'ok', nerve: 4, known: false, talks: 0, fate: null }),
  start() { const s = this.s = { v: 2, ch: 0, lead: 'tom', men: {}, diary: [], flags: {}, fresh: [], level: Opt.level }; START.forEach(id => (s.men[id] = this.man())); s.men.tom.known = true; this.open(0); },
  fit() { return this.s ? Object.keys(this.s.men).filter(id => this.s.men[id].st === 'ok' && this.s.flags.away !== id) : []; },
  able() { return this.fit().filter(id => this.s.men[id].nerve > 0); },
  save() { this.shot = JSON.stringify(this.s); Store.set('save', this.s); },
  saved: () => { const s = Store.get('save', null); return s && s.v === 2 && s.ch < CH.length ? s : null; },
  resume() { this.s = this.saved(); if (!this.s) { this.start(); return; } this.s.fresh = []; this.scene(); },
  retry() { if (!this.shot) { this.resume(); return; } this.s = JSON.parse(this.shot); this.s.fresh = []; this.scene(); },
  nerve(id, d) { const m = this.s.men[id]; if (m) m.nerve = clamp(m.nerve + d, 0, 5); },
  all(d, not) { this.fit().forEach(id => id !== not && this.nerve(id, d)); },
  boss(not = []) { const f = this.fit(); return ['penny', 'dai', 'george', 'will', 'webb', 'solly', 'fred', 'pat', 'joe', 'tom', 'jack', 'alfie'].find(id => f.includes(id) && id !== this.s.lead && !not.includes(id)) || (this.s.ch < 3 ? 'ashby' : 'mo'); },
  other(id, not = []) { const f = this.fit(); if (f.includes(id) && id !== this.s.lead && !not.includes(id)) return id; return f.find(i => i !== this.s.lead && !not.includes(i)) || this.boss(not); },

  /* start of a chapter: the hospital sends men back, headquarters sends new ones */
  open(ch) {
    const s = this.s; s.ch = ch; s.fresh = []; s.back = []; s.drafts = []; const away = s.flags.away; s.flags.away = null; if (away) s.back.push(away);
    for (const id in s.men) if (s.men[id].st === 'hosp') { s.men[id].st = 'ok'; s.men[id].nerve = Math.max(3, s.men[id].nerve); s.men[id].fate = null; s.back.push(id); }
    const from = { joe: 2, pat: 2, webb: 3, alfie: 4 }, want = [0, 0, 6, 6, 6][ch]; for (const id of DRAFTS) if (!s.men[id] && from[id] <= ch && this.fit().length < want) { s.men[id] = this.man(); s.drafts.push(id); }
    if (!this.fit().length) { Ending.roll(true); return; }
    if (!this.fit().includes(s.lead)) s.lead = this.able()[0] || this.fit()[0]; this.save(); this.scene();
  },
  scene() { Game.go(new Trench(CH[this.s.ch].t)); },
  mission(o) { const C = { m14: Rescue, m15: GasRun, m16: ZeroHour, m17: Bearers, m18: LastRun }[CH[this.s.ch].m]; this.eraId = CH[this.s.ch].m; Game.go(new C(o)); },

  /* what a trip cost */
  afterMission(r) {
    const s = this.s; if (s.free) { Night.over(r); return; } s.res = Object.assign(s.res || { saved: [], lost: [], found: [], notes: [] }, { ok: r.ok, lead: r.lead, extra: r.extra }); s.res.saved = [...new Set(s.res.saved.concat(r.saved))]; s.res.lost = [...new Set(r.lost.concat(s.res.lost))].filter(id => !s.res.saved.includes(id)); s.res.notes = s.res.notes.concat(r.notes); if (s.men[r.lead] && s.men[r.lead].st === 'ok') s.lead = r.lead;
    if (r.next) { Game.go(r.next); return; } this.settle();
  },
  settle() {
    const s = this.s, r = s.res, c = CH[s.ch]; r.changes = [];
    for (const id of r.lost) { const m = s.men[id]; if (!m || m.st !== 'ok') continue; m.st = 'dead'; m.fate = `Killed at ${c.short}.`; r.changes.push([id, 'dead', m.fate]); this.all(-1); }
    for (const id of r.saved) { const m = s.men[id]; if (!m || m.st !== 'ok') continue; const home = s.ch === 4 || (s.flags.bl = (s.flags.bl || 0) + 1) % 2 === 0; m.st = home ? 'home' : 'hosp'; m.fate = home ? `Wounded at ${c.short}, and sent home.` : `Wounded at ${c.short}.`; r.changes.push([id, m.st, home ? 'A bad enough wound to be sent home for good. The men call that a Blighty one.' : 'In hospital. He’ll be back.']); }
    if (s.men[r.lead] && s.men[r.lead].st === 'ok') this.nerve(r.lead, r.ok ? -1 : -2); if (s.ch === 2) this.all(-1);
    if (s.ch === 4) { s.done = true; Ending.roll(false); return; } this.debrief();
  },
  debrief() {
    const s = this.s, r = s.res, c = CH[s.ch], d = Diary[s.ch](r), hand = this.fit().includes('george') || s.lead === 'george' ? 'george' : this.fit()[0]; s.diary.push({ ch: s.ch, t: d }); const fresh = [...new Set(s.fresh || [])];
    Snd.amb({ wind: .3 }); UI.page(n => {
      n.append(el('h1', '', ['26 December 1914', 'May 1915', '2 July 1916', 'August 1917'][s.ch])); const y = el('div', 'diary'); d.forEach(t => y.append(el('p', '', t))); y.append(el('p', 'by', hand ? `The section’s diary, in ${first(MEN[hand].name)}’s writing` : 'The section’s diary. Nobody signed this page.')); n.append(y);
      if (r.changes.length) { n.append(el('h2', '', 'The section')); r.changes.forEach(([id, st, t]) => { const f = el('div', 'fate'); f.append(st === 'dead' ? cardBack(2, [first(MEN[id].name), MEN[id].name.split(' ')[1]]) : UI.face(id)); f.append(el('p', '', `<b>${MEN[id].name}</b>${t}`)); n.append(f); }); }
      if (fresh.length) { n.append(el('h2', '', fresh.length === 1 ? 'New card' : 'New cards')); const a = el('div', 'album'); fresh.forEach(id => a.append(factRow(id))); n.append(a); }
      n.append(UI.signB(`On to ${CH[s.ch + 1].when}`, CH[s.ch + 1].where, () => { UI.closePage(); s.res = null; this.open(s.ch + 1); }, 'main'), UI.signB('Play this chapter again', '', () => { UI.closePage(); this.retry(); }));
    }, { cls: 'solid' }); $('#fade').style.opacity = 0; $('#fade').style.pointerEvents = 'none';
  },
  night() { this.s = { free: true, men: {}, lead: null, flags: {}, fresh: [], ch: 3 }; START.forEach(id => { this.s.men[id] = Object.assign(this.man(), { known: true, nerve: 5 }); }); this.eraId = 'night'; Night.pick(); }
};
function factRow(id) { const f = el('div', 'fact'), c = document.createElement('canvas'); c.width = 176; c.height = 236; c.getContext('2d').drawImage(factCard(id), 0, 0, 176, 236); f.append(c); const t = el('div'); t.append(el('h3', '', CARDS[id].t), el('p', '', CARDS[id].x)); f.append(t); return f; }
const names = a => { const n = a.map(id => first(MEN[id].name)); return n.length < 2 ? n[0] || '' : n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1]; };

/* the diary fills itself in from what happened */
const Diary = [
  r => { const L = first(MEN[r.lead].name), hit = r.saved.filter(i => MEN[i]), out = []; if (r.ok) out.push(`Bert Lamb was lying out by the German wire with a bullet in his leg. ${L} went out after dark and carried him in. Bert is going home. He tried not to look pleased about it.`); else out.push('Nobody could reach Bert Lamb. In the morning two Germans helped us bury him. One of them took his cap off before I did.'); if (hit.length) out.push(`${names(hit)} got hit out there too, and got brought back. We go out for our own. Nobody ordered it.`); if (r.lost.length) out.push(`${names(r.lost)} didn’t come back.`); out.push('Then it was Christmas, and nobody shot at anybody. I shook hands with a man who used to be a waiter in Brighton. He asked me how the pier was.', 'On the 26th it all started again.'); return out; },
  r => { const L = first(MEN[r.lead].name), k = r.extra || {}; const out = [`They opened the taps at five in the afternoon. ${L} ${r.ok ? 'ran the whole way to the reserve line' : 'ran for the reserve line'}, shouting and handing out wet pads to anyone who’d stand still.`]; if (k.saved) out.push(`${k.saved === k.of ? 'Every man on the way got one' : `${numWord(k.saved)} of the ${k.of} men on the way got one`}. ${k.saved === k.of ? 'I didn’t think that was possible.' : 'The rest is chemistry.'}`); if (r.lost.length) out.push(`The gas took ${names(r.lost)}.`); if (r.saved.length) out.push(`${names(r.saved)} breathed some of it. The M.O. says rest, and no running, as if that was up to us.`); out.push('You don’t hear gas coming. That’s what gets me. Everything else in this war has the manners to make a noise.'); return out; },
  r => { const k = r.extra || {}; const out = ['Half past seven in the morning, sun in our eyes, larks singing. Mr. Ashby went over first with his whistle in his mouth. He got about ten yards.']; out.push(k.across ? `${k.across === 1 ? 'One of us' : numWord(k.across) + ' of us'} got into their trench. We held it until the bombs ran out. Men tried to bring us more. They couldn’t cross.` : 'We didn’t get across. Hardly anybody did, where we were.'); if (r.saved.length || k.strangers) out.push(`In the evening their stretcher-bearers came out, so ours did too, and for an hour nobody fired. ${r.saved.length ? `We found ${names(r.saved)}.` : `We brought in ${k.strangers === 1 ? 'one man' : numWord(k.strangers || 0).toLowerCase() + ' men'} we’d never met.`}`); if (r.lost.length) out.push(`We didn’t find ${names(r.lost)}.`); out.push('The colonel says the attack did its job. Our job was to be shot at, so that they wouldn’t be shooting at someone else.'); return out; },
  r => { const k = r.extra || {}, L = first(MEN[r.lead].name); const out = [`Rain. ${L} went out along the boards looking for the wounded, and ${k.brought ? `brought in ${k.brought === 1 ? 'one man' : numWord(k.brought).toLowerCase() + ' men'}` : 'came back with nobody'}. It took most of the night to go the length of a football pitch.`]; if (k.brought >= 3) out.push('The M.O. said something about a medal. Then he asked for dry socks, so I know which one he meant.'); if (r.saved.length) out.push(`${names(r.saved)} got hit and ${r.saved.length === 1 ? 'was' : 'were'} carried in.`); if (r.lost.length) out.push(`We lost ${names(r.lost)}. The mud doesn’t give anything back.`); out.push('The maps still call this place a wood.'); return out; }
];

/* ---------- one evening in the trench ---------- */
class Flow {
  constructor(T) { this.T = T; this.s = Camp.s; this.ch = this.s.ch; this.talked = {}; }
  begin() {
    const c = CH[this.ch], T = this.T; T.lock = true; UI.page(n => { n.style.cssText = 'display:flex;flex-direction:column;justify-content:flex-end;min-height:calc(100dvh - 60px)'; n.append(el('h1', '', c.when)); const p = el('p', '', `${c.where}<br>${c.line}`); p.style.fontSize = '23px'; n.append(p, UI.signB('Begin', '', () => { UI.closePage(); T.lock = false; this.intro(); }, 'main center')); }, { cls: 'intro' });
  }
  line(id, txt) { const w = Camp.other(id); return [w, txt.replace(/\{(\w+)\}/g, (_, k) => { const m = Camp.other(k); return MEN[m].name.split(' ').pop(); })]; }
  intro() {
    const s = this.s, b = Camp.boss(), T = this.T, next = () => this.settleIn(); let L = [];
    if (this.ch === 0) L = [['penny', 'You’re Hollis, the new man? Keep your head down. No. Lower than that.'], ['penny', 'The last new man stood up to look at the view.'], ['tom', 'What do I do?'], ['penny', 'Mostly you wait. Go and meet the others. You’ve got till dark.']];
    if (this.ch === 1) L = [['mo', 'Ten days ago the Germans let poison gas into the wind. The men it caught drowned on dry land.'], ['mo', 'If you see a green fog, or smell bleach, wet one of these pads and breathe through it.'], this.line('fred', 'And if there’s no water, sir?'), ['mo', 'Use your imagination.'], [Camp.other('fred'), 'What does he mean, use my... Oh. Oh, that’s disgusting.'], ['mo', 'It works.']];
    if (this.ch === 2) L = [['ashby', 'Seven days of shelling. Headquarters says nothing over there can still be alive.'], ['ashby', 'Tomorrow at half past seven we get up and walk across.'], [b, 'Walk, sir?'], ['ashby', 'Walk. In a straight line. There’ll be nobody left to shoot at us.'], [b, 'Very good, sir.']];
    if (this.ch === 3) L = [[b, 'This is Glencorse Wood.'], ['you', 'Where’s the wood?'], [b, 'You’re standing in it.']];
    if (this.ch === 4) { L = [[b, 'Order from headquarters. Read it out.'], ['you', '“Hostilities will cease at eleven o’clock today, November 11th.”'], [Camp.other('fred', [b]), 'Four years. And they give us three and a half hours’ notice.'], [b, 'You heard. Eleven. Until then, keep your heads down, same as always.']]; if (Camp.fit().includes('penny')) L.push(['penny', 'I was here in August 1914. Two miles that way. We’ve walked all the way round the war and come back to where we started.']); Camp.give('mons'); }
    const dr = s.drafts || [], bk = (s.back || []).filter(id => Camp.fit().includes(id)); if (dr.length) L.push([b, `New men for the section: ${names(dr)}. Be kind to them. Somebody was kind to you.`]); if (bk.length) L.push([bk[0], this.ch === 4 ? 'Did you miss me?' : 'Patched up and sent back. The nurses cried. With relief, I think.']);
    UI.talk(L.filter(q => MEN[q[0]] || q[0] === 'you'), next);
  }
  settleIn() {
    const T = this.T; if (this.ch === 0) UI.hint(V.touch ? 'Walk with your left thumb, or tap where you want to go. Go up to a man and talk to him.' : 'Walk with <kbd>&#9664;</kbd><kbd>&#9654;</kbd> or click. Press <kbd>E</kbd> beside a man to talk to him.', 8);
    if (this.ch === 0) setTimeout(() => UI.toast('Everything you do burns some of the candle. When it’s out, it’s dark.', 5), Loop.manual ? 0 : 2600);
    const sick = Camp.fit().find(id => this.s.men[id].nerve <= 1 && id !== this.s.lead); if (this.ch >= 1 && sick) { const n = first(MEN[sick].name); UI.choose({ who: sick, title: MEN[sick].name, text: `${n} hasn’t said a word since yesterday. His hands won’t stop shaking.`, opts: [{ t: 'Take him to the medical officer', s: 'He leaves the line until the next chapter.', f: () => { this.s.men[sick].st = 'hosp'; this.s.men[sick].nerve = 4; this.gone(sick); Camp.give('shock'); } }, { t: 'Sit with him and take his watch', s: 'Burns some of your candle. He gets some nerve back.', f: () => { Camp.nerve(sick, 2); T.spend(); Camp.give('shock'); this.check(); } }, { t: 'Tell him to pull himself together', s: 'That’s what the manual says.', f: () => { Camp.nerve(sick, -1); UI.talk([[sick, '...']]); Camp.give('dawn'); } }] }); }
  }
  gone(id) { const q = this.T.spots.find(k => k.id === id); if (q) { q.gone = true; q.m.hidden = true; } }
  check() { const T = this.T; T.refreshTags(); T.pips(); if (T.candle <= 0) { T.lock = true; setTimeout(() => this.dark(), Loop.manual ? 0 : 900); } }
  talkTo(id, m) {
    const st = this.s.men[id], set = TALK[id], n = first(MEN[id].name); if (this.talked[id]) { UI.say(m, 'I’m all talked out.', 2); return; }
    let k = Math.min(st.talks, set.length - 1); if (id === 'jack') k = this.ch < 2 ? Math.min(st.talks, 1) : this.ch === 2 ? 2 : 3; let L = set[k]; if (st.talks >= set.length) L = [[id, 'Still here, then. Good.'], ['you', 'Still here.']]; if (this.s.lead === 'penny') L = L.map(q => [q[0], q[1].replace('Penny says', 'They say')]);
    UI.talk(L, () => { st.talks++; this.talked[id] = 1; const q = this.T.spots.find(k => k.id === id); q.used = true; Camp.nerve(id, 1); if (!st.known) { st.known = true; UI.toast(`${n}: ${TRICKS[MEN[id].trick][0].toLowerCase()}. ${TRICKS[MEN[id].trick][1]}`, 4.6); } else UI.toast(`${n} feels better for a talk.`, 2.2); if (id === 'solly' && st.talks === 3) Camp.addCard('chaplain'); if (id === 'tom' && st.talks === 2) Camp.addCard('orient'); this.T.spend(); this.check(); });
  }
  used(k) { const q = this.T.spots.find(s => s.k === k); if (q) q.used = true; }
  thing(k) {
    const T = this.T, s = this.s, sub = g => { UI.clearSay(); UI.ctx(null); T.sub = g; T.near = null; $('#tags').style.display = 'none'; };
    const back = () => { T.sub = null; T.ver = -1; show_($('#candle'), true); $('#tags').style.display = ''; $('#pads').classList.add('on'); UI.noClock(); UI.ctx(null); T.pips(); T.drawCandle(); };
    if (k === 'brew') { const here = Camp.fit(); let L = BREW[this.ch].filter(q => here.includes(q[0]) && q[0] !== s.lead); if (L.length < 2) L = [[Camp.boss(), 'Tea?'], ['you', 'Tea.']]; UI.talk(L, () => { Camp.all(1); this.used('brew'); T.spend(); UI.toast('Everyone’s nerve goes up a little.', 2.4); if (this.ch === 0) Camp.addCard('tin'); if (this.ch === 2) Camp.addCard('women'); if (this.ch === 3) Camp.addCard('labour'); if (this.ch === 4) Camp.addCard('harlem'); this.check(); }); }
    if (k === 'rats') sub(new RatHunt(h => { back(); const good = h >= 12; if (good) Camp.all(1); Camp.addCard('rat'); this.used('rats'); T.spend(); UI.toast(good ? `${numWord(h)} rats. The bacon is safe. Everyone’s nerve goes up.` : h ? `${numWord(h)} ${h === 1 ? 'rat' : 'rats'}. The other nine hundred send their regards.` : 'Not one rat. They’re laughing at you.', 3.4); this.check(); }));
    if (k === 'scope') sub(new Scope(w => { back(); s.flags.sniper = w; s.flags.sawWire = 1; this.used('scope'); T.spend(); Camp.addCard('sniper'); if (w) Camp.all(1); UI.toast(w ? 'One sniper less. Everyone’s nerve goes up.' : 'He got the periscope. Better that than you.', 3.4); this.check(); }));
    if (k === 'post') postCard(kept => { this.used('post'); Camp.nerve(s.lead, 1); Camp.addCard('post'); s.flags.post = kept; T.spend(); UI.toast(!kept.length ? 'You crossed out everything. The censor thinks you’re being funny.' : kept.length === 9 ? 'You left it all in. They will be very confused at home.' : kept.includes('I am quite well.') ? 'It will be on the kitchen table in four days.' : 'It will be on the kitchen table in four days. They’ll worry. They’d worry anyway.', 3.8); this.check(); });
    if (k === 'sleep') UI.pickMan('Who gets some sleep?', Camp.fit(), id => { Camp.nerve(id, 2); this.used('sleep'); T.spend(); if (this.ch === 1 || this.ch === 0) Camp.addCard('louse'); else Camp.addCard('feet'); UI.toast(id === s.lead ? 'Three whole hours. It feels like a holiday.' : `${first(MEN[id].name)} sleeps like the dead, which is not a thing you say here.`, 3.2); this.check(); });
    if (k === 'go') { if (T.candle > 0) UI.choose({ title: this.ch === 4 ? 'Wait for orders?' : 'Stand to?', text: this.ch === 4 ? 'You could sit here until something happens.' : 'The candle isn’t out yet. You could still talk to somebody, or sleep.', opts: [{ t: this.ch === 4 ? 'Wait' : 'Go now', main: 1, f: () => { T.candle = 0; T.drawCandle(); this.check(); } }, { t: 'Not yet' }] }); else this.dark(); }
  }

  /* the candle is out */
  dark() {
    if (this.gone_) return; this.gone_ = true; const s = this.s, T = this.T, b = Camp.boss(); T.lock = true; UI.clearSay(); const go = o => Camp.mission(o); const pick = (t, n, o = {}) => { const ids = Camp.able(); if (!ids.length) { go(o); return; } if (ids.length === 1) { s.lead = ids[0]; go(o); return; } UI.pickMan(t, ids, id => { s.lead = id; go(o); }, n); };
    if (this.ch === 0) UI.talk([['ashby', 'Lamb went out at dusk to mend the wire. He hasn’t come back.'], ['ashby', 'I want one man to go and look. Hollis, they tell me you’re quick.'], ['penny', 'When a flare goes up, freeze. Don’t drop. Don’t run. Freeze.'], ['penny', 'When the machine gun starts, get down, and stay down till it’s bored. That’s all there is to it.']], () => { s.lead = 'tom'; go(); });
    if (this.ch === 1) { Snd.gong(6); UI.talk([[b, 'The wind’s gone round. It’s coming from their side now.'], ['you', 'What’s that fog?'], [b, 'That isn’t fog.'], [b, 'The telephone wire’s cut. Somebody has to run back and warn the reserve line, and everybody in between.']], () => pick('Who runs?', 'The fog moves about as fast as a man can jog. Give every man you pass a wet pad.')); }
    if (this.ch === 2) this.wire(() => this.boy(() => UI.talk([['ashby', 'Zero hour is half past seven. Smoke first, then my whistle.'], ['ashby', 'I’ll see you all on the other side.'], [b, 'When the leader drops, everybody drops. Get in a hole, wait for the gun to swing away, then go. Never mind walking.']], () => pick('Who leads the section across?', 'Everybody goes. The rest will do what the leader does.'))));
    if (this.ch === 3) this.pass(() => UI.talk([['mo', 'There are men out there calling. You can hear them from the aid post.'], ['mo', 'Stay on the boards if you can. The Germans know exactly where the boards are, so don’t stop on them.'], ['mo', 'Don’t stop off them either.']], () => pick('Who goes for the wounded?', 'You can go out as many times as you dare.')));
    if (this.ch === 4) UI.talk([[b, 'We’ve got a problem. The forward post is still out there, past the farm.'], [b, 'Their telephone’s dead. The last order they got was to attack the crossroads at two minutes to eleven.'], ['you', 'They don’t know it’s over.'], [b, 'No. And it’s quarter to.']], () => pick('Who runs?', 'The others are at the forward post. Get the message to them before they attack.'));
  }
  wire(next) {
    const s = this.s, saw = s.flags.sawWire, tell = () => UI.talk([['ashby', 'I’ll tell them.'], ['ashby', 'They sent this back: “The wire is cut.”'], ['ashby', 'So I’ve signed for six more pairs of wire cutters. Don’t ask what I said they were for.']], () => { s.flags.cutters = 1; Camp.addCard('wire'); UI.toast('Extra wire cutters. Cutting will take half as long tomorrow.', 3.4); next(); });
    UI.choose({ who: 'ashby', text: 'Headquarters says the German wire is cut. You’ve been looking at it all day. Is it?', opts: saw ? [{ t: 'No, sir. I looked. It’s all still there.', main: 1, f: tell }, { t: 'If headquarters says so, sir.', f: () => { Camp.addCard('wire'); UI.talk([['ashby', 'Good. That’s good.']], next); } }] : [{ t: 'I haven’t looked, sir.', f: () => { Camp.addCard('wire'); UI.talk([['ashby', 'No. Nor have they.']], next); } }] });
  }
  boy(next) {
    const s = this.s; if (!Camp.fit().includes('jack') || s.lead === 'jack' || s.flags.boy) { next(); return; } s.flags.boy = 1; Camp.addCard('boy');
    UI.choose({ who: 'ashby', text: 'One more thing. I’ve a letter from a Mrs. Reddy. She says her son Jack is seventeen, and she’d like him back. Is he seventeen?', opts: [{ t: 'Yes, sir. Send him home.', s: 'Jack lives. You go over tomorrow without him.', f: () => { const m = s.men.jack; m.st = 'home'; m.fate = 'Sent home in June 1916 for being seventeen.'; this.gone('jack'); UI.talk([['jack', 'You had no right. I’ll never speak to you again.'], ['you', 'That’s fine. You’ll be alive not to.']], next); } }, { t: 'He’s nineteen, sir. It says so on the form.', s: 'Jack stays with his mates.', f: () => { Camp.nerve('jack', 2); UI.talk([['jack', 'Thanks. I won’t let you down.'], ['you', 'That isn’t what I’m worried about.']], next); } }] });
  }
  pass(next) {
    const s = this.s, ids = Camp.fit().filter(id => id !== s.lead); if (ids.length < 2) { next(); return; } UI.talk([[Camp.boss(), 'One leave pass has come up. Ten days in London. One man.']], () => UI.pickMan('Who goes on leave?', ids, id => { s.men[id].nerve = 5; s.flags.away = id; this.gone(id); UI.talk([[id, 'I’ll bring you back something. What do you want?'], ['you', 'Dry socks.']], next); }, 'He misses tonight, and comes back rested.'));
  }
}
