// Eight-second trench encounter, deterministic even when paused or replayed.
// Both sides use the same articulated rig. plan 1 adds a second man for the first clash.
window.melee11=function(c,t,plan,blood){
 'use strict';
 const ctx=c;
 let grey=false;
 const g=ctx,pi=Math.PI,cos=Math.cos,sin=Math.sin,ink='#1c150f',khaki='#826337',shade='#483420',rim='#d4a663',flesh='#c58757';
 const clamp=n=>Math.min(1,Math.max(0,n)),ease=n=>clamp(n)**2*(3-2*clamp(n)),mix=(a,b,u)=>a+(b-a)*u;
 const seed=n=>Math.abs(sin(n*803.78)*523.2)%1;
 const pose=(x,y,a=0,s=1)=>{g.save();g.translate(x,y);g.rotate(a);g.scale(s,s)};
 const pop=()=>g.restore();
 function path(p){g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])}
 const feldgrau={'#745329':'#47504b','#9c7641':'#65716b','#826337':'#626d65','#534329':'#434941','#776342':'#48463f','#d4a663':'#a8b8af','#927143':'#79897d','#deb269':'#978364','#b99055':'#554034','#e0b56c':'#967358','#896235':'#47382b','#b4874b':'#694c37','#73502c':'#534634','#a77a41':'#7c6849'};
 function paint(col){return grey&&feldgrau[col]||col}
 function finish(col,w){g.fillStyle=paint(col);g.fill();if(w){g.lineWidth=w;g.strokeStyle=ink;g.stroke()}}
 function poly(col,p,w=1.6){path(p);g.closePath();finish(col,w)}
 function stroke(col,w,...p){path(p);g.lineWidth=w;g.strokeStyle=paint(col);g.stroke()}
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
 const pair=plan===1;
 const progress=(a,b)=>ease((t-a)/(b-a));
 const pulse=(a,b,c,d)=>progress(a,b)*(1-progress(c,d));
 const joined=progress(.02,1.35),relief=progress(3.15,4.8);
 const contact=pulse(1.02,1.35,pair?5.64:2.34,pair?5.8:2.79)+(pair?0:pulse(4.42,4.8,5.64,5.8));
 const sway=contact*(sin(t*6.4)*39+sin(t*12)*9);
 const shifted=pair?progress(2.2,5.42)*108:0;
 const scuffle=pair?pulse(2.22,2.84,3.01,3.56):0;
 const center=830+sway+shifted-65*scuffle;
 const first=pair?0:pulse(2.32,2.78,2.99,3.61);
 const final=pulse(5.64,6.14,6.42,7.19);
 const clash=pair?0:pulse(2.6,2.86,2.98,3.63);
 const win=pulse(6.01,6.22,6.37,7.11);
 const camera=4*sin(85*t)*(pulse(1.33,1.36,1.39,1.53)+pulse(6.21,6.24,6.3,6.47)+(pair?0:pulse(2.84,2.87,2.91,3.13)));
 function figure(unit,x,y,s,run,speed,age,wind,punch,help){
  const enemy=unit===2,d=enemy?-1:1;
  grey=enemy;
  const jolt=ease(age/.13)*(1-ease((age-.15)/.33));
  const fall=ease((age-.074)/.85),turn=ease((age-.18)/.71),loose=ease((age-.18)/.62);
  const lock=contact*(1-help),pace=run*2*pi,bob=cos(pace*2),knees=3+5*lock+speed*5+7*punch;
  const hip=mix(96-knees+speed*4*bob+lock*3*sin(9*t),27,fall);
  const lean=mix(.17+.21*speed+.104*lock+.19*punch+.19*help+.03*sin(t*7)-.59*jolt,-1.53,turn);
  const local=(a,b)=>[a*cos(lean)-b*sin(lean),a*sin(lean)+b*cos(lean)];
  // The camera's short impulse coincides with contact. Anchor the soles to the mud.
  const bodyX=x-d*(156*fall+17*jolt);
  pose(bodyX,y,0,s);g.scale(d,1);
  oval(-5,0,65+fall*58,9,'#20180f9d');oval(1,-1,49+fall*53,5,'#160c05ad');
  bloodstain(-74,3,.75,(age-.77)/.82);
  g.translate(0,-hip);
  for(const far of [true,false]){
   const step=(run+(far?.5:0))%1;
   const push=step<.5,up=push?0:sin((step-.5)*2*pi);
   const travel=push?31-step*124:-31*cos((step-.5)*2*pi)-16*sin((step-.5)*4*pi);
   const fx=mix((far?31:-29)+(far?6:-12)*punch,travel,speed);
   const fy=hip-9-up*speed*27;
   const ax=mix(fx,far?93:83,fall),ay=mix(fy,far?10:16,fall);
   const dx=ax-(far?2:-2),dist=Math.max(1,Math.hypot(dx,ay));
   const bend=Math.sqrt(Math.max(0,47*47-dist*dist*.25));
   const kx=ax/2+bend*ay/dist,ky=ay/2-bend*dx/dist;
   leg(far,far?2:-2,0,mix(kx,far?46:42,turn),mix(ky,far?-2:10,turn),ax,ay,mix(up*speed*.95,far?-1.24:-1.53,fall))
  }
  // Grip locations are rigidly attached to the stock. Both elbows follow the grips.
  const strain=sin(t*10)*lock;
  const rotate=mix(mix(-.37-.12*sin(pace)*speed,-1.02+.09*strain,lock),-2.62-.34*punch,wind);
  const deflect=enemy?win:unit===0?clash:0;
  const angle=mix(rotate+deflect*.87,.07,loose);
  const cx=mix(49+14*lock+speed*4*sin(pace)+18*punch-10*wind-14*jolt,28,loose);
  const cy=mix(-36-15*lock+6*strain-26*wind-2*punch+6*sin(pace)*speed,hip+4,loose);
  const grip=(far)=>{
   const u=far?19:-17;
   return [cx+u*cos(angle)-3*sin(angle),cy+u*sin(angle)+3*cos(angle)]
  };
  function arm(far){
   const [sx,sy]=local(far?8:-3,-55);
   const [px,py]=grip(far);
   const X=mix(mix(px,far?73:62,help),far?-52:-27,loose);
   const Y=mix(mix(py,far?-46:-30,help),far?2:12,loose);
   const dx=X-sx,dy=Y-sy,L=Math.max(1,Math.hypot(dx,dy));
   const b=Math.min(30,Math.sqrt(Math.max(0,34*34-L*L*.25)));
   const elbowX=(sx+X)/2-b*dy/L,elbowY=(sy+Y)/2+b*dx/L;
   cloth(sx,sy,elbowX,elbowY,11,9,far);cloth(elbowX,elbowY,X,Y,9,6,far);
   oval(X,Y,7,5,flesh,1.4,angle);
   for(let j=0;j<3;j++)stroke('#6a301c',.8,X+j*2-2,Y-2,X+j*2-1,Y+2)
  }
  arm(true);
  pose(0,0,lean);tunic();
  pose(7+4*lock-13*turn,-81+4*lock,-.14-.28*jolt+.15*turn);face(enemy,age>0);pop();
  if(blood&&age>0){
   oval(9,-59,8,6,'#771613ce');
   for(let k=0;k<10;k++)oval(seed(k+3)*16,-63+seed(k)*20,1+k%3,2,'#6e1513')
  }
  pop();
  if(unit===1&&pair){
   pose(-21,-30,-1.74,.92);g.translate(-46,0);rifle();pop()
  }else{
   pose(cx,cy,angle);g.translate(-50,0);rifle();pop()
  }
  arm(false);
  if(age>=0&&age<.42){
   const q=age/.42;
   g.save();g.globalAlpha*=1-q*q;
   for(let i=0;i<14;i++){
    const h=seed(i+6);
    oval(16-(28+112*h)*q,-58+(seed(i+31)-.64)*70*q+26*q*q,1.5+h*2,1.4,blood?'#861b14':'#ac8754',0,h-.5)
   }pop()
  }
  pop();
  if(age>.72)smoke(bodyX-93*d,y-15,113,(age-.72)/1.18,'#725339');
  if(speed>.36)smoke(x-94*d,y-20,89,(run*2)%1,'#956e49')
 }
 g.save();g.lineCap='round';g.lineJoin='round';g.translate(camera,0);
 // Ground tracks. The first man's fall clears the foreground for the relief.
 const britishX=mix(45,center-181,joined);
 const germanX=mix(1490,center+181,joined);
 const entering=clamp(sin(joined*pi)*1.8),arriving=clamp(sin(relief*pi)*1.7);
 const secondX=pair?mix(-175,center-403,joined):mix(-215,center-181,relief);
 if(pair)figure(1,secondX+45*win,764,2.44,joined*2.13,entering,-4,0,0,1-progress(6.4,7.22));
 if(!pair)figure(0,britishX,762,2.49,joined*2.09,entering,t-2.86,0,0,0);
 figure(2,germanX-47*clash,780,2.57,joined*1.67,entering,t-6.22,first,clash,0);
 if(pair||t>3.15)figure(pair?0:1,(pair?britishX:secondX)+43*win,804,2.72,
   pair?joined*1.98:relief*2.63,pair?entering:arriving,-4,final,win,0);
 pop()
};
