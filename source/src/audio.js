// everything you hear. real recordings, placed in the world, delayed by distance, muffled when a shell stuns you
import {clamp,lerp,rng} from './util.js';
const r=rng(5),MG=.60;let C,master,comp,lp,buses={},rev,revT,buf={},man=null;export const A={ready:false,vol:1,listener:[0,0,0],yaw:0,muf:0,talk:0};
export async function init(){if(C){if(C.state!='running')await C.resume();return}C=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});if(C.state!='running')C.resume();
 comp=C.createDynamicsCompressor();comp.threshold.value=-11;comp.knee.value=8;comp.ratio.value=3;comp.attack.value=.004;comp.release.value=.20;const lim=C.createDynamicsCompressor();lim.threshold.value=-2.5;lim.knee.value=0;lim.ratio.value=20;lim.attack.value=.001;lim.release.value=.09;master=C.createGain();master.gain.value=MG;lp=C.createBiquadFilter();lp.type='lowpass';lp.frequency.value=20000;lp.Q.value=.3;
 for(const n of ['world','voice','music','self','amb']){const g=C.createGain();buses[n]=g}buses.duck=C.createGain();const bq=(t,f,q,g)=>{const b=C.createBiquadFilter();b.type=t;b.frequency.value=f;if(q!==undefined)b.Q.value=q;if(g!==undefined)b.gain.value=g;return b},chain=(...n)=>{for(let i=0;i<n.length-1;i++)n[i].connect(n[i+1])};
 // take out what classroom speakers cannot play, and give the deep hits an edge that they can
 chain(buses.world,bq('highpass',74,.65),buses.duck);{const ws=C.createWaveShaper(),k=new Float32Array(1025);for(let i=0;i<1025;i++)k[i]=Math.tanh((i/512-1)*5)*.5;ws.curve=k;ws.oversample='2x';const g=C.createGain();g.gain.value=.34;chain(buses.world,bq('bandpass',74,.9),ws,bq('bandpass',215,.55),g,buses.duck)}
 buses.amb.connect(buses.duck);buses.duck.connect(lp);lp.connect(comp);buses.self.connect(comp);
 // voices as a man hears them out of doors, not as a microphone does
 const vz=bq('highshelf',8000,undefined,-4);chain(buses.voice,bq('highpass',125,.7),bq('peaking',270,.8,-3.5),bq('peaking',2500,.8,2),vz,comp);A.vt=C.createGain();A.vo=C.createGain();A.vt.gain.value=.95;A.vo.gain.value=.05;vz.connect(A.vt);vz.connect(A.vo);buses.music.connect(comp);comp.connect(master);master.connect(lim);lim.connect(C.destination);
 // open field echo and close trench walls
 rev=C.createConvolver();rev.buffer=ir(2.6,2.1,.35);const rg=C.createGain();rg.gain.value=.30;rev.connect(rg);rg.connect(lp);revT=C.createConvolver();revT.normalize=false;revT.buffer=walls();const tg=C.createGain();tg.gain.value=.30;revT.connect(tg);tg.connect(comp);A.vt.connect(revT);A.vo.connect(rev);A.rg=rg;A.tg=tg;A.ctx=C;A.buses=buses;A.out=lim;A.comp=comp}
