// shared uniforms, sky, fog, texture arrays and surface materials
import * as T from 'three';
export const U={uTime:{value:0},uSunDir:{value:new T.Vector3(.35,.36,-.86).normalize()},uSunCol:{value:new T.Color(1,.80,.55)},uZen:{value:new T.Color(.20,.30,.46)},uHor:{value:new T.Color(.78,.72,.62)},uGnd:{value:new T.Color(.20,.17,.13)},uFogD:{value:.0045},uFogK:{value:.055},uGlow:{value:1},uSmoke:{value:0},uWet:{value:.35},envC:{value:null},envN:{value:null},manC:{value:null},manN:{value:null},boneT:{value:null},dynT:{value:null}};
export const SKY=`uniform vec3 uSunDir,uSunCol,uZen,uHor,uGnd;uniform float uGlow,uSmoke,uTime;
vec3 skyCol(vec3 d){float h=clamp(d.y,0.,1.);vec3 c=mix(uHor,uZen,1.-pow(1.-h,3.2));float s=max(dot(d,uSunDir),0.);c+=uSunCol*uGlow*(pow(s,5.)*.34+pow(s,28.)*.55+pow(s,240.)*1.6)*(1.-uSmoke*.45);return c;}
`;
export const FOG=`uniform float uFogD,uFogK;
vec3 haze(vec3 col,vec3 w,vec3 cam){vec3 v=w-cam;float d=length(v);vec3 r=v/max(d,1e-4);float dy=v.y*uFogK;float k=abs(dy)>.001?(1.-exp(-dy))/dy:1.;float a=1.-exp(-d*uFogD*k*exp(-max(cam.y,0.)*uFogK));vec3 f=skyCol(normalize(vec3(r.x,max(r.y,0.)*.35+.02,r.z)));return mix(col,f,clamp(a,0.,1.));}
`;
export const COT=`vec3 bump(vec3 N,vec3 P,vec2 uv,vec2 m){vec3 q0=dFdx(P),q1=dFdy(P);vec2 s0=dFdx(uv),s1=dFdy(uv);vec3 a=cross(q1,N),b=cross(N,q0);vec3 t=a*s0.x+b*s1.x,bt=a*s0.y+b*s1.y;float d=max(dot(t,t),dot(bt,bt));float s=d==0.?0.:inversesqrt(d);return normalize(t*(m.x*s)+bt*(m.y*s)+N*sqrt(max(0.05,1.-dot(m,m))));}
`;
// adds world position, sun-tinted haze and optional custom surface code to a standard material
export function patch(m,o={}){
 m.fog=false;m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,o.uniforms||{});
  s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\nvarying vec3 vW;\n${o.vpars||''}`).replace('#include <project_vertex>',`${o.vert||''}\n#include <project_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvW=(modelMatrix*q).xyz;}`);
  if(o.normalv)s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>',o.normalv);
  if(o.beginv)s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',o.beginv);
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nprecision highp sampler2DArray;\nvarying vec3 vW;\n${SKY}${FOG}${COT}${o.fpars||''}`).replace('#include <fog_fragment>','gl_FragColor.rgb=haze(gl_FragColor.rgb,vW,cameraPosition);');
  if(o.surf)s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',o.surf);
  if(o.rough)s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`float roughnessFactor=${o.rough};`);
  if(o.metal)s.fragmentShader=s.fragmentShader.replace('#include <metalnessmap_fragment>',`float metalnessFactor=${o.metal};`);
  if(o.norm)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',o.norm);
  if(o.ao)s.fragmentShader=s.fragmentShader.replace('#include <aomap_fragment>',`{float ambientOcclusion=${o.ao};reflectedLight.indirectDiffuse*=ambientOcclusion;reflectedLight.indirectSpecular*=ambientOcclusion*ambientOcclusion;reflectedLight.directDiffuse*=mix(.55,1.,ambientOcclusion);${o.spec||''}}`);
  if(o.end)s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`#include <opaque_fragment>\n${o.end}`);
 };m.customProgramCacheKey=()=>o.key||m.uuid;return m}
