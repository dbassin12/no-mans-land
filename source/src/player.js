// the man whose eyes you look through
import * as T from 'three';
import * as F from './field.js';
import * as WR from './wire.js';
import {I} from './input.js';
import {G} from './core.js';
import {clamp,lerp,damp,ss,noise,rng,TAU} from './util.js';
import * as S from './audio.js';
import * as X from './parts.js';
import {fx} from './post.js';
import {VM} from './hands.js';
export const P={x:-7.4,z:37,y:0,yaw:0,pitch:0,eye:1.62,want:1.62,down:false,vx:0,vz:0,v:0,ph:0,air:0,alive:true,free:false,look:true,world:'trench',slow:1,stam:1,shake:0,roll:0,kickP:0,wound:0,hurtT:0,fear:0,mudT:.4,grav:0,rail:null,bob:1,wire:0,ammo:10,arms:null,cam:null,lim:null,hold:'down',rough:0,lean:0,h:1.75,look0:null,stepS:'mud'};
const r=rng(41);let last=0,bh=0,rail=null;
export const inTrench=()=>F.sB.at(P.x,P.z)<.05||F.sG.at(P.x,P.z)<.05;
export function place(x,z,yaw=0,o={}){Object.assign(P,{x,z,yaw,pitch:0,vx:0,vz:0,air:0,grav:0,rail:null,down:false,want:1.62,eye:1.62,roll:0,wire:0,wound:0,alive:true,slow:1},o);P.y=F.foot(x,z)}
export const pos=()=>[P.x,P.y+P.eye,P.z];
export function jolt(k){P.shake=Math.min(1.6,P.shake+k)}
// a body can be hit between these heights
export const top=()=>P.down?.34:P.eye+.14;
export function stance(d){if(P.down===d)return;P.down=d;P.want=d?.30:1.62;if(P.world!='trench'){S.play(d?'fall':'cloth',{bus:'self',vol:d?.7:.5,var:.1})}else{P.want=d?.62:1.62;S.play('cloth',{bus:'self',vol:.5,var:.1})}}
export function update(dt){const p=P;
 if(p.look){let lx=I.lx,ly=I.ly;const aim=I.aim&&p.arms&&p.arms.mode=='rifle';if(aim){lx*=.55;ly*=.55}p.yaw+=lx;p.pitch=clamp(p.pitch+ly,-1.35,1.25);if(p.look0){// gentle pull towards something worth seeing
   const [tx,ty,tz,k]=p.look0,dx=tx-p.x,dy=ty-(p.y+p.eye),dz=tz-p.z,ty_=Math.atan2(-dx,-dz),tp=Math.atan2(dy,Math.hypot(dx,dz));let e=((ty_-p.yaw+Math.PI)%TAU+TAU)%TAU-Math.PI;p.yaw+=e*(1-Math.exp(-k*dt));p.pitch+=(tp-p.pitch)*(1-Math.exp(-k*dt))}}
 let mvx=0,mvz=0,sp=0;const open=p.world!='trench';
 if(p.free&&p.alive&&!p.rail){if(I.hit.down)stance(!p.down);
  const tr=p.world=='trench';let max=tr?(I.run?2.4:1.45):(p.down?.85:(I.run&&p.stam>.05?4.3:3.05));if(p.down&&tr)max=.7;max*=p.slow*(p.wound?.72:1);if(I.f<0)max*=.6;
  const f=I.f,s=I.s*.75,m=Math.hypot(f,s);const k=m>1?1/m:1;const sn=Math.sin(p.yaw),cs=Math.cos(p.yaw);mvx=(-sn*f+cs*s)*k*max;mvz=(-cs*f-sn*s)*k*max;
  if(open){p.stam=clamp(p.stam+(I.run&&m>.2&&!p.down?-dt/9:dt/7));const [gx,gz]=F.slope(p.x,p.z);const up=mvx*gx+mvz*gz;const q=clamp(1-up*.16,.45,1.15);mvx*=q;mvz*=q;
   // barbed wire holds you
   const w=WR.at(p.x+mvx*.12,p.z+mvz*.12)||WR.at(p.x,p.z);p.wire=damp(p.wire,w?1:0,w?14:6,dt);if(w){mvx*=.10;mvz*=.10}}}
 const ac=p.down?6:(open?5.5:9);p.vx=damp(p.vx,mvx,ac,dt);p.vz=damp(p.vz,mvz,ac,dt);
 if(p.rail){const q=p.rail;q.t+=dt;const k=clamp(q.t/q.d);q.f(k,dt);if(k>=1){p.rail=null;q.end&&q.end()}}
 else{let nx=p.x+p.vx*dt,nz=p.z+p.vz*dt;const b0=F.sB.at(p.x,p.z),g0=F.sG.at(p.x,p.z);
  const keep=(g,m)=>{const d=g.at(nx,nz);if(d>-m){const [gx,gz]=F.grad(g,nx,nz),l=Math.hypot(gx,gz)||1,k=d+m;nx-=gx/l*k;nz-=gz/l*k}};
  if(p.world=='trench')keep(F.sB,.30);else if(p.world=='ger')keep(F.sG,.32);else{if(F.sB.at(nx,nz)<.5){const [gx,gz]=F.grad(F.sB,nx,nz),l=Math.hypot(gx,gz)||1,k=.5-F.sB.at(nx,nz);nx+=gx/l*k;nz+=gz/l*k}nx=clamp(nx,p.lim?p.lim[0]:-14,p.lim?p.lim[1]:50);nz=clamp(nz,p.lim?p.lim[2]:F.ZG-1,p.lim?p.lim[3]:-1.5)}
  if(p.block){[nx,nz]=p.block(nx,nz)}
  p.x=nx;p.z=nz;const fy=F.foot(nx,nz);if(fy<p.y-.38||p.grav<0){p.grav-=9.8*dt;p.y+=p.grav*dt;if(p.y<=fy){const hit=-p.grav;p.y=fy;p.grav=0;if(hit>2){p.kickP-=.05*hit;jolt(.12*hit);S.play('fall',{bus:'self',vol:.8});if(hit>3.5&&p.onland)p.onland(hit)}}}else{p.grav=0;p.y=damp(p.y,fy,fy>p.y?13:16,dt)}}
 p.v=Math.hypot(p.vx,p.vz);sp=p.v;
 p.eye=damp(p.eye,p.want,p.want<p.eye?11:6,dt);
 // strides and footfalls
 const len=p.down?1.0:(p.world=='trench'?.72:(sp>3.4?1.15:1.0)),w=p.down?.55:1;p.ph+=sp/len*Math.PI*dt;const st=Math.floor(p.ph/Math.PI);if(st!=last&&sp>.3){last=st;if(p.onstep)p.onstep(sp);else{const wt=p.world=='trench';S.play(p.down?'crawl':(wt?(p.stepS=='wade'?'wade':(p.stepS=='wood'?'wood':'mud')):'run'),{bus:'self',vol:(p.down?.35:wt?.50:.55)*(.55+r()*.6),var:.12,rate:(wt?1:1.05)*(st%2?.97:1.03),trench:wt?.5:0,delay:r()*.045});if(r()<(wt?.38:.5))S.play('gear',{bus:'self',vol:wt?.15+r()*.12:.22,var:.14,delay:.02+r()*.08,trench:wt?.3:0});if(!wt&&!p.down)X.kick(p.x-p.vx*.1,F.ground(p.x,p.z),p.z+.5,.35)}}
 // the rest is what fear does to a body
 p.shake=Math.max(0,p.shake-dt*(1.1+p.shake*1.6));p.hurtT=Math.max(0,p.hurtT-dt);p.kickP=damp(p.kickP,0,7,dt);
 const T0=G.t,sh=p.shake*p.shake*.045,b=clamp(sp/3.2)*p.bob*(p.down?.35:1),bx=Math.cos(p.ph)*.030*b,by=-Math.abs(Math.sin(p.ph))*.052*b+.02*b,br=Math.sin(T0*1.5)*.006*(1+p.fear*1.6);bh=damp(bh,by+br,30,dt);
 const c=p.cam;const sn=Math.sin(p.yaw),cs=Math.cos(p.yaw);if(!p.scopeOn)c.position.set(p.x+cs*bx,p.y+p.eye+bh+(noise(T0*19,3)-.5)*sh*2.2,p.z-sn*bx);p.lean=damp(p.lean,-I.s*.014*clamp(sp)-clamp(I.lx*.6,-.03,.03),6,dt);
 const tre=p.fear*.0022;if(!p.scopeOn)c.rotation.set(p.pitch+p.kickP+(noise(T0*23,9)-.5)*sh*2+Math.sin(p.ph*2)*.005*b+(noise(T0*9,1)-.5)*tre*4,p.yaw+(noise(T0*21,17)-.5)*sh*2+Math.cos(p.ph)*.004*b+(noise(T0*8,5)-.5)*tre*4,p.roll+p.lean+(noise(T0*17,29)-.5)*sh*2.4+Math.cos(p.ph)*.007*b,'YXZ');c.updateMatrixWorld();
 S.A.listener[0]=c.position.x;S.A.listener[1]=c.position.y;S.A.listener[2]=c.position.z;S.A.yaw=p.yaw;
 VM.occ.value=damp(VM.occ.value,p.world=='trench'||p.world=='ger'?.55:.92,4,dt)}
// move on rails: climbing out, being carried, falling
export const goRail=(d,f)=>new Promise(ok=>{P.rail={t:0,d,f,end:ok}});
