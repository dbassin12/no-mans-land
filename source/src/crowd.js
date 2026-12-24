// every man on the field: one shared set of movements in a texture, drawn in batches by face and distance
import * as T from 'three';
import {U,patch} from './gfx.js';
import {clamp,lerp,ss,damp} from './util.js';
export let D,CL,BN,NB,ROWS;export const men=[];const DYN=420;let boneTex,dynTex,dynA,dynFree=[],batches=[],V3=new T.Vector3(),FR=new T.Frustum(),PM=new T.Matrix4(),OB=new T.Object3D(),SP=new T.Sphere();
export let animM; // Float32Array rows*NB*12
let bin,js;const LAY={brit:0,ger:1};
export function part(n,lod=0){const p=js.parts[n];const pos=new Float32Array(p.nv*3),q=new Uint16Array(bin,p.p,p.nv*3);for(let i=0;i<p.nv*3;i++)pos[i]=p.lo[i%3]+(p.hi[i%3]-p.lo[i%3])*q[i]/65535;let f;if(lod==0||!p.lods||!p.lods.length)f=new Uint16Array(bin,p.f,p.nf*3);else{const l=p.lods[Math.min(lod-1,p.lods.length-1)];f=new Uint16Array(bin,l[0],l[1]*3)}return {pos,nor:new Int8Array(bin,p.n,p.nv*3),uv:new Uint16Array(bin,p.uv,p.nv*2),ao:new Uint8Array(bin,p.a,p.nv),bi:new Uint8Array(bin,p.bi,p.nv*4),bw:new Uint8Array(bin,p.bw,p.nv*4),f,layer:p.layer,nv:p.nv}}
export function merge(ps){let nv=0,nf=0;const cp=ps.map(p=>{const used=new Int32Array(p.nv).fill(-1);let c=0;for(const i of p.f)if(used[i]<0)used[i]=c++;nv+=c;nf+=p.f.length;return [p,used,c]});const pos=new Float32Array(nv*3),nor=new Int8Array(nv*4),uv=new Uint16Array(nv*2),aux=new Uint8Array(nv*4),bi=new Uint8Array(nv*4),bw=new Uint8Array(nv*4),ix=nv>65535?new Uint32Array(nf):new Uint16Array(nf);let o=0,q=0;for(const [p,u,c] of cp){for(let i=0;i<p.nv;i++){const d=u[i];if(d<0)continue;const k=o+d;for(let a=0;a<3;a++){pos[k*3+a]=p.pos[i*3+a];nor[k*4+a]=p.nor[i*3+a]}uv[k*2]=p.uv[i*2];uv[k*2+1]=65535-p.uv[i*2+1];aux[k*4]=p.layer;aux[k*4+1]=p.ao[i];aux[k*4+2]=p.head?1:0;for(let a=0;a<4;a++){bi[k*4+a]=p.bi[i*4+a];bw[k*4+a]=p.bw[i*4+a]}}for(const i of p.f)ix[q++]=o+u[i];o+=c}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,4,true));g.setAttribute('uv',new T.BufferAttribute(uv,2,true));g.setAttribute('aux',new T.BufferAttribute(aux,4));g.setAttribute('bi',new T.BufferAttribute(bi,4));g.setAttribute('bw',new T.BufferAttribute(bw,4,true));g.setIndex(new T.BufferAttribute(ix,1));return g}
const SKV=`attribute vec4 aux,bi,bw,iA,iB,iL,iW,iT;uniform highp sampler2D boneT,dynT;
vec4 br(float r,int x){return r<20000.?texelFetch(boneT,ivec2(x,int(r)),0):texelFetch(dynT,ivec2(x,int(r-20000.)),0);}
void sk(out vec4 A,out vec4 B,out vec4 C){A=B=C=vec4(0.);for(int k=0;k<4;k++){float w=bw[k];if(w<.004)continue;int x=int(bi[k]+.5)*3;
#if LOD==0
 vec4 a=mix(br(iA.x,x),br(iA.y,x),iA.z),b=mix(br(iA.x,x+1),br(iA.y,x+1),iA.z),c=mix(br(iA.x,x+2),br(iA.y,x+2),iA.z);
 if(iB.w>.003){a=mix(a,mix(br(iB.x,x),br(iB.y,x),iB.z),iB.w);b=mix(b,mix(br(iB.x,x+1),br(iB.y,x+1),iB.z),iB.w);c=mix(c,mix(br(iB.x,x+2),br(iB.y,x+2),iB.z),iB.w);}
#else
 vec4 a=br(iA.x,x),b=br(iA.x,x+1),c=br(iA.x,x+2);
#endif
 A+=w*a;B+=w*b;C+=w*c;}}
vec3 face(vec3 p){
#if LOD==0
 for(int k=0;k<4;k++){int j=int(bi[k]+.5);if(j<JAW||bw[k]<.004)continue;vec3 pv=j==JAW?PJ:(j==JAW+1?PL:PR);float a=j==JAW?-iL.z*.30:(j<JAW+3?-iL.w*.62:0.);vec3 q=p-pv;float c=cos(a),s=sin(a);vec3 r=vec3(q.x,q.y*c-q.z*s,q.y*s+q.z*c)+pv;if(j==JAW+3)r.y+=iL.w*.0+iT.w*.0;p=mix(p,r,bw[k]);}
#endif
 return p;}
`;
export function manMat(lod){const v3=a=>`vec3(${a.map(x=>x.toFixed(4)).join(',')})`;const def={LOD:lod,JAW:NB-4,PJ:v3(js.face.jaw),PL:v3(js.face.lidL),PR:v3(js.face.lidR),NOBOOT:BN.indexOf('L Foot'),ANK:v3(js.bind[BN.indexOf('L Foot')])};
 const o={key:'man'+lod,vpars:SKV+'varying vec3 vB;varying vec2 vT;varying vec4 vX,vM,vWd;varying vec3 vTi;',normalv:'vec4 SA,SB,SC;sk(SA,SB,SC);vec3 objectNormal=vec3(dot(SA.xyz,normal),dot(SB.xyz,normal),dot(SC.xyz,normal));',beginv:'vec3 pb=face(position);if(iL.y>1.5){float fw=0.;for(int k=0;k<4;k++){int j=int(bi[k]+.5);if(j==NOBOOT||j==NOBOOT+1)fw+=bw[k];}if(fw>.30)pb=ANK;}vec4 pq=vec4(pb,1.);vec3 transformed=vec3(dot(SA,pq),dot(SB,pq),dot(SC,pq));',
 vert:'vB=position;vT=uv;vX=vec4(aux.z>.5?iT.w:aux.x,aux.y/255.,aux.z,0.);vM=iL;vWd=iW;vTi=aux.z>.5?mix(vec3(1.),iT.xyz,.5):iT.xyz;',
 fpars:`uniform sampler2DArray manC,manN,envC;varying vec3 vB;varying vec2 vT;varying vec4 vX,vM,vWd;varying vec3 vTi;vec2 gN;float gR,gA,gM;float bh(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 n=vec4(dot(i,vec3(1,57,113)),0,0,0);
 #define HH(o) fract(sin(dot(i+o,vec3(1.,57.,113.)))*43758.5453)
 return mix(mix(mix(HH(vec3(0)),HH(vec3(1,0,0)),f.x),mix(HH(vec3(0,1,0)),HH(vec3(1,1,0)),f.x),f.y),mix(mix(HH(vec3(0,0,1)),HH(vec3(1,0,1)),f.x),mix(HH(vec3(0,1,1)),HH(vec3(1,1,1)),f.x),f.y),f.z);}`,
 surf:`float ly=floor(vX.x+.5);vec4 c=texture(manC,vec3(vT,ly));vec4 n=texture(manN,vec3(vT,ly));vec3 col=c.rgb*vTi;float sk=vX.z;gR=ly<1.5?.93:(sk>.5?.50:.80);gM=0.;if(sk>.5){float hr=1.-smoothstep(.030,.095,dot(c.rgb,vec3(.33)));gR=mix(.52,.92,hr);float y=dot(col,vec3(.33));col=mix(col,vec3(y)*vec3(1.12,.98,.84),hr*.7);}else if(ly<1.5&&LOD==0){float w1=bh(vB*vec3(520.,520.,520.)),w2=bh(vB*vec3(38.,16.,38.)+7.);float dn=1.-smoothstep(1.2,4.5,distance(vW,cameraPosition));col*=mix(1.,.80+.40*w1,dn)*(.86+.28*w2);}if(ly>1.5&&ly<2.5){bool st=vT.y>.25&&vT.y<.5;gM=st?.8:0.;gR=st?.42:(vT.y<.25?.5:(vT.y>.75&&vT.x<.25?.62:.9));}
 float m=smoothstep(1.02-vM.x-.14,1.02-vM.x+.14,c.a);vec3 mc=mix(vec3(.092,.070,.046),vec3(.040,.030,.020),smoothstep(.45,.95,c.a*vM.x+.1));mc*=.8+.5*texture(envC,vec3(vT*5.,1.)).g/.066*.6;if(sk>.5)mc=mix(mc,vec3(.03,.026,.022),.55);col=mix(col,mc,m*(sk>.5?.62:.92));gR=mix(gR,.62,m);gM*=1.-m;
 if(vM.y>0.&&vM.y<1.5){float d=length((vB-vWd.xyz)*vec3(1.,.62,1.));float q=d/vWd.w+(bh(vB*19.)-.5)*.75+(bh(vB*70.)-.5)*.30;float b=smoothstep(1.,.72,q)*step(.01,vWd.w);float dr=smoothstep(.62,.80,bh(vec3(vB.x*46.,vB.y*5.,vB.z*46.)))*smoothstep(2.6,.6,(vWd.y-vB.y)/vWd.w)*step(vB.y,vWd.y)*step(length(vB.xz-vWd.xz),vWd.w*.9);b=max(b,dr*.9)*vM.y;float core=smoothstep(.5,.1,q);vec3 bc=mix(vec3(.135,.006,.004),vec3(.030,.001,.001),core);col=mix(col,bc,b*.96);gR=mix(gR,.20,b);}
 gN=(n.xy*2.-1.)*.95;gA=vX.y*n.z;diffuseColor.rgb=col;`,rough:'gR',metal:'gM',norm:'normal=bump(normal,-vViewPosition,vT,gN);',ao:'gA'};
 const m=patch(new T.MeshStandardMaterial(),o);m.defines={...m.defines,...def};
 const dm=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});dm.defines={...def,LOD:Math.max(lod,1)};dm.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+SKV).replace('#include <begin_vertex>','vec4 SA,SB,SC;sk(SA,SB,SC);vec4 pq=vec4(position,1.);vec3 transformed=vec3(dot(SA,pq),dot(SB,pq),dot(SC,pq));')};dm.customProgramCacheKey=()=>'mand'+lod;
 return [m,dm]}
