// Six-and-a-half second, seekable close-up. All measurements are in the 1672 x 941 scene.
function firefight10(ctx,t,blood){
 'use strict';
 if(blood===undefined)blood=true;
 const g=ctx,pi=Math.PI,cos=Math.cos,sin=Math.sin,ink='#1c150f',khaki='#826337',shade='#483420',rim='#d4a663',flesh='#c58757';
 const clamp=n=>Math.min(1,Math.max(0,n)),ease=n=>clamp(n)**2*(3-2*clamp(n)),mix=(a,b,u)=>a+(b-a)*u;
 const seed=n=>Math.abs(sin(n*803.78)*523.2)%1;
 const pose=(x,y,a=0,s=1)=>{g.save();g.translate(x,y);g.rotate(a);g.scale(s,s)};
 const pop=()=>g.restore();
 function path(p){g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])}
 function finish(col,w){g.fillStyle=col;g.fill();if(w){g.lineWidth=w;g.strokeStyle=ink;g.stroke()}}
 function poly(col,p,w=1.6){path(p);g.closePath();finish(col,w)}
 function stroke(col,w,...p){path(p);g.lineWidth=w;g.strokeStyle=col;g.stroke()}
 function oval(x,y,rx,ry,col,w=0,a=0){g.beginPath();g.ellipse(x,y,rx,ry,a,0,pi*2);finish(col,w)}
 function glow(x,y,r,c){const f=g.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,c);f.addColorStop(1,'#fba34400');oval(x,y,r,r,f)}
 function smoke(x,y,r,u,c='#696459',count=10){
  if(u<0||u>=1)return;
  g.save();g.globalAlpha*=.4*(1-u);
  for(let j=0;j<count;j++){
   let k=seed(2.3*j+5),q=seed(3.2*j+7);
   oval(x+(k-.5)*r*(.5+u*1.3)-u*r*.3,y-u*r*(q+.38),(.08+u*.27+q*.24)*r,(.08+u*.37+k*.21)*r,c)
  }
  pop()
 }
 function flash(x,y,age,a,size){
  if(age<0||age>.137)return;
  pose(x,y,a,size*(1-age*3));
  g.globalAlpha*=1-ease((age-.065)/.072);glow(8,0,127,'#ffc05cf7');
  poly('#ec7521',[-9,0,38,-12,31,-41,56,-14,97,-24,79,-7,143,5,74,11,99,23,50,14,39,33,31,9],0);
  poly('#ffe88a',[-2,0,35,-7,35,-22,52,-6,73,-14,62,-2,119,3,57,6,70,13,35,8],0);
  oval(34,0,35,7,'#ffffea');pop()
 }
 function shot(x,y,X,Y,u){
  if(u<0||u>1)return;
  const p=clamp(u*1.13),q=clamp(u*1.13-.3);
  for(const [c,w] of [['#ff7c3966',13],['#ffb558',6],['#fffbc1',2.6]])stroke(c,w,mix(x,X,q),mix(y,Y,q),mix(x,X,p),mix(y,Y,p))
 }
 function dirt(x,y,u,z){
  if(u<0||u>1.45)return;
  smoke(x,y,80*z,u/1.45,'#5a4333');
  if(u>.69)return;
  for(let j=1;j<17;j++){
   const k=seed(j+8),v=seed(j+21),yy=y-z*(u*(270+v*663)-1410*u*u);
   if(yy<=y)oval(x+(k-.5)*u*510*z,yy,(3+k*3)*z,2*z,j%3?'#473324':'#c29362',0,u*j)
  }
 }
 function bloodstain(x,y,s,k){
  if(!blood||k<=0)return;
  pose(x,y,0,s);g.globalAlpha*=ease(k);
  oval(0,2,45,9,'#510e0cdc');
  for(let i=0;i<28;i++)oval(105*seed(i+17)-46,22*seed(i+2)-7,seed(i+9)*11+1,1+seed(i)*3,i%3?'#681410':'#91271a');
  pop()
 }
 // Draw the rifle from butt to muzzle. Its grip and forestock also position both hands.
 function rifle(){
  g.beginPath();g.moveTo(8,7);g.quadraticCurveTo(63,26,106,1);g.strokeStyle='#3a2615';g.lineWidth=2.5;g.stroke();
  poly('#7c3d20',[0,-3,29,-5,38,-8,111,-8,113,-3,106,0,49,2,37,-1,27,3,1,10]);
  stroke('#cf8850',1.4,2,-1,28,-3,35,-5);stroke('#482414',1.2,3,5,15,1);
  poly('#333334',[33,-7,42,-12,55,-10,106,-9,106,-6,54,-6,43,-3,34,-3],1);
  poly('#403932',[41,0,56,0,54,8,44,8],1.1);
  stroke('#ba7343',1.8,60,-4,106,-5);stroke('#b8b3a5',1,39,-9,63,-9);
  oval(36,2,6,3.5,'#1a140f');oval(37,2,4.5,2,'#80613d');
  for(const i of [1,83,107])stroke('#302820',3,i,i===1?-3:-9,i,i===1?9:0);
  stroke(ink,4.5,108,-7,125,-7);stroke('#aeaaa1',1.2,109,-8,124,-8);
  stroke(ink,2.8,114,-8,113,-13);stroke(ink,2.5,44,-6,38,-1);oval(37,-1,2.6,2.6,'#7a7368',1)
 }
 function face(german,closed){
  // Head in three-quarter profile. The chin rests just above the rifle stock.
  poly('#a46842',[-12,-2,8,-5,13,1,13,5,16,10,13,11,12,17,7,19,-4,15,-12,9]);
  poly('#de9966',[0,0,11,0,12,7,15,9,11,10,12,14,8,17,4,13,4,8],0);
  poly('#53321e',[-12,-2,-4,1,-4,9,-9,12,-13,7],.8);
  oval(-3,7,3.7,4.2,flesh,1);stroke('#7e4226',1,-4,8,-4,5,-2,6);
  stroke('#463125',1.4,6,5,10,6);stroke(ink,1,7,8,10,7.5);
  if(!closed)oval(9.5,7.5,.8,1.1,ink);
  stroke('#623421',1,9,13,12,13);stroke(ink,2.9,-1,1,1,12,7,18);
  stroke('#8a613e',1.1,-1,1,1,12,7,18);
  for(let j=3;j<8;j++)stroke('#493124',.6,j,11+(j%2),j+1,14+(j%3));
  if(german){
   poly('#49483e',[-18,6,-17,-8,-11,-14,2,-17,11,-14,16,-6,16,-1,22,1,11,3,-4,1,-8,8,-19,9]);
   stroke('#ada68b',2,-14,-8,-9,-12,2,-14,9,-12);oval(-7,-4,2,2,ink)
  }else{
   oval(0,0,22,4.7,'#362615',1.5,.08);
   g.beginPath();g.moveTo(-16,-1);g.quadraticCurveTo(-15,-17,-2,-17);g.quadraticCurveTo(14,-17,16,0);
   g.lineTo(23,2);g.quadraticCurveTo(25,5,18,4);g.quadraticCurveTo(-8,0,-23,2);g.lineTo(-23,0);g.closePath();
   finish('#816736',1.7);
   poly('#ad8649',[-13,-5,-9,-12,-2,-15,6,-14,11,-9,13,-2,2,-4,-13,-3],0);
   stroke('#edc785',1.6,-9,-11,-4,-14,3,-14,9,-11);
   stroke('#d6ac61',1.2,-19,0,-3,-1,18,2);
   for(let i=1;i<8;i++)stroke('#4f3f23',.6,-15+i*2,-3,-13+i*2,-5-seed(i+9)*4)
  }
 }
 // Tapered fabric around each moving pair of joints, with cuffs, folds and puttees.
 function cloth(x,y,X,Y,w,v,far,puttee=false){
  const d=Math.hypot(X-x,Y-y);pose(x,y,Math.atan2(Y-y,X-x));
  const c=far?'#534329':puttee?'#776342':khaki,hi=far?'#927143':rim;
  poly(c,[-2,-w*.86,d*.43,-w,d*.72,-v*.87,d-2,-v,d+3,-v*.57,d+2,v*.78,d*.62,v*1.1,d*.36,w*.88,-2,w,-5,w*.31],1.7);
  poly('#392719a6',[0,0,d*.5,v*.6,d*.7,v*.2,d,v*.3,d+2,v*.7,d*.62,v,d*.22,w*.77,0,w*.8],0);
  stroke(hi,1.45,0,-w*.7,d*.4,-w*.8,d*.65,-v*.7);
  if(puttee){
   for(let i=7;i<d-1;i+=5){
    const q=mix(w,v,i/d);stroke('#3e3220',1,i-2,-q*.88,i+1,q*.8);
    stroke('#be9a57',.8,i-1,-q*.7,i+1,q*.18)
   }
  }else{
   stroke(shade,1.2,d*.34,w*.7,d*.54,-v*.3,d*.47,v*.52);
   stroke('#432f1d',1,d*.8,-v*.79,d*.66,-v*.18);
   stroke(ink,1,d-4,-v,d-3,v*.73)
  }
  pop()
 }
 function leg(far,hx,hy,kx,ky,ax,ay,boot){
  cloth(hx,hy,kx,ky,15,11,far);cloth(kx,ky,ax,ay,9,6,far,true);
  pose(ax,ay,boot);
  poly('#432b1b',[-7,-5,5,-5,8,0,18,3,19,8,-7,8,-9,3]);
  stroke('#120d0b',3,-7,8,18,8);stroke('#976339',1.8,7,1,15,4);
  for(let k=0;k<3;k++)stroke('#b48e61',.9,1+k,-3+k*2,6+k,-4+k*2);
  pop()
 }
 function tunic(){
  poly('#745329',[-19,-51,-11,-65,4,-71,14,-68,22,-51,17,-15,24,7,10,11,-21,9,-26,5,-18,-17],2);
  poly('#9c7641',[-11,-54,10,-65,17,-56,19,-43,14,-23,4,-16,-15,-21],0);
  stroke('#49301c',2,-17,-31,-1,-25,13,-33);stroke('#4d321d',1.2,-16,4,-1,0,11,7);
  poly('#73502c',[-21,-57,-40,-55,-43,-42,-39,-22,-33,-17,-17,-20,-13,-39]);
  poly('#a77a41',[-41,-54,-37,-40,-23,-36,-18,-55],1.2);
  stroke('#deb269',2,-39,-51,-21,-54);
  for(let x of [-36,-23]){stroke(ink,5,x,-58,x+2,-22);stroke('#ae8a53',3,x,-58,x+2,-22);oval(x+1,-39,2,2,'#edcf8f',.7)}
  pose(-33,-58,-.19);poly('#947344',[-12,-5,16,-6,20,1,14,7,-12,6]);oval(-12,0,6,6,'#b49056',1.4);
  oval(-12,0,3,3,shade,1);stroke('#deb574',1.5,-8,-3,13,-4);stroke('#422f1d',3,-2,-5,-2,5);pop();
  for(const p of [[-19,-54,2,-17],[1,-64,-18,-17],[-21,-13,19,-16]]){
   stroke('#362619',9,...p);stroke('#b99055',6,...p);stroke('#e0b56c',1.4,...p)
  }
  for(let x of [-27,-11,8]){
   pose(x,-17,-.1);
   poly('#896235',[0,-3,14,-4,15,14,1,15]);poly('#b4874b',[-1,-2,14,-4,14,3,7,6,0,4],1);
   stroke('#e8bd74',1,1,-1,11,-2);oval(7,4,1.6,1.6,'#bc9753',.8);pop()
  }
 }
 const gx=1363,gy=387;
 const bursts=[1.30,2.84,4.64];let firing=-1;
 for(const b of bursts)if(t>=b&&t<b+.72)firing=(t-b)%.12;
 function nest(){
  const k=firing<0?0:sin(firing/.12*pi);
  pose(gx,gy);
  // Steel helmet behind the water jacket of a Maxim.
  pose(174+k,2+cos(t*5)*1.4,.07,1.55);g.scale(-1,1);
  poly('#4d5144',[-44,23,-36,3,-21,-2,6,-3,11,26]);
  poly('#35382f',[-41,22,-28,5,-6,2,5,16,10,26],0);
  stroke('#a6a388',2,-35,4,-21,0,-8,2);
  poly('#666654',[-26,4,-18,3,-10,10,-7,15,12,7,17,16,-9,25,-26,17,-30,10]);
  stroke('#aaa18b',1.5,-26,7,-15,17,-7,17,9,10);
  oval(15,10,5,6,flesh,1.1);
  pose(0,-15,.15);face(true,false);pop();pop();
  for(let s of [-1,1]){
   stroke(ink,13,94,6,94+s*48,52);stroke('#686457',7,94,6,94+s*48,52);
   stroke('#a89a79',2,93,5,93+s*48,49)
  }
  pose(4*k,0);
  poly('#34342e',[2,-5,15,-5,17,-11,89,-11,92,-17,149,-17,155,7,97,10,89,6,16,6,14,1,2,1],2.6);
  stroke('#aaa88c',3,18,-7,85,-7);stroke('#080b0c',3,21,2,85,2);
  for(let i=20;i<90;i+=15)stroke(ink,3,i,-10,i,6);
  for(let i=0;i<8;i++)stroke('#bb9254',4,119+Math.sin(i*.7)*6+i*1.8,i*5,137+Math.sin(i*.7)*6+i*1.8,i*5);
  stroke('#817966',3,96,-13,146,-13);stroke(ink,5,22,-9,22,-18);pop();pop()
 }
 const hit=3.15;
 function soldier(id,x0,y,s){
  const still=id===2,kneel=id===0;
  const dt=still?2:kneel?-1:t-hit,jerk=ease(dt/.12)*(1-ease((dt-.15)/.25)),drop=ease((dt-.21)/.73);
  const fall=ease((dt-.38)/.54),loose=ease((dt-.15)/.53);
  const times=kneel?[.36,2.03,4.11,5.82]:[1.04,2.57];
  let age=8;for(const at of times)if(!still&&t>=at)age=t-at;
  const recoil=ease(age/.05)*(1-ease((age-.05)/.18)),bolt=ease((age-.2)/.19)*(1-ease((age-.47)/.2));
  const duck=kneel?ease((t-3.15)/.28)*(1-ease((t-3.57)/.38)):0;
  const hip=mix(kneel?57:97,16,drop),x=x0+s*(drop*25-jerk*7);
  let a=mix(.28+sin(t*4+id)*.019-.055*recoil-.55*jerk+duck*.35,1.54,fall);
  const world=(xx,yy)=>[xx*cos(a)-yy*sin(a),xx*sin(a)+yy*cos(a)];
  pose(x,y,0,s);
  oval(drop*13,0,74+drop*53,9,'#180d09aa');
  bloodstain(80,4,1,(dt-.73)/.68);
  g.translate(0,-hip);
  for(const far of [true,false]){
   const [kx,ky,ax,ay,rot]=kneel?(far?[47,3,54,hip-8,0]:[0,hip-12,-44,hip-12,1.27]):far?[33,43,36,hip-8,0]:[-5,46,-39,hip-8,.04];
   leg(far,far?3:-3,0,mix(kx,far?-40:-47,drop),mix(ky,far?-15:5,drop),
    mix(ax,far?-85:-95,drop),mix(ay,far?-6:8,drop)+(far?0:21)*sin(drop*pi),mix(rot,far?1.4:1.06,drop))
  }
  const [bx,by]=world(-1,-59);
  const aim=Math.atan2(gy-y+s*(hip-by)+7*s,gx-x-s*bx);
  const r=mix(aim-.085*recoil+.16*bolt-.32*jerk+.28*duck,.065,loose);
  const rx=mix(bx,still?10:72,loose),ry=mix(by,hip+5,loose)-sin(loose*pi)*10;
  function hand(far){
   let m=far?63:34-10*bolt;
   const px=rx+m*cos(r)-3*sin(r),py=ry+m*sin(r)+3*cos(r);
   const [sx,sy]=world(far?9:-3,-57);
   const [fx,fy]=world(far?-6:10,far?-89:-37);
   const [ex,ey]=world(far?27:-10,far?-32:-25);
   const [endx,endy]=world(far?3:19,far?-115:-64);
   let X=mix(px,endx,loose),Y=mix(py,endy,loose),b=mix(ex,fx,loose),c=mix(ey,fy,loose);
   if(far){Y+=48*loose*(1-fall);c+=22*loose*(1-fall)}
   if(!far)b+=bolt*5;
   cloth(sx,sy,b,c,11,9,far);
   cloth(b,c,X-3,Y+2,8,6,far);
   oval(X,Y,7,5,flesh,1.3,-.25);
   for(let j=0;j<3;j++)stroke('#74391c',.8,X+j*2,Y-2,X+j*2+1,Y+1)
  }
  hand(true);
  pose(0,0,a);tunic();
  pose(14-15*fall,-78+bolt*3,-.09+jerk*-.44+.4*fall);face(false,dt>0);pop();pop();
  pose(rx,ry,r);rifle();pop();hand(false);
  if(blood&&dt>=0){
   pose(0,0,a);oval(3,-43,8,7,'#761510c7');
   for(let j=0;j<20;j++)oval(-9+seed(j)*21,-54+seed(j+32)*22,1+seed(j+6)*3,1.8,'#831710');pop()
  }
  if(blood&&dt>=0&&dt<.47){
   g.save();g.globalAlpha=1-ease((dt-.2)/.27);
   for(let j=1;j<22;j++){
    let vx=seed(j+2)*290+140,vy=seed(j+9)*260-155;
    oval(11-vx*dt,-44+dt*(vy+327*dt),2+seed(j)*4,1.5,j%2?'#741311':'#b62417',0,-Math.atan(vy/vx))
   }pop()
  }
  pop();
  if(age<.88){
   const xx=x+s*(rx+125*cos(r)+7*sin(r)),yy=y+s*(ry-hip+125*sin(r)-7*cos(r));
   smoke(xx+33,yy,60,age/.88,'#ebe4d7');flash(xx,yy,age,r,s*.55);
   shot(xx,yy,gx+84,gy-4,age/.18);dirt(gx+95,435,(age-.17)*1.68,.5)
  }
  if(dt>=.79&&!still)dirt(x+110,y,(dt-.79)*1.3,.63)
 }
 g.save();g.lineCap='round';g.lineJoin='round';
 smoke(744,273,129,(t*.198)%1,'#463c35');
 nest();
 pose(2590,0);g.scale(-1,1);soldier(2,1262,734,1.59);pop();
 soldier(1,790,602,1.94);
 soldier(0,179,758,2.56);
 for(const b of bursts)for(let j=0;j<6;j++){
  const age=t-b-j*.12;
  if(age<0||age>1.7)continue;
  const strike=b===2.84&&j===1;
  const x=strike?818:110+seed(j+b)*1035,y=strike?327:505+seed(j+8*b)*201;
  const direction=Math.atan2(y-gy,x-gx);
  flash(gx,gy,age,direction,.88);
  smoke(gx-38,gy,60,age/.72,'#aaa295');
  shot(gx,gy,x,y,age/.19);if(!strike)dirt(x,y,age-.19,.67)
 }
 const explosion=t-5.13;
 if(explosion>=0){
  const u=explosion,x=1147,y=506;
  oval(x,y,52,10,'#28190eca');
  dirt(x,y,u*.72,2.52);
  smoke(x,y,210,u/1.95,'#463a35',17);
  if(u<.54){
   g.globalAlpha=1-ease(u/.54);glow(x,y-67,236,'#ffbe56');
   for(let j=0;j<19;j++){
    const dx=(seed(j)-.5)*175,dy=-seed(j+7)*175;
    poly(j%3?'#ef8635':'#ffdd79',[x-22,y,x+dx*(1+u),y+dy*(1+u),x+22,y],0)
   }
   glow(x,y-31,114,'#fffcc6');g.globalAlpha=1
  }
 }
 pop()
}
