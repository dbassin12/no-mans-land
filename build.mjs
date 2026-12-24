// Puts src/ together into one file, index.html. Run: node build.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const r = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const font = (name, file) => `@font-face{font-family:"${name}";src:url(data:font/woff2;base64,${readFileSync(new URL('src/fonts/' + file, import.meta.url)).toString('base64')}) format("woff2");font-display:block}`;
const js = readdirSync(new URL('src/js/', import.meta.url)).filter(f => f.endsWith('.js')).sort().map(f => `/* ==== ${f} ==== */\n` + r('src/js/' + f)).join('\n');
const out = r('src/index.src.html')
  .replace('/*FONTS*/', () => font('League Gothic', 'league-gothic.woff2') + '\n' + font('Goudy Bookletter 1911', 'goudy-bookletter-1911.woff2'))
  .replace('/*CSS*/', () => r('src/style.css'))
  .replace('/*JS*/', () => js);
writeFileSync(new URL('index.html', import.meta.url), out);
console.log('index.html', (out.length / 1024).toFixed(0) + ' KB');
