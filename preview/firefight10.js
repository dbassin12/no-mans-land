// A single clock drives movement, impacts, audio cues and both HUD counters.
// Each movement is a path along the ground, so a halted soldier cannot skate.
function crossingPlan17(action,route,round,start,end,hits,variant=0){
 const full=end===180, offset=route*12+Math.floor(variant*18);
 const scripts={
  cover:['Take cover','Get below the gun. Fire back from cover.',7.3,[.23,1.52,3.83,5.8],[],[[3.15,2],[4.86,0],[6.71,2]]],
  shell:['Call artillery','The men wait for the shells to silence the gun.',8.25,[.18,1.05],[[1.69,1280,451],[2.37,1540,413],[3.28,1417,438]],[]],
  push:['Push on','The company runs across open ground under fire.',7.6,[.6,1.91,3.24,4.8,6.08],[],[]],
  bound:['Keep pushing','One section covers the other. Then they switch.',7.4,[.47,2.06,3.8,5.6],[],[[.18,2],[1.54,2],[4.56,0],[6.58,0]]],
  dash:['Last stretch','The last group rushes the parapet.',6.45,[.6,2.21,3.87,5.25],[],[[.1,0]]],
  barrage:['Last barrage','The men follow the shells across the last stretch.',7.6,[.24],[[.98,927,484],[1.84,1159,457],[2.65,1375,434],[3.45,1525,409]],[]],
  withdraw:['Withdraw','One rifleman covers the others as they fall back.',6,[.84,2.41,4.27],[],[[.27,0],[1.9,0]]]
 };
 const [title,hint,duration,bursts,shells,shots]=scripts[action];
 const cues=bursts.map(b=>[b,'maxim',.33]).concat(shots.map(([b])=>[b,'volley',.31]));
 for(const [b] of shells)cues.push([b-.74,'incoming',.19],[b,'boom',.44]);
 const retreat=action==='withdraw',cover=action==='cover',shell=action==='shell',bound=action==='bound',dash=action==='dash',push=action==='push',barrage=action==='barrage';
 if(push||dash)cues.push([.02,'whistle',.22]);
 const steps=cover?[.08,1.05]:shell?[3.34,5.51]:bound?[.17,3.38,5.21]:retreat?[.23,2.7]:barrage?[1.61,4.04]:[.14,2.52,5.23];
 steps.forEach(at=>cues.push([at,'move',.27]));
 // Each visible man represents part of a company. The tally includes the full company.
 const strikes=hits<=0?[]:shell||barrage?[[0,1]]:cover?[[1,1]]:bound?[[1,1],[3,3]]:dash?[[1,3],[2,1]]:[[1,1],[3,2]];
 for(const [j] of strikes)cues.push([bursts[j]+.36,'lock',.18]);
 const lanes=[[542,503,1.04],[317,595,1.21],[129,722,1.6],[-89,653,1.32]];
 const actors=lanes.map(([x,y,z],i)=>{
  const strike=strikes.find(([j,k])=>k===i),at=strike?bursts[strike[0]]+.36:Infinity;
  const target=full?[1528,1290,1110,813][i]:[1114,947,725,479][i];
  let from=x+offset*(i%2?1:-1),to=target,go=.08+i*.24,stop=duration-.1-i*.09,down=false,turn=Infinity;
  if(cover){
   to=[892,700,319,51][i]+offset;go=[0,.28,.18,.05][i];stop=[2.36,2.8,1.94,2.13][i];down=true;
   if(i===3)from=-140
  }else if(retreat){
   from=[674,1168,828,431][i];to=[-136,-190,-190,-160][i];
   go=[2.64,.03,.41,.16][i];stop=[5.98,5.45,4.95,3.03][i];turn=i===0?2.44:0
  }else if(bound){
   from=[637,378,122,5][i];to=[full?1410:1096,804,full?1225:880,720][i];
   go=[0,.24,2.85,2.46][i];stop=[3.85,4.6,7.31,6.97][i];down=i===0;
  }else if(shell||barrage){
   go=(shell?3.46:1.56)+i*.29;stop=duration-.08-i*.11;
   if(shell&&!full){to=[1250,994,1000,635][i];down=i===0||i===2}
  }else if(dash){go=[1.13,.15,.7,0][i];from=[466,642,225,23][i]}
  else if(push){from=[530,395,157,-75][i];to=[full?1585:1148,1024,1265,full?1192:826][i];down=!full}
  return {i,from,to,y,z,go,stop,at,down,turn,fire:shots.filter(p=>p[1]===i).map(p=>p[0])}
 });
 return {action,route,round,start,end,hits,variant,title,hint,duration,bursts,shells,shots,strikes,actors,cues:cues.sort((a,b)=>a[0]-b[0])}
}

