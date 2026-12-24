'use strict';
(()=>{
const $=id=>document.getElementById(id), canvas=$('effects'), ctx=canvas.getContext('2d');
const plates=['map','mapfx','side','sidefx'].map($), routeNames=['Craters','Wire gap','Ruins'];
const commands=['Take cover','Call artillery','Push on'];
const seconds={march:5,hit:3.5,order:3.5,carry:5.5};
const audioMarks={
 march:[[0,'whistle',.27],[.22,'move',.45],[.65,'boom',.46],[1.27,'maxim',.31],[2.35,'burst',.38],[3.4,'volley',.29],[4.12,'boom',.38]],
 hit:[[.16,'maxim',.41],[1.09,'lock',.39],[2.03,'volley',.3]],
 carry:[[0,'move',.38],[2.55,'move',.32]]
};
let audioContext=null, clipsReady={}, playing=new Set(), ready=false, muted=false, blood=true, paused=false;
try{blood=localStorage.getItem('NMLpreviewBlood')!=='off'}catch{}
function unlock(){
 try{
  if(!audioContext){
   audioContext=new(window.AudioContext||window.webkitAudioContext)();
   for(const key in clips){
    const raw=atob(clips[key].split(',')[1]);
    const bytes=Uint8Array.from(raw,x=>x.charCodeAt(0));
    clipsReady[key]=audioContext.decodeAudioData(bytes.buffer).catch(()=>null)
   }
  }
  audioContext.resume().catch(()=>{})
 }catch{}
}
let audioGen=0;
function stop(){
 audioGen++;
 for(const node of playing)try{node.stop()}catch{}
 playing.clear()
}
function play(name,vol=.5){
 if(!audioContext||muted||paused||!clipsReady[name])return;
 const serial=audioGen;
 clipsReady[name].then(buffer=>{
  if(serial!==audioGen||!buffer||muted||paused)return;
  const src=audioContext.createBufferSource(),gain=audioContext.createGain();
  src.buffer=buffer;gain.gain.value=vol;src.connect(gain);gain.connect(audioContext.destination);
  playing.add(src);src.onended=()=>playing.delete(src);src.start()
 })
}
let scene='map',t=0,route=0,action=0,now=true,prev=0,frame=0,queue=[],plate='',plan;
const chooseNode=$('choices'),msg=$('feedback'),pins=$('pins'),meter=$('progress'),report=$('result');
function button(parent,label,fn,cls='',body=''){
 const el=document.createElement('button');el.setAttribute('aria-label',label);el.className=cls;
 el.innerHTML=body;el.onclick=()=>{if(el.isConnected&&!paused){unlock();fn()}};parent.append(el);return el
}
function tag(text){$('status').hidden=!text;$('status').textContent=text}
function note(text){msg.hidden=!text;msg.textContent=text}
function control(key){
 const enabled=key==='map'?routeNames:commands;
 enabled.forEach((name,i)=>{
  const select=()=>{if(key==='map'){route=i;start()}else{stop();action=i;resolve();go('order')}};
  button(chooseNode,name,select,'touch');
  if(key==='map')button(pins,'Route '+('ABC'[i]),select,'touch').style.top=[10.9,34.7,56.5][i]+'%'
 })
}
function start(){
 stop();
 // Fictional risks, not historic loss rates. The gap offers speed but concentrates the men.
 const pressure=Math.floor(Math.random()*3);
 const losses=[9,16,12][route]+pressure;
 plan={exposure:losses,pressure};go('march')
}
function resolve(){
 const loss=[[2,5,16],[7,3,11],[4,6,15]][route][action];
 const distance=[[60,130,100],[80,180,180],[75,145,110]][route][action];
 const reason=[
  ['Shell holes gave cover. Intact wire stopped the advance.','Shells opened a narrow lane through the wire.','The wire trapped men in the open.'],
  ['The men found cover short of the gap.','The barrage silenced the gun at the gap.','The first men reached the trench under heavy fire.'],
  ['The walls gave cover but blocked the route forward.','Shells drove the gunners under cover. Rubble slowed the advance.','The men bunched up at the wire beyond the ruins.']
 ][route][action];
 const all=plan.exposure+loss,dead=Math.floor(all*.29);
 Object.assign(plan,{loss,distance,reason,dead,hurt:all-dead,fit:120-all})
}
function aid(immediate){
 stop();now=immediate;
 const extra=immediate?(action===1?0:route===1?3:1):0;
 const delayed=immediate?0:Math.max(1,Math.floor(plan.hurt/6));
 plan.final={dead:plan.dead+delayed,hurt:plan.hurt-delayed+extra,fit:plan.fit-extra,
  lesson:immediate?(extra?extra+' bearers were wounded crossing exposed ground.':'The barrage gave the bearers time to cross.'):delayed+' died of wounds before help reached them.'};
 go('carry')
}
function go(next){
 scene=next;t=0;prev=performance.now();queue=(audioMarks[next]||[]).slice();
 chooseNode.className='';chooseNode.replaceChildren();pins.replaceChildren();report.hidden=true;
 note('');tag('');meter.hidden=!seconds[scene];$('fit').hidden=scene==='map';
 if(scene==='map'||scene==='await'){
  control(scene);
  if(scene==='await')play('cross',.82)
 }else if(scene==='aid'){
  play('rescue',.8);tag(plan.hurt+' wounded');note(plan.reason);
  chooseNode.className='orders';
  button(chooseNode,'Send bearers',()=>aid(true),'','Send bearers<small>Risk the rescue party</small>');
  button(chooseNode,'Wait for dark',()=>aid(false),'','Wait for dark<small>Risk the wounded</small>')
 }else if(scene==='result'){
  showResult()
 }else{
  chooseNode.className='film';
  if(scene==='march'){
   tag(routeNames[route]);
   chooseNode.textContent=['Shell holes offer cover. The wire beyond them looks intact.','The wire is open. Fog hides the dugout across the gap.','The ruined walls offer shelter. Wire blocks the way out.'][route]
  }else if(scene==='hit'){
   chooseNode.textContent='Machine gun ahead!'
  }else if(scene==='order'){
   queue=action===1?[[.18,'maxim',.25],[.48,'incoming',.26],[1.22,'boom',.56],[1.77,'burst',.45]]:[[.19,'maxim',.43],[1.96,'volley',.4]];
   tag(commands[action]);chooseNode.textContent=['Get down!','Guns, fire!','Keep moving!'][action]
  }else{
   tag(now?'Send bearers':'After dark');chooseNode.textContent=now?(action===1?'The bearers cross while the gun is silent.':'The bearers cross under fire.'):'The wounded waited for darkness.'
  }
 }
 paint()
}
function showResult(){
 const f=plan.final;
 report.innerHTML='<div class="panel"><div class="eyebrow">Class simulation · '+routeNames[route]+' / '+commands[action]+'</div><h2>'+(plan.distance===180?'180 m · Trench reached':plan.distance+' m forward · Attack stalled')+'</h2><div class="summary"><div><b>'+f.fit+'</b>Fit</div><div><b>'+f.hurt+'</b>Wounded</div><div><b>'+f.dead+'</b>Killed</div></div><p>'+f.lesson+' Which order would you change?</p><div class="row"></div></div>';
 report.hidden=false;
 button(report.querySelector('.row'),'Replay attack',()=>{stop();go('hit')},'','Replay attack');
 button(report.querySelector('.row'),'Choose route',()=>{stop();go('map')},'gold','Choose route')
}
function backdrop(){
 const side=scene==='hit'||scene==='await'||scene==='order'||scene==='aid';
 const next=(side?'side':'map')+((blood&&(scene!=='hit'||t>=1.1))?'fx':'');
 const night=scene==='carry'&&!now;
 if(plate===next+night)return;
 plate=next+night;
 for(const el of plates){el.classList.toggle('active',el.id===next);el.classList.toggle('night',night)}
}
function paint(){
 backdrop();ctx.clearRect(0,0,1672,941);
 let count=120,frac=seconds[scene]?Math.min(t/seconds[scene],1):0;
 if(!meter.hidden)meter.firstElementChild.style.transform='scaleX('+frac+')';
 if(scene==='map'||scene==='march'){
  if(scene==='march'){
   ctx.save();ctx.strokeStyle='#ffdc66';ctx.lineWidth=5;
   const [x,y]=[[790,190],[792,422],[755,626]][route];
   ctx.beginPath();ctx.arc(x,y,49+5*Math.sin(t*6),0,Math.PI*2);ctx.stroke();ctx.restore();
   crossing(ctx,t,route,blood);count-=Math.round(plan.exposure*.65*Math.max(0,(t-1.65)/3.35))
  }
  impact(ctx,scene,t,route,action,blood)
 }else if(scene==='carry'||scene==='result'){
  count=scene==='result'||t>3.3?plan.final.fit:plan.fit;
  if(scene==='carry'){
   impact(ctx,'map',t,route,action,blood);
   carry(ctx,t,route,blood);
   if(!now){ctx.fillStyle='#03124066';ctx.fillRect(0,87,1672,724)}
  }
 }else{
  if(scene==='order'||scene==='aid')count=120-plan.exposure-Math.round(plan.loss*(scene==='aid'?1:frac));
  else count=120-Math.round(plan.exposure*(scene==='hit'?.65+.35*Math.min(t/2.6,1):1));
  impact(ctx,scene==='aid'?'await':scene,t,route,action,blood)
 }
 if($('fit').textContent!==String(count))$('fit').textContent=count
}
const following={march:'hit',hit:'await',order:'aid',carry:'result'};
function loop(ms){
 if(!paused&&ready&&scene!=='result'&&ms-frame>26){
  t+=Math.min(.26,Math.max(0,(ms-prev)/1000));prev=frame=ms;
  while(queue.length&&queue[0][0]<=t){const [,clip,volume]=queue.shift();play(clip,volume)}
  if(following[scene]&&t>=seconds[scene])go(following[scene]);else paint()
 }
 requestAnimationFrame(loop)
}
function settings(){
 $('blood').textContent=blood?'Blood on':'Blood off';$('sound').textContent=muted?'Sound off':'Sound on';
 $('blood').setAttribute('aria-pressed',blood);$('sound').setAttribute('aria-pressed',!muted);
 $('full').textContent=(document.fullscreenElement||document.webkitFullscreenElement)?'Exit full screen':'Full screen'
}
function pause(){
 if(!ready||paused)return;paused=true;stop();settings();$('screen').hidden=false;$('resume').focus()
}
function resume(){paused=false;$('screen').hidden=true;prev=performance.now();unlock();paint()}
$('pause').onclick=pause;$('resume').onclick=resume;
$('blood').onclick=()=>{blood=!blood;try{localStorage.setItem('NMLpreviewBlood',blood?'on':'off')}catch{}settings();paint()};
$('sound').onclick=()=>{muted=!muted;settings()};
$('reset').onclick=()=>{stop();resume();go('map')};
$('full').onclick=async()=>{
 try{
  let el=document.documentElement;
  if(document.fullscreenElement||document.webkitFullscreenElement)await(document.exitFullscreen||document.webkitExitFullscreen).call(document);
  else await(el.requestFullscreen||el.webkitRequestFullscreen).call(el);
  resume()
 }catch{$('full').textContent='Use board fullscreen'}
};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&scene!=='map')pause()});
document.addEventListener('fullscreenchange',settings);
Promise.all(plates.map(im=>im.decode?im.decode():im.complete?Promise.resolve():new Promise((resolve,reject)=>{im.onload=resolve;im.onerror=reject}))).then(()=>{
 ready=true;$('loading').hidden=true;go('map');requestAnimationFrame(loop)
}).catch(()=>{$('loading').textContent='Could not load the battlefield. Tap to retry.';$('loading').style.pointerEvents='auto';$('loading').onclick=()=>location.reload()});
})();
