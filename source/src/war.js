// machine guns that really sweep, shells that really dig, and the men caught between them
import * as T from 'three';
import * as F from './field.js';
import * as W from './world.js';
import * as WR from './wire.js';
import * as K from './crowd.js';
import * as X from './parts.js';
import * as RD from './ragdoll.js';
import * as PR from './props.js';
import * as S from './audio.js';
import {G} from './core.js';
import {P,jolt} from './player.js';
import {L} from './gfx.js';
import {fx} from './post.js';
import {clamp,lerp,damp,ss,rng,TAU,noise} from './util.js';
export const r=rng(1916);export const guns=[],shells=[],sol=[];export const W0={on:false,rifles:0,shellEvery:0,shellNear:0,shellT:1,mgHit:1,onPlayer:null,max:46,spawn:null,near:0,crackT:0,moanT:3,screamT:0,count:true,smoke:0,smokeT:0,killRate:1};
// ---- guns
export class Gun{constructor(o){Object.assign(this,{x:0,z:F.ZG+1.75,a:0,c:0,w:.13,dir:1,om:.075,t:0,state:'fire',left:12,acc:0,D:110,main:false,aimAt:null,err:0,snd:null,hush:0,on:true},o);this.y=F.ground(this.x,this.z)+.34;guns.push(this)}
 update(dt){if(!this.on||this.hold){this.quiet();return}this.t+=dt;this.left-=dt;if(this.state=='fire'){if(this.left<=0){this.state='load';this.left=this.main?4.6*G.easy:r.r(3,6);this.quiet();if(this.main)G.lull=this.left}}else if(this.left<=0){this.state='fire';this.left=this.main?r.r(9,13):r.r(8,16);this.burst=0}
  // where the gunner is looking: wherever men are standing up
  let tx=this.c0||this.x,tz=this.z+this.D;if(this.aimAt){[tx,tz]=this.aimAt()}else{let b=null,bs=1e9;for(const m of sol){if(m.dead||m.low||m.z<this.z+6)continue;const s=Math.abs(m.x-(this.lane??this.x))*1.0+Math.abs(m.z-this.z-90)*.25;if(s<bs){bs=s;b=m}}if(b){tx=b.x;tz=b.z}}
  const want=Math.atan2(tx-this.x,tz-this.z);this.c=damp(this.c,want,this.main?1.1:.7,dt);const d=Math.hypot(tx-this.x,tz-this.z);this.D=damp(this.D,clamp(d,12,175),1.5,dt);
  const w=this.w*clamp(60/Math.max(this.D,20),.55,2.4),om=this.om*clamp(75/Math.max(this.D,20),.6,2.6);this.a+=this.dir*om*dt;if(this.a>this.c+w){this.a=Math.min(this.a,this.c+w+.02);this.dir=-1}if(this.a<this.c-w){this.a=Math.max(this.a,this.c-w-.02);this.dir=1}
  if(this.state!='fire')return;this.sound();this.acc+=dt*8.6;while(this.acc>=1){this.acc--;const a=this.a+r.s()*.0055,low=r()<.52;fire(this.x,this.y,this.z,a,low?Math.max(9,this.D+r.r(-13,9)):this.D,low?-.08:r.r(.35,1.25)+r.s()*.35,this)}
  if(r()<dt*17)X.muzzle(this.x+Math.sin(this.a)*.7,this.y+.02,this.z+Math.cos(this.a)*.7,clamp(Math.abs(P.z-this.z)/45,.9,2.6))}
 sound(){if(!this.snd||this.snd.end){const n=S.choose('mg');if(n)this.snd=S.play(n,{pos:[this.x,this.y,this.z],vol:this.main?1.0:.62,ref:26,loop:true,sos:false,rate:this.main?1:r.r(.92,1.06),rev:.8,air:260,off:r()*S.dur(n)*.6,keep:true})}else if((this.sm=(this.sm||0)+1)%6==0)this.snd.move(this.x,this.y,this.z)}
 quiet(tail=true){if(this.snd){this.snd.stop(.07);this.snd=null;if(tail)S.play('mgtail',{pos:[this.x,this.y,this.z],vol:this.main?1:.62,ref:26,rev:.8,air:260})}}}
