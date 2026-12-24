// Field details. The clock belongs to the host so all 25 outcomes can be
// paused, replayed or read as still illustrations without scheduling timers.
(function(){
 'use strict';
 const tau=Math.PI*2,{cos,sin}=Math;
 const clamp=x=>Math.max(0,Math.min(1,x));
 const hash=k=>Math.sin(73.2*k+.71)*.5+.5;
 window.camp17=function(g,t,key,i,opt={}){
  const T=Math.min(3,Math.max(0,t));
  const p=(s,d)=>{const a=clamp((T-s)/d);return a*a*(3-2*a)};
  if(!T)return;
  const dark='#241c1b',brass='#deae58',edge='#ffdf99',paper='#f4dfac',rust='#9e3526',white='#fff1cd',steel='#9ca598';
  g.save();g.lineJoin='round';g.lineCap='round';
  const opacity=g.globalAlpha;
  g.beginPath();g.rect(0,105,1672,575);g.clip();
  const oval=(x,y,r,h,c,b,w=3,a=0)=>{
   g.beginPath();g.ellipse(x,y,r,h,a,0,tau);
   if(c){g.fillStyle=c;g.fill()}
   if(b){g.lineWidth=w;g.strokeStyle=b;g.stroke()}
  };
  function path(q,c,b,w=3){
   g.beginPath();g.moveTo(q[0],q[1]);
   for(let j=2;j<q.length;j+=2)g.lineTo(q[j],q[j+1]);
   if(c){g.closePath();g.fillStyle=c;g.fill()}
   if(b){g.strokeStyle=b;g.lineWidth=w;g.stroke()}
  }
  const ln=(x,y,X,Y,c,w)=>path([x,y,X,Y],null,c,w);
  function rect(x,y,w,h,c,b,s=3){
   g.fillStyle=c;g.fillRect(x,y,w,h);
   if(b){g.lineWidth=s;g.strokeStyle=b;g.strokeRect(x,y,w,h)}
  }
  function move(x,y,a=0,k=1){
   g.save();g.translate(x,y);g.rotate(a);g.scale(k,k)
  }
  function fade(f){g.globalAlpha=opacity*p(0,.35)*f}
  function ramp(y,h,...cols){
   const f=g.createLinearGradient(0,y,0,y+h);cols.forEach((c,j)=>f.addColorStop(j/(cols.length-1),c));return f
  }
  function lens(x,y,art,pale=false){
   const q=p(0,.49);
   move(x+25*(1-q),y+48*(1-q),0,(.8+.2*q)*1.22);
   fade(1);
   oval(5,7,159,159,'#170e0fbf');
   oval(0,0,154,154,ramp(-154,308,edge,'#7e5836','#f9d17d','#955d28'),dark,4);
   oval(0,0,147,147,null,'#71431d',2);
   oval(0,0,141,141,null,'#ffe4a1',4);
   oval(0,0,138,138,pale?ramp(-135,270,'#ba9867','#f2da9c','#c89661'):ramp(-135,270,'#25262b','#454644','#28231f'),dark,4);
   g.clip();
   for(let j=0;j<100;j++){
    const u=280*hash(j*2)-140,v=276*hash(j+30)-138;
    ln(u,v,u+2+16*hash(j+40),v-3,pale?'#65452027':'#efb56815',.8)
   }
   art();
   fade(1);const vignette=g.createRadialGradient(0,0,98,0,0,139);
   vignette.addColorStop(0,'#140f0a00');vignette.addColorStop(1,'#140f0a5b');
   oval(0,0,139,139,vignette);oval(0,0,137,137,null,dark,4);
   g.restore()
  }
  function sheet(lines,report){
   move(report?1050:1008,463+43*(1-p(0,.45)),-.025+.1*(1-p(0,.49)),1);
   fade(1);
   const x=-467,y=-174;
   rect(x+8,y+12,934,348,'#160c09a6');
   rect(x,y,934,348,ramp(y,348,'#e0b77d','#ffedc1','#efd4a1'),dark,5);
   rect(x+11,y+10,912,327,'#ffebbb4a','#906a40',1.5);
   for(let j=0;j<180;j++){
    const a=x+hash(j)*904,b=y+hash(j*7)*343;
    ln(a,b,a+hash(j+12)*27,b-1,'#835d303e',1)
   }
   ln(-303,-155,-303,155,'#9f443786',2);
   ln(-296,-155,-296,155,'#9f443788',1);
   g.textAlign='left';g.textBaseline='middle';
   const rows=lines.map(r=>r[1].split(/\s*·\s*/));
   lines.forEach(([label,txt],j)=>{
    const Y=100*(j-1);ln(x+23,Y+31,440,Y+31,'#45536173',2);
    g.fillStyle='#773120';g.font='bold 30px Georgia,serif';g.fillText(label,x+29,Y,130);
    g.fillStyle='#32231a';g.font='italic 36px Georgia,serif';
    if(report)rows[j].forEach((part,m)=>g.fillText(part,-240+m*229,Y,178));
    else g.fillText(txt,-271,Y,701)
   });
   function strike(index,start,ink){
    const u=p(start,.69);
    if(!u)return;
    const y=(index-1)*100;
    const w=Math.min(706,g.measureText(lines[index][1]).width+13);
    const bx=-272+w*u;
    for(let j=0;j<4;j++)ln(-271,y-15+j*9,bx,y-16+j*10,ink,10);
    if(u<1){
     move(bx,y-.2,.69);
     rect(-10,-245,20,217,'#7d4c28',dark,3);
     rect(-6,-243,6,213,brass);
     path([-11,-29,0,3,11,-29],brass,dark,2);ln(0,0,0,-10,dark,5);
     g.restore()
    }
   }
   if(report){
    const match=rows[0].findIndex((v,m)=>v===rows[1][m]&&v!==rows[2][m]);
    const bx=-174+229*i,u=p(.5,.61);
    if(u>0)for(let row of [-100,0])ln(bx-82,row+34,bx-82+164*u,row+34,match===i?'#275342':rust,6);
    if(match>=0){
     const x=-174+229*match;
     for(let j=0;j<2;j++){
      g.strokeStyle=match===i?'#23634f':rust;g.lineWidth=6;
      g.beginPath();g.ellipse(x,(j-1)*100,99,40,-.035,-1,-1+tau*1.04*p(1.05+j*.59,.66));g.stroke()
     }
     if(match!==i){const a=p(1.15,.37);for(let row of [-100,0])ln(bx-76,row+31,bx-76+a*153,row+31-a*56,rust,5)}
    }
   }else{
    strike(i,.44,'#251f1df4');
    const leak=lines.findIndex(a=>/Arras|Friday|bridge/.test(a[1]));
    if(leak>=0&&i!==leak)strike(leak,1.62,'#862918ef')
   }
   g.restore()
  }
  function helmet(x,y,z=1){
   move(x,y,0,z);
   oval(0,5,20,17,'#26170878');oval(0,0,18,16,'#b7aa7a',dark,3);
   oval(0,-2,13,11,'#777651',dark,1.5);oval(-4,-6,6,3,'#b7b381',null,0,-.4);
   oval(0,-2,2,2,brass,dark,1);g.restore()
  }
  function steam(x,y,k=1){
   for(let j=0;j<14;j++){
    const a=clamp((T-.32-j*.16)/1.53),b=k*(9+13*a);
    const u=x+k*(23*sin(j*4.1)+21*sin(j+5*a)*a),v=y-118*a*k;
    oval(u,v,b,b*1.4,'rgba(247,246,234,'+(.32*sin(Math.PI*a))+')')
   }
  }
  function crate(a){
   const wood=ramp(-36,154,'#e5a153','#8f562f','#bf7e3c');
   rect(-101,-13,202,108,wood,dark,5);
   for(let j=0;j<4;j++)ln(-99,13+j*22,99,13+j*22,'#4e2b1d',2);
   for(let j=0;j<18;j++)ln(hash(j)*129-99,-4+j*5,hash(j)*129-53,-6+j*5,'#492a1c77',1);
   for(const X of [-81,66]){
    rect(X,-12,16,106,'#5a5d53',dark);
    for(let v of [1,80])oval(X+8,v,3,3,brass,dark,1.3)
   }
   for(let j=0;j<5;j++){
    move(-68+34*j,-28+.5*j,.17*sin(j));
    rect(-18,-25,36,41,'#e6ba6d','#6c371c',3);
    for(let l=0;l<9;l++)oval((l%3-1)*10,-4+10*(Math.floor(l/3)-1),1.7,1.7,'#8d4b19');
    g.restore()
   }
   const h=104*(1-a);
   rect(-109,-82-h*.63,218,77+h,wood,dark,5);
   for(let j=0;j<3;j++)ln(-107,-69-h*.61+j*(22+h*.31),107,-69-h*.61+j*(22+h*.31),'#55261e',2);
   for(const X of [-85,61])rect(X,-81-h*.63,23,75+h,'#626558',dark);
   if(a>.95)rect(-18,-20,36,40,brass,dark,4);
   if(key==='flood'){
    // Pull a waxed canvas cover over the box and prop it above the water.
    const q=p(1.53,.96);
    move(-267*(1-q),-72+16*q);
    path([-118,64,-109,-43,91,-45,126,48,93,32,33,42,-32,26],'#686946',dark,4);
    path([-109,-43,-89,-67,77,-69,91,-45],'#919268',dark,3);
    for(const x of [-70,-31,32,67]){
     const h=x>0?30:21;
     ln(x,-40,x+8,h,'#40432e',3);
     ln(x+10,-40,x+18,h,'#a8a986',2)
    }
    g.restore();
    for(let j=0;j<4;j++)ln(-147,110+13*j,146,108+13*j,'#69939e',13);
    for(let j=0;j<5;j++)ln(j*32-86,118-7*sin(12*q+j),j*32-66,115-7*sin(12*q+j),'#cbf0fc',2)
   }
  }
  function can(x,y,z){
   move(x,y,0,z);
   rect(-20,-22,40,43,ramp(-22,43,'#e3d8b9','#a79578','#c4b595'),dark,3);
   oval(0,-22,20,6,steel,dark,3);oval(0,-22,14,3,null,dark,1.4);
   rect(-18,-10,36,20,'#854430',dark,2);ln(-11,0,11,0,edge,3);
   g.restore()
  }
  function routes(relief){
   // The overhead sketch is in the same orientation for both orders.
   const points=[[-154,78],[-59,79],[-60,16],[45,17],[44,-65],[162,-66]];
   function point(f){
    let n=Math.min(4,Math.floor(f*5)),k=f*5-n;
    return points[n].map((a,h)=>a*(1-k)+points[n+1][h]*k)
   }
   for(let j=0;j<5;j++)for(let a of [58,47,36])ln(...points[j],...points[j+1],a===58?dark:a===47?'#996736':'#563d2e',a);
   for(let j=0;j<90;j++){
    const [x,y]=point(j/90),q=Math.floor(j/18)%2===0;
    ln(x-(q?0:13),y-(q?13:0),x+(q?0:13),y+(q?13:0),'#d0a67677',3)
   }
   if(relief){
    for(let j=0;j<7;j++){
     const f=i?p(.23+Math.floor(j/2)*.35,1.49):p(.24,1.82);
     const dist=i?.074*j+.092*Math.floor(j/2):.063*j;
     const z=(i?.92:.759)*f+.09-dist;
     const [x,y]=point(clamp(z));
     helmet(x,y,1)
    }
    if(opt.bad){
     if(!i){
      const a=p(1.27,.6);
      for(let j=0;j<16;j++){
       const r=hash(j)*42;
       oval(45+r*cos(j)*a,17+r*sin(j)*a-16*a,16*a,18*a,j%3?'#5139338a':'#8f7a5dbd')
      }
     }else oval(40,-70,118,40,'rgba(255,238,179,'+(.35*p(1.55,.89))+')')
    }
   }else{
    if(i===1||i===2){
     const f=p(.28,1.91);
     for(let j=0;j<9;j++){
      const d=Math.min(f,j/9+.07);
      if(d>j/9)ln(-101+184*j/9,74-133*j/9,-101+184*d,74-133*d,dark,8);
      if(d>j/9)ln(-101+184*j/9,74-133*j/9,-101+184*d,74-133*d,edge,4)
     }
     can(-101+184*f,74-133*f,1.19);
     if(opt.bad){
      const a=sin(p(.66,1.2)*Math.PI);
      for(let j=0;j<8;j++)ln(0,0,70*cos(j*tau/8),70*sin(j*tau/8),'rgba(255,238,140,'+a+')',6)
     }
    }
    if(i!==1)can(...point(.09+(i?.529:.764)*p(.27,2.18)),1.23)
   }
  }
  function louse(x,y,a,z){
   move(x,y,a,z);
   for(let s of [-1,1]){
    for(let j=0;j<3;j++){
     const dy=10*(j-1);
     path([3*s,dy,13*s,dy-5,18*s,dy+(j-1)*7+sin(13*T+j)*4],null,dark,2.9)
    }
    ln(0,-11,s*8,-23,dark,2)
   }
   oval(0,6,9,14,'#9a6133',dark);
   for(let j=0;j<4;j++)ln(-6,3+j*4,6,4+j*4,dark,1.4);
   oval(0,-5,7,7,'#674326',dark,2);oval(0,-13,6,5,'#976d37',dark,2);
   g.restore()
  }
  function seam(){
   const q=p(.41,1.5),v=p(.58,1.22);
   rect(-148,-145,296,286,ramp(-76,172,'#a28857','#654f37','#b5a273'));
   for(let k=-29;k<30;k++){
    ln(-145,k*5,145,k*5-11,'#42261054',2);
    ln(k*6,-145,15+k*6,145,'#f1d19944',1.7)
   }
   rect(-145,8,290,44,'#705834',dark,4);
   for(let k=0;k<18;k++){
    ln(k*15-126,24,k*15-119,20,'#debf89',3);
    ln(k*15-127,37,k*15-118,38,'#c2aa72',3)
   }
   for(let j=0;j<7;j++)oval(-73+j*23,4-hash(j)*5,4,7,'#f0d9a7','#563b1f',1.6,j);
   if(i===1){
    for(let j=0;j<3;j++){
     const h=clamp((q*3-j*.53)*.92);
     const x=(j-1)*61;
     louse(x,(j===0?-48:-34)-h*162,j*.55,.97)
    }
    const x=-135+304*q;
    move(x,-39-.12*130*q,.19);
    rect(-38,-55,76,32,'#95602d',dark,4);
    for(let j=0;j<8;j++)ln(-31+j*9,-23,-31+j*9,26,'#d5be90',4);
    g.restore()
   }else{
    for(let j=0;j<4;j++){
     const x=-68+47*j,y=83+8*sin(2*j);
     louse(x,y-.5*q*33,j*.43,.77)
    }
    const x=-178+354*q;
    rect(x-162,-150,161,302,'#8ca7ba58');
    for(let j=0;j<10;j++)oval(x-68+48*sin(3.4*j),110-j*21,10,10,'#c8e6f453','#e9f6fcbb',1.7);
    move(-118+178*v,-45,.08);
    rect(-67,-34,134,68,ramp(-30,66,'#f5e6bd','#d6c386'),dark,4);
    rect(-60,-26,120,51,'#f4e5c2','#ba9f6e',2);
    g.restore()
   }
  }
  function bucket(boil,clothes=false){
   const f=p(.51,1.76);
   path([-88,3,-73,89,69,89,88,3],ramp(0,95,'#868b80','#57594d','#b8bcad'),dark,5);
   for(let k=0;k<7;k++)ln(k*24-72,7,k*21-63,81,'#17181960',2);
   for(let x of [-76,76])oval(x,22,7,7,brass,dark,3);
   if(boil){
    for(let j=0;j<8;j++){
     const x=13*j-43;
     const y=75-23*hash(j)-8*sin(9*T+5*j);
     path([x-10,109,x,y,x+13,105],j%2?'#fe8e33':'#ffd571','#762b20',1)
    }
    ln(-81,92,79,92,dark,8)
   }
   oval(0,1,91,25,'#34291e',steel,5);
   oval(0,5,81,18,'#767d6c',dark,3);
   for(let j=0;j<14;j++){
    const k=(T*1.6+j*.67)%1,x=60*sin(j*4.5),y=6+6*sin(j)-7*k;
    oval(x,y,3+3*k,2+2*k,null,'rgba(245,243,225,'+(.48*sin(Math.PI*k))+')',2)
   }
   if(clothes){
    move(0,6-105*(1-p(.32,.81)),.1);
    path([-65,-17,-41,-42,-18,-28,0,-42,36,-33,67,-17,49,7,-57,4],ramp(-45,47,'#e0c995','#7f613d'),dark,4);
    for(let j=0;j<5;j++)ln(-41+j*20,-26,-48+j*20,-2,'#614226',3);
    g.restore()
   }
   steam(5,-6,1.1)
  }
  function latrine(){
   // Shift the privy away from the well and cover the pit with a fitted lid.
   const q=p(.4,1.4);
   path([-127,26,-75,7,-22,41,39,78,113,58,146,127,-93,140], '#5b91a0',dark,4);
   for(let j=0;j<8;j++)ln(-90+j*19,65+33*sin(j*.37),-72+j*19,66+33*sin(j*.37),white,2);
   move(-62+119*q,9-58*q);
   rect(-38,-37,76,85,'#a76c3e',dark,3);
   for(let j=0;j<6;j++)ln(-32+j*13,-37,-32+j*13,47,'#523520',2);
   path([-49,-36,1,-70,49,-37], '#775533',dark,5);
   rect(-22,-21,44,68,'#211d1c',dark,4);
   const w=43*p(1.74,.58);
   if(w>0){rect(-22,-21,w,68,'#795432',dark,3);oval(-29+w,10,3,3,brass)}
   g.restore();
   const a=1-p(1.64,.86);
   for(let j=0;j<5;j++)oval(-71+cos(6*T+j)*26,-30+sin(7*T+j)*16-142*(1-a),4,2,dark,null,0,j)
  }
  function socks(){
   const q=p(.39,1.05),storm=key==='boots';
   for(const j of [0,1]){
    move((j?35:-50)+(1-q)*(j?99:-99),-1,-.12,1);
    const knit=[-28,-98,27,-98,26,15,62,42,64,59,50,74,-7,57,-33,41];
    path(knit,j?'#c7baa1':'#e3d4b6',dark,5);
    rect(-31,-95,61,24,'#94866a',dark,3);
    for(let k=0;k<8;k++)ln(-25+k*7,-93,-25+k*7,-72,'#dfd0a5',2);
    for(let k=0;k<12;k++)ln(-26,-65+8*k,22,-61+8*k,'#8e775884',2);
    path([-30,14,-4,21,-15,50,-31,41],'#a08c6c',dark,2);
    if(storm)path(knit,'rgba(56,73,83,'+(.56*p(1.37,1.1))+')');
    g.restore()
   }
   if(storm){
    const f=p(.66,.89),y=165-124*f;
    path([-137,y,-73,y-7,-5,y+4,65,y-4,138,y,134,150,-150,150],'#51768ad3','#a8ccda',3);
    for(let j=0;j<7;j++)ln(-87+j*24,y+19+8*sin(j),-70+j*24,y+21+8*sin(j),'#ccedee',2)
   }
  }
  function drain(){
   const z=p(.38,2.22),y=-46+(key==='boots'?93:136)*z;
   for(let j=0;j<2;j++){
    move(j?88:-89,18,j?.16:-.16);
    for(let k=-4;k<=3;k++){
     rect(-45,k*32,90,30,'#996041',dark,3);
     ln(-30,k*32+9,36,k*32+7,'#663d2c',2);
     for(let x of [-34,34])oval(x,k*32+14,3,3,'#4d372b')
    }
    g.restore()
   }
   for(let j=0;j<5;j++){
    const h=37+j*16;
    rect(-61,h,122,13,'#936236',dark,3);ln(-50,h+4,41,h+6,brass,1)
   }
   path([-144,y,-78,y-8,15,y+1,90,y-5,145,y,145,155,-145,155],'#5d8b9be6','#c6e8ec',3);
   for(let j=0;j<11;j++)ln(-91+j*18,y+13+9*sin(j+8*z),-72+j*18,y+12+9*sin(j+8*z),white,1.8);
   if(key==='boots')for(let j=0;j<27;j++){
    const a=(T*(1.39+.41*hash(j))+.27*j)%1;
    const x=244*hash(j)-112-18*a,h=-136+246*a;
    if(h<y)ln(x,h,x-3,h+19,'#dceaf0cd',2.4)
   }
   const v=p(.51,1.67);
   move(-8+20*sin(5*v),-32-159*v,v*.72);
   path([-42,-42,40,-42,31,22,-34,22],steel,dark,5);
   oval(0,-41,42,11,'#435e62',dark,4);
   oval(0,-38,34,6,'#81a0ae');
   g.restore()
  }
  function trap(){
   // A live box trap. The rat's tail is clear of the sliding gate.
   const q=p(.25,1.23),close=p(1.62,.28);
   move(-12,0,0,1.07);
   rect(-84,-57,177,105,'#150e0e81','#938374',4);
   rect(-89,43,184,17,'#b88850',dark,4);
   rect(-94,-63,193,13,'#987241',dark,4);
   for(let j=0;j<4;j++)oval(52+hash(j)*18,36-hash(j+4)*8,7,5,brass,dark,1,j);
   move(-204+225*q,10-3*sin(31*q),.015*sin(q*35),1);
   const col=ramp(-22,64,'#a58468','#735541','#ad8863');
   for(let j=0;j<20;j++){
    const x=-33-3*j,y=17+11*sin(j*.31+q*3);
    ln(x,y,x-3,17+11*sin((j+1)*.31+q*3),'#cc8d75',4-.11*j)
   }
   for(const x of [-29,15])ln(x,14,x+9*sin(q*42+x)+6,30,'#bd836c',5);
   oval(-14,2,42,26,col,dark,3,.13);
   path([3,-17,26,-16,54,8,24,17,4,16],col,dark,2);
   for(let j=0;j<31;j++){
    const x=-41+51*hash(j),y=-12+27*hash(j+14);
    ln(x,y,x-8,y+4,'#3826197d',1.5)
   }
   oval(13,-16,9,11,'#c88e72',dark,2,-.22);oval(13,-16,5,6,'#92534b');
   oval(32,-3,4,4,dark);oval(33,-4,1,1,white);
   oval(52,8,3.7,3.2,'#c68b7d',dark,1);
   for(let j=0;j<3;j++)ln(43,9,62,-3+11*j,'#ffedca',.83);
   g.restore();
   for(let j=0;j<10;j++)ln(-70+17*j,-48,-70+17*j,42,'#918c7dcc',1.7);
   for(const x of [-83,90])ln(x,-52,x,44,'#aba28f',5);
   rect(-91,-146+100*close,18,92,'#98816a',dark,4);
   if(close>0)rect(-102,19-16*(1-close),39,12,'#d5a453',dark,3);
   g.restore()
  }
  function watch(){
   // A brass pocket watch shows one handover or the longer double watch.
   const q=p(.29,1.91);
   oval(0,-10,105,105,'#dcb06b',dark,6);
   oval(0,-10,95,95,'#ecdbb2','#5d4628',5);
   for(let j=0;j<60;j++){
    const a=j*tau/60,r=j%5?78:68;
    ln(87*cos(a),87*sin(a)-10,r*cos(a),r*sin(a)-10,dark,j%5?1.6:4)
   }
   g.textAlign='center';g.textBaseline='middle';g.fillStyle=dark;g.font='bold 17px Georgia,serif';
   for(let j=1;j<=12;j++){
    const a=j*tau/12;
    g.fillText(String(j),56*sin(a),-10-56*cos(a),22)
   }
   for(let j=0;j<2;j++){
    const a=(j?1.75:.48)*tau+q*(j?1:1/12)*(i?1:2)*tau,r=j?63:45;
    ln(0,-10,r*cos(a),r*sin(a)-10,dark,j?5:8)
   }
   oval(0,-10,7,7,brass,dark,3);
   if(i){
    helmet(-65+130*q,82-170*sin(q*Math.PI),1.56);
    helmet(65-130*q,82+17*sin(q*Math.PI),1.53)
   }else{
    helmet(-32,81,1.59);helmet(132-100*q,81,1.59)
   }
  }
  if(key==='mail13'||key==='sick13'){
   if(opt.clues?.length===3)sheet(opt.clues,key==='sick13')
  }else if(key==='baths13')lens(i===0?1314:1299,425,()=>i===0?bucket(true,true):seam());
  else if(key==='ration13')lens(989,457,()=>routes(false),true);
  else if(key==='relief13')lens(850,442,()=>routes(true),true);
  else if(key==='waiting')lens(297,441,watch);
  else if(key==='rats')lens(1052,456,()=>i===0?trap():crate(p(.38,1.12)));
  else if(key==='clean')lens(1126,445,()=>i===0?bucket(true):latrine(),i===1);
  else if(key==='boots'||key==='flood')lens(key==='flood'?1330:962,449,()=>i===0?drain():i===1?socks():crate(p(.45,1.11)));
  g.restore()
 }
})();
