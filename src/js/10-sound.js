/* All sound is made here, live, from noise and oscillators. No recordings. */
const Snd = (() => {
  let ac = null, out, bus, amb, mus, verb, verbIn, white, brown;
  const loops = {}, want = { wind: 0, rain: 0, gas: 0, guns: 0, larks: 0, crows: 0, crowd: 0 };
  let gunT = 2, birdT = 1.5, crowT = 6;

  function make() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || Loop.manual) return false;
    try { ac = new AC(); } catch (e) { return false; }
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.attack.value = .003; comp.release.value = .22;
    out = ac.createGain(); out.gain.value = Opt.sound ? .9 : 0; out.connect(comp);
    /* a soft ceiling, so that ten shells at once are loud but never crackle */
    const lim = ac.createWaveShaper(), cu = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1, y = x * 3; cu[i] = Math.abs(y) < .6 ? y : Math.sign(y) * (.6 + .36 * Math.tanh((Math.abs(y) - .6) / .36)); } lim.curve = cu; const pre = ac.createGain(); pre.gain.value = 1 / 3; comp.connect(pre); pre.connect(lim); lim.connect(ac.destination);
    bus = ac.createGain(); bus.connect(out);
    amb = ac.createGain(); amb.gain.value = .9; amb.connect(out);
    mus = ac.createGain(); mus.gain.value = .55; mus.connect(out);
    const n = ac.sampleRate * 2; white = ac.createBuffer(1, n, ac.sampleRate); brown = ac.createBuffer(1, n * 2, ac.sampleRate);
    const w = white.getChannelData(0), b = brown.getChannelData(0); let l = 0;
    for (let i = 0; i < n; i++) w[i] = Math.random() * 2 - 1;
    for (let i = 0; i < n * 2; i++) { l = (l + .02 * (Math.random() * 2 - 1)) / 1.02; b[i] = l * 3.4; }
    for (let i = 0; i < 4000; i++) { const k = i / 4000; b[i] = b[i] * k + b[n * 2 - 4000 + i] * (1 - k); }
    /* open country: a long, dull echo */
    const len = ac.sampleRate * 2.4 | 0, ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < len; i++) { const t = i / len; lp += ((Math.random() * 2 - 1) - lp) * (.5 - .42 * t); d[i] = lp * Math.pow(1 - t, 2.6) * (i < 900 ? i / 900 : 1); } }
    verb = ac.createConvolver(); verb.buffer = ir; verbIn = ac.createGain(); verbIn.gain.value = .8; verbIn.connect(verb); verb.connect(out);
    loops.wind = loop(brown, [['bandpass', 420, .5]], amb, .23, 60);
    loops.rain = loop(white, [['highpass', 900], ['lowpass', 6500]], amb, .1);
    loops.gas = loop(white, [['bandpass', 2600, .9]], amb, .06, 300);
    loops.crowd = loop(brown, [['bandpass', 520, 1.4]], amb, .07, 160);
    for (const k in loops) loops[k].g.gain.value = loops[k].base * want[k];
    return true;
  }
  function loop(buf, filters, dest, base, wob) {
    const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; let n = s; const g = ac.createGain(); g.gain.value = 0;
    filters.forEach(([type, f, q], i) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q) b.Q.value = q; n.connect(b); n = b; if (wob && !i) { const o = ac.createOscillator(), og = ac.createGain(); o.frequency.value = .13; og.gain.value = wob * 1.6; o.connect(og); og.connect(b.frequency); o.start(); } });
    n.connect(g); g.connect(dest); s.start(); return { g, base };
  }
  const ok = () => ac && ac.state === 'running' && Opt.sound;
  const now = () => ac.currentTime;
  function panTo(p) { if (!ac.createStereoPanner) return ac.createGain(); const n = ac.createStereoPanner(); n.pan.value = clamp(p || 0, -1, 1); return n; }
  function burst(t, dur, vol, type, f0, f1, q, pan, send, buf) {
    const s = ac.createBufferSource(); s.buffer = buf || white; const f = ac.createBiquadFilter(), g = ac.createGain(), p = panTo(pan);
    f.type = type; f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); f.Q.value = q || .7;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    s.connect(f); f.connect(g); g.connect(p); p.connect(bus); if (send) { const sg = ac.createGain(); sg.gain.value = send; g.connect(sg); sg.connect(verbIn); }
    s.start(t, Math.random() * 1.5, dur + .05); return g;
  }
  function tone(t, dur, vol, type, f0, f1, pan, send, atk = .004, dest) {
    const o = ac.createOscillator(), g = ac.createGain(), p = panTo(pan); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(18, f1), t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + atk); g.gain.exponentialRampToValueAtTime(.0006, t + dur);
    o.connect(g); g.connect(p); p.connect(dest || bus); if (send) { const sg = ac.createGain(); sg.gain.value = send; g.connect(sg); sg.connect(verbIn); }
    o.start(t); o.stop(t + dur + .03); return o;
  }

  const S = {
    unlock() {
      if (!ac && !make()) return;
      if (ac.state !== 'running') { ac.resume && ac.resume(); const b = ac.createBufferSource(); b.buffer = ac.createBuffer(1, 1, 22050); b.connect(ac.destination); b.start(0); }
    },
    sleep(on) { if (!ac) return; if (on) ac.suspend && ac.suspend(); else ac.resume && ac.resume(); },
    setOn(on) { if (!out) return; out.gain.cancelScheduledValues(ac.currentTime); out.gain.setTargetAtTime(on ? .9 : 0, ac.currentTime, .04); },
    amb(o) { for (const k in want) want[k] = o[k] || 0; if (ac) for (const k in loops) { const g = loops[k].g.gain; g.cancelScheduledValues(ac.currentTime); g.setTargetAtTime(loops[k].base * want[k], ac.currentTime, o.now ? .02 : .7); } },
    hush() { S.amb({ now: 1 }); if (ac) { bus.gain.cancelScheduledValues(ac.currentTime); bus.gain.setTargetAtTime(0, ac.currentTime, .015); verbIn.gain.setTargetAtTime(0, ac.currentTime, .015); } },
    unhush() { if (ac) { bus.gain.cancelScheduledValues(ac.currentTime); bus.gain.setTargetAtTime(1, ac.currentTime, .05); verbIn.gain.setTargetAtTime(.8, ac.currentTime, .05); } },
    update(dt) {
      if (!ok()) return;
      if (want.guns > 0 && (gunT -= dt) < 0) { gunT = lerp(4.5, .35, want.guns) * (.4 + Math.random() * 1.2); S.far(.25 + Math.random() * .5 * want.guns); }
      if (want.larks > 0 && (birdT -= dt) < 0) { birdT = 1.2 + Math.random() * 3.4 / want.larks; S.lark(); }
      if (want.crows > 0 && (crowT -= dt) < 0) { crowT = 5 + Math.random() * 9 / want.crows; S.crow(); }
    },

    crack(d = 0, pan = 0) { if (!ok()) return; const t = now(), v = lerp(.5, .1, d); burst(t, .035, v, 'highpass', 1400, 900, .7, pan); burst(t, .22, v * .8, 'lowpass', lerp(2600, 700, d), 160, .5, pan, .7); },
    shot(d = 0, pan = 0) { if (!ok()) return; const t = now(), v = lerp(.3, .07, d); burst(t, .055, v, 'bandpass', lerp(1900, 900, d), 600, .8, pan, .35); tone(t, .07, v * .8, 'triangle', 190, 70, pan); },
    zip(pan = 0) { if (!ok()) return; burst(now(), .1, .42, 'bandpass', 4200 + Math.random() * 1500, 1200, 5, pan); },
    dirt(pan = 0) { if (!ok()) return; burst(now(), .07, .26, 'lowpass', 900, 200, .7, pan); },
    whine(dur, pan = 0, vol = 1) { if (!ok()) return; const t = now(), o = ac.createOscillator(), g = ac.createGain(), p = panTo(pan); o.type = 'sine'; o.frequency.setValueAtTime(2100, t); o.frequency.exponentialRampToValueAtTime(420, t + dur); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.09 * vol, t + dur * .85); g.gain.linearRampToValueAtTime(0, t + dur); o.connect(g); g.connect(p); p.connect(bus); o.start(t); o.stop(t + dur + .02); const s = ac.createBufferSource(); s.buffer = white; s.loop = true; const f = ac.createBiquadFilter(), ng = ac.createGain(); f.type = 'bandpass'; f.Q.value = 6; f.frequency.setValueAtTime(3000, t); f.frequency.exponentialRampToValueAtTime(600, t + dur); ng.gain.setValueAtTime(.0001, t); ng.gain.exponentialRampToValueAtTime(.12 * vol, t + dur * .9); ng.gain.linearRampToValueAtTime(0, t + dur); s.connect(f); f.connect(ng); ng.connect(p); s.start(t); s.stop(t + dur + .02); },
    boom(d = 0, pan = 0) { if (!ok()) return; const t = now(), v = lerp(1, .22, d); burst(t, lerp(1.5, 1.1, d), v * .95, 'lowpass', lerp(2400, 420, d), 45, .5, pan, .7); tone(t, .55, v * .95, 'sine', 105, 26, pan, .3); burst(t, .09, v * .6, 'highpass', 800, 300, .5, pan); burst(t + .28, .8, v * .16, 'bandpass', 1500, 500, .6, pan); },
    far(v = .4) { if (!ok()) return; const t = now(); burst(t, 1.3 + Math.random(), v * .5, 'lowpass', 190, 40, .5, Math.random() * 1.6 - .8, .3, brown); tone(t, .5, v * .16, 'sine', 62, 26, 0); },
    pop() { if (!ok()) return; const t = now(); tone(t, .14, .22, 'sine', 210, 70, .5, .4); burst(t, .5, .08, 'bandpass', 700, 2600, 3, .5); burst(t + .95, .3, .2, 'bandpass', 2400, 700, 1, 0, .7); burst(t + 1.05, 3.6, .035, 'bandpass', 5200, 3300, 2); },
    foot(kind) {
      if (!ok()) return; const t = now(), r = Math.random();
      if (kind === 'board') { tone(t, .07, .15, 'triangle', 170 + r * 60, 90, 0); burst(t, .04, .08, 'bandpass', 1100, 500, 2); }
      else if (kind === 'water') { burst(t, .16, .2, 'bandpass', 900 + r * 500, 420, 2.5); burst(t + .05, .12, .09, 'highpass', 2600, 1800, .6); }
      else if (kind === 'mud') { burst(t, .11, .26, 'lowpass', 520 + r * 200, 160, 2.4); burst(t + .09, .07, .12, 'bandpass', 800, 1500, 4); }
      else if (kind === 'crawl') burst(t, .17, .12, 'bandpass', 700 + r * 300, 330, 1.2);
      else burst(t, .07, .17, 'bandpass', 900 + r * 400, 380, 1.1);
    },
    snip() { if (!ok()) return; const t = now(); tone(t, .05, .12, 'square', 3100, 1900, .1, .2); tone(t + .012, .5, .05, 'sine', 2350, 2100, .1, .4); burst(t, .03, .12, 'highpass', 3000, 0, .7, .1); },
    twang() { if (!ok()) return; const t = now(); [480, 733, 1130, 1610].forEach((f, i) => tone(t + i * .008, .9 - i * .15, .06, 'triangle', f, f * .97, .1, .5)); },
    whistle(dur = 1.1, v = .16) { if (!ok()) return; const t = now(); [2790, 2838].forEach(f => { const o = ac.createOscillator(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); o.type = 'triangle'; o.frequency.value = f; l.frequency.value = 27; lg.gain.value = 60; l.connect(lg); lg.connect(o.frequency); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .03); g.gain.setValueAtTime(v, t + dur - .08); g.gain.exponentialRampToValueAtTime(.0005, t + dur); o.connect(g); g.connect(bus); g.connect(verbIn); o.start(t); l.start(t); o.stop(t + dur + .02); l.stop(t + dur + .02); }); },
    gong(n = 5) { if (!ok()) return; for (let i = 0; i < n; i++) { const t = now() + i * .27; [523, 811, 1307, 1733].forEach((f, k) => tone(t, .9 - k * .16, .1 / (k + 1), 'triangle', f, f * .995, -.3, .4)); burst(t, .03, .12, 'highpass', 2000, 0, .7, -.3); } },
    heart() { if (!ok()) return; const t = now(); tone(t, .13, .34, 'sine', 62, 38, 0); tone(t + .19, .15, .24, 'sine', 54, 34, 0); },
    rat() { if (!ok()) return; const t = now(), f = 3300 + Math.random() * 900; tone(t, .06, .085, 'square', f, f * 1.3, 0); tone(t + .08, .07, .075, 'square', f * 1.2, f * .8, 0); },
    thwack() { if (!ok()) return; const t = now(); burst(t, .08, .4, 'lowpass', 1500, 200, .8); tone(t, .12, .3, 'triangle', 240, 80, 0); tone(t, .2, .05, 'sine', 1900, 1750, 0, .2); },
    lark() { if (!ok()) return; let t = now(); const p = Math.random() * 1.4 - .7, n = 8 + Math.random() * 12 | 0; for (let i = 0; i < n; i++) { const f = 3100 + Math.random() * 1900; tone(t, .05, .06, 'sine', f, f * (Math.random() < .5 ? 1.25 : .8), p, .2); t += .055 + Math.random() * .05; } },
    crow() { if (!ok()) return; let t = now(); const p = Math.random() * 1.4 - .7; for (let i = 0; i < 2 + Math.random() * 2; i++) { const s = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), pn = panTo(p); s.type = 'sawtooth'; s.frequency.setValueAtTime(430, t); s.frequency.linearRampToValueAtTime(330, t + .24); f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = 2; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.13, t + .03); g.gain.exponentialRampToValueAtTime(.0005, t + .26); s.connect(f); f.connect(g); g.connect(pn); pn.connect(verbIn); pn.connect(bus); s.start(t); s.stop(t + .3); t += .36; } },
    splash() { if (!ok()) return; const t = now(); burst(t, .35, .4, 'bandpass', 700, 1800, 1); burst(t + .06, .5, .2, 'lowpass', 1500, 300, .7); },
    cloth() { if (!ok()) return; burst(now(), .16, .13, 'bandpass', 1500, 500, .8); },
    hurt() { if (!ok()) return; const t = now(); tone(t, .22, .4, 'sine', 130, 40, 0); burst(t, .12, .35, 'lowpass', 1800, 200, .7); },
    gasp() { if (!ok()) return; const t = now(); burst(t, .28, .09, 'bandpass', 900, 2200, 1.6); },
    cough(pan = 0) { if (!ok()) return; const t = now(); burst(t, .12, .62, 'bandpass', 780, 420, 1.6, pan); burst(t + .2, .16, .5, 'bandpass', 700, 380, 1.6, pan); },
    click() { if (!ok()) return; tone(now(), .05, .09, 'triangle', 320, 170, 0); },
    paper() { if (!ok()) return; const t = now(); burst(t, .13, .07, 'bandpass', 3200, 5200, .8); burst(t + .07, .1, .05, 'bandpass', 5200, 2600, .8); },
    pencil() { if (!ok()) return; burst(now(), .24, .09, 'bandpass', 3000, 3900, 1.6); },
    good() { if (!ok()) return; const t = now(); [392, 494, 587].forEach((f, i) => reed(t + i * .1, f, .26, .05)); },
    bad() { if (!ok()) return; const t = now(); [294, 262].forEach((f, i) => reed(t + i * .16, f, .34, .05)); },
    kick() { if (!ok()) return; const t = now(); tone(t, .12, .34, 'sine', 190, 75, 0); burst(t, .04, .14, 'lowpass', 1300, 300, .7); },
    clunk() { if (!ok()) return; const t = now(); tone(t, .09, .2, 'triangle', 140, 70, 0); burst(t, .05, .12, 'bandpass', 700, 300, 1.4); },
    tick() { if (!ok()) return; tone(now(), .028, .07, 'square', 2400, 1700, 0); },
    engine() { if (!ok()) return; const t = now(); tone(t, 1.3, .05, 'sawtooth', 74, 71, 0, .2, .3); },

    /* a mouth organ and, across the way, men singing */
    organ(notes, bpm = 72, vol = .05, delay = 0) { if (!ok()) return 0; let t = now() + .05 + delay; const b = 60 / bpm; for (const [n, d] of notes) { if (n) reed(t, midi(n), d * b * .97, vol); t += d * b; } return t - now(); },
    choir(notes, bpm = 60, vol = .05, delay = 0) { if (!ok()) return 0; let t = now() + .05 + delay; const b = 60 / bpm; for (const [n, d] of notes) { if (n) { voice(t, midi(n - 12), d * b, vol); voice(t, midi(n - 24), d * b, vol * .8); voice(t, midi(n - 12) * 1.004, d * b, vol * .7); } t += d * b; } return t - now(); },
    stopMusic() { if (!ac) return; mus.gain.cancelScheduledValues(ac.currentTime); mus.gain.setTargetAtTime(0, ac.currentTime, .25); const old = mus; mus = ac.createGain(); mus.gain.value = .55; mus.connect(out); setTimeout(() => { try { old.disconnect(); } catch (e) { /* gone already */ } }, 1800); }
  };
  const midi = n => 440 * Math.pow(2, (n - 69) / 12);
  function reed(t, f, dur, vol) {
    const g = ac.createGain(), bp = ac.createBiquadFilter(), lp = ac.createBiquadFilter(), tr = ac.createOscillator(), tg = ac.createGain();
    bp.type = 'peaking'; bp.frequency.value = f * 3; bp.gain.value = 7; bp.Q.value = .9; lp.type = 'lowpass'; lp.frequency.value = 2900;
    [-5, 6].forEach(c => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = c; o.connect(bp); o.start(t); o.stop(t + dur + .12); });
    tr.frequency.value = 5.2; tg.gain.value = vol * .16; tr.connect(tg); tg.connect(g.gain); tr.start(t); tr.stop(t + dur + .12);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .05); g.gain.setValueAtTime(vol, t + Math.max(.06, dur - .07)); g.gain.linearRampToValueAtTime(.0001, t + dur + .08);
    bp.connect(lp); lp.connect(g); g.connect(mus); const s = ac.createGain(); s.gain.value = .5; g.connect(s); s.connect(verbIn);
  }
  function voice(t, f, dur, vol) {
    const o = ac.createOscillator(), v = ac.createOscillator(), vg = ac.createGain(), g = ac.createGain(), a = ac.createBiquadFilter(), b = ac.createBiquadFilter(), lp = ac.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.value = f; v.frequency.value = 4.6 + Math.random(); vg.gain.value = f * .008; v.connect(vg); vg.connect(o.frequency);
    a.type = 'bandpass'; a.frequency.value = 480; a.Q.value = 3; b.type = 'bandpass'; b.frequency.value = 860; b.Q.value = 4; lp.type = 'lowpass'; lp.frequency.value = 1500;
    o.connect(a); o.connect(b); a.connect(lp); b.connect(lp); lp.connect(g);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .16); g.gain.setValueAtTime(vol, t + Math.max(.18, dur - .16)); g.gain.linearRampToValueAtTime(.0001, t + dur + .1);
    g.connect(mus); g.connect(verbIn); o.start(t); v.start(t); o.stop(t + dur + .15); v.stop(t + dur + .15);
  }
  return S;
})();