// Dirt clods rise on separate arcs and the smoke blows past the impact point.
function shellBurst17(g,x,y,age,z=1,seed=0){
 if(age<-.52||age>5.25)return;
 const rand=i=>Math.abs(Math.sin(76.178*i+seed*1.6+2)*788.187)%1;
 const oval=(x,y,w,h,col,a=0)=>{g.beginPath();g.ellipse(x,y,w,h,a,0,Math.PI*2);g.fillStyle=col;g.fill()};
 g.save();g.translate(x,y);g.scale(z,z);
 if(age<0){
  g.translate(-age*436,age*811);g.rotate(-1.078);
  const tail=g.createLinearGradient(0,0,124,0);tail.addColorStop(0,'#ffe297');tail.addColorStop(1,'#f9e0b600');
  oval(55,0,66,3,tail);oval(0,0,11,4,'#291e16');g.restore();return
 }
 const a=age,heat=Math.max(0,1-a/.78);
 if(heat){
  const rad=238+136*a,L=g.createRadialGradient(0,-37,2,0,-37,rad);
  L.addColorStop(0,'#ffffe7');L.addColorStop(.4,'#ffac38cb');L.addColorStop(1,'#fe762100');
  g.globalAlpha=heat;oval(0,-37,rad,rad,L);
  for(let i=0;i<18;i++){
   const angle=rand(i)*2.9+.12,r=(71+rand(i+4)*182)*(.42+1.8*a);
   g.save();g.rotate(-angle);g.beginPath();g.moveTo(-4,-14);g.lineTo(r,0);g.lineTo(-4,14);
   g.fillStyle=i%2?'#ffaf3c':'#ffef99';g.fill();g.restore()
  }
 }
 for(let i=0;i<34;i++){
  const k=rand(i+4),v=rand(i+21),q=rand(i+61),lift=1-Math.exp(-a*(2.6+k));
  let X=(k-.49)*(118+v*232)*lift-a*(20+v*22),Y=-(23+v*162)*lift-a*(17+q*14);
  let R=9+lift*(20+q*56)+a*12;
  g.globalAlpha=Math.min(1,a*7)*Math.max(0,1-a/(3.6+1.6*v))*.91;
  const m=g.createRadialGradient(X,Y-R*.27,0,X,Y,R);
  m.addColorStop(0,i%3?'#54483c':'#8a7f6d');m.addColorStop(.61,i%2?'#382f2a':'#493c32');m.addColorStop(1,'#42362c00');
  oval(X,Y,R,R,m)
 }
 if(heat){
  // Tongues of flame and a soft, uneven glow follow the first flash.
  const fire=g.createRadialGradient(0,-29,0,0,-29,126);
  fire.addColorStop(0,'#ffffdd');fire.addColorStop(.33,'#ffc749d0');
  fire.addColorStop(.58,'#e56115a1');fire.addColorStop(1,'#e8490e00');
  g.globalAlpha=heat;oval(0,-29,137,105,fire);
  for(let j=0;j<28;j++){
   const w=4+rand(j+300)*11,dx=(rand(j+380)-.5)*184;
   const h=(26+rand(j+270)*159)*(1-Math.abs(dx)/130)*heat;
   g.globalAlpha=heat*(.51+rand(j+110)*.48);
   g.beginPath();g.moveTo(dx-w,0);g.lineTo(dx*(1.25+rand(j+10)*.32)+16*Math.sin(j),-h);
   g.lineTo(dx+w,-8);g.closePath();g.fillStyle=j%3?'#ff8a21':'#fff4a2';g.fill()
  }
 }
 if(a<1.76)for(let i=0;i<72;i++){
   const k=rand(i+107),v=rand(i+121),q=rand(i+161);
   const X=(k-.5)*(363+272*v)*a,Y=a*(565*a-227-v*706);
   if(Y>16)continue;
   g.globalAlpha=Math.max(0,1-a*.57);oval(X,Y,1.4+q*7,1.2+q*2.3,i%5?'#2f2117':'#d99446',i+q*a*20)
 }
 g.restore()
}
function firefight10(ctx,t,blood,plan){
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
 const {action,actors,bursts,strikes,shells,route,variant,duration}=plan;
 const gx=1363,gy=383;
 const duck=shells.length?ease((t-shells[0][0]+.27)/.35):plan.end===180?ease((t-duration+.75)/.53):0;
 let firing=-1;
 for(const b of bursts)if(t>=b&&t<b+.53)firing=(t-b)%.133;
 function nest(){
  const k=firing<0?0:sin(firing/.12*pi);
  pose(gx,gy);
  // Steel helmet behind the water jacket of a Maxim.
  g.save();g.beginPath();g.rect(66,-110,240,152);g.clip();pose(174+k,2+cos(t*5)*1.4+76*duck,.07-.28*duck,1.55);g.scale(-1,1);
  poly('#4d5144',[-44,23,-36,3,-21,-2,6,-3,11,26]);
  poly('#35382f',[-41,22,-28,5,-6,2,5,16,10,26],0);
  stroke('#a6a388',2,-35,4,-21,0,-8,2);
  poly('#666654',[-26,4,-18,3,-10,10,-7,15,12,7,17,16,-9,25,-26,17,-30,10]);
  stroke('#aaa18b',1.5,-26,7,-15,17,-7,17,9,10);
  oval(15,10,5,6,flesh,1.1);
  pose(0,-15,.15);face(true,duck>.2);pop();pop();pop();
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
 // The track has short, smooth acceleration ramps and a constant-speed middle.
 const travel=(a,u)=>{
  const p=clamp((u-a.go)/(a.stop-a.go)),k=.076;
  return (p<k?p*p/(2*k):p>1-k?1-k-(1-p)**2/(2*k):p-k*.5)/(1-k)
 };
 function point(a,u){
  const dt=u-a.at,fallen=dt>0,front=a.i===1||a.i===0,attitude=front?1:-1;
  const f=travel(a,Math.min(u,a.at)),x=mix(a.from,a.to,f);
  const buckle=ease((dt-.08)/.38),fall=ease((dt-.22)/.55);
  const jolt=ease(dt/.085)*(1-ease((dt-.11)/.32)),roll=ease((dt-.11)/.8);
  const speed=ease((u-a.go+.075)/.27)*(1-ease((u-a.stop+.23)/.32))*(1-buckle);
  const down=(1-ease((u-a.go+.31)/.44)+Number(a.down)*ease((u-a.stop+.32)/.43))*(1-buckle);
  const phase=Math.abs(x-a.from)/a.z/104+.215*a.i;
  const flinch=bursts.reduce((k,b)=>k+ease((u-b-.12)/.17)*(1-ease((u-b-.41)/.35)),0)*(1-fall);
  const bob=(1-cos(phase*4*pi))*3*speed;
  const h=mix(mix(88-6*speed-bob,54,down)-flinch*5,front?20:28,buckle*.59+fall*.41);
  const shift=32*ease(dt/.38)+attitude*19*roll;
  return {x:x+a.z*shift,y:a.y,z:a.z,u,phase,fall,fallen,buckle,jolt,down,h,speed,front,flinch,dt}
 }
 function arm(ax,ay,bx,by,far){
  const dx=bx-ax,dy=by-ay,len=Math.max(.01,Math.hypot(dx,dy));
  const d=Math.sqrt(Math.max(1,32**2-len*len*.25));
  const ex=(ax+bx)*.5-dy/len*d,ey=(ay+by)*.5+dx/len*d;
  cloth(ax,ay,ex,ey,10.8,9,far);cloth(ex,ey,bx,by,9,6,far);
 }
 function hand(x,y,angle){
  pose(x,y,angle);oval(0,0,6.5,5.1,flesh,1.3);
  for(let j=-2;j<=2;j+=2)stroke('#7f4427',.86,j-1,-3,j+1,1);pop()
 }
 function soldier(a){
  const {i,z,at,fire}=a,p=point(a,t),{x,y,phase,fall,buckle,jolt,down,h,speed,front,flinch,dt}=p;
  let shotAge=20;for(const b of fire)if(t>=b)shotAge=t-b;
  const recoil=ease(shotAge/.044)*(1-ease((shotAge-.05)/.19));
  const aim=fire.reduce((v,b)=>Math.max(v,ease((t-b+.54)/.41)*(1-ease((t-b-.35)/.42))),0);
  const cycle=2*pi*phase,turn=a.turn===0?1:ease((t-a.turn+.104)/.21);
  const dir=turn<.5?1:-1;
  const prone=front?1.49:-1.45,lean=mix(.145+.265*speed+.118*down+flinch*.22-jolt*.39-.065*aim,prone,fall);
  pose(x,y,0,z);g.scale(dir,1);
  oval(8,1,47+58*fall,7+2*fall,'#23160f69');oval(5,2,33+56*fall,4,'#100b08a3');
  if(fall>.6)bloodstain(front?54:-55,0,.83,dt-.5);
  // Each boot stays on the ground through the support phase. The knee
  // follows the hip/ankle triangle, including a low braced kneeling pose.
  function lower(far){
   const f=(phase+(far?.5:0))%1,swing=f<.5?0:sin((f-.5)*pi*2);
   const dx=f<.5?26-f*104:-26+52*ease((f-.5)*2);
   const ax=mix(far?21:-23,dx,speed),ay=-10-(26+7*cos(cycle))*swing*speed;
   let ex=mix(ax,far?45:-45,down),ey=mix(ay,far?-10:-11,down);
   let boot=mix(swing*(1.12+.28*cos(cycle))*speed,far?0:1.24,down);
   const vx=ex,vy=ey+h,d=Math.max(.01,Math.hypot(vx,vy));
   const r=Math.sqrt(Math.max(0,45*45-d*d/4));
   let kx=mix(ex/2+r*vy/d,far?47:1,down),ky=mix((ey-h)/2-r*vx/d,far?-52:-11,down);
   if(dt>0){
    const q=far?fall:buckle*.46+fall*.54;
    const end=front?(far?[-36,-12,-79,-12,1.46]:[-21,-9,-65,-26,1.17]):(far?[39,-16,81,-11,-.87]:[20,-58,55,-16,-.96]);
    const drag=sin(pi*fall);
    kx=mix(kx,end[0],q);ky=mix(ky,end[1],q);ex=mix(ex,end[2],q);ey=mix(ey,end[3]-drag*(far?22:10),q);boot=mix(boot,end[4],q)
   }
   if(f>.49&&f<.85&&speed>.25){
    for(let j=1;j<8;j++){
     const q=(f-.49)*2.76;g.globalAlpha=1-q;
     oval(-27-72*q*seed(j+2),-sin(q*pi)*(2+seed(j+10)*15),2+seed(j)*2,1.2,j%2?'#8b5835':'#452918',0,q*3)
    }g.globalAlpha=1
   }
   leg(far,0,-h,kx,ky,ex,ey,boot)
  }
  lower(true);lower(false);
  const tx=sin(lean),ty=cos(lean);
  const shoulder=[tx*56,-h-ty*56],head=[tx*79+ty*7,-h-ty*79+tx*7];
  // Keep the stock under the cheek and pivot around the butt when aiming.
  const aimAngle=Math.atan2(gy-y-z*(shoulder[1]+2),gx-x);
  const weapon=mix(.10+.065*sin(cycle)+.13*down,aimAngle+.051,aim)-.066*recoil;
  let bx=shoulder[0]-18+aim*12-5*recoil,by=shoulder[1]+16-aim*12+sin(cycle)*speed*3;
  const grip=(l,dy)=>[bx+l*cos(weapon)-dy*sin(weapon),by+l*sin(weapon)+dy*cos(weapon)];
  const loose=ease((dt-.04)/.55),near=grip(34,2),far=grip(64,2);
  const pull=ease((shotAge-.21)/.18)*(1-ease((shotAge-.46)/.2));
  near[0]-=7*pull;near[1]-=7*pull;
  const free=(v,X,Y)=>[mix(v[0],X,loose),mix(v[1],Y,loose)];
  const [nx,ny]=free(near,front?36:-36,front?-11:-32);
  const extended=free(far,front?110:-99,-7);
  const len=Math.max(1,Math.hypot(extended[0]-shoulder[0],extended[1]-shoulder[1])/63);
  const [fx,fy]=extended.map((q,j)=>shoulder[j]+(q-shoulder[j])/len);
  arm(...shoulder,fx,fy,true);
  g.save();
  if(fall>.08&&!front){g.beginPath();g.rect(-140,-222,300,230);g.clip()}
  pose(0,-h,lean);tunic();pop();g.restore();
  const settledHead=front?-22:-23;
  pose(head[0],mix(head[1],settledHead,fall),mix(lean*.49-.07*aim,front?1.01:-1.62,fall)-jolt*.13);face(false,dt>0);pop();
  if(loose<.9)hand(fx,fy,weapon);
  let mx=grip(125,-7);
  if(dt>.045){
   // Release the rifle from its world-space position. It lands separately
   // from the shoulders, with a small rebound as the stock strikes earth.
   const q=clamp((dt-.045)/.82),land=ease(q),bounce=Math.max(0,1-Math.abs((dt-.95)/.09));
   const startPose=point(a,at),palm=sin(.145+.26*startPose.speed+.118*startPose.down)*56;
   const px=mix(palm+28,front?68:48,land),py=mix(-startPose.h-29,-3,q*q)-bounce*5;
   pose(px,py,mix(.14,front?-.08:.068,land)+sin(q*pi)*(front?-.62:.85)-bounce*.12);
   g.translate(-45,-1);rifle();pop()
  }else{
   pose(bx,by,weapon);rifle();pop();
   if(shotAge<1){
    flash(...mx,shotAge,weapon,.61);smoke(...mx,39,shotAge,'#ede0c6',6)
   }
  }
  arm(...shoulder,nx,ny,false);hand(nx,ny,weapon);
  if(dt>0&&blood){
   pose(0,-h,lean);g.globalAlpha=ease(dt/.15)*.8;
   oval(8,-38,8,11,'#73190f',0,.42);oval(4,-28,4,9,'#82180f');pop();
   if(dt<.42)for(let j=0;j<13;j++){
    g.globalAlpha=1-dt/.42;
    oval(6-dt*(148+seed(13+j)*211),-h-37+dt*(seed(j)*232-107)+dt*dt*216,1+seed(3+j)*3,1.3,'#8d2516',0,dt*j)
   }
  }
  pop();
  if(shotAge<.52){
   const u=shotAge/.244;
   shot(x+dir*mx[0]*z,y+mx[1]*z,gx+65,gy+11,u);
   dirt(gx+76,gy+32,shotAge-.246,.4)
  }
  if(dt>.44&&dt<1.82)dirt(x+(front?45:-48)*z,y,dt-.49,.42)
 }
 function ridge(a){
  // A lip of cover in front of the men. The sightline remains clear above it.
  const v=a.to+47*a.z;
  pose(v,a.y-3,0,a.z);
  oval(0,1,109,6,'#24180ea5');
  if(route===2){
   for(let j=0;j<5;j++)for(let k=0;k<6-j;k++){
    pose(-71+26*k+j*15,-4-j*10,(seed(k*6+j)-.5)*.14);
    poly(k%2?'#73402e':'#965338',[-13,-5,12,-5,13,4,-12,5],1);
    stroke('#c4845c',1.5,-12,-4,11,-4);pop()
   }
  }else{
   for(let j=0;j<23;j++){
    const X=(seed(j+13)-.5)*156,Y=-4-(1-Math.abs(X)/90)*(20+seed(j+3)*21),w=10+seed(j+31)*15;
    poly(j%2?'#412c21':'#513726',[X-w,2,X-w*.72,Y+5,X-3,Y-2,X+w*.6,Y+2,X+w,2],.9);
    stroke('#986e49',1.6,X-w*.74,Y+4,X-3,Y-1,X+w*.4,Y+3)
   }
   oval(0,2,97,3,'#291e17')
  }
  pop()
 }
 g.save();g.lineJoin='round';g.lineCap='round';
 // The Maxim sits on the planked gap in all three terrain plates.
 nest();
 for(const [j,b] of bursts.entries())for(let k=0;k<4;k++){
  const now=b+.133*k,age=t-now;
  if(age<0||age>1.82)continue;
  const entry=strikes.find(([index])=>index===j),hit=entry&&k===1;
  const candidates=actors.filter(a=>a.at>now&&point(a,now).x<1250);
  const target=hit?actors[entry[1]]:candidates[(j+k)%candidates.length]||actors[0];
  const p=point(target,now+.227);
  const X=hit?p.x+16*p.z:Math.max(93,Math.min(1220,p.x+147+(seed(j+k*19)-.5)*365));
  const Y=hit?p.y-(p.h+41)*p.z:p.y+14;
  flash(gx,gy,age,Math.atan2(Y-gy,X-gx),.62);
  smoke(gx,gy,35,age/.72,'#ccc3a8',5);shot(gx,gy,X,Y,age/.227);
  if(!hit)dirt(X,Y,age-.227,.79)
 }
 for(let i=0;i<shells.length;i++){
  const [s,x,y]=shells[i];shellBurst17(g,x,y,t-s,i===shells.length-1?1.2:.93,i+route)
 }
 for(const j of [0,1,3,2]){
  soldier(actors[j]);
  if(action==='cover'&&j!==1)ridge(actors[j])
 }
 g.restore();
 const survivors=actors.filter(a=>a.at===Infinity);
 const distance=survivors.reduce((s,a)=>s+travel(a,t),0)/survivors.length;
 const loss=strikes.reduce((s,[j])=>s+ease((t-bursts[j]-.27)/.29),0)/Math.max(1,strikes.length);
 return {distance,loss}
}
