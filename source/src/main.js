import './ver.js';
import {ST,boot,draw,quality,resize,light,F,U,K,WR,PR,X,RD,HD,fx,T} from './stage.js';
import {G,step,runAll,clearRun,cut,wait,until,every,Skip,token} from './core.js';
import * as IN from './input.js';
import {I} from './input.js';
import * as PL from './player.js';
import {P} from './player.js';
import * as S from './audio.js';
import * as VO from './vo.js';
import * as UI from './ui.js';
import * as MU from './music.js';
import * as SC from './scene.js';
import * as W from './war.js';
import * as TR from './trench.js';
import * as CH from './charge.js';
import * as FI from './fight.js';
import {roll} from './roll.js';
import * as D from './death.js';
import * as B from './bits.js';
import {rats,loadFoot,tickFoot,dress} from './bits.js';
import {clamp,damp} from './util.js';
import CRED from './credits.js';
const cv=document.getElementById('c');const Q=new URLSearchParams(location.search);G.test=Q.has('test');if(G.test)ST.keep=true;
const store={get(k,d){try{return localStorage.getItem('nml3_'+k)??d}catch(e){return d}},set(k,v){try{localStorage.setItem('nml3_'+k,v)}catch(e){}}};
const bright=v=>{fx.gam=1/v;store.set('br',v)},proj=()=>+store.get('br',1.14)>1.3;
const NAMES=['The trench','Zero hour','No man\'s land','Their trench','Roll call'];let chapter=0,running=false,booted=false;
// ---- the clock
export function update(dt){IN.poll(dt);if(I.hit.pause&&running&&!UI.E.pick.matches(':not(.off)')){pause(!G.paused)}if(G.paused){IN.flush();return}
 G.dt=dt*G.slow;const d=G.dt;G.t+=d;step();runAll(d);SC.tick(d);tickFoot();for(const r of [...rats])r.upd(d);
 if(P.autoHold!==false&&ST.arms.mode=='rifle'&&!FI.GUN.on&&P.free)P.hold=P.down?'prone':P.v>1.9?'run':'hip';
 PL.update(d);W.update(d);VO.tick();UI.tick();
 ST.arms.mud(P.mudT);ST.arms.update(d,{v:P.v,ph:P.ph,lx:I.lx,ly:I.ly,time:G.t,hold:P.hold,shake:P.fear,k:P.hold=='stab'?26:P.hold=='aim'?12:8});
 if(P.arms&&!P.scopeOn&&ST.cam){const f=P.hold=='aim'&&ST.arms.mode=='rifle'?44:62+clamp(P.v-3,0,1.6)*3;if(Math.abs(ST.cam.fov-f)>.05){ST.cam.fov=damp(ST.cam.fov,f,9,d);ST.cam.updateProjectionMatrix()}}
 fx.flash=Math.max(0,fx.flash-d*3.6);fx.lens=Math.max(0,fx.lens-d*.035);fx.exp=damp(fx.exp,P.expo??(P.scopeOn?fx.exp:P.world=='trench'?1.7:P.world=='ger'?1.55:P.world=='x'?1.75:1.15),1.6,d);fx.blur=damp(fx.blur,clamp(S.A.muf*.75+fx.hurt*.4),6,d);fx.tunnel=damp(fx.tunnel,(P.fear||0)*.35+(P.wire>.3?.25:0),2,d);
 if(P.world=='open'&&ST.arms.rf)ST.arms.rf.u.uMud.value=P.mudT*.7;X.update(d,ST.cam);IN.flush()}