function walls(){const R=C.sampleRate,n=Math.floor(R*.55),b=C.createBuffer(2,n,R);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let k=0;k<16;k++){const t=.0042+k*.0108*(1+(r()-.5)*.16)+c*.0007*(k%2?1:-1),a=.9*Math.pow(.76,k)*(k%2?-1:1),i0=Math.floor(t*R),w=30+k*14;for(let i=0;i<w&&i0+i<n;i++)d[i0+i]+=a*(r()*2-1)*(1-i/w)*.6+(i==0?a:0)}for(let i=0;i<n;i++){const t=i/R;d[i]+=(r()*2-1)*.16*Math.exp(-t*10)*(t<.012?0:1)}let l=0,l2=0;for(let i=0;i<n;i++){l+=(d[i]-l)*.46;l2+=(l-l2)*.6;d[i]=l2}let e=0;for(let i=0;i<n;i++)e+=d[i]*d[i];e=1/Math.sqrt(e);for(let i=0;i<n;i++)d[i]*=e}return b}
function ir(len,dec,br){const n=Math.floor(C.sampleRate*len),b=C.createBuffer(2,n,C.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);let l=0;for(let i=0;i<n;i++){const t=i/n;const w=(r()*2-1)*Math.exp(-dec*t*2.2)*(i<C.sampleRate*.012?0:1);l+=(w-l)*lerp(br,.06,t);d[i]=l}}return b}
export const now=()=>C?C.currentTime:0;
// sounds come packed: one file per group, with a list of start and length
export async function pack(url,json){const [a,j]=await Promise.all([fetch(url).then(x=>x.arrayBuffer()),typeof json=='string'?fetch(json).then(x=>x.json()):json]);return {a,j}}
export async function decode(p){const b=await C.decodeAudioData(p.a.slice(0));for(const k in p.j)buf[k]={b,s:p.j[k][0],d:p.j[k][1],g:p.j[k][2]===undefined?1:p.j[k][2]};return p}
export async function one(name,url,g=1){const a=await fetch(url).then(x=>x.arrayBuffer());buf[name]={b:await C.decodeAudioData(a),s:0,g};buf[name].d=buf[name].b.duration;return buf[name]}
export function add(n,b,g=1){buf[n]={b,s:0,d:b.duration,g}}
export const has=n=>!!buf[n],dur=n=>buf[n]?buf[n].d:0;
const pickN={};export function group(p){if(!pickN[p])pickN[p]=Object.keys(buf).filter(k=>k==p||(k.startsWith(p)&&/^\d+$/.test(k.slice(p.length))));return pickN[p]}
const lastP={};export function choose(p){const l=group(p);if(!l.length)return null;if(l.length==1)return l[0];let k;do{k=l[Math.floor(r()*l.length)]}while(k==lastP[p]);lastP[p]=k;return k}
export let live=0;const hs=new Set();
// cut everything short, when the story jumps
export function allOff(f=.25){for(const h of [...hs])h.stop(f)}
// play: {pos:[x,y,z], vol, rate, bus, delay, loop, ref (metres of full loudness), sos (speed of sound), rev}
export function play(name,o={}){if(!C||A.off)return null;const k=buf[name]?name:choose(name);if(!k)return null;const q=buf[k];if(live>70&&!o.loop&&!o.keep)return null;const s=C.createBufferSource();s.buffer=q.b;const g=C.createGain();let v=(o.vol??1)*q.g,out=g,delay=o.delay||0;const rate=(o.rate||1)*(o.var?1+(r()*2-1)*o.var:1);s.playbackRate.value=rate;s.connect(g);let node=g;const h={s,g,k};
 if(o.pos){const dx=o.pos[0]-A.listener[0],dy=o.pos[1]-A.listener[1],dz=o.pos[2]-A.listener[2],d=Math.hypot(dx,dy,dz),ref=o.ref||6;v*=ref/(ref+Math.max(0,d-ref)*(o.roll||1));if(o.sos)delay+=d/340;const an=Math.atan2(dx,-dz)+A.yaw;const pan=Math.sin(an)*clamp(d/1.5)*.85,beh=Math.cos(an)<0?.82:1;const p=C.createStereoPanner();p.pan.value=clamp(pan,-1,1);const f=C.createBiquadFilter();f.type='lowpass';f.frequency.value=clamp(20000*Math.exp(-d/(o.air||130))*beh,350,20000);g.connect(f);f.connect(p);node=p;h.p=p;h.f=f;h.pos=o.pos;h.ref=ref;h.o=o;if(o.rev!==0){const e=C.createGain();e.gain.value=(o.rev??.5)*clamp(d/60,.12,1);p.connect(e);e.connect(rev)}}
 node.connect(buses[o.bus||'world']||buses.world);if(o.trench){const e=C.createGain();e.gain.value=o.trench;node.connect(e);e.connect(revT)}
 h.v=v;g.gain.value=v;const t=C.currentTime+delay;if(o.fade){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+o.fade)}const off=q.s+(o.off||0),len=Math.max(.02,(o.len||q.d)-(o.off||0));if(o.loop){s.loop=true;s.loopStart=q.s+(o.ls||0);s.loopEnd=q.s+(o.le||q.d);s.start(t,off)}else{s.start(t,off,len);if(o.tail){const e=t+len/rate;g.gain.setValueAtTime(v,Math.max(t,e-o.tail));g.gain.linearRampToValueAtTime(0,e)}}
 A.log&&A.log.push([t,k,v,o.bus||'world',o.loop?1:0,len/rate,o.pos?Math.hypot(o.pos[0]-A.listener[0],o.pos[2]-A.listener[2]):0]);live++;hs.add(h);s.onended=()=>{live--;hs.delete(h);h.end=true;o.onend&&o.onend()};h.t0=t;h.dur=len/rate;h.stop=(f=.05)=>{if(h.end)return;try{const n=C.currentTime;g.gain.cancelScheduledValues(n);g.gain.setValueAtTime(g.gain.value,n);g.gain.linearRampToValueAtTime(0,n+f);s.stop(n+f+.02)}catch(e){}};h.to=(x,f=.3)=>{const n=C.currentTime;g.gain.cancelScheduledValues(n);g.gain.setValueAtTime(g.gain.value,n);g.gain.linearRampToValueAtTime(x*q.g,n+f)};
 h.move=(x,y,z)=>{if(!h.p)return;h.pos=[x,y,z];const dx=x-A.listener[0],dy=y-A.listener[1],dz=z-A.listener[2],d=Math.hypot(dx,dy,dz),an=Math.atan2(dx,-dz)+A.yaw,n=C.currentTime;h.p.pan.setTargetAtTime(clamp(Math.sin(an)*clamp(d/1.5)*.85,-1,1),n,.05);g.gain.setTargetAtTime((o.vol??1)*q.g*h.ref/(h.ref+Math.max(0,d-h.ref)*(o.roll||1)),n,.06);h.f.frequency.setTargetAtTime(clamp(20000*Math.exp(-d/(o.air||130)),350,20000),n,.08)};return h}