export const HEADS={wilf:3,sgt:4,off:5,a:6,b:7,c:8,d:9,ger1:10,ger2:11};
export function init(b,j){bin=b;js=D=j;CL=j.clips;BN=j.bones;NB=BN.length;ROWS=j.rows;
 // unpack movements: quaternion + offset -> 3x4 rows
 const n=NB*7,d=new Int16Array(bin,j.anim,ROWS*n),A=new Float32Array(ROWS*NB*12),cur=new Int32Array(ROWS);const Q=new Float32Array(ROWS*n);for(let c=0;c<n;c++){let v=0;for(let r=0;r<ROWS;r++){v=(v+d[c*ROWS+r])<<16>>16;Q[r*n+c]=v}}
 for(let r=0;r<ROWS;r++)for(let b=0;b<NB;b++){const o=r*n+b*7;let x=Q[o]/32767,y=Q[o+1]/32767,z=Q[o+2]/32767,w=Q[o+3]/32767;const k=(r*NB+b)*12;const l=Math.hypot(x,y,z,w);if(l<.1){A[k+3]=0;A[k+7]=-5;A[k+11]=0;continue}x/=l;y/=l;z/=l;w/=l;A[k]=1-2*(y*y+z*z);A[k+1]=2*(x*y-z*w);A[k+2]=2*(x*z+y*w);A[k+3]=Q[o+4]/8192;A[k+4]=2*(x*y+z*w);A[k+5]=1-2*(x*x+z*z);A[k+6]=2*(y*z-x*w);A[k+7]=Q[o+5]/8192;A[k+8]=2*(x*z-y*w);A[k+9]=2*(y*z+x*w);A[k+10]=1-2*(x*x+y*y);A[k+11]=Q[o+6]/8192}
 animM=A;const tx=(a,h)=>{const t=new T.DataTexture(a,NB*3,h,T.RGBAFormat,T.FloatType);t.minFilter=t.magFilter=T.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;return t};boneTex=tx(A,ROWS);dynA=new Float32Array(DYN*NB*12);dynTex=tx(dynA,DYN);for(let i=DYN-1;i>=0;i--)dynFree.push(i);U.boneT.value=boneTex;U.dynT.value=dynTex}