// ---- picture quality follows the computer
// pick a picture this computer can keep up with: judged by its usual frames, not by the odd stall
let fs=[],lastQ=0,fell=false,ups=1,good=0;function auto(ms){if(store.get('q','auto')!='auto'||G.t<2||document.hidden)return;fs.push(ms);if(fs.length<150)return;const s=fs.sort((x,y)=>x-y),p=s[Math.floor(s.length*.7)];fs=[];const n=performance.now(),o=['low','mid','high'],i=o.indexOf(ST.q);if(p>28){good=0;if(n-lastQ>5000){lastQ=n;fell=true;if(i>0)quality(o[i-1]);else if(ST.Q.px>.45){ST.Q.px*=.85;resize()}}}else if(p<18.5&&fell&&ups>0&&i<2){if(++good>7){ups--;good=0;lastQ=n;quality(o[i+1])}}else good=0}
let last=0;function frame(t){requestAnimationFrame(frame);if(!booted||G.test&&!G.live)return;const ms=t-last;last=t;const dt=Math.min(.05,Math.max(.001,ms/1000));update(dt);draw(G.t);auto(ms)}
// ---- the story
const parts=[async()=>TR.run(),async m=>CH.zero(m),async()=>CH.cross({fresh:G.fresh}),async()=>FI.fight({fresh:G.fresh}),async()=>roll()];
export async function play(i){cut();running=true;chapter=i;clearRun();await Promise.resolve();UI.show('title',false);UI.show('cred',false);clean();G.fresh=true;if(i<=1){G.played=[];G.me=0;G.men=803;G.flags={};CH.CH.bert=0}let m=null;const k=token();try{for(;i<5;i++){chapter=i;store.set('ch',i);m=await parts[i](m);if(token()!=k)return;G.fresh=false}store.set('ch',0);done()}catch(e){if(e instanceof Skip)return;console.error(e.stack||e);G.err=String(e.stack||e);if(token()==k&&i<4)play(i+1)}}
function clean(){S.allOff(.3);S.hide(0);CH.noWatch();VO.stop();MU.score.stop(.4);TR.hush(.4);UI.clear();SC.clearCast();P.rail=null;P.look0=null;P.block=null;P.onstep=null;P.scopeOn=false;P.look=true;P.alive=true;P.roll=0;P.lim=null;P.wound=0;P.slow=1;ST.arms.custom=null;ST.arms.show('none');FI.GUN.on=false;Object.assign(fx,{blood:0,hurt:0,flash:0,lens:0,scope:0,dark:1,sat:.95,letter:0});S.muffle(0);S.tone(false);S.bus('world',1,.3);S.bus('amb',1,.3);G.slow=1;G.god=false;if(ST.lamp){ST.lamp.intensity=0;ST.lamp.color.set(0xffb060)}P.look0b=false;CH.CH.died=false;CH.CH.other=false;W.reset();X.clear();U.uFogD.value=.0085;for(const r of [...rats])r.remove()}
export const skip=()=>{if(chapter<4)play(chapter+1);else title()};
function done(){running=false;IN.free();credits(true)}
// ---- menus
function pause(on){G.paused=on;UI.show('menu',on);S.pause(on);if(on){IN.free();menu()}else{IN.lock();cv.focus()}}
function menu(){const e=UI.E.menu,q=store.get('q','auto');e.innerHTML=`<h2>Paused</h2><div class="two"><div><button data-a="go">Go on</button><button data-a="re">Start this part again</button><button data-a="sk">${chapter<4?'Skip to: '+NAMES[chapter+1]:'Finish'}</button><button data-a="ti">Back to the title</button><button data-a="fs">Full screen</button><button data-a="q">Picture: ${{auto:'automatic',low:'fast',mid:'medium',high:'best'}[q]}</button></div><div><label>Sound <input type="range" min="0" max="1" step=".05" value="${S.A.vol}"></label><label>Brightness <input type="range" id="br" min=".9" max="2" step=".05" value="${1/fx.gam}"></label><label>Look speed <input type="range" id="sn" min=".3" max="2.2" step=".1" value="${I.sens}"></label></div></div><table><tr><td><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd></td><td>move</td><td><kbd>←</kbd> <kbd>→</kbd></td><td>turn without a mouse</td></tr><tr><td><kbd>SPACE</kbd></td><td>get down, get up</td><td><kbd>E</kbd></td><td>use, cut wire, throw a bomb</td></tr><tr><td><kbd>SHIFT</kbd></td><td>sprint</td><td><kbd>F</kbd> or click</td><td>shoot, stab when close</td></tr></table>`;e.onclick=ev=>{const a=ev.target.dataset&&ev.target.dataset.a;if(!a)return;if(a=='go')pause(false);if(a=='re'){pause(false);play(chapter)}if(a=='sk'){pause(false);skip()}if(a=='ti'){pause(false);IN.free();title()}if(a=='fs')full();if(a=='q'){const o=['auto','low','mid','high'],n=o[(o.indexOf(q)+1)%4];store.set('q',n);quality(n=='auto'?'high':n);menu();draw(G.t)}};const [v,b,s]=e.querySelectorAll('input');v.oninput=()=>S.setVol(+v.value);b.oninput=()=>{bright(+b.value);draw(G.t)};s.oninput=()=>{I.sens=+s.value;store.set('sens',I.sens)}}
function full(){try{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()}catch(e){}}
function credits(end){const e=UI.E.cred;e.innerHTML=`<button>${end?'Back to the title':'Close'}</button>`+CRED;UI.show('cred');e.scrollTop=0;e.querySelector('button').onclick=()=>{UI.show('cred',false);if(end)title()}}
let ready=false;function title(){cut();clearRun();running=false;if(booted)clean();UI.clear();UI.show('cred',false);const e=UI.E.title;const ch=+store.get('ch',0);e.innerHTML=`<div><h1>No Man's<br>Land</h1><p class="w">1 July 1916. You are a soldier in a London battalion. By tonight most of these men will be gone, and you will probably not make it across.</p><button class="st" ${ready?'':'disabled'}>${ready?'Begin':'Loading'}</button><div id="load"><i style="width:${ready?100:0}%"></i></div></div><div class="row">${NAMES.map((n,i)=>`<button data-c="${i}">${n}</button>`).join('')}<button data-c="x">About and credits</button><button data-c="p">Brighter for a projector: ${proj()?'on':'off'}</button><button data-c="f">Full screen</button></div>`;if(ready)e.querySelector('#load').style.visibility='hidden';UI.show('title');e.onclick=async ev=>{const t=ev.target;if(t.classList.contains('st')&&ready)go(0);const c=t.dataset&&t.dataset.c;if(c=='x')credits();else if(c=='f')full();else if(c=='p'){bright(proj()?1.14:1.5);t.textContent='Brighter for a projector: '+(proj()?'on':'off')}else if(c!==undefined&&ready)go(+c)};if(booted)show()}
// behind the title: the empty trench at dawn, seen slowly
function show(){fx.dark=0;ST.light=light;light('dawn');U.uFogD.value=.011;P.world='trench';P.free=false;P.look=false;P.cam=ST.cam;P.arms=ST.arms;P.block=null;fx.exp=1.6;for(const [k,x,z,y,c] of [['brit/a/brodie',5.2,-.72,0,'stand'],['brit/c/brodie',7.6,-.36,Math.PI,'sit'],['brit/b/brodie',2.4,.55,2.6,'slump']])SC.man(k,x,z,y,c,{y:F.floorB(x,z)+(c=='stand'?.46:0)});P.rail={t:0,d:1e9,f:()=>{const t=G.t*.05;P.x=.95+Math.sin(t)*.35;P.z=.42;P.y=F.floorB(1,.4);P.eye=1.42+Math.sin(t*1.7)*.05;P.yaw=-Math.PI/2+.10+Math.sin(t*.9)*.06;P.pitch=.02+Math.sin(t*1.3)*.02}};let s=0;every(dt=>{s-=dt;if(s<0){s=1.6;X.smoke(1+Math.random()*9,F.floorB(4,0)+.5,.3,1.8,{a:.12,life:8})}})}
async function go(i){if(!ready)return;const e=UI.E.title;try{await S.init();await decode()}catch(x){console.warn(x)}IN.lock();cv.focus();play(i)}
let packs=[],dec=null;async function decode(){if(!dec)dec=(async()=>{for(const p of packs)await S.decode(await p);await VO.ready();await MU.ready()})();return dec}
// show the machine everything once behind the closed curtain, so nothing has to be fetched in the middle of a fight
async function warm(){const c=ST.cam,a=ST.arms,men=[],ks=K.kinds();fx.dark=1;ks.forEach((k,i)=>{for(let l=0;l<3;l++){const m=new K.Man({kind:k,force:l,x:20+(i-6)*.8,z:-12-l*1.5,y:F.ground(20,-13)});m.play('idle',0);men.push(m)}});const things=[B.getSeam(),B.getCandle(),B.getMug(),CH.mkWatch()],nade=PR.put('stick_grenade',20,F.ground(20,-9)+.5,-9);ST.S.add(nade);X.boom(20,F.ground(20,-30),-30,1);X.muzzle(20,1.6,-10,1);X.streak(20,1.6,-12,1,0,0,5);
 const fg=F.floorG(22.5,F.ZG)+1.6,fb=F.floorB(17,.3)+1.6,V=[[20,F.ground(20,-6)+1.7,-6,0,'rifle'],[20,F.ground(20,-60)+2.4,-60,0,'bare'],[20,F.ground(20,-138)+2,-138,0,'rifle'],[22.5,fg,F.ZG,1.57,'rifle'],[22.5,fg,F.ZG,-1.57,'rifle'],[13.9,fg,F.ZG-.4,1.2,'rifle'],[17,fb,.3,0,'bare'],[17,fb,.3,1.57,'none'],[17,fb,.3,-1.57,'none'],[-2,F.floorB(-2,26)+1.6,26,.6,'none'],[24,F.ground(24,56)+1.6,56,0,'none']];
 try{for(const [x,y,z,w,h] of V){a.show(h);if(h=='bare')a.g.add(...things);c.position.set(x,y,z);c.rotation.set(0,w,0,'YXZ');c.updateMatrixWorld();X.update(.02,c);ST.shN=0;draw(0);if(h=='bare')a.g.remove(...things);await new Promise(r=>setTimeout(r,0))}}
 finally{for(const m of men)m.remove();a.g.remove(...things);ST.S.remove(nade);X.clear();a.show('none');ST.shN=0}}
