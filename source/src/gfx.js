// shared uniforms, sky, fog, texture arrays and surface materials
import * as T from 'three';
import { rng } from './util.js';
export const U = {
  uTime: { value: 0 },
  uSunDir: { value: new T.Vector3(0.35, 0.36, -0.86).normalize() },
  uSunCol: { value: new T.Color(1, 0.8, 0.55) },
  uZen: { value: new T.Color(0.2, 0.3, 0.46) },
  uHor: { value: new T.Color(0.78, 0.72, 0.62) },
  uGnd: { value: new T.Color(0.2, 0.17, 0.13) },
  uFogD: { value: 0.0045 },
  uFogK: { value: 0.055 },
  uGlow: { value: 1 },
  uSmoke: { value: 0 },
  uMap: { value: null }, // the drifting smoke map
  uBank: { value: new T.Vector4(0, 1, 0, 0) }, // banks of smoke: how thick, how high, how far the wind has carried them (x, z)
  uDirt: { value: new T.Color(0.27, 0.235, 0.195) }, // smoke the sun does not reach
  uPh: { value: new T.Vector3(0.07, 0.42, 0.9) }, // sunlight the smoke sends to the eye: from the side, towards the sun, close to the sun
  uFlare: { value: new T.Vector4(0, 0, 0, 0) }, // a burst inside the smoke: where, and how bright
  uCols: { value: 0 }, // smoke columns on the skyline
  uFire: { value: 0 }, // and the fires under them
  uWet: { value: 0.35 },
  envC: { value: null },
  envN: { value: null },
  manC: { value: null },
  manN: { value: null },
  boneT: { value: null },
  dynT: { value: null },
};
export const SKY = `uniform vec3 uSunDir,uSunCol,uZen,uHor,uGnd;uniform float uGlow,uSmoke,uTime;
vec3 skyCol(vec3 d){float h=clamp(d.y,0.,1.);vec3 c=mix(uHor,uZen,1.-pow(1.-h,3.));float s=max(dot(d,uSunDir),0.);c+=uSunCol*uGlow*(pow(s,5.)*.30+pow(s,28.)*.55+pow(s,240.)*1.6)*(1.-uSmoke*.45);return c;}
`;
// smoke, dust and mist in four slices along the line of sight, about 9, 27, 64 and 150 metres out. every slice looks at the same
// drifting map, so the ground, the men and the sky behind them all stand in the same smoke, and it opens and closes as the wind
// carries it and as you walk through it. rgb: the light it sends to the eye. a: how much of what is behind still shows
export const FOG = `uniform float uFogD,uFogK;uniform vec4 uBank,uFlare;uniform vec3 uDirt,uPh;uniform sampler2D uMap;
vec4 airTo(vec3 cam,vec3 r,float d){float g=max(dot(r,uSunDir),0.),l=max(length(r.xz),.05),g4=g*g;g4*=g4;float g8=g4*g4;vec2 h=r.xz/l,s=normalize(uSunDir.xz);vec3 sun=uSunCol*uGlow*(uPh.x+uPh.y*g4+uPh.z*g8*g8*g8);
 vec4 cv=clamp((vec4(d)-vec4(4.,15.,42.,95.))/vec4(11.,27.,53.,130.),0.,1.),K=vec4(9.,27.,64.,150.),y=max(K*r.y/l+1.6,0.),q=K+y*1.5,X=cam.x+h.x*q-uBank.z,Z=cam.z+h.y*q-uBank.w,m=vec4(.00833,.00667,.00526,.00385);
 vec4 u=(X*s.x+Z*s.y)*m+vec4(0.,.31,.62,.93),w=(Z*s.x-X*s.y)*m+vec4(0.,.17,.34,.51),even=uFogD*vec4(3.9,16.2,53.,286.)*cv*exp(-y*uFogK),bank=uBank.x*vec4(.08,.76,1.9,2.86)*cv,hi=uBank.y*vec4(5.,8.,11.,15.),dk=vec4(1.1,1.05,.95,.85);
 vec3 c=vec3(0.);float t=1.;for(int i=0;i<4;i++){if(cv[i]<=0.)break;vec4 n=textureLod(uMap,vec2(u[i],w[i]),0.);float a=1.-exp(-even[i]-bank[i]*smoothstep(.42,.86,n.r)*exp(-y[i]/(hi[i]*(.35+1.3*n.a))));c+=t*a*(uDirt*dk[i]*(.55+.65*n.b)+sun*(.12+.70*n.g+.18*n.b));t*=1.-a;}
 if(uFlare.w>0.){vec3 f=uFlare.xyz-cam;float k=dot(f,r);if(k>0.)c+=vec3(1.,.70,.38)*uFlare.w*(1.-.7*t)*smoothstep(k*.5,k,d)/(1.+(dot(f,f)-k*k)*.018);}
 return vec4(c,t);}
vec3 haze(vec3 col,vec3 w,vec3 cam){vec3 v=w-cam;float d=length(v);if(d<4.&&uFlare.w<=0.)return col;vec4 a=airTo(cam,v/max(d,1e-4),d);return col*a.a+a.rgb;}
`;
export const COT = `vec3 bump(vec3 N,vec3 P,vec2 uv,vec2 m){vec3 q0=dFdx(P),q1=dFdy(P);vec2 s0=dFdx(uv),s1=dFdy(uv);vec3 a=cross(q1,N),b=cross(N,q0);vec3 t=a*s0.x+b*s1.x,bt=a*s0.y+b*s1.y;float d=max(dot(t,t),dot(bt,bt));float s=d==0.?0.:inversesqrt(d);return normalize(t*(m.x*s)+bt*(m.y*s)+N*sqrt(max(0.05,1.-dot(m,m))));}
`;
// adds world position, sun-tinted haze and optional custom surface code to a standard material
export function patch(m, o = {}) {
  m.fog = false;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, o.uniforms || {});
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vW;\n${o.vpars || ''}`)
      .replace(
        '#include <project_vertex>',
        `${o.vert || ''}\n#include <project_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvW=(modelMatrix*q).xyz;}`,
      );
    if (o.normalv) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', o.normalv);
    if (o.beginv) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', o.beginv);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nprecision highp sampler2DArray;\nvarying vec3 vW;\n${SKY}${FOG}${COT}${o.fpars || ''}`)
      .replace('#include <fog_fragment>', 'gl_FragColor.rgb=haze(gl_FragColor.rgb,vW,cameraPosition);');
    if (o.surf) s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', o.surf);
    if (o.rough) s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', `float roughnessFactor=${o.rough};`);
    if (o.metal) s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', `float metalnessFactor=${o.metal};`);
    if (o.norm) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', o.norm);
    if (o.ao)
      s.fragmentShader = s.fragmentShader.replace(
        '#include <aomap_fragment>',
        `{float ambientOcclusion=${o.ao};reflectedLight.indirectDiffuse*=ambientOcclusion;reflectedLight.indirectSpecular*=ambientOcclusion*ambientOcclusion;reflectedLight.directDiffuse*=mix(.55,1.,ambientOcclusion);${o.spec || ''}}`,
      );
    if (o.end) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>\n${o.end}`);
  };
  m.customProgramCacheKey = () => o.key || m.uuid;
  return m;
}
const bmp = async b => {
  try {
    return await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  } catch (e) {
    return await createImageBitmap(b);
  }
};
// a picture file. tools_alpha.py puts the fourth channel (height, shade or mud) behind it as a second, grey picture: im.A
export async function img(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url + ' ' + r.status);
  const b = await r.blob(),
    n = 8 + new DataView(await b.slice(4, 8).arrayBuffer()).getUint32(0, true);
  if (!(b.size > n + 20)) return await bmp(b);
  const [im, a] = await Promise.all([bmp(b.slice(0, n, 'image/webp')), bmp(b.slice(n, b.size, 'image/webp'))]);
  im.A = a;
  return im;
}
// model and movement files. build.mjs puts a squeezed copy (.z) beside each one, a third to a half smaller
export async function bytes(url) {
  if (typeof DecompressionStream != 'undefined')
    try {
      const r = await fetch(url + '.z');
      if (r.ok && !/html/.test(r.headers.get('content-type'))) {
        const b = await r.arrayBuffer(),
          h = new Uint8Array(b, 0, 2);
        return h[0] == 31 && h[1] == 139 ? await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b;
      }
    } catch (e) {}
  return await (await fetch(url)).arrayBuffer();
}
// draws the grey picture into the alpha of layer i and leaves the colours alone
let mkA;
function putA(gl, t, i, w, h, im) {
  if (!mkA) {
    const p = gl.createProgram();
    for (const [k, c] of [
      [gl.VERTEX_SHADER, 'void main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0.,1.);}'],
      [gl.FRAGMENT_SHADER, 'precision highp float;uniform sampler2D t;uniform vec2 s;out vec4 o;void main(){o=vec4(0.,0.,0.,texture(t,gl_FragCoord.xy/s).r);}'],
    ]) {
      const q = gl.createShader(k);
      gl.shaderSource(q, '#version 300 es\n' + c);
      gl.compileShader(q);
      gl.attachShader(p, q);
    }
    gl.linkProgram(p);
    mkA = { p, s: gl.getUniformLocation(p, 's'), f: gl.createFramebuffer(), v: gl.createVertexArray() };
  }
  const q = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, q);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, mkA.f);
  gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, t, 0, i);
  gl.viewport(0, 0, w, h);
  for (const k of [gl.BLEND, gl.DEPTH_TEST, gl.SCISSOR_TEST, gl.STENCIL_TEST, gl.CULL_FACE]) gl.disable(k);
  gl.colorMask(false, false, false, true);
  gl.useProgram(mkA.p);
  gl.uniform2f(mkA.s, w, h);
  gl.bindVertexArray(mkA.v);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.colorMask(true, true, true, true);
  gl.bindVertexArray(null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteTexture(q);
}
// uploads images straight into a texture array so alpha can carry height or mud without damage
export function texArray(R, imgs, srgb) {
  const gl = R.getContext(),
    w = imgs[0].width,
    h = imgs[0].height,
    n = imgs.length,
    t = gl.createTexture(),
    A = gl.TEXTURE_2D_ARRAY;
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(A, t);
  gl.texStorage3D(A, Math.floor(Math.log2(w)) + 1, srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, w, h, n);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  imgs.forEach((im, i) => gl.texSubImage3D(A, 0, 0, 0, i, w, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, im));
  imgs.forEach((im, i) => im.A && putA(gl, t, i, w, h, im.A));
  for (const im of imgs) for (const q of [im.A, im]) q && q.close && q.close();
  gl.bindTexture(A, t);
  gl.generateMipmap(A);
  gl.texParameteri(A, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(A, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(A, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(A, gl.TEXTURE_WRAP_T, gl.REPEAT);
  const x = new T.DataArrayTexture(null, w, h, n);
  const p = R.properties.get(x);
  p.__webglTexture = t;
  p.__webglInit = true;
  R.resetState();
  sharp(R, x, 8);
  return x;
}
// how sharp surfaces stay when seen at a flat angle: costs a weak computer dear, a strong one nothing
export function sharp(R, x, k) {
  const gl = R.getContext(),
    e = gl.getExtension('EXT_texture_filter_anisotropic');
  if (!e) return;
  R.state.activeTexture(gl.TEXTURE0);
  R.state.bindTexture(gl.TEXTURE_2D_ARRAY, R.properties.get(x).__webglTexture);
  gl.texParameterf(gl.TEXTURE_2D_ARRAY, e.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(k, gl.getParameter(e.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
}
export const L = { soil: 0, mud: 1, chalk: 2, grass: 3, wall: 4, planks: 5, iron: 6, sack: 7, bark: 8 };
// earth takes its picture from the side it faces, so a steep or rounded face is never pulled into streaks.
// k: 0 seen along x, 1 from above, 2 along z. x and y are the screen steps, worked out before any choice is made
export const SIDE = `struct Sd{vec2 u,x,y;};
Sd sd_(int k,vec3 p,vec3 x,vec3 y){Sd s;if(k==0){s.u=p.zy;s.x=x.zy;s.y=y.zy;}else if(k==1){s.u=p.xz;s.x=x.xz;s.y=y.xz;}else{s.u=p.xy;s.x=x.xy;s.y=y.xy;}return s;}
int maj(vec3 a){return a.x>a.y?(a.x>a.z?0:2):(a.y>a.z?1:2);}
vec3 bumpg(vec3 N,vec3 P,vec2 s0,vec2 s1,vec2 m){vec3 q0=dFdx(P),q1=dFdy(P);vec3 a=cross(q1,N),b=cross(N,q0);vec3 t=a*s0.x+b*s1.x,bt=a*s0.y+b*s1.y;float d=max(dot(t,t),dot(bt,bt));float s=d==0.?0.:inversesqrt(d);return normalize(t*(m.x*s)+bt*(m.y*s)+N*sqrt(max(0.05,1.-dot(m,m))));}
`;
// ground: four surfaces blended by height, seen from above on the flat and from the side where it is steep
export function groundMat() {
  return patch(new T.MeshStandardMaterial({ vertexColors: false }), {
    key: 'ground',
    vpars: 'attribute vec4 splat;attribute vec2 ah;varying vec4 vS;varying vec2 vA;varying vec3 vNw;',
    vert: 'vS=splat;vA=ah;vNw=normal;',
    fpars: `uniform sampler2DArray envC,envN;uniform float uWet;varying vec4 vS;varying vec2 vA;varying vec3 vNw;vec2 gN,gN2,gX,gY;float gR,gA,gW,gS;${SIDE}