const hitN=(x,z,ux,uz,ox,oz)=>{const dx=x-ox,dz=z-oz;return [dx*ux+dz*uz,dx*uz-dz*ux]};
// one bullet, followed over the real ground until it meets earth or a man
export function fire(gx,gy,gz,a,D,h,gun,o={}){const ux=Math.sin(a),uz=Math.cos(a);const ax=gx+ux*D,az=gz+uz*D,sl=(F.ground(ax,az)+h-gy)/D;let tm=190,best=null,bt=1e9;
 for(const m of sol){if(m.dead||(gun&&m.ger)||(!gun&&!o.any&&m.ger))continue;const [al,lat]=hitN(m.x,m.z,ux,uz,gx,gz);if(al<1||al>190||Math.abs(lat)>.27)continue;const y=gy+sl*al;if(y<m.y+.04||y>m.y+m.top)continue;if(al<bt&&(!m.low||r()<.35)){bt=al;best=m}}
 let pl=false;if(P.world!='trench'&&P.alive&&!o.noP){const [al,lat]=hitN(P.x,P.z,ux,uz,gx,gz);if(al>1&&al<190){const y=gy+sl*al,t=P.y+(P.down?.36:P.eye+.12),al2=Math.abs(lat);if(al2<.25&&y>P.y+.03&&y<t&&al<bt&&(!P.down||r()<.38)){pl=true;bt=al}W0.plat=lat;if(al2<3.2&&y<P.y+3.4){W0.missA=al;W0.miss=al2}else W0.miss=9}else W0.miss=9}else W0.miss=9;
 let gt=null;for(let t=1.6;t<tm&&t<bt+.6;t+=.75){const x=gx+ux*t,z=gz+uz*t,y=gy+sl*t;if(z>-1.2)break;if(y<F.ground(x,z)-.02&&!F.inG(x,z)){gt=t-.4;break}}
 if(gt!==null&&gt<bt){best=null;pl=false;const x=gx+ux*gt,z=gz+uz*gt,d=Math.hypot(x-P.x,z-P.z);if(d<48){X.kick(x,F.ground(x,z),z,1.15+r()*.55);if(d<16&&r()<.75)S.play('dirt',{pos:[x,P.y,z],vol:.55,ref:3,var:.18,rev:0})}bt=gt}
 // crack of a near one
 if(W0.miss<3.2&&bt>=W0.missA-1.5&&!pl){W0.near=1;P.fear=Math.min(1,P.fear+.12);if(G.t>W0.crackT){W0.crackT=G.t+.055;const s=W0.plat>0?1:-1;S.play('crack',{pos:[P.x+s*W0.miss,P.y+1.4,P.z-1],vol:.95*(1-W0.miss*.2),ref:2.2,var:.14,rev:.3});if(W0.miss<1.1)jolt(.12)}
  if(r()<.6){const y=gy+sl*W0.missA;X.streak(gx+ux*W0.missA,y,gz+uz*W0.missA,ux,sl,uz,9)}}
 if(pl){W0.onPlayer&&W0.onPlayer('gun',ux,uz,bt)}
 else if(best){kill(best,{dx:ux,dz:uz,f:r.r(3,6.5),hit:r.pick([0,1,1,1,3,10,13]),snd:true})}
 return best||pl}