export const dyn={take(){return dynFree.length?dynFree.pop():-1},give(i){dynFree.push(i)},row(i){return dynA.subarray(i*NB*12,(i+1)*NB*12)},touch(){dynTex.needsUpdate=true}};
const CAP=[26,46,150];
export function build(scene,low){const mats=[0,1,2].map(manMat);const hd=(p,h)=>{p.head=true;return p};
 const mk=(id,parts,lod,cap)=>{const g=merge(parts),m=new T.InstancedMesh(g,mats[lod][0],cap);m.customDepthMaterial=mats[lod][1];m.castShadow=lod<2;m.receiveShadow=true;m.frustumCulled=false;m.count=0;m.instanceMatrix.setUsage(T.DynamicDrawUsage);const at={};for(const n of ['iA','iB','iL','iW','iT']){at[n]=new T.InstancedBufferAttribute(new Float32Array(cap*4),4);at[n].setUsage(T.DynamicDrawUsage);g.setAttribute(n,at[n])}scene.add(m);const b={id,lod,m,at,cap,n:0};batches.push(b);return b};
 const V=[['brit','wilf','brodie'],['brit','sgt','brodie'],['brit','off','brodie'],['brit','a','brodie'],['brit','b','brodie'],['brit','c','brodie'],['brit','d','brodie'],['ger','ger1','feld'],['ger','ger2','pickel'],['ger','ger1','stahl'],['brit','wilf',null],['brit','a',null],['brit','b',null]];
 V.forEach(([k,h,c],vi)=>{const id=k+'/'+h+'/'+(c||'bare');const hn=(c?'head_':'bare_')+h;const cp=l=>c?[part('cap_'+c+(l?1:0))]:[];const gr=k=='ger';
  mk(id,[part(k+'_body',0),part(k+'_kit0',0),hd(part(hn,0)),...cp(0),part('rifle0')],0,c?(gr?10:12):6);mk(id,[part(k+'_body',1),part(k+'_kit1'),hd(part(hn,1)),...cp(1),part('rifle1')],1,c?(gr?16:20):6);
  mk(id,[part(k+'_body',2),part(k+'_kit1'),hd(part(hn,2)),...cp(1),part('rifle1')],2,c?(gr?24:46):6)});
 return batches}
