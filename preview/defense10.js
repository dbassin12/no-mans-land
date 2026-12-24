// The counterattack is a classroom model. Combat strength and casualties are game values.
(function(){
'use strict';
const bounds=n=>Math.max(0,Math.min(1,n)),ease=n=>bounds(n)**2*(3-2*bounds(n));
const letters='ABC',ys=[196,425,626];
const limit=5;
// The lesson, route previews and battle all use the same rules.
window.defenseForecast=function(base,enemy,gun,res,extra){
 const stops=base.map((v,i)=>v+(gun===i?5:0)+(res===i?3:0)+(extra?1:0));
 const gaps=enemy.map((v,i)=>Math.max(0,v-stops[i]));
 return {stops,gaps,thru:gaps.reduce((a,b)=>a+b,0)}
};
const shuffle=(a,rand)=>{for(let i=a.length-1;i>0;i--){let j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
function drawWave(wave,rand,heavy=false){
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
window.defenseIntel13=(deck,fit)=>{

 let at=12;
 const rand=n=>Math.floor(deck[at++]*n);
 const forecast=wave=>{
  const gap=drawWave(wave,rand,deck[48]>=.5),i=depleted(gap,fit);
  if(i>=0)gap[i]++;
  return gap
 };
 return {first:forecast(0),second:forecast(1)}
};
const ink='#191917',gold='#ffcc59',blue='#66d1ff',red='#ff6c53';
function field(g,t,state,running,blood){
 const ln=(x,y,u,v,col,w)=>{g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=col;g.lineWidth=w;g.stroke()};
 const disc=(x,y,r,col,edge=false,h=r)=>{g.beginPath();g.ellipse(x,y,r,h,0,0,Math.PI*2);g.fillStyle=col;g.fill();if(edge){g.lineWidth=2.4;g.strokeStyle=ink;g.stroke()}};
 const joint=(x,y,u,v,w,col)=>{ln(x,y,u,v,ink,w+3.8);ln(x,y,u,v,col,w)};
 const flash=(x,y)=>{disc(x,y,22,'#ffbd4a77');disc(x,y,12,'#ffb52b');disc(x,y,7,'#fff6bd')};
 g.save();g.lineJoin='round';g.lineCap='round';
 // Leave the space above the map for the persistent two-wave total.
 const total=state.through+(running&&t>=5.85&&!state.tallied?state.thru:0);
 g.fillStyle='#061525';g.strokeStyle=total>=limit-1?red:gold;g.lineWidth=2;
 g.fillRect(249,10,249,70);g.strokeRect(249,10,249,70);
 g.font='700 31px Field,sans-serif';g.textAlign='center';g.textBaseline='middle';
 g.fillStyle=total>=limit-1?'#ff977b':'#fff0d5';
 g.fillText(total+' / '+limit+' THROUGH',373,34,230);
 for(let j=0;j<limit;j++){
  g.fillStyle=j<total?red:'#375168';
  g.fillRect(262+j*46,57,39,11)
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
  const a=when>0?ease(when/.44):0,step=2*Math.PI*(f*2.55+seed*.127),wave=Math.sin(step);
  g.save();g.translate(x,y);g.scale(.91,.91);
  disc(1,2,28,'#160e0b70',false,6);
  if(a&&blood){disc(2,1,22*a,'#751518c9',false,8*a);if(when<.4)for(let h=0;h<6;h++)disc(when*(87+13*h),-55+(h*16-65)*when+180*when*when,2+h%3,'#a7161b')}
  const hip=(1-a)*(32+2.1*Math.cos(2*step))+a*8;
  g.translate(0,-hip);g.rotate(a*1.42);
  for(let k of [1,-1]){
   let foot=-21*wave*k,fy=hip-3-15*Math.max(0,k*Math.cos(step)),knee=foot*.39-11+7*k*Math.cos(step);
   foot=foot*(1-a)-a*5*k;fy=fy*(1-a)+a*(34+6*k);knee=knee*(1-a)-a*6;
   joint(k*3,0,knee,13,10,k>0?'#474942':'#686b5b');
   joint(knee,13,foot,fy,8,'#554336');joint(foot,fy,foot-8,fy,6,'#36271e')
  }
  g.rotate(-(.42+.04*wave)*(1-a));joint(0,-1,-1,-24,24,'#696f61');
  joint(14,-24,15,-7,12,'#70523b');joint(11,-24,15,-24,8,'#977042');
  ln(9,-29,-3,-4,'#443623',5);ln(8,-29,-4,-4,'#b4a181',2);joint(-10,-2,11,-2,6,'#53402f');
  // Let the rifle drop into the mud instead of pointing up from a fallen body.
  g.save();g.translate(-3+7*a,-16);g.rotate(-a*1.28);
  joint(0,0,-44,11,4,'#724b30');joint(-45,11,-60,15,2,'#7e7d77');g.restore();
  joint(1,-23,11,-13,8,'#747b71');joint(11,-13,-7,-14,7,'#636958');disc(-6,-13,4,'#c28b5b',true);
  joint(-10,-20,-26,-10,7,'#6c6d5e');disc(-26,-10,4,'#d6a278',true);
  disc(-3,-35,10,'#d1996a',true);ln(-11,-35,-7,-35,ink,2);
  disc(-2,-42,13,'#484f49',true,11);joint(-16,-40,11,-40,3,'#777e72');joint(5,-37,10,-35,6,'#4b534b');ln(-10,-46,1,-49,'#989c8e',2.5);
  g.restore();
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
   const tags=[i===state.gun?'GUN':'',i===state.res?'RESERVES':'',i===state.wall?'WALL':''].filter(Boolean);
   if(tags.length)badge(533,y-55,277,tags.join(' + '),gold,30,gold);
   badge(533,y,277,'CAN STOP '+state.stops[i],blue,36,blue);
   badge(985,y,245,n+' ATTACKING','#ffa38f',35,red);
   // Keep the forecast on the same line as the two numbers. A two-line
   // classroom prompt otherwise hides part of the bottom route's forecast.
   g.fillStyle='#081827f7';g.fillRect(1265,y-77,387,149);
   badge(1458,y-29,357,breach?n+' − '+state.stops[i]+' = '+breach+' THROUGH':'ALL STOPPED',breach?'#ffb090':'#bbec9d',35,breach?'#ff9262':'#9eca90');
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
   const x=1410+Math.floor(j/4)*47-Math.min(1,clock/speed)*(1210+Math.floor(j/4)*47)+10*Math.sin(j*3.4)-36*ease(when/.4);
   const h=y+45+depth+(i===0?34:0)+Math.sin(clock*2.5+seed)*6;
   man(x,h,seed,clock,when,when>=0);
   if(!survives)fire(i===state.gun?364:282,y-5,x,h-39,when+.165,.165)
  }
  if(i===state.gun&&t>1.21&&t<4.92){
   const b=Math.floor(t*8);
   fire(364,y-7,Math.max(466,1420-202*t),y+14*Math.sin(b*5),t-b/8,.126)
  }
  if(t>=5.85)badge(1434,y-(i===1?25:0),317,letters[i]+' · '+(breach?breach+' THROUGH':'STOPPED'),breach?'#ffae98':'#c4f99c',34,breach?red:'#b8dc90')
 }
 g.restore()
}
window.startDefense10=function(api){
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
  const gaps=drawWave(wave,rand,api.heavy);
  state={base:base.slice(),enemy:base.map((n,i)=>n+gaps[i]),gun:-1,res:-1,extra:false,through:breaks};
  // Casualties take one rifle group off duty. A small wave remains beatable without extra ammunition.
  const i=depleted(gaps,api.fit-dead-hurt);
  if(i>=0){
   state.base[i]=Math.max(2,state.base[i]-1)
  }
  if([0,1,2].includes(api.wall)){state.wall=api.wall;state.base[api.wall]++}
  choose('gun')
 }
 function choose(what){
  totals();
  const gun=what==='gun',val=gun?5:3;
  const options=labels.map((label,i)=>({
   title:label,
   sub:(gun?'Gun':'Reserves')+' +'+val+' · '+Math.max(0,state.gaps[i]-val)+' through here',
   detail:letters[i]+' would stop '+Math.min(state.enemy[i],state.stops[i]+val)+' of '+state.enemy[i]+'. '+Math.max(0,state.gaps[i]-val)+' through.',
   tap:()=>{
    api.sayEffect('lock',.36);state[what]=i;
    if(gun)choose('res');else check()
   }
  }));
  api.show('Wave '+(wave+1)+'/2 · '+(gun?'Place the gun':'Send reserves'),options,fieldPaint,
   gun?'Where is the biggest gap? Tap a route for the machine gun (+5).':
    'Gun at '+letters[state.gun]+'. Send reserves (+3) to any route, even '+letters[state.gun]+'.','place13',false)
 }
 function check(){
  totals();
  const total=breaks+state.thru;
  const thru=state.thru;
  const options=[
   {title:'Start wave',sub:total>=limit?'Start now and you lose':'Lock in · '+(thru===1?'1 gets through':thru+' get through'),tap:run},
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
  const result=total>=limit?'5 or more means retreat.':wave?'Under 5. You hold the trench.':'5 across both waves means retreat.';
  api.show('Wave '+(wave+1)+'/2 · Check orders',options,fieldPaint,
   (state.extra?'Ammo on for this wave. ':'')+forecast+result,mag?'checkAmmo':'checkPlain',!state.explained);
  state.explained=true
 }
 function run(){
  if(state.extra)mag--;
  const queue=[[.07,'move',.33],[.65,'boom',.42],[1.28,'maxim',.4],[2.3,'burst',.31],[3.32,'volley',.31],[4.15,'boom',.42]];
  let ended=false;
  api.show('Counterattack · '+(wave+1)+'/2',[],(g,t)=>{
   if(ended)return;
   while(queue.length&&queue[0][0]<=t){const [,id,v]=queue.shift();api.sayEffect(id,v)}
   field(g,t,state,true,api.blood);
   if(typeof window.impact==='function'&&t<5.6)window.impact(g,'march',t,state.gun,0,api.blood);
   if(t>=6.35){ended=true;resolve()}
  },'Red advances from the right. Hold the blue trench.')
 }
 let seenBreach=false;
 function resolve(){
  if(state.thru&&!seenBreach){seenBreach=true;api.breach(()=>tally(true));return}
  tally(false)
 }
 function tally(close){
  breaks+=state.thru;
  const hits=Math.min(Math.max(0,api.fit-dead-hurt),2+state.thru+wave+(close?2:0));
  const killed=Math.min(hits,Math.max(close?3:0,Math.floor((hits+wave)/3)));
  dead+=killed;hurt+=hits-killed;api.loss(dead+hurt);
  state.through=breaks;state.tallied=true;
  api.report?.({wave:wave+1,gun:state.gun,res:state.res,extra:state.extra,through:state.thru,killed,hurt:hits-killed});
  const held=breaks<limit,done=!held||wave===1;
  const gaps=state.gaps.map((n,i)=>n?letters[i]+' ('+n+')':'').filter(Boolean);
  const reason=gaps.length?'Through '+gaps.join(', ')+'. '+(held?(done?'Both waves fought off.':'Five in total breaks the line.'):'The company must retreat.'):'No one got through. Shellfire still caused casualties.';
  const next=()=>{
   if(done){
    api.end({dead,hurt,held,breaks,summary:held?(api.held?'Two waves stopped. The captured trench held.':'Two waves stopped. The original trench held.'):'The counterattack forced a retreat.'})
   }else{wave++;prepare()}
  };
  api.show('Wave '+(wave+1)+'/2 · '+(held?'Line held':'Line lost'),
   [{title:done?'See results':'Next wave',sub:killed+' killed · '+(hits-killed)+' wounded',tap:next}],
   (g,t)=>field(g,6.4,state,true,api.blood),reason)
 }
 prepare()
}
})();