export async function img(url){const r=await fetch(url);if(!r.ok)throw new Error(url+' '+r.status);const b=await r.blob();try{return await createImageBitmap(b,{premultiplyAlpha:'none',colorSpaceConversion:'none'})}catch(e){return await createImageBitmap(b)}}
// uploads images straight into a texture array so alpha can carry height or mud without damage
export function texArray(R,imgs,srgb){const gl=R.getContext(),w=imgs[0].width,h=imgs[0].height,n=imgs.length,t=gl.createTexture(),A=gl.TEXTURE_2D_ARRAY;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(A,t);gl.texStorage3D(A,Math.floor(Math.log2(w))+1,srgb?gl.SRGB8_ALPHA8:gl.RGBA8,w,h,n);
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
 imgs.forEach((im,i)=>gl.texSubImage3D(A,0,0,0,i,w,h,1,gl.RGBA,gl.UNSIGNED_BYTE,im));gl.generateMipmap(A);gl.texParameteri(A,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(A,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(A,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(A,gl.TEXTURE_WRAP_T,gl.REPEAT);
 const e=gl.getExtension('EXT_texture_filter_anisotropic');if(e)gl.texParameterf(A,e.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(e.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
 const x=new T.DataArrayTexture(null,w,h,n);const p=R.properties.get(x);p.__webglTexture=t;p.__webglInit=true;R.resetState();return x}
export const L={soil:0,mud:1,chalk:2,grass:3,wall:4,planks:5,iron:6,sack:7,bark:8};
// ground: four surfaces blended by height
export function groundMat(){return patch(new T.MeshStandardMaterial({vertexColors:false}),{key:'ground',vpars:'attribute vec4 splat;attribute vec2 ah;varying vec4 vS;varying vec2 vA;',vert:'vS=splat;vA=ah;',
 fpars:'uniform sampler2DArray envC,envN;uniform float uWet;varying vec4 vS;varying vec2 vA;vec2 gN;float gR,gA,gW;',
 surf:`if(vA.y<.16)discard;vec2 uv=vW.xz*.40;vec2 u2=mat2(.8,-.6,.6,.8)*vW.xz*.093;vec2 gx=dFdx(uv),gy=dFdy(uv);vec4 w=max(vS,0.);w/=w.x+w.y+w.z+w.w+1e-4;vec4 a=vec4(0),b=a,c=a,d=a;
 if(w.x>.01)a=textureGrad(envC,vec3(uv,0.),gx,gy);if(w.y>.01)b=textureGrad(envC,vec3(uv*.9,1.),gx*.9,gy*.9);if(w.z>.01)c=textureGrad(envC,vec3(uv*1.1,2.),gx*1.1,gy*1.1);if(w.w>.01)d=textureGrad(envC,vec3(uv*.8,3.),gx*.8,gy*.8);
 vec4 h=vec4(a.a,b.a,c.a,d.a)*.55+w*1.25;h*=step(.01,w);float mx=max(max(h.x,h.y),max(h.z,h.w))-.22;vec4 k=max(h-mx,0.);k/=k.x+k.y+k.z+k.w;
 vec4 n=vec4(0);if(k.x>.01)n+=k.x*textureGrad(envN,vec3(uv,0.),gx,gy);if(k.y>.01)n+=k.y*textureGrad(envN,vec3(uv*.9,1.),gx*.9,gy*.9);if(k.z>.01)n+=k.z*textureGrad(envN,vec3(uv*1.1,2.),gx*1.1,gy*1.1);if(k.w>.01)n+=k.w*textureGrad(envN,vec3(uv*.8,3.),gx*.8,gy*.8);
 c.rgb=mix(vec3(dot(c.rgb,vec3(.33))),c.rgb,.4);vec3 col=a.rgb*k.x+b.rgb*k.y+c.rgb*k.z+d.rgb*k.w;float mac=texture(envC,vec3(u2,0.)).g/.075;float mac2=texture(envC,vec3(u2*.23,1.)).g/.066;col*=mix(1.,clamp(mac,.45,1.7),.45)*mix(1.,clamp(mac2,.6,1.5),.35);
 float wet=clamp(uWet*1.2-h.x*.0+k.y*.55-(mac-1.)*.35,0.,1.);col*=mix(1.,.62,wet);float dz=distance(vW,cameraPosition);float nr=1.-smoothstep(9.,26.,dz);if(nr>0.){vec2 r=mat2(.8,-.6,.6,.8)*vW.xz*1.73;vec4 c3=texture(envC,vec3(r,4.)),n3=texture(envN,vec3(r,4.));col*=mix(1.,clamp(.45+.55*c3.g/.072,.4,1.75),nr*.9);n.xy+=(n3.xy-.5)*.85*nr;n.w*=mix(1.,.5+.5*n3.w,nr);}wet=clamp(wet*(1.35-1.0*k.x),0.,1.);gN=(n.xy*2.-1.)*1.1;{float l=length(gN);gN*=min(1.,.8/max(l,1e-3));}gR=mix(max(n.z,.82),.30,wet*wet*.8);gW=wet;gA=n.w*vA.x;diffuseColor.rgb=col;`,
 rough:'gR',norm:'normal=bump(normal,-vViewPosition,vW.xz,gN);',ao:'gA',spec:'reflectedLight.directSpecular*=mix(.10,.8,gW*gW);reflectedLight.indirectSpecular*=mix(.3,1.,gW);'})}
// everything built: walls, planks, iron, sandbags, posts. layer per vertex
export function builtMat(inst){return patch(new T.MeshStandardMaterial({side:inst?T.FrontSide:T.DoubleSide}),{key:'built'+(inst?1:0),vpars:`attribute vec3 lay;varying vec3 vL;varying vec2 vT;${inst?'attribute vec4 itint;varying vec4 vI;':''}`,vert:`vL=lay;vT=uv;${inst?'vI=itint;':''}`,
 fpars:`uniform sampler2DArray envC,envN;varying vec3 vL;varying vec2 vT;${inst?'varying vec4 vI;':''}vec2 gN;float gR,gA,gM;`,
 surf:`float ly=floor(vL.x+.5);vec4 c=texture(envC,vec3(vT,ly));vec4 n=texture(envN,vec3(vT,ly));vec3 col=c.rgb;${inst?'col*=vI.rgb;':''}
 if(ly==4.||ly==2.){vec2 q=vT*1.04+vec2(.31,.17);vec4 c2=texture(envC,vec3(q,0.)),n2=texture(envN,vec3(q,0.));float k=texture(envC,vec3(vT*.137+.2,1.)).g/.095;float w=smoothstep(-.14,.14,(c.a-c2.a)*.75+(k-1.)*(ly==2.?1.1:1.5)+(ly==2.?.12:-.05));if(ly==2.)c.rgb=mix(vec3(dot(c.rgb,vec3(.33))),c.rgb,.45)*vec3(.98,.94,.86);col=mix(c2.rgb,c.rgb,w);n=mix(n2,n,w);vec2 r=mat2(.8,-.6,.6,.8)*vT*4.3;vec4 c3=texture(envC,vec3(r,4.)),n3=texture(envN,vec3(r,4.));col*=clamp(.55+.45*c3.g/.072,.45,1.6);n.xy+=(n3.xy-.5)*.75;n.w*=.55+.45*n3.w;n.z=mix(n.z,1.,.4);col*=1.32;}
 else{vec4 n3=texture(envN,vec3(vT*3.7,ly==7.?7.:4.));n.xy+=(n3.xy-.5)*(ly==7.?.0:.22);}
 float g=texture(envC,vec3(vW.xz*.31+vW.y*.27,0.)).g/.075;float mudk=smoothstep(.35,.75,vL.z*1.15+(g-1.)*.38);vec3 mc=texture(envC,vec3(vT*1.3+.3,1.)).rgb*.95;col=mix(col,mc,mudk*.85);col*=mix(.82,1.12,clamp(g*.5,0.,1.));
 gN=(n.xy*2.-1.)*1.05;{float l=length(gN);gN*=min(1.,.78/max(l,1e-3));}bool er=ly==4.||ly==2.;gR=er?mix(max(n.z,.86),.70,mudk*.35):mix(n.z,.60,mudk*.6);if(ly==5.)col*=vec3(.94,.84,.71);if(ly==6.){col*=vec3(1.05,.84,.66);float ru=texture(envC,vec3(vT*4.7,0.)).g/.10;col*=clamp(.45+.6*ru,.35,1.6);}if(ly==5.){float gr=texture(envC,vec3(vT.x*9.,vT.y*1.3,5.)).g/.075;col*=clamp(.5+.5*gr,.4,1.5);}gA=n.w*vL.y;gM=ly==6.?.12*(1.-mudk):0.;diffuseColor.rgb=col;`,
 uvneeded:1,rough:'gR',metal:'gM',norm:'normal=bump(normal,-vViewPosition,vT,gN);',ao:'gA',spec:'if(floor(vL.x+.5)<4.5&&floor(vL.x+.5)!=1.){reflectedLight.directSpecular*=.12;reflectedLight.indirectSpecular*=.35;}'})}
export function skyMesh(){const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,uniforms:U,vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
 fragmentShader:SKY+`varying vec3 d;float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
 void main(){vec3 r=normalize(d);vec3 c=skyCol(r);if(r.y>0.){vec2 p=r.xz/(r.y+.14);float n=ns(p*1.1+uTime*.004)*.5+ns(p*2.7+3.+uTime*.006)*.28+ns(p*6.1)*.14+ns(p*13.)*.08;float k=smoothstep(.50,.80,n)*smoothstep(0.,.22,r.y);float s=max(dot(r,uSunDir),0.);c=mix(c,mix(uHor*1.02,uSunCol*1.25+uHor*.2,pow(s,3.)*.7),k*.62*(1.-uSmoke*.8));}
 else c=mix(c,uGnd,smoothstep(0.,-.25,r.y));float s=dot(r,uSunDir);c+=uSunCol*smoothstep(.99955,.99985,s)*14.*(1.-uSmoke*.93);gl_FragColor=vec4(c,1.);}`});
 const g=new T.Mesh(new T.SphereGeometry(10,48,32),m);g.frustumCulled=false;g.renderOrder=-100;return g}