void gs(vec2 p,vec2 x,vec2 y,vec4 w,float nr,out vec3 col,out vec4 n,out vec4 k){vec2 uv=p*.40,gx=x*.40,gy=y*.40;vec4 a=vec4(0),b=a,c=a,d=a;
 if(w.x>.01)a=textureGrad(envC,vec3(uv,0.),gx,gy);if(w.y>.01)b=textureGrad(envC,vec3(uv*.9,1.),gx*.9,gy*.9);if(w.z>.01)c=textureGrad(envC,vec3(uv*1.1,2.),gx*1.1,gy*1.1);if(w.w>.01)d=textureGrad(envC,vec3(uv*.8,3.),gx*.8,gy*.8);
 vec4 h=vec4(a.a,b.a,c.a,d.a)*.55+w*1.25;h*=step(.01,w);float mx=max(max(h.x,h.y),max(h.z,h.w))-.22;k=max(h-mx,0.);k/=k.x+k.y+k.z+k.w;
 n=vec4(0);if(k.x>.01)n+=k.x*textureGrad(envN,vec3(uv,0.),gx,gy);if(k.y>.01)n+=k.y*textureGrad(envN,vec3(uv*.9,1.),gx*.9,gy*.9);if(k.z>.01)n+=k.z*textureGrad(envN,vec3(uv*1.1,2.),gx*1.1,gy*1.1);if(k.w>.01)n+=k.w*textureGrad(envN,vec3(uv*.8,3.),gx*.8,gy*.8);
 c.rgb=mix(vec3(dot(c.rgb,vec3(.33))),c.rgb,.5)*vec3(1.36,1.23,1.02);col=a.rgb*k.x+b.rgb*k.y+c.rgb*k.z+d.rgb*k.w;
 if(nr>0.){mat2 R=mat2(.8,-.6,.6,.8);vec2 r=R*p*1.73,rx=R*x*1.73,ry=R*y*1.73;vec4 c3=textureGrad(envC,vec3(r,4.),rx,ry),n3=textureGrad(envN,vec3(r,4.),rx,ry);col*=mix(1.,clamp(.45+.55*c3.g/.072,.4,1.75),nr*.9);n.xy+=(n3.xy-.5)*.85*nr;n.w*=mix(1.,.5+.5*n3.w,nr);}}
