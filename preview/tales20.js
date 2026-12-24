// One fictional scene per counterattack that gets through. Times follow the recorded words.
const tales20=[
 {id:'runner20',title:'The runner',duration:10.94,
  alt:'Ellis runs past a dead field telephone, a folded message in his hand.',
  beats:[[0,'A German helmet rises from a shell hole.'],[3.33,'Ellis runs to warn the next bay.'],[6.04,'The telephone line is dead, so the warning travels on foot.']],
  cues:[[.8,'boom',.23],[3.2,'move',.39],[5.2,'move',.24],[6.6,'burst',.15],[8.42,'move',.25]]},
 {id:'bearers20',title:'The stretcher',duration:11.02,
  alt:'Two bearers shelter with their wounded patient in a shell hole.',
  beats:[[0,'A shot cracks over the craters.'],[2.82,'Two bearers lower their stretcher into the mud.'],[6.35,'The wounded man has to wait while the fight moves past him.']],
  cues:[[.3,'volley',.27],[2.4,'boom',.22],[4.25,'flooded15',.23],[7.45,'move',.32],[9.4,'burst',.15]]},
 {id:'lewis20',title:'The empty drum',duration:12.1,
  alt:'A second soldier lowers a fresh ammunition drum onto a Lewis gun as a German reaches the wire.',
  beats:[[0,'Men slip through a gap in the wire.'],[3.23,'The Lewis gun falls silent.'],[5.71,'A second soldier snaps a fresh drum into place'],[8.7,'as the first attacker reaches the trench.']],
  cues:[[.24,'maxim',.19],[2.25,'maxim',.18],[5.61,'kit15',.28],[7.2,'lock',.36],[9.2,'move',.32]]},
 {id:'coil20',title:'The blind bend',duration:11.55,
  alt:'A German soldier faces a sharp turn in the trench. The British soldiers beyond it are hidden from him.',
  beats:[[0,'A German soldier cuts the last strand of wire.'],[3.82,'He drops into the trench and finds a wall of earth.'],[7.87,'A sharp turn hides the next British position.']],
  cues:[[1.9,'lock',.24],[3.2,'lock',.19],[4.51,'move',.44],[5.06,'flooded15',.2],[8.47,'volley',.17]]},
 {id:'brick20',title:'The lookout',duration:11.08,
  alt:'Behind a brick wall, a British lookout sees a German rifleman through a box periscope.',
  beats:[[0,'A rifle flashes in the ruins.'],[2.69,'A British lookout ducks behind the bricks.'],[5.66,'He lifts a periscope to see over the wall without raising his head.']],
  cues:[[.27,'volley',.23],[2.64,'burst',.15],[3.36,'move',.22],[5.88,'kit15',.25],[9.23,'volley',.15]]},
 {id:'letter20',title:'The letter',duration:11,
  alt:'A friend drags Arthur behind the ruined wall, out of reach of his letter.',
  beats:[[0,'Shots echo through the shattered farmhouse.'],[2.87,'Arthur reaches for a letter that fell from his pocket.'],[6.37,'His mate pulls him into cover.'],[8.66,'The letter stays behind.']],
  cues:[[.23,'burst',.25],[1.58,'volley',.21],[3.53,'mail15',.26],[6.45,'move',.41],[7.35,'boom',.18]]},
 {id:'breach',title:'The blue scarf',duration:12.25}
];
const storyArt20=tales20.map(s=>s.id);
function chooseTale20(card,gaps,first,previous){
 // Three bits choose the first scene at each route. A second breach of
 // the same route gets its companion. Simultaneous gaps can trigger the scarf.
 const bits=Math.floor(card*32),size=Math.max(...gaps);
 const lanes=[0,1,2].filter(i=>gaps[i]===size);
 const lane=lanes[(bits>>3)%lanes.length];
 if(first&&gaps.filter(n=>n>0).length>1&&bits>=24)return 6;
 const pick=lane*2+((bits>>lane)&1);
 return pick===previous?pick^1:pick
}
function storyMotion20(g,id,t){
 g.save();
 const seed=n=>{const a=Math.sin(n*57.63)*9631.142;return a-Math.floor(a)};
 const light=(x,y,r,a,tint='#ffb453')=>{
  if(a<=0)return;
  const k=g.createRadialGradient(x,y,0,x,y,r);
  k.addColorStop(0,'#fffce6');k.addColorStop(.24,tint);k.addColorStop(1,tint+'00');
  g.save();g.globalCompositeOperation='lighter';g.globalAlpha=a;g.fillStyle=k;g.fillRect(x-r,y-r,2*r,2*r);g.restore()
 };
 const dust=(x,y,time,dir=1,intensity=1)=>{
  const u=t-time;
  if(u<0||u>1.12)return;
  light(x,y,96*intensity,.65*Math.max(0,1-u*4));
  g.save();g.globalAlpha=.9*(1-u/1.12);
  for(let i=0;i<33;i++){
   const speed=intensity*(80+seed(i)*235),r=2+6*seed(i+100);
   const X=x+dir*speed*u*(seed(i+21)*1.4-.32),Y=y-speed*u*seed(i+5)*1.6+420*u*u;
   g.fillStyle=['#512e1a','#c18b59','#ffe2a8','#7b5235'][i%4];
   g.beginPath();g.ellipse(X,Y,r,r*.48,seed(i+6)*9+u*7,0,6.284);g.fill()
  }
  g.restore()
 };
 const glint=(x,y,at,r=44)=>{
  const a=Math.max(0,1-Math.abs(t-at)*2.5);
  if(a)light(x+22*(t-at),y,r,.52*a,'#c9eaff')
 };
 const water=(x,y,at)=>{
   const age=t-at;if(age<0||age>1.6)return;
   g.save();g.strokeStyle='#ffdeaa';g.lineWidth=3;
   for(let j=0;j<3;j++){const u=age-j*.22;if(u<0||u>1.12)continue;
    g.globalAlpha=.75*(1-u/1.12);g.beginPath();g.ellipse(x,y,u*66,u*12,0,0,6.284);g.stroke()
   }
   g.restore()
 };
 if(id==='lewis20'||id==='coil20'){
   g.save();g.lineWidth=1.45;g.strokeStyle='#cbe5ff48';g.beginPath();
   for(let i=0;i<152;i++){
    const speed=630+seed(i)*370;
    const x=((seed(1100+i)*1980-t*speed*.23)%1980+1980)%1980-125;
    const y=(seed(700+i)*1090+t*speed)%1090-45;
    g.moveTo(x,y);g.lineTo(x-5,y+22)
   }g.stroke();g.restore()
 }
 switch(id){
 case 'runner20':
  dust(1201,193,.8,-1,1.14);dust(1340,286,6.62,1,.52);
  glint(1028,370,3.8,82);glint(220,491,6.9,78);break;
 case 'bearers20':
  dust(905,250,.35,-1);dust(1297,135,2.43,1,1.24);
  glint(411,741,4.1);glint(1442,719,4.36);dust(1108,238,9.45,1,.58);break;
 case 'lewis20':
  for(const at of [.25,.49,2.26,2.62])light(1656,566,168,Math.max(0,1-Math.abs(t-at)*12)*.7);
  glint(795,493,6.15);glint(886,512,7.16,72);glint(1374,245,9.32,31);break;
 case 'coil20':
  glint(175,227,1.94,58);glint(215,239,3.21,43);
  water(1347,646,4.78);water(1263,714,5.24);dust(1054,415,8.49,-1,.66);break;
 case 'brick20':
  for(const shot of [.27,2.64,9.23]){
   light(1279,302,124,.93*Math.max(0,1-Math.abs(t-shot)*7));
   dust(706,253,shot+.1,-1,.86)
  }
  glint(605,137,6.91,65);glint(544,501,7.61,44);break;
 case 'letter20':
  dust(1441,229,.23,-1);dust(1396,281,1.58,-1,.72);
  dust(1504,438,7.36,-1,.77);water(1142,816,3.18);water(1235,854,8.68);
  light(1204,791,186,.12*Math.max(0,1-Math.abs(t-9.53)/1.8));break
 }
 g.restore()
}
