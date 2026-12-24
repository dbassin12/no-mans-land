// chapter 5. who answers
import {ST,F,K,T,fx,X,U} from './stage.js';
import {G,until,wait,every,tween} from './core.js';
import * as PL from './player.js';
import {P} from './player.js';
import * as S from './audio.js';
import {say,has} from './vo.js';
import * as UI from './ui.js';
import {I} from './input.js';
import {man,fade,fadeBg,face,clearCast,cast} from './scene.js';
import * as W from './war.js';
import {bed,hush} from './trench.js';
import {MEN,kindOf} from './death.js';
import {score} from './music.js';
import {clamp,lerp,rng} from './util.js';
const r=rng(7);
export async function roll(){UI.clear();W.reset();clearCast();hush(1);ST.light('dusk');U.uFogD.value=.007;fx.exp=1.75;fx.sat=.72;fx.dark=1;fx.blood=fx.hurt=fx.lens=0;S.muffle(0);S.space(false);S.bus('world',1,.5);S.bus('amb',1,.5);G.men=286;
 const X0=24,Z0=56;P.world='x';PL.place(X0,Z0,0);P.world='x';P.free=false;P.fear=.2;P.wound=0;ST.arms.show('none');P.pitch=.02;P.rail={t:0,d:1e9,f:()=>{P.x=X0;P.z=Z0;P.y=F.ground(X0,Z0);P.eye=1.60;P.yaw=clamp(P.yaw,-1.25,1.25);P.pitch=clamp(P.pitch,-.5,.35)}};
 // what is left of the company, in a hollow square, with the spaces where the others used to stand
 const at=(dx,dz,yaw,k,c,o)=>man(k,X0+dx,Z0+dz,yaw,c,{y:F.ground(X0+dx,Z0+dz),mud:.7,blood:r()<.6?1:0,wd:[r.s()*.1,r.r(.9,1.6),-.1,.12],...o});const cpl=at(-.25,-3.3,Math.PI,'brit/d/brodie','idle',{blood:1,wd:[.06,1.62,-.07,.07],mud:.62});const L=[at(-4.3,-3.9,-1.45,'brit/a/bare','stand'),at(-4.5,-6.9,-1.3,'brit/b/bare','nerv'),at(-4.0,-9.9,-1.1,'brit/c/brodie','stand'),at(4.5,-4.7,1.45,'brit/b/bare','stand'),at(4.9,-9.0,1.2,'brit/wilf/bare'.replace('wilf',G.flags.told?'a':'a'),'nerv2'),at(3.0,-6.4,1.9,'brit/a/brodie','slump'),at(-2.6,-13.5,-.6,'brit/d/brodie','sitc',{y:F.ground(X0-2.6,Z0-13.5)-.18}),at(1.15,.25,0,'brit/c/brodie','stand'),at(-3.4,.1,0,'brit/d/brodie','stand')];const wk=at(11,-17,Math.PI/2,'brit/b/brodie','walkhurt');every(dt=>{if(wk.dead||!cast.has(wk))return false;wk.x-=.6*dt;wk.y=F.ground(wk.x,wk.z)});
 for(let i=0;i<16;i++)X.puffwall(X0+r.s()*95,-60-r()*90,r.r(16,30),{a:.34,c:[.20,.17,.16],life:90,t:20+r()*20,vy:.5,fi:1});for(let i=0;i<5;i++)X.smoke(X0+r.s()*70,3+i*3,-90-r()*50,r.r(20,34),{a:.4,c:[.12,.10,.10],life:90,t:22,fi:1});let bt=3;every(dt=>{if(P.world!='x')return false;bt-=dt;if(bt<0){bt=r.r(3,8);const x=X0+r.s()*120;S.play('boomf',{pos:[x,2,-190],vol:.35,ref:60,rev:.9});fx.flash=Math.max(fx.flash,.035)}});
 bed('drum',.10,{t:4});bed('lark',0);fadeBg(0,3);UI.sub('','That evening, behind the British line',4);score.play('roll',{vol:.85});await wait(4.4);cpl.play('talk',.4);await say('r00',{from:cpl});await wait(1);
 const me=G.me%14;let gz=0;const gaze=[[-4.4,1.5,-5.4],[4.6,1.4,-6.6],[-4.2,1.5,-8.4],[3.2,.5,-6.4]];const list=[...new Set([...G.played.map(i=>i%14)])].slice(-9);// the men the class has been
 const row=[...list,'finch','barnes','cole','ashby',me];const NM={finch:'n06',barnes:'n14',cole:'n15',ashby:'n16'};
 for(const n of row){const id=typeof n=='number'?'n'+String(n).padStart(2,'0'):NM[n];if(n===6&&!has('n06b'))continue;cpl.play('talkb',.4);P.look0=null;await say(n===6?'n06b':id,{from:cpl});if(n!==me){const q=gaze[gz++%4];P.look0=[X0+q[0],P.y+q[1],Z0+q[2],.9]}else P.look0=[cpl.x,P.y+1.5,cpl.z,1.6];
  if(n===me){UI.ask('SPACE','Answer');await until(()=>I.hit.down||I.hit.use||I.hit.click,40);UI.ask(null);await say('r03',{from:{x:P.x+.2,z:P.z,y:P.y},name:'You'});await wait(1.2)}
  else if(n=='finch'&&G.flags.bert=='stayed'){await wait(.8);await say('r02',{from:L[3]});await wait(.8)}
  else if(n=='barnes'&&G.flags.told){await wait(.8);await say('r01',{from:L[0]});await wait(.8)}
  else{const m=typeof n=='number'?MEN[n]:null;if(m){UI.sub('',`${m[1]}, ${m[2]}, ${m[3]} from ${m[4]}`,2.4)}await wait(typeof n=='number'?2.5:2.7)}}
 P.look0=[cpl.x,P.y+1.5,cpl.z,1.2];cpl.play('idle',.5);await wait(1.2);await say('r04',{from:cpl});await wait(1.8);UI.clear();await fade(1,2.4);P.look0=null;hush(2);
 const pg=async(h,t=6)=>{UI.roll(h);const a=G.t+t,b=G.t+1;await until(()=>G.t>a||(G.t>b&&(I.hit.use||I.hit.down||I.hit.click)));UI.unroll();await wait(.9)};
 await pg('<div class="n">803</div><p class="t">men of the Rangers went over the top at Gommecourt on 1 July 1916.</p>',5.5);await pg('<div class="n">286</div><p class="t">answered their names that night.</p>',6);
 await pg('<p class="t">By nine that evening the Germans had their trench back.<br><br>Across the whole front that day the British lost 57,470 men. 19,240 of them were dead.</p>',9);
 await pg('<p class="q">“the rôle of the 56th Division was to induce the enemy to shoot at them with as many guns as could be gathered together”</p><p class="s">The division\'s own history, 1921. The attack here was meant to draw German fire away from the main attack.</p>',12);
 UI.roll('<p class="q">The army called it a diversion.<br>What would you call it?</p>');await wait(6.5);UI.E.roll.innerHTML+='<p class="s"><kbd>ENTER</kbd> about this game</p>';await until(()=>I.hit.use||I.hit.down||I.hit.click);UI.unroll();score.stop(3)}
