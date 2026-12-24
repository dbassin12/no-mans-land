'use strict';
(()=>{
const $=id=>document.getElementById(id),ctx=$('effects').getContext('2d'),plates=Array.from($('plates').children),choices=$('choices'), pins=$('pins'),message=$('feedback'),bar=$('progress'),report=$('result');
let mixer,serial=0,sounding=new Set(),buffers={},muted=false,paused=false,blood=true;
let S,view={},time=0,prev=0,lastFrame=0,panel=0,selected=-1,plate='',ready=false;
const pick=a=>a[Math.floor(Math.random()*a.length)], dice=n=>Math.floor(Math.random()*n);
try{blood=localStorage.getItem('NMLpreviewBlood')!=='off'}catch{}
function unlock(){
 try{
  mixer??=new(window.AudioContext||window.webkitAudioContext)();
  if(mixer.state!=='running')mixer.resume().catch(()=>{})
 }catch{}
}
function quiet(){
 serial++;
 for(const source of sounding)try{source.stop()}catch{}
 sounding.clear();$('hear').classList.remove('live')
}
function play(id,gain=.4,spoken=false,offset=0){
 if(muted||paused||!mixer||!id)return;
 const data=spoken?narrator[id]?.[1]:clips[id];if(!data)return;
 const key=(spoken?'v':'s')+id,stamp=serial;
 if(!buffers[key]){
   const bytes=Uint8Array.from(atob(data.slice(data.indexOf(',')+1)),b=>b.charCodeAt(0));
   buffers[key]=mixer.decodeAudioData(bytes.buffer).catch(()=>null)
 }
 buffers[key].then(buffer=>{
  if(!buffer||stamp!==serial||paused||muted)return;
  const src=mixer.createBufferSource(),vol=mixer.createGain();
  src.buffer=buffer;vol.gain.value=gain;src.connect(vol);vol.connect(mixer.destination);sounding.add(src);
  if(spoken)$('hear').classList.add('live');
  src.onended=()=>{sounding.delete(src);if(spoken&&stamp===serial)$('hear').classList.remove('live')};
  src.start(0,offset)
 })
}
function speak(){if(view.story&&blood)play('story',.96,false,time);else if(view.voice)play(view.voice,.98,true)}
function soldierCount(n){
 const v=String(Math.round(n));if($('nFit').textContent!==v)$('nFit').textContent=v
}
function countFit(){return 120-S.dead-S.hurt-S.sick}
function moveMeter(n){$('distance').textContent=Math.round(n)+' / 180 m';$('gauge').style.width=Math.min(100,100*n/180)+'%'}
function notice(hint,bright=false){
 message.textContent=hint||'';message.hidden=!hint;message.classList.toggle('preview',bright)
}
function addButton(node,label,fn,cl='',html=label){
 const b=document.createElement('button');b.setAttribute('aria-label',label);b.innerHTML=html;b.className=cl;
 b.onclick=()=>{
  if(!b.isConnected||paused)return;
  unlock();fn()
 };
 node.append(b);return b
}
function chooseButtons(options,confirm,lanes){
 selected=-1;
 const press=i=>{
  const opt=options[i];
  if(confirm&&i!==selected){
   selected=i;play('lock',.23);
   Array.from(choices.children).forEach((b,j)=>{b.classList.toggle('pick',i===j);b.setAttribute('aria-pressed',String(i===j))});
   Array.from(pins.children).forEach((b,j)=>b.classList.toggle('marked',i===j));
   notice('Tap '+opt.title+' again to confirm  ·  '+(opt.detail||opt.sub),true)
  }else opt.tap()
 };
 options.forEach((o,i)=>{
   const letter=lanes?'ABC'[i]:'';
   const label=o.title.replace(/^[ABC] · /,'');
   const b=addButton(choices,o.title,()=>press(i),o.gold?'gold':'',(letter?'<span class="letter">'+letter+'</span>':'')+'<span class="desc">'+label+(o.sub?'<small>'+o.sub+'</small>':'')+'</span>');
   if(o.sub)b.setAttribute('aria-description',o.sub);
   if(lanes)addButton(pins,'Route '+letter,()=>press(i),'touch','').style.top=[10.6,33.2,55.3][i]+'%'
 })
}
function actualArt(){
 const k=view.art;
 if(k==='map')return blood?'mapfx':'map';
 if(k==='side')return blood&&(!view.hit||time>=1.10)?'sidefx':'side';
 if(!blood)return ({breach:'bay',scarf:'bay',last:'bay',grapple:'bay',loss:'quiet',crossfire:'field',germanfire:'advance',volley:'defend'})[k]||k;
 return k
}
function backdrop(){
 let key=actualArt(),el=$(key);
 if(!el?.naturalWidth){
   if(el&&!el.hasAttribute('src'))el.src=el.dataset.src;
   if(plate)return;key='intro'
 }
 if(key===plate)return;plate=key;
 plates.forEach(e=>e.classList.toggle('active',e.id===key))
}
function show(o){
 quiet();view=o;panel++;time=0;prev=performance.now();lastFrame=0;
 choices.replaceChildren();pins.replaceChildren();report.hidden=true;
 $('stage').classList.toggle('opening',!!o.opening);
 $('status').textContent=o.title;$('status').hidden=!o.title;
 $('status').classList.toggle('long',o.title?.length>27);
 $('hear').disabled=!o.voice;
 $('hear').querySelector('span').textContent=muted?'Unmute':'Listen';
 $('meter').hidden=!o.meters;moveMeter(S.distance);soldierCount(countFit()-(S.defLoss||0));
 bar.hidden=!o.duration;bar.firstElementChild.style.transform='scaleX(0)';
 if(o.buttons?.length){
  choices.className='orders';chooseButtons(o.buttons,!!o.confirm,!!o.lanes);notice(o.hint)
 }else{
  choices.className='film';choices.textContent=o.hint||'';notice('')
 }
 ctx.clearRect(0,0,1672,941);backdrop();speak()
}
const opt=(title,sub,tap,detail)=>({title,sub,tap,detail});
function card(art,title,voice,hint,label,fn,sub=''){
 show({art,title,voice,hint,buttons:[{title:label,sub,tap:fn,gold:true}]})
}
function film(art,title,hint,duration,next,draw,cues=[],extra={}){
 show({art,title,hint,duration,next,draw,cues,...extra})
}
function render(){
 backdrop();ctx.clearRect(0,0,1672,941);
 const v=view,frame=panel;
 if(v.duration)bar.firstElementChild.style.transform='scaleX('+Math.min(1,time/v.duration)+')';
 if(v.cues)while(v.cues.length&&v.cues[0][0]<=time){const [,id,volume]=v.cues.shift();play(id,volume)}
 if(v.draw)v.draw(ctx,time);
 else if(v.art==='map'||v.art==='side')impact(ctx,v.art==='map'?'map':'await',time,S.route,0,blood);
 else mood10(ctx,v.mood||v.art,time);
 if(frame===panel&&v.next&&time>=v.duration)v.next()
}
function loop(ms){
 if(ready&&!paused&&ms-lastFrame>29){
  time+=Math.min(view.story?12.25:.28,Math.max(0,(ms-prev)/1000));prev=lastFrame=ms;render()
 }
 requestAnimationFrame(loop)
}
function fresh(){
 S={dead:0,hurt:0,sick:0,distance:0,shell:1,route:0,round:0,settled:false,captured:false,ammo:false,food:0,delay:0,pressure:dice(3),losses:0,log:[],short:false};
}
function home(){
 fresh();
 show({art:'intro',opening:true,title:'Western Front · 1916',buttons:[{title:'Start with voice',sub:'One class · 120 soldiers',gold:true,tap:()=>{muted=false;brief()}}]})
}
function brief(){
 show({art:'intro',title:'Take the trench',voice:'intro',hint:'Discuss each order. Tap once to preview, twice to commit.',
 buttons:[{title:'Full mission',sub:'30 min · Begin in the trenches',gold:true,tap:waiting},opt('Attack only','Skip trench life',()=>{S.short=true;orders()}),
 opt('Trench fight','Start at the corner',()=>{S.short=true;S.furthest=S.distance=180;S.round=1;casualties(19);record('Crossing','Start at the trench · 19 already hit.');corner()}),
 opt('German assault','Watch the scene',()=>breach(brief))]})
}
function decide(art,title,voice,hint,buttons,opt={}){
 show({art,title,voice,hint,buttons,confirm:true,...opt})
}
function record(title,why){S.log.push([title,why])}
function life(art,title,voice,hint,options,next){
 decide(art,title,voice,hint,options.map(([name,cost,explain,result],index)=>opt(name,cost,()=>{
  const before=countFit();const text=result();const change=before-countFit();
  record(title,name+' · '+text);
  card(art,change?change+' off duty':name,null,text,'Continue',next,countFit()+' fit for duty')
 },explain)))
}
function waiting(){
 const alert=!!dice(2);
 life('waiting','Day 1 · Hours of waiting','waiting',alert?'A sentry heard digging. The men have barely slept.':'The line is quiet. The same men have stood watch all night.',[
  ['Double sentries','More eyes · less rest','More guards can spot a raid.',()=>{S.delay+=2;S.sick+=alert?1:3;return alert?'Two sentries spotted movement. One man needs rest.':'No raid came. Three exhausted men need relief.'}],
  ['Rotate shifts','More rest · fewer eyes','Short shifts leave fewer guards.',()=>{S.sick+=alert?3:0;return alert?'A missed noise forced a long search. Three men need rest.':'Short shifts broke the boredom and kept the watch alert.'}]
 ],rats)
}
function rats(){
 const raid=!!dice(2);
 life('rats','Day 2 · Rats in the food','rats',raid?'A torn sack is spilling the last biscuits.':'Scraps lie beneath the boards. Rats return each night.',[
  ['Trap the rats','Save food tonight','Scraps will still attract rats.',()=>{S.food=raid?1:3;return 'The traps worked briefly. Food scraps drew more rats.'}],
  ['Seal the food','Clean up scraps too','Cleaning takes the whole shift.',()=>{S.food=raid?2:0;S.delay++;return raid?'Some biscuits spoiled during cleanup. The rest are sealed.':'With the scraps gone, rats found less to eat.'}]
 ],clean)
}
function clean(){
 const wash=!!dice(2);
 life('clean','Day 3 · Waste and water','clean',wash?'Runoff from the latrine has reached the well.':'Flies land on uncovered waste and then on the food.',[
  ['Boil water','Use scarce fuel','Treat water but leave the waste.',()=>{let n=wash?1:4;S.sick+=n;S.noFuel=true;return 'Boiling protected drinking water. Flies still reached food.'}],
  ['Move the latrine','Contain the waste','This cannot clean water already fouled.',()=>{let n=wash?5:1;S.sick+=n;return wash?'Moving the latrine did not clean the contaminated well.':'Covered waste kept flies away from the cooking area.'}]
 ],rain)
}
function rain(){
 const storm=!!dice(2);
 const fuel=S.noFuel?'No fuel to dry socks. ':'';
 life(storm?'boots':'flood','Day 4 · Knee-deep in mud',storm?'boots':'flood',fuel+(storm?'Another night of rain ahead.':'Water is receding. Rats gnawed a supply sack.'),[
  ['Drain the trench','Less water · slow work','Wet boots still need drying.',()=>{const n=(storm?1:2)+S.food;S.sick+=n;S.delay++;return 'Drains lowered the water. Cold and spoiled food still took a toll.'}],
  ['Change socks','Fast relief · water stays','Dry socks help until water soaks through.',()=>{const n=(storm?4:1)+S.food+Number(!!S.noFuel);S.sick+=n;return storm?'The dry socks were soaked by morning. Trench foot spread.':'The rain eased. Dry socks helped keep men on duty.'}],
  ...(!storm?[['Save the food','Less waste · wet feet','Cover supplies and leave the flooded floor.',()=>{S.sick+=3;return 'The food stayed dry. Three men developed trench foot.'}]]:[])
 ],incident)
}
function incident(){
 let next=pick(['night','signal','gas']);
 try{
  const old=localStorage.getItem('NMLincident');if(next===old)next=pick(['night','signal','gas'].filter(n=>n!==old));
  localStorage.setItem('NMLincident',next)
 }catch{}
 S.event=next;
 if(next==='night')life('night','Night patrol · Flare!','night','The patrol needs to locate the gap in the wire.',[
 ['Stay down','Lose time · stay hidden','Wait for darkness before moving.',()=>{S.delay++;S.intel=true;return 'The flare faded. Scouts mapped the opening in the wire.'}],
 ['Keep moving','Keep up · risk detection','A moving silhouette is visible.',()=>{S.pressure+=2;return 'The patrol was spotted. Enemy sentries are on alert.'}]
 ],roll);
 if(next==='signal')life('signal','Telephone line cut','signal',S.delay>=2?'Repair crews are exhausted. The road is clear.':'The road is under fire. A cable team is nearby.',[
 ['Repair the line','Reliable · takes time','Repair restores contact with the guns.',()=>{S.sick+=S.delay>=2?3:1;S.accurate=true;return 'The guns have fresh coordinates. The repair crew needs rest.'}],
 ['Send a runner','Fast · exposed','A messenger can carry only one report.',()=>{S.sick+=S.delay>=2?0:2;return 'The written order arrived. The guns must use an older map.'}]
 ],roll);
 if(next==='gas')life('gas','Gas alarm','gas','A wall blocks the next section’s view.',[
 ['Sound the rattle','Warn both sections','Be heard through the barrier.',()=>{S.sick++;return 'The rattle carried over the wall. One man was slow to mask.'}],
 ['Signal by hand','Silent · needs a clear view','The next bay may miss the signal.',()=>{S.sick+=5;return 'The next bay missed the warning. Gas put five men off duty.'}]
 ],roll)
}
function roll(){
 card('waiting','Morning roll call','rest',S.sick+' sick or exhausted before the attack.','Receive orders',orders,countFit()+' of 120 fit')
}
function orders(){
 card('orders','Order to attack','whistle','Cross 180 m. Take the trench. Expect a counterattack.','Scout the routes',routes,'One artillery barrage')
}
const tracks=['craters','gap','ruins'],names=['Craters','Wire gap','Ruins'];
function routes(){
 decide('map','Choose a route','map',S.intel?'Patrol report · One opening, directly opposite the dugout.':'Blue advances right. Fog hides the enemy position.',[
  opt('Craters','Cover · deep wire',()=>route(0),'Cover slows your men at the wire.'),
  opt('Wire gap','Fast · hidden gun?',()=>route(1),'A narrow opening bunches men together.'),
  opt('Ruins','Walls · loose rubble',()=>route(2),'Rubble slows the advance.')
 ],{lanes:true})
}
function route(i){
 S.route=i;S.pressure+=Number(S.delay>=3);
 const desc=['The craters hide you. Beyond them the wire is intact.','The gap funnels your men toward a concealed gun.','The wall shields your men. Loose bricks slow the climb.'][i];
 card(tracks[i],names[i],null,desc,'Over the top',march,'Send the first wave')
}
function casualties(hits){
 const killed=Math.floor(hits*.31);
 S.dead+=killed;S.hurt+=hits-killed;return killed
}
function march(){
 let hits=[9,15,11][S.route]+S.pressure-(S.intel?2:0),first=Math.ceil(hits*.55),fit=countFit();
 S.beforeAttack=fit;
 film('map','Over the top','Stay low. Follow the blue markers.',5,()=>{
  casualties(first);S.distance=55;
  film('side','Under fire','A machine gun opens fire.',3.5,()=>{
    casualties(hits-first);S.distance=70;
    if(blood&&S.route===1)flashScene('germanfire','The hidden gun','The gap is in full view of the German position.',fight);
    else fight()
  },(c,t)=>{impact(c,'hit',t,S.route,0,blood);soldierCount(fit-first-(hits-first)*Math.min(1,t/2.7));moveMeter(55+15*Math.min(1,t/3.5))},[[.16,'maxim',.48],[1.1,'lock',.4],[2.03,'volley',.35]],{hit:true,meters:true})
 },(c,t)=>{
   crossing(c,t,S.route,blood);impact(c,'march',t,S.route,0,blood);
   soldierCount(fit-first*Math.min(1,Math.max(0,(t-1.6)/3.4)));moveMeter(55*Math.min(1,t/5))
 },[[0,'whistle',.3],[.22,'move',.44],[.65,'boom',.45],[1.27,'maxim',.35],[2.35,'burst',.38],[3.4,'volley',.31],[4.12,'boom',.36]],{meters:true})
}
function flashScene(art,title,hint,next){
 film(art,title,hint,2.75,next,null,[[.15,art==='volley'?'volley':'maxim',.35],[1.34,'burst',.32]],{mood:'battle'})
}
function fight(){
 decide('side','Under fire','fight','You are still attacking. The enemy trench is 110 m away.',[
 opt('Take cover','Lower losses · slow',()=>charge(0),'Shelter buys time to plan.'),
 opt('Call artillery','Spend your barrage',()=>charge(1),'Shell the gun. No shells left later.'),
 opt('Push on','Fast · heavy losses',()=>charge(2),'Run through enemy fire.')
 ],{meters:true})
}
function charge(a){
 S.round=1;S.first=a;
 const i=S.route,hits=[[2,5,15],[5,4,12],[3,6,14]][i][a]-(a===1&&S.accurate?2:0);
 const meters=[[85,143,120],[95,180,180],[90,156,138]][i][a];
 if(a===1)S.shell=0;
 const title=['Take cover','Artillery support','Push on'][a];
 const cause=[['Wire blocks the far edge of the crater.','Shells cut some wire. A second belt remains.','Men are pinned against the wire.'],['The gun still covers the opening.','Shells forced the gun crew down.','The first men passed the gun under fire.'],['The walls sheltered men from the gun.','The gun fell silent. Rubble still blocks the way.','The advance bogged down among broken bricks.']][i][a];
 S.cause=cause;
 film('side',title,cause,3.1,()=>exchange(meters,hits), (c,t)=>impact(c,'order',t,i,a,blood),a===1?[[.21,'maxim',.26],[.48,'incoming',.25],[1.23,'boom',.52],[1.77,'burst',.38]]:[[.2,'maxim',.4],[1.97,'volley',.38]],{meters:true})
}
function exchange(meters,hits){
 const fit=countFit(),start=S.distance;
 film('field','The crossing','The advance continues under fire.',6.5,()=>{
  casualties(hits);S.distance=meters;S.furthest=meters;
  record('Push '+S.round,meters+' m reached · '+hits+' more hit.');
  if(meters>=180)corner();else if(blood&&S.round===1)flashScene('crossfire','Pinned down',S.cause,pressOn);else pressOn()
 },(c,t)=>{
  firefight10(c,t,blood);
  const p=Math.min(1,t/6.4);moveMeter(start+(meters-start)*p);soldierCount(fit-hits*Math.max(0,(p-.35)/.65))
 },[[.36,'volley',.3],[1.3,'maxim',.32],[2.57,'volley',.24],[2.84,'maxim',.35],[3.15,'lock',.36],[4.64,'maxim',.35],[5.13,'boom',.45],[5.82,'volley',.28]],{meters:true})
}
function pressOn(){
 let left=180-S.distance;
 const next=()=>{
  S.round++;
  const distance=S.round===2?Math.min(180,S.distance+61):180;
  S.cause=distance===180?'The last men reach the parapet.':'The last wire still holds.';
  exchange(distance,8+S.pressure+dice(4))
 };
 const arr=[opt('Keep pushing','Advance under fire',next,'Cross more ground at a cost.')];
 if(S.shell)arr.push(opt('Use barrage','Cover the final push',()=>{S.round++;S.shell=0;film('side','Last barrage','The infantry follows the shells.',3.5,()=>exchange(180,S.accurate?3:6),(c,t)=>impact(c,'order',t,S.route,1,blood),[[.45,'incoming',.32],[1.23,'boom',.48],[1.77,'burst',.37]],{meters:true})},'Use your last shells to reach the trench.'));
 arr.push(opt('Withdraw','End attack · give up ground',()=>settle(false),'Return to your original trench.'));
 decide('push',left+' m to go','push',S.cause,arr,{meters:true})
}
function corner(){
 S.reinforcing=!!dice(2);
 decide('grapple','Inside the trench','corner',
  S.reinforcing?'Boots approaching from the German support line.':'One defender. Your second man is just behind you.',[
   opt('Rush the bend','Fast · first man exposed',()=>clash(0),'Reach the corner before more men arrive.'),
   opt('Wait for backup','More support · lose time',()=>clash(1),'Risk more defenders reaching the corner.')
  ])
}
function clash(plan){
 const hits=(plan?(S.reinforcing?6:1):(S.reinforcing?2:5))+dice(2),fit=countFit();
 const why=plan?(S.reinforcing?'More defenders arrived while you waited.':'The two men reached the corner together.'):(S.reinforcing?'You got there before the reinforcements.':'The first man went in alone and fell.');
 film('bay','Hand-to-hand combat',plan?'A second man joins the struggle.':'The first man rounds the bend alone.',8,()=>{
  casualties(hits);
  record('Inside the trench',why+' '+hits+' hit in close fighting.');
  S.close=hits;S.reason=why;settle(true)
 },(g,t)=>{
   melee11(g,t,plan,blood);
   soldierCount(fit-hits*Math.min(1,Math.max(0,(t-2.8)/4.25)))
 },[[0,'grapple',.78],[1.35,'lock',.17],[4.8,'lock',.18],[6.21,'lock',.2]])
}
function breach(done){
 const seq=[
  ['breach','The counterattack','German troops drop in with spades and rifles.'],
  ['scarf','At the bend','The man in the blue scarf strikes back with his bayonet.'],
  ['last','A second rifleman','Another German fires. The man in the blue scarf is killed.']
 ];
 let last='';
 film('breach',seq[0][1],seq[0][2],12.25,done,(c,t)=>{
   const i=t<4.25?0:t<8.3?1:2,[pic,head,sub]=seq[i];
   if(last!==pic+blood){
     last=pic+blood;view.art=pic;backdrop();$('status').textContent=head;
     choices.textContent=blood?sub:['German troops break into one section.','The defenders fight at close quarters.','Men on both sides fall in the struggle.'][i]
   }
   if(!blood){melee11(c,Math.min(t*.666,8),0,false);return}
   mood10(c,'battle',t);
   const u=i===0?t-.28:t-8.44;
   if(i!==1&&u>=0&&u<.55){
     c.save();c.translate(i===0?1524:793,i===0?397:301);
     c.globalCompositeOperation='lighter';
     const size=105+112*u,g=c.createRadialGradient(0,0,2,0,0,size);
     g.addColorStop(0,'#ffcf66');g.addColorStop(.28,'#ff8c3777');g.addColorStop(1,'#ff6b1d00');
     c.globalAlpha=Math.pow(1-u/.55,4);c.fillStyle=g;c.fillRect(-size,-size,size*2,size*2);c.restore()
   }
 },[[0,'grapple',.25],[.28,'volley',.2],[4.37,'lock',.23],[8.44,'volley',.26],[10.88,'boom',.14]],{story:true})
}
function settle(won){
 S.captured=won;S.settled=true;S.distance=won?180:0;
 const pic=won?'taken':'fallback';
 record('Assault',won?'The first trench fell.':'The company withdrew from '+S.furthest+' m.');
 card(pic,won?'Trench taken':'Withdrawal complete',pic,(won?S.reason+' ':'Attack over. ')+S.dead+' killed · '+S.hurt+' wounded','Help the wounded',rescue,'Decide when to bring them back')
}
function rescue(){
 if(!S.settled)return;
 decide('rescue','Rescue the wounded','rescue',S.hurt+' wounded. Two soldiers carry each stretcher.',[
  opt('Rescue now','Risk the rescue team',()=>evacuate(true),'Faster care. Rescuers face enemy fire.'),
  opt('Wait for dark','Risk the wounded',()=>evacuate(false),'Safer crossing. Treatment comes later.')
 ])
}
function evacuate(now){
 const hit=now?(S.shell?3:1):0,die=now?0:Math.ceil(S.hurt/6);
 S.hurt+=hit-die;S.dead+=die;S.medical=now?(hit===1?'One rescuer was wounded on the crossing.':hit+' rescuers were wounded on the crossing.'):die+' died of wounds before help arrived.';
 record('Rescue',S.medical);
 film('map',now?'Rescue underway':'After dark',now?'The stretcher party carries a wounded man back.':'The wounded waited hours for help.',5.5,()=>{
  card('aidpost','At the aid post','field',S.medical,'Return to the line',problems,S.hurt+' wounded survivors')
 },(c,t)=>{
  impact(c,'map',t,S.route,0,blood);carry(c,t,S.route,blood);
  if(!now){c.fillStyle='#04133a85';c.fillRect(0,88,1672,725)}
 },[[0,'move',.38],[2.55,'move',.32]])
}
function problems(){
 if(!S.short&&S.event!=='gas'&&dice(2)){
  life('gas','Wind shifts · Gas alarm','gas','Smoke is drifting toward the next section.',[
   ['Sound the rattle','Warn the whole trench','Warn through the dividing wall.',()=>{S.sick++;return 'The sound carried around the corner. One sentry was late.'}],
   ['Use signals','Keep the line quiet','Hand signals need a line of sight.',()=>{S.sick+=4;return 'The rear bay missed the warning. Four men left the line.'}]
  ],supplies)
 }else supplies()
}
function supplies(){
 const blocked=!!dice(2);S.delivery=blocked?2:3;
 decide('supply','Supply cart stuck','supply',blocked?'A crater blocks the road. Only a small load can pass.':'The path is open for one load before the counterattack.',[
  opt('Ammunition','Strengthen one wave',()=>deliver(true),'Extra ammunition covers all three routes.'),
  opt('Bandages','Treat severe wounds',()=>deliver(false),'Medical supplies help more wounded survive.')
 ])
}
function deliver(ammo){
 S.ammo=ammo;
 if(ammo){S.hurt-=S.delivery;S.dead+=S.delivery}
 const outcome=ammo?'Extra ammunition arrived. '+S.delivery+' died of wounds.':'The wounded got dressings. No extra ammunition arrived.';
 record('Supplies',outcome);
 card('german','German counterattack',S.captured?'retake':null,outcome,'Watch the advance',enemy,S.captured?'Hold the captured trench':'Hold your original trench')
}
function enemy(){
 film('advance','The German advance','Red attacks from the right. Blue defends the left.',3.6,()=>{
  if(blood)flashScene('volley','Return fire','The defenders open fire from behind the parapet.',deployment);
  else deployment()
 },null,[[.05,'move',.55],[1.25,'burst',.43],[2.6,'boom',.4]])
}
function deployment(){
 card('defend','Hold the line','defend','Stop two waves. Five through in total forces a retreat.','Deploy',defense,countFit()+' fit · '+(S.ammo?'Extra ammunition':'Standard ammunition'))
}
function defense(){
 let first=true;
 startDefense10({fit:countFit(),held:S.captured,ammo:S.ammo,get blood(){return blood},
  sayEffect:play,breach,loss:n=>{S.defLoss=n},show:(title,buttons,draw,hint,voice)=>{
   const lanes=buttons[0]?.title?.startsWith('A ·');
   show({title,buttons,draw,hint,art:'map',lanes,voice:first?'wave':voice});
   first=false
  },end:({dead,hurt,held,breaks,summary})=>{
   S.defLoss=0;S.dead+=dead;S.hurt+=hurt;S.held=S.captured&&held;S.stopped=held;
   S.summary=summary;record('Defense',summary);
   card('loss',S.held?'Captured trench held':held?'Original line held':'Forced to retreat',null,
   'Counterattack · '+dead+' killed · '+hurt+' wounded','Zoom out',zoom,'See the cost of the attack')
  }
 })
}
function zoom(){
 const draw=(c,t)=>overview10(c,t,$(blood?'mapfx':'map'),S.held,S.dead,S.hurt);
 film('quiet','Your sector · 1916','How much land did you hold?',8.2,()=>{
  show({art:'quiet',title:'The wider front',draw:(c,t)=>draw(c,9),voice:'end',buttons:[
   opt('Replay zoom','250 m to 12 km',zoom),{title:'Final roll call',gold:true,tap:score,sub:'What did it cost?'}]})
 },draw)
}
function score(){
 show({title:'',art:'quiet'});
 report.hidden=false;
 const situation=S.held?'180 meters held':S.captured?'Captured, then lost':S.stopped?'Original line held':'Forced to retreat';
 const totals=[[countFit(),'Fit'],[S.hurt,'Wounded'],[S.dead,'Killed'],[S.sick,'Off duty']];
 report.innerHTML='<div class="panel"><div class="eyebrow">Class simulation · 120 soldiers</div><h2>'+situation+'</h2><div class="summary">'+totals.map(([n,txt])=>'<div><b>'+n+'</b>'+txt+'</div>').join('')+'</div><p>'+S.furthest+' m reached · '+(S.held?180:0)+' m held. Which decision cost the most lives?</p><div class="row"></div></div>';
 const row=report.querySelector('.row');
 addButton(row,'Review orders',()=>diary(0));addButton(row,'Replay zoom',zoom);addButton(row,'New mission',home,'gold')
}
function diary(i){
 const [title,info]=S.log[i];
 report.innerHTML='<div class="panel"><div class="eyebrow">Order '+(i+1)+' of '+S.log.length+'</div><h2>'+title+'</h2><p style="margin:1em auto">'+info+'</p><div class="row"></div></div>';
 const row=report.querySelector('.row');
 if(i)addButton(row,'Previous',()=>diary(i-1));addButton(row,'Final roll call',score);if(i<S.log.length-1)addButton(row,'Next',()=>diary(i+1),'gold')
}
function settings(){
 $('blood').textContent=blood?'Blood on':'Blood off';$('sound').textContent=muted?'Sound off':'Sound on';
 $('blood').setAttribute('aria-pressed',blood);$('sound').setAttribute('aria-pressed',!muted);
 $('full').textContent=(document.fullscreenElement||document.webkitFullscreenElement)?'Exit full screen':'Full screen';
 $('script').textContent=view.voice?narrator[view.voice][0]:'Use one board. Vote together. The game waits at each decision.'
}
function pause(){
 if(!ready||paused)return;
 paused=true;quiet();settings();$('screen').hidden=false;$('resume').focus()
}
function resume(){
 paused=false;$('screen').hidden=true;prev=performance.now();unlock();backdrop();
 $('hear').querySelector('span').textContent=muted?'Unmute':'Listen';
 if(!muted)speak();
}
$('pause').onclick=pause;$('resume').onclick=resume;
$('hear').onclick=()=>{if(!paused&&view.voice){quiet();muted=false;unlock();$('hear').querySelector('span').textContent='Listen';speak()}};
$('blood').onclick=()=>{blood=!blood;try{localStorage.setItem('NMLpreviewBlood',blood?'on':'off')}catch{}settings();backdrop();ctx.clearRect(0,0,1672,941)};
$('sound').onclick=()=>{muted=!muted;settings()};
$('reset').onclick=()=>{paused=false;$('screen').hidden=true;home()};
$('full').onclick=async()=>{
 try{
  const el=document.documentElement;
  if(document.fullscreenElement||document.webkitFullscreenElement)await(document.exitFullscreen||document.webkitExitFullscreen).call(document);
  else await(el.requestFullscreen||el.webkitRequestFullscreen).call(el);
  resume()
 }catch{$('full').textContent='Use board fullscreen'}
};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!view.opening)pause()});
document.addEventListener('fullscreenchange',settings);
const prepare=async im=>{
 if(!im.hasAttribute('src'))im.src=im.dataset.src;
 if(im.decode)await im.decode();else if(!im.complete)await new Promise((res,rej)=>{im.onload=res;im.onerror=rej})
};
async function start(){
 try{
  await prepare($('intro'));$('loading').hidden=true;ready=true;home();requestAnimationFrame(loop);
  const rest=plates.filter(x=>x.id!=='intro');
  async function prefetchScene(){while(rest.length){const el=rest.shift();try{await prepare(el)}catch{el.onerror=null}}}
  await Promise.all([prefetchScene(),prefetchScene(),prefetchScene()])
 }catch(e){
  $('loading').textContent='Could not load the battlefield. Tap to retry.';$('loading').style.pointerEvents='auto';$('loading').onclick=()=>location.reload()
 }
}
start()
})();