let UID=0;
export class Man{constructor(o){this.id=UID++;this.x=0;this.y=0;this.z=0;this.yaw=0;this.pitch=0;this.roll=0;this.sc=1;this.kind='brit/a/brodie';this.clip='idle';this.t=Math.random()*5;this.rate=1;this.pc=null;this.pt=0;this.w=1;this.mud=.35;this.blood=0;this.jaw=0;this.lid=0;this.wd=[0,1.2,-.1,0];this.tint=[1,1,1];this.dyn=-1;this.vis=true;this.near=0;Object.assign(this,o);const v=.86+((this.id*37)%23)/23*.26;if(!o||!o.tint)this.tint=[v*1.02,v,v*.97];men.push(this)}
 play(c,fade=.22,t){if(this.clip==c&&t===undefined)return this;if(fade>0){this.pc=this.clip;this.pt=this.t;this.pr=this.rate;this.w=0;this.fd=fade}else{this.pc=null;this.w=1}this.clip=c;this.t=t===undefined?(CL[c].loop?Math.random()*CL[c].n/20:0):t;return this}
 get done(){const c=CL[this.clip];return !c.loop&&this.t*20>=c.n-1}
 tick(dt){this.t+=dt*this.rate;if(this.w<1){this.w=Math.min(1,this.w+dt/this.fd);this.pt+=dt*this.pr;if(this.w>=1)this.pc=null}}
 remove(){const i=men.indexOf(this);if(i>=0)men.splice(i,1);if(this.dyn>=0){dyn.give(this.dyn);this.dyn=-1}}}