vec2 lim(vec2 g){float l=length(g);return g*min(1.,.8/max(l,1e-3));}`,
    surf: `if(vA.y<.16)discard;vec3 dX=dFdx(vW),dY=dFdy(vW);vec2 u2=mat2(.8,-.6,.6,.8)*vW.xz*.093;vec4 w=max(vS,0.);w/=w.x+w.y+w.z+w.w+1e-4;
 float mac=texture(envC,vec3(u2,0.)).g/.075;float mac2=texture(envC,vec3(u2*.23,1.)).g/.066;float dz=distance(vW,cameraPosition);float nr=1.-smoothstep(9.,26.,dz);
 vec3 gn=normalize(vNw),col;vec4 n,k;gs(vW.xz,dX.xz,dY.xz,w,nr,col,n,k);gN=lim((n.xy*2.-1.)*1.1);gS=1.-smoothstep(.62,.82,gn.y);
 if(gS>.01){Sd q=sd_(abs(gn.x)+(mac-1.)*.16>abs(gn.z)?0:2,vW,dX,dY);gX=q.x;gY=q.y;vec3 c2;vec4 m2,k2;gs(q.u,q.x,q.y,w,nr,c2,m2,k2);gN2=lim((m2.xy*2.-1.)*1.1);col=mix(col,c2,gS);k=mix(k,k2,gS);n.zw=mix(n.zw,m2.zw,gS);}
 col*=mix(1.,clamp(mac,.45,1.7),.45)*mix(1.,clamp(mac2,.6,1.5),.35);
 float wet=clamp(uWet*1.2+k.y*.55-(mac-1.)*.35,0.,1.);col*=mix(1.,.62,wet);wet=clamp(wet*(1.35-1.0*k.x-1.1*k.w-.95*k.z),0.,1.);gR=mix(max(n.z,.82),.30,wet*wet*.8);gW=wet;gA=n.w*vA.x;diffuseColor.rgb=col;`,
    rough: 'gR',
    norm: '{vec3 g0=normal;normal=bump(g0,-vViewPosition,vW.xz,gN);if(gS>.01)normal=normalize(mix(normal,bumpg(g0,-vViewPosition,gX,gY,gN2),gS));}',
    ao: 'gA',
    spec: 'reflectedLight.directSpecular*=mix(.10,.8,gW*gW);reflectedLight.indirectSpecular*=mix(.3,1.,gW);',
  });
}
// everything built: walls, planks, iron, sandbags, posts. layer per vertex, and in the part of it after the point how near the water it stands
// (0 dry, .4 at the water's edge, falling to 0 over WETH metres). instances carry the same in -itint.w
export const WETH = 0.5;
export function builtMat(inst) {
  return patch(new T.MeshStandardMaterial({ side: inst ? T.FrontSide : T.DoubleSide }), {
    key: 'built' + (inst ? 1 : 0),
    vpars: `attribute vec3 lay;varying vec3 vL,vNw;varying vec2 vT;${inst ? 'attribute vec4 itint;varying vec4 vI;' : ''}`,
    vert: `vL=lay;vT=uv;${inst ? 'vI=itint;' : ''}{vec3 q=objectNormal;\n#ifdef USE_INSTANCING\nq=mat3(instanceMatrix)*q;\n#endif\nvNw=normalize(mat3(modelMatrix)*q);}`,
    fpars: `uniform sampler2DArray envC,envN;varying vec3 vL,vNw;varying vec2 vT;${inst ? 'varying vec4 vI;' : ''}vec2 gN,gN2,gX,gY,hX,hY;float gR,gA,gM,gS,gWt;bool gE;${SIDE}
vec2 lim(vec2 g){float l=length(g);return g*min(1.,.78/max(l,1e-3));}
void wal(Sd q,float ch,float nd,out vec3 col,out vec4 n,out float hh,out float g,out vec3 mc){float lx=length(q.x),lz=length(q.y),lm=max(lx,lz);float rz=min(lx,lz)/max(lm,1e-7),sf=1.+5.*(1.-smoothstep(.14,.58,rz));q.x*=sf*max(1.,lm*.5/max(lx,1e-7));q.y*=sf*max(1.,lm*.5/max(lz,1e-7));nd*=smoothstep(.18,.5,rz);
 vec2 t=q.u*.62,x=q.x*.62,y=q.y*.62;g=textureGrad(envC,vec3(q.u*.31,0.),q.x*.31,q.y*.31).g/.075;float ly=ch+(g-1.)*.22>.5?2.:4.;vec4 c=textureGrad(envC,vec3(t,ly),x,y);n=textureGrad(envN,vec3(t,ly),x,y);
 vec2 e=t*1.04+vec2(.31,.17);vec4 c2=textureGrad(envC,vec3(e,0.),x*1.04,y*1.04),n2=textureGrad(envN,vec3(e,0.),x*1.04,y*1.04);float k=textureGrad(envC,vec3(t*.137+.2,1.),x*.137,y*.137).g/.095;
 float w=smoothstep(-.14,.14,(c.a-c2.a)*.75+(k-1.)*(ly==2.?1.1:1.5)+(ly==2.?.12:-.05));if(ly==2.)c.rgb=mix(vec3(dot(c.rgb,vec3(.33))),c.rgb,.45)*vec3(.98,.94,.86);col=mix(c2.rgb,c.rgb,w);n=mix(n2,n,w);hh=mix(c2.a,c.a,w);
 if(nd>0.){mat2 R=mat2(.8,-.6,.6,.8)*4.3;vec2 r=R*t,rx=R*x,ry=R*y;vec4 c3=textureGrad(envC,vec3(r,4.),rx,ry),n3=textureGrad(envN,vec3(r,4.),rx,ry);col*=mix(1.05,clamp(.55+.45*c3.g/.072,.45,1.6),nd);n.xy+=(n3.xy-.5)*.75*nd;n.w*=mix(.8,.55+.45*n3.w,nd);}else{col*=1.05;n.w*=.8;}
 n.z=mix(n.z,1.,.4);col*=1.32;mc=textureGrad(envC,vec3(t*1.3+.3,1.),x*1.3,y*1.3).rgb*.95;}`,
    surf: `float ly=floor(vL.x+.5);gE=ly==4.||ly==2.;float ch=ly==2.?1.:vT.x;gS=0.;vec3 dX=dFdx(vW),dY=dFdy(vW),fc=cross(dX,dY),col,mc;fc=abs(fc)/max(length(fc),1e-12);vec3 an=abs(vNw)*smoothstep(.30,.66,fc)+fc*.03;vec4 n;float g;int k0=maj(an);Sd q=sd_(k0,vW,dX,dY);
 if(gE){float nd=1.-smoothstep(7.,13.,distance(vW,cameraPosition)),hh;wal(q,ch,nd,col,n,hh,g,mc);gN=lim((n.xy*2.-1.)*1.05);gX=q.x;gY=q.y;
  float m0=max(an.x,max(an.y,an.z)),m1=an.x+an.y+an.z-m0-min(an.x,min(an.y,an.z));float s=.5*smoothstep(.5,1.,m1/m0);
  if(s>.01){vec3 a2=an;if(k0==0)a2.x=-1.;else if(k0==1)a2.y=-1.;else a2.z=-1.;Sd q2=sd_(maj(a2),vW,dX,dY);vec3 c2,b2;vec4 n2;float h2,g2;wal(q2,ch,nd,c2,n2,h2,g2,b2);
   float a0=1.-s+hh*.7,a1=s+h2*.7,mx=max(a0,a1)-.18;a0=max(a0-mx,0.);a1=max(a1-mx,0.);gS=a1/(a0+a1);col=mix(col,c2,gS);mc=mix(mc,b2,gS);g=mix(g,g2,s);n.zw=mix(n.zw,n2.zw,gS);gN2=lim((n2.xy*2.-1.)*1.05);hX=q2.x;hY=q2.y;}}
 else{vec4 c=texture(envC,vec3(vT,ly));n=texture(envN,vec3(vT,ly));col=c.rgb;${inst ? 'col*=vI.rgb;' : ''}vec4 n3=texture(envN,vec3(vT*3.7,ly==7.?7.:4.));n.xy+=(n3.xy-.5)*(ly==7.?.0:.22);mc=texture(envC,vec3(vT*1.3+.3,1.)).rgb*.95;g=textureGrad(envC,vec3(q.u*.31,0.),q.x*.31,q.y*.31).g/.075;gN=lim((n.xy*2.-1.)*1.05);}
 float mudk=smoothstep(.35,.75,vL.z*1.15+(g-1.)*.38);col=mix(col,mc,mudk*.85);col*=mix(.82,1.12,clamp(g*.5,0.,1.));
 gR=gE?mix(max(n.z,.86),.70,mudk*.35):mix(n.z,.60,mudk*.6);if(ly==5.)col*=vec3(.94,.84,.71);if(ly==6.){col*=vec3(1.05,.84,.66);float ru=texture(envC,vec3(vT*4.7,0.)).g/.10;col*=clamp(.45+.6*ru,.35,1.6);}if(ly==5.){float gr=texture(envC,vec3(vT.x*9.,vT.y*1.3,5.)).g/.075;col*=clamp(.5+.5*gr,.4,1.5);}gA=n.w*vL.y;gM=ly==6.?.12*(1.-mudk):0.;
 // what the water has been at: slick and dark below, the pale line of silt it left when it stood higher, splashes above
 float wr=clamp((vL.x-ly)*2.5,0.,1.);${inst ? 'wr=max(wr,clamp(-vI.w,0.,1.));' : ''}gWt=0.;
 if(wr>0.){float f=textureGrad(envC,vec3(q.u*1.7,0.),q.x*1.7,q.y*1.7).g/.094,up=smoothstep(.45,.8,vNw.y),ht=(1.-wr)*${WETH.toFixed(2)}+(g-1.)*.03+(f-1.)*.012;
  gWt=1.-smoothstep(.09,.15,ht);float ln=smoothstep(.034,.004,abs(ht-.165))*(1.-up)*clamp(f*1.2-.35,0.,1.);float sp=smoothstep(1.02,1.45,f+(g-1.)*.5)*(1.-smoothstep(.16,.44,ht));
  float fl=ly==5.?up*smoothstep(.95,1.25,f*.6+g*.4)*gWt:0.;
  col=mix(col,mc*.8,sp*.7);col=mix(col,vec3(.185,.148,.104)*(.7+.3*f),ln*.62);col=mix(col,mc*vec3(.60,.52,.43),gWt*mix(.86,.42,up));col*=mix(1.,.62,gWt*up);
  gR=mix(gR,ly==1.?.40:mix(.34,mix(.56,.20,fl),up),gWt);gR=mix(gR,.45,sp*(1.-gWt)*.6);float sm=mix(1.,ly==1.?.38:.5,gWt);gN*=sm;gN2*=sm;gM*=1.-gWt;gWt*=mix(1.,mix(-.45,.35,fl),up*step(1.5,ly));}
 diffuseColor.rgb=col*(vL.y<.004?.03:1.);`,
    uvneeded: 1,
    rough: 'gR',
    metal: 'gM',
    norm: '{vec3 g0=normal;if(gE){normal=bumpg(g0,-vViewPosition,gX,gY,gN);if(gS>.01)normal=normalize(mix(normal,bumpg(g0,-vViewPosition,hX,hY,gN2),gS));}else normal=bump(g0,-vViewPosition,vT,gN);}',
    ao: 'gA',
    spec: 'if(floor(vL.x+.5)<4.5&&floor(vL.x+.5)!=1.){reflectedLight.directSpecular*=mix(.12,.6,gWt);reflectedLight.indirectSpecular*=mix(.35,1.,gWt);}if(floor(vL.x+.5)==1.)reflectedLight.directSpecular*=.35;if(gWt!=0.){float y=dot(reflectedLight.indirectSpecular,vec3(.33));reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,y*vec3(1.05,.98,.88),min(1.,abs(gWt)*2.))*(1.+gWt*1.3);}',
  });
}
// one small repeating picture of smoke, made once. r: how thick, g: sunlight left after crossing it (the sun is to the right),
// b: a finer one, for torn edges and shade, a: broad swells, which make some banks stand higher than others
export function smokeMap(n = 256) {
  const rnd = rng(1716),
    P = new Uint8Array(512),
    gr = new Float32Array(512);
  for (let i = 0; i < 256; i++) {
    P[i] = i;
    const a = rnd() * Math.PI * 2;
    gr[i * 2] = Math.cos(a);
    gr[i * 2 + 1] = Math.sin(a);
  }
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1)),
      t = P[i];
    P[i] = P[j];
    P[j] = t;
  }
  P.copyWithin(256, 0, 256);
  // noise that repeats every p cells
  const pn = (x, y, p, s) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      a = x - i,
      b = y - j,
      u = a * a * a * (a * (a * 6 - 15) + 10),
      v = b * b * b * (b * (b * 6 - 15) + 10),
      i0 = ((i % p) + p) % p,
      j0 = ((j % p) + p) % p,
      i1 = (i0 + 1) % p,
      j1 = (j0 + 1) % p,
      g = (q, w, dx, dy) => {
        const k = P[(P[(q + s) & 255] + w) & 255] * 2;
        return gr[k] * dx + gr[k + 1] * dy;
      },
      A = g(i0, j0, a, b),
      B = g(i1, j0, a - 1, b),
      C = g(i0, j1, a, b - 1),
      D = g(i1, j1, a - 1, b - 1);
    return A + (B - A) * u + (C - A) * v + (A - B - C + D) * u * v;
  };
  const fb = (x, y, p, o, s, k) => {
    let q = 0,
      a = 1;
    for (let i = 0; i < o; i++) {
      q += a * pn(x * p, y * p, p, s + i * 31);
      p *= 2;
      a *= k;
    }
    return q;
  };
  const N = n * n,
    ch = [0, 1, 2, 3].map(() => new Float32Array(N));
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = i / n,
        y = j / n,
        k = j * n + i,
        wx = fb(x, y, 3, 2, 7, 0.5) * 0.05,
        wy = fb(x, y, 3, 2, 91, 0.5) * 0.05;
      ch[0][k] = fb(x + wx, y + wy, 4, 5, 13, 0.56);
      ch[2][k] = fb(x - wy, y + wx, 6, 5, 57, 0.6);
      ch[3][k] = fb(x, y, 2, 3, 133, 0.45);
    }
  for (const c of [0, 2, 3]) {
    const s = Float32Array.from(ch[c]).sort(),
      a = s[Math.floor(N * 0.015)],
      b = s[Math.floor(N * 0.985)];
    for (let k = 0; k < N; k++) ch[c][k] = Math.min(1, Math.max(0, (ch[c][k] - a) / (b - a)));
  }
  const sh = new Float32Array(N);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      let q = 0;
      for (let s = 1; s < 22; s++) q += Math.max(0, ch[0][j * n + ((i + s) % n)] - 0.4) * (1 - s / 22);
      sh[j * n + i] = q;
    }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      let q = 0;
      for (let v = -3; v < 4; v++) q += sh[((j + v + n) % n) * n + i] * (4 - Math.abs(v));
      ch[1][j * n + i] = Math.exp((-q / 16) * 0.5);
    }
  const o = new Uint8Array(N * 4);
  for (let k = 0; k < N; k++) for (let c = 0; c < 4; c++) o[k * 4 + c] = ch[c][k] * 255 + 0.5;
  const t = new T.DataTexture(o, n, n, T.RGBAFormat, T.UnsignedByteType);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
