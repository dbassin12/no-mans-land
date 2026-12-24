// loads and builds the whole place once, then draws it
import * as T from 'three';
import * as F from './field.js';
import * as W from './world.js';
import * as G3 from './gfx.js';
import * as K from './crowd.js';
import {Post,fx} from './post.js';
import * as WR from './wire.js';
import * as PR from './props.js';
import * as X from './parts.js';
import * as RD from './ragdoll.js';
import * as HD from './hands.js';
import {mgModel} from './war.js';
import {clamp,damp,rng,noise} from './util.js';
const U=G3.U;export const ST={q:null,wi:null,fine:[]};
export const QS={low:{px:.62,msaa:0,sh:1024,shEvery:3,phalf:true,crowd:.5,ao:false},mid:{px:.8,msaa:2,sh:1536,shEvery:2,phalf:true,crowd:.7,ao:true},high:{px:1,msaa:4,sh:2048,shEvery:1,phalf:true,crowd:1,ao:true}};
export async function boot(cv,tick,qual='high'){const N=15;let n=0;const up=async()=>{n++;tick&&tick(n/N);await new Promise(r=>setTimeout(r,0))};
 const R=new T.WebGLRenderer({canvas:cv,antialias:false,powerPreference:'high-performance',stencil:false,preserveDrawingBuffer:!!ST.keep});R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.shadowMap.autoUpdate=false;R.outputColorSpace=T.LinearSRGBColorSpace;R.setPixelRatio(1);ST.R=R;
 F.build();await up();const env=['soil','mud','chalk','grass','wall','planks','iron','sack','bark'];const big=async n=>{const i=await G3.img('tex/'+n+'.webp');if(i.width==1024)return i;return await createImageBitmap(i,{resizeWidth:1024,resizeHeight:1024,premultiplyAlpha:'none',colorSpaceConversion:'none'})};
 const sl=['brit_body','ger_body','kit','h_wilf','h_sgt','h_off','h_a','h_b','h_c','h_d','h_ger1','h_ger2'];
 const P1=Promise.all(env.map(big)),P2=Promise.all(env.map(n=>big(n+'_n'))),P3=Promise.all(sl.map(n=>G3.img('tex/s_'+n+'.webp'))),P4=Promise.all(sl.map(n=>G3.img('tex/s_'+n+'_n.webp'))),P5=Promise.all([fetch('data/soldier.bin').then(r=>r.arrayBuffer()),fetch('data/soldier.json').then(r=>r.json())]),P6=PR.load(['street_rat','stick_grenade','dead_tree_trunk','tree_stump_01','tree_stump_02','wooden_crate_01','wooden_crate_02','ammo_box','can_rusted','wooden_bucket_01','rusted_spade_01','Lantern_01','pot_enamel_01','dry_branches_medium_01','vintage_pocket_watch','pliers']),P7=HD.load(),P8=G3.img('tex/puff.webp');
 U.envC.value=G3.texArray(R,await P1,true);await up();U.envN.value=G3.texArray(R,await P2,false);await up();U.manC.value=G3.texArray(R,await P3,true);await up();U.manN.value=G3.texArray(R,await P4,false);await up();const [bin,js]=await P5;await up();
 const S=new T.Scene();ST.S=S;S.add(G3.skyMesh());S.add(W.ground());await up();const bm=G3.builtMat(false),im=G3.builtMat(true);ST.bm=bm;ST.im=im;
 for(const k of ['B','G']){const t=W.trench(k);S.add(W.cells(t.bl,bm));S.add(W.cells(t.we,bm,14,new T.Group(),false));const fg=W.cells(t.fine,bm);S.add(fg);ST.fine.push(...fg.children);const hm=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:T.DoubleSide});hm.shadowSide=T.DoubleSide;const sm=new T.Mesh(t.sh.geo(),hm);sm.castShadow=true;sm.frustumCulled=false;S.add(sm);S.add(W.bags(t.bagI,im));await up()}
 S.userData.im=im;await P6;await up();PR.place(S,W.Bld,bm);PR.clods(S,im);{const bl=new W.Bld();for(const [x,yaw] of [[27,Math.PI],[-18,Math.PI],[58,Math.PI]])mgModel(bl,x,F.ground(x,F.ZG+1.6)+.34,F.ZG+1.45,yaw);const m=new T.Mesh(bl.geo(),bm);m.castShadow=m.receiveShadow=true;S.add(m)}
 ST.wi=WR.build(S,W.Bld,bm);await up();K.init(bin,js);K.build(S);RD.init();RD.rifles(S,K.kitMat(true),K.kitGeo('rifle0'));await up();
 const sun=new T.DirectionalLight(0xffffff,5.2);sun.castShadow=true;sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;S.add(sun,sun.target);ST.sun=sun;
 ST.pm=new T.PMREMGenerator(R);ST.es=new T.Scene();ST.es.add(G3.skyMesh());light();
 const cam=new T.PerspectiveCamera(62,1,.05,1600);ST.cam=cam;S.add(cam);await P7;ST.arms=new HD.Arms(cam);const lamp=new T.PointLight(0xffb060,0,4,1.6);S.add(lamp);ST.lamp=lamp;
 const pt=new T.Texture(await P8);pt.premultiplyAlpha=false;pt.flipY=false;pt.generateMipmaps=true;pt.minFilter=T.LinearMipmapLinearFilter;pt.needsUpdate=true;ST.pt=pt;ST.lens=lens();quality(qual,true);await up();return ST}
