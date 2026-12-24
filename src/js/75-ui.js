/* Everything written on top of the picture. */
const UI = (() => {
  const hud = $('#hud'), panel = $('#panel'), screen_ = $('#screen'), say = $('#say'), pads = $('#pads');
  let bubs = [], nT = 0, hT = 0, tT = 0, cT = 0, onKey = null, mission = null, openT = 0, lastEye = -1, lastPip = '', panelDone = null, pauseOpen = false;
  const press = (n, f) => n.addEventListener('click', e => { e.preventDefault(); if (e.detail === 0 && !Loop.manual && performance.now() - openT < 350) return; Snd.unlock(); Snd.click(); f(e); });
  const focus1 = n => { const b = n.querySelector('[data-first]') || n.querySelector('button'); if (b && !V.touch) b.focus({ preventScroll: true }); };
  const signB = (label, sub, f, cls = '') => { const b = el('button', 'sign ' + cls, label + (sub ? `<small>${sub}</small>` : '')); press(b, f); return b; };
  const show = (n, on) => { if (on) n.removeAttribute('hidden'); else n.setAttribute('hidden', ''); };
  const padsOn = () => pads.classList.toggle('on', !!(mission && (mission.P || mission.pads)));

  const U = {
    signB, press, pauseOpen: () => pauseOpen,
    key(e) {   // panels and pages get the keyboard first
      if (e.key === 'Escape' && pauseOpen) { U.pause(false); return true; }
      if (onKey && (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight' || e.key === 'e' || e.key === 'E')) { if (document.activeElement && document.activeElement.tagName === 'BUTTON' && !document.activeElement.dataset.pass) return 'native'; if (!e.repeat) onKey(); return true; }
      if (!panel.hidden || !screen_.hidden) { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { const bs = [...(panel.hidden ? screen_ : panel).querySelectorAll('button:not(:disabled)')]; if (bs.length) { const i = bs.indexOf(document.activeElement); bs[(i + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length].focus(); return true; } } if (e.key === 'Enter' || e.key === ' ' || e.key === 'Tab') return 'native'; return e.key.length === 1 && !['m', 'M'].includes(e.key); }
      return false;
    },

    /* ---------- HUD ---------- */
    play(m) {
      mission = m; if (!m.pads) $('#toast').classList.remove('on'); show(hud, true); padsOn(); $('#who').hidden = !m.P; lastPip = ''; if (m.P) { U.who(m.P.name); U.pips(m.P); } U.goal(m.goalText || ''); show($('#eye'), !!m.stealth); U.noClock(); show($('#lungsW'), false); U.ctx(null); U.trick(null); U.padMode(''); show($('#plow'), !m.noLow); lastEye = -1; U.alarm(0, 0); U.lowIcon(false);
    },
    off() { mission = null; $('#toast').classList.remove('on'); show(hud, false); pads.classList.remove('on'); U.clearSay(); $('#hint').classList.remove('on'); $('#note').classList.remove('on'); $('#cardin').classList.remove('on'); },
    who(n) { $('#who b').textContent = /^A /.test(n) ? n[2].toUpperCase() + n.slice(3) : V.portrait ? n.split(' ')[0] : n; },   // first names only where the screen is narrow
    padMode(k) { pads.classList.toggle('solo', k === 'act'); pads.classList.toggle('none', k === 'none'); },   // which thumb buttons make sense just now
    pips(m) { const k = m.hp + '/' + m.hpm; if (k === lastPip) return; lastPip = k; const p = $('#who .pips'); p.innerHTML = ''; for (let i = 0; i < m.hpm; i++) p.append(el('i', i < m.hp ? '' : 'off')); p.setAttribute('aria-label', `${m.hp} of ${m.hpm} hits left`); },
    goal(t) { $('#goal').textContent = t; },
    alarm(v, st) {
      const o = Math.round((.08 + v * .92) * 24) / 24, k = o * 10 + st; if (k === lastEye) return; lastEye = k; const h = 2 + 15 * o, c = v > .8 ? '#ff6a4a' : v > .42 ? '#ffc56a' : '#f0e9d8';
      const w = $('#eyeW'), t = $('#eyeT'), i = $('#eyeI'); w.setAttribute('d', `M7 20 Q37 ${20 - h * 1.7} 67 20 Q37 ${20 + h * 1.5} 7 20Z`); w.setAttribute('fill', c); t.setAttribute('d', `M4 21 Q37 ${18 - h * 1.8} 70 21`); t.setAttribute('stroke', c); i.setAttribute('ry', Math.max(0, Math.min(8.4, h * 1.18 - 2.4))); i.setAttribute('rx', o < .2 ? 0 : 8.4);
    },
    lungs(v) { show($('#lungsW'), true); $('#lungs i').style.width = clamp(v * 100, 0, 100) + '%'; $('#lungs').classList.toggle('low', v < .38); },
    clock(t, sub, late) { const c = $('#clock'); show(c, true); hud.classList.add('clk'); const k = t + sub; if (c.dataset.k !== k) { c.dataset.k = k; c.innerHTML = `${t}${sub ? `<small>${sub}</small>` : ''}`; } c.classList.toggle('late', !!late); },
    noClock() { show($('#clock'), false); hud.classList.remove('clk'); },
    ctx(label, k, hold) { const p = $('#pact'), d = $('#ctxk'); if (!label) { if (!p.hidden) { show(p, false); show(d, false); p.dataset.t = ''; } return; } if (p.dataset.t !== label) { p.dataset.t = label; p.textContent = label; d.innerHTML = `<kbd>E</kbd>${hold ? 'hold: ' : ''}${label}`; } show(p, true); show(d, true); },
    trick(label) { const p = $('#ptrick'); if (!label) { show(p, false); return; } if (p.dataset.t !== label) { p.dataset.t = label; p.textContent = label; if (!V.touch) U.hint(`<kbd>Q</kbd>${label}`, 3); } show(p, true); },
    lowIcon(low) { const b = $('#plow'); if (b.dataset.k === String(low)) return; b.dataset.k = String(low); b.innerHTML = low ? '<svg viewBox="0 0 60 60"><path d="M30 8l13 15h-8v14H25V23h-8z" fill="#f0e9d8"/></svg><span>Get up</span>' : '<svg viewBox="0 0 60 60"><path d="M30 38L17 23h8V9h10v14h8z" fill="#f0e9d8"/></svg><span>Get down</span>'; },
    hint(t, d = 5) { const h = $('#hint'); h.innerHTML = t; h.classList.add('on'); clearTimeout(hT); hT = setTimeout(() => h.classList.remove('on'), d * 1000); },
    note(t, d = 2.6) { const h = $('#note'); h.textContent = t; h.classList.add('on'); clearTimeout(nT); nT = setTimeout(() => h.classList.remove('on'), d * 1000); },
    toast(t, d = 3) { const h = $('#toast'); h.innerHTML = t; h.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => h.classList.remove('on'), d * 1000); },
    hit() { const h = $('#hitv'); h.classList.remove('on'); h.getBoundingClientRect(); h.classList.add('on'); if (navigator.vibrate) try { navigator.vibrate(70); } catch (e) { /* not allowed here */ } },
    gotCard(id) { const n = $('#cardin'), c = n.querySelector('canvas'), f = factCard(id), g = c.getContext('2d'); g.clearRect(0, 0, 88, 118); g.drawImage(f, 0, 0, 88, 118); n.querySelector('span').innerHTML = `New card:<br>${CARDS[id].t}`; n.classList.add('on'); Snd.paper(); Snd.good(); clearTimeout(cT); cT = setTimeout(() => n.classList.remove('on'), 3600); },
    say(m, t, d = 2.6) { bubs = bubs.filter(b => { if (b.m === m) { b.n.remove(); return false; } return true; }); const n = el('div', 'bub'); n.textContent = t; say.append(n); bubs.push({ n, m, t: Game.t + d, w: n.offsetWidth, h: n.offsetHeight }); U.follow(); },
    shout(t, d = 2) { const n = el('div', 'bub far'); n.textContent = t; say.append(n); bubs.push({ n, far: 1, t: Game.t + d, w: n.offsetWidth, h: n.offsetHeight }); U.follow(); },
    follow() { if (!bubs.length) return; const r = V.res; for (const b of bubs) { if (Game.t > b.t) { b.n.remove(); b.dead = 1; continue; } let x, y; if (b.far) { const side = !mission || (mission.gunX || 1) > (mission.P ? mission.P.x : 0); x = side ? V.w - b.w - 12 : 12; y = Cam.gy / r - V.s * 2.1 - b.h; } else { const hx = X(b.m.x) / r, hy = Y(b.m.y + (b.m.low ? .55 : b.m.tall || 1.95)) / r; x = clamp(hx - b.w * .4, 8, V.w - b.w - 8); y = Math.max(96, hy - b.h - 12); b.n.style.setProperty('--tail', clamp(hx - x, 12, b.w - 12) + 'px'); } b.n.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; } bubs = bubs.filter(b => !b.dead); },
    clearSay() { bubs.forEach(b => b.n.remove()); bubs = []; },

    /* ---------- panels ---------- */
    busy: () => !panel.hidden || !screen_.hidden,
    closePanel() { show(panel, false); panel.innerHTML = ''; onKey = null; padsOn(); },
    openPanel(n) { openT = performance.now(); panel.innerHTML = ''; panel.append(n); show(panel, true); panel.scrollTop = 0; if (panel.getBoundingClientRect().top < $('#toast').getBoundingClientRect().bottom + 6) $('#toast').classList.remove('on'); pads.classList.remove('on'); $('#hint').classList.remove('on'); },
    face(id, hat) { const c = document.createElement('canvas'); c.width = 220; c.height = 295; c.getContext('2d').drawImage(portrait(id, hat === undefined ? MEN[id].hat || eraHat(Camp.era()) : hat), 0, 0, 220, 295); c.setAttribute('role', 'img'); c.setAttribute('aria-label', MEN[id].name); return c; },
    talk(lines, done) {
      let i = 0; const box = el('div', 'line'), t = el('div', 't'); box.tabIndex = -1;
      const draw = () => { let [w, txt] = lines[i]; if (w === 'you') w = Camp.s.lead; box.innerHTML = ''; t.innerHTML = ''; if (MEN[w]) { box.append(U.face(w)); t.append(el('h3', '', MEN[w].name)); } t.append(el('p', '', txt), el('span', 'more', i < lines.length - 1 ? 'Next' : 'Close')); box.append(t); };
      const next = () => { Snd.unlock(); Snd.paper(); if (++i >= lines.length) { U.closePanel(); if (done) done(); } else draw(); };
      draw(); box.addEventListener('click', next); U.openPanel(box); onKey = next; Snd.paper();
    },
    choose({ who, title, text, opts }) {
      const n = el('div'); if (who && MEN[who]) { const l = el('div', 'line'), t = el('div', 't'); l.style.cursor = 'default'; l.style.minHeight = '0'; l.append(U.face(who)); t.append(el('h3', '', title || MEN[who].name), el('p', '', text)); l.append(t); n.append(l); } else { if (title) n.append(el('div', 'ph', title)); if (text) n.append(el('p', 'ask', text)); }
      opts.forEach((o, i) => { const b = signB(o.t, o.s, () => { U.closePanel(); o.f && o.f(); }, o.main ? 'main' : ''); if (!i) b.dataset.first = 1; if (o.off) b.disabled = true; n.append(b); }); U.openPanel(n); onKey = null; focus1(n);
    },
    manCard(id, o = {}) {
      const s = Camp.s.men[id] || { nerve: 5 }, m = MEN[id], b = el(o.f ? 'button' : 'div', 'man' + (o.off ? ' off' : '')); b.append(U.face(id)); if (o.f) b.setAttribute('aria-label', m.name); if (!o.plain) { const nv = el('div', 'nerve'); nv.setAttribute('aria-label', `Nerve ${s.nerve} of 5`); for (let i = 0; i < 5; i++) nv.append(el('i', i < s.nerve ? '' : 'off')); b.append(nv, el('div', 'tr', o.note || (s.known ? TRICKS[m.trick][0] : m.job))); } if (o.f) press(b, o.f); if (o.off) b.disabled = true; return b;
    },
    pickMan(title, ids, cb, note) {
      const n = el('div'); n.append(el('div', 'ph', title)); if (note) n.append(el('p', 'ask', note)); const h = el('div', 'hand'); ids.forEach(id => { const s = Camp.s.men[id]; h.append(U.manCard(id, { f: () => { U.closePanel(); cb(id); }, off: s.nerve <= 0, note: s.nerve <= 0 ? 'His hands won’t stop shaking' : null })); }); n.append(h); if (ids.some(id => Camp.s.men[id].known)) { const k = ids.filter(id => Camp.s.men[id].known).map(id => `<b style="font:400 19px var(--sign);color:var(--buff)">${first(MEN[id].name)}</b> ${TRICKS[MEN[id].trick][1]}`).join('<br>'); const p = el('p', '', k); p.style.cssText = 'font-size:17px;line-height:1.34;margin-top:14px'; n.append(p); } U.openPanel(n); onKey = null; focus1(n);
    },

    /* ---------- pages ---------- */
    page(build, o = {}) { openT = performance.now(); screen_.innerHTML = ''; const p = el('div', 'page ' + (o.cls || '')), i = o.raw ? p : el('div', 'in'); if (!o.raw) p.append(i); build(i); screen_.append(p); show(screen_, true); screen_.scrollTop = 0; onKey = o.key || null; pads.classList.remove('on'); focus1(p); },
    closePage() { show(screen_, false); screen_.innerHTML = ''; onKey = null; padsOn(); },

    togglePause() { if (!Game.scene || !Game.scene.live || (U.busy() && !pauseOpen)) return; U.pause(!pauseOpen); },
    pause(on) {
      if (on === pauseOpen) return; if (on && (U.busy() || Game.busy || !Game.scene || !Game.scene.live)) return; pauseOpen = on; Game.paused = on; if (!on) { U.closePage(); return; } In.l = In.r = In.act = 0;
      U.page(n => { n.append(el('h1', '', 'Paused')); n.append(signB('Carry on', '', () => U.pause(false), 'main')); if (Camp.s && !Camp.s.free) n.append(signB('Start this chapter again', 'Everything since the chapter began is undone.', () => { U.pause(false); Camp.retry(); })); if (Camp.s && Camp.s.free) n.append(signB('Start again', '', () => { U.pause(false); Camp.night(); })); U.options(n); n.append(el('h2', '', 'Controls')); n.append(el('p', '', U.controls())); n.append(signB('Leave for the title page', Camp.s && !Camp.s.free ? 'Your section is saved at the start of this chapter.' : '', () => { U.pause(false); Title.open(); })); });
    },
    controls: () => (V.touch ? 'Left thumb: walk. Right thumb: get down, get up, and a button that appears when there is something to do. Hold that button until the ring fills.' : '<kbd>&#9664;</kbd><kbd>&#9654;</kbd> or <kbd>A</kbd><kbd>D</kbd> move. <kbd>Space</kbd> or <kbd>&#9660;</kbd> get down, again to get up. <kbd>E</kbd> do the thing in front of you, held until the ring fills. <kbd>Esc</kbd> pause. <kbd>M</kbd> sound.'),
    options(n) {
      const w = el('div'); const draw = () => { w.innerHTML = ''; if (document.fullscreenEnabled) w.append(signB(`Full screen: ${document.fullscreenElement ? 'on' : 'off'}`, '', () => { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' }); if (p) p.then(draw, () => { /* the browser said no */ }); })); w.append(signB(`Sound: ${Opt.sound ? 'on' : 'off'}`, '', () => { U.toggleSound(); draw(); }), signB(`Flashes and shaking: ${Opt.calm ? 'reduced' : 'full'}`, '', () => { Opt.calm = !Opt.calm; saveOpt(); draw(); }), signB(`Difficulty: ${['Recruit', 'Regular', 'Old soldier'][Opt.level]}`, ['More hits, slower sentries, longer warnings.', 'A fair fight, more or less.', 'Fewer hits, sharper sentries. You were warned.'][Opt.level], () => { Opt.level = (Opt.level + 1) % 3; saveOpt(); draw(); })); }; draw(); n.append(w);
    },
    toggleSound() { Opt.sound = !Opt.sound; saveOpt(); Snd.unlock(); Snd.setOn(Opt.sound); U.toast(Opt.sound ? 'Sound on' : 'Sound off', 1.2); }
  };

  /* thumb buttons */
  const rock = $('#rock'), sides = [...rock.children]; let rid = null;
  const rset = e => { const b = rock.getBoundingClientRect(), l = e.clientX < b.left + b.width / 2; In.l = l ? 1 : 0; In.r = l ? 0 : 1; sides[0].classList.toggle('on', l); sides[1].classList.toggle('on', !l); };
  rock.addEventListener('pointerdown', e => { e.preventDefault(); rid = e.pointerId; try { rock.setPointerCapture(rid); } catch (x) { /* synthetic */ } Snd.unlock(); rset(e); });
  rock.addEventListener('pointermove', e => { if (e.pointerId === rid) rset(e); });
  const rend = e => { if (e.pointerId !== rid) return; rid = null; In.l = In.r = 0; sides.forEach(s => s.classList.remove('on')); }; rock.addEventListener('pointerup', rend); rock.addEventListener('pointercancel', rend); rock.addEventListener('lostpointercapture', rend);
  const hold = (id, dn_, up_) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* synthetic */ } Snd.unlock(); b.classList.add('on'); dn_(); }); const u = () => { b.classList.remove('on'); up_ && up_(); }; b.addEventListener('pointerup', u); b.addEventListener('pointercancel', u); b.addEventListener('lostpointercapture', u); };
  hold('#pact', () => { In.act = 1; In.actHit = true; }, () => { In.act = 0; }); hold('#plow', () => { In.toggleHit = true; }); hold('#ptrick', () => { In.trickHit = true; });
  press($('#bpause'), () => U.togglePause());
  document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('#app')) e.preventDefault(); });
  for (const k of ['pointerdown', 'touchend']) addEventListener(k, () => Snd.unlock(), { passive: true });
  document.addEventListener('gesturestart', e => e.preventDefault());
  return U;
})();