// the smoke sheet: soft smoke (tiles 0 to 15) laid over the first four rows, whatever the other rows hold. put together here
// without a canvas, which would spoil the light kept in the thin parts
export function smokeSheet(R, smoke, earth) {
  const gl = R.getContext(),
    t = gl.createTexture(),
    A = gl.TEXTURE_2D;
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(A, t);
  gl.texStorage2D(A, 1 + Math.floor(Math.log2(Math.max(earth.width, earth.height))), gl.RGBA8, earth.width, earth.height);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  gl.texSubImage2D(A, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, earth);
  gl.texSubImage2D(A, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, smoke);
  gl.generateMipmap(A);
  gl.texParameteri(A, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(A, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(A, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(A, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const x = new T.Texture({ width: earth.width, height: earth.height }); // whoever draws from it can see how many rows there are
  const p = R.properties.get(x);
  p.__webglTexture = t;
  p.__webglInit = true;
  R.resetState();
  return x;
}
// smoke columns on the skyline that rise straight, lean over and then lie flat in the still air: where, how wide, how high, fire
const COLS = `uniform float uCols,uFire;const vec4 CA[5]=vec4[5](vec4(-.38,.010,.200,1.),vec4(.10,.006,.125,.5),vec4(.50,.013,.235,.8),vec4(-1.02,.011,.170,.6),vec4(1.0,.009,.160,.5));const float CL[5]=float[5](.10,.07,.12,.09,.08);
vec3 cols(vec3 c,float az,float el){float A=0.,E=0.;for(int i=0;i<5;i++){vec4 m=CA[i];float k=float(i),h=el/m.z;if(h>1.7)continue;vec4 n=textureLod(uMap,vec2(k*.23+h*.10,h*.55-uTime*.0022+k*.41),0.),t=textureLod(uMap,vec2(az*3.1+k*.37-h*.2,el*3.4-uTime*.0026+k*.11),0.);
 float x=(az-m.x-CL[i]*h*h-(n.a-.5)*.05*h-(n.r-.5)*.018*h)/(m.y*(1.+3.2*pow(h,.8))),co=exp(-x*x*1.1)*(1.-smoothstep(.70,1.12,h)),q=az-m.x-CL[i],s=clamp(q/.95,0.,1.),e=(el-m.z*(1.+.10*s+(t.a-.5)*.22))/(m.z*(.13+.16*s)),ve=exp(-e*e)*smoothstep(-.10,.10,q)*pow(1.-s,1.3)*.62;
 float a=clamp((co*1.15+ve)*(.25+1.15*t.b),0.,1.)*uCols*(.45+.55*smoothstep(0.,.05,el));A+=(1.-A)*a;E+=a*(clamp(.35-x*.45*sign(-uSunDir.x),0.,1.)*co+ve*.55);}
 return mix(c,uDirt*.36,A)+uSunCol*uGlow*.24*E;}
float fires(float az,float el){float f=0.;for(int i=0;i<5;i++){vec4 m=CA[i];vec2 q=vec2(az-m.x,(el-.004)*1.4)/.0075;float b=textureLod(uMap,vec2(uTime*.13+float(i)*.37,.5),0.).r;f+=m.w*(exp(-dot(q,q))+.16*exp(-dot(q,q)*.07))*(.55+.75*b);}return f;}
`;
// the sky. with "env" it is the light that falls on things instead of the picture behind them, and uPit then puts the walls of a
// trench round it: a strip of cold sky, sun along the top of one side, and light coming back up from the wet chalk
export function skyMesh(env, pit) {
  const m = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    depthTest: false,
    uniforms: env ? { ...U, uPit: pit } : U,
    defines: env ? { ENV: 1 } : {},
    vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader:
      SKY +
      FOG +
      COLS +
      `varying vec3 d;
#ifdef ENV
uniform vec3 uPit;
#endif
 void main(){vec3 r=normalize(d);vec3 c=skyCol(r);float s=max(dot(r,uSunDir),0.),l=max(length(r.xz),.05),el=r.y/l,az=atan(r.x,-r.z);
 if(r.y>0.){vec2 p=r.xz/(r.y+.14)*.13;float n=texture2D(uMap,p+.2+uTime*.0004).r*.66+texture2D(uMap,p*2.3+.4-uTime*.0006).b*.34;float k=smoothstep(.50,.86,n)*smoothstep(0.,.22,r.y);c=mix(c,mix(uHor*1.02,uSunCol*1.25+uHor*.2,pow(s,3.)*.7),k*.62*(1.-uSmoke*.8));}
 else c=mix(c,uGnd,smoothstep(0.,-.25,r.y));
 c+=uSunCol*smoothstep(.99955,.99985,dot(r,uSunDir))*14.*(1.-uSmoke*.93);
#ifdef ENV
 if(uPit.x>0.){float f=-dot(r.xz/l,normalize(uSunDir.xz));vec3 w=uGnd*uPit.y+uSunCol*uPit.z*smoothstep(-.1,.8,f)*smoothstep(.08,.32,el);w=mix(uGnd,w,smoothstep(-.6,-.1,el));c=mix(w,mix(uHor,uZen,1.-pow(1.-max(r.y,0.),3.))+uSunCol*uGlow*pow(s,5.)*.15,smoothstep(.30,.66,el));}
 else if(r.y>0.){vec4 a=airTo(cameraPosition,r,1e4);c=c*a.a+a.rgb;}
#else
 if(uCols>0.)c=cols(c,az,max(el,0.));
 vec4 a=airTo(cameraPosition,r,1e4);c=c*a.a+a.rgb;
 if(uFire>0.)c+=vec3(1.,.27,.05)*fires(az,el)*uFire;
#endif
 gl_FragColor=vec4(c,1.);}`,
  });
  const g = new T.Mesh(new T.SphereGeometry(10, 48, 32), m);
  g.frustumCulled = false;
  g.renderOrder = -100;
  return g;
}
