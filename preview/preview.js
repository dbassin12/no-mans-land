'use strict';
(()=>{
const $=id=>document.getElementById(id),ctx=$('effects').getContext('2d'),plates=Array.from($('plates').children),choices=$('choices'), pins=$('pins'),message=$('feedback'),bar=$('progress'),report=$('result');
let mixer,serial=0,sounding=new Map(),buffers={},muted=false,paused=false,blood=true;
let S,view={},time=0,prev=0,lastFrame=0,panel=0,selected=-1,plate='',ready=false;
const reduceMotion=!!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
const terrain=['crater17','gap17','ruin17'];
let classPace=true,lastVoteSave=0;
try{classPace=localStorage.getItem('nml.classPace')!=='off'}catch{}
const vote=window.classVote13({$,canTap:()=>ready&&!paused,toggle:()=>{
 if(restoring||!view.timer)return;
 if(selected>=0)notice(vote.waiting()?view.buttons[selected].detail+' · Preview only':'Vote now · Tap '+view.buttons[selected].title+' again to confirm',true);
 checkpoint()
}});
vote.setEnabled(classPace);
try{
 blood=localStorage.getItem('NMLpreviewBlood')!=='off';
 muted=localStorage.getItem('NMLpreviewMute')==='on'
}catch{}
function setMute(val){
 muted=val;try{localStorage.setItem('NMLpreviewMute',muted?'on':'off')}catch{}
}
const soundscape=window.classMix();
let musicOn=true,ambientOn=true;
try{musicOn=localStorage.getItem('NMLmusic')!=='off';ambientOn=localStorage.getItem('NMLatmos')!=='off'}catch{}
// A blocked audio context is normal on a newly opened classroom board.
// The dedicated button unlocks it without advancing or starting a mission.
const titleSound=$('titleSound');
let titleOn=true;
function titlePlaying(){
 return titleOn&&!muted&&(musicOn||ambientOn)&&!paused&&!document.hidden&&mixer?.state==='running'
}
function titleLabel(){
 titleSound.hidden=!view.opening;
 if(!view.opening)return;
 const playing=!!titlePlaying();
 const label=!musicOn&&!ambientOn?'Audio settings':muted?'Unmute & play':
   playing?(musicOn?'Stop music':'Stop rain'):(musicOn?'Play music':'Play rain');
 titleSound.querySelector('span').textContent=label;
 titleSound.setAttribute('aria-label',label);
 titleSound.setAttribute('aria-pressed',String(playing))
}
function syncTitle(){
 if(!ready||!view.opening||paused)return;
 titleLabel();
 mixScene()
}
function mixScene(hard=false){
 if(restoring||!mixer)return;
 if(view.opening){
  const on=titlePlaying();
  soundscape.set(mixer,on&&musicOn?'title18':null,on&&ambientOn?'rain':null,hard,true);
  return
 }
 const active=!muted;
 const art=view.art;
 const battle=[...storyArt20,...terrain,'bombard17','orders','craters','gap','ruins','map','field','side','grapple','bay','germanfire','crossfire','push','german','advance','volley','defend','breach','scarf','last'].includes(art);
 const combat=battle&&view.title!=='Rescue underway'&&view.title!=='After dark';
 const fx=art==='rats'?'rats':['boots','foot19','flood','works13','mail13','dusk13'].includes(art)?'rain':
  ['night','wire13','watch13'].includes(art)?'night15':
  ['ration13','kit13','relief13','supply'].includes(art)?'party15':
  combat||['signal','gas','pigeon13'].includes(art)?'front':'dugout';
 const score=art==='quiet'?'final15':combat?'battle':'theme';
 soundscape.set(mixer,active&&musicOn?score:null,active&&ambientOn&&art!=='quiet'?fx:null,hard)
}
function audioLabels(){
 titleLabel();
 const b=$('hear');
 b.querySelector('span').textContent=muted?'Unmute':'Listen';
 b.setAttribute('aria-label',muted?'Unmute':'Replay narration');
 b.disabled=!muted&&!view.voice&&!(view.story==='breach'&&blood)
}
function underVoice(on){soundscape.underVoice(on);$('hear').classList.toggle('live',on&&!!view.voice)}
function unlock(gesture=true){
 try{
  if(!mixer){
   mixer=new(window.AudioContext||window.webkitAudioContext)();
   mixer.addEventListener?.('statechange',syncTitle)
  }
  if(gesture&&mixer.state!=='running')mixer.resume().then(syncTitle).catch(titleLabel)
 }catch{}
}
titleSound.onclick=()=>{
 if(!ready||!view.opening||paused)return;
 if(!musicOn&&!ambientOn){pause();return}
 if(titlePlaying()){
  titleOn=false;syncTitle();return
 }
 titleOn=true;
 const wasMuted=muted;
 if(wasMuted)setMute(false);
 unlock();
 if(wasMuted)home();else syncTitle()
};
function quiet(){
 serial++;
 // A tap can land in the middle of a spoken vowel or explosion.
 for(const [source,vol] of sounding)try{
  const now=mixer.currentTime,p=vol.gain;
  if(p.cancelAndHoldAtTime)p.cancelAndHoldAtTime(now);
  else if(p.cancelScheduledValues){const v=p.value;p.cancelScheduledValues(now);p.setValueAtTime(v,now)}
  p.linearRampToValueAtTime?.(0,now+.014);
  source.stop(now+.016)
 }catch{try{source.stop()}catch{}}
 sounding.clear();underVoice(false)
}
function play(id,gain=.4,spoken=false,offset=0){
 if(restoring||muted||paused||!mixer||!id)return;
 const data=spoken?narrator[id]?.[1]:clips[id];if(!data)return;
 const key=(spoken?'v':'s')+id,stamp=serial;
 if(!buffers[key]){
   const bytes=Uint8Array.from(atob(data.slice(data.indexOf(',')+1)),b=>b.charCodeAt(0));
   buffers[key]=mixer.decodeAudioData(bytes.buffer).catch(()=>null)
 }
 buffers[key].then(buffer=>{
  if(!buffer||stamp!==serial||muted||(paused&&!pausedMix))return;
  const src=mixer.createBufferSource(),vol=mixer.createGain();
  src.buffer=buffer;vol.gain.value=gain;src.connect(vol);vol.connect(soundscape.output(mixer));sounding.set(src,vol);
  const talks=spoken||id==='story';
  if(talks)underVoice(true);
  src.onended=()=>{sounding.delete(src);src.disconnect?.();vol.disconnect?.();if(talks&&stamp===serial)underVoice(false)};
  src.start(0,offset)
 })
}
function speak(){
 if(view.story==='breach'){if(blood)play('story',.96,false,time);return}
 if(view.voice)play(view.voice,.98,true,view.story?time:0)
}
function sceneSound(o){
 if(!ambientOn||!o.buttons?.length)return;
 const cue={mail13:'mail15',kit13:'kit15',works13:'shovel15',dusk13:'flooded15'};
 if(o.confirm&&cue[o.art])play(cue[o.art],.46);
 else if(o.art==='pigeon13'&&!o.confirm&&o.title==='Release pigeon')play('pigeon15',.58);
 else if(o.art==='pigeon13'&&!o.confirm)play('flooded15',.45)
 else if(o.reaction){
  const {key,i}=o.reaction;
  const sound={mail13:'mail15',sick13:'mail15',works13:'shovel15',kit13:'kit15',
   relief13:'move',signal:i?'move':'lock',wire13:i?'mail15':'move',vote13:'move',
   supply:'kit15',proof13:'mail15',photo13:'mail15',ration13:'move',dusk13:'flooded15',
   boots:i===0?'shovel15':'kit15',flood:i===0?'shovel15':'kit15'}[key];
  if(sound)play(sound,.28)
 }
}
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
  if(!muted)unlock();fn()
 };
 node.append(b);return b
}
function chooseButtons(options,confirm,lanes){
 selected=-1;
 const press=i=>{
  const opt=options[i];
  if(confirm&&(i!==selected||vote.waiting())){
   if(i===selected&&vote.waiting()){
    selected=-1;
    Array.from(choices.children).forEach(b=>{b.classList.toggle('pick',false);b.setAttribute('aria-pressed','false')});
    Array.from(pins.children).forEach(b=>b.classList.toggle('marked',false));
    notice(view.hint);return
   }
   selected=i;play('lock',.23);
   Array.from(choices.children).forEach((b,j)=>{b.classList.toggle('pick',i===j);b.setAttribute('aria-pressed',String(i===j))});
   Array.from(pins.children).forEach((b,j)=>b.classList.toggle('marked',i===j));
   notice((opt.detail||opt.sub)+(vote.waiting()?'  ·  Tap again for the clue':'  ·  Tap '+opt.title+' again to confirm'),true)
  }else{
   const practice=view.practiceOnly||opt.inspectOnly;
   if(!practice&&S.mode&&!S.ended)S.orders.push(i);
   opt.tap();if(!practice)checkpoint()
  }
 };
 options.forEach((o,i)=>{
   const letter=lanes?'ABC'[i]:view.dilemma?String(i+1):'';
   const label=lanes?o.title.replace(/^[ABC] · /,''):o.title;
   const b=addButton(choices,view.dilemma?(i+1)+' · '+o.title:o.title,()=>press(i),o.gold?'gold':'',(letter?'<span class="letter">'+letter+'</span>':'')+'<span class="desc">'+label+(o.sub?'<small>'+o.sub+'</small>':'')+'</span>');
   if(o.sub)b.setAttribute('aria-description',o.sub);
   if(lanes){
    const area=addButton(pins,'Route '+letter,()=>press(i),'touch','');
    area.style.top=[10.6,33.2,55.3][i]+'%';area.setAttribute('aria-description',label+' · '+o.sub)
   }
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
   key='intro'
 }
 if(key===plate)return;plate=key;
 plates.forEach(e=>e.classList.toggle('active',e.id===key))
}
function prefetch(art){
 if(art==='bay'&&view.gallery){
  for(const key of storyArt20){
   const pic=$(key);
   if(!pic.hasAttribute('src'))pic.src=pic.dataset.src
  }
 }
 const next={
  intro:['waiting','orders','bay','grapple','breach','scarf','last'], waiting:['rats','orders','mail13','watch13'],rats:['clean','ration13'],clean:['flood','boots','baths13','foot19'],
  mail13:['rats'],ration13:['clean'],baths13:['flood','boots','foot19'],foot19:['boots','flood'],relief13:['night','gas','signal'],
  boots:['night','gas','signal','relief13'],flood:['night','gas','signal','relief13'],night:['waiting','watch13'],signal:['waiting','watch13'],gas:['waiting','supply','watch13'],
  watch13:['wire13'],wire13:['kit13'],kit13:['orders','craters'],dusk13:['pigeon13','gas'],pigeon13:['supply','gas'],works13:['advance','volley','defend'],
  orders:['craters','gap','ruins'],craters:['field','push'],gap:['field','germanfire'],ruins:['field','push'],
  side:[terrain[S.route],'field','push','crossfire'],field:['push','crossfire','grapple','bay','fallback'],push:['fallback','grapple','bay'],
  grapple:['taken','bay'],bay:['taken'],taken:['rescue'],fallback:['rescue'],rescue:['aidpost'],aidpost:['gas','supply','dusk13'],
  bombard17:['map','mapfx','advance','volley'],supply:[...storyArt20,'bombard17','defend','german','advance'],german:['advance','volley','defend','works13'],advance:['defend','volley'],defend:[...storyArt20,'loss','quiet','breach','scarf','last','works13'],
  loss:['quiet'],map:[terrain[S.route],'quiet','loss','aidpost','field','side','germanfire']
 };
 for(const key of next[art]||[]){
  const el=$(key);
  if(el&&!el.hasAttribute('src'))el.src=el.dataset.src
 }
}
function show(o){
 quiet();view=o;panel++;time=0;prev=performance.now();lastFrame=0;
 choices.replaceChildren();pins.replaceChildren();report.hidden=true;
 $('stage').classList.toggle('opening',!!o.opening);
 $('stage').classList.toggle('inStory',!!o.story);
 renderVote21(o);
 $('stage').classList.toggle('demo',!!(o.story||o.consequence||o.dilemma)&&!o.wave);
 $('stage').classList.toggle('gallery',!!o.gallery);
 $('effects').classList.toggle('letterScene',o.art==='letter20');
 $('tales').hidden=!o.gallery;
 if(!o.gallery&&$('tales').children.length)$('tales').replaceChildren();
 $('footHelp').hidden=!o.opening;
 $('stage').classList.toggle('inspection',!!o.inspection);
 $('stage').classList.toggle('prevention',o.inspection==='prevention');
 $('medic').hidden=!o.inspection;
 $('explain').hidden=!(o.opening||o.defenseHelp);
 $('evidence').hidden=!o.evidence;
 if(o.evidence)$('evidence').innerHTML=o.evidence.map(([a,b])=>'<div><b>'+a+'</b>'+b+'</div>').join('');
 $('stage').classList.toggle('boardMap',o.art==='map'||o.art==='side');
 $('status').textContent=o.title;$('status').hidden=!o.title;
 $('status').classList.toggle('long',o.title?.length>27);
 audioLabels();
 $('meter').hidden=!o.meters;moveMeter(S.distance);soldierCount(countFit()-(S.defLoss||0));
 bar.hidden=!o.duration;bar.firstElementChild.style.transform='scaleX(0)';
 if(o.buttons?.length){
  choices.className='orders';chooseButtons(o.buttons,!!o.confirm,!!o.lanes);notice(o.hint)
 }else{
  choices.className='film';choices.textContent=o.hint||'';notice('')
 }
 if(!restoring){vote.start(o);lastVoteSave=0;ctx.clearRect(0,0,1672,941);backdrop();if(!o.opening)prefetch(o.art);mixScene();if(!o.silent){speak();sceneSound(o)}}
}
const opt=(title,sub,tap,detail)=>({title,sub,tap,detail});
function card(art,title,voice,hint,label,fn,sub=''){
 // Save the order before chooseButtons resets selection for the next panel.
 const key=view.voice,i=selected;
 const fnFor=['waiting','rats','clean','boots','flood','mail13','ration13','sick13','baths13','relief13'].includes(key)?window.camp17:
  ['watch13','wire13','kit13','photo13','gas','signal','night','vote13','pigeon13','flank13','works13','supply','dusk13','proof13'].includes(key)?window.reports17:null;
 const reaction=view.confirm&&i>=0&&fnFor?{draw:fnFor,key,i,choice:view.buttons[i].title,title:view.title,clues:view.evidence,route:S.route,
   bad:key==='ration13'?i>0&&!!drawCard(26):S.sick>view.roster,fog:key==='watch13'&&i===0&&!!drawCard(30)}:null;
 show({art,title,voice,hint,reaction,buttons:[{title:label,sub,tap:fn,gold:true}]})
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
 if(v.reaction){
  const r=v.reaction;ctx.save();r.draw(ctx,reduceMotion?4.5:time,r.key,r.i,{...r,blood});ctx.restore()
 }
 if(frame===panel&&v.next&&time>=v.duration)v.next()
}
function loop(ms){
 if(ready&&!paused&&!view.painted&&ms-lastFrame>(view.buttons?.length&&!view.duration?48:29)){
  const dt=Math.max(0,(ms-prev)/1000);
  if(vote.waiting()){
   vote.tick(dt);
   if(vote.elapsed()-lastVoteSave>=4){lastVoteSave=vote.elapsed();checkpoint()}
  }
  time+=Math.min(view.story?12.25:.28,dt);prev=lastFrame=ms;const frame=view;render();if(frame.still)frame.painted=true
 }
 requestAnimationFrame(loop)
}
// Each slot belongs to a specific event, so a different order cannot reroll the weather or the defense.
const saveKey='nml.mission.12',events=['night','signal','gas'];
let restoring=false, resetArmed=false,pausedMix=false;
function makeDeck(){
 const cards=Array.from({length:49},()=>Math.random());
 // Avoid replaying the last story on the next mission, even across reloads.
 // Both story slots are independent of the weather, crossing and combat rolls.
 try{
  const seen=localStorage.getItem('nml.lastStory');
  if(seen!==null&&/^[0-6]$/.test(seen)){
   const n=Number(seen),bits=Math.floor(cards[18]*32);
   cards[18]=((n===6?bits%24:(bits&~(1<<(n>>1)))|((1-(n&1))<<(n>>1)))+.5)/32
  }
 }catch{}
 try{
  const last=localStorage.getItem('NMLincident');
  const k=Math.floor(cards[5]*3);
  if(events[k]===last)cards[5]=((k+1+Math.floor(cards[23]*2))%3+.5)/3
 }catch{}
 return cards
}
const drawCard=(i,n=2)=>Math.floor(S.deck[i]*n);
function checkpoint(){
 if(!S.mode||S.ended||restoring)return;
 try{
  if(S.orders.length>180){clearSave();return}
  sessionStorage.setItem(saveKey,JSON.stringify({layout:17,storyVotes:!!S.storyVotes,threeWaves:!!S.threeWaves,classic:!!S.classic,mode:S.mode,deck:S.deck,orders:S.orders,compare:S.compare,inspection:view.inspection,voteElapsed:view.timer?vote.elapsed():0}))
 }catch{}
}
function clearSave(){try{sessionStorage.removeItem(saveKey)}catch{}}
function getSave(){
 try{
  const a=JSON.parse(sessionStorage.getItem(saveKey));
  if(a&&['full','attack','corner'].includes(a.mode)&&Array.isArray(a.deck)&&[24,48,49].includes(a.deck.length)&&
    a.deck.every(v=>Number.isFinite(v)&&v>=0&&v<1)&&Array.isArray(a.orders)&&a.orders.length<=180&&
    a.orders.every(v=>Number.isInteger(v)&&v>=0&&v<=3)){
     if(!Array.isArray(a.compare)||a.compare.length!==3||!a.compare.every(v=>Number.isInteger(v)&&v>=0&&v<=180))a.compare=null;
     return a
  }
 }catch{}
 return null
}
function fresh(){
 S={dead:0,hurt:0,sick:0,distance:0,shell:1,route:0,round:0,settled:false,captured:false,ammo:false,food:0,delay:0,pressure:0,log:[],short:false,orders:[],defLoss:0}
}
function begin(mode,deck=makeDeck(),compare=null,classic=false,storyVotes=true,threeWaves=!classic&&storyVotes&&deck.length>=48){
 fresh();S.classic=classic;S.storyVotes=storyVotes;S.threeWaves=threeWaves;
 S.mode=mode;S.deck=deck;S.compare=compare;S.pressure=drawCard(0,3);S.short=mode!=='full';
 S.extended=!S.short&&deck.length>=48;
 if(S.extended)card('waiting','Company briefing','class13','Find a clue. Argue both sides. Vote, then tap twice.','Take command',waiting,
  classPace?'35–75 seconds per vote · Vote now ends it early':'Class pace off · Turn it on in Pause');
 else if(mode==='full')waiting();
 else if(mode==='attack')orders();
 else{
  S.furthest=S.distance=180;S.round=1;casualties(19);
  record('Crossing','Start at the trench · 5 killed and 14 wounded before you took command.');corner()
 }
 checkpoint()
}
function restore(a){
 // Reapply only index choices against built-in actions, never text from storage.
 restoring=true;
 try{
  begin(a.mode,a.deck,a.compare,a.layout!==17||!!a.classic,a.storyVotes===true,a.layout===17&&!a.classic&&a.storyVotes===true&&a.threeWaves===true&&a.deck.length>=48);
  const orders=a.orders.slice();let n=0,legacy=a.layout!==17;
  for(let guard=0;guard<320;guard++){
   if(!report.hidden)throw Error('Already finished');
   if(view.next){view.next();continue}
   if(!view.buttons?.length&&view.draw){view.draw(ctx,6.6);continue}
   // Retire the former mandatory Deploy tap when resuming an older mission.
   if(legacy&&view.defenseHelp){
    legacy=false;
    if(n<orders.length){if(orders[n]!==0)throw Error('Invalid deployment');orders.splice(n,1)}
   }
   if(n===orders.length){
    // An older save from before the first breach can safely join the new vote
    // format. Old post-breach orders must retain their original indexes.
    if(!S.classic&&!S.storyVotes&&!S.log.some(([name])=>name.startsWith('Defense · Wave ')))S.storyVotes=true;
    S.orders=orders;
    if(a.inspection && view.confirm && ['boots','flood'].includes(view.art)){
     inspectFeet(true,a.inspection==='prevention')
    }
    restoring=false;prev=performance.now();time=0;
    view.voteElapsed=Number.isFinite(a.voteElapsed)?Math.max(0,Math.min(view.timer||0,a.voteElapsed)):0;
    vote.start(view);lastVoteSave=vote.elapsed();ctx.clearRect(0,0,1672,941);backdrop();prefetch(view.art);mixScene();speak();return
   }
   // Rebuild the prefix as we go so a retry after resuming only rewinds
   // the counterattack, just as it would on an uninterrupted playthrough.
   selected=orders[n++];S.orders.push(selected);view.buttons[selected].tap()
  }
 }catch{}
 restoring=false;clearSave();home();notice('Saved turn unavailable. Start a new mission.')
}
function home(){
 fresh();
 // A return from Pause or Restart may have left the existing context suspended.
 if(titleOn&&!muted&&!document.hidden&&(musicOn||ambientOn))unlock(!!mixer);
 const a=getSave(),buttons=[{title:muted?'Start muted':'Start with voice',sub:a?'Start a new mission':'One class · 120 soldiers',gold:!a,tap:brief}];
 if(a)buttons.push({title:'Resume mission',sub:'Continue in this tab',tap:()=>restore(a),gold:true});
 show({art:'intro',opening:true,title:'Western Front · 1916',buttons})
}
function brief(){
 show({art:'intro',title:'Take the trench',voice:'intro',hint:'Vote together. Tap an order to preview. Tap it again to commit.',
 buttons:[{title:'Full mission',sub:classPace?'25–30 min · Class votes':'Class pace off · Free play',gold:true,tap:()=>begin('full')},opt('Attack only','Skip trench life',()=>begin('attack')),
 opt('Trench fight','Start at the corner',()=>begin('corner')),
 opt('German assault','Try 7 class votes',storyGallery)]})
}
function decide(art,title,voice,hint,buttons,opt={}){
 // Evidence checks get shorter votes than decisions with lasting trade-offs.
 const seconds={mail13:35,waiting:45,rats:45,sick13:60,boots:60,flood:60,gas:35,relief13:45,
  pigeon13:40,wire13:45,kit13:65,map:70,fight:65,push:40,corner:45,rescue:65,dusk13:65,
  supply:75,flank13:45,works13:75,proof13:50};
 const timer=S.extended?(seconds[voice]||seconds[art]||55):0;
 show({art,title,voice,hint,buttons,confirm:true,timer,roster:S.sick,...opt})
}
function record(title,why){S.log.push([title,why])}
function life(art,title,voice,hint,options,next,extra={}){
 decide(art,title,voice,hint,options.map(([name,cost,explain,result],index)=>opt(name,cost,()=>{
  const before=countFit();const text=result();const change=before-countFit();
  const impact=change>0?change+' off duty':change<0?-change+' back on duty':'';
  record(title,name+' · '+text+(impact?' '+impact+'.':''));
  card(art,impact||name,null,text,'Continue',next,countFit()+' fit for duty')
 },explain)),extra)
}
// Field reports. Draws are tied to events so that replaying an order never rerolls it.
function postbag(){
 const leak=drawCard(24,3),quotes=['Our dugout is beside the mill at Arras.','We leave for the front at dawn on Friday.','The new guns are hidden under the east bridge.'];
 const lines=[['Place','We sleep in a dugout.'],['Time','I miss our Sunday walks.'],['Equipment','Thank you for the socks.']];
 lines[leak][1]=quotes[leak];
 const risks=['the location','the troop movement','the gun position'];
 life('mail13','Letters home','mail13','The censor can cross out one line. Which reveals a military secret?',
  lines.map(([what],i)=>['Cut line '+(i+1),what,'Send the other two lines.',()=>{
   if(i===leak){S.sick=Math.max(0,S.sick-1);return 'You hid '+risks[i]+'. The letter goes out with the evening post.'}
   S.delay++;return 'A second censor caught '+risks[leak]+'. The post missed the cart.'
  }]),rats,{evidence:lines.map((x,i)=>['Line '+(i+1),x[1]])})
}
function rations(){
 const blocked=drawCard(25),patrol=drawCard(26),safe=blocked&&!patrol;
 life('ration13','The ration party','ration13',blocked?(patrol?'A wall has fallen. Enemy flares light up the shortcut.':'The trench is blocked. Heavy fog covers the shortcut.'):
  (patrol?'Moonlight exposes the field. The trench is clear.':'Light fog. The longer trench is clear but ankle-deep in mud.'),[
  ['Use the trench','Sheltered · slower','Wait for a clear passage if blocked.',()=>{
    if(blocked){S.food+=2;S.delay++;return 'The detour took hours. Two sections missed their hot meal.'}
    S.food=Math.max(0,S.food-1);return 'The zigzag trench hid the party. Hot food reached the sentries.'
  }],
  ['Cross the field','Shorter · exposed','Risk being seen to deliver the full load.',()=>{
    if(safe){S.food=0;return 'Fog hid the party. Fresh food replaced the spoiled rations.'}
    if(!patrol){S.sick++;S.food=0;return 'The load got through. One exhausted carrier needs relief.'}
    S.sick+=3;S.pressure++;return 'A flare exposed the carriers. Three need relief. Sentries are alert.'
  }],
  ['Split the load','Two paths · fewer tins','Send half each way. Leave the heavy tins.',()=>{
    S.food=Math.max(0,S.food-1);if(patrol)S.sick++;return 'Half the load arrived. The sentries shared their tins.'
  }]
 ],clean)
}
function outbreak(){
 const answer=drawCard(27,3),suspects=['Water','Stew','Bread'];
 const clues=[['Well','Pot 1','Loaf A'],['Pump','Pot 2','Loaf B'],['Pump','Pot 2','Loaf B']];
 for(let j=0;j<3;j++)clues[2][j]=j===answer?['Pump','Pot 2','Loaf B'][j]:['Barrel','Pot 3','Loaf C'][j];
 clues[1][answer]=clues[0][answer];
 life('clean','The sick list','sick13','Which item links both sick squads but not the healthy squad?',
  suspects.map((name,i)=>['Check '+name,name==='Water'?'Source of drinking water':name==='Stew'?'Cooking pot':'Batch of bread','Trace the shared supply before issuing more.',()=>{
   const shared=clues[0][answer];
   if(answer===i){S.sick++;return shared+' was the common link. You set it aside while the sergeant checks.'}
   S.sick+=3;return 'Both sick squads used '+shared+'. The delay costs three more men their shift.'
  }]),lice,{evidence:clues.map((line,i)=>[['A · Sick','B · Sick','C · Healthy'][i],line.join('  ·  ')])})
}
function lice(){
 const spare=!!drawCard(28);
 life('baths13','Lice in the seams','baths13',spare?'Clean tunics arrived. The steam barrel can take one squad at a time.':'No spare uniforms. The night watch starts in an hour.',[
  ['Steam uniforms','Treat clothes · takes time','Rotate squads through the wash station.',()=>{
   if(spare){S.sick=Math.max(0,S.sick-2);return 'Clean kit let tired men rest while steam killed lice in the seams.'}
   S.sick+=3;S.delay++;return 'The lice are gone. Three men miss the watch waiting for dry uniforms.'
  }],
  ['Inspect seams','Faster · some eggs remain','Remove lice by hand while the guards stay dressed.',()=>{
   S.sick+=spare?3:1;return 'The sentries stay on duty. Eggs missed in the seams hatch later.'
  }],
  ['Wash and change','Use the water supply','Wash the men. Only change tunics if spares arrived.',()=>{
   S.sick+=spare?1:4;return spare?'The men put on clean kit. Old uniforms still need treatment.':'The men put on the same infested uniforms. The itching returns.'
  }]
 ],rain)
}
function relieve(){
 const shelled=!!drawCard(29);
 life('relief13','Change of guard','relief13',shelled?'Shells are landing near the only entrance. The guards are exhausted.':'The line is quiet. Daylight will expose the relief column soon.',[
  ['All at once','Quick · crowded entrance','Move before sunrise but risk a crowd at the junction.',()=>{
   if(shelled){S.sick+=4;S.delay++;return 'A near miss traps the entire column. Four men need relief.'}
   S.sick=Math.max(0,S.sick-3);return 'The relief arrived before daylight. Tired sentries finally slept.'
  }],
  ['Small groups','Spread out · takes longer','Limit how many men can be caught in one burst.',()=>{
   if(shelled){S.sick=Math.max(0,S.sick-2);return 'Only the lead group had to wait. The rest took over in stages.'}
   S.pressure++;S.sick++;return 'Dawn revealed the last group. The opposing sentries spotted movement.'
  }]
 ],incident)
}
function watchReport(){
 const fog=!!drawCard(30);
 life('watch13','Through the periscope','watch13',fog?'Mist hides the far wire. A sentry hears work on the left.':'Clear moonlight. A flare hangs over the wire.',[
  ['Keep watching','Safe · narrow view','Look over the parapet with mirrors.',()=>{
   if(fog){S.delay++;return 'The mirrors kept heads down, but mist hid the work party.'}
   S.observed=true;return 'From cover the sentry saw a work party repairing the wire.'
  }],
  ['Send scouts','Wider view · risk discovery','Approach the wire under cover of darkness.',()=>{
   S.observed=true;
   if(fog)return 'Fog hid the patrol. The scouts located a fresh belt of wire.';
   S.pressure+=2;S.sick++;return 'The patrol found the wire, but a flare alerted the opposing sentries.'
  }]
 ],wirePatrol)
}
function wirePatrol(){
 const soon=!!drawCard(31);
 life('wire13','Patrol at the wire','wire13',(S.observed?'Fresh wire confirmed. ':'Wire unconfirmed. ')+(soon?'The flare is dying. Dawn is still hours away.':'Dawn is breaking. The patrol has minutes left.'),[
  ['Wait for darkness','Better survey · later return','Stay still until the flare dies, then inspect the stakes.',()=>{
   if(soon){S.intel=true;return 'The patrol found a second belt behind the first. Your route map improves.'}
   S.pressure++;S.delay++;return 'Daybreak exposed the scouts. They returned too late to brief the men.'
  }],
  ['Report now','Return with partial evidence','Send what you know before daylight.',()=>{
   if(S.observed){S.intel=true;return 'The sentry’s sighting and patrol sketch gave the men a warning.'}
   S.delay++;return 'The sketch shows only the first belt. More wire could be hidden behind it.'
  }]
 ],chooseKit)
}
function chooseKit(){
 const heavy=!!drawCard(32);
 S.wireHeavy=heavy;
 life('kit13','One load before dawn','kit13',heavy?'Fresh wire blocks the craters. The aid post has a few dressings.':'The ruined wall has little wire. The aid post is nearly out of dressings.',[
  ['Wire cutters','Safer at the craters','Reduce hits at the craters. No benefit in the open gap.',()=>{S.cutters=true;return 'Cutters go to the lead men. The aid post must manage with what it has.'}],
  ['Field dressings','Protect wounded men','Reduce deaths in the evacuation and at the supply cart.',()=>{S.dressings=true;return 'The bearers pack dressings. The lead men have no extra cutters.'}]
 ],orders)
}
function wireEvidence(){
 const fresh=!!drawCard(33);S.rewired=fresh;
 const reports=fresh?[['Orders · 04:50','Shells cut the outer belt.'],['Patrol · 05:10','Outer belt still intact.']]:
  [['Orders · 05:10','Gunners saw the stakes fall.'],['Patrol · 04:30','Wire intact before the barrage.']];
 life('craters','Two reports disagree','photo13','Craters · Shelling ended at 05:00. Which report describes the outer wire now?',[
  ['Trust the guns','Plan on a gap','Move quickly but risk bunching up if the wire is intact.',()=>{
   if(fresh){S.pressure+=2;return 'A later patrol found new wire. The last-minute change costs time.'}
   S.prepared=true;return 'The early patrol missed the shelling. The new report helps the lead men.'
  }],
  ['Trust the patrol','Plan for intact wire','Give priority to a close view from the front.',()=>{
   if(fresh){S.prepared=true;return 'The scouts inspected the wire after the barrage. The men are ready.'}
   S.pressure++;return 'That sketch predates the bombardment. The men lost time preparing for old wire.'
  }]
 ],routes,{evidence:reports})
}
function detour(){
 const danger=drawCard(34),dark=drawCard(35);
 const route=danger?'The covered path is flooded.':'The covered path is clear.';
 const sky=dark?'Fog blankets the field.':'Flares light the open ground.';
 const send=(name,wounded,die,why)=>{
  const lost=Math.min(S.hurt,Math.max(0,die-Number(!!S.dressings)));
  S.hurt+=wounded-lost;S.dead+=lost;
  const detail=lost+' died of wounds · '+wounded+' more hit';
  record(name,why+' '+detail);
  card('dusk13','The evacuation route',null,why,'Back to the line',messagePost,detail)
 };
 decide('dusk13','Beyond the aid post','dusk13',route+' '+sky,[
  opt('Covered path','Slow · behind earth walls',()=>send('Covered path',0,danger?3:0,danger?'The flooded path delayed the wounded on their way to surgery.':'Earth walls sheltered the bearers all the way back.'),'Protect the bearers. A flood could delay surgery.'),
  opt('Open shortcut','Fast · exposed to view',()=>send('Open shortcut',dark?0:3,0,dark?'Fog concealed the stretchers on the short crossing.':'Flares exposed the stretcher party. Three bearers were hit.'),'Get to surgery sooner. Risk the stretcher party.'),
  opt('Send in pairs','Less exposure · two trips',()=>send('Pairs of bearers',dark?0:1,1,'Smaller parties drew less fire. The last wounded had to wait.'),'Risk fewer bearers at once. Some wounded must wait.')
 ])
}
function messagePost(){
 const hq=!!drawCard(36);
 life('pigeon13','The phone is dead','pigeon13',hq?'Warn headquarters. Its pigeon is here. The road is under fire.':'Warn the next trench. The pigeon belongs to headquarters, 5 km away.',[
  ['Release pigeon','Flies to its own loft','Send one short message to headquarters.',()=>{
   if(hq){S.signal=true;return 'The bird carried the warning home. You get a second scout report.'}
   S.delay++;return 'The pigeon flew to headquarters. The neighboring trench got no warning.'
  }],
  ['Send a runner','Choose a destination','The messenger must travel through the line.',()=>{
   if(!hq){S.signal=true;return 'The runner reached your neighbors. They sent a second scout report.'}
   S.sick+=2;return 'Shellfire blocked the route. The runner and his escort returned exhausted.'
  }]
 ],problems)
}
function readFlank(){
 const {first,second,attackers}=defenseIntel13(S.deck,countFit(),S.classic);
 const strength=S.classic?first:attackers;
 const heavy=strength.indexOf(Math.max(...strength)),light=strength.indexOf(Math.min(...strength));
 const lead=['A · Craters','B · Wire gap','C · Ruins'];
 const signs=['Boots fill several craters','Three wide gaps cut at once','Dozens of fresh boot tracks'];
 const clues=lead.map((label,i)=>[label,i===heavy?signs[i]:i===light?'No fresh movement':'A pair of scouts']);
 life('defend','Where is the main force?','flank13','Which approach shows signs of a large group?',lead.map((route,i)=>[route,'Watch this approach','Ask observers to count the troops there.',()=>{
   S.flank=i===heavy;
   return S.flank?'Observers verified the main attack at '+lead[i]+'. You get a count for wave 1.':'A patrol drew your attention. The main force is at '+lead[heavy]+'.'
  }]),()=>fortify(first,second),{evidence:clues,prompts:['Scouts or a whole company?','Which sign is hardest to fake?']})
}
function fortify(first,second){
 // Numbers here are the gaps before deploying the gun and reserves.
 const info=names.map((name,i)=>['ABC'[i]+' · '+name,
   (S.flank?first[i]+' through':first[i]>=4?'Heavy':first[i]>=2?'Medium':'Light')+
    (S.signal?'  /  ~'+second[i]+' through':'')]);
 const advice=(S.signal?'Wave 1 / estimated wave 2':S.deck[48]>=.5?'Wave 1 · Expect a heavier second wave':'Wave 1 · No second report')+' before gun (+5) and reserves (+3).';
 decide('works13','One wall to rebuild','works13',advice,
  names.map((name,i)=>opt('ABC'[i]+' · '+name,S.threeWaves?'+1 in all three waves':'+1 in both waves',()=>{
   S.wall=i;record('Sandbags',name+' reinforced. Stops one more attacker in each wave.');
   card('works13','Sandbags at '+name,'approach13',S.captured?'You had to turn the defenses around to face the counterattack.':'Shells tore up the parapet. Sandbags restore some cover.',S.classic?'Deploy':'Take cover',enemy,'+1 defense at '+name+(S.threeWaves?' in all three waves':' in both waves'))
  },'Keep the extra cover here throughout the battle.')),{evidence:info})
}
function dispatch(){
 const held=S.held?180:0,lost=S.dead+S.hurt;
 const options=[[held,lost],[180-held,lost],[held,S.dead]];
 const idx=drawCard(37,3);options.unshift(...options.splice(3-idx));
 decide('quiet','Report to headquarters','proof13','Which dispatch gives both ground held and total casualties?',
  options.map(([ground,cost],i)=>opt('Report '+'ABC'[i],ground+' m · '+cost+' casualties',()=>{
   const good=ground===held&&cost===lost;
   const fact=held+' m held · '+S.dead+' killed + '+S.hurt+' wounded = '+lost+' casualties';
   record('Field report',(good?'Verified. ':'Corrected. ')+fact);
   card('quiet',good?'Report confirmed':'Report corrected','end',fact,'Final roll call',score,'Was the ground worth the cost?')
  },ground+' m held with '+cost+' casualties.')),{evidence:[['Reached',S.furthest+' m'],['At dusk',S.held?'In captured trench':'Back at our line'],['Losses',S.dead+' killed · '+S.hurt+' wounded']]})
}

function waiting(){
 const alert=!!drawCard(1);
 life('waiting','Day 1 · Hours of waiting','waiting',alert?'A sentry heard digging. The men have barely slept.':'The line is quiet. The same men have stood watch all night.',[
  ['Double sentries','More eyes · less rest','More guards can spot a raid.',()=>{S.delay+=2;S.sick+=alert?1:3;return alert?'Two sentries spotted movement. One man needs rest.':'No raid came. Three exhausted men need relief.'}],
  ['Rotate shifts','More rest · fewer eyes','Short shifts leave fewer guards.',()=>{S.sick+=alert?3:0;return alert?'A missed noise forced a long search. Three men need rest.':'Short shifts broke the boredom and kept the watch alert.'}]
 ],S.extended?postbag:rats)
}
function rats(){
 const raid=!!drawCard(2);
 life('rats','Day 2 · Rats in the food','rats',raid?'A torn sack is spilling the last biscuits.':'Scraps lie beneath the boards. Rats return each night.',[
  ['Trap the rats','Save food tonight','Scraps will still attract rats.',()=>{S.food=raid?1:3;return raid?'You saved most of the biscuits. Scraps will draw more rats.':'You caught a few rats. The scraps drew more.'}],
  ['Seal the food','Clean up scraps too','Cleaning takes the whole shift.',()=>{S.food=raid?2:0;S.delay++;return raid?'Some biscuits spoiled during cleanup. The rest are sealed.':'With the scraps gone, rats found less to eat.'}]
 ],S.extended?rations:clean)
}
function clean(){
 const wash=!!drawCard(3);
 life('clean','Day 3 · Waste and water','clean',wash?'Runoff from the latrine has reached the well.':'Flies land on uncovered waste and then on the food.',[
  ['Boil water','Use scarce fuel','Treat water but leave the waste.',()=>{let n=wash?1:4;S.sick+=n;S.noFuel=true;return 'Boiling protected drinking water. Flies still reached food.'}],
  ['Move the latrine','Contain the waste','This cannot clean water already fouled.',()=>{let n=wash?5:1;S.sick+=n;return wash?'Moving the latrine did not clean the contaminated well.':'Covered waste kept flies away from the cooking area.'}]
 ],S.extended?outbreak:rain)
}
// This stop is for discussion, not an order. Preserve the same weather, roster
// and saved decision indices even if the teacher revisits the illustration.
$('footHelp').onclick=()=>{
 if(!ready||paused||!view.opening)return;
 if(!muted)unlock();
 inspectFeet(false)
};
function inspectFeet(mission,prevention=false,direct=false){
 const facts=prevention?[
  'Dry socks','Dry socks bought time until water soaked through again.',
  'Duckboards','Raised wooden paths helped keep boots above the mud.',
  'Which job would you do first if the rain kept falling?'
 ]:[
  'Swelling','Feet could go numb and swell in cold, wet boots, even above freezing.',
  'Blotchy toes','Toes could turn purple. As feet warmed, it could hurt too much to walk.',
  'How could you keep the next shift on its feet?'
 ];
 ['sign1','fact1','sign2','fact2','askMedic'].forEach((id,i)=>$(id).textContent=facts[i]);
 const buttons=[
  opt(prevention?'See the injury':'How soldiers prevented it','',()=>{
   inspectFeet(mission,!prevention);
   if(mission)checkpoint()
  }),
  {title:mission?'Choose an order':'Back to menu',gold:true,tap:()=>{
    if(mission){rainOrders();checkpoint()}else home()
  }}
 ];
 const voice=prevention?'prevent19':'foot19';
 show({art:prevention?'boots':'foot19',title:prevention?'Keeping feet dry':'Trench foot',
  voice,practiceOnly:true,inspection:prevention?'prevention':'injury',buttons,
  silent:direct,still:false,
  draw:prevention?(g,t)=>mood10(g,'boots',reduceMotion?1:t):()=>{}
 })
}
function rain(){
 if(restoring)rainOrders();else inspectFeet(true)
}
function rainOrders(){
 const storm=!!drawCard(4);
 const fuel=S.noFuel?'No fuel to dry socks. ':'';
 life(storm?'boots':'flood','Day 4 · Knee-deep in mud',storm?'boots':'flood',fuel+(storm?'Another night of rain ahead.':'Water is receding. Rats gnawed a supply sack.'),[
  ['Drain the trench','Less water · slow work','Wet boots still need drying.',()=>{const n=(storm?1:2)+S.food;S.sick+=n;S.delay++;return S.food?'Drains lowered the water. Some men fell ill from spoiled food.':'Drains lowered the water. Some men still had wet feet.'}],
  ['Change socks','Fast relief · water stays','Dry socks help until water soaks through.',()=>{const n=(storm?4:1)+S.food+Number(!!S.noFuel);S.sick+=n;return storm?'The dry socks were soaked by morning. Several men developed trench foot.':'The rain eased. Dry socks helped keep men on duty.'}],
  ...(!storm?[['Save the food','Less waste · wet feet','Cover supplies and leave the flooded floor.',()=>{S.sick+=3;return 'The food stayed dry. Three men developed trench foot.'}]]:[])
 ],S.extended?relieve:incident,{prompts:storm?
   ['How long will dry socks last?', 'What keeps boots out of water?']:
   ['Is the water still rising?', 'What could keep men on duty?']})
}
function incident(){
 const next=events[drawCard(5,3)];
 if(!restoring)try{localStorage.setItem('NMLincident',next)}catch{}
 S.event=next;
 if(next==='night'&&S.extended){
   const nearby=!!drawCard(38);
   life('night','At the listening post','vote13',nearby?'Scraping below the parapet. The guns are silent.':'The noise comes only after your own guns fire.',[
    ['Wake the company','More guards · less sleep','Bring the men up to the firing step.',()=>{
     if(nearby){S.sick++;S.intel=true;return 'A work party withdrew. The sentries marked where it crossed.'}
     S.sick+=4;return 'It was loose earth falling after each shot. Four men lost their rest.'
    }],
    ['Keep listening','Risk delay · keep men rested','Ask a second sentry to check the sound.',()=>{
     if(nearby){S.pressure+=2;return 'Scouts slipped away with a better view of your trench.'}
     S.sick=Math.max(0,S.sick-1);return 'The sounds matched your gunfire. The men slept through the false alarm.'
    }]
   ],roll,{prompts:['What else could make that sound?','How much warning is enough?']});return
 }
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
 card('waiting','Morning roll call','rest',S.sick+' sick or exhausted before the attack.',S.extended?'Read the watch report':'Receive orders',S.extended?watchReport:orders,countFit()+' of 120 fit')
}
function orders(){
 card('orders','Order to attack','whistle','Cross 180 m. Take the trench. Expect a counterattack.','Scout the routes',S.extended?wireEvidence:routes,'One artillery barrage')
}
const tracks=['craters','gap','ruins'],names=['Craters','Wire gap','Ruins'];
function routes(){
 decide('map','Choose a route','map',S.intel?'Patrol report · One opening, directly opposite the dugout.':'Blue advances right. Fog hides the enemy position.',[
  opt('Craters',S.extended?(S.rewired?'Both belts intact':'Outer wire cut')+(S.cutters?' · cutters':''):'Cover · deep wire',()=>route(0),S.cutters?'Cutters reduce hits here. The inner wire remains.':'The inner wire still slows your men.'),
  opt('Wire gap','Fast · hidden gun?',()=>route(1),'A narrow opening bunches men together.'),
  opt('Ruins','Walls · loose rubble',()=>route(2),'Rubble slows the advance.')
 ],{lanes:true})
}
function route(i){
 S.route=i;S.pressure+=Number(S.delay>=3);
 const desc=[S.extended&&!S.rewired?'The outer wire is cut. The second belt still blocks the exit.':'The craters hide you. Beyond them the wire is intact.','The gap funnels your men toward a concealed gun.','The wall shields your men. Loose bricks slow the climb.'][i];
 card(tracks[i],names[i],null,desc,'Over the top',march,'Send the first wave')
}
function casualties(hits){
 const killed=Math.floor(hits*.31);
 S.dead+=killed;S.hurt+=hits-killed;return killed
}
function march(){
 const saved=S.cutters&&S.route===0?(S.rewired?(S.wireHeavy?5:4):2):0;
 const wireRisk=S.route===0&&S.extended?(S.rewired?2:-2):0;
 let hits=Math.max(1,[9,15,11][S.route]+S.pressure+wireRisk-(S.intel?2:0)-Number(!!S.prepared)-saved),first=Math.ceil(hits*.55),fit=countFit();
 S.beforeAttack=fit;
 film('map','Over the top','Stay low. Follow the blue markers.',5,()=>{
  casualties(first);S.distance=55;
  film('side','Under fire','A machine gun opens fire.',3.5,()=>{
    casualties(hits-first);S.distance=70;S.furthest=70;
    record('First wave · '+names[S.route],'70 m reached · '+S.dead+' killed · '+S.hurt+' wounded. '+['Wire slowed the men beyond the craters.','The narrow gap put the men in the gun’s line of fire.','Broken walls gave shelter but slowed the advance.'][S.route]);
    if(saved){
     record('Wire cutters','The cutters reduced first-wave hits by '+saved+'.');
     card('wire13','A path through the wire','kitHit13','Cutters let the lead men through. More wire blocks the exit.','Continue',fight,saved+' fewer men hit')
    }else if(blood&&S.route===1)flashScene('germanfire','The hidden gun','The gap is in full view of the German position.',fight);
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
 decide('side','Under fire','fight',(S.dead+S.hurt)+' hit · 110 m to go. The attack continues.',[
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
 S.cause=cause;S.action=title;
 exchange(meters,hits)
}
function exchange(meters,hits,withdraw=false){
 const fit=countFit(),start=S.distance;
 // The support party stays behind the crossing. A very costly last push
 // used to spend the same men again in the rescue and the counterattack.
 if(S.threeWaves)hits=Math.min(hits,Math.max(0,fit-42));
 const action=withdraw?'withdraw':S.round===1?['cover','shell','push'][S.first]:S.action==='Use barrage'?'barrage':S.round===3?'dash':'bound';
 const plan=crossingPlan17(action,S.route,S.round,start,meters,hits,S.deck[19]);
 film(terrain[S.route],plan.title,plan.hint,plan.duration,()=>{
  if(withdraw){settle(false);return}
  const killed=casualties(hits);S.distance=meters;S.furthest=meters;
  record('Push '+S.round+' · '+S.action,meters+' m reached · '+killed+' killed · '+(hits-killed)+' wounded. '+S.cause);
  if(meters>=180)corner();else pressOn()
 },(c,t)=>{
  const frame=firefight10(c,Math.min(t,plan.duration),blood,plan);
  if(t>plan.duration-1.75&&!plan.closed){
   plan.closed=true;
   view.hint=choices.textContent=withdraw?'The company falls back to its own trench.':S.cause
  }
  moveMeter(start+(meters-start)*frame.distance);soldierCount(fit-hits*frame.loss)
 },plan.cues,{meters:true})
}
function pressOn(){
 let left=180-S.distance;
 const next=()=>{
  S.round++;S.action="Keep pushing";
  const distance=S.round===2?Math.min(180,S.distance+61):180;
  S.cause=distance===180?'The last men reach the parapet.':'The last wire still holds.';
  exchange(distance,8+S.pressure+drawCard(4+S.round,4))
 };
 const arr=[opt('Keep pushing','Advance under fire',next,'Cross more ground at a cost.')];
 if(S.shell)arr.push(opt('Use barrage','Cover the final push',()=>{S.round++;S.shell=0;S.action='Use barrage';S.cause='The last shells covered the crossing.';exchange(180,S.accurate?3:6)},'Use your last shells to reach the trench.'));
 arr.push(opt('Withdraw','End attack · give up ground',()=>exchange(0,0,true),'Return to your original trench.'));
 decide('push',left+' m to go','push',S.cause,arr,{meters:true})
}
function corner(){
 S.reinforcing=!!drawCard(8);
 decide('grapple','Inside the trench','corner',
  S.reinforcing?'Boots approaching from the German support line.':'One defender. Your second man is just behind you.',[
   opt('Rush the bend','Fast · first man exposed',()=>clash(0),'Reach the corner before more men arrive.'),
   opt('Wait for backup','More support · lose time',()=>clash(1),'Risk more defenders reaching the corner.')
  ])
}
function clash(plan){
 const hits=(plan?(S.reinforcing?6:1):(S.reinforcing?2:5))+drawCard(9),fit=countFit();
 const why=plan?(S.reinforcing?'More defenders arrived while you waited.':'The two men reached the corner together.'):(S.reinforcing?'You got there before the reinforcements.':'The first man went in alone and fell.');
 film('bay','Hand-to-hand combat',plan?'A second man joins the struggle.':'The first man rounds the bend alone.',8,()=>{
  const k=casualties(hits);
  record(plan?'Wait for backup':'Rush the bend',why+' '+k+' killed · '+(hits-k)+' wounded.');
  S.close=hits;S.reason=why;settle(true)
 },(g,t)=>{
   melee11(g,t,plan,blood);
   soldierCount(fit-hits*Math.min(1,Math.max(0,(t-2.8)/4.25)))
 },[[0,'grapple',.78],[1.35,'lock',.17],[4.8,'lock',.18],[6.21,'lock',.2]])
}
// The first two waves use distinct route stories. Wave three brings the close fight.
// The practice gallery still offers all seven stories in any order.
let deckOfFilms=[],lastShown=-1;
function storyGallery(){
 fresh();
 show({art:'bay',title:'Breakthroughs · Play a story',gallery:true,practiceOnly:true,still:true,
  buttons:[opt('Back to briefing','',brief),opt('The blue scarf','British outnumbered',()=>screenTale(6)),
   {title:'Surprise me',sub:'Shuffle the seven stories',gold:true,tap:()=>screenTale(nextDemo())}]});
 const grid=$('tales');
 grid.replaceChildren();
 for(const [i,story] of tales20.slice(0,6).entries()){
  const b=addButton(grid,story.title,()=>screenTale(i),'','<span><small>'+('ABC'[i>>1])+' · '+names[i>>1]+'</small>'+story.title+'</span>');
  const pic=$(story.id);
  const thumb=document.createElement('img');
  thumb.alt='';thumb.src=pic.dataset.src||pic.src;b.append(thumb)
 }
}
function nextDemo(){
 if(!deckOfFilms.length){
  deckOfFilms=tales20.map((_,i)=>i);
  for(let n=deckOfFilms.length;n>1;n--){
   const j=Math.floor(Math.random()*n);
   [deckOfFilms[n-1],deckOfFilms[j]]=[deckOfFilms[j],deckOfFilms[n-1]]
  }
 }
 const end=deckOfFilms.length-1;
 if(deckOfFilms[end]===lastShown){
  if(end>0)[deckOfFilms[0],deckOfFilms[end]]=[deckOfFilms[end],deckOfFilms[0]];
  else{deckOfFilms=[];return nextDemo()}
 }
 return deckOfFilms.pop()
}
function screenTale(i){
 lastShown=i;
 playTale(i,()=>practiceVote21(i))
}
function playTale(i,done,wave=0){
 const scene=tales20[i],id=scene.id;
 if(id==='breach'){blueScarf(done,wave);return}
 const route='ABC'[i>>1]+' · '+names[i>>1];
 const title=route+' / '+scene.title;
 let last=-1;
 film(id,title,scene.beats[0][1],scene.duration,done,(g,t)=>{
   let step=0;
   while(step+1<scene.beats.length&&scene.beats[step+1][0]<=t)step++;
   if(step!==last){choices.textContent=view.hint=scene.beats[step][1];last=step}
   if(reduceMotion||plate!==id)return;
   mood10(g,'battle',t);
   storyMotion20(g,id,t)
 },scene.cues.slice(),{story:id,voice:id,wave})
}
// The gallery is a sandbox. Each new visit starts on a fresh clue. A rematch
// lets a teacher reverse just the evidence, without sitting through the clip again.
function practiceVote21(i,side=Math.floor(Math.random()*2)){
 const info={wave:0,through:1,available:120};
 storyVote21(i,info,side,choice=>outcome21(choice,storyGallery))
}
function storyVote21(i,info,side,done){
 const v=votes21[i],scene=tales20[i],art=i===6?'breach':scene.id,unit=v.cases[side];
 const wave=info.wave;
 const buttons=v.orders.map(([name,sub,detail],idx)=>opt(name,sub,()=>{
   const largest=Math.max(unit[1][0]+unit[1][1],unit[2][0]+unit[2][1]);
   const elsewhere=Math.max(0,Math.min(info.through-1,info.available-largest));
   const results=v.orders.map((order,n)=>({
    name:order[0],sound:v.sounds[n],elsewhere,...cost21(unit[n+1],S.threeWaves?1+elsewhere:info.through,info.available)
   }));
   done({i,wave,side,scene,art,chosen:results[idx],other:results[1-idx],through:info.through})
 },detail));
 const voice=narrator['order21_'+i]?'order21_'+i:'vote13';
 show({art,voice,title:scene.title+' · Class vote',dilemma:true,taleIndex:i,wave,buttons,
   practiceOnly:!wave,confirm:true,timer:wave&&S.extended?35:0,prompts:v.prompts,
   hint:v.ask,clue:unit[0],draw:(g,t)=>{
    if(reduceMotion||plate!==art)return;
    mood10(g,'battle',t+scene.duration);storyMotion20(g,art,t+scene.duration)
   }
 })
}
function losses21(result){return result.killed+' killed · '+result.hurt+' wounded'}
function outcome21(choice,advance,compare=false,silent=false){
 const {i,wave,scene,art,chosen,other,side,through}=choice;
 const actual=losses21(chosen),shown=compare?other:chosen;
 const delta=other.killed+other.hurt-chosen.killed-chosen.hurt;
 const difference=delta===0?'Same total':Math.abs(delta)+(delta>0?' more':' fewer')+' hit';
 const buttons=[
  {title:wave?'Wave report':'More stories',sub:wave?'Includes earlier shelling':'Return to the seven stories',tap:advance,gold:true},
  {title:compare?'Your order':'What if?',sub:compare?chosen.name:other.name,inspectOnly:true,
   tap:()=>outcome21(choice,advance,!compare,true)}
 ];
 if(!wave)buttons.push({title:'Change the clue',sub:'Same story, new conditions',tap:()=>practiceVote21(i,1-side)});
 const caption=compare?'What if? · '+difference:wave?'Wave '+wave+' · Breakthrough':'Practice · Breakthrough';
 const elsewhere=chosen.elsewhere??(through-1);
 const extra=elsewhere?elsewhere+(elsewhere===1?' was':' were')+' hit elsewhere in the breach.':'';
 const accounting=compare?'Your order stands · '+actual:
   [votes21[i].included,extra].filter(Boolean).join(' ')||
   (wave?'Earlier shelling is separate.':'Practice only · No mission losses.');
 const effects=[[.05,shown.sound,.38]];
 if(shown.killed)effects.push([.66,'volley',.23]);
 show({art,title:caption,buttons,wave,practiceOnly:!wave,consequence:true,taleIndex:i,
  compare,silent,decision:choice,selectedResult:shown,accounting,
  hint:shown.why,cues:silent?[]:effects,
  draw:(g,t)=>{
   if(reduceMotion||plate!==art)return;
   mood10(g,'battle',t);
   // Keep the picture alive while the class debates the result. The comparison
   // is quiet and does not repeat the burst that accompanied the real order.
   storyMotion20(g,art,silent?scene.duration+t:t);
  }
 })
}
function renderVote21(o){
 const s=$('stage'),box=$('storyNote');
 const visible=o.dilemma||o.consequence;
 s.classList.toggle('voting',!!o.dilemma);
 s.classList.toggle('decisionResult',!!o.consequence);
 s.classList.toggle('whatIf',!!o.consequence&&!!o.compare);
 box.hidden=!visible;
 if(!visible)return;
 const label=$('storyLabel'),line=$('storyText'),tally=$('storyLoss');
 tally.hidden=!o.consequence;
 if(o.dilemma){
  label.textContent=o.wave?'Wave '+o.wave+' · Field report':'Practice · Field report';
  line.textContent=o.clue
 }else{
  const r=o.selectedResult;
  label.textContent=(o.compare?'Alternate order · ':'Your order · ')+r.name;
  line.textContent=o.accounting;
  $('storyDead').textContent=r.killed;
  $('storyHurt').textContent=r.hurt;
  const lossSignature=(o.compare?'Alternative. ':'Your order. ')+losses21(r);
  tally.setAttribute('aria-label',lossSignature);
  // One mark for each casualty, keyed to the count below it.
  const marks=$('storyMarks');marks.replaceChildren();
  for(let j=0;j<r.killed+r.hurt;j++){
    const mark=document.createElement('i');
    mark.className=j<r.killed?'fallen':'wounded';
    mark.style.animationDelay=Math.min(.95,.07*j)+'s';
    marks.append(mark)
  }
 }
}

function breakthrough20(){
 let previous=-1;
 return (done,info)=>{
  const pick=info.wave===3?6:chooseTale20(S.deck[info.first?18:22],info.gaps,!S.threeWaves&&info.first,previous);
  previous=pick;
  if(!restoring&&pick!==6){
   try{localStorage.setItem('nml.lastStory',String(pick))}catch{}
  }
  // Cards 39–41 are stable across reloads and are independent of the
  // attack pattern. A classic short deck reuses the unused low bits.
  const clue=Math.floor((S.deck[38+info.wave]??S.deck[info.first?18:22])*128)%2;
  const resolve=S.storyVotes?()=>storyVote21(pick,info,clue,done):done;
  playTale(pick,resolve,info.wave)
 }
}
function blueScarf(done,wave=0){
 const seq=[
  ['breach',wave===3?'Wave 3 · Overwhelmed':'British outnumbered','The Germans outnumber the British at this bend in the trench.'],
  ['scarf','At the bend','The man in the blue scarf strikes back with his bayonet.'],
  ['last','A second rifleman','Another German fires. The man in the blue scarf is killed.']
 ];
 let last='';
 film('breach',seq[0][1],seq[0][2],12.25,done,(c,t)=>{
   const i=t<4.25?0:t<8.3?1:2,[pic,head,sub]=seq[i];
   if(last!==pic+blood){
     last=pic+blood;view.art=pic;backdrop();$('status').textContent=head;
     choices.textContent=view.hint=blood?sub:[seq[0][2],'The defenders fight at close quarters.','Men on both sides fall in the struggle.'][i]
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
 },[[0,'grapple',.25],[.28,'volley',.2],[4.37,'lock',.23],[8.44,'volley',.26],[10.88,'boom',.14]],{story:'breach',wave})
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
  opt('Rescue now',S.shell?'Use remaining barrage':'No covering barrage',()=>evacuate(true),S.shell?'Your last shells can screen the bearers.':'Faster care exposes the bearers to fire.'),
  opt('Wait for dark','Risk the wounded',()=>evacuate(false),'Safer crossing. Treatment comes later.')
 ])
}
function evacuate(now){
 const screen=now&&!!S.shell;
 const hit=now?(S.shell?1:3):0,die=now?0:Math.max(0,Math.ceil(S.hurt/6)-(S.dressings?2:0));
 if(now&&S.shell)S.shell=0;
 S.hurt+=hit-die;S.dead+=die;S.medical=now?(hit===1?'One rescuer was wounded on the crossing.':hit+' rescuers were wounded on the crossing.'):die+' died of wounds before help arrived.';
 record(now?'Rescue now':'Wait for dark',S.medical);
 film('map',now?'Rescue underway':'After dark',now?(screen?'The last shells screen the stretcher party.':'The bearers cross in daylight under fire.'):'A flare lights the field. The bearers freeze, then move again.',5.5,()=>{
  card('aidpost','At the aid post','field',S.medical,S.extended?'Move the wounded':'Return to the line',S.extended?detour:problems,S.hurt+' wounded survivors')
 },(c,t)=>{
  impact(c,'map',t,S.route,0,blood);
  // The dark crossing is interrupted by a star shell. The party freezes
  // in the light, then moves again. Daylight shell cover uses the last barrage.
  const r=S.route,y=[213,419,636][r];
  if(screen){
   shellBurst17(c,1198,y,t-.92,.89,1);shellBurst17(c,1374,y-35,t-1.73,1.1,5)
  }
  const walk=now?t:Math.max(0,t-Math.min(.91,Math.max(0,t-1.62)))*1.21;
  carry(c,walk,r,blood);
  if(!now){
   const light=Math.max(0,1-Math.abs(t-2.04)/.77);
   c.save();c.beginPath();c.rect(0,88,1672,724);c.clip();
   c.fillStyle='#04133a91';c.fillRect(0,88,1672,725);
   if(light>0){
    const x=911+46*(t-2),Y=132+(t-1.27)*60;
    const star=c.createRadialGradient(x,Y,0,x,Y,725);
    star.addColorStop(0,'#fffde6');star.addColorStop(.06,'#ffeca6cf');star.addColorStop(1,'#fff4c600');
    c.globalAlpha=light;c.fillStyle=star;c.fillRect(0,88,1672,725);
    c.strokeStyle='#fffde3';c.lineWidth=3;
    for(let j=0;j<12;j++){c.beginPath();c.moveTo(x,Y);c.lineTo(x+Math.sin(j*3.71)*49,Y+Math.cos(j*3.71)*53);c.stroke()}
   }
   c.restore()
  }
 },screen?[[0,'move',.29],[.2,'incoming',.2],[.92,'boom',.29],[1.73,'burst',.31],[2.55,'move',.29]]:[[0,'move',now?.38:.23],[2.55,'move',now?.32:.21]])
}
function problems(){
 if(!S.short&&S.event!=='gas'&&drawCard(10)){
  life('gas','Wind shifts · Gas alarm','gas','Smoke is drifting toward the next section.',[
   ['Sound the rattle','Warn the whole trench','Warn through the dividing wall.',()=>{S.sick++;return 'The sound carried around the corner. One sentry was late.'}],
   ['Use signals','Keep the line quiet','Hand signals need a line of sight.',()=>{S.sick+=4;return 'The rear bay missed the warning. Four men left the line.'}]
  ],supplies)
 }else supplies()
}
function supplies(){
 const blocked=!!drawCard(11);S.delivery=Math.min(S.hurt,(blocked?3:2)-Number(!!S.dressings));
 decide('supply','Supply cart stuck','supply',(blocked?'A shell crater stops the cart.':'A broken axle stops the cart.')+(S.dressings?' Dressings helped. ':' One load. ')+S.delivery+' badly wounded.'+(S.extended&&S.deck[48]>=.5?' Scouts expect a heavy second wave.':''),[
  opt('Ammunition','+1 per route for one wave',()=>deliver(true),S.delivery+' wounded will die without more bandages.'),
  opt('Bandages','Treat severe wounds',()=>deliver(false),'Medical supplies help more wounded survive.')
 ])
}
function deliver(ammo){
 S.ammo=ammo;
 if(ammo){S.hurt-=S.delivery;S.dead+=S.delivery}
 const outcome=ammo?'Extra ammunition arrived. '+S.delivery+' died of wounds.':'The wounded got dressings. No extra ammunition arrived.';
 record(ammo?'Ammunition':'Bandages',outcome);
 card('defend','Counterattack expected',S.captured?'retake':null,outcome,S.extended?'Read the scout report':S.classic?'Deploy':'Take cover',S.extended?readFlank:enemy,S.threeWaves?'3 waves · 12 through in total means retreat':S.captured?'Hold the captured trench':'Hold your original trench')
}
function enemy(){defense()}
function infantry(wave,next){
 if(wave===2){
  film('advance','Wave 3 · German assault','25 Germans charge. Can you contain the breach?',3.3,next,null,
   [[.08,'whistle',.24],[.48,'move',.48],[1.2,'burst',.31],[2.16,'maxim',.34]],{mood:'battle'});return
 }
 if(wave){next();return}
 film('advance','The German advance',S.classic?'Red attacks from the right.':'The guns lift. Red attacks from the right.',2.85,()=>{
  if(blood)flashScene('volley','Return fire','The defenders open fire from behind the parapet.',next);
  else next()
 },null,[[.05,'move',.45],[1.25,'burst',.38],[2.22,'volley',.21]])
}
function bombard(wave,lane,loss,killed,next){
 const fit=countFit()-S.defLoss,letter='ABC'[lane],route=names[lane],dur=wave?4.48:5.8;
 const spots=[[235,267,.98],[761,260,.7],[1223,313,1.43]];
 const times=wave?[.74,1.66,2.64]:[.94,2.17,3.41];
 const cues=[];
 for(const [j,b] of times.entries())cues.push([b-.69,'incoming',.24],[b,j===1?'burst':'boom',j===2?.56:.44]);
 const hint='Route '+letter+' · '+route+' loses 1 defense · '+killed+' killed · '+(loss-killed)+' wounded';
 const warning=wave===2?'A third barrage. Fresh German troops are massing behind the smoke.':'Take cover! The Germans are shelling your trench.';
 let revealed=false;
 film('bombard17','German artillery · '+(wave+1)+(S.threeWaves?'/3':'/2'),warning,dur,()=>{
  record('Artillery · Wave '+(wave+1),hint+'. Included in the wave total.');
  next()
 },(g,t)=>{
  const hits=times.filter(b=>t>=b).length;
  soldierCount(fit-Math.floor(loss*hits/3));
  if(!revealed&&hits===3){revealed=true;view.hint=hint;choices.textContent=hint}
  if(reduceMotion)return;
  for(let j=0;j<3;j++){
   const [x,y,z]=spots[(lane+j+1)%3],age=t-times[j];
   shellBurst17(g,x,y,age,z*1.35,j+lane);
   if(age>=0&&age<.32){
    g.fillStyle='rgba(255,205,125,'+(.16*(1-age/.32)**2)+')';
    g.fillRect(0,0,1672,810)
   }
  }
 },cues.sort((a,b)=>a[0]-b[0]))
}
$('explain').onclick=()=>{
 if(paused||!ready||$('explain').hidden)return;
 if(!muted)unlock();
 defenseLesson()
};
function defenseLesson(){
 // Optional practice uses its own
 // positions and never consume supplies, draw incidents or write a checkpoint.
 const before=view,previousTime=time,picked=selected,three=!!(view.opening||S.threeWaves);
 const back=()=>{
  if(before.opening){home();return}
  show({...before,silent:true});time=previousTime;
  if(before.confirm&&picked>=0)choices.children[picked].onclick()
 };
 let swapped=false,ammo=false;
 function practice(){
  const lane=swapped?2:1;
  const {stops,thru}=window.defenseForecast([4,3,4],[4,8,8],swapped?1:2,lane,ammo);
  const hint=thru?'Route '+'ABC'[lane]+' · 8 attack · '+stops[lane]+' stopped · '+thru+' through':'0 through · The extra ammunition covers all three routes.';
  const voice=swapped?(ammo?'both13':'swap13'):(ammo?'ammo13':three?'rules22':'howLine');
  show({art:'map',practiceOnly:true,title:'Practice · Hold the line',voice,hint:hint+(three?' · 12 through in 3 waves = retreat':''),
   draw:(g,t)=>window.practice17(g,reduceMotion?6.4:Math.min(t,6.4),swapped,ammo,blood,three),
   cues:reduceMotion?[]:[[.07,'move',.16],[1.28,'maxim',.17],[3.32,'volley',.15]],
   buttons:[
    opt(swapped?'Swap back':'Swap units','Switch gun and reserves',()=>{swapped=!swapped;practice()}),
    opt(ammo?'Undo extra ammo':'Try extra ammo',ammo?'Remove the bonus':'+1 per route for one wave',()=>{ammo=!ammo;practice()}),
    {title:before.opening?'Back to menu':'Back to orders',sub:'Leave practice',gold:true,tap:back}
   ]})
 }
 practice()
}
function defense(){
 let first=true,nextWaveCard=12;
 const logStart=S.log.length,ordersStart=S.orders.length;
 const retry=()=>{
  S.defLoss=0;S.log.length=logStart;S.orders.length=ordersStart;
  defense()
 };
 startDefense10({three:S.threeWaves,retry,heavy:S.extended&&S.deck[48]>=.5,wall:S.wall,fit:countFit(),held:S.captured,ammo:S.ammo,get blood(){return blood},
  // Each pattern takes three draws. Skip the crossing and story slots on the last wave.
  rand:n=>{if(nextWaveCard===18)nextWaveCard=42;return drawCard(nextWaveCard++,n)},sayEffect:play,breach:breakthrough20(),outcome:outcome21,
  target:wave=>drawCard(wave===2?45:20+wave,3),bombard:S.classic?null:bombard,advance:infantry,
  report:({wave,gun,res,extra,through,killed,hurt,choice})=>{
    if(choice){
     const {chosen,scene}=choice;
     record(scene.title+' · '+chosen.name,chosen.why+' Breakthrough only · '+losses21(chosen)+'. Included in wave '+wave+'.')
    }
    record('Defense · Wave '+wave,'Gun at '+names[gun]+' · Reserves at '+names[res]+(extra?' · Extra ammunition':'')+'. '+through+' through · Wave total '+killed+' killed · '+hurt+' wounded.')
  },loss:n=>{S.defLoss=n},show:(title,buttons,draw,hint,voice,autoSpeak)=>{
   const lanes=buttons[0]?.title?.startsWith('A ·');
   show({title,buttons,draw,hint,art:'map',lanes,confirm:!!lanes,voice,
    defenseHelp:!!voice,silent:!first&&autoSpeak===false});
   first=false
  },end:({dead,hurt,held,breaks,summary})=>{
   S.defLoss=0;S.dead+=dead;S.hurt+=hurt;S.held=S.captured&&held;S.stopped=held;
   S.summary=summary;record('Defense',summary);
   card('loss',S.held?'Captured trench held':held?'Original line held':'Forced to retreat',null,
   (S.threeWaves?breaks+' through in 3 waves':'Counterattack')+' · '+dead+' killed · '+hurt+' wounded','Zoom out',zoom,'See the cost of the attack')
  }
 })
}
function zoom(){
 const draw=(c,t)=>overview10(c,t,$(blood?'mapfx':'map'),S.held,S.dead,S.hurt,S.furthest);
 film('quiet','Your sector · 1916','How much land did you hold?',16.4,()=>{
  show({art:'quiet',title:'The wider front',still:true,draw:(c,t)=>draw(c,17),voice:'end',buttons:[
   opt('Replay zoom','250 m to 180 km',zoom),S.extended&&!S.ended?
    {title:'Send report',gold:true,tap:dispatch,sub:'Check the figures'}:
    {title:'Final roll call',gold:true,tap:score,sub:'What did it cost?'}]})
 },draw,[],{voice:'wide13'})
}
function score(){
 S.ended=true;clearSave();
 show({title:'',art:'quiet',still:true});
 report.hidden=false;
 const situation=S.held?'180 meters held':S.captured?'Captured, then lost':S.stopped?'Original line held':'Forced to retreat';
 const totals=[[countFit(),'Fit'],[S.hurt,'Wounded'],[S.dead,'Killed'],[S.sick,'Off duty']];
 const prev=S.compare;
 const prompt=prev?'Last time · '+prev[0]+' m held · '+prev[1]+' killed · '+prev[2]+' wounded. What changed?':
   S.captured&&!S.held?'Why was the trench easier to take than to hold?':
   S.held?'Was holding this ground worth the losses?':'Which order might have saved the most lives?';
 report.innerHTML='<div class="panel"><div class="eyebrow">Class simulation · 120 soldiers</div><h2>'+situation+'</h2><div class="summary">'+totals.map(([n,txt])=>'<div><b>'+n+'</b>'+txt+'</div>').join('')+'</div><p>'+S.furthest+' m reached · '+(S.held?180:0)+' m held · '+(S.dead+S.hurt)+' casualties</p><p class="ask">'+prompt+'</p><div class="row"></div></div>';
 const row=report.querySelector('.row');
 addButton(row,'Review orders',()=>diary(0));
 addButton(row,'Replay zoom',zoom);
 addButton(row,'Try same mission',()=>begin(S.mode,S.deck,[S.held?180:0,S.dead,S.hurt],S.classic,S.storyVotes,S.threeWaves),'gold');
 addButton(row,'New mission',home)
}
function diary(i){
 const [title,info]=S.log[i];
 report.innerHTML='<div class="panel"><div class="eyebrow">Order '+(i+1)+' of '+S.log.length+'</div><h2>'+title+'</h2><p style="margin:1em auto">'+info+'</p><div class="row"></div></div>';
 const row=report.querySelector('.row');
 if(i)addButton(row,'Previous',()=>diary(i-1));addButton(row,'Final roll call',score);if(i<S.log.length-1)addButton(row,'Next',()=>diary(i+1),'gold')
}
function settings(){
 for(const [id,name,on] of [['blood','Blood',blood],['sound','Sound',!muted],['music','Music',musicOn],['ambient','Ambience',ambientOn]]){
  $(id).textContent=name+(on?' on':' off');$(id).setAttribute('aria-pressed',String(on))
 }
 $('music').disabled=$('ambient').disabled=muted;
 $('pace').textContent=classPace?'Class pace on':'Class pace off';
 $('pace').setAttribute('aria-pressed',String(classPace));
 $('reset').textContent=resetArmed?'Confirm restart':'Restart';
 $('reset').classList.toggle('warning',resetArmed);
 $('full').textContent=(document.fullscreenElement||document.webkitFullscreenElement)?'Exit full screen':'Full screen';
 $('script').textContent=resetArmed?'Restarting clears this class’s current mission. Tap Confirm restart or Resume.':
  view.dilemma?view.hint+' '+view.clue:view.voice?narrator[view.voice][0]:view.story==='breach'&&blood?'They’ve crossed no man’s land. The British are outnumbered in this section. The soldier in the blue scarf fights back. Then another rifle fires.':
  view.hint||'Vote together. Preview an order, then tap it again to confirm. You can change your mind before the second tap.'
}
function pause(){
 if(!ready||paused)return;
 paused=true;resetArmed=false;
 pausedMix=!!mixer?.suspend;
 if(pausedMix)mixer.suspend().catch(()=>{if(paused){pausedMix=false;quiet();soundscape.set(mixer,null,null,true)}});
 else quiet();
 settings();$('screen').hidden=false;$('resume').focus()
}
function resume(){
 if(!paused)return;
 paused=false;resetArmed=false;$('screen').hidden=true;prev=performance.now();
 if(view.opening){home();return}
 if(view.title==='Take the trench'){if(!muted)unlock();brief();return}
 if(view.title==='Company briefing'){
  const sub=classPace?'35–75 seconds per vote · Vote now ends it early':'Class pace off · Turn it on in Pause';
  view.buttons[0].sub=sub;choices.children[0].querySelector('small').textContent=sub;
  choices.children[0].setAttribute('aria-description',sub)
 }
 if(!muted)unlock();backdrop();audioLabels();mixScene();
 if(!muted&&!pausedMix)speak()
}
$('pause').onclick=pause;$('resume').onclick=resume;
$('hear').onclick=()=>{
 if(paused||(!view.voice&&!muted&&!(view.story==='breach'&&blood)))return;
 if(view.story&&!muted){
  const {story,next,wave}=view;
  unlock();playTale(storyArt20.indexOf(story),next,wave);return
 }
 quiet();setMute(false);unlock();audioLabels();mixScene();speak()
};
$('blood').onclick=()=>{
 blood=!blood;try{localStorage.setItem('NMLpreviewBlood',blood?'on':'off')}catch{}
 if(view.story==='breach'){quiet();pausedMix=false}
 resetArmed=false;settings();view.painted=false;backdrop();ctx.clearRect(0,0,1672,941)
};
$('sound').onclick=()=>{
 setMute(!muted);quiet();pausedMix=false;resetArmed=false;
 if(muted)soundscape.set(mixer,null,null,true);
 settings()
};
$('pace').onclick=()=>{
 classPace=!classPace;try{localStorage.setItem('nml.classPace',classPace?'on':'off')}catch{}
 vote.setEnabled(classPace);resetArmed=false;settings()
};
$('music').onclick=()=>{
 musicOn=!musicOn;try{localStorage.setItem('NMLmusic',musicOn?'on':'off')}catch{}
 resetArmed=false;settings()
};
$('ambient').onclick=()=>{
 ambientOn=!ambientOn;try{localStorage.setItem('NMLatmos',ambientOn?'on':'off')}catch{}
 resetArmed=false;settings()
};
$('reset').onclick=()=>{
 if(!resetArmed&&((S.mode&&!S.ended)||getSave())){resetArmed=true;settings();return}
 clearSave();paused=false;resetArmed=false;$('screen').hidden=true;soundscape.set(mixer,null,null,true);home()
};
$('full').onclick=async()=>{
 try{
  const el=document.documentElement;
  if(document.fullscreenElement||document.webkitFullscreenElement)await(document.exitFullscreen||document.webkitExitFullscreen).call(document);
  else await(el.requestFullscreen||el.webkitRequestFullscreen).call(el);
  resume()
 }catch{$('full').textContent='Use board fullscreen'}
};
document.addEventListener('visibilitychange',()=>{
 if(!view.opening){if(document.hidden)pause();return}
 if(document.hidden)soundscape.set(mixer,null,null,true);
 else if(!paused){if(titleOn&&!muted&&(musicOn||ambientOn))unlock(false);syncTitle()}
});
window.addEventListener?.('pagehide',()=>{if(view.opening)soundscape.set(mixer,null,null,true)});
window.addEventListener?.('pageshow',syncTitle);
document.addEventListener('fullscreenchange',settings);
document.addEventListener('webkitfullscreenchange',settings);
const prepare=async im=>{
 if(!im.hasAttribute('src'))im.src=im.dataset.src;
 if(im.decode)await im.decode();else if(!im.complete)await new Promise((res,rej)=>{im.onload=res;im.onerror=rej})
};
async function start(){
 try{
  const direct=location.hash==='#trench-foot';
  if(direct)try{await prepare($('foot19'))}catch{}
  await prepare($('intro'));$('loading').hidden=true;ready=true;
  if(direct){fresh();inspectFeet(false,false,true)}else if(location.hash==='#stories')storyGallery();else home();
  requestAnimationFrame(loop);
  // Keep the initial fetch small on a classroom board. Decode the next few likely scenes.
  const rest=plates.filter(x=>['waiting','grapple','bay','breach','scarf','last','orders','foot19'].includes(x.id))
  async function prefetchScene(){while(rest.length){const el=rest.shift();try{await prepare(el)}catch{el.onerror=null}}}
  await Promise.all([prefetchScene(),prefetchScene(),prefetchScene()])
 }catch(e){
  $('loading').textContent='Could not load the battlefield. Tap to retry.';$('loading').style.pointerEvents='auto';$('loading').onclick=()=>location.reload()
 }
}
start()
})();
