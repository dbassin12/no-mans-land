// The lie of the land: ground height, shell holes, and the two trench systems. x right, -z towards the Germans, metres.
import {clamp,lerp,ss,rng,noise,fbm} from './util.js';
export const X0=-78,X1=78,Z0=-238,Z1=62,C=.4,NX=Math.round((X1-X0)/C)+1,NZ=Math.round((Z1-Z0)/C)+1;
export const ZG=-178, BP=13, GP=14;
export const base=(x,z)=>3.2*ss(-15,-170,z)*1+(fbm(x*.021+3,z*.021+8,3)-.5)*1.7*ss(-3,-30,z)*(1-ss(-158,-172,z)*.7)+(fbm(x*.03+30,z*.03,2)-.5)*.5;
const seg=(ax,az,bx,bz,w)=>({ax,az,bx,bz,w});
// British: fire trench with traverses, a communication trench, a latrine sap
export const segB=[],segG=[];
for(let k=-5;k<5;k++){const x=k*BP;segB.push(seg(x,0,x+9,0,.92),seg(x+9,0,x+9,3.4,.78),seg(x+9,3.4,x+13,3.4,.78),seg(x+13,3.4,x+13,0,.78))}
export const comm=[[-2,3.4],[-2,9],[-6.5,13],[-6.5,19],[-2,23.5],[-2,30],[-7.5,34.5],[-7.5,43]];
for(let i=0;i<comm.length-1;i++)segB.push(seg(...comm[i],...comm[i+1],.74));
segB.push(seg(-6.5,16,-11.6,16,.7),seg(-11.6,16,-11.6,18.6,.8));
for(let k=-5;k<5;k++){const x=k*GP+4;segG.push(seg(x,ZG,x+10,ZG,1.0),seg(x+10,ZG,x+10,ZG-3.6,.85),seg(x+10,ZG-3.6,x+14,ZG-3.6,.85),seg(x+14,ZG-3.6,x+14,ZG,.85))}
for(const x of [-26,16,58])segG.push(seg(x,ZG-3.6,x+3,ZG-16,.8),seg(x+3,ZG-16,x-2,ZG-34,.8));
export const DB=2.18,DG=2.5;
function sd(S,x,z){let m=1e9;for(const s of S){const dx=s.bx-s.ax,dz=s.bz-s.az,t=clamp(((x-s.ax)*dx+(z-s.az)*dz)/(dx*dx+dz*dz)),ex=x-s.ax-dx*t,ez=z-s.az-dz*t,d=Math.sqrt(ex*ex+ez*ez)-s.w;if(d<m)m=d}return m}
class Grid{constructor(x0,z0,x1,z1,c,f){this.x0=x0;this.z0=z0;this.c=c;this.nx=Math.round((x1-x0)/c)+1;this.nz=Math.round((z1-z0)/c)+1;this.a=new Float32Array(this.nx*this.nz);if(f)for(let j=0;j<this.nz;j++)for(let i=0;i<this.nx;i++)this.a[j*this.nx+i]=f(x0+i*c,z0+j*c)}
 at(x,z,out=9){const u=(x-this.x0)/this.c,v=(z-this.z0)/this.c;if(u<0||v<0||u>=this.nx-1||v>=this.nz-1)return out;const i=u|0,j=v|0,a=u-i,b=v-j,n=this.nx,k=j*n+i,A=this.a;return (A[k]*(1-a)+A[k+1]*a)*(1-b)+(A[k+n]*(1-a)+A[k+n+1]*a)*b}}
