// stage directions: men who walk, sit, talk and climb
import {ST,F,K,T,fx,X} from './stage.js';
import {G,until,wait,every,tween} from './core.js';
import {P} from './player.js';
import * as S from './audio.js';
import {clamp,lerp,damp,ss,rng,TAU} from './util.js';
import {I} from './input.js';
import * as UI from './ui.js';
export const cast=new Set();const r=rng(61);
export function man(kind,x,z,yaw,clip,o={}){const m=new K.Man({kind,x,z,yaw,y:o.y??(/^sit/.test(clip)?F.foot(x-Math.sin(yaw)*.38,z-Math.cos(yaw)*.38):F.foot(x,z)),mud:r.r(.35,.6),...o});m.play(clip,0);m.top=1.72;m.st0=true;cast.add(m);return m}
export const drop=m=>{cast.delete(m);m.remove()};
export function clearCast(){for(const m of [...cast])m.remove();cast.clear()}
export const face=(m,x,z)=>{m.ty=Math.atan2(-(x-m.x),-(z-m.z))};
export function tick(dt){for(const m of cast){if(m.dead)continue;m.tick(dt);if(m.ty!==undefined){const e=((m.ty-m.yaw+Math.PI)%TAU+TAU)%TAU-Math.PI;m.yaw+=e*(1-Math.exp(-(m.tk||5)*dt))}if(m.watch){face(m,P.x,P.z)}if(m.blink===undefined)m.blink=r()*4;m.blink-=dt;if(m.blink<0)m.blink=r.r(1.8,5);m.lid=m.shut?1:(m.blink<.13?1:(m.lid0||0))}}
// walk along points; if lead, wait for the player to keep up
export async function walk(m,path,o={}){const c=o.clip||'walk',v=o.speed||{walk:1.01,rwalk:1.5,stoop:3.07,rrun:3.07,walkhurt:.71}[c]||1;m.play(c,.3);let i=0;const old=m.watch;m.watch=false;m.ty=undefined;const stop=every(dt=>{const p=path[i];if(!p)return false;const dx=p[0]-m.x,dz=p[1]-m.z,d=Math.hypot(dx,dz);const far=o.lead&&Math.hypot(m.x-P.x,m.z-P.z)>o.lead;if(far){if(m.clip==c){m.play(o.idle||'idle',.3)}face(m,P.x,P.z);return}if(m.clip!=c)m.play(c,.3);m.ty=undefined;const st=Math.min(d,v*(o.rate||1)*dt);m.rate=o.rate||1;if(d<.12){i++;return}m.x+=dx/d*st;m.z+=dz/d*st;m.y=damp(m.y,F.foot(m.x,m.z),14,dt);m.fs=(m.fs||0)+st;if(m.fs>.72){m.fs=0;if(Math.hypot(m.x-P.x,m.z-P.z)<14){const bd=F.inB(m.x,m.z)&&F.foot(m.x,m.z)-F.floorB(m.x,m.z)>.012;S.play(bd?'wood':'mud',{pos:[m.x,m.y,m.z],vol:bd?.9:.6,ref:1.8,var:.12,trench:.45,rev:0});if(r()<.35)S.play('gear',{pos:[m.x,m.y+1,m.z],vol:.45,ref:1.6,var:.12,trench:.4,rev:0})}}const ty=Math.atan2(-dx,-dz),e=((ty-m.yaw+Math.PI)%TAU+TAU)%TAU-Math.PI;m.yaw+=e*(1-Math.exp(-6*dt))});try{await until(()=>i>=path.length)}finally{stop();m.rate=1}m.play(o.end||'idle',.35);m.watch=old}
// up a ladder and away
export async function climb(m,x,o={}){const y0=F.floorB(x,-.5),y1=F.ground(x,-1.6);m.play('climb',.2);m.x=x;m.z=-.40;m.yaw=0;m.ty=undefined;const T0=o.t||2.3;await tween(T0,k=>{m.y=lerp(y0,y1-.05,k);m.z=lerp(-.42,-1.25,k)},x=>x);if(m.dead)return;m.y=y1;m.z=-1.5}
// wait until the player is close (and maybe presses the key)
export const near=(x,z,d=1.7)=>Math.hypot(P.x-x,P.z-z)<d;
export async function useAt(x,z,d,label,o={}){const k=o.key||'E';try{await until(()=>{const n=near(x,z,d);UI.ask(n?k:null,label);return n&&(I.hit.use||(o.click&&I.hit.click))},o.max)}finally{UI.ask(null)}}
export async function fade(to,s=1){const a=fx.dark;await tween(s,k=>{fx.dark=lerp(a,to,k)},x=>x)}
export const fadeBg=(to,s=1)=>{const a=fx.dark,t=G.t;every(()=>{const k=clamp((G.t-t)/s);fx.dark=lerp(a,to,k);return k<1})};
// a slow look towards something, then the player's eyes are his own again
export async function look(x,y,z,s=1.6,k=2.6){P.look0=[x,y,z,k];try{await wait(s)}finally{P.look0=null}}
// men are solid, and some stretches are closed for now
export function solid(gate){return (nx,nz)=>{for(const m of cast){if(m.ghost||m.dead)continue;const dx=nx-m.x,dz=nz-m.z,d=Math.hypot(dx,dz),R=m.rad||.44;if(d<R&&d>1e-3){nx=m.x+dx/d*R;nz=m.z+dz/d*R}}if(gate&&!gate(nx,nz)){return [P.x,P.z]}return [nx,nz]}}
