import {build} from 'esbuild';import fs from 'fs';
const t=process.argv[2]&&!process.argv[2].startsWith('--')?process.argv[2]:'main';fs.mkdirSync('dist',{recursive:true});fs.cpSync('static','dist',{recursive:true});const o=t=='main'?'game.js':'test.js';
const VER=process.argv.includes('--min')?Date.now().toString(36):'dev';
await build({entryPoints:['src/'+t+'.js'],bundle:true,outfile:'dist/'+o,format:'esm',minify:process.argv.includes('--min'),target:'es2021',logLevel:'warning',legalComments:'none',define:{VER:JSON.stringify(VER)}});
if(t=='main')fs.writeFileSync('dist/index.html',fs.readFileSync('page.html','utf8').replace('src="game.js"','src="game.js?v='+VER+'"'));else fs.writeFileSync('dist/test.html','<!doctype html><meta charset=utf-8><title>t</title><body><script type=module src=test.js></script>');
