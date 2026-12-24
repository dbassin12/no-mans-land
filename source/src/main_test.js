import * as T from 'three';
import * as F from './field.js';
import * as W from './world.js';
import * as G from './gfx.js';
import * as K from './crowd.js';
import {Post,fx} from './post.js';
import * as WR from './wire.js';
import * as PR from './props.js';
import * as X from './parts.js';
import * as RD from './ragdoll.js';
import * as HD from './hands.js';
const U=G.U;
async function boot(){const cv=document.createElement('canvas');document.body.appendChild(cv);document.body.style.cssText='margin:0;background:#000';const R=new T.WebGLRenderer({canvas:cv,antialias:false,powerPreference:'high-performance',stencil:false,preserveDrawingBuffer:true});R.autoClear=true;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.outputColorSpace=T.LinearSRGBColorSpace;R.setPixelRatio(1);R.setSize(innerWidth,innerHeight);
 const t0=performance.now();F.build();const env=['soil','mud','chalk','grass','wall','planks','iron','sack'];const big=async n=>{const i=await G.img('tex/'+n+'.webp');if(i.width==1024)return i;return await createImageBitmap(i,{resizeWidth:1024,resizeHeight:1024,premultiplyAlpha:'none',colorSpaceConversion:'none'})};
 const [ec,en]=[await Promise.all(env.map(big)),await Promise.all(env.map(n=>big(n+'_n')))];U.envC.value=G.texArray(R,ec,true);U.envN.value=G.texArray(R,en,false);
 const sl=['brit_body','ger_body','kit','h_wilf','h_sgt','h_off','h_a','h_b','h_c','h_d','h_ger1','h_ger2'];U.manC.value=G.texArray(R,await Promise.all(sl.map(n=>G.img('tex/s_'+n+'.webp'))),true);U.manN.value=G.texArray(R,await Promise.all(sl.map(n=>G.img('tex/s_'+n+'_n.webp'))),false);
 const [bin,js]=await Promise.all([fetch('data/soldier.bin').then(r=>r.arrayBuffer()),fetch('data/soldier.json').then(r=>r.json())]);
 const S=new T.Scene();S.add(G.skyMesh());S.add(W.ground());const bm=G.builtMat(false),im=G.builtMat(true);
 for(const k of ['B','G']){const t=W.trench(k);const g=t.bl.geo(),m=new T.Mesh(g,bm);m.castShadow=m.receiveShadow=true;S.add(m);S.add(W.bags(t.bagI,im));console.log(k,'tris',g.index.count/3,'bags',t.bagI.length)}
 S.userData.im=im;await PR.load(['street_rat','stick_grenade','dead_tree_trunk','tree_stump_01','tree_stump_02','wooden_crate_01','wooden_crate_02','ammo_box','can_rusted','wooden_bucket_01','rusted_spade_01','Lantern_01','pot_enamel_01','dry_branches_medium_01']);PR.place(S,W.Bld,bm);const wi=WR.build(S,W.Bld,bm);console.log('wire',wi.n);
 K.init(bin,js);K.build(S);
 RD.init();RD.rifles(S,K.kitMat(true),K.kitGeo('rifle0'));
 const sun=new T.DirectionalLight(0xffffff,5.2);sun.color.copy(U.uSunCol.value);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);const sc=sun.shadow.camera;sc.left=-26;sc.right=26;sc.top=26;sc.bottom=-26;sc.near=1;sc.far=140;sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;S.add(sun,sun.target);
 // sky light
 const es=new T.Scene();es.add(G.skyMesh());const pm=new T.PMREMGenerator(R);S.environment=pm.fromScene(es,0,.1,100).texture;S.environmentIntensity=1.0;
 const cam=new T.PerspectiveCamera(62,innerWidth/innerHeight,.05,1600);S.add(cam);await HD.load();const arms=new HD.Arms(cam);const post=new Post(R,{msaa:4,phalf:true});post.size(innerWidth,innerHeight);const pt=new T.Texture(await G.img('tex/puff.webp'));pt.premultiplyAlpha=false;pt.flipY=false;pt.generateMipmaps=true;pt.minFilter=T.LinearMipmapLinearFilter;pt.needsUpdate=true;X.init(post.pscene,pt);X.bind(post.main.depthTexture,post.part.width,post.part.height,.05,1600);
 window.NML={T,F,W,G,K,WR,PR,X,RD,HD,arms,U,S,cam,sun,post,R,fx,async shot(x,y,z,yaw,pitch=0,t=0){cam.position.set(x,y,z);cam.rotation.set(pitch,yaw,0,'YXZ');cam.updateMatrixWorld();U.uTime.value=t;const f=new T.Vector3(0,0,-12).applyEuler(new T.Euler(0,yaw,0)).add(cam.position);sun.target.position.copy(f);sun.position.copy(f).addScaledVector(U.uSunDir.value,70);W.lod(cam.position);WR.near(cam.position);PR.near(cam.position);wi.mat.uniforms.res.value.set(post.w,post.h);X.update(1e-5,cam);K.update(cam);RD.upRifles(1e-5);post.render(S,cam);return JSON.stringify(R.info.render)}};
 console.log('ready',Math.round(performance.now()-t0));window.READY=1}
boot().catch(e=>{console.error(e.stack||e);window.READY=-1});
