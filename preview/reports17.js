// Short field vignettes. All positions, camera moves and poses derive from the
// local scene clock. No timers, sounds or mutations of the mission deck.
window.reports17=function(g,t,key,i,opt={}){
 const where={
  watch13:[1240,380],wire13:[1295,380],kit13:[825,375],photo13:[416,380],
  gas:[1305,385],signal:[828,374],night:[1220,386],vote13:[1220,386],
  pigeon13:[1330,368],flank13:[1125,370],works13:[436,392],supply:[485,380],
  dusk13:[1280,378],proof13:[843,383]
 };
 if(!where[key])return;
 t=Math.min(3.1,Math.max(0,t));
 const pi=Math.PI,sin=Math.sin,cos=Math.cos,clamp=u=>Math.max(0,Math.min(1,u));
 const ease=(a,b)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
 const noise=k=>(sin(k*23.137+74.5)*1378.87)%1*.5+.5;
 const ink='#201c1c',dark='#101922',warm='#e6be77',cream='#ffedbd';
 function layer(x,y,r=0,s=1){g.save();g.translate(x,y);if(r)g.rotate(r);if(s!==1)g.scale(s,s)}
 const end=()=>g.restore();
 function shade(a,b,c,d,...colors){
  const h=g.createLinearGradient(a,b,c,d);colors.forEach((v,j)=>h.addColorStop(j/(colors.length-1),v));return h
 }
 function finish(fill,stroke,w){
  if(fill){g.fillStyle=fill;g.fill()}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}
 }
 function oval(x,y,a,b,fill,stroke,w=2,r=0){
  g.beginPath();g.ellipse(x,y,a,b,r,0,2*pi);finish(fill,stroke,w)
 }
 function path(p,fill,stroke,w=2){
  g.beginPath();g.moveTo(p[0],p[1]);
  for(let j=2;j<p.length;){
   const v=p[j++];
   if(v==='q'){g.quadraticCurveTo(...p.slice(j,j+4));j+=4}
   else if(v==='c'){g.bezierCurveTo(...p.slice(j,j+6));j+=6}
   else g.lineTo(v,p[j++])
  }
  if(fill)g.closePath();finish(fill,stroke,w)
 }
 const line=(p,c,w)=>path(p,null,c,w);
 function rect(x,y,w,h,c,edge,l=2){
  g.fillStyle=c;g.fillRect(x,y,w,h);
  if(edge){g.lineWidth=l;g.strokeStyle=edge;g.strokeRect(x,y,w,h)}
 }
 function beam(x,y,r,c){
  const h=g.createRadialGradient(x,y,0,x,y,r);
  h.addColorStop(0,c);h.addColorStop(1,'#ffe69a00');oval(x,y,r,r,h)
 }
 function wire(x,y,n,step,drop,col,wide=3){
  for(let a=0;a<n;a++){
   const X=x+a*step;
   line([X,y,'q',X+step/2,y+drop,X+step,y],col,wide);
   for(let b=.16;b<.99;b+=.28){
    let X1=X+step*b,Y=y+2*b*(1-b)*drop;
    line([X1-5,Y-5,X1+4,Y+7],col,wide*.84);
    line([X1-3,Y+7,X1+6,Y-7],col,wide*.84)
   }
  }
 }
 function stakes(x,y,step,n,h,col){
  for(let j=0;j<=n;j++){
   const a=x+j*step;
   line([a+(noise(j)*22-11),y+h,a,y],col,9)
  }
  wire(x,y+8,n,step,29,col,2.7);wire(x,y+33,n,step,9,col,2.2);
 }
 // The view through a darkened optical tube. Draw the sky in three planes.
 function field(night=false,shift=0){
  rect(-245,-245,490,490,night?
    shade(0,-238,0,208,'#0c192b','#324c6a','#b1a396','#505b62','#172434'):
    shade(0,-238,0,208,'#435569','#b68f80','#ffcd80','#766557','#312830'));
  for(let j=0;j<2;j++){
   const col=night?['#455366','#262f3c'][j]:['#a47862','#645054'][j];
   layer(shift*(j+.4),0);
   for(let a=0;a<12;a++){
    const X=-405+a*71,Y=25+j*43-28*noise(a+40*j);
    oval(X,Y,91,28+noise(a+3)*26,col);
    layer(X,Y,-.22+noise(a)*.5,.46+j*.35);
    path([-10,0,-3,-120,3,-141,6,-60,18,0],col);
    for(let k=0;k<3;k++){
     const s=k%2?-1:1;
     line([0,-49-k*28,23*s,-62-k*28,29*s,-85-k*28],col,5-k);
     line([22*s,-62-k*28,43*s,-69-k*28],col,2.5)
    }
    end()
   }
   end()
  }
  rect(-245,45,490,210,shade(0,45,0,219,...(night?['#485364','#243243','#151b24']:['#886e56','#604837','#302b2b'])));
  for(let j=0;j<27;j++){
   const X=noise(j)*510-245,Y=46+noise(j+43)*159;
   oval(X,Y,7+34*noise(j+111),3+noise(j+80)*4,'#13182670');
   line([X-18,Y-5,X+14,Y-5],'#ffe19847',2)
  }
 }
 function flare(x,y,k){
  g.save();g.globalAlpha*=k;
  for(let j=0;j<14;j++)oval(x-j*10,y-j*4+sin(j*.9)*6,14,5+j*.6,'#ffdeb521');
  beam(x,y,167,'#ffda7bee');beam(x,y,54,'#fff9da');oval(x,y,7,7,'#fffde3');
  for(let j=0;j<8;j++){const r=j*.785;line([x,y,x+cos(r)*39,y+sin(r)*39],'#fff6be99',1.4)}
  end()
 }
 // Jointed side-view soldier. Feet follow the ground through the planted phase.
 function man(x,y,size,phase,run,duck=0,armed=false,enemy=false){
  const v=run?sin(phase):.26;
  layer(x,y,0,size);
  oval(0,1,38,6,'#201c2280');
  const waist=-55+Math.abs(v)*5+duck*29,neck=waist-51+duck*24,lean=run?16:6;
  for(const k of [-1,1]){
   const X=v*k*34,Y=-2-(run?Math.max(0,k*cos(phase))*20:0);
   const K=X*.48+8+(run?Math.max(0,k*cos(phase))*14:0)+duck*18;
   const col=k===1?'#66513a':'#292833';
   const L=[0,waist,K,waist*.52+Y*.41,X,Y-4,X+11,Y];
   line(L,dark,16);line(L,col,10);
   line([X-2,Y-4,X+12,Y-2],ink,9)
  }
  layer(0,waist,.23*duck);
  const H=neck-waist;
  rect(-27,H+6,27,34,'#423527',dark,3);
  path([-18,4,-12,H+9,lean-9,H-2,lean+12,H+4,14,6],enemy?'#4d5351':'#6d533a',dark,3);
  line([-14,-8,14,-5],'#372b22',7);
  if(armed)line([lean-10,H-32,-25,-3],'#2b201d',6);
  oval(lean+3,H-14,12,14,'#ae704e',dark,2.6);
  path([lean-14,H-13,'q',lean-16,H-38,lean+5,H-34,'q',lean+19,H-34,lean+19,H-18,lean+23,H-15,lean-18,H-10],enemy?'#3a4141':'#5b503e',dark,3);
  line([lean-13,H-24,lean-6,H-31,lean+7,H-33],warm,1.5);
  const hx=run?lean+16-v*16:lean+23;
  line([lean-6,H+7,lean-v*24,H+25,hx,H+17],dark,16);
  line([lean-6,H+7,lean-v*24,H+25,hx,H+17],'#92704d',9);
  if(run&&!enemy){rect(hx-5,H+11,22,14,'#f0d7a0',ink,1.6);line([hx-5,H+11,hx+6,H+19,hx+17,H+11],ink,1.4)}
  end();end()
 }
 function target(){
  for(let j=0;j<4;j++){
   layer(0,0,j*pi/2);
   line([208,0,78,0],'#17171bc9',2.8);
   for(let h=92;h<188;h+=24)line([h,-5,h,5],'#17171bc9',2);
   end()
  }
  oval(0,0,16,16,null,'#231a19ad',2)
 }
 function optics(){
  const scout=key==='watch13'&&i,flank=key==='flank13',night=key==='night',vote=key==='vote13';
  const scan=ease(.18,2.25),dx=48-97*scan;
  field(night||vote||key==='watch13',dx);
  if(night||vote||scout)flare(68-27*scan,-151+43*scan,night?(i?.98:1-ease(.56,2.5)):scout?(opt.bad?ease(.79,1.39):.1):.5);
  if(vote){
   for(let j=0;j<5;j++){
    const raised=ease(.44+j*.22,.94+j*.22);
    if(i&&j>1)continue;
    man(-152+j*(i?119:73),146,1.27,0,false,1-(i?.52:1)*raised,true)
   }
   for(let j=0;j<10;j++)oval(-235+56*j,146+noise(j)*15,56,37,'#342e2c','#151922',3);
   return
  }
  if(flank&&i===0){
   for(let j=0;j<5;j++)oval(-210+105*j+dx,63+j%2*28,65,13,'#282629','#a87e56',4)
  }else if(flank&&i===2){
   for(let j=0;j<7;j++)for(let h=0;h<4+3*sin(j*.6);h++)
    rect(-245+j*42+dx+(h%2)*16,42-h*20,42,20,'#734336','#352627',2)
  }
  const clue=opt.clues?.[i]?.[1]||'';
  const n=flank?(/No fresh/i.test(clue)?0:/scouts/i.test(clue)?2:7):night?2:scout?1:3;
  for(let j=0;j<n;j++){
   const x=(scout?-117:-39)+(scout?173:night?(i?97:0):76)*scan+(j-(n-1)*.5)*66+(flank?dx:0);
   man(x,91+16*(j%2),scout?1.29:flank?.82:.98,scan*14+j*.8,scout||flank||night&&i,scout?.43:night?(i?.33:1):flank?.16:.54,true,flank||!scout&&!night)
  }
  if(!(flank&&i!==1))stakes(-382+dx,34,120,7,123,dark);
  if(!scout&&!flank&&!night){
   for(let j=0;j<6;j++)oval(-275+110*j+dx,42,158,49,opt.fog?'#dfdfdc80':'#dfdfdc12');
   target()
  }else if(flank)target()
 }
 function pigeon(){
  field(false,0);
  const p=ease(.15,2.46),k=.55+.42*sin(pi*p),f=sin(16.7*p-.3);
  layer(-162+278*p,86-188*p+9*f,-.26+.22*p,k);
  function wing(side){
   layer(0,0,-.18,side?1:.88);
   g.scale(side?1:.75,side?.15+f:.36+f);
   path([-30,-6,'q',-48,-44,-35,-79,-104,-147,-57,-134,'q',5,-118,16,-68,29,-14],shade(0,-136,0,-10,'#213048','#90a4ad','#33445d'),dark,3);
   for(let j=0;j<7;j++)line([-34+j*3,-73-j*3,-98+j*10,-145+j*3],'#0c192da6',2.8);
   line([-51,-91,-10,-114],'#17273a',9);line([-40,-78,-1,-99],'#152335',7);end()
  }
  wing(false);
  path([-23,10,-108,24,-115,-8,-30,-14],shade(-110,0,-34,0,'#141e31','#96aabd'),dark,3);
  path([-69,2,'q',-37,-21,16,-25,47,-48,63,-34,48,-16,'q',45,43,-69,2],shade(0,-24,4,22,'#34425b','#8da3b6','#c0b9ab'),dark,2);
  oval(42,-21,16,24,'#2c5759',null,0,.61);
  oval(55,-44,17,17,'#414d67',dark);
  path([67,-46,89,-37,68,-36],cream,dark,2);
  oval(58,-47,5,5,'#ecac51',dark);oval(58,-47,2,2,dark);
  line([-26,14,-41,23,-54,25],'#b26752',5);line([-34,22,-43,22],warm,8);
  wing(true);end()
 }
 function gas(){
  field(false);
  const p=ease(.15,2.6);
  for(let j=0;j<19;j++)oval(-100-j*22+430*p,109-163*noise(j),104,89,'#ded56048');
  if(!i){
   layer(-19,43,-.8+sin(22*p)*1.72,1.09);
   rect(-12,-32,24,159,shade(-12,0,12,0,'#61371f','#cc9053','#714321'),ink,4);
   for(let j=0;j<10;j++){layer(0,0,pi*j/5);rect(-5,-34,10,24,'#ac743f',ink,3);end()}
   oval(0,0,23,23,'#bb8a56',ink,4);oval(0,0,10,10,'#664327',ink,3);
   for(const k of [-1,1])rect(16,k*28-7,130,14,shade(0,k*28-8,0,k*28+8,'#dfab69','#804828'),ink,3);
   rect(136,-38,18,76,'#986036',ink,4);
   line([136,0,64,0,31,sin(85*p)*8],'#442819',11);line([136,0,64,0,31,sin(85*p)*8],'#f2ce88',6);
   for(const x of [26,145])for(const y of [-27,27])oval(x,y,3.4,3.4,ink);
   end()
  }else{
   rect(44,-162,66,441,'#5d4537',ink,5);
   for(let j=0;j<13;j++)line([50+j*4,-172+83*noise(j),56+j*4,192],'#946949',2);
   const a=-.06+.31*sin(18.78*p);
   layer(-40,155,a);
   path([-45,62,-28,-100,23,-100,36,57],shade(-45,0,36,0,'#35332a','#857041','#493b2d'),ink,4);
   rect(-30,-119,56,36,'#7c6440',ink,4);
   path([-21,-120,-40,-160,-65,-181,-58,-192,-26,-181,-30,-227,-22,-239,18,-235,31,-215,34,-168,18,-121],shade(-56,-204,32,-161,'#f2bd81','#85452f'),ink,4);
   for(let j=0;j<3;j++)line([-16+13*j,-231,-11+13*j,-189],'#703a2a',2.4);end()
  }
 }
 function paper(){
  rect(-250,-250,500,500,shade(-120,-180,160,180,'#f4d4a3','#d9ae70','#af703d'));
  for(let j=0;j<24;j++){
   layer(-220+noise(j)*420,-200+noise(j+86)*460,noise(j),1);
   oval(0,0,25+noise(j)*54,21+noise(j)*37,null,'#4d40282c',1.5);end()
  }
  for(let j=-2;j<3;j++){
   const x=97*j;
   line([x,-216,x,216],'#47200e2d',2);line([x+2,-216,x+2,216],'#ffeda650',2)
  }
 }
 function report(){
  paper();
  if(key==='dusk13'){
   const slow=[-191,48,-130,48,-130,130,15,130,15,-65,153,-65,153,3],fast=[-191,48,153,3];
   for(const s of [-7,7]){layer(0,s);line(slow,'#6d422a',3);end()}
   for(let j=-5;j<6;j++)oval(j*34,68*noise(j+44)-45,17,11,'#47260e37','#5d423051',2);
   for(let a=0;a<(i===2?2:1);a++){
    const f=i===1||a===1?fast:slow,p=ease(.2+a,2.1+a*.6)*(f.length/2-1),j=Math.min(f.length-4,Math.floor(p)*2),u=p-j/2;
    const x=f[j]+(f[j+2]-f[j])*u,y=f[j+1]+(f[j+3]-f[j+1])*u;
    line([...f.slice(0,j+2),x,y],'#a12f22',7);
    oval(x,y,8,8,cream,ink,2)
   }
   layer(153,3);rect(-21,-21,42,42,'#ffefcd',ink);rect(-5,-16,10,32,'#a12f22');rect(-16,-5,32,10,'#a12f22');end();return
  }
  const proof=key==='proof13';
  if(!proof){
   layer(0,0,-.19);
   for(const side of [-1,1]){
    layer(0,side*90);wire(-207,0,4,100,15,'#45372d',2);wire(-207,16,4,100,23,'#45372d',2);end()
   }
   const fresh=key==='wire13'||opt.clues?.[1]?.[0]?.includes('05:10');
   if(fresh)wire(-185,9,4,90,16,'#382820',4);
   else {wire(-185,9,1,120,16,'#392921',4);wire(65,9,1,120,16,'#382820',4)}
   end()
  }else{
   layer(0,0,-.12+i*.07);rect(-128,-154,275,345,'#72442c77');rect(-137,-165,270,340,'#f2dfaf','#9d693d',3);
   for(let j=0;j<10;j++)line([-108,-126+24*j,104,-126+24*j],'#7861435c',2);
   for(let a=0;a<3;a++)for(let j=0;j<13;j++){
    const x=-108+j*16,y=-109+24*a;
    line([x,y,x+7,y-10,x+6,y-2,x+15,y-6],'#322315ad',1.7)
   }
   end()
  }
  const prog=ease(.33,1.83);
  if(!proof){
   const cy=key==='wire13'?-81:i?47:-38;
   layer(0,cy);const a=prog*2.24*pi;g.beginPath();g.ellipse(0,0,94,64,-.24,0,a);finish(null,'#a63525',5);
   layer(cos(a)*94+sin(a)*14,sin(a)*64-cos(a)*22,.8);
   path([0,0,-8,-23,-8,-172,8,-172,8,-23],warm,ink,2);rect(-6,-172,12,146,'#903527');oval(0,0,3,4,ink);end();end()
  }else{
   const p=ease(.86,1.28),q=ease(1.47,2.35);
   if(p>.9){oval(20,65,55,54,'#8b221ab9','#73231a',3);oval(20,65,44,44,null,'#ef9b60',3);for(let j=0;j<8;j++){layer(20,65,j*pi/4);path([0,-36,6,-8,0,0,-6,-8],'#d28251');end()}}
   layer(20-115*(1-p)+245*q,65-225*(1-p)-275*q,.2*(1-p)-q,.87+.28*(1-p+q));
   oval(0,8,66,59,'#422115','#231812',5);oval(0,0,65,54,shade(-54,0,54,0,'#61311a','#eaa667','#593425'),ink,5);
   oval(0,-15,34,40,'#4f1e15',ink,4);oval(-3,-36,46,44,shade(-38,-80,16,-6,'#f7c781','#9f542c','#341819'),ink,4);end()
  }
 }
 function equipment(){
  rect(-250,-250,500,500,shade(-200,-238,60,219,'#885937','#53321e','#241e1a'));
  for(let j=-4;j<5;j++){
   line([-219,j*62,235,j*62],ink,5);
   for(let a=0;a<8;a++)line([-227,j*62+a*7,noise(a)*270-195,j*62+a*7-4,200,j*62+a*7],'#e5ab6e28',1)
  }
  const p=ease(.18,2.2);
  if(key==='signal'){
   for(const k of [-1,1]){
    layer(k*(28+86*(1-p)),0,k*(1-p)*.32);
    line([k*260,27,'q',k*104,-17,0,0],ink,27);
    line([k*260,23,'q',k*104,-21,0,-4],'#606058',5);
    for(let j=-2;j<3;j++)line([0,j*4,-k*19,j*3,-k*40,j*(4+8*(1-p))],'#d0884b',4);
    end()
   }
   for(let j=-3;j<=3;j++){const q=ease(1.29+(j+3)*.15,1.85+(j+3)*.15);if(q>0)rect(j*13,-19,17,39*q,shade(0,-20,0,18,'#161719','#68655a','#241f1b'),ink,2)}
  }else if(key==='works13'){
   for(let j=0;j<15;j++)oval(-200+j*32,-107+noise(j)*12,32,13,'#3b2d23');
   if(i===1)stakes(-240,-161,98,5,62,'#191919');
   else if(i===2)for(let j=0;j<8;j++)for(let k=0;k<2;k++)rect(-227+j*62+k*20,-142+k*35,61,34,'#854b33',ink,3);
   else for(let j=0;j<4;j++)oval(-165+109*j,-137+noise(j)*22,49,11,'#2c211d','#ad7d4a',4);
   for(let j=0;j<9;j++){
    const q=ease(.11+j*.237,.55+j*.237);
    layer((j%3-1)*146+(Math.floor(j/3)%2)*59-24,115-78*Math.floor(j/3)-380*(1-q),.15*(noise(j)-.45)+(1-q)*.4);
    path([-81,20,-72,-27,'q',0,-57,68,-31,86,-39,74,-11,82,26,'q',6,53,-81,25],shade(0,-40,0,37,'#edc47c','#b08b58','#53351d'),ink,4);
    for(let a=0;a<18;a++)line([-71+a*8,-22,-65+a*8,24],'#4b321f55',1.7);
    for(let a=0;a<7;a++)line([-63,-18+a*7,62,-24+a*7],'#e1cc9b50',1.4);
    end()
   }
   return
  }else if(i){
   layer(0,25,0);rect(-156,-88,312,109*p,'#eddab2',ink,3);
   for(let j=0;j<14;j++)line([-145+j*22,-84,-145+j*22,17*p],'#b6a586',1);
   for(const k of [-1,1]){
    layer(k*(58+54*p),-19,-k*p*4);
    oval(0,0,65,65,'#eee1b9','#36261d',4);
    for(let j=0;j<13;j++)oval(0,0,6+4*j,6+4*j,null,'#ae8c68',2);oval(0,0,9,9,'#594432');end()
   }end()
  }else if(key==='kit13'){
   const cut=ease(.89,1.15);
   for(const k of [-1,1]){
    layer(k*51*cut,-100+k*23*cut,k*cut*.21);g.scale(k,1);wire(0,0,2,95,7,'#14151b',9);wire(0,-2,2,95,7,'#b4a79a',3.4);end()
   }
   layer(0,-39,.05);
   for(const k of [-1,1]){
    layer(0,0,k*(.39-.32*ease(.35,.96)+.19*ease(1.33,2.25)));
    path([0,0,-21,-75,0,-95,23,-55,14,9,11,245,-11,245,-16,0],shade(-22,0,22,0,'#222327','#9da29d','#4c4e4f','#292a27'),ink,4);
    line([-7,65,-7,201],'#bfbbb1',2);end()
   }
   oval(0,0,23,23,'#a0a093',ink,4);oval(0,0,13,13,'#625945',ink,2);end()
  }else{
   layer(-250*(1-p),0,.25);
   rect(-490,-46,703,95,'#a7986b',ink,4);
   for(let j=-12;j<6;j++){
    layer(j*34,0);path([-12,84,-12,-24,-7,-33,-5,-69,0,-96,5,-69,7,-33,12,-24,12,84],shade(-12,0,12,0,'#633f21','#edc87b','#996233','#392211'),ink,2);
    rect(-16,-12,32,52,'#574d36ae',ink);line([-13,76,13,76],warm,3);end()
   }end()
  }
 }
 function runner(){
  const p=ease(.06,2.8);
  field(false,-85*p);
  for(let j=0;j<10;j++)oval(-220+65*j-48*p,49,46,21,'#9a8056','#372c22',3);
  for(let j=0;j<10;j++){const x=-246+j*62-82*p;rect(x,69,62,190,'#5e4331',ink,4);line([x+7,73,x+5,185],'#976849',4)}
  man(-134+194*p,135,1.94,24.2*p,true,.10);
  if(opt.bad)flare(-109,-70,ease(.49,.74)*(1-ease(.74,1.58)))
 }
 const [X,Y]=where[key],p=ease(.02,.43);
 if(!p)return;
 layer(X+31*(1-p),Y+18*(1-p),0,(.78+.22*p)*(key==='proof13'?1.11:.995));
 g.lineCap='round';g.lineJoin='round';g.globalAlpha*=p;
 beam(0,9,253,'#120a06ed');
 oval(0,6,219,219,'#0a1019b0');
 oval(0,0,215,215,shade(-105,-211,108,209,'#fff1bc','#866039','#3f2921','#bf8e4c'),dark,5);
 oval(0,0,205,205,dark,ink,3);
 g.save();oval(0,0,196,196);g.clip();
 if(['watch13','flank13','vote13','night'].includes(key))optics();
 else if(key==='pigeon13'&&!i)pigeon();
 else if(key==='gas')gas();
 else if(key==='dusk13'||key==='proof13'||key==='photo13')report();
 else if(key==='signal'&&i||key==='pigeon13')runner();
 else if(key==='wire13'){
  if(i)report();else{
   field(true,-65*ease(.11,2.3));
   stakes(-250,-32,112,5,140,'#32333b');
   stakes(-293,9,129,5,208,'#191c25');
   flare(107,-151,1-ease(.28,2.3));target()
  }
 }else equipment();
 const edge=g.createRadialGradient(0,0,123,0,0,197);
 edge.addColorStop(0,'#04081300');edge.addColorStop(1,'#040813a5');oval(0,0,196,196,edge);
 end();
 oval(0,0,196,196,null,'#ffc67a',2);
 for(let a=0;a<4;a++){layer(0,0,a*pi/2+pi/4);oval(0,210,4.5,4.5,'#9b6d36',ink,2);line([-2,208,2,212],cream,1.3);end()}
 end()
};