// dirt on the eyes: blots of mud, drawn once
function lens(){const W1=640,H1=360,r=rng(4),im={data:new Uint8Array(W1*H1*4)},M=new Float32Array(W1*H1),K1=new Float32Array(W1*H1);const nz=(x,y)=>noise(x,y);
 for(let i=0;i<78;i++){const a=r()*6.28,d=.30+.75*Math.sqrt(r()),cx=W1/2+Math.cos(a)*d*W1*.52,cy=H1/2+Math.sin(a)*d*H1*.56,R=1.2+Math.pow(r(),5)*30,st=1+r()*1.1,k=.25+r()*.75,s0=r()*90,ca=Math.cos(a),sa=Math.sin(a);const x0=Math.max(0,Math.floor(cx-R*3)),x1=Math.min(W1-1,Math.ceil(cx+R*3)),y0=Math.max(0,Math.floor(cy-R*3)),y1=Math.min(H1-1,Math.ceil(cy+R*3));for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const dx=x-cx,dy=y-cy,u=(dx*ca+dy*sa)/st,v=-dx*sa+dy*ca,an=Math.atan2(v,u),q=Math.sqrt(u*u+v*v)/R;const e=.62+.55*nz(s0+Math.cos(an)*1.6+4,s0+Math.sin(an)*1.6+4)+.45*(nz(s0+Math.cos(an)*5,s0*2+Math.sin(an)*5)-.4)+(nz(x*.35+s0,y*.35)-.5)*.22;const t=clamp((e-q)*2.6)*k;const i1=y*W1+x;if(t>M[i1]){M[i1]=t;K1[i1]=k}}}
 for(let i=0;i<W1*H1;i++){const m=M[i],x=i%W1,y=(i/W1)|0;im.data[i*4]=m>0?100+155*(1-K1[i]*.9):0;im.data[i*4+1]=255*clamp(.5+(nz(x*.018,y*.018)-.5)*1.1+(nz(x*.06+9,y*.06)-.5)*.55+(nz(x*.2+3,y*.2)-.5)*.2);im.data[i*4+3]=Math.min(255,m*430)}const t=new T.DataTexture(im.data,W1,H1,T.RGBAFormat,T.UnsignedByteType);t.minFilter=t.magFilter=T.LinearFilter;t.colorSpace=T.NoColorSpace;t.needsUpdate=true;return t}