async function start(){UI.init();IN.init(cv);I.sens=+store.get('sens',1);fx.gam=1/+store.get('br',1.14);title();I.onunlock=()=>{if(running&&!G.paused&&!G.test)pause(true)};const bar=k=>{const b=document.querySelector('#load i');if(b)b.style.width=Math.round(k*100)+'%'};packs=[S.pack('a/core.mp3','a/core.json'),S.pack('a/beds.mp3','a/beds.json')];const vo=VO.load(),mu=MU.load(['zero','charge','fight','roll','d1','d2','d3','d4','d5','d6','d7','d8']);const q=store.get('q','auto');try{await boot(cv,k=>bar(k*.9),{low:1,mid:1,high:1}[q]?q:(Q.get('q')||'high'))}catch(e){console.error(e.stack||e);UI.E.title.innerHTML=`<div><h1>No Man's<br>Land</h1><p class="w">This computer or browser could not start the 3D picture. Try Chrome or Edge, and check that hardware acceleration is turned on in its settings.</p></div>`;window.READY=-1;return}P.cam=ST.cam;P.arms=ST.arms;await loadFoot();await document.fonts.load('600 40px Say');dress();if(!G.test||Q.has('warm')){bar(.95);const t0=performance.now();try{await warm()}catch(e){console.warn('warm',e)}G.warm=performance.now()-t0}booted=true;await Promise.all([...packs,vo,mu]).catch(e=>console.warn(e));bar(1);ready=true;title();window.READY=1}
addEventListener('resize',()=>{if(booted)resize()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&running&&!G.paused&&!G.test)pause(true)});
window.NM={G,P,I,S,VO,UI,SC,W,TR,CH,FI,D,ST,F,U,K,WR,PR,X,RD,HD,fx,T,IN,PL,play,skip,update,draw,title,sound:async()=>{await S.init();await decode()},step(n,dt=1/30,each){for(let i=0;i<n;i++){each&&each(i);update(dt)}}};
start().then(()=>requestAnimationFrame(frame));
