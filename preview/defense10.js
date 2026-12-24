// The counterattack is a classroom model. Combat strength and casualties are game values.
(function(){
'use strict';
const bounds=n=>Math.max(0,Math.min(1,n)),ease=n=>bounds(n)**2*(3-2*bounds(n));
const letters='ABC',ys=[196,425,626];
const retreatAt=three=>three?12:5;
// The lesson, route previews and battle all use the same rules.
window.defenseForecast=function(base,enemy,gun,res,extra){
 const stops=base.map((v,i)=>v+(gun===i?5:0)+(res===i?3:0)+(extra?1:0));
 const gaps=enemy.map((v,i)=>Math.max(0,v-stops[i]));
 return {stops,gaps,thru:gaps.reduce((a,b)=>a+b,0)}
};
const shuffle=(a,rand)=>{for(let i=a.length-1;i>0;i--){let j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
function drawWave(wave,rand,heavy=false,classic=true,short=false){
 // All final patterns bring 25 attackers, including the base of 11.
 // After shelling even a wall, gun, reserves and ammunition stop at most 22.
 if(wave===2){
  const rush=[[6,4,4],[5,5,4],[6,5,3],[7,4,3]];
  return shuffle(rush[rand(rush.length)].slice(),rand)
 }
 // A health-focused class must still have a path to victory. These pools
 // account for the lost rifle group and for short games having no wall.
 if(wave&&!classic){
  const patterns=short?[[5,3,1],[8,1,0],[4,2,2],[6,3,0]]:
    heavy?[[6,4,1],[5,5,1],[4,3,3],[9,1,1]]:[[5,4,1],[7,2,1],[4,4,1],[6,3,1]];
  return shuffle(patterns[rand(patterns.length)].slice(),rand)
 }
 if(wave&&heavy){
  const reinforced=[[7,5,0],[5,6,1],[5,4,3],[9,3,0]];
  return shuffle(reinforced[rand(4)].slice(),rand)
 }
 const patterns=wave?[[5,4,1],[7,2,0],[4,4,1],[6,3,1]]:[[4,3,1],[5,2,1],[6,2,0],[5,4,0]];
 return shuffle(patterns[rand(patterns.length)].slice(),rand)
}
function depleted(gaps,fit){
 return fit<95&&gaps.reduce((sum,n)=>sum+Math.max(0,n-3),0)<3?gaps.indexOf(Math.max(...gaps)):-1
}
window.defenseIntel13=(deck,fit,classic=false)=>{

 let at=12,attackers;
 const rand=n=>Math.floor(deck[at++]*n);
 const forecast=wave=>{
  const gap=drawWave(wave,rand,deck[48]>=.5,classic),i=classic?depleted(gap,fit):Math.floor(deck[20+wave]*3);
  if(!wave)attackers=gap.map((n,j)=>n+[4,3,4][j]);
  if(i>=0)gap[i]++;
  return gap
 };
 return {first:forecast(0),second:forecast(1),attackers}
};
const ink='#191917',gold='#ffcc59',blue='#66d1ff',red='#ff6c53';
function field(g,t,state,running,blood){
 const ln=(x,y,u,v,col,w)=>{g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=col;g.lineWidth=w;g.stroke()};
 const disc=(x,y,r,col,edge=false,h=r)=>{g.beginPath();g.ellipse(x,y,r,h,0,0,Math.PI*2);g.fillStyle=col;g.fill();if(edge){g.lineWidth=2.4;g.strokeStyle=ink;g.stroke()}};
 const joint=(x,y,u,v,w,col)=>{ln(x,y,u,v,ink,w+3.8);ln(x,y,u,v,col,w)};
 const flash=(x,y)=>{disc(x,y,22,'#ffbd4a77');disc(x,y,12,'#ffb52b');disc(x,y,7,'#fff6bd')};
 g.save();g.lineJoin='round';g.lineCap='round';
 const limit=retreatAt(state.three),step=226/limit;
 const total=state.through+(running&&t>=5.85&&!state.tallied?state.thru:0);
 g.fillStyle='#061525';g.strokeStyle=total>=limit-1?red:gold;g.lineWidth=2;
 g.fillRect(249,10,249,70);g.strokeRect(249,10,249,70);
 g.font='700 31px Field,sans-serif';g.textAlign='center';g.textBaseline='middle';
 g.fillStyle=total>=limit-1?'#ff977b':'#fff0d5';
 g.fillText(total+' / '+limit+' THROUGH',373,34,230);
 for(let j=0;j<limit;j++){
  g.fillStyle=j<total?red:'#375168';
  g.fillRect(261+j*step,57,step-3,11)
 }
 g.beginPath();g.rect(0,86,1672,722);g.clip();
 g.fillStyle=running?'#1e1c2860':'#08172540';g.fillRect(0,86,1672,722);
 // Left-facing red chevrons cover the baked-in arrows pointing out of our trench.
 for(let i=0;i<3;i++){
  const y=ys[i],ysign=[218,439,639][i],xsign=i===1?1179:1202;
  g.save();g.translate(xsign,ysign);g.fillStyle='#251c18';
  g.beginPath();g.moveTo(-59,0);g.lineTo(-16,-28);g.lineTo(45,-28);g.lineTo(45,28);g.lineTo(-16,28);g.closePath();g.fill();
  for(let j=0;j<3;j++){const x=-42+j*25-((t*46)%25);g.globalAlpha=Math.sin(Math.PI*(j+1-((t*46)%25)/25)/3);ln(x+15,-10,x+1,0,red,6);ln(x+1,0,x+15,10,red,6)}
  g.restore();
  if(i===state.res){
    for(let n=0;n<3;n++){
     const x=78+29*n,v=y+73+Math.sin(n*2+t*3)*2;
     disc(x,v+1,19,ink,false,15);disc(x,v-3,15,'#aa8042',true,10);ln(x-16,v,x+16,v,'#ddaf65',3);disc(x-3,v-26,9,blue,true)
    }
  }
  if(i===state.gun){
   const x=301;
   for(let j=0;j<3;j++){disc(x-25+j*25,y+23,20,'#b4945b',true,11);ln(x-35+j*25,y+20,x-13+j*25,y+19,'#eac983',2)}
   joint(x,y,x-23,y+16,5,'#6e6559');joint(x,y,x+17,y+16,5,'#716c5e');
   joint(x-22,y-5,x+12,y-5,18,'#525650');joint(x+10,y-6,x+55,y-6,11,'#767c75');joint(x+56,y-6,x+65,y-6,4,'#464842');
   ln(x+10,y-9,x+53,y-9,'#cbc6ab',2);disc(x,y-34,9,blue,true);
  }
 }
 function man(x,y,seed,f,when,fall){
  // Each figure has a fixed stride, posture and landing. All motion is a
  // function of the wave clock so pause and replay never advance the deck.
  const {sin,cos,sqrt}=Math;
  const pick=n=>{const k=sin(seed*5.73+n*19.63+8.27)*863.41;return k-Math.floor(k)};
  const blend=(a,b,q)=>a+(b-a)*q;
  // Invert j*19 + lane*31 to recover the column without touching wave order.
  const number=(seed*18)%31,lane=(seed-19*number)/31;
  const mode=(number*3+lane*2)%5,dir=mode===1||mode===4?1:-1;
  const age=Math.max(0,when),speed=.56+.21*pick(1);
  const u=age/speed,down=ease(u),buckling=ease(u/.54),sprawl=ease((u-.24)/.78);
  const pitch=dir*(1.505+pick(2)*.217);
  const lean=-.23-.22*pick(3);
  const stride=2*Math.PI*(f*(2.44+.28*pick(4))+pick(5));
  // The same runner can be at the edge before his start, moving, or
  // braced at the trench. The original camera clock is never rescheduled.
  const moving=ease(f/.18)*(1-ease((f-4.25-.15*(number%3)-(state.practice?.38:0))/.2));
  const load=sin(stride)*moving,runTilt=lean+.053*load;
  const jerk=sin(Math.PI*bounds(u/.46))*(mode===2?-.14:.28);
  const thud=sin(Math.PI*bounds((u-.86)/.35))*2.1;
  const tuck=mode===2||mode===4;
  const rot=blend(runTilt,pitch,ease((u-(tuck?.19:.04))/(tuck?.79:.9)))+jerk;
  // A few metres of lateral variation while running. At rest keep bodies
  // clear of the unit labels printed between the three practice lanes.
  const sidestep=7*sin(Math.PI*bounds(f/4.45))*sin(2.75*f+seed);
  const margin=state.practice&&lane<2?Math.min(0,(lane?487:281)-y):0;
  const dx=down*(dir*7-5*pick(8)),dy=sidestep*(1-down)+down*(pick(9)*13-7+margin);
  const hip=blend(32-2.5*cos(2*stride)*moving-2*pick(12),8,.59*buckling+.41*down)+thud;
  const c=cos(rot),s=sin(rot);
  const size=.87+.12*pick(13);
  const uniform=['#767762','#6f7464','#676c5f','#787868'][Math.floor(4*pick(14))];
  const hide='#574231',skin=['#c38e68','#d39f73','#c89c77'][seed%3];
  const point=(a,b)=>[dx+c*a-s*b,dy-hip+s*a+c*b];
  const link=(a,b,w,col)=>joint(a[0],a[1],b[0],b[1],w,col);
  const ball=(a,r,col)=>disc(a[0],a[1],r,col,true);
  // Solve the two connected bones to keep each knee or elbow bent as the
  // corresponding foot or hand reaches a fixed contact point.
  function bend(from,to,len,side){
   const x=to[0]-from[0],y=to[1]-from[1],d=Math.max(.01,Math.hypot(x,y));
   const r=side*sqrt(Math.max(0,len*len-.25*d*d))/d;
   return [from[0]+x*.5-y*r,from[1]+y*.5+x*r]
  }
  g.save();g.translate(x,y);g.scale(size,size);
  disc(dx+2,dy+2,23+24*down,'#160f0e8e',false,6+down*5);
  if(age>0&&blood){
   const stain=ease((u-.41)/1.07);
   if(stain>0){
    disc(dx+dir*16,dy+1,23*stain,'#74161bc4',false,8*stain);
    disc(dx+dir*30,dy+3,10*stain,'#74161bba',false,5*stain)
   }
   if(age<.39)for(let h=0;h<6;h++){
    const a=age/.39,b=pick(50+h);
    disc(a*(21+b*45),-46-(b*34+14)*a+64*a*a,1.5+1.2*pick(h+76),'#931b1c')
   }
  }
  function leg(side){
   const near=side===1;
   const cycle=load*side,lift=moving*Math.max(0,side*cos(stride));
   const origin=[dx+3*side*(1-down),dy-hip+side*1.8*down];
   const boot=[side*(13-11*moving)-18*cycle+7*lift, -4-lift*(13+6*pick(20))];
   const knee=bend(origin,boot,18,1);
   // Falling feet lag the torso. One knee folds in and the other leg
   // straightens, with projected depth giving a new silhouette on each hit.
   const folded=(mode===2||mode===3&&near||near===(pick(6)>.52));
   const len=folded?21+8*pick(21):32+4*pick(22);
   const off=(near?1:-1)*(4+8*pick(near?23:24));
   const kn=[blend(knee[0],dx-dir*(folded?9:17),.4*buckling+.6*sprawl),
             blend(knee[1],dy-5+off*.68-(folded?(tuck?12:6):0),.49*buckling+.51*sprawl)+4*sin(Math.PI*buckling)];
   const ft=[blend(boot[0],dx-dir*len,sprawl),blend(boot[1],dy+off-4,sprawl)-sin(Math.PI*sprawl)*(near?4:13)];
   const toe=[ft[0]+blend(-8,dir*3+off*.24,sprawl),ft[1]+blend(1+lift*6,near?6:-5,sprawl)];
   link(origin,kn,10,near?uniform:'#52584e');
   link(kn,ft,8,near?'#675441':'#514536');
   link(ft,toe,6,'#3e3028');
   if(near)ln(kn[0],kn[1],ft[0],ft[1],'#9d896b',1.1)
  }
  leg(-1);leg(1);
  // The rifle tumbles independently as the hands let go.
  const swing=moving*sin(2*stride+.63*pick(31)),lift=pick(32);
  const grip=point(-8,-17+1.8*swing);
  const drop=ease((u-.16)/.69),axis=blend(-.32*moving-.23*lift+.055*swing,(pick(33)-.5)*.55,drop);
  const stock=[blend(grip[0],-12+54*pick(34),drop),blend(grip[1],dy+9+6*pick(35),drop)-5*sin(Math.PI*drop)];
  const shaft=(n,h=0)=>[stock[0]-n*cos(axis)-h*sin(axis),stock[1]-n*sin(axis)+h*cos(axis)];
  const farHand=shaft(19);
  const rearHand=shaft(1);
  function arm(near){
   const shoulder=point(near?2:-4,-22);
   const side=near?1:-1;
   const q=ease((u-(near?.16:.09))/.74);
   const hand=near?rearHand:farHand;
   const along=near?(pick(38)*37+2):(36+18*pick(39));
   const palm=[blend(hand[0],dx+dir*along,q),blend(hand[1],dy-5+side*(5+9*pick(near?40:41)),q)];
   const elbow=bend(shoulder,palm,13.7,near?-1:-.62);
   const elbowLand=near?[dx+dir*(9+19*pick(42)),dy+3+7*pick(43)]:[dx+dir*31,dy-12-4*pick(45)];
   const jointAt=[blend(elbow[0],elbowLand[0],q),blend(elbow[1],elbowLand[1],q)];
   link(shoulder,jointAt,8,near?uniform:'#4f594d');
   link(jointAt,palm,7,near?'#797c68':'#555c4b');
   ball(palm,3.85,skin)
  }
  arm(false);
  g.save();g.translate(dx,dy-hip);g.rotate(rot);
  joint(0,-1,-1,-24,22,uniform);
  joint(14,-24,15,-6,12,'#725336');joint(11,-24,15,-24,8,'#987649');
  ln(10,-29,10,-21,'#483323',2);ln(16,-20,16,-9,'#493829',2.2);
  ln(-9,-26,4,-26,'#948c71',2.3);
  ln(9,-27,-5,-4,'#332c25',5);ln(8,-27,-5,-4,'#c3ad82',2);
  joint(-10,-2,10,-2,5,'#4d3d2d');
  disc(-5,-3,3.4,'#8c6d47',true);
  if(blood&&age>0)disc(-4,-18,4.5,'#741d1c');
  g.restore();
  link(shaft(-7),shaft(29),4.2,'#745035');
  link(shaft(29),shaft(49),2,'#888e84');
  ln(...shaft(4,-1.5),...shaft(35,-1.5),'#a49477',1.4);
  arm(true);
  const head=point(-4,-35),hc=head[0],hy=head[1]+4*down*(dir>0?1:-1);
  g.save();g.translate(hc,hy);g.rotate(rot*.77);
  disc(0,0,9,skin,true,10);disc(-8,1,2.9,skin);
  ln(-8,0,-5,0,ink,1.9);
  ln(-8,4,-5,4,'#814d39',1.8);
  if(pick(30)>.41)ln(-8,2,-4,3,'#4d3324',2);
  if(pick(7)>.43&&age>.067){
   ln(-4,-7,1,-7,'#463529',5);ln(1,-7,5,-4,'#463529',6)
  }
  ln(4,-6,6,1,'#432d22',5);
  g.restore();
  // Some helmets stay on. Others shear off, strike the ground, bounce
  // briefly and settle to one side of the body.
  const fly=pick(7)>.43&&age>.067;
  let hx=hc+7*s+1,hy2=hy-8*c,tilt=rot*.62;
  if(fly){
   const h=bounds((age-.067)/(.58+.16*pick(15)));
   const b=bounds((age-.067-(.58+.16*pick(15)))/.26);
   const l=ease(h/.38),travel=(pick(16)>.57?1:-1)*(56+12*pick(17));
   const start=-14-7*pick(3);
   hx=blend(hx,start+(travel-start)*h+Math.sign(travel)*9*b,l);
   hy2=blend(hy2,-64-52*h+109*h*h+dy-35*b*(1-b),l);
   tilt=blend(tilt,-.4+Math.sign(travel)*((2.3+2*pick(18))*h+.68*b),l)
  }
  if(fly)disc(hx,dy+3,12,'#180e0b8b',false,4);
  g.save();g.translate(hx,hy2);g.rotate(tilt);
  disc(0,-1,12,'#484f49',true,9);
  joint(-14,1,11,1,2.7,'#777e72');joint(6,2,10,5,4,'#4b534b');
  ln(-8,-4,-1,-8,'#adb094',2);
  g.restore();g.restore();
  if(!fall)disc(x-10,y-91,8.8,red,true)
 }
 const badge=(x,y,w,text,tone,size=32,border='#fdd488')=>{
  g.fillStyle='#071829f7';g.strokeStyle=border;g.lineWidth=2.5;
  g.fillRect(x-w*.5,y-27,w,54);g.strokeRect(x-w*.5,y-27,w,54);
  g.fillStyle=tone;g.textAlign='center';g.textBaseline='middle';g.font='700 '+size+'px Field, sans-serif';
  g.fillText(text,x,y,w-14)
 };
 for(let i=0;i<3;i++){
  const y=ys[i],n=state.enemy[i],breach=state.gaps[i];
  if(!running){
   const tags=[i===state.struck?'HIT -1':'',i===state.gun?'GUN':'',i===state.res?'RESERVES':'',i===state.wall?'WALL':''].filter(Boolean);
   if(tags.length)badge(533,y-55,Math.min(530,277+Math.max(0,tags.length-2)*101),tags.join(' · '),state.struck===i?'#ffb38f':gold,30,gold);
   badge(533,y,277,'CAN STOP '+state.stops[i],blue,36,blue);
   badge(985,y,245,n+' ATTACKING','#ffa38f',35,red);
   // Keep the forecast on the same line as the two numbers. A two-line
   // classroom prompt otherwise hides part of the bottom route's forecast.
   g.fillStyle='#081827f7';g.fillRect(1265,y-77,387,149);
   badge(1458,y-29,357,breach?n+' - '+state.stops[i]+' = '+breach+' THROUGH':'ALL STOPPED',breach?'#ffb090':'#bbec9d',35,breach?'#ff9262':'#9eca90');
   for(let j=0;j<n;j++){
    const x=1458+(j-(n-1)*.5)*Math.min(33,344/Math.max(1,n-1)),py=y+40;
    const passes=j<breach;
    disc(x,py,17,'#171d1d',true,12);disc(x,py-1,13,passes?red:'#657063',true,10);ln(x-15,py+2,x+14,py+2,passes?'#ffb090':'#a2a68e',3);disc(x-6,py-15,8,passes?red:'#94aab2',true)
   }
   continue
  }
  const fire=(x,Y,X,H,u,du=.16)=>{
   if(u<0||u>=du)return;
   const p=bounds(u/du),q=bounds(p-.22);
   if(p<.4)flash(x,Y);
   ln(x+(X-x)*q,Y+(H-Y)*q,x+(X-x)*p,Y+(H-Y)*p,'#ff932a',6);
   ln(x+(X-x)*q,Y+(H-Y)*q,x+(X-x)*p,Y+(H-Y)*p,'#fff9af',2.5)
  };
  for(let j=0;j<n;j++){
   const seed=j*19+i*31;
   const begin=.12+(j%4)*.24+i*.11,speed=4.45+j%3*.15;
   const depth=(j%3-1)*43+Math.floor(j/3)*6;
   const live=Math.max(0,t-begin),survives=j<breach;
   const hitAt=1.13+((j*7+i*4)%12)*.235;
   const when=survives?-1:live-hitAt;
   const clock=when>0?hitAt:Math.min(speed,live);
   const crossing=(state.practice||state.rush)&&survives;
   const entry=crossing?ease((live-speed+.56)/.94):0;
   const ahead=1410+Math.floor(j/4)*47-Math.min(1,clock/speed)*(1210+Math.floor(j/4)*47)+10*Math.sin(j*3.4)-36*ease(when/.4);
   const laneY=y+45+depth+(i===0?34:0)+Math.sin(clock*2.5+seed)*6;
   const pos=[2,1,3,0,6,5,7,4][j]??j;
   const x=state.rush?ahead+(76+pos%4*65-ahead)*entry:ahead-entry*(127-j*105);
   const h=state.rush?laneY+entry*(y+(i===0?32:0)+22+(pos%2)*23+Math.floor(pos/4)*51-laneY):laneY+entry*(6-38*j);
   if(entry>0&&!state.rush){
    g.save();g.globalAlpha=entry;
    disc(x-10,h-39,47,'#5b131adb',false,64);
    g.lineWidth=5;g.strokeStyle=red;g.stroke();g.restore()
   }
   man(x,h,seed,crossing?Math.min(live,speed+.38):clock,when,when>=0);
   if(!survives)fire(i===state.gun?364:282,y-5,x,h-39,when+.165,.165)
  }
  if(i===state.gun&&t>1.21&&t<4.92){
   const b=Math.floor(t*8);
   fire(364,y-7,Math.max(466,1420-202*t),y+14*Math.sin(b*5),t-b/8,.126)
  }
  if(state.rush&&i===state.gaps.indexOf(Math.max(...state.gaps))&&t>=4.6){
   // Highlight the pocket where the next story takes place.
   g.save();g.globalAlpha=ease((t-4.6)/.72);
   badge(538,y-44,337,letters[i]+' · OVERRUN','#ffe7cb',36,red);
   g.fillStyle=red;g.beginPath();g.moveTo(337,y-44);g.lineTo(369,y-68);g.lineTo(369,y-20);g.fill();g.restore()
  }
  if(t>=5.85)badge(1434,y-(i===1?25:0),317,letters[i]+' · '+(breach?breach+' THROUGH':'STOPPED'),breach?'#ffae98':'#c4f99c',34,breach?red:'#b8dc90')
 }
 g.restore()
}
// Optional practice replays the same wave after each tap. No game supplies,
// casualty counters, random draws or timers are touched by this renderer.
window.practice17=function(g,t,swapped,ammo,blood,three=false){
 const base=[4,3,4],enemy=[4,8,8],gun=swapped?1:2,res=swapped?2:1;
 const state={base,enemy,gun,res,through:0,practice:true,three,...window.defenseForecast(base,enemy,gun,res,ammo)};
 const clock=Math.min(6.4,Math.max(0,t));
 field(g,clock,state,true,blood);
 if(clock<5.6&&typeof window.impact==='function')window.impact(g,'march',clock,gun,0,blood);
 // Leave the three running lanes open. Show firepower before the action
 // and keep it visible after the men have crossed for a direct comparison.
 g.save();
 g.font='700 32px Field, sans-serif';g.textAlign='center';g.textBaseline='middle';
 const label=(x,y,w,text,color)=>{
  g.fillStyle='#071829f7';g.strokeStyle=color;g.lineWidth=2;
  g.fillRect(x-w/2,y-24,w,48);g.strokeRect(x-w/2,y-24,w,48);
  g.fillStyle=color;g.fillText(text,x,y,w-18)
 };
 for(let i=0;i<3;i++){
  const y=[128,331,537][i],unit=gun===i?'GUN':res===i?'RESERVES':'RIFLES';
  label(513,y,345,letters[i]+' · '+unit+' · CAN STOP '+state.stops[i],blue);
  label(975,y,217,enemy[i]+(clock>=5.85?' ATTACKED':' ATTACKING'),'#ffa38f')
 }
 g.restore();
 return state.thru
};
window.startDefense10=function(api){
 const three=!!api.three,last=three?2:1,limit=retreatAt(three);
 const number=()=> (wave+1)+'/'+(last+1);
 const rand=n=>api.rand?api.rand(n):Math.floor(Math.random()*n);
 const labels=['A · Craters','B · Wire gap','C · Ruins'];
 const base=[4,3,4];
 let dead=0,hurt=0,breaks=0,wave=0,mag=api.ammo?1:0,state;
 const fieldPaint=(g,t)=>{
  if(typeof window.impact==='function')window.impact(g,'map',t,0,0,api.blood);
  field(g,t,state,false,api.blood)
 };
 function totals(){
  Object.assign(state,window.defenseForecast(state.base,state.enemy,state.gun,state.res,state.extra))
 }
 function prepare(){
  const gaps=drawWave(wave,rand,api.heavy,!api.bombard,![0,1,2].includes(api.wall));
  state={three,rush:wave===2,base:base.slice(),enemy:base.map((n,i)=>n+gaps[i]),gun:-1,res:-1,extra:false,through:breaks};
  // Older saves retain their original defense arithmetic. In new missions
  // the strike takes a rifle group off the line before the class deploys.
  const i=api.bombard?api.target(wave):depleted(gaps,api.fit-dead-hurt);
  if(i>=0){
   state.base[i]=Math.max(2,state.base[i]-1)
  }
  if([0,1,2].includes(api.wall)){state.wall=api.wall;state.base[api.wall]++}
  if(!api.bombard){choose('gun');return}
  state.struck=i;
  const loss=state.shellHits=Math.min(2+wave,Math.max(0,api.fit-dead-hurt-(three?6+(2-wave)*4:0)));
  const killed=state.shellDead=Math.min(loss,wave);
  api.bombard(wave,i,loss,killed,()=>{
   dead+=killed;hurt+=loss-killed;api.loss(dead+hurt);
   choose('gun')
  })
 }
 function choose(what){
  totals();
  const gun=what==='gun',val=gun?5:3;
  const warn=wave===2&&gun&&!state.warned;
  if(warn){
   const best=Math.min(...labels.flatMap((_,a)=>labels.map((_,b)=>
    window.defenseForecast(state.base,state.enemy,a,b,!!mag).thru)));
   state.canHold=breaks+best<limit
  }
  const options=labels.map((label,i)=>({
   title:label,
   sub:(gun?'Gun':'Reserves')+' +'+val+' · '+Math.max(0,state.gaps[i]-val)+' through here',
   detail:letters[i]+' would stop '+Math.min(state.enemy[i],state.stops[i]+val)+' of '+state.enemy[i]+'. '+Math.max(0,state.gaps[i]-val)+' through.',
   tap:()=>{
    api.sayEffect('lock',.36);state[what]=i;
    if(gun)choose('res');else check()
   }
  }));
  api.show('Wave '+number()+' · '+(gun?'Place the gun':'Send reserves'),options,fieldPaint,
   wave===2&&gun?'25 attacking · '+letters[state.struck]+' hit (−1). '+(state.canHold?'Keep the total below 12.':'Cover the retreat. Limit losses.'):
   (state.extra?'Ammo on. ':'')+(gun?(state.shellHits?'Shells hit '+letters[state.struck]+' (−1 defense). Place the gun (+5).':'Where is the biggest gap? Tap a route for the machine gun (+5).'):
    'Gun at '+letters[state.gun]+'. Send reserves (+3) to any route, even '+letters[state.gun]+'.'),warn?(state.canHold?'last22':'rush22'):'place13',warn)
  if(gun)state.warned=true
 }
 function check(){
  totals();
  const total=breaks+state.thru;
  const thru=state.thru;
  const options=[
   {title:'Start wave',sub:total>=limit?(three?'Retreat · '+total+' through':'Start now and you lose'):'Lock in · '+(thru===1?'1 gets through':thru+' get through'),tap:run},
   {title:'Move units',sub:'Place gun and reserves again',tap:()=>{state.gun=state.res=-1;choose('gun')}}
  ];
  if(mag){
   const after=window.defenseForecast(state.base,state.enemy,state.gun,state.res,!state.extra).thru;
   const change=thru+' → '+after+' through';
   options.push({title:state.extra?'Undo ammo':'Use extra ammo',
    sub:(state.extra?'Remove bonus':'+1 per route')+' · '+change,
    tap:()=>{state.extra=!state.extra;check()}})
  }
  const forecast=wave?breaks+' earlier + '+thru+' now = '+total+' through. ':thru+' through this wave. ';
  const incoming=6+Number(state.wall===undefined)-(mag&&!state.extra?3:0);
  const result=three?
   (total>=limit?(breaks>=limit?'Cover the retreat.':'12 means retreat.'):
     wave===last?'Under 12. You hold the line.':
     wave===1?(total+incoming>=limit?'Wave 3 adds at least '+incoming+'. You risk retreat.':'Wave 3 adds at least '+incoming+'. Stay under 12.'):
     '12 in 3 waves means retreat.'):
   total>=limit?'5 or more means retreat.':wave?'Under 5. You hold the trench.':'5 across both waves means retreat.';
  api.show('Wave '+number()+' · Check orders',options,fieldPaint,
   (state.extra?'Ammo on for this wave. ':'')+forecast+result,mag?'checkAmmo':'checkPlain',!state.explained);
  state.explained=true
 }
 function run(){
  if(state.extra)mag--;
  if(api.advance)api.advance(wave,attack);else attack()
 }
 function attack(){
  const queue=[[.07,'move',.33],[.65,'boom',.42],[1.28,'maxim',.4],[2.3,'burst',.31],[3.32,'volley',.31],[4.15,'boom',.42]];
  let ended=false;
  api.show('Counterattack · '+number(),[],(g,t)=>{
   if(ended)return;
   while(queue.length&&queue[0][0]<=t){const [,id,v]=queue.shift();api.sayEffect(id,v)}
   field(g,t,state,true,api.blood);
   if(typeof window.impact==='function'&&t<5.6)window.impact(g,'march',t,state.gun,0,api.blood);
   if(t>=6.35){ended=true;resolve()}
  },wave===2?'25 Germans charge. Your men can stop '+(25-state.thru)+'. '+state.thru+' will get through.':'Red advances from the right. Hold the blue trench.')
 }
 let seenBreach=false;
 function resolve(){
  if(!state.thru){tally(false);return}
  const first=!seenBreach;
  seenBreach=true;
  api.breach(choice=>tally(first,choice),{
    wave:wave+1,first,gaps:state.gaps.slice(),through:state.thru,
    // Reserve a party for each later vote and shelling. At the limit, cap
    // incidental losses equally for both alternatives before scoring the vote.
    available:Math.max(0,api.fit-dead-hurt-(three?[18,11,0][wave]:0))
  })
 }
 function tally(close,choice){
  // One ledger for every path. Artillery has already left the fit count.
  // A class vote supplies all further losses in a breached wave. Old saves
  // with no vote keep their original arithmetic and order indices.
  if(state.tallied)return;
  breaks+=state.thru;
  const shell=state.shellHits||0,prior=state.shellDead||0;
  const remaining=Math.max(0,api.fit-dead-hurt);
  let hits,killed;
  if(choice){
    const r=choice.chosen;
    hits=shell+Math.min(remaining,r.killed+r.hurt);
    killed=prior+Math.min(hits-shell,r.killed)
  }else{
    hits=Math.min(remaining+shell,2+state.thru+wave+(close?2:0));
    killed=Math.min(hits-shell+prior,Math.max(prior,close?3:0,Math.floor((hits+wave)/3)))
  }
  dead+=killed-prior;hurt+=hits-killed-(shell-prior);api.loss(dead+hurt);
  state.through=breaks;state.tallied=true;
  api.report?.({wave:wave+1,gun:state.gun,res:state.res,extra:state.extra,through:state.thru,killed,hurt:hits-killed,choice});
  const held=breaks<limit,done=wave===last||(!three&&!held);
  const gaps=state.gaps.map((n,i)=>n?letters[i]+' ('+n+')':'').filter(Boolean);
  const reason=three?
    (gaps.length?'Through '+gaps.join(', ')+'. ':'No one got through. ')+
     (done?(held?'The Germans took the bend. You held the line.':'12 or more in total. The company retreats.'):
       held?(wave===1?'25 Germans are coming. Stay under 12 in total.':'12 in 3 waves means retreat.'):'The line is lost. Cover the withdrawal.'):
   gaps.length?'Through '+gaps.join(', ')+'. '+(held?(done?'Both waves fought off.':'Five in total breaks the line.'):'The company must retreat.'):state.shellHits?'No one got through. Shellfire hit '+state.shellHits+' defenders at '+letters[state.struck]+'.':'No one got through. Shellfire still caused casualties.';
  const next=()=>{
   if(done){
    api.end({dead,hurt,held,breaks,summary:three?
     breaks+' through in three waves. '+(held?'The Germans overran a section but the company held the line.':'The company had to retreat.'):held?(api.held?'Two waves stopped. The captured trench held.':'Two waves stopped. The original trench held.'):'The counterattack forced a retreat.'})
   }else{wave++;prepare()}
  };
  const buttons=[{title:done?'See results':'Next wave',sub:(state.shellHits?'Wave total · ':'')+killed+' killed · '+(hits-killed)+' wounded',tap:next}];
  if(done&&three&&!held&&api.retry)buttons.push({title:'Retry defense',sub:'Replay these three waves',tap:api.retry});
  const results=()=>api.show('Wave '+number()+' · '+(held?'Line held':'Line lost'),
   buttons,
   (g,t)=>field(g,6.4,state,true,api.blood),reason);
  if(choice)api.outcome(choice,results);else results()
 }
 prepare()
}
})();