export function light(k){// the hour of the day
 const s=ST.sun;if(k=='dusk'){U.uSunDir.value.set(-.86,.115,-.36).normalize();U.uSunCol.value.setRGB(1,.52,.25);U.uZen.value.setRGB(.10,.13,.23);U.uHor.value.setRGB(.52,.40,.33);U.uGnd.value.setRGB(.10,.08,.07);U.uGlow.value=.85;s.intensity=5.2}
 else if(k=='dawn'){U.uSunDir.value.set(.52,.44,-.80).normalize();U.uSunCol.value.setRGB(1,.77,.53);U.uZen.value.setRGB(.17,.25,.40);U.uHor.value.setRGB(.72,.66,.60);U.uGnd.value.setRGB(.17,.15,.12);U.uGlow.value=.9;s.intensity=4.6}
 else{U.uSunDir.value.set(.35,.36,-.86).normalize();U.uSunCol.value.setRGB(1,.80,.55);U.uZen.value.setRGB(.20,.30,.46);U.uHor.value.setRGB(.78,.72,.62);U.uGnd.value.setRGB(.20,.17,.13);U.uGlow.value=1;s.intensity=5.2}
 s.color.copy(U.uSunCol.value);const old=ST.env;ST.env=ST.pm.fromScene(ST.es,0,.1,100);ST.S.environment=ST.env.texture;ST.S.environmentIntensity=k=='dawn'?1.62:k=="dusk"?1.4:1.15;if(old)old.dispose();ST.cam&&(ST.shN=0)}
export function quality(name,force){if(ST.q==name&&!force)return;ST.q=name;const q=QS[name];ST.Q=q;const s=ST.sun.shadow;s.mapSize.set(q.sh,q.sh);if(s.map){s.map.dispose();s.map=null}const c=s.camera;c.left=-26;c.right=26;c.top=26;c.bottom=-26;c.near=1;c.far=140;c.updateProjectionMatrix();const scn=ST.post?ST.post.pscene:null;if(ST.post)ST.post.dispose();const p=new Post(ST.R,{msaa:q.msaa,phalf:q.phalf});p.lens=ST.lens;ST.post=p;if(scn)p.pscene=scn;else X.init(p.pscene,ST.pt);resize()}
export function resize(){const w=ST.w||innerWidth,h=ST.h||innerHeight,mx=ST.Q.px*Math.min(devicePixelRatio||1,1.5);let k=Math.min(mx,1920*ST.Q.px/w,1.5);k=Math.max(k,.35);const W0=Math.round(w*k),H0=Math.round(h*k);ST.R.setSize(W0,H0,false);ST.post.scale=1;ST.post.size(W0,H0);X.bind(ST.post.main.depthTexture,ST.post.part.width,ST.post.part.height,.05,1600);ST.cam.aspect=w/h;ST.cam.updateProjectionMatrix()}
let n=0;const f=new T.Vector3(),sn=new T.Vector3(),q=new T.Quaternion(),up=new T.Vector3(0,1,0);ST.shN=0;
export function draw(t){const {R,S,cam,sun,post,wi,Q}=ST;U.uTime.value=t;W.lod(cam.position);W.bagLod(cam.position);for(const m of ST.fine){const s=m.geometry.boundingSphere,d=Math.hypot(s.center.x-cam.position.x,s.center.z-cam.position.z)-s.radius;m.visible=d<34;m.castShadow=d<8}WR.near(cam.position);PR.near(cam.position);PR.nearClods(cam.position,Q.crowd);wi.mat.uniforms.res.value.set(post.w,post.h);K.update(cam,Q.crowd);
 // the shadow box follows, snapped to its own grid so edges don't crawl
 if(n++%Q.shEvery==0){f.set(0,0,-13).applyQuaternion(cam.quaternion);f.y=0;f.normalize().multiplyScalar(13).add(cam.position);const tx=52/Q.sh;const d=U.uSunDir.value,rx=new T.Vector3().crossVectors(up,d).normalize(),uy=new T.Vector3().crossVectors(d,rx);const a=f.dot(rx),b=f.dot(uy);f.addScaledVector(rx,Math.round(a/tx)*tx-a).addScaledVector(uy,Math.round(b/tx)*tx-b);sun.target.position.copy(f);sun.position.copy(f).addScaledVector(d,70);sun.target.updateMatrixWorld();sun.updateMatrixWorld();R.shadowMap.needsUpdate=true}
 post.render(S,cam)}
export {F,W,U,K,WR,PR,X,RD,HD,fx,T};
