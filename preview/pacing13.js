/* One shared screen. The class can discuss, vote early or take longer to decide.
   Only the host's active game clock advances the timer. */
window.classVote13=function(options){
 'use strict';
 const {$,canTap=()=>true,toggle=()=>{}}=options;
 const box=$('debate'),prompt=$('debatePrompt'),button=$('voteNow'),bar=$('debateBar');
 const questions={
  waiting:['What can a tired sentry miss?', 'Who gets to rest tonight?'],
  mail13:['What could give the position away?', 'What could he safely send home?'],
  rats:['Why do the rats keep coming back?', 'What will protect tomorrow’s food?'],
  clean:['How could waste reach the men?', 'What danger would your order leave?'],
  sick13:['What did both squads share?', 'Which clue rules out another cause?'],
  baths13:['Where could lice survive a wash?', 'Who stands guard during the wash?'],
  flood:['What changes if the water falls?', 'Which job can wait until morning?'],
  boots:['Will the socks stay dry overnight?', 'What would prevent trench foot?'],
  ration13:['What could delay the food party?', 'Is the shorter route worth the risk?'],
  relief13:['Who is watching during the change?', 'What could give the relief away?'],
  night:['What does the flare reveal?', 'What can the patrol learn tonight?'],
  gas:['Who can see the warning?', 'How will it reach the next bay?'],
  signal:['When will the next order arrive?', 'Will one message be enough?'],
  watch13:['What can’t the periscope show?', 'Is a closer look worth the risk?'],
  pigeon13:['Where does this pigeon fly home?', 'Who needs to get the message?'],
  wire13:['What can the patrol see now?', 'What might alert the other side?'],
  kit13:['Who needs each item, and when?', 'What if the other kit never comes?'],
  photo13:['Which report has stronger evidence?', 'What if the wire is still intact?'],
  map:['Where is the cover?', 'What could slow you down?'],
  works13:['Which route is exposed?', 'Where will sandbags help most?'],
  side:['How far is the next cover?', 'Who pays the price of moving fast?'],
  push:['How much ground is left?', 'What would justify pulling back?'],
  grapple:['Who can reach the bend first?', 'Who benefits if you wait?'],
  rescue:['Who is exposed on the crossing?', 'Who takes the risk if you wait?'],
  dusk13:['What changes after dark?', 'How much time can the wounded lose?'],
  supply:['Who needs the load first?', 'Who waits if you choose this load?'],
  flank13:['Where does the trench turn?', 'Which clue points to a weak flank?'],
  quiet:['How much ground did you keep?', 'Was it worth the cost?'],
  generic:['Which clue supports your order?', 'Make the case for another order.']
 };
 let enabled=true,duration=0,time=0,lines=[],phase=-1,lastSecond=-1;
 prompt.setAttribute('aria-live','polite');
 bar.setAttribute('aria-hidden','true');
 button.setAttribute('aria-label','Vote now. End discussion time.');
 function waiting(){return enabled&&time<duration}
 function paint(){
  box.hidden=!waiting();
  if(box.hidden){box.removeAttribute('data-clock');return}
  const seconds=Math.max(1,Math.ceil(duration-time));
  if(seconds!==lastSecond){
   box.setAttribute('data-clock',seconds+'s');
   lastSecond=seconds
  }
  // 15 and 38 seconds in a full minute. Shorter decisions preserve the three stages.
  const p=time/duration;
  const next=p<.25?0:p<38/60?1:2;
  if(phase!==next){
   phase=next;
   prompt.textContent=lines[phase];
   box.setAttribute('data-phase',String(phase))
  }
  bar.style.transform='scaleX('+(1-p)+')'
 }
 function start(v={}){
  const off=v.defenseHelp||v.lesson||v.practiceOnly||v.opening||v.defense;
  duration=!off&&Number.isFinite(v.timer)&&v.timer>0?v.timer:0;
  time=Number.isFinite(v.voteElapsed)?Math.max(0,Math.min(duration,v.voteElapsed)):0;
  phase=lastSecond=-1;
  box.classList.toggle('laneVote',!!v.lanes);
  let key=v.art;
  if(v.lanes&&/sandbag|fortif|strengthen|reinforce/i.test(v.title))key='works13';
  else if(questions[v.voice])key=v.voice;
  else if(key==='clean'&&/sick|illness|squads/i.test(v.title))key='sick13';
  else if(key==='craters')key='photo13';
  else if(key==='defend')key='flank13';
  const pair=questions[key]||questions.generic;
  lines=[v.lanes?'Compare all three routes':'Find a clue. Pick a side.',v.prompts?.[0]||pair[0],v.prompts?.[1]||pair[1]];
  paint()
 }
 function skip(){
  if(!waiting()||!canTap())return;
  time=duration;
  paint();toggle()
 }
 function tick(dt){
  if(!waiting()||!Number.isFinite(dt)||dt<=0)return;
  time+=dt;
  if(time>=duration-1e-7)time=duration;
  paint();
  if(!waiting())toggle()
 }
 function setEnabled(flag){
  const before=waiting();
  enabled=!!flag;
  paint();
  if(before!==waiting())toggle()
 }
 button.onclick=skip;
 return {start,tick,waiting,skip,setEnabled,elapsed:()=>time}
};