// ---- shells. you hear them first
export function shell(x,z,k=1,lead=1.7,o={}){const d=Math.hypot(x-P.x,z-P.z);const s={x,z,k,t:lead,o};shells.push(s);if(d<130&&!o.quiet){const n=S.choose('whistle');if(n){const L=S.dur(n);s.snd=S.play(n,{pos:[x,F.ground(x,z)+8,z],vol:clamp(1.15-d/120,.15,1),ref:22,rate:r.r(.92,1.1)*(o.big?.85:1),delay:Math.max(0,lead-L),off:Math.max(0,L-lead),keep:d<30,rev:.4,tail:.03})}}return s}
let lastDig=0;const digQ=[];
export function explode(x,z,k=1,o={}){const y=F.ground(x,z),d=Math.hypot(x-P.x,z-P.z),far=d>75;const tr=F.sB.at(x,z)<0||F.sG.at(x,z)<0;X.boom(x,y,z,k*(far?1.25:1),{far:d>46});
 S.play(d<16?'boomn':d<60?'boom':'boomf',{pos:[x,y+1,z],vol:clamp(1.25-d/230,.25,1.25)*Math.sqrt(k),ref:d<16?14:24,sos:true,var:.1,air:240,keep:d<40,rev:.9});if(d<34)S.play('debris',{pos:[x,y,z],vol:.8*(1-d/40),ref:8,delay:.55+d*.012,var:.1});
 jolt(clamp(1.5*k*Math.exp(-d/13),0,1.4));if(d<70){fx.flash=Math.max(fx.flash,.95*k*Math.exp(-d/8))}
 for(const m of sol){if(m.dead)continue;const q=Math.hypot(m.x-x,m.z-z);if(q>9*k)continue;const seen=F.clear(x,y+1.2,z,m.x,m.y+(m.low?.3:1.1),m.z,.5);const R=(m.low?2.3:5.2)*k*(seen?1:.45);if(q<R){kill(m,{blast:[x,y,z,r.r(9,15)*k*clamp(1.35-q/R,.45,1.2)],snd:r()<.4})}else if(q<8*k&&!m.low&&!m.still)goDown(m,r.r(1.5,4))}
 for(const m of K.men)if(m.rag&&m.dyn>=0&&m.dead){const q=Math.hypot(m.x-x,m.z-z);if(q<3.6*k)m.rag.blast(x,y,z,r.r(6,10)*k*(1-q/(5*k)))}
 if(!tr&&d<95&&!o.nodig)digQ.push([x,z,r.r(1.5,2.5)*k,k]);
 if(P.alive&&P.world!='x'){const seen=F.clear(x,y+1.3,z,P.x,P.y+(P.down?.3:1.2),P.z,.4);const tch=P.world=='trench'||P.world=='ger';if(d<14&&(!tch||d<5)){P.fear=1}if(d<16){S.muffle(clamp(1.15-d/17));W0.deaf=G.t+lerp(3.4,.5,d/16);if(d<9)S.tone(true,.05*(1-d/10))}
  if(!tch&&!o.safe){const R=(P.down?2.2:5.6)*k*(seen?1:.42);if(d<R){W0.onPlayer&&W0.onPlayer('shell',(P.x-x)/(d||1),(P.z-z)/(d||1),d,[x,y,z,k])}else if(d<R*1.7&&seen){fx.lens=Math.max(fx.lens,.55);jolt(.7)}}
  if(d<15&&seen){fx.lens=Math.min(.75,fx.lens+.35*(1-d/16));P.mudT=Math.min(.95,P.mudT+.08)}}}
function doDig(){if(!digQ.length||G.t-lastDig<.12)return;lastDig=G.t;const [x,z,R,k]=digQ.shift();const box=F.dig(x,z,R,R*.42);F.craters.push({x,z,r:R,d:R*.42,fresh:true});W.dug(box);WR.cut(x,z,R*1.15);PR.scorch(x,z,R)}
// ---- men
export class Sol extends K.Man{constructor(o){super({mud:r.r(.3,.55),...o});this.lane=this.x+r.s()*1.5;this.mode=o.mode||'run';this.st=o.st||'go';this.stT=0;this.dead=false;this.low=false;this.top=1.72;this.spd=0;this.lx=0;this.nerve=r();this.still=o.still||false;this.sc=r.r(.965,1.035);this.y=F.foot(this.x,this.z);sol.push(this)}}
export const CLP={walk:['rwalk',1.5],run:['rrun',3.07],stoop:['stoop',3.07],charge:['charge',5.84],hurt:['rhurt',3.45]};
export function goDown(m,t){if(m.dead||m.low)return;m.st='down';m.low=true;m.top=.42;m.stT=t;m.play('prone',.32)}
export function kill(m,o={}){if(m.dead)return;m.dead=true;m.st='dead';const v=m.low?0:m.spd;const vx=-Math.sin(m.yaw)*v,vz=-Math.cos(m.yaw)*v;m.blood=1;const lo=m.low;const spot={0:[.05,.98,-.14],1:[r.s()*.1,1.32,-.13],3:[.03,1.62,-.07],10:[-.1,.72,-.08],13:[.1,.72,-.08]}[o.hit]||[r.s()*.1,1.25,-.12];m.wd=[...spot,o.blast?r.r(.17,.26):r.r(.10,.17)];if(o.blast)m.mud=Math.max(m.mud,.75);
 m.rag=new RD.Rag(m,o.blast?{blast:o.blast,vx:vx*.4,vz:vz*.4}:{vx,vz,hit:o.hit,f:lo?1:o.f||5,dx:o.dx||0,dy:0,dz:o.dz||1,twitch:r()<.4?r.r(1,4):0});
 const d=Math.hypot(m.x-P.x,m.z-P.z);if(!lo&&d<120)RD.drop(m.x+.25,m.y+1.2,m.z-.3,m.yaw+r.s(),vx*.7+(o.blast?r.s()*3:0),o.blast?r.r(2,5):.3,vz*.7+(o.blast?r.s()*3:0));
 if(d<60&&!o.blast){X.blood(m.x+(o.dx||0)*.15,m.y+(lo?.3:spot[1]),m.z+(o.dz||0)*.15,o.dx||0,o.dz||0,1.1)}if(d<40&&o.snd)S.play('hit',{pos:[m.x,m.y+1,m.z],vol:.7,ref:4,var:.15});
 if(o.snd&&d<70&&G.t>W0.screamT&&r()<.55){W0.screamT=G.t+r.r(1.2,3.4);S.play('scream',{pos:[m.x,m.y+1,m.z],vol:.75,ref:9,var:.09,bus:'world'})}
 if(!m.ger&&W0.count)G.men=Math.max(G.floor||0,G.men-1);m.deadT=G.t;W0.onKill&&W0.onKill(m,o)}