/* Silent Night, Franz Xaver Gruber, 1818 */
const TUNE_NIGHT = [[67, 1.5], [69, .5], [67, 1], [64, 3], [67, 1.5], [69, .5], [67, 1], [64, 3], [74, 2], [74, 1], [71, 3], [72, 2], [72, 1], [67, 3],
  [69, 2], [69, 1], [72, 1.5], [71, .5], [69, 1], [67, 1.5], [69, .5], [67, 1], [64, 3], [69, 2], [69, 1], [72, 1.5], [71, .5], [69, 1], [67, 1.5], [69, .5], [67, 1], [64, 3],
  [74, 2], [74, 1], [77, 1.5], [74, .5], [71, 1], [72, 3], [76, 3], [72, 1.5], [67, .5], [64, 1], [67, 1.5], [65, .5], [62, 1], [60, 5]];
/* a slow air written for this game */
const TUNE_LINE = [[62, 1.5], [65, .5], [67, 1], [69, 3], [72, 1.5], [69, .5], [67, 1], [65, 3], [67, 1.5], [65, .5], [62, 1], [60, 2], [62, 1], [62, 5], [0, 3],
  [69, 1.5], [70, .5], [72, 1], [74, 3], [72, 1.5], [69, .5], [67, 1], [69, 3], [65, 1.5], [67, .5], [65, 1], [62, 2], [60, 1], [62, 5], [0, 6]];
