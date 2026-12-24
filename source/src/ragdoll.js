// how a man falls. sixteen points held together by bones, dropped onto the real ground.
import * as T from 'three';
import * as F from './field.js';
import * as K from './crowd.js';
import {clamp,rng} from './util.js';
const r=rng(17);let BI,B,BB={};// bind joints
const PT=['Pelvis','Spine2','Neck','Head','L UpperArm','L Forearm','L Hand','R UpperArm','R Forearm','R Hand','L Thigh','L Calf','L Foot','R Thigh','R Calf','R Foot'];
const CO=[[0,1],[1,2],[2,3],[2,4],[2,7],[4,7],[1,4],[1,7],[0,4],[0,7],[10,13],[0,10],[0,13],[1,10],[1,13],[4,10],[7,13],[4,13],[7,10],[4,5],[5,6],[7,8],[8,9],[10,11],[11,12],[13,14],[14,15]];
const RAD=[.13,.13,.08,.12,.07,.05,.05,.07,.05,.05,.10,.07,.06,.10,.07,.06],MASS=[3,3,1.5,1.4,1.2,.7,.5,1.2,.7,.5,2,1.2,.8,2,1.2,.8];
let len;export const live=[];
export function init(){B=K.D.bind.map(p=>new T.Vector3(...p));BI={};K.BN.forEach((n,i)=>BI[n]=i);B[BI['Head']]=B[BI['Head']].clone();PT.forEach((n,i)=>BB[i]=B[BI[n]].clone());BB[3].y+=.09;BB[3].z-=.02;len=CO.map(([a,b])=>BB[a].distanceTo(BB[b]))}
const tmp=new Float32Array(40*12),v=new T.Vector3(),w=new T.Vector3(),m4=new T.Matrix4(),e=new T.Euler();
const mulp=(M,o,p,out)=>out.set(M[o]*p.x+M[o+1]*p.y+M[o+2]*p.z+M[o+3],M[o+4]*p.x+M[o+5]*p.y+M[o+6]*p.z+M[o+7],M[o+8]*p.x+M[o+9]*p.y+M[o+10]*p.z+M[o+11]);
export function joints(m,out){K.pose(m,tmp);m4.compose(v.set(m.x,m.y,m.z),new T.Quaternion().setFromEuler(e.set(m.pitch,m.yaw,m.roll,'YXZ')),w.setScalar(m.sc));for(let i=0;i<16;i++){mulp(tmp,BI[PT[i]]*12,BB[i],out[i]);out[i].applyMatrix4(m4)}return out}
export class Rag{constructor(m,o={}){this.m=m;this.p=Array.from({length:16},()=>new T.Vector3());joints(m,this.p);this.q=this.p.map(x=>x.clone());const dt=1/60;const vx=o.vx||0,vz=o.vz||0,vy=o.vy||0;this.p.forEach((p,i)=>{this.q[i].set(p.x-vx*dt,p.y-vy*dt,p.z-vz*dt)});
  if(o.hit!==undefined){const i=o.hit;for(let k=0;k<16;k++){const d=BB[k].distanceTo(BB[i]),f=Math.max(0,1-d/.55)*o.f*dt;this.q[k].x-=o.dx*f;this.q[k].y-=(o.dy||0)*f;this.q[k].z-=o.dz*f}}
  if(o.blast){const [bx,by,bz,f]=o.blast;for(let k=0;k<16;k++){v.set(this.p[k].x-bx,this.p[k].y-by+.5,this.p[k].z-bz);const d=v.length();v.normalize();const g=f/(1+d*d*.16)*dt*(.8+r()*.5)/Math.sqrt(MASS[k]);this.q[k].addScaledVector(v,-g);this.q[k].y-=g*.30;this.q[k].x+=r.s()*g*.35;this.q[k].z+=r.s()*g*.35}}
  this.t=0;this.still=0;this.twitch=o.twitch||0;this.tone=o.tone===undefined?.22:o.tone;this.ox=m.x;this.oz=m.z;this.oy=m.y;m.yaw=m.pitch=m.roll=0;m.sc=1;if(m.dyn<0)m.dyn=K.dyn.take();if(m.dyn<0){// no room: retire the oldest fallen man far away
   let far=null;for(const x of K.men)if(x.dyn>=0&&x.dead&&x!==m&&(!far||x.d>far.d))far=x;if(far){m.dyn=far.dyn;far.dyn=-1;far.remove()}}
  this.acc=0;live.push(this);this.write()}
 blast(bx,by,bz,f){const dt=1/60;for(let k=0;k<16;k++){v.set(this.p[k].x-bx,this.p[k].y-by+.6,this.p[k].z-bz);const d=v.length()||1;v.divideScalar(d);const g=f/(1+d*d*.2)*dt*(.8+r()*.5)/Math.sqrt(MASS[k]);this.q[k].addScaledVector(v,-g);this.q[k].y-=g*.35}this.t=0;this.still=0;if(!live.includes(this))live.push(this)}
 step(){const dt=1/60,P=this.p,Q=this.q;for(let i=0;i<16;i++){const p=P[i],q=Q[i];let vx=(p.x-q.x)*.992,vy=(p.y-q.y)*.992,vz=(p.z-q.z)*.992;const s=Math.hypot(vx,vy,vz);if(s>.36){const k=.36/s;vx*=k;vy*=k;vz*=k}q.copy(p);p.x+=vx;p.y+=vy-9.8*dt*dt;p.z+=vz}
  if(this.twitch>0&&r()<.05){const i=[6,9,11,12,14,15,3][Math.floor(r()*7)];Q[i].x+=r.s()*.02;Q[i].y-=r()*.024;Q[i].z+=r.s()*.02}
  for(let it=0;it<9;it++){for(let c=0;c<CO.length;c++){const [a,b]=CO[c],p=P[a],q=P[b];const dx=q.x-p.x,dy=q.y-p.y,dz=q.z-p.z,d=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-5,ma=1/MASS[a],mb=1/MASS[b],k=(d-len[c])/d/(ma+mb);p.x+=dx*k*ma;p.y+=dy*k*ma;p.z+=dz*k*ma;q.x-=dx*k*mb;q.y-=dy*k*mb;q.z-=dz*k*mb}
   // limits: nothing folds flat, knees and elbows bend one way
   this.min(4,6,.24);this.min(7,9,.24);this.min(10,12,.34);this.min(13,15,.34);this.min(3,1,.33);this.min(3,4,.20);this.min(3,7,.20);this.min(11,14,.13);this.min(12,15,.12);this.min(5,1,.17);this.min(8,1,.17);this.min(6,0,.16);this.min(9,0,.16);this.min(11,1,.36);this.min(14,1,.36);this.max(3,0,.80);
   for(let i=0;i<16;i++){const p=P[i],R=RAD[i];const sb=F.sB.at(p.x,p.z),sg=F.sG.at(p.x,p.z);let g;if(sb<0||sg<0){const S=sb<0?F.sB:F.sG,s=sb<0?sb:sg,top=F.ground(p.x,p.z);if(s>-R&&p.y<top-.05){const [gx,gz]=F.grad(S,p.x,p.z);const l=Math.hypot(gx,gz)||1;p.x-=gx/l*(s+R);p.z-=gz/l*(s+R)}g=F.foot(p.x,p.z)}else g=F.ground(p.x,p.z);if(p.y<g+R){p.y=g+R;const q=Q[i],f=.42;q.x+=(p.x-q.x)*f;q.z+=(p.z-q.z)*f;q.y=Math.min(q.y+(p.y-q.y)*.9,p.y+.01)}}}
  if(this.pin)for(const [i,x,y,z] of this.pin){P[i].set(x,y,z);Q[i].copy(P[i])}
  // knees forward, elbows back
  const f=v.subVectors(P[13],P[10]).cross(w.subVectors(P[1],P[0])).normalize();for(const [a,b,c,s] of [[10,11,12,1],[13,14,15,1],[4,5,6,-1],[7,8,9,-1]]){const mx=(P[a].x+P[c].x)/2,my=(P[a].y+P[c].y)/2,mz=(P[a].z+P[c].z)/2,d=((P[b].x-mx)*f.x+(P[b].y-my)*f.y+(P[b].z-mz)*f.z)*s;if(d<.01){const k=(.01-d)*.5*s;P[b].x+=f.x*k;P[b].y+=f.y*k;P[b].z+=f.z*k}}}
 min(a,b,d){const p=this.p[a],q=this.p[b],x=q.x-p.x,y=q.y-p.y,z=q.z-p.z,l=Math.sqrt(x*x+y*y+z*z)||1e-5;if(l<d){const k=(l-d)/l*.5;p.x+=x*k;p.y+=y*k;p.z+=z*k;q.x-=x*k;q.y-=y*k;q.z-=z*k}}
 max(a,b,d){const p=this.p[a],q=this.p[b],x=q.x-p.x,y=q.y-p.y,z=q.z-p.z,l=Math.sqrt(x*x+y*y+z*z)||1e-5;if(l>d){const k=(l-d)/l*.5;p.x+=x*k;p.y+=y*k;p.z+=z*k;q.x-=x*k;q.y-=y*k;q.z-=z*k}}
 update(dt){this.acc=Math.min(this.acc+dt,.1);this.t+=dt;if(this.twitch>0)this.twitch-=dt;let mv=0;while(this.acc>=1/60){this.acc-=1/60;this.step();for(let i=0;i<16;i+=3)mv=Math.max(mv,this.p[i].distanceToSquared(this.q[i]))}if(mv<4e-6&&this.t>1.2&&this.twitch<=0)this.still+=dt;else this.still=0;this.write();return this.still<.35&&this.t<9}
 write(){const m=this.m;if(m.dyn<0)return;const A=K.dyn.row(m.dyn),P=this.p;m.x=P[0].x;m.z=P[0].z;m.y=P[0].y-.9;const O=[m.x,m.y,m.z];
  const fr=(x,y,o)=>{const X=x.clone().normalize(),Y=y.clone().addScaledVector(X,-y.dot(X)).normalize(),Z=X.clone().cross(Y);o.makeBasis(X,Y,Z);return o};
  const S=(a,b)=>new T.Vector3().subVectors(P[b],P[a]),Bd=(a,b)=>new T.Vector3().subVectors(BB[b],BB[a]);
  const qp=quat(fr(S(10,13),S(0,1),M1),fr(Bd(10,13),Bd(0,1),M2)),qc=quat(fr(S(4,7),S(1,2).lerp(S(0,2),.6),M1),fr(Bd(4,7),Bd(1,2).lerp(Bd(0,2),.6),M2));
  const btw=(q0,db,dc)=>{const a=db.clone().applyQuaternion(q0).normalize();return new T.Quaternion().setFromUnitVectors(a,dc.normalize()).multiply(q0)};
  const set=(n,q,j)=>{const b=BI[n]*12,x=q.x,y=q.y,z=q.z,ww=q.w,J=B[BI[n]];const a=1-2*(y*y+z*z),c=2*(x*y-z*ww),d=2*(x*z+y*ww),e=2*(x*y+z*ww),f=1-2*(x*x+z*z),g=2*(y*z-x*ww),h=2*(x*z-y*ww),i=2*(y*z+x*ww),k=1-2*(x*x+y*y);A[b]=a;A[b+1]=c;A[b+2]=d;A[b+3]=j.x-O[0]-(a*J.x+c*J.y+d*J.z);A[b+4]=e;A[b+5]=f;A[b+6]=g;A[b+7]=j.y-O[1]-(e*J.x+f*J.y+g*J.z);A[b+8]=h;A[b+9]=i;A[b+10]=k;A[b+11]=j.z-O[2]-(h*J.x+i*J.y+k*J.z)};
  set('Pelvis',qp,P[0]);let q=qp.clone().slerp(qc,.3),j=B[BI['Spine']].clone().sub(BB[0]).applyQuaternion(qp).add(P[0]);set('Spine',q,j);j=j.clone().add(B[BI['Spine1']].clone().sub(B[BI['Spine']]).applyQuaternion(q));q=qp.clone().slerp(qc,.65);set('Spine1',q,j);set('Spine2',qc,P[1]);
  const qn=btw(qc,Bd(2,3),S(2,3)),qh=qn;set('Neck',qc.clone().slerp(qn,.6),P[2]);const jh=B[BI['Head']].clone().sub(BB[2]).applyQuaternion(qn).add(P[2]);for(const n of ['Head'])set(n,qh,jh);const hb=BI['Head']*12;for(const n of ['jaw','lidL','lidR','brow'])A.copyWithin(BI[n]*12,hb,hb+12);
  for(const [s,a] of [['L ',4],['R ',7]]){const cj=B[BI[s+'Clavicle']].clone().sub(BB[1]).applyQuaternion(qc).add(P[1]);set(s+'Clavicle',qc,cj);const u=btw(qc,Bd(a,a+1),S(a,a+1));set(s+'UpperArm',u,P[a]);const f=btw(u,Bd(a+1,a+2),S(a+1,a+2));set(s+'Forearm',f,P[a+1]);set(s+'Hand',f,P[a+2]);let jj=P[a+2];for(const n of ['F1','F2','Th']){const pr=n=='F2'?'F1':'Hand',J=B[BI[s+n]].clone().sub(B[BI[s+'Hand']]).applyQuaternion(f).add(P[a+2]);set(s+n,f,J)}}
  for(const [s,a] of [['L ',10],['R ',13]]){const u=btw(qp,Bd(a,a+1),S(a,a+1));set(s+'Thigh',u,P[a]);const f=btw(u,Bd(a+1,a+2),S(a+1,a+2));set(s+'Calf',f,P[a+1]);const ft=f.clone().multiply(PF);set(s+'Foot',ft,P[a+2]);set(s+'Toe0',ft,B[BI[s+'Toe0']].clone().sub(B[BI[s+'Foot']]).applyQuaternion(ft).add(P[a+2]))}
  const rb=BI['rifle']*12;A.fill(0,rb,rb+12);K.dyn.touch()}}
