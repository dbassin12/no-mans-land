// Painted effects registered to the original 1672 × 941 field artwork.
// All motion follows scene time, including replays, pauses and resumed playback.
(function () {
  'use strict';
  const pi = Math.PI, tau = pi*2, clamp = n => Math.max(0,Math.min(1,n));
  const noise = i => { const z=Math.sin(i*12.9898+8.91)*43758.5453; return z-Math.floor(z); };
  const wrap=(n,m)=>n-m*Math.floor(n/m);
  const fog='#d8dad5', ash='#484441', charcoal='#2b282a', dust='#bd9368';
  const cream='#fffbd0', hot='#ffb63c';
  const shotSets=[
    [1330,421, 1042,539, 890,713],
    [1324,202, 1190,512, 903,327],
    [1363,336, 831,483, 1160,723]
  ];
  const clouds={};
  function cloudBrush(color) {
    if(clouds[color])return clouds[color];
    const b=document.createElement('canvas'); b.width=b.height=128;
    const cp=b.getContext('2d'),g=cp.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,color);g.addColorStop(.35,color+'c2');
    g.addColorStop(.78,color+'31');g.addColorStop(1,color+'00');
    cp.fillStyle=g; cp.fillRect(0,0,128,128);
    return clouds[color]=b;
  }
  function impact(ctx,scene,t,route,action,blood=true){
    const g=ctx, map=scene==='map'||scene==='march', waiting=scene==='await',order=scene==='order';
    const phase=waiting?t+3.5:t;
    const opacity=g.globalAlpha;
    g.save();
    g.beginPath();g.rect(0,88,1672,724);g.clip();
    g.lineCap='round';
    function alpha(a){g.globalAlpha=opacity*clamp(a)}
    function pen(x,y,x2,y2,w,col,a=1){
      alpha(a);g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.strokeStyle=col;g.lineWidth=w;g.stroke();
    }
    function dot(x,y,r,col,a=1){
      alpha(a);g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=col;g.fill();
    }
    function puff(x,y,rx,ry,col,a=1){
      if(a<.003||rx<1||ry<1)return;
      alpha(a);g.drawImage(cloudBrush(col),x-rx,y-ry,rx*2,ry*2)
    }
    function spark(x,y,angle,len,scale=1){
      const c=Math.cos(angle),s=Math.sin(angle);
      puff(x,y,len*1.3,len*.9,'#ff9834',.72);
      for(let i=-2;i<3;i++){
        const a=angle+i*.28,d=len*(i===0?1:(.8-Math.abs(i)*.17));
        pen(x,y,x+Math.cos(a)*d,y+Math.sin(a)*d,6*scale,hot,.83);
      }
      pen(x,y,x+len*c*.8,y+len*s*.8,5*scale,cream);
      dot(x,y,7*scale,'#fffdeb');
    }
    // Low, oblique earth jets radiate from impacts. Bright fragments dip under gravity.
    function grit(x,y,u,k,seed,water=false){
      if(u<0||u>.77)return;
      const f=clamp(u/.62),a=(1-f)*(1-f);
      puff(x+u*40*k,y-f*47*k,(17+51*f)*k,(15+52*f)*k,water?fog:dust,a);
      for(let j=0;j<15;j++){
        const r=noise(seed*3+j),h=noise(j+seed+40),v=-(58+269*h),b=(r-.59)*397;
        const xx=x+b*u*k, yy=y+(v+468*u)*u*k;
        if(yy>y+1)continue;
        const col=water?cream:j%3===0?hot:j%2?'#342219':'#82634c';
        pen(xx,yy,xx-b*.028*k,yy-(v+936*u)*.025*k,(1.3+h*4)*k,col,.94*(1-f));
      }
      if(u<.085)puff(x,y,26*k,22*k,cream,1-u/.085)
    }
    function tracer(x,y,a,b,u,speed,seed,scale=1,water=false){
      if(u<0||u>speed+.77)return;
      const v=u/speed,dx=a-x,dy=b-y;
      if(u<.097)spark(x,y,Math.atan2(dy,dx),scale*(44+21*noise(seed)),scale);
      if(u<.54)puff(x-u*90,y-u*68,(12+u*73)*scale,(12+u*56)*scale,fog,.54-u);
      if(v<=1.15){
        const p=clamp(v),tail=clamp(v-.195),xx=x+p*dx,yy=y+p*dy;
        pen(x+dx*tail,y+dy*tail,xx,yy,10*scale,'#ff852a',.38);
        pen(x+dx*tail,y+dy*tail,xx,yy,3.3*scale,hot);
        pen(x+dx*clamp(v-.095),y+dy*clamp(v-.095),xx,yy,2.3*scale,cream);
      }
      if(seed!==111)grit(a,b,u-speed,scale,seed,water)
    }
    function shell(x,y,u,k,seed){
      if(u<-.42||u>3.8)return;
      if(u<0){
        const p=clamp((u+.42)/.42);
        const xx=x-(1-p)*680*k,yy=y-(1-p*p)*414*k;
        pen(xx-75*k,yy-(22+63*p)*k,xx,yy,7*k,ash,.37);
        pen(xx-34*k,yy-(8+32*p)*k,xx,yy,3*k,'#ffdda7',.91);
        dot(xx,yy,4*k,'#241c19');return;
      }
      g.save();g.translate(x,y);g.scale(k,k);
      const f=clamp(u/.4), fade=1-clamp((u-.75)/2.95), heat=clamp(1-u/.91);
      if(u<.24)puff(0,-17,186,125,'#ffb644',1-u/.24);
      // Multiple drifting smoke layers. Soft edges from cached brushes avoid large canvas filters.
      for(let i=0;i<16;i++){
        const z=noise(seed+i),w=noise(i+seed*2),m=1-Math.exp(-5*u);
        const xx=(z-.5)*m*215-u*(19+z*21);
        const yy=-(24+w*90)*m-u*(24+w*52);
        const size=(25+w*43)*(.35+m*.7+u*.27);
        puff(xx,yy,size,size*1.08,i%3?charcoal:ash,.88*fade);
        if(u<.48)dot(xx,yy,size*.5,ash,.38*(1-u/.48))
      }
      if(heat>0){
        for(let j=0;j<12;j++){
          const z=noise(j+seed+23),d=noise(j+seed),angle=pi*(.09+z*.82);
          const len=(1-Math.pow(1-f,3))*(54+79*d);
          const xx=Math.cos(angle)*len, yy=-Math.sin(angle)*len*1.18;
          const tip=clamp(1-u/.52);
          if(tip>0)pen(0,0,xx,yy,(3+8*d)*tip,'#271e18',tip);
          puff(xx*.53,yy*.53,53*heat,59*heat,'#ff7027',.98*heat);
          if(heat>.25) dot(xx*.42,yy*.46,heat*(7+18*d),j%2?hot:'#fff289',heat*.95);
        }
        puff(0,-18,113,87,'#ffe57f',heat);
        if(u<.22) dot(0,-15,32*(1-u/.22),cream,.99);
      }
      if(u<1.35)for(let j=0;j<48;j++){
        const h=noise(j*3+seed),vx=(noise(j+seed)-.5)*736,vy=-118-h*465;
        const xx=vx*u,yy=(vy+520*u)*u;
        if(yy>1)continue;
        pen(xx,yy,xx-vx*.023,yy-(vy+1040*u)*.023,1.6+h*3.6,j%5===0?hot:j%3===0?'#795339':'#231c19',1-u*.72)
      }
      g.restore();
    }
    function ripple(x,y,u,size){
      if(u<0||u>1.65)return;
      for(let i=0;i<2;i++){
        let f=clamp((u-i*.22)/1.43);if(f<=0)continue;
        let r=size*Math.sqrt(f);
        alpha((1-f)*.81);g.strokeStyle=i?'#684637':'#ffe6b5';g.lineWidth=2.2-i*.5;
        g.beginPath();g.ellipse(x,y,r,r*.135,-.027,0,tau);g.stroke();
      }
    }
    function hitShoulder(u){
      if(u<0||u>1.28)return;
      const x=348,y=397,fade=1-clamp((u-.32)/.87);
      for(let j=0;j<41;j++){
        const h=noise(j),z=noise(80+j),vx=-120-h*536,vy=-390+z*490;
        const xx=x+vx*u,yy=y+vy*u+567*u*u;
        if(xx<0||yy>710)continue;
        const len=.007+clamp(1-u*2.36)*(.019+z*.052);
        const col=j%3===0?'#6a0710':j%2?'#9c101b':'#b1161c';
        pen(xx,yy,xx-vx*len,yy-(vy+1134*u)*len,1.5+h*4.6,col,fade);
        if(j%4===0)dot(xx,yy,3.4*h+1.9,'#590d11',fade);
      }
      for(let i=0;i<5;i++){
        const v=u-.13*i;
        if(v>=0&&v<.77)dot(x-20+i*5-v*14,y+17+361*v*v,2.8, '#7e1015',1-v*.98);
      }
    }
    function drift(x,y,r,dx,dy,period,color,weight,seed){
      for(let i=0;i<9;i++){
        const p=wrap(phase/period+i/9,1),v=Math.sin(pi*p);
        const xx=x+(noise(seed+i)-.5)*r*1.75+p*dx, yy=y+(noise(i+seed*4)-.5)*r+p*dy;
        puff(xx,yy,(.47+p*.92)*r,(.47+p*.39)*r,color,v*weight)
      }
    }
    if(map){
      drift(1620,280,154,-281,-119,8.6,fog,.61,3);
      drift(1632,586,189,-258,-183,9.8,'#b8bec1',.59,9);
      drift(1522,802,97,-176,-102,7.8,'#c3c5c5',.47,14);
      drift(1183,177,47,-132,-93,3.4,ash,.58,20);
      puff(1175,175,55,49,'#ff8a25',.57+.29*Math.sin(phase*18));
      ripple(709,286,wrap(t,3.8),48);
      ripple(539,169,wrap(t+1.24,3.4),39);
      if(scene==='march'){
        const y=[205,426,634][route]||426;
        const set=shotSets[route]||shotSets[1];
        for(let i=0;i<3;i++)shell(set[2*i],set[2*i+1],t-[.65,2.35,4.15][i],i===0?.63:.46,i+2);
        for(let i=0;i<4;i++){
          tracer(1437,168,553+i*32,y+noise(i+1)*107-60,t-1.30-i*.138,.26,i+19,.78);
          tracer(1412,678,1005+24*i,y+noise(i+2)*121-65,t-3.40-i*.124,.2,i+29,.72);
        }
      } else {
        const z=wrap(t,8.6);
        tracer(1435,166,990,181,z-.66,.27,32,.66);
        tracer(1413,677,1031,717,z-4.8,.244,33,.74);
        shell(1166,181,z-2.6,.49,14);
      }
    }else{
      drift(705,282,56,-111,-171,4.3,ash,.44,11);
      drift(1346,276,78,-176,-112,8.6,'#cec9b9',.39,6);
      drift(1448,344,28,-145,-39,2.2,'#d9d4bf',.29,32);
      puff(732,266,119,83,'#ff923a',.36+.19*Math.sin(phase*14));
      for(let j=0;j<24;j++){
        const p=wrap(phase/(2.3+noise(j)*2)+j/24,1);
        const x=616+noise(j+20)*264-98*p,y=300-210*p-32*noise(j);
        dot(x,y,1.1+noise(j+40)*2.2,j%3?hot:ash,Math.sin(pi*p)*.94)
      }
      ripple(1255,738,wrap(phase+1.1,2.44),96);
      ripple(1457,694,wrap(phase,3.73),69);
      if(waiting){
        // Keep the tactical pause quiet: water and smoke, no further casualties.
        ripple(1362,750,wrap(t,4),51);
      }else{
        const volley=(s,x,y,seed,speed=.22,water=false)=>tracer(1449,345,x,y,t-s,speed,seed,1,water);
        if(scene==='hit'){
          volley(.16,615,658,35);volley(.36,965,540,36);volley(.59,169,417,37);
          volley(.84,348,397,111,.26);
          if(blood)hitShoulder(t-1.1);else grit(349,399,t-1.1,.74,21);
          volley(2.04,1071,679,38);volley(2.216,975,660,39);volley(2.42,1367,739,40,.18,true);
          ripple(1367,739,t-2.6,98);
        }else if(order){
          volley(.2,1014,654,46);volley(.34,585,686,47);volley(.52,822,733,48);
          if(action===1){
            shell(1491,366,t-1.23,1.27,51);
            shell(1352,431,t-1.77,.81,11);
            if(t>1.62)drift(1508,366,105,-136,-111,3.9,charcoal,clamp((t-1.62)*2)*.66,22);
          }else if(action===0){
            volley(1.97,965,599,42);volley(2.13,1088,629,43);volley(2.27,1428,701,44,.18,true);
            ripple(1428,701,t-2.45,111);
            drift(1193,507,84,-226,-88,3.9,dust,clamp(t*.75)*.58,25);
          }else{
            volley(1.97,263,517,60);volley(2.14,562,580,61);volley(2.32,746,725,62);
            tracer(1486,607,1631,401,t-1.05,.15,63,.87);
            tracer(565,437,1533,394,t-1.48,.31,64,.7);
            tracer(1486,607,1443,388,t-2.75,.15,65,.87)
          }
        }
      }
    }
    g.restore()
  }
  window.impact=impact;
})();
