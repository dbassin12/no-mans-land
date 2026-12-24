// Two independent looping stems. Recordings are packaged locally, including in the offline edition.
window.classMix=function(){
 const layers={score:{},world:{}},cache={};
 let engine=null,voice=false,opening=false,master;
 // All stems and one-shots share the same headroom at the board speakers.
 function output(context){
  if(!master){
   master=context.createGain();master.gain.value=.69;
   master.connect(context.destination)
  }
  return master
 }
 function level(bus){
  if(opening)return bus===layers.score?.47:.14;
  if(bus===layers.score)return voice?.105:.39;
  return voice?.16:.52
 }
 function fade(node,value,seconds){
  const p=node.gain,now=engine.currentTime;
  if(!p.linearRampToValueAtTime){p.value=value;return}
  if(p.cancelAndHoldAtTime)p.cancelAndHoldAtTime(now);
  else{const v=p.value;p.cancelScheduledValues(now);p.setValueAtTime(v,now)}
  p.linearRampToValueAtTime(value,now+seconds)
 }
 function end(bus,instant){
  const {src,vol}=bus;if(!src)return;
  if(!instant)fade(vol,0,.62);
  try{src.stop(instant?0:engine.currentTime+.68)}catch{}
  bus.src=null;bus.vol=null
 }
 function stem(bus,name,instant){
  if(!engine||(!instant&&bus.name===name))return;
  const token=bus.token={};bus.name=name;
  if(!name){end(bus,instant);return}
  const data=window.sceneTracks?.[name];
  if(!data){bus.name=null;end(bus,instant);return}
  try{
   if(!cache[name]){
    const bin=Uint8Array.from(atob(data.slice(data.indexOf(',')+1)),c=>c.charCodeAt(0));
    cache[name]=engine.decodeAudioData(bin.buffer).catch(()=>null)
   }
   cache[name].then(buf=>{
    if(token!==bus.token)return;
    end(bus,instant);
    if(!buf){bus.name=null;return}
    const src=engine.createBufferSource(),vol=engine.createGain();
    src.buffer=buf;src.loop=true;src.connect(vol);vol.connect(output(engine));
    vol.gain.value=0;src.onended=()=>{src.disconnect?.();vol.disconnect?.()};
    bus.src=src;bus.vol=vol;
    src.start(0);fade(vol,level(bus),1.05)
   }).catch(()=>{if(token===bus.token)bus.name=null})
  }catch{bus.name=null}
 }
 return {
  output,
  underVoice(on){
   if(voice===on)return;voice=on;
   for(const bus of Object.values(layers))if(bus.vol)fade(bus.vol,level(bus),on?.11:.8)
  },
  set(context,music,atmos,hard=false,title=false){
   if(!context)return;
   engine=context;
   if(opening!==title){
    opening=title;
    for(const [bus,key] of [[layers.world,atmos],[layers.score,music]]){
     if(bus.vol&&bus.name===key)fade(bus.vol,level(bus),.45)
    }
   }
   stem(layers.score,music,hard);stem(layers.world,atmos,hard)
  }
 }
};