export function wound(m){if(m.dead)return;m.st='hurt';m.low=true;m.top=.36;m.blood=1;m.wd=[r.s()*.1,r.r(.6,1.1),-.1,.15];m.play('wounded',.5);m.crawl=r()<.35;X.blood(m.x,m.y+.9,m.z,0,1,1);const d=Math.hypot(m.x-P.x,m.z-P.z);if(d<70)RD.drop(m.x+.4,m.y+1,m.z-.2,m.yaw);if(!m.ger&&W0.count)G.men=Math.max(G.floor||0,G.men-1)}
const near=(m,d)=>Math.abs(m.x-P.x)<d&&Math.abs(m.z-P.z)<d;
function think(m,dt){if(m.dead||m.still){if(m.still&&!m.dead)m.tick(dt);return}m.tick(dt);const dp=Math.hypot(m.x-P.x,m.z-P.z);
 if(m.st=='hurt'){m.spd=0;if(m.crawl){m.play('crawl',.4);m.z+=.18*dt;m.y=F.foot(m.x,m.z);m.yaw=damp(m.yaw,Math.PI,.8,dt)}return}
 if(m.st=='down'){m.spd=0;m.stT-=dt;m.y=F.foot(m.x,m.z);if(m.stT<=0){m.st='go';m.low=false;m.top=1.72;m.play(CLP[m.mode][0],.35)}return}
 if(m.st=='cut'){m.spd=0;return}
 // choose a line: drift to the gap in the wire as it comes near
 let gx=m.lane;if(m.z<-108&&m.z>-165&&!m.free){let b=0,bd=1e9;for(const g of WR.GAPS){const q=Math.abs(g[0]-m.x)+(m.z<-154?0:0);if(q<bd){bd=q;b=g[0]}}const second=m.z<-154.6;b+=second?3.2:0;gx=lerp(m.lane,b+((m.id%5)-2)*.42,ss(-108,-140,m.z))}
 let c=CLP[m.mode],v=c[1]*m.sc*(m.slowK||1);let dx=clamp((gx-m.x)*.35,-.9,.9)+noise(m.id*3.1,G.t*.25)*.3-.15,dz=-1;
 // around the deep holes and each other
 for(const h of F.HOLES){const ex=m.x-h[0],ez=m.z-1.2-h[1];if(Math.abs(ex)<h[2]+.6&&ez<h[2]+1&&ez>-h[2])dx+=(ex>0?1:-1)*.55}if(m.sepT===undefined||G.t>m.sepT){m.sepT=G.t+.3;let sx=0;for(const q of sol){if(q===m||q.dead||Math.abs(q.z-m.z)>1.6)continue;const e=m.x-q.x;if(Math.abs(e)<1.0)sx+=(e>=0?1:-1)*(1-Math.abs(e))}m.sx=sx}dx+=(m.sx||0)*.6;
 if(WR.at(m.x+dx*.3,m.z-.7)){v*=.0;m.wireT=(m.wireT||0)+dt;const k=m.id%3;m.play(k==0?'crouch':k==1?'nerv':'wounded',.3);if(k==2){m.low=true;m.top=.5}m.x+=clamp(gx-m.x,-.8,.8)*dt*.8;m.spd=0;if(m.wireT>r.r(4,30))kill(m,{dx:r.s()*.3,dz:1,f:4,hit:1,snd:true});m.y=F.ground(m.x,m.z);return}
 const l=Math.hypot(dx,dz);dx/=l;dz/=l;const [sx,sz]=F.slope(m.x,m.z);v*=clamp(1-(dx*sx+dz*sz)*.4,.5,1.1);m.play(c[0],.35);m.rate=clamp(v/c[1],.6,1.25);m.spd=v;m.x+=dx*v*dt;m.z+=dz*v*dt;const y=F.ground(m.x,m.z);m.y=damp(m.y,y,16,dt);const ty=Math.atan2(-dx,-dz);m.yaw=damp(m.yaw,ty,5,dt);
 // the men beside you are heard, not only seen
 if(dp<11){m.fs=(m.fs||r())+v*dt;const sl=m.mode=='walk'?.78:1.06;if(m.fs>sl){m.fs-=sl;S.play('run',{pos:[m.x,m.y,m.z],vol:.55,ref:1.6,var:.12,rev:0});if(r()<.3)S.play('gear',{pos:[m.x,m.y+1,m.z],vol:.4,ref:1.5,var:.12,rev:0})}}
 if(dp<1.0&&P.world=='open'){const e=(m.x-P.x)||.1;m.x+=Math.sign(e)*(1.0-dp)*dt*4}
 // duck when it gets close
 if(!m.brave&&r()<dt*(W0.duck||.10)*(m.mode=='walk'?.35:1)*(.4+m.nerve)&&G.t>(m.dk||0)){m.dk=G.t+6;if(guns.some(g=>g.on&&g.state=='fire'&&Math.abs(Math.atan2(m.x-g.x,m.z-g.z)-g.a)<.07))goDown(m,r.r(1.5,5.5))}
 if(m.z<F.ZG+2.4){m.arr=true;if(W0.onArrive)W0.onArrive(m);else{m.dead=true;m.st='gone';m.remove()}}}
