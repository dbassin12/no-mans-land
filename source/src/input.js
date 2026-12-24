// keyboard, mouse and an optional gamepad. everything can be done without a mouse
import {clamp} from './util.js';
export const I={f:0,s:0,run:false,lx:0,ly:0,aim:false,fire:false,use:false,hit:{},lock:false,sens:1,inv:1,any:false,kbTurn:0};
const K={};let mx=0,my=0,cv,wantLock=false;
const M={KeyW:'up',ArrowUp:'up',KeyS:'dn',ArrowDown:'dn',KeyA:'sl',KeyD:'sr',ArrowLeft:'tl',ArrowRight:'tr',KeyQ:'tl',ShiftLeft:'run',ShiftRight:'run',Space:'down',KeyE:'use',Enter:'use',KeyF:'fire',KeyR:'reload',KeyC:'aim',Digit1:'c1',Digit2:'c2',Digit3:'c3',Numpad1:'c1',Numpad2:'c2',Numpad3:'c3',Escape:'pause',KeyP:'pause',KeyN:'skip',KeyG:'bomb',PageUp:'lu',PageDown:'ld'};
export const press=a=>{I.hit[a]=true;I.any=true};
export function init(c){cv=c;addEventListener('keydown',e=>{const a=M[e.code];if(!a)return;if(e.ctrlKey||e.metaKey)return;e.preventDefault();if(!K[a]&&!e.repeat)press(a);K[a]=true});addEventListener('keyup',e=>{const a=M[e.code];if(a){K[a]=false;e.preventDefault()}});addEventListener('blur',()=>{for(const k in K)K[k]=false;I.fire=I.aim=false});
 cv.addEventListener('mousedown',e=>{if(wantLock&&document.pointerLockElement!==cv){lock();return}if(e.button==0){I.mf=true;press('fire');press('click')}if(e.button==2)I.ma=true});addEventListener('mouseup',e=>{if(e.button==0)I.mf=false;if(e.button==2)I.ma=false});addEventListener('contextmenu',e=>e.preventDefault());
 addEventListener('mousemove',e=>{if(document.pointerLockElement===cv){const a=clamp(e.movementX,-180,180),b=clamp(e.movementY,-180,180);mx+=a;my+=b}});document.addEventListener('pointerlockchange',()=>{I.lock=document.pointerLockElement===cv;if(!I.lock&&wantLock&&I.onunlock)I.onunlock()})}
export function lock(){wantLock=true;try{const p=cv.requestPointerLock({unadjustedMovement:true});if(p&&p.catch)p.catch(()=>{try{const q=cv.requestPointerLock();q&&q.catch&&q.catch(()=>{})}catch(e){}})}catch(e){try{cv.requestPointerLock()}catch(e2){}}}
export function free(){wantLock=false;if(document.pointerLockElement)document.exitPointerLock()}
export const held=a=>!!K[a];export const setKey=(a,v)=>{if(v&&!K[a])press(a);K[a]=v};
export const clearKeys=()=>{for(const k in K)K[k]=false;I.mf=I.ma=false};
let gp0={};export function poll(dt){let f=(K.up?1:0)-(K.dn?1:0),s=(K.sr?1:0)-(K.sl?1:0),run=!!K.run,aim=!!K.aim||!!I.ma,fire=!!K.fire||!!I.mf,use=!!K.use;const tt=(K.tr?1:0)-(K.tl?1:0);I.kbTurn+=(tt-I.kbTurn)*Math.min(1,dt*9);I.mt=mx||my?0:(I.mt||0)+dt;let lx=-mx*.0021*I.sens-I.kbTurn*1.9*dt,ly=-my*.0021*I.sens*I.inv+((K.lu?1:0)-(K.ld?1:0))*1.1*dt;mx=my=0;
 const g=navigator.getGamepads?[...navigator.getGamepads()].find(q=>q&&q.connected&&q.mapping=='standard'):null;if(g){const d=v=>Math.abs(v)<.16?0:(v-Math.sign(v)*.16)/.84;s+=d(g.axes[0]);f-=d(g.axes[1]);const rx=d(g.axes[2]),ry=d(g.axes[3]);lx-=rx*Math.abs(rx)*2.9*dt;ly-=ry*Math.abs(ry)*2.0*dt*I.inv;const b=i=>g.buttons[i]&&g.buttons[i].pressed;run=run||b(10)||b(5);aim=aim||b(6);fire=fire||b(7);use=use||b(2);const mp={0:'use',1:'down',2:'use',3:'c2',7:'fire',9:'pause',12:'c1',13:'c2',14:'c1',15:'c2',4:'bomb'};for(const i in mp){const p=b(i);if(p&&!gp0[i])press(mp[i]);gp0[i]=p}}
 I.f=clamp(f,-1,1);I.s=clamp(s,-1,1);I.run=run;I.aim=aim;I.fire=fire;I.use=use;I.lx=lx;I.ly=ly}
export function flush(){I.hit={};I.any=false}
