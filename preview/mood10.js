// Registered foreground effects. Input t is local time, so play, pause and replay
// do not need emitters, timers or state from the previous scene.
var mood10=(()=>{
  'use strict';
  const pi=Math.PI,tau=2*pi,sin=Math.sin,cos=Math.cos;
  const frac=x=>x-Math.floor(x),noise=n=>frac(sin(n*42.413+1.6)*7534.457);
  const clamp=x=>Math.min(1,Math.max(0,x));
  const brushes=new Map();
  // Cache soft light and irregular ink-wash brushes, never a whole scene.
  function brush(col,rough){
    const key=col+rough;
    if(brushes.has(key))return brushes.get(key);
    const b=typeof OffscreenCanvas==='function'?new OffscreenCanvas(128,128):document.createElement('canvas');
    b.width=b.height=128;
    const g=b.getContext('2d');
    function spot(x,y,r,a){
      const grad=g.createRadialGradient(x,y,0,x,y,r);
      grad.addColorStop(0,col);grad.addColorStop(.36,col+'b6');grad.addColorStop(1,col+'00');
      g.fillStyle=grad;g.globalAlpha=a;g.fillRect(x-r,y-r,2*r,2*r);
    }
    if(!rough)spot(64,64,64,1);
    else{
      spot(64,64,63,.74);
      for(let i=0;i<67;i++){
        const a=i*2.4,r=Math.sqrt(noise(30+i))*48;
        spot(64+r*cos(a),64+r*sin(a),8+noise(i+21)*11,.13+noise(i+112)*.44)
      }
    }
    brushes.set(key,b);return b
  }
  return function mood10(ctx,name,t){
    const g=ctx,opacity=g.globalAlpha;
    g.save();g.lineCap='round';g.lineJoin='round';
    function alpha(a){g.globalAlpha=opacity*clamp(a)}
    function line(x,y,X,Y,w,col,a){
      alpha(a);g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.strokeStyle=col;g.lineWidth=w;g.stroke()
    }
    function drop(x,y,r,col,a){
      alpha(a);g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,tau);g.fill()
    }
    function glow(x,y,rx,ry,col,a,rough=false){
      if(a<.005||rx<1||ry<1)return;
      alpha(a);g.drawImage(brush(col,rough),x-rx,y-ry,2*rx,2*ry)
    }
    function mist(x,y,dx,dy,r,life,col,weight,seed,ratio=.94,n=8){
      for(let j=0;j<n;j++){
        const p=frac(t/life+(j+seed)/n),k=noise(seed*13+j);
        const X=x+dx*p+r*((k-.5)*1.11+.26*sin(8*p+j*4));
        const Y=y+dy*p+r*ratio*((noise(seed*31+j)-.5)*.9+.17*cos(6*p+j));
        const radius=r*(.62+.5*k+.86*p);
        glow(X,Y,radius,radius*ratio,col,weight*sin(p*pi),true)
      }
    }
    function flecks(x,y,dx,dy,spread,n,bright,life){
      for(let i=0;i<n;i++){
        const p=frac(t/(life*(.7+noise(i+6)*.6))+noise(i+41));
        const X=x+dx*p+spread*(noise(i+26)-.5)+16*sin(8*p+3*i);
        const Y=y+dy*p+dy*.36*(noise(i+55)-.5)+7*sin(10*p+i);
        const a=.87*sin(pi*p),h=noise(i)*2.3+.7;
        if(bright&&i%3===0)glow(X,Y,h*4,h*4,'#ff8927',a*.6);
        line(X,Y,X+sin(i+p*18)*h*2,Y+h*2,h,bright?(i%3?'#ffaf4a':'#fff0a9'):(i%2?'#f5d5a5':'#50321d'),a)
      }
    }
    function ripples(x,y,w,h,n,size,period,color){
      for(let i=0;i<n;i++){
        const time=t/(period*(.74+.56*noise(i)))+noise(i+2),f=frac(time),j=Math.floor(time)+i*253;
        const xx=x+(noise(j+6)-.5)*w,yy=y+(noise(j+501)-.5)*h;
        const r=size*(.7+noise(i+78)*.55)*Math.sqrt(f)+1;
        alpha(Math.min(1,f*12)*(1-f)*.85);
        g.beginPath();g.ellipse(xx,yy,r,r*.132,0,0,tau);
        g.strokeStyle=color;g.lineWidth=2-f;g.stroke();
        if(f<.27){
          const l=sin(f*pi/.27)*size*.4;
          line(xx,yy,xx+l*.59,yy-l*.93,1.8,color,.82);
          drop(xx-l*.37,yy-l*.68,1.35,color,.64)
        }
      }
    }
    function flash(x,y,size,period,delay){
      const age=period*frac((t-delay)/period);
      if(age>2.36)return;
      const f=Math.exp(-age*6),r=size*(.3+Math.min(1,age*9));
      glow(x,y,r*2.7,r*2,'#ff7e29',f*1.7);
      glow(x,y,r*1.17,r,'#fff3aa',f*1.4);
      for(let j=0;j<16;j++){
        const u=noise(j),v=noise(j+8),vx=(v-.54)*size*4.2,vy=-size*(1+u*3.76);
        const xx=x+vx*age,yy=y+age*(vy+age*size*4.3);
        if(yy<=y)line(xx,yy,xx-vx*.037,yy-(vy+age*size*8.6)*.037,1.45+u*2.3,j%3?'#361e19':'#ffe8a4',.95-age)
      }
      for(let j=0;j<5;j++){
        const p=age/2.36,w=size*(.4+noise(j)*.6+1.25*p);
        glow(x+(noise(j+63)-.5)*size*1.5+p*size*1.7,y-p*size*2.7-size*.36,w,w,'#392f2a',sin(pi*Math.sqrt(p))*.53,true)
      }
    }
    function streak(x,y,X,Y,period,delay){
      const age=period*frac((t-delay)/period),u=age/.38;
      if(u>1.3)return;
      const v=clamp(u),p=clamp(u-.22),a=x+(X-x)*v,b=y+(Y-y)*v;
      const xx=x+(X-x)*p,yy=y+(Y-y)*p;
      glow(x,y,47,16,'#ffb230',1-u*4);
      line(xx,yy,a,b,7,'#fc812b',.44);
      line(xx,yy,a,b,2.8,'#ffedb1',.93);
      if(u>1)glow(X,Y,29,21,'#ffd46e',1-(u-1)*3.33)
    }
    function waterGleam(x,y,w,h,col){
      for(let i=0;i<23;i++){
        const xx=x+w*(noise(i)-.5)+sin(t*1.94+i*4)*3,yy=y+(noise(52+i)-.5)*h+sin(t*3.2+i)*2;
        const k=.5+.5*sin(t*4.6+i*.6+sin(t*2+i));
        line(xx-k*10,yy,xx+k*14,yy-1,1+noise(i*3)*2,col,k*.72)
      }
    }
    if(name==='gas'){
      mist(1005,235,365,-215,61,6,'#302f36',.34,14);
      for(let i=0;i<22;i++){
        const z=noise(i+43),p=frac(t/(6.5+z*2)+i/22),r=65+56*z;
        const x=1790-843*p,y=233+97*p+36*sin(i*7+3*p)+12*sin(p*12+3*i);
        glow(x,y,r,r*.64,i%3?'#ead174':'#95854a',Math.min(1,sin(pi*p)*2.4)*.55,true)
      }
      mist(1620,297,-753,55,74,7.1,'#fff5b6',.41,21,.48);
      glow(305,162,152,98,'#ffb538',.44+.12*sin(t*2.1));
      flecks(1517,544,-563,-193,322,18,false,5.6);
      for(let i=0;i<3;i++){
        const p=frac(t/2.85-i*.075);
        if(p>.36)continue;
        const q=p/.36;
        g.beginPath();g.arc(631,83,82+62*q,.14,.97);
        alpha(sin(q*pi)*.68);g.lineWidth=5;g.strokeStyle='#2f2119';g.stroke();
        g.lineWidth=2.4;g.strokeStyle='#ffebaf';g.stroke()
      }
    }
    function rain(wind,count){
      // Three depth bands of rain streaks share the same gust. Positions are
      // evaluated analytically, so tablet frame rate cannot affect the fall.
      for(let layer=0;layer<3;layer++){
        const v=690+layer*332,slant=wind+sin(t*1.14)*.027;
        alpha(.22+.094*layer);g.lineWidth=1.12+.45*layer;g.strokeStyle='#dceffb';g.beginPath();
        for(let i=0;i<(141-layer*41)*count;i++){
          const p=frac(t*v/1060+noise(i+layer*221)),l=(12+layer*9)*(1+noise(i)*.95);
          const x=(1760+1100*wind)*noise(i+31-layer*178)-p*1060*slant,y=1060*p-54;
          g.moveTo(x,y);g.lineTo(x+l*slant,y-l)
        }
        g.stroke()
      }
    }
    // The company in camp. Use the same deterministic scene clock as the
    // original plates so waiting for a class vote never advances the mission.
    function glint(x,y,dx,dy,period,offset){
      const p=frac((t+offset)/period)*period/.72;
      if(p>1)return;
      const k=sin(p*pi)**2;
      glow(x+dx*p,y+dy*p,29,3,'#fff8ca',.75*k);
      glow(x+dx*p,y+dy*p,10,10,'#fffbea',.55*k)
    }
    function lantern(x,y,scale,phase){
      const f=.78+.12*sin(6.5*t+phase)+.07*sin(t*13.61)+.04*cos(t*21.73+phase);
      glow(x,y,202*scale,195*scale,'#ff8f2d',.39*f);
      glow(x,y,71*scale,82*scale,'#ffcf63',.52*f);
      glow(x+1.1*sin(t*4.2+phase),y-3*sin(t*8.6),14*scale,33*f*scale,'#fffbd9',f)
    }
    if(name==='baths13'){
      // Two curls of steam leave the rim of the uniform boiler.
      mist(1261,362,-38,-206,36,3.9,'#fffbf2',.24,32,1.1,7);
      mist(1344,357,-16,-241,51,5.2,'#e6eff8',.21,17,1.2,8);
      glow(1232,597,64,28,'#ff8025',.36+.14*sin(t*9)+.1*cos(t*15.3));
      glow(1234,597,16,7,'#fff2ad',.65+.23*cos(t*12));
      ripples(1201,843,109,18,3,18,2.7,'#fff0d5');
      waterGleam(1227,874,66,16,'#fff1cc');
      glint(1456,464,51,-6,6.9,2)
    }
    if(name==='ration13'){
      lantern(200,213,1,0);lantern(798,211,.32,.23);lantern(1189,238,.28,2.7);
      mist(1070,178,-281,-37,35,10,'#ad96a7',.18,54,.47,5);
      waterGleam(1014,841,50,59,'#ffd790');
      waterGleam(906,683,28,14,'#ffcb7c');
      glint(274,511,43,-1,5.1,.03);glint(415,456,29,-2,7,3.5);
      glint(1095,660,53,-3,8.2,2.1)
    }
    if(name==='pigeon13'){
      // Floating motes pass through the gap in the clouds behind the bird.
      const shaft=.54+.4*sin(.79*t);
      glow(1140,76,151,105,'#fff6ce',.32*shaft+.08);
      mist(992,249,73,-138,27,5.1,'#3d3740',.31,7,.97,6);
      for(let i=0;i<15;i++){
        const p=frac(t/(4+noise(i)*4)+noise(i+6));
        const x=1076+148*noise(i+66)-p*92+10*sin(p*8+i);
        const y=76+162*p+13*sin(p*6.1+i);
        drop(x,y,1+noise(i),'#fff3d0',sin(pi*p)*(.4+.37*shaft))
      }
      glint(765,701,58,-13,6.3,4.7);
      glow(997,301,2.4,2.2,'#fff9dd',.53+.28*sin(1.6*t))
    }
    if(name==='mail13'){
      // Keep the rain outside the dugout. The lamp softly lights the paper.
      g.save();g.beginPath();g.moveTo(984,109);g.lineTo(1265,70);
      g.lineTo(1237,594);g.lineTo(1067,651);g.lineTo(991,353);g.closePath();g.clip();
      rain(.07,.72);
      glow(1177,114,109,98,'#d8eefe',.37+.09*cos(.87*t));
      waterGleam(1141,538,51,56,'#afdaf6');
      ripples(1138,613,82,18,4,23,1.73,'#bfe3ff');
      g.restore();
      lantern(603,281,1.2,.33);
      glow(714,474,203,167,'#ffc06d',.083+.035*cos(4*t)+.02*sin(8.1*t));
      glow(1390,562,27,21,'#ffc265',.35+.11*sin(6.8*t));
      mist(1557,607,-14,-81,15,3.2,'#efedf0',.18,10,1.2,5)
    }
    if(name==='wire13'){
      // The star shell blooms and slowly fades. Tiny incandescent fragments
      // follow separate arcs. The wet wire and puddles catch the same light.
      const p=frac((t+1.4)/9.7),k=sin(pi*clamp(p*2.28))**2;
      const f=.16+k*(.73+.05*sin(9.6*t)+.04*cos(14.1*t));
      glow(1348,94,285,208,'#ffc35d',f*.43);
      glow(1348,94,82,80,'#fffde2',f*.64);
      glow(1348,94,151,6,'#ffecaa',f*.85);
      glow(1218,412,480,201,'#ffdf98',k*.12);
      for(let i=0;i<16;i++){
        const a=frac(t/(1.1+noise(i)*.73)+noise(i+61)),dx=150*(noise(i+37)-.63);
        const x=1347+dx*a,y=94+116*a*a+44*a*(noise(i+1)-.81);
        line(x,y,x-dx*.018,y-4*a,1+noise(i),'#ffdf91',f*(1-a))
      }
      mist(1334,82,-327,-61,38,6.4,'#fff2d3',.23,55,.6,7);
      mist(1548,225,-636,12,65,11,'#b9c9dc',.23,12,.31,8);
      waterGleam(1354,375,64,15,'#ffdb91');waterGleam(1197,774,64,10,'#ffdfa0');
      if(k>.05)glow(1332+93*k,437-26*k,19,4,'#fff6bc',.74*k);
      glint(795,707,54,-1,9.7,8.7)
    }
    if(name==='watch13'){
      mist(1570,212,-548,20,81,12,'#e5e8ec',.26,97,.35,9);
      mist(1291,166,92,-82,25,6.1,'#403d49',.26,14,1,6);
      mist(1469,143,79,-105,38,7,'#656274',.19,45,.84,5);
      glow(1157,153,146,46,'#ffdf9d',.24+.1*sin(.97*t));
      waterGleam(1413,321,72,11,'#fff1cc');
      waterGleam(1142,916,58,18,'#ffeaaa')
    }
    if(name==='dusk13'){
      mist(1169,188,144,-159,45,6.4,'#463940',.33,26,1,7);
      glow(1153,189,54,23,'#ff7d18',.35+.14*sin(t*7.32)+.06*cos(t*13));
      glow(1472,158,151,115,'#ffb04e',.3+.07*cos(t*1.2));
      waterGleam(1476,542,36,28,'#ffe181');
      waterGleam(1455,625,48,31,'#ffe79c');
      waterGleam(1452,789,66,52,'#ffbc59');
      ripples(1366,785,219,31,4,30,2.5,'#ffcf85');
      ripples(1305,644,69,9,2,20,3.6,'#ffc56e')
    }
    if(name==='relief13'){
      mist(704,144,313,14,55,8.7,'#d5d9e9',.19,67,.58,7);
      waterGleam(806,745,55,23,'#e9edf1');
      ripples(829,855,67,24,3,18,2.6,'#e3ebfb');
      // Faint breath condenses in the cold air, then blows down the trench.
      for(const [x,y,delay] of [[514,290,0],[1258,365,1.9]]){
        const p=frac((t+delay)/5.4)*3.7;
        if(p<1)glow(x+(x<700?1:-1)*p*83,y+10*sin(5*p)-11*p,12+56*p,9+28*p,'#eee9e6',.23*sin(p*pi),true)
      }
      glint(336,749,62,15,8.6,5)
    }
    if(name==='kit13'){
      mist(977,112,184,-144,47,6.2,'#43343a',.38,24);
      glow(1084,117,113,92,'#ffc064',.39+.08*cos(1.1*t));
      waterGleam(956,426,39,21,'#ffcd96');
      glint(732,527,57,-40,6.4,4.7);
      mist(807,116,-216,-36,46,9.7,'#ccb9ad',.16,17,.39,5)
    }
    if(name==='works13'){
      rain(.28,.38);
      mist(835,199,129,-182,30,5.9,'#3c3842',.31,71);
      mist(1374,200,147,-147,39,6.3,'#444149',.23,51);
      glow(1342,129,146,57,'#ffbf67',.3+.12*sin(.8*t));
      ripples(704,883,164,50,7,28,1.46,'#eff6fc');
      ripples(363,729,92,29,4,21,1.31,'#fff2c8');
      waterGleam(362,824,39,38,'#ffd185');
      for(const [x,y,h] of [[1330,502,98],[1510,547,190],[1564,529,210],[1632,554,211]]){
        const p=frac(t*(1+noise(x))+.11*x);
        line(x,y+p*p*h,x+3*p,y+p*p*h-17*p,1.8,'#edf5fc',.59*sin(p*pi))
      }
    }
    if(name==='flood'){
      rain(.16,1);
      glow(1432,311,158,140,'#ff9825',.42+.14*sin(11*t)+.061*cos(29*t));
      glow(1432,311,66,65,'#ffe6a6',.51+.18*cos(14*t));
      ripples(727,767,303,50,19,29,1.05,'#ddecfa');
      ripples(704,651,270,33,14,20,1.42,'#ddecfa');
      waterGleam(933,757,73,45,'#ffcc74');
      // Parabolic jets from the raised bucket terminate in a fan of foam.
      for(let i=0;i<48;i++){
        const k=noise(i+14),p=frac(t*2.34+noise(i)),x=916+51*k+p*86,y=583+124*p*p+4*sin(i);
        line(x,y,x-7*k-1,y-p*14,1.4+k*2.2,i%4?'#ffe8cc':'#543d2a',.7*sin(p*pi));
        const q=frac(p+.5),dx=(noise(i+8)-.5)*208,yy=709-k*319*q*(1-q);
        line(1006+dx*q,yy,1006+dx*(q-.028),yy+k*(1-2*q)*9,1.9+k,'#f2eeeb',1-q)
      }
      for(const [x,y,h] of [[406,522,159],[428,518,218],[1372,132,88],[1577,186,245],[1632,207,225]]){
        const q=frac(t*1.67+noise(x))**2;
        line(x,y+q*h,x+1,y+q*(h-15),2.6,'#edf4ff',.92*(1-q))
      }
    }
    if(name==='night'){
      const x=1371,y=193;
      const flicker=.67+.13*sin(t*6.81)+.1*sin(16*t)+.1*cos(t*9.2);
      glow(x,y,246,235,'#ffe38d',flicker*.7);glow(x,y,74,72,'#fffbd9',flicker);
      glow(x,y,116,6,'#fff7d3',flicker);
      for(let j=0;j<24;j++){
        const k=noise(j),p=frac(t/(1.28+1.53*k)+j/24);
        const xx=x+(noise(j+26)-.4)*p*144+6*sin(j+p*8), yy=y+7+p*p*(160+114*k);
        line(xx,yy,xx-1,yy-(1+p*9),1.5+k*1.4,'#ffdc85',1-p);
      }
      mist(1350,99,-260,-110,37,5,'#fff3cf',.55,74,.93,12);
      mist(1315,455,-466,-31,72,9,'#b3c4d5',.24,61,.47);
      ripples(1230,708,422,83,8,53,2.5,'#dfedff');
      waterGleam(1369,710,116,123,'#ffe499');
      waterGleam(1084,693,56,57,'#ffc075');
      for(const [xx,yy] of [[989,396],[1146,400],[1492,385]]){
        glow(xx,yy,55,41,'#ff962b',.46+.19*cos(11*t+xx))
      }
    }
    if(name==='signal'){
      mist(1163,167,170,-194,73,4.7,'#393438',.41,5);
      glow(1158,176,91,75,'#ff972b',.5+.23*sin(t*15.62));
      flecks(1156,188,69,-171,142,25,true,1.6);
      flash(1333,194,43,6.2,1.22);
      // Loose earth shaken from the severed posts above the copper leads.
      for(let i=0;i<22;i++){
        const p=frac(t*.71+noise(i)),k=noise(i+11);
        const x=678+k*146+p*41,y=272+k*55+p*p*283;
        line(x,y,x+5*sin(i+p*11),y+3.7*k,1.3+k*3.6,i%3?'#432919':'#ba8e61',.96*sin(pi*p))
      }
      mist(771,535,-15,-173,65,2.8,'#b69774',.27,41,.65);
      waterGleam(1380,795,85,22,'#fff2c5')
    }
    if(name==='supply'){
      mist(950,245,182,-249,78,6.4,'#452f33',.48,6);
      mist(554,241,274,-214,65,5,'#433431',.5,29);
      glow(1082,222,142,128,'#ffce67',.45+.12*sin(2*t));
      flash(691,253,36,5.81,1.9);flash(834,245,22,5.81,2.75);
      flecks(548,713,583,-169,1009,42,false,6.7);
      ripples(394,757,85,10,5,23,1.6,'#e4c295');
      waterGleam(652,876,61,22,'#ffe9ae');
      waterGleam(899,760,48,24,'#ffffcf');
      for(const [x,y,d] of [[877,563,0],[1396,616,.43]]){
        const q=frac(t/3.4-d);
        if(q<.18)glow(x+q*760,y-q*83,53,9,'#ffedbc',.82*sin(pi*q/.18))
      }
    }
    if(name==='rescue'){
      mist(342,234,410,-252,87,6,'#403831',.54,17);
      mist(868,287,-374,-2,67,7.1,'#d4b597',.34,32,.56);
      mist(1181,222,368,-239,88,7.1,'#282533',.38,2);
      flecks(692,266,-35,-192,116,24,true,2.45);
      glow(695,254,112,77,'#ff901e',.43+.16*sin(t*14.62));
      flecks(1030,752,-535,-201,670,36,false,4.86);
      flash(1328,285,43,6.41,1.58);
      streak(1626,313,1117,289,7.62,.65);
      ripples(1601,724,113,26,3,21,1.7,'#dfe6ee');
      ripples(1042,747,229,25,5,28,1.37,'#ffe5a4')
    }
    if(name==='aidpost'){
      glow(1528,305,170,186,'#ff8d2b',.44+.2*cos(t*7.61)+.11*sin(t*22));
      glow(1526,307,41,59,'#ffd041',.74+.21*sin(19*t));
      flecks(1408,483,-137,-328,542,18,false,12.2);
      mist(291,196,278,-214,72,5.4,'#2d323e',.54,53);
      glow(276,225,79,66,'#ff7d2b',.5+.22*cos(15.5*t));
      flecks(270,225,18,-122,84,22,true,1.84);
      flash(134,230,26,7.67,2.52);
      mist(1103,408,22,-75,22,2.46,'#e6e6ec',.21,27)
    }
    if(name==='ruins'){
      mist(1383,349,236,-138,76,4.3,'#30313a',.45,29);
      mist(920,190,81,-151,89,5.8,'#373036',.27,26);
      flecks(1275,356,83,-148,128,27,true,2.13);
      glow(1273,361,94,77,'#ff8822',.49+.2*sin(t*12.9));
      waterGleam(1552,787,118,25,'#fff4bf');
      for(let i=0;i<3;i++){
        const d=.75+i*.156;
        streak(1508,389,1175,378+i*11,3.76,d);
        streak(753,318+i*10,465,326+9*i,3.76,d+.15)
      }
      const p=frac((t-1.31)/3.76)*3.76;
      if(p<1.3){
        glow(459,338,90,58,'#ffb744',1-p*4);
        glow(461+p*71,346+13*p,30+85*p,44+60*p,'#c6865d',.71-.53*p,true);
        for(let i=0;i<24;i++){
          const dx=303*noise(i)+75,dy=-442*noise(i+54),x=458+dx*p,y=329+dy*p+628*p*p;
          line(x,y,x+4,y+5,1+noise(i+6)*7,i%2?'#5d2813':'#aa592c',1-p*1.9)
        }
      }
    }
    if(name==='gap'){
      mist(497,283,352,-280,108,5.81,'#382d30',.42,58);
      mist(1472,346,-205,-39,94,5.26,'#a2a3b2',.38,27,.44);
      glow(342,166,162,104,'#ffc864',.5+.11*sin(t*2.18));
      flash(573,309,47,6.81,.91);
      for(let i=0;i<4;i++){
        streak(1426,316,620+i*18,243+23*i,3.67,.33+i*.145)
      }
      ripples(370,776,194,19,5,35,1.42,'#ffe4ba');
      waterGleam(352,777,95,31,'#ffe190')
    }
    if(name==='craters'){
      ripples(908,768,142,44,6,42,1.9,'#ffe5b4');
      waterGleam(441,694,109,54,'#fff1cf');
      waterGleam(584,793,237,34,'#ffd587');
      mist(902,278,-472,21,81,6.22,'#e9d7bb',.43,7,.43);
      mist(923,160,251,-173,66,5.32,'#2b292f',.48,74);
      glow(841,148,92,83,'#ff8822',.45+.17*sin(15*t));
      flecks(844,141,75,-170,139,26,true,1.41);
      flash(440,185,48,5.37,1.56);
      flash(677,192,28,5.37,2.61);
      for(let i=0;i<20;i++){
        const p=frac(t*.891+noise(i)),x=1128-164*p+noise(i+25)*48,y=565+p*p*141;
        line(x,y,x+p*11,y-p*13,noise(i)*5+1.5,i%2?'#442519':'#b27644',sin(pi*p))
      }
    }
    if(name==='push'){
      glow(667,214,119,101,'#ffa52b',.5+.19*sin(t*13));
      mist(671,176,151,-180,65,4.15,'#3a3234',.53,81);
      mist(1374,275,246,-53,88,3.7,'#cabcaa',.44,71);
      flecks(673,217,68,-224,143,36,true,2.21);
      waterGleam(1418,732,81,12,'#ffeaae');
      flash(1016,164,42,5.75,2.07);
      for(let j=0;j<3;j++)streak(1561,175,1110,150+j*16,4.32,.99+j*.183);
      const q=frac(t*.52);
      if(q<.31){
        glow(1387,558,53,17,'#ffe791',.94*sin(pi*q/.31));
        line(1356+185*q,540,1342+185*q,584,3.6,'#fff9bd',sin(pi*q/.31))
      }
    }
    if(name==='intro'){
      mist(732,261,318,-197,79,5.21,'#262736',.6,31);
      mist(665,296,267,23,87,5.54,'#aaa7a5',.29,59,.46);
      flecks(1328,692,-503,-494,1267,44,false,7.6);
      glow(1238,262,146,135,'#ffb52d',.51+.17*cos(t*1.82));
      glow(1238,262,176,11,'#fff3ab',.38+.2*sin(t*1.82));
      flash(913,290,58,7.16,.58);
      flash(748,287,34,7.16,2.08);
      const q=frac(t/3.9);
      if(q<.11){
        glow(474,278,32,25,'#f5ffff',sin(pi*q/.11));
        glow(474,278,59,3,'#f5ffff',sin(pi*q/.11))
      }
    }
    if(name==='taken'){
      flecks(285,654,546,-271,1035,45,false,6.5);
      glow(151,94,216,148,'#fff0aa',.44+.12*cos(2*t));
      mist(570,239,320,-249,76,5.52,'#343035',.43,48);
      flash(885,248,56,6.2,.75);
      glow(1354,502,125,89,'#ff9d28',.49+.13*sin(11*t)+.05*cos(29*t));
      waterGleam(422,862,64,35,'#ffe2a4');
      mist(1626,713,-33,-81,15,3.12,'#efd8bc',.43,31);
      // Travel a fold of light and shadow along the captured position's flag.
      for(let i=0;i<3;i++){
        const p=frac(t*.58+i/3),x=1348+157*p,y=76+36*p;
        glow(x-12,y,16,42,'#152836',.31*sin(pi*p));
        glow(x+8,y,12,38,'#bbefff',.42*sin(pi*p))
      }
    }
    if(name==='fallback'){
      mist(967,219,217,-211,76,5.76,'#363342',.48,32);
      mist(1289,208,203,-199,82,5.48,'#252739',.5,12);
      mist(1129,314,478,-17,68,9.54,'#abb5c7',.43,34,.52);
      flecks(1318,235,52,-164,86,20,true,2.12);
      glow(1318,228,80,65,'#ff8922',.57+.19*cos(13.9*t));
      flash(1095,251,32,7.13,1.23);
      waterGleam(1386,693,60,45,'#ffeda1');
      waterGleam(1262,827,57,30,'#ffeaab');
      ripples(1228,679,170,18,6,29,2.1,'#d8edf7')
    }
    if(name==='rats'){
      glow(1422,172,201,185,'#ff9d28',.51+.11*sin(11*t)+.08*cos(28*t));
      glow(1424,172,78,81,'#fff6b2',.62+.2*sin(11*t));
      glow(447,133,49,42,'#ff852e',.53+.13*sin(15*t));
      mist(453,130,63,-107,27,3.81,'#242634',.54,32);
      flecks(441,141,26,-99,64,14,true,1.77);
      flecks(918,671,432,-389,709,41,false,7.7);
      for(const [x,y,s,d] of [[1281,815,1,0],[1402,571,-1,.49],[1411,768,-1,.26]]){
        const q=frac(t/2.77+d),f=sin(pi*q)**4;
        for(let i=0;i<5;i++){
          const h=f*8*sin(t*26+3*i)+i*9-30;
          line(x-s*6,y-5,x+s*(34+13*sin(i)),y+h,1.17,'#ffdeac',.49+.31*f)
        }
        if(f>.7)glow(x-s*34,y-49,4,4,'#fffaf2',f)
      }
    }
    if(name==='waiting'){
      mist(297,709,-27,-163,29,3.23,'#fffbeb',.47,23);
      mist(1267,662,-27,-125,19,3.81,'#eae5e0',.39,31);
      glow(987,112,158,125,'#ffeeb3',.31+.21*cos(t*.83));
      mist(850,174,397,-20,47,12.19,'#908f92',.34,25,.54);
      waterGleam(1097,234,36,14,'#ffefca');
      ripples(1384,896,58,15,3,36,2.36,'#d8dced');
      waterGleam(1458,782,79,23,'#ffe5b2')
    }
    if(name==='german'){
      rain(.36,.77);
      mist(970,213,97,-197,86,3.88,'#36343b',.54,16);
      glow(984,231,117,86,'#ff972a',.55+.21*cos(11*t));
      flash(995,244,91,5.33,.76);
      flecks(979,250,44,-190,113,31,true,1.6);
      ripples(1320,908,201,25,8,26,1.11,'#f3f8ff');
      for(let i=0;i<28;i++){
        const q=frac(t*1.27+noise(i)),x=151+q*(85+noise(i+42)*214),y=383-q*(331*noise(i)-369*q);
        if(y<390)line(x,y,x+2,y-3,noise(i+1)*5+2,'#2c201d',1-q)
      }
    }
    if(name==='battle'){
      mist(1591,261,-596,-115,105,6.38,'#504449',.34,23,.7,6);
      mist(66,329,653,-36,92,7.94,'#aaa093',.29,57,.53,6);
      flecks(1431,742,-841,-612,1577,48,false,4.27);
      flecks(1647,941,-348,-416,492,18,true,2.43);
      flecks(236,903,-177,-371,416,14,true,2.88)
    }
    if(name==='orders'){
      flecks(228,665,476,-368,767,28,false,8);
      mist(297,226,196,-133,38,6.3,'#4d424c',.45,37);
      mist(1252,146,220,-117,43,5.3,'#372d3b',.46,2);
      glow(1023,176,132,86,'#ffac31',.48+.14*sin(1.88*t));
      glow(1023,176,171,8,'#ffed97',.39+.16*sin(1.88*t));
      waterGleam(789,865,48,29,'#ffe1a4');
      // Morning light catches the bayonet as the runner delivers his orders.
      const p=frac(t/3.38);
      if(p<.26){
        const a=sin(pi*p/.26),x=870+419*p,y=405-494*p;
        glow(x,y,25,22,'#ecfbff',a);
        glow(x,y,49,3,'#f6fbff',a)
      }
    }
    if(name==='boots'){
      rain(.22,.75);
      mist(823,247,148,-163,51,5.55,'#2e3546',.42,16);
      ripples(1335,746,352,92,12,36,1.37,'#d1dae7');
      ripples(1451,862,268,108,14,41,1.21,'#d1dae7');
      ripples(932,610,129,58,7,18,1.41,'#e8edf5');
      ripples(665,882,29,6,4,169,1.92,'#c6d6e5');
      for(let i=0;i<46;i++){
        const k=noise(12+i),p=frac(t*1.94+noise(i)),x=665+(k-.5)*(20+22*p);
        const y=620+256*p*p;
        line(x,y,x-.5,y-4-21*p,1.15+2*k,'#fbf1db',.65*sin(pi*p));
        const q=frac(t*2.32+k),dx=(noise(i+46)-.5)*191;
        const h=880-noise(i+31)*298*q*(1-q);
        line(666+q*dx,h,666+(q-.036)*dx,h+6*(1-2*q),1.8,'#f5faff',1-q);
        const X=1467+254*p,Y=215+39*k+214*p*p-164*p;
        line(X,Y,X-7,Y+5-12*p,1.8+1.5*k,'#e6ecff',.78*sin(p*pi))
      }
    }
    if(name==='clean'){
      mist(820,708,40,-161,36,3.15,'#f4f2ea',.56,28);
      mist(838,111,161,-127,42,5.41,'#434749',.39,64);
      flecks(841,879,-18,-85,83,16,true,1.33);
      glow(846,849,100,88,'#ff6a17',.5+.14*sin(12*t)+.11*sin(21*t));
      ripples(1252,626,48,17,3,21,1.79,'#e6dcc0');
      waterGleam(1258,862,54,21,'#ffebad');
      ripples(588,623,114,7,3,19,1.51,'#ffe4b6');
      for(let i=0;i<6;i++){
        const k=t*(3.6+1.7*noise(i))+i*17;
        const x=259+68*sin(.43*k)+26*cos(k*1.8),y=705+36*cos(.9*k)+12*sin(k*2);
        line(x-3,y+2,x+2,y-1,4,'#18120f',.98);
        line(x,y,x+4*sin(k*9),y-4,2,'#ffe9c6',.93)
      }
    }
    if(name==='advance'){
      rain(.31,.81);
      mist(512,234,322,-237,76,4.19,'#383640',.44,48);
      flecks(500,244,79,-201,111,26,true,1.73);
      glow(506,216,107,108,'#ff9527',.36+.15*cos(13.7*t));
      flash(512,242,59,4.22,.49);
      ripples(634,870,313,21,12,31,1.15,'#d4e3f2');
      ripples(1458,824,164,23,7,35,1.43,'#d4e3f2');
      for(let i=0;i<65;i++){
        const q=frac(t*1.16+noise(i)),dx=56+291*noise(i+83),dy=242+535*noise(i+23);
        const x=1070+q*dx,y=915+q*(835*q-dy);
        if(y<929)line(x,y,x-.016*dx,y+.016*(dy-1670*q),1.15+noise(i)*5.43,i%3?'#341d17':'#eae2d1',.84-q*.7)
      }
    }
    if(name==='quiet'){
      rain(.24,.42);
      mist(464,213,246,-262,95,6.7,'#181f2a',.42,31);
      mist(1746,326,-607,26,69,9,'#a2b8c8',.35,44,.58);
      glow(465,246,86,62,'#ff9e2a',.39+.18*sin(11*t));
      flecks(463,251,43,-161,111,19,true,2.41);
      glow(1094,278,96,63,'#ffbd59',.51+.09*cos(t*1.46));
      waterGleam(1081,708,85,103,'#ffe285');
      ripples(1056,775,214,77,8,36,1.93,'#cddbe4');
      ripples(804,661,382,73,11,28,1.54,'#bfd1e3')
    }
    if(name==='defend'){
      mist(1276,233,268,-217,73,5.21,'#433431',.46,11);
      mist(699,253,254,-179,71,5.7,'#372a2b',.43,13);
      mist(1661,391,-526,46,87,7.45,'#ded2c4',.35,33,.47);
      flecks(1522,241,31,-227,137,32,true,1.92);
      flecks(409,807,644,-277,864,31,false,5.86);
      glow(1523,227,124,103,'#ff8822',.47+.16*sin(14*t));
      waterGleam(1262,543,122,16,'#ffefb4');
      flash(1271,260,58,5.12,2.84);
      flash(1522,246,85,6.53,1.7);
      for(let i=0;i<4;i++){
        const d=.68+.146*i,p=frac((t-d)/3.54)*3.54;
        streak(888,498,1295+67*i,387-11*i,3.54,d);
        if(p<.12){
          const a=1-p/.12;
          glow(909,496,98,62,'#ff8e1b',a);
          for(let j=-1;j<=1;j++){
            line(888,498,932+24*cos(i+j),495+21*j,9,'#ffe587',a);
            line(888,498,919+17*cos(i+j),495+14*j,4,'#ffffc9',a)
          }
        }
        if(p<1.2)glow(896+145*p,495-89*p+sin(i*2)*16,24+63*p,17+51*p,'#ded4c2',.57-.45*p,true)
      }
      streak(1344,371,925,574,3.54,2.1)
    }
    g.restore()
  }
})();
