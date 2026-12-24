/* Start. */
addEventListener('resize', () => resize());
addEventListener('orientationchange', () => setTimeout(() => resize(true), 250));
if (location.hash.startsWith('#test')) { Loop.manual = !location.hash.includes('live'); window.NML = { Game, Loop, V, In, UI, Camp, Title, Ending, Night, R: s => { R = RNG(s); let q = RNG(s + 1); Math.random = () => q(); }, Snd, Store, Opt, ALBUM, CARDS, MEN, Cam, Trench, Rescue, Truce, GasRun, ZeroHour, Dusk, Bearers, LastRun, RatHunt, Scope, resize, postCard, TitleScene, X, Y }; }
(async () => {
  try { await Promise.race([Promise.all([document.fonts.load('30px "League Gothic"'), document.fonts.load('20px "Goudy Bookletter 1911"')]), wait(2500)]); } catch (e) { /* the page still works in Arial Narrow */ }
  resize(true); Tex.make(); UI.off(); Title.open(); if (!Loop.manual) requestAnimationFrame(t => { Loop.last = t; Loop.tick(t); });
})();
setInterval(() => { if (!Loop.manual && !Game.paused) Snd.update(.1); }, 100);
