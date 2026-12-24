// film look: glow, sun shafts, grade, grain, and everything that happens to a man's eyes
import * as T from 'three';
import { U } from './gfx.js';
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const Q = new T.Mesh(new T.PlaneGeometry(2, 2)),
  SC = new T.Scene(),
  CM = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
SC.add(Q);
Q.frustumCulled = false;
const mat = (fs, u, o = {}) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, ...o });
export const fx = { blood: 0, hurt: 0, blur: 0, dark: 0, flash: 0, sat: 1, lens: 0, exp: 1, warm: 0, cold: 0, tunnel: 0, scope: 0, letter: 0, shake: 0, gam: 0.88 };
export class Post {
  constructor(R, q) {
    this.R = R;
    this.q = q;
    this.scale = 1;
    this.down = mat(
      `uniform sampler2D t;uniform vec2 px;uniform float first;varying vec2 v;vec3 s(vec2 o){vec3 c=texture2D(t,v+o*px).rgb;return first>.5?c/(1.+max(c.r,max(c.g,c.b))*.12):c;}void main(){vec3 c=s(vec2(0))*.125;c+=(s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))*.125;c+=(s(vec2(-2,0))+s(vec2(2,0))+s(vec2(0,-2))+s(vec2(0,2)))*.0625;c+=(s(vec2(-2,-2))+s(vec2(2,-2))+s(vec2(-2,2))+s(vec2(2,2)))*.03125;gl_FragColor=vec4(c,1.);}`,
      { t: { value: null }, px: { value: new T.Vector2() }, first: { value: 0 } },
    );
    this.up = mat(
      `uniform sampler2D t,b;uniform vec2 px;uniform float k;varying vec2 v;void main(){vec3 c=vec3(0);for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){float w=(i==0?2.:1.)*(j==0?2.:1.)/16.;c+=texture2D(t,v+vec2(i,j)*px).rgb*w;}gl_FragColor=vec4(mix(texture2D(b,v).rgb,c,k),1.);}`,
      { t: { value: null }, b: { value: null }, px: { value: new T.Vector2() }, k: { value: 0.62 } },
    );
    this.rayA = mat(
      `uniform sampler2D t,d;uniform vec2 sun;varying vec2 v;void main(){float z=texture2D(d,v).r;vec3 c=texture2D(t,v).rgb;float s=step(.99999,z);float r=length((v-sun)*vec2(1.7,1.));gl_FragColor=vec4(min(c*s*smoothstep(1.1,.0,r)*smoothstep(.45,1.5,dot(c,vec3(.33))),vec3(3.)),1.);}`,
      { t: { value: null }, d: { value: null }, sun: { value: new T.Vector2() } },
    );
    this.rayB = mat(
      `uniform sampler2D t;uniform vec2 sun;uniform float st;varying vec2 v;void main(){vec2 d=(sun-v)*st;vec3 c=vec3(0);float w=0.;for(int i=0;i<12;i++){float k=1.-float(i)/14.;c+=texture2D(t,v+d*float(i)).rgb*k;w+=k;}gl_FragColor=vec4(c/w,1.);}`,
      { t: { value: null }, sun: { value: new T.Vector2() }, st: { value: 0.05 } },
    );
    this.fin = mat(
      `uniform sampler2D t,b,bw,p,ray,lensT,ao;uniform vec2 sun,res;uniform float gam,rayK,time,blood,hurt,blur,dark,flash,sat,lens,ex,warm,cold,tunnel,scope,letter,soft;varying vec2 v;
  float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  vec3 aces(vec3 x){const mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(b*x,0.,1.);}
  vec3 scene(vec2 u){vec3 c=texture2D(t,u).rgb;float o=texture2D(ao,u).r;float y=dot(c,vec3(.3,.6,.1));c*=mix(vec3(1.),mix(vec3(o),vec3(1.),smoothstep(.0,.9,c)*.35),1.-smoothstep(.9,3.,y)*.5);vec4 q=texture2D(p,u);return c*(1.-q.a)+q.rgb;}
  void main(){vec2 u=v,c=v-.5;float asp=res.x/res.y;float r=length(c*vec2(asp/1.6,1.));
   vec3 col;if(blur>.01){vec3 a=scene(u);col=mix(a,texture2D(b,u).rgb*1.02,clamp(blur*1.1*smoothstep(.0,.55,r+blur*.5),0.,.97));vec2 o=c*blur*.03;col.r=mix(col.r,scene(u+o).r,.5);col.b=mix(col.b,scene(u-o).b,.5);}else{col=scene(u);if(soft>0.){vec2 e=soft/res;vec3 s=(scene(u+vec2(e.x,0))+scene(u-vec2(e.x,0))+scene(u+vec2(0,e.y))+scene(u-vec2(0,e.y)))*.25;col+=(col-s)*.28;}}
   vec3 bl=texture2D(b,u).rgb;col=mix(col,bl,.045);col+=max(bl-.9,0.)*.10;col+=texture2D(ray,u).rgb*rayK;
   vec4 L=texture2D(lensT,u);float lm=L.a*smoothstep(1.-lens,1.-lens+.25,L.r);vec3 lc=vec3(.045,.036,.026)*(.6+bl*1.2);col=mix(col,lc,lm*.86);
   col*=ex*(1.-smoothstep(.30,1.12,r)*.34);col=aces(col*1.02);
   float y=dot(col,vec3(.2126,.7152,.0722));col=mix(vec3(y),col,sat*(1.-hurt*.65));
   col=mix(col,col*vec3(.94,.98,1.04),(1.-smoothstep(.0,.55,y))*.4);col=mix(col,col*vec3(1.05,1.0,.93),smoothstep(.35,1.,y)*(.4+warm));col=mix(col,vec3(y)*vec3(.80,.92,1.1),cold);
   col=pow(max(col,0.),vec3(gam/2.2));{float q=max(0.,.88-gam);const float m=.46;col=mix(m*pow(col/m,vec3(1.10+q*.75)),1.-(1.-m)*pow(max((1.-col)/(1.-m),0.),vec3(1.20-q*.75)),step(m,col));}
   col*=1.-smoothstep(.40,1.05,r)*tunnel*.8;
   float bn=h(floor(v*res/2.)+floor(time*24.))*.35+h(floor(v*res)+floor(time*24.)*1.7)*.65;col+=(bn-.5)*mix(.030,.014,smoothstep(0.,.6,dot(col,vec3(.3,.6,.1))));
   if(blood>.004){vec2 bp=c*vec2(asp,1.);float an=atan(bp.y,bp.x),n=vn(bp*2.6+7.)*.52+vn(bp*6.1+vec2(an*.8,3.))*.28+vn(bp*17.+1.)*.13+vn(bp*41.)*.07;float ed=smoothstep(.60-blood*.40,1.04-blood*.22,r+(n-.5)*.50);col=mix(col,mix(vec3(.30,.012,.008),vec3(.075,.002,.002),ed)*(.40+.85*y),ed*clamp(blood*1.25,0.,1.)*.96);}col=mix(col,vec3(.5,.02,.01)*y,hurt*.22);
   if(scope>.5){vec2 q=abs(c*vec2(asp,1.));float e=min(.50-q.x,.37-q.y);float m=smoothstep(0.,.005,e);col*=m*(.45+.55*smoothstep(0.,.11,e));col=mix(col,vec3(dot(col,vec3(.3,.6,.1)))*vec3(.95,1.,.96),.4*m);}
   col=mix(col,vec3(1.,.97,.90),flash);col*=1.-dark;float lb=step(letter*.105,v.y)*step(v.y,1.-letter*.105);col*=lb;gl_FragColor=vec4(col,1.);}`,
      {
        t: { value: null },
        b: { value: null },
        ao: { value: null },
        bw: { value: null },
        p: { value: null },
        ray: { value: null },
        lensT: { value: null },
        sun: { value: new T.Vector2() },
        res: { value: new T.Vector2() },
        rayK: { value: 0 },
        time: { value: 0 },
        blood: { value: 0 },
        hurt: { value: 0 },
        blur: { value: 0 },
        dark: { value: 0 },
        flash: { value: 0 },
        sat: { value: 1 },
        lens: { value: 0 },
        ex: { value: 1 },
        warm: { value: 0 },
        cold: { value: 0 },
        tunnel: { value: 0 },
        scope: { value: 0 },
        letter: { value: 0 },
        gam: { value: 1 },
        soft: { value: 1 },
      },
    );
    const LD = `float ld(vec2 u){float z=texture2D(d,u).r;return z>.99999?1e4:.05*1600./(1600.-z*(1600.-.05));}`;
    this.aoA = mat(
      `uniform highp sampler2D d;uniform vec2 px,tn;uniform float pr;varying vec2 v;${LD}
   vec3 P(vec2 u){float z=ld(u);return vec3((u*2.-1.)*tn*z,-z);}
   float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
   void main(){float z=ld(v);if(z<.115||z>70.){gl_FragColor=vec4(1.);return;}vec3 p=P(v);
    vec3 l=P(v-vec2(px.x,0.)),r=P(v+vec2(px.x,0.)),t=P(v+vec2(0.,px.y)),b=P(v-vec2(0.,px.y));vec3 dx=abs(l.z-p.z)<abs(r.z-p.z)?p-l:r-p,dy=abs(b.z-p.z)<abs(t.z-p.z)?p-b:t-p;vec3 n=normalize(cross(dx,dy));
    float a=h(gl_FragCoord.xy)*6.2832,o=0.,o2=0.;for(int i=0;i<14;i++){float k=(float(i)+.5)/14.;float R=i<7?.24:.95;float q=i<7?k*2.:(k-.5)*2.;float ang=a+float(i)*2.3999;vec2 u=v+vec2(cos(ang),sin(ang))*q*R*pr/z*vec2(1.,tn.x/tn.y);vec3 w=P(u)-p;if(-P(u).z<.115)continue;float d2=dot(w,w),vn=dot(w,n)-.012-.004*z;float f=max(R*R-d2,0.)/(R*R);float s=f*f*max(0.,vn)/(sqrt(d2)+.02);if(i<7)o+=s;else o2+=s;}
    float ao=clamp(1.-o/7.*2.9-o2/7.*1.9,0.,1.);ao=mix(ao,1.,smoothstep(30.,70.,z));gl_FragColor=vec4(ao,ao,ao,1.);}`,
      { d: { value: null }, px: { value: new T.Vector2() }, tn: { value: new T.Vector2() }, pr: { value: 0.5 } },
    );
    this.aoB = mat(
      `uniform sampler2D t;uniform highp sampler2D d;uniform vec2 px;varying vec2 v;${LD}void main(){float z=ld(v),s=0.,w=0.;for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){vec2 u=v+vec2(i,j)*px;float k=max(0.,1.-abs(ld(u)-z)/(.05*z+.04));k*=k;s+=texture2D(t,u).r*k;w+=k;}float a=w>0.?s/w:1.;gl_FragColor=vec4(a,a,a,1.);}`,
      { t: { value: null }, d: { value: null }, px: { value: new T.Vector2() } },
    );
    this.white = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    this.white.needsUpdate = true;
    this.pscene = new T.Scene();
    this.black = new T.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
    this.black.needsUpdate = true;
  }
  size(w, h) {
    const s = this.scale;
    this.w = Math.max(320, Math.round(w * s));
    this.h = Math.max(180, Math.round(h * s));
    this.dispose();
    const hf = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false };
    const dt = new T.DepthTexture(this.w, this.h, T.FloatType);
    dt.minFilter = dt.magFilter = T.NearestFilter;
    this.main = new T.WebGLRenderTarget(this.w, this.h, {
      type: T.HalfFloatType,
      samples: this.q.msaa,
      depthTexture: dt,
      minFilter: T.LinearFilter,
      magFilter: T.LinearFilter,
    });
    const pd = this.q.phalf ? 2 : 1;
    this.part = new T.WebGLRenderTarget(Math.ceil(this.w / pd), Math.ceil(this.h / pd), hf);
    this.mips = [];
    this.ups = [];
    let a = this.w >> 1,
      b = this.h >> 1;
    for (let i = 0; i < 6 && b > 6; i++) {
      this.mips.push(new T.WebGLRenderTarget(a, b, hf));
      if (i) this.ups.push(new T.WebGLRenderTarget(this.mips[i - 1].width, this.mips[i - 1].height, hf));
      a >>= 1;
      b >>= 1;
    }
    this.aoR = this.q.ao
      ? [0, 1].map(() => new T.WebGLRenderTarget(this.w >> 1, this.h >> 1, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false }))
      : null;
    this.rA = new T.WebGLRenderTarget(this.w >> 2, this.h >> 2, hf);
    this.rB = new T.WebGLRenderTarget(this.w >> 2, this.h >> 2, hf);
  }
  dispose() {
    for (const r of [this.main, this.part, this.rA, this.rB, ...(this.aoR || []), ...(this.mips || []), ...(this.ups || [])])
      if (r) {
        if (r.depthTexture) r.depthTexture.dispose();
        r.dispose();
      }
  }
  pass(m, rt) {
    Q.material = m;
    this.R.setRenderTarget(rt);
    this.R.render(SC, CM);
  }
  render(scene, cam, out = null) {
    const R = this.R,
      q = this.q;
    R.setRenderTarget(this.main);
    R.clear();
    R.render(scene, cam);
    R.setRenderTarget(this.part);
    R.setClearColor(0, 0);
    R.clear();
    if (this.pscene.children.length) R.render(this.pscene, cam);
    if (this.aoR) {
      const A = this.aoA.uniforms,
        B = this.aoB.uniforms,
        ty = 1 / cam.projectionMatrix.elements[5],
        txx = 1 / cam.projectionMatrix.elements[0];
      A.d.value = B.d.value = this.main.depthTexture;
      A.px.value.set(1 / this.w, 1 / this.h);
      A.tn.value.set(txx, ty);
      A.pr.value = 0.5 / txx;
      this.pass(this.aoA, this.aoR[0]);
      B.t.value = this.aoR[0].texture;
      B.px.value.set(2 / this.w, 2 / this.h);
      this.pass(this.aoB, this.aoR[1]);
    }
    // particles over the picture first, so glow and shafts see the smoke
    if (!this.cmb) {
      this.cmb = mat(
        'uniform sampler2D p;varying vec2 v;void main(){gl_FragColor=texture2D(p,v);}',
        { p: { value: null } },
        {
          transparent: true,
          premultipliedAlpha: true,
          blending: T.CustomBlending,
          blendSrc: T.OneFactor,
          blendDst: T.OneMinusSrcAlphaFactor,
          blendSrcAlpha: T.OneFactor,
          blendDstAlpha: T.OneMinusSrcAlphaFactor,
        },
      );
    }
    const m = this.mips;
    let src = this.main.texture,
      sw = this.w,
      sh = this.h;
    const F = this.fin.uniforms;
    // first level: scene + particles
    if (!this.first)
      this.first = mat(
        `uniform sampler2D t,p;uniform vec2 px;varying vec2 v;vec3 s(vec2 o){vec2 u=v+o*px;vec4 q=texture2D(p,u);vec3 c=texture2D(t,u).rgb*(1.-q.a)+q.rgb;return c/(1.+max(c.r,max(c.g,c.b))*.10);}void main(){gl_FragColor=vec4((s(vec2(-.5,-.5))+s(vec2(.5,-.5))+s(vec2(-.5,.5))+s(vec2(.5,.5)))*.25,1.);}`,
        { t: { value: null }, p: { value: null }, px: { value: new T.Vector2() } },
      );
    this.first.uniforms.t.value = src;
    this.first.uniforms.p.value = this.part.texture;
    this.first.uniforms.px.value.set(1 / sw, 1 / sh);
    this.pass(this.first, m[0]);
    const D = this.down.uniforms;
    for (let i = 1; i < m.length; i++) {
      D.t.value = m[i - 1].texture;
      D.px.value.set(1 / m[i - 1].width, 1 / m[i - 1].height);
      this.pass(this.down, m[i]);
    }
    let top = m[m.length - 1];
    const P = this.up.uniforms;
    for (let i = m.length - 2; i >= 0; i--) {
      P.t.value = top.texture;
      P.b.value = m[i].texture;
      P.px.value.set(1 / top.width, 1 / top.height);
      this.pass(this.up, this.ups[i]);
      top = this.ups[i];
    }
    // shafts
    const s = new T.Vector3().copy(U.uSunDir.value).multiplyScalar(100).add(cam.position).project(cam);
    const vis = s.z < 1 && Math.abs(s.x) < 1.6 && Math.abs(s.y) < 1.6 ? Math.max(0, 1 - Math.max(Math.abs(s.x), Math.abs(s.y)) * 0.55) : 0;
    const sx = s.x * 0.5 + 0.5,
      sy = s.y * 0.5 + 0.5;
    if (vis > 0) {
      const A = this.rayA.uniforms,
        B = this.rayB.uniforms;
      A.t.value = m[0].texture;
      A.d.value = this.main.depthTexture;
      A.sun.value.set(sx, sy);
      this.pass(this.rayA, this.rA);
      B.sun.value.set(sx, sy);
      B.t.value = this.rA.texture;
      B.st.value = 0.03;
      this.pass(this.rayB, this.rB);
      B.t.value = this.rB.texture;
      B.st.value = 0.0062;
      this.pass(this.rayB, this.rA);
    }
    F.t.value = this.main.texture;
    F.ao.value = this.aoR ? this.aoR[1].texture : this.white;
    F.p.value = this.part.texture;
    F.b.value = top.texture;
    F.ray.value = vis > 0 ? this.rA.texture : this.black;
    F.rayK.value = vis * 0.46;
    F.res.value.set(this.w, this.h);
    F.time.value = U.uTime.value;
    F.lensT.value = this.lens || this.black;
    F.ex.value = fx.exp;
    for (const k of ['blood', 'hurt', 'blur', 'dark', 'flash', 'sat', 'lens', 'warm', 'cold', 'tunnel', 'scope', 'letter', 'gam']) F[k].value = fx[k];
    this.pass(this.fin, out);
    R.setRenderTarget(null);
  }
}