export function reset(){for(const g of guns)g.quiet(false);guns.length=0;for(const s of shells)s.snd&&s.snd.stop();shells.length=0;for(const m of sol){m.remove()}sol.length=0;for(const m of [...K.men])if(m.rag)m.remove();RD.live.length=0;RD.clearRifles();digQ.length=0;Object.assign(W0,{on:false,rifles:0,shellEvery:0,shellNear:0,onPlayer:null,onKill:null,onArrive:null,spawn:null,near:0,duck:.1,deaf:0,smoke:0,killRate:1,count:true})}
let rfT=0;const V0=new T.Vector3();
export function update(dt){W0.near=Math.max(0,W0.near-dt*1.6);if(G.lull>0)G.lull-=dt;for(const g of guns)g.update(dt);
 for(let i=shells.length-1;i>=0;i--){const s=shells[i];s.t-=dt;if(s.t<=0){shells.splice(i,1);explode(s.x,s.z,s.k,s.o)}}doDig();
 if(W0.on&&W0.shellEvery>0){W0.shellT-=dt;if(W0.shellT<=0){W0.shellT=W0.shellEvery*r.r(.5,1.5);const n=r()<W0.shellNear;let x,z;if(n){const a=r()*TAU,d=r.r(7,19);x=P.x+Math.cos(a)*d;z=P.z+Math.sin(a)*d-3}else{x=P.x+r.s()*50;z=P.z-r.r(-22,70)}if(z<-6&&z>F.ZG+4)shell(x,z,n?r.r(.9,1.15):r.r(.9,1.5),r.r(1.5,2.1))}}
 if(W0.on&&W0.rifles>0){rfT-=dt;if(rfT<=0){rfT=r.r(.1,.5)/W0.rifles;const gx=P.x+r.s()*40,c=sol.filter(m=>!m.dead&&!m.ger&&Math.abs(m.x-gx)<40&&m.z>F.ZG+8);const tP=P.world=='open'&&r()<.10&&!P.down;const t=tP?P:(c.length?r.pick(c):null);if(t){const gz=F.ZG+1.4,gy=F.ground(gx,gz)+.3,D=Math.hypot(t.x-gx,t.z-gz),a=Math.atan2(t.x-gx,t.z-gz)+r.s()*.9/D;S.play('riflef',{pos:[gx,gy,gz],vol:.6,ref:22,var:.12,rev:.9,air:220});fire(gx,gy,gz,a,D,r.r(.3,1.6),{rifle:1})}}}
 for(let i=sol.length-1;i>=0;i--){const m=sol[i];think(m,dt);if(m.dead&&(m.st=='gone'||(G.t-m.deadT>40&&Math.hypot(m.x-P.x,m.z-P.z)>90))){sol.splice(i,1);if(m.st!='gone')m.remove()}}
 // the hurt call out
 W0.moanT-=dt;if(W0.moanT<=0){W0.moanT=r.r(2.5,6);const h=sol.filter(m=>m.st=='hurt'&&!m.dead&&near(m,26));if(h.length){const m=r.pick(h);S.play('moan',{pos:[m.x,m.y+.3,m.z],vol:.6,ref:5,var:.1})}}
 if(W0.deaf&&G.t>W0.deaf){W0.deaf=0;S.muffle(0);S.tone(false)}
 if(W0.smoke>0){W0.smokeT-=dt;if(W0.smokeT<=0){W0.smokeT=.22/W0.smoke;const x=P.x+r.s()*46,z=P.z-r.r(4,60);if(z<-2&&z>F.ZG+20)X.puffwall(x,z,r.r(7,13),{a:.36*W0.smoke})}}
 RD.update(dt);RD.upRifles(dt)}