export let cB,cG;const line=(S,x,z)=>{let m=1e9;for(const s of S){const dx=s.bx-s.ax,dz=s.bz-s.az,t=clamp(((x-s.ax)*dx+(z-s.az)*dz)/(dx*dx+dz*dz)),ex=x-s.ax-dx*t,ez=z-s.az-dz*t,d=Math.sqrt(ex*ex+ez*ez);if(d<m)m=d}return m};
export let sB,sG,H,S;   // signed distance grids, height grid, surface splat (r soil g mud b chalk a grass)
export const craters=[];
export const crater=(d,r,dep)=>{const t=d/r;return t<1?-dep*(1-t*t)*(1-.25*t*t)+.20*dep*ss(.55,1,t):.20*dep*Math.max(0,1-(t-1)/.75)*Math.max(0,1-(t-1)/.75)};
// shelter holes along the way across: x, z, radius, depth
export const HOLES=[[14,-19,2.7,1.15],[20,-31,3.1,1.3],[9,-40,3.0,1.25],[17,-55,3.4,1.45],[25,-68,2.9,1.25],[12,-76,3.3,1.4],[20,-92,3.6,1.55],[30,-103,3.0,1.3],[10,-110,3.2,1.35],[21,-124,3.5,1.5],[14,-139,3.1,1.35],[27,-141,2.9,1.25],[-8,-60,3.2,1.35],[-14,-95,3.5,1.45],[-6,-128,3.2,1.35],[40,-85,3.3,1.4],[42,-125,3.4,1.4],[-28,-75,3.6,1.5],[-30,-118,3.3,1.4],[52,-60,3.2,1.3],[34,-45,2.8,1.15]];
export function build(){
 sB=new Grid(-72,-9,72,50,.2,(x,z)=>sd(segB,x,z));sG=new Grid(-72,ZG-42,72,ZG+9,.2,(x,z)=>sd(segG,x,z));cB=new Grid(-72,-2,72,46,.2,(x,z)=>line(segB,x,z));cG=new Grid(-72,ZG-36,72,ZG+2,.2,(x,z)=>line(segG,x,z));
 const r=rng(11);
 for(const h of HOLES)craters.push({x:h[0],z:h[1],r:h[2],d:h[3]});
 for(let i=0;i<950;i++){const z=r.r(-236,-5),x=r.r(-78,78),dens=.35+.65*ss(-8,-60,z);if(r()>dens)continue;const q=Math.pow(r(),2.2),R=.55+q*3.4;let ok=true;
  if(sB.at(x,z)<R+1.6||sG.at(x,z)<R+1.4)ok=false;if(R>1.5)for(const c of craters)if(c.r>1.5&&Math.hypot(c.x-x,c.z-z)<(c.r+R)*.82){ok=false;break}
  if(ok)craters.push({x,z,r:R,d:R*(.30+.12*r())})}
 for(let i=0;i<90;i++){const z=r.r(-3,58),x=r.r(-74,74),R=.6+Math.pow(r(),2)*2;if(sB.at(x,z)>R+1.6)craters.push({x,z,r:R,d:R*.34})}
 H=new Float32Array(NX*NZ);
 for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const x=X0+i*C,z=Z0+j*C;let y=base(x,z)+(fbm(x*.42,z*.42,3)-.5)*.34+(noise(x*1.7,z*1.7)-.5)*.10;
  const a=sB.at(x,z),b=sG.at(x,z);if(a<3)y+=(z<1.6?.42:.22)*Math.exp(-(((a-.75)/.95)**2));if(b<4)y+=(z>ZG-1?.62:.3)*Math.exp(-(((b-.9)/1.25)**2));H[j*NX+i]=y}
 for(const c of craters)dig(c.x,c.z,c.r,c.d);
}
export function dig(x,z,r,d,rough=true){const R=r*1.8,i0=Math.max(0,Math.floor((x-R-X0)/C)),i1=Math.min(NX-1,Math.ceil((x+R-X0)/C)),j0=Math.max(0,Math.floor((z-R-Z0)/C)),j1=Math.min(NZ-1,Math.ceil((z+R-Z0)/C));
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const px=X0+i*C,pz=Z0+j*C;let q=Math.hypot(px-x,pz-z);if(rough)q*=1+(noise(px*.9+x,pz*.9)-.5)*.28;let e=crater(q,r,d);const a=sB.at(px,pz),b=sG.at(px,pz);const k=Math.min(a<1.2?ss(0,1.2,a):1,b<1.2?ss(0,1.2,b):1);H[j*NX+i]+=e*k}
 return [i0,i1,j0,j1]}
export function ground(x,z){const u=clamp((x-X0)/C,0,NX-1.001),v=clamp((z-Z0)/C,0,NZ-1.001),i=u|0,j=v|0,a=u-i,b=v-j,k=j*NX+i;return (H[k]*(1-a)+H[k+1]*a)*(1-b)+(H[k+NX]*(1-a)+H[k+NX+1]*a)*b}
export const inB=(x,z)=>sB.at(x,z)<0, inG=(x,z)=>sG.at(x,z)<0;
export const bay=(x,P,o=0)=>{let t=(x-o)%P;return t<0?t+P:t};
export const stepB=(x,z)=>{const t=bay(x,BP);return z<-.42&&z>-1&&t>.7&&t<8.3?.46:0};
export const stepG=(x,z)=>{const t=bay(x,GP,4);return z>ZG+.48&&z<ZG+1.1&&t>.7&&t<9.3?.5:0};
export const floorB=(x,z)=>base(x,z)-DB+(noise(x*1.3,z*1.3)-.5)*.07, floorG=(x,z)=>base(x,z)-DG+(noise(x*1.3,z*1.3)-.5)*.05;
// where feet rest
export const board=(g,x,z)=>.092*(1-ss(.25,.42,g.at(x,z)));
export function foot(x,z){if(sB.at(x,z)<0){const s=stepB(x,z);return floorB(x,z)+(s||board(cB,x,z))}if(sG.at(x,z)<0){const s=stepG(x,z);return floorG(x,z)+(s||board(cG,x,z))}return ground(x,z)}
export function grad(g,x,z){const e=.12;return [(g.at(x+e,z)-g.at(x-e,z))/(2*e),(g.at(x,z+e)-g.at(x,z-e))/(2*e)]}
export function slope(x,z){const e=.35;return [(ground(x+e,z)-ground(x-e,z))/(2*e),(ground(x,z+e)-ground(x,z-e))/(2*e)]}
// can a bullet from a reach b, judged against the ground (trench interiors count as open air above their floors)
export function clear(ax,ay,az,bx,by,bz,step=.8){const d=Math.hypot(bx-ax,by-ay,bz-az),n=Math.ceil(d/step);for(let i=1;i<n;i++){const t=i/n,x=ax+(bx-ax)*t,y=ay+(by-ay)*t,z=az+(bz-az)*t;if(z>-236&&y<ground(x,z)&&!(sB.at(x,z)<0||sG.at(x,z)<0))return false}return true}