const M1=new T.Matrix4(),M2=new T.Matrix4(),PF=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-.45);
function quat(c,b){return new T.Quaternion().setFromRotationMatrix(c.clone().multiply(b.clone().transpose()))}
export function update(dt,cam){for(let i=live.length-1;i>=0;i--){if(!live[i].update(dt))live.splice(i,1)}}
export const settle=(rag,s=4)=>{for(let t=0;t<s;t+=1/60)rag.step();rag.write()};
// ---- loose rifles and helmets on the ground
let RM,RN=0;const RC=110,rf=[];const qd=new T.Object3D();
export function rifles(scene,mat,geo){geo.setAttribute('itint',new T.InstancedBufferAttribute(new Float32Array(RC*4).fill(1),4));RM=new T.InstancedMesh(geo,mat,RC);RM.castShadow=RM.receiveShadow=true;RM.frustumCulled=false;RM.count=0;scene.add(RM)}
export function drop(x,y,z,yaw,vx=0,vy=0,vz=0){const o=rf.length<RC?{i:rf.length}:rf[RN++%RC];if(rf.length<RC)rf.push(o);Object.assign(o,{x,y,z,vx:vx+r.s()*.6,vy:vy+r.r(.3,1.2),vz:vz+r.s()*.6,q:new T.Quaternion().setFromEuler(new T.Euler(r.r(-.4,.6),yaw,r.s()*.5,'YXZ')),w:new T.Vector3(r.s()*4,r.s()*2.5,r.s()*4),on:true,t:0});return o}
const n0=new T.Vector3(),ax=new T.Vector3(),q0=new T.Quaternion(),fw=new T.Vector3();
export function upRifles(dt){if(!RM)return;let ch=false;for(const o of rf){if(!o.on)continue;ch=true;o.t+=dt;o.vy-=9.8*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;const a=o.w.length();if(a>1e-3){ax.copy(o.w).divideScalar(a);o.q.premultiply(q0.setFromAxisAngle(ax,a*dt))}{const a1=F.sB.at(o.x,o.z),a2=F.sG.at(o.x,o.z),S1=Math.abs(a1)<Math.abs(a2)?F.sB:F.sG,q=S1==F.sB?a1:a2;if(q>-.12&&q<.95&&o.y<F.ground(o.x,o.z)+.4){const [gx,gz]=F.grad(S1,o.x,o.z),l=Math.hypot(gx,gz)||1,k=Math.min(.95-q,dt*5);o.x+=gx/l*k;o.z+=gz/l*k;o.y=Math.max(o.y,F.ground(o.x,o.z)+.03)}}const g=F.foot(o.x,o.z)+.035;if(o.y<g){o.y=g;o.vy=Math.abs(o.vy)>1?-o.vy*.18:0;o.vx*=.55;o.vz*=.55;o.w.multiplyScalar(.45);const [sx,sz]=F.inB(o.x,o.z)||F.inG(o.x,o.z)?[0,0]:F.slope(o.x,o.z);n0.set(-sx,1,-sz).normalize();fw.set(0,0,-1).applyQuaternion(o.q);fw.addScaledVector(n0,-fw.dot(n0)).normalize();const X=fw.clone().cross(n0).normalize();M1.makeBasis(n0.clone().multiplyScalar(1),X.clone().multiplyScalar(-1),fw.clone().multiplyScalar(-1));if(M1.determinant()<0)M1.makeBasis(n0,X,fw.clone().multiplyScalar(-1));q0.setFromRotationMatrix(M1);o.q.slerp(q0,.35);if(Math.abs(o.vy)<.1&&o.t>1.2){o.q.copy(q0);o.on=false}}
  qd.position.set(o.x,o.y,o.z);qd.quaternion.copy(o.q);qd.scale.setScalar(1);qd.updateMatrix();RM.setMatrixAt(o.i,qd.matrix)}RM.count=rf.length;if(ch)RM.instanceMatrix.needsUpdate=true}
export function clearRifles(){rf.length=0;RN=0;if(RM)RM.count=0}