function rows(c,t,o,k){const q=CL[c],f=t*20;let a,b;if(q.loop){const m=((f%q.n)+q.n)%q.n;a=Math.floor(m);b=(a+1)%q.n;o[k+2]=m-a}else{const m=clamp(f,0,q.n-1.001);a=Math.floor(m);b=Math.min(a+1,q.n-1);o[k+2]=m-a}o[k]=q.row+a;o[k+1]=q.row+b}
// matrices of a man's bones this moment (for hits, sounds, falling)
export function pose(m,out){const o=[0,0,0];rows(m.clip,m.t,o,0);const a=o[0]*NB*12,b=o[1]*NB*12,f=o[2];for(let i=0;i<NB*12;i++)out[i]=animM[a+i]*(1-f)+animM[b+i]*f;if(m.pc&&m.w<1){rows(m.pc,m.pt,o,0);const c=o[0]*NB*12,w=m.w;for(let i=0;i<NB*12;i++)out[i]=out[i]*w+animM[c+i]*(1-w)}return out}
export const kinds=()=>[...new Set(batches.map(b=>b.id))];
export const stats={n:[0,0,0]};const by={};
export function update(cam,q=1){PM.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);FR.setFromProjectionMatrix(PM);for(const b of batches){b.n=0;by[b.id+b.lod]=b}stats.n=[0,0,0];const cx=cam.position.x,cy=cam.position.y,cz=cam.position.z;const L=[];
 for(const m of men){if(!m.vis)continue;const dx=m.x-cx,dy=m.y+1-cy,dz=m.z-cz,d=Math.sqrt(dx*dx+dy*dy+dz*dz);m.d=d;SP.center.set(m.x,m.y+.9,m.z);SP.radius=1.5;if(d>3&&!FR.intersectsSphere(SP)&&d>16)continue;L.push(m)}
 L.sort((a,b)=>a.d-b.d);const r0=(q>.7?11:7),r1=(q>.7?42:28);
 for(const m of L){let l=m.d<r0?0:m.d<r1?1:2;if(m.force!==undefined)l=m.force;let b;for(;l<3;l++){b=by[m.kind+l];if(b&&b.n<b.cap)break}if(!b||l>2)continue;const i=b.n++;stats.n[l]++;OB.position.set(m.x,m.y,m.z);OB.rotation.set(m.pitch,m.yaw,m.roll,'YXZ');OB.scale.setScalar(m.sc);OB.updateMatrix();OB.matrix.toArray(b.m.instanceMatrix.array,i*16);const A=b.at,k=i*4,a=A.iA.array,B=A.iB.array;
  if(m.dyn>=0){a[k]=a[k+1]=20000+m.dyn;a[k+2]=0;B[k+3]=0}else{rows(m.clip,m.t,a,k);if(m.pc){rows(m.pc,m.pt,B,k);B[k+3]=1-m.w;if(l>0&&m.w<.5){a[k]=B[k]}}else B[k+3]=0}
  const g=A.iL.array;g[k]=m.mud;g[k+1]=m.blood;g[k+2]=m.jaw;g[k+3]=m.lid;const w=A.iW.array;w[k]=m.wd[0];w[k+1]=m.wd[1];w[k+2]=m.wd[2];w[k+3]=m.wd[3];const t=A.iT.array;t[k]=m.tint[0];t[k+1]=m.tint[1];t[k+2]=m.tint[2];t[k+3]=HEADS[m.kind.split('/')[1]]}
 for(const b of batches){b.m.count=b.n;b.m.visible=b.n>0;if(b.n){b.m.instanceMatrix.needsUpdate=true;for(const n in b.at)b.at[n].needsUpdate=true}}}
// plain kit pieces (a dropped rifle, a helmet) drawn with the soldiers' own textures
export function kitGeo(name,lod=0){const p=part(name,lod),g=new T.BufferGeometry(),uv=new Float32Array(p.nv*2),nn=new Float32Array(p.nv*3),lay=new Float32Array(p.nv*3);for(let i=0;i<p.nv;i++){uv[i*2]=p.uv[i*2]/65535;uv[i*2+1]=1-p.uv[i*2+1]/65535;lay[i*3]=p.layer;lay[i*3+1]=p.ao[i]/255;for(let a=0;a<3;a++)nn[i*3+a]=p.nor[i*3+a]/127}g.setAttribute('position',new T.BufferAttribute(p.pos,3));g.setAttribute('normal',new T.BufferAttribute(nn,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('lay',new T.BufferAttribute(lay,3));g.setIndex(new T.BufferAttribute(new Uint16Array(p.f),1));g.computeBoundingSphere();return g}
export function kitMat(inst){return patch(new T.MeshStandardMaterial(),{key:'kit'+(inst?1:0),vpars:`attribute vec3 lay;varying vec3 vL;varying vec2 vT;${inst?'attribute vec4 itint;varying vec4 vI;':''}`,vert:`vL=lay;vT=uv;${inst?'vI=itint;':''}`,fpars:`uniform sampler2DArray manC,manN,envC;varying vec3 vL;varying vec2 vT;${inst?'varying vec4 vI;':''}vec2 gN;float gR,gA,gM;`,surf:`float ly=floor(vL.x+.5);vec4 c=texture(manC,vec3(vT,ly));vec4 n=texture(manN,vec3(vT,ly));vec3 col=c.rgb;bool st=vT.y>.25&&vT.y<.5;gM=st?.8:0.;gR=st?.42:(vT.y<.25?.5:(vT.y>.75&&vT.x<.25?.62:.9));float m=smoothstep(.62,.86,c.a);col=mix(col,texture(envC,vec3(vT*5.,1.)).rgb,m*.85);gM*=1.-m;gR=mix(gR,.7,m);gN=(n.xy*2.-1.)*.9;gA=vL.y*n.z;diffuseColor.rgb=col;`,rough:'gR',metal:'gM',norm:'normal=bump(normal,-vViewPosition,vT,gN);',ao:'gA'})}