// long pieces and voices stream one file each
let ring=null;export function tone(on,v=.05){v*=.36;if(!C)return;if(!ring){const g=C.createGain();g.gain.value=0;for(const f of [2950,4100]){const o=C.createOscillator();o.type='sine';o.frequency.value=f;const q=C.createGain();q.gain.value=f>5000?.35:1;o.connect(q);q.connect(g);o.start()}g.connect(buses.self);ring=g}ring.gain.setTargetAtTime(on?v:0,C.currentTime,on?.02:.9)}
// how much the ears are shut: 0 clear, 1 stunned
export function muffle(k){A.muf=k;ears(.03)}
// down in a hole the ground itself takes the edge off everything
export function hide(k){if(Math.abs(k-(A.hid||0))<.02)return;A.hid=k;ears(.22)}
function ears(t){if(!C)return;const k=Math.max(clamp(A.muf),clamp(A.hid||0)*.40);lp.frequency.setTargetAtTime(20000*Math.pow(.012,k),C.currentTime,t);buses.duck.gain.setTargetAtTime(lerp(1,.5,k)*(1-A.talk*.42),C.currentTime,Math.max(t,.08))}
export function duck(k){A.talk=k;ears(.12)}
export function space(trench){if(C){A.vt.gain.setTargetAtTime(trench?.95:.10,C.currentTime,.3);A.vo.gain.setTargetAtTime(trench?.05:.24,C.currentTime,.3);A.tg.gain.setTargetAtTime(trench?.34:.05,C.currentTime,.3)}}
export function bus(n,v,t=.4){if(C)buses[n].gain.setTargetAtTime(v,C.currentTime,t/3)}
export function setVol(v){A.vol=v;if(C)master.gain.setTargetAtTime(v*MG,C.currentTime,.05)}
export function pause(p){if(C)p?C.suspend():C.resume()}
// voices keep an outline of loudness so mouths can move with them
export const env={};export function level(id,t){const e=env[id];if(!e)return 0;const i=Math.floor(t*20);return i<0||i>=e.length?0:(e.charCodeAt(i)-48)/42}
