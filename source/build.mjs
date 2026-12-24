import {build} from 'esbuild';import fs from 'fs';import {gzipSync} from 'zlib';import {createHash} from 'crypto';
const t=process.argv[2]&&!process.argv[2].startsWith('--')?process.argv[2]:'main',min=process.argv.includes('--min');fs.mkdirSync('dist',{recursive:true});fs.cpSync('static','dist',{recursive:true});const o=t=='main'?'game.js':'test.js';
const VER=min?Date.now().toString(36):'dev',S=fs.readdirSync('src').map(f=>fs.readFileSync('src/'+f,'utf8')).join();
// models no code names stay at home. geometry gets a squeezed copy beside it. every file gets a number from its contents. NEED: bytes to fetch before "Begin", music comes after
const FV={};let NEED=0;for(const d of ['a','data','f','m','tex'])for(const n of fs.readdirSync('static/'+d)){const u=d+'/'+n,p='dist/'+u;if(d=='m'&&!S.includes("'"+n.slice(0,-4)+"'")){fs.rmSync(p);continue}
 let b=fs.readFileSync(p);const add=(u,b)=>{FV[u]=createHash('sha1').update(b).digest('hex').slice(0,8)};add(u,b);if(/\.(bin|glb)$/.test(n)){b=gzipSync(b,{level:9});fs.writeFileSync(p+'.z',b);add(u+'.z',b)}if(!/^a\/m_/.test(u))NEED+=b.length}
await build({entryPoints:['src/'+t+'.js'],bundle:true,outfile:'dist/'+o,format:'esm',minify:min,target:'es2021',logLevel:'warning',legalComments:'none',define:{VER:JSON.stringify(VER),FV:JSON.stringify(FV),NEED:''+NEED}});
if(t=='main')fs.writeFileSync('dist/index.html',fs.readFileSync('page.html','utf8').replace('src="game.js"','src="game.js?v='+VER+'"'));else fs.writeFileSync('dist/test.html','<!doctype html><meta charset=utf-8><title>t</title><body><script type=module src=test.js></script>');