// a line of men; dir of advance is -z
export function line(z,x0,x1,n,mode,o={}){const ks=['a','b','c','d','wilf','a','c','b','d','sgt'];for(let i=0;i<n;i++){const x=lerp(x0,x1,(i+.5)/n)+r.s()*.8;const m=new Sol({kind:'brit/'+ks[(i*7+Math.floor(z))%10<0?0:Math.abs(i*7+Math.floor(z))%10]+'/brodie',x,z:z+r.s()*1.2,yaw:0,mode,...o});m.play(CLP[mode][0],0)}}
// the maxim gun itself
export function mgModel(bl,x,y,z,yaw=0){const c=Math.cos(yaw),s=Math.sin(yaw),R=[[c,0,-s],[0,1,0],[s,0,c]],f=(a,b,d)=>[x+c*a+s*d,y+b,z-s*a+c*d];const cyl=(a,b,d0,d1,rad,l,seg=10,ao=.8)=>{const o=[];for(const d of [d0,d1])for(let i=0;i<=seg;i++){const t=i/seg*TAU,nx=Math.cos(t),ny=Math.sin(t),q=f(a+nx*rad,b+ny*rad,d);o.push(bl.v(q[0],q[1],q[2],c*nx,ny,-s*nx,i/seg*.5,d*.7,l,ao,.15))}for(let i=0;i<seg;i++)bl.quad(o[i],o[i+1],o[i+seg+2],o[i+seg+1]);const m=f(a,b,d1),k=bl.v(m[0],m[1],m[2],s,0,c,.2,.2,l,ao,.15);for(let i=0;i<seg;i++)bl.i.push(o[seg+1+i],o[seg+2+i],k)};
 cyl(0,0,-.05,.66,.052,L.iron);cyl(0,0,.66,.74,.034,L.iron);cyl(0,0,.74,.80,.022,L.iron);bl.box(...f(0,-.01,-.27),.10,.16,.44,R,L.iron,.8,.15,.8);bl.box(...f(0,-.02,-.52),.13,.05,.05,R,L.planks,.8,.2);for(const q of [-.055,.055])bl.box(...f(q,.02,-.55),.022,.12,.03,R,L.planks,.8,.2);bl.box(...f(0,-.17,-.15),.07,.18,.18,R,L.iron,.6,.3);for(const q of [-.24,.24]){bl.box(...f(q,-.26,.1),.05,.06,1.15,R,L.iron,.6,.5);bl.box(...f(q*.6,-.2,-.1),.20,.045,.05,R,L.iron,.6,.4)}bl.box(...f(-.34,-.16,-.25),.18,.20,.34,R,L.planks,.7,.5,.8);bl.box(...f(-.16,-.05,-.22),.24,.012,.07,R,L.sack,.8,.3)}
