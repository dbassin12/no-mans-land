// Fictional sector, centered on the objective. The local frontage spans 250 m.
// The 180 m objective spans 25.08 pixels at 12 km, just 1.672 at 180 km.
(function(){
'use strict';
const bound=(n,lo=0,hi=1)=>Math.max(lo,Math.min(n,hi)),tau=2*Math.PI;
let atlas,region,inset;
function atlasSheet(){
 const sheet=typeof document!=='undefined'?document.createElement('canvas'):new OffscreenCanvas(2400,1700);sheet.width=2400;sheet.height=1700;
 const g=sheet.getContext('2d');let seed=23611;
 function r(){seed=(seed*16807)%2147483647;return seed/2147483647}
 function stroke(points,color,w){
  g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.lineWidth=w;g.strokeStyle=color;g.stroke()
 }
 g.fillStyle='#b6ab81';g.fillRect(0,0,2400,1700);g.save();g.translate(1200,850);g.rotate(-.24);
 const fields=['#bea878','#ad9c70','#9a9d70','#bcb384','#a59e6c','#c0b58d','#858e5e','#969768'];
 for(let y=-1300;y<1300;){
  const h=26+r()*72;
  for(let x=-1750;x<1750;){
   let w=21+r()*110;g.fillStyle=fields[Math.floor(r()*fields.length)];g.fillRect(x,y,w,h);
   g.strokeStyle='#6c644e85';g.lineWidth=1.2;g.strokeRect(x,y,w,h);
   if(r()<.36)for(let i=4;i<h;i+=6)stroke([[x,y+i],[x+w,y+i]],'#59492426',1);
   x+=w
  }y+=h
 }
 g.restore();
 for(let i=0;i<120;i++){
  const x=r()*2400,y=r()*1700;
  if(Math.abs(x-1200)<105)continue;
  for(let j=0;j<125;j++){
   g.fillStyle=j%2?'#54613f9c':'#3447337a';g.beginPath();g.arc(x+(r()+r()-1)*88,y+(r()+r()-1)*56,r()*9+2,0,tau);g.fill()
  }
 }
 const river=Array.from({length:241},(_,i)=>[i*10,1310+64*Math.sin(i*.089)+19*Math.sin(i*.35)-i*1.1]);
 stroke(river,'#545e51',15);stroke(river,'#88a2a0',10);
 for(let k=0;k<17;k++){
  const x0=150+r()*2010,y0=130+r()*1460;
  const road=[[x0-380,y0+120],[x0,y0],[x0+120,y0-72],[x0+480,y0-22]];
  stroke(road,'#88755e',8);stroke(road,'#e1d2a9',5);
  if(Math.abs(x0-1200)<145)continue;
  for(let i=0;i<32;i++){
   g.save();g.translate(x0+(r()-.5)*132,y0+(r()-.5)*66);g.rotate(-.33);g.fillStyle='#654d3b';g.fillRect(0,0,4+9*r(),4+6*r());g.restore()
  }
 }
 for(let i=0;i<9500;i++){
  const y=r()*1700,x=1200+frontAt((y-850)*5)/5+(r()+r()-1)*188;
  g.beginPath();g.arc(x,y,r()*5,0,tau);g.fillStyle='#45342243';g.fill()
 }
 for(let x=0;x<2400;x+=200)stroke([[x,0],[x,1700]],'#23291b48',1);
 for(let y=50;y<1700;y+=200)stroke([[0,y],[2400,y]],'#23291b48',1);
 return sheet
}
// Both sheets are centered on the same field. The region is 75 metres per
// source pixel. Keep the paper, roads and waterways baked into a single bitmap.
function regionSheet(){
 const sheet=typeof document!=='undefined'?document.createElement('canvas'):new OffscreenCanvas(2400,1600);
 sheet.width=2400;sheet.height=1600;
 const g=sheet.getContext('2d');
 let seed=91847;
 const random=()=>((seed=seed*16807%2147483647)/2147483647);
 const sin=Math.sin;
 function stroke(points,col,w){
  g.beginPath();
  points.forEach(([x,y],k)=>k?g.lineTo(x,y):g.moveTo(x,y));
  g.strokeStyle=col;g.lineWidth=w;g.stroke()
 }
 g.fillStyle='#b9ab7c';g.fillRect(0,0,2400,1600);
 const fields=['#bba879','#b6a174','#99a16f','#bdb482','#a6a16c','#c4b188','#8b9769','#b7aa83'];
 g.save();g.translate(1200,800);g.rotate(-.24);
 for(let y=-1100;y<1100;){
  const h=9+random()*30;
  for(let x=-1450;x<1450;){
   const w=8+random()*44;
   g.fillStyle=fields[Math.floor(random()*fields.length)];g.fillRect(x,y,w,h);
   if(random()<.3)stroke([[x,y],[x+w,y]],'#60533244',1);
   x+=w
  }
  y+=h
 }
 g.restore();
 // Reuse the local field texture as a fine engraving at intermediate scales.
 const tile=typeof document!=='undefined'?document.createElement('canvas'):new OffscreenCanvas(200,200);
 tile.width=200;tile.height=200;
 tile.getContext('2d').drawImage(atlas,65,138,970,944,0,0,200,200);
 g.save();g.globalAlpha=.37;
 for(let j=0;j<8;j++)for(let i=0;i<12;i++){
  g.save();g.translate((i+(i%2))*200,(j+(j%2))*200);
  g.scale(i%2?-1:1,j%2?-1:1);
  g.drawImage(tile,0,0);g.restore()
 }
 g.restore();
 // Rough-edged contour bands give the wide view a different scale to the
 // local map. Keep paths deterministic so replaying the zoom can't move a town.
 for(let i=0;i<144;i++){
  const x=random()*2400,y=random()*1600,a=random()*6.28;
  const forest=i%3!==0;
  const w=(forest?31:66)+random()*(forest?84:161);
  g.save();g.translate(x,y);g.rotate(a);
  for(let j=0;j<4;j++){
   const r=w*(1-j*.19);
   const loop=Array.from({length:67},(_,k)=>{
    const t=tau*k/66,R=r*(1+.21*sin(3*t+a)+.16*sin(5*t)+.08*sin(12*t+a)+random()*.15);
    return [R*Math.cos(t),R*.54*sin(t)]
   });
   stroke(loop,forest?'#40533378':'#8357314a',forest?1:1.35);
   g.fillStyle=forest?'#2c532b46':'#70421a0f';g.fill()
  }
  if(forest)for(let k=0;k<34;k++){
   const dx=(random()*2-1)*w*.89,dy=(random()*2-1)*w*.37;
   stroke([[dx-2,dy+2],[dx,dy-3],[dx+2,dy+1]],'#2540237f',1.35)
  }
  g.restore()
 }
 // Carry the same river across the edge of the 12 km sheet.
 const local=x=>{const i=(x-1120)*1.5;return 800+(460+64*sin(i*.089)+19*sin(i*.35)-i*1.1)/15};
 const river=x=>{
  if(x>=1120&&x<=1280)return local(x);
  const k=x<1120?1120:1280,v=x-k;
  return local(k)-v*.32-67*sin(v*.008)+17*sin(v*.035)+4*sin(v*.123)
 };
 function water(pts,size){
  stroke(pts,'#544f3e',size+2);stroke(pts,'#7db7c3',size);stroke(pts,'#abc8ca',size*.4)
 }
 for(const [x0,d] of [[553,-1],[763,1],[1515,1],[1826,-1]]){
  const pts=Array.from({length:320},(_,i)=>[x0+i*.62+44*sin(i*.065)+9*sin(i*.29),river(x0)+i*4*d]);
  water(pts,4.3)
 }
 water(Array.from({length:1201},(_,i)=>[2*i,river(2*i)]),7.2);
 // Roads meet at villages. Boundary roads continue beyond the paper.
 const net=[];
 for(let j=0;j<=10;j++){
  for(let i=0;i<=13;i++){
   const x=i*198-95+random()*99,y=j*178-110+random()*94;
   const link=([ex,ey])=>{
    const p=[[x,y],[x*.55+ex*.45+random()*48-24,y*.55+ey*.45+random()*54-27],[ex,ey]];
    stroke(p,'#695338',4.3);stroke(p,'#edd8ac',2.7)
   };
   if(i)link(net[net.length-1]);
   if(j)link(net[net.length-14]);
   if(i&&j&&random()<.58)link(net[net.length-15]);
   net.push([x,y])
  }
 }
 for(const [x,y] of net){
  const town=random()<.27;
  if(Math.abs(x-1200)<50)continue;
  g.save();g.translate(x,y);g.rotate(random()-.5);
  g.fillStyle='#593f2e';
  const r=town?36:16;
  for(let k=0;k<(town?90:20);k++)g.fillRect((random()+random()-1)*r,(random()+random()-1)*r*.76,2+random()*6,2+random()*4);
  if(town){
   g.beginPath();g.arc(0,0,7,0,tau);g.fillStyle='#e3c18d';g.fill();g.lineWidth=3;g.strokeStyle='#473022';g.stroke()
  }
  g.restore()
 }
 for(let i=-9;i<=9;i++){
  const n=i*10000/75;
  stroke([[1200+n,0],[1200+n,1600]],'#302d1e62',1.2);
  stroke([[0,800+n],[2400,800+n]],'#302d1e62',1.2)
 }
 return sheet
}
// Feather the inset into the new paper instead of exposing a hard edge as
// the classroom camera crosses the boundary of the smaller map.
function feather(){
 const sheet=typeof document!=='undefined'?document.createElement('canvas'):new OffscreenCanvas(1672,1184);
 sheet.width=1672;sheet.height=1184;
 const g=sheet.getContext('2d');
 g.drawImage(atlas,0,0,1672,1184);
 g.globalCompositeOperation='destination-in';
 for(const [x,y] of [[1672,0],[0,1184]]){
  const mask=g.createLinearGradient(0,0,x,y);
  for(const [n,col] of [[0,'transparent'],[.19,'black'],[.81,'black'],[1,'transparent']])mask.addColorStop(n,col);
  g.fillStyle=mask;g.fillRect(0,0,1672,1184)
 }
 return sheet
}
function frontAt(m){
 const local=(Math.sin(m/815)*270+Math.sin(m/285)*95+Math.sin(m/95)*21)*bound((Math.abs(m)-85)/380);
 const k=bound((Math.abs(m)-4000)/14000);
 return local+k*k*(3-2*k)*(m*.28+8700*Math.sin(m/7300)+4110*Math.sin(m/3100)+1410*Math.sin(m/1210))
}
window.overview10=function overview10(ctx,t,mapElement,held,dead,wounded,furthest=180){
 if(!atlas)atlas=atlasSheet();
 const c=ctx,W=1672,H=941,xc=W/2,yc=445;
 const r=bound((t-.5)/7),q=r*r*(3-2*r);
 // Hold at 12 km, then pull back another fifteenfold.
 const later=bound((t-8.5)/7),z=later*later*(3-2*later);
 const width=250*Math.pow(48,q)*Math.pow(15,z),s=W/width,start=xc-90*s,end=xc+90*s;
 const reached=held?180:bound(Math.round(Number(furthest)||0),0,180);
 const peak=start+s*reached;
 const navy='#071725',cream='#fff1cc',gold='#ffd269',blue='#79d7ff',red='#ff9c82';
 const line=(x,y,x2,y2,col,stroke)=>{
  c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);
  c.strokeStyle=col;c.lineWidth=stroke;c.stroke()
 };
 const text=(str,x,y,col,size,w)=>{
  c.fillStyle=col;c.font='700 '+size+'px Field,Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';
  c.fillText(str,x,y,w)
 };
 function plate(x,y,w,h,accent=gold){
  const a=x-w/2,b=y-h/2,cut=9;
  c.beginPath();c.moveTo(a+cut,b);c.lineTo(a+w-cut,b);c.lineTo(a+w,b+cut);
  c.lineTo(a+w,b+h-cut);c.lineTo(a+w-cut,b+h);c.lineTo(a+cut,b+h);
  c.lineTo(a,b+h-cut);c.lineTo(a,b+cut);c.closePath();
  c.fillStyle=navy;c.fill();c.strokeStyle=accent;c.lineWidth=2;c.stroke()
 }
 c.save();c.fillStyle=navy;c.fillRect(0,0,W,H);
 // Crop within the source instead of requesting an 80,000 px destination on a classroom tablet.
 // Prepare the next sheet during the first pause rather than at the camera cut.
 if(q===1&&!region){region=regionSheet();inset=feather()}
 if(z===0){
  const sx=1200-W/(10*s),sy=850-yc/(5*s);
  c.drawImage(atlas,sx,sy,W/(5*s),H/(5*s),0,0,W,H)
 }else{
  c.drawImage(region,1200-xc/(75*s),800-yc/(75*s),W/(75*s),H/(75*s),0,0,W,H);
  c.save();c.globalAlpha=1-bound((z-.08)/.45);
  if(c.globalAlpha>0)c.drawImage(inset,xc-6000*s,yc-4250*s,12000*s,8500*s);
  const fade=bound(z/.085);
  if(fade<1){
   c.globalAlpha=1-fade;
   c.drawImage(atlas,xc-6000*s,yc-4250*s,12000*s,8500*s)
  }
  c.restore()
 }
 const regional=bound((z-.08)/.55);
 // The outer trenches merge into a single front at regional scale.
 function trench(offset,colour){
  c.beginPath();
  for(let i=0;i<=280;i++){
   const y=i/280*H,m=(y-yc)/s;
   const x=xc+(frontAt(m)+offset+Math.sin(m*.049)*4+(i%4<2?1:-1)*Math.min(6,1.6/s))*s;
   if(!i)c.moveTo(x,y);else c.lineTo(x,y)
  }
  c.strokeStyle='#39291e';c.lineWidth=bound(6*s,4,18);c.stroke();
  c.strokeStyle=colour;c.lineWidth=bound(2.5*s,2.1,9);c.stroke()
 }
 c.lineJoin='round';
 for(const side of [-1,1]){
  if(regional<1){
   c.save();c.globalAlpha=1-regional;
   trench(side*560,'#8b7655');trench(side*282,'#b0946b');c.restore()
  }
  trench(side*90,side<0?'#40c5ff':'#f37261')
 }
 // A missing, broken or deferred illustration must not interrupt the roll call.
 if(q<.62&&mapElement&&mapElement.complete!==false&&
   (mapElement.naturalWidth??mapElement.width)>0&&(mapElement.naturalHeight??mapElement.height)>0){
  const z=250/width;
  c.save();c.globalAlpha=1-bound((q-.2)/.42);
  try{c.drawImage(mapElement,0,91,1672,713,xc-W*z/2,yc-356.5*z,W*z,713*z)}catch{/* The generated map is already visible. */}
  c.restore()
 }
 // Darken only the edges so the front line and the changing width stay readable.
 const grad=c.createRadialGradient(xc,yc,250,xc,yc,950);
 grad.addColorStop(0,'#081b2200');grad.addColorStop(1,'#06121d6e');
 c.fillStyle=grad;c.fillRect(0,0,W,H);
 // Distinguish the original objective from the distance actually reached.
 const half=bound(34*s,9,117);
 const reachedCol=held?blue:gold;
 c.save();c.globalAlpha=1-regional;
 c.fillStyle=held?'#33c5fc42':'#ffc85230';
 c.fillRect(start,yc-half,peak-start,half*2);
 c.lineWidth=2.5;c.strokeStyle=reachedCol;c.strokeRect(start,yc-half,peak-start,half*2);
 // A short dash pattern still leaves a visible gap on the final 12 km map.
 if(peak<end){
  const gap=end-peak,unit=bound(gap/6,4,26);
  for(let x=peak;x<end;x+=unit){
   const right=Math.min(x+unit*.56,end);
   line(x,yc,right,yc,navy,8);line(x,yc,right,yc,cream,4)
  }
 }
 for(const [colour,weight] of [[navy,9],[reachedCol,5]]){
  line(start,yc,peak,yc,colour,weight);
  line(start,yc-14,start,yc+14,colour,weight);
  line(end,yc-14,end,yc+14,colour===navy?navy:cream,weight);
  line(peak,yc,xc,292,colour,weight)
 }
 c.beginPath();c.arc(peak,yc,bound(4*s,5,12),0,tau);
 c.fillStyle=reachedCol;c.fill();c.strokeStyle=navy;c.lineWidth=3;c.stroke();
 c.restore();
 // The locator is a pointer, never a scaled depiction of the captured area.
 // Its centre holds an exact-width 180 m stroke even when the gain was zero.
 if(regional>0){
  c.save();c.globalAlpha=regional;
  const radius=42+35*(1-regional);
  for(const [col,w] of [[navy,10],[reachedCol,5]]){
   line(xc,yc-radius,xc,292,col,w);
   c.beginPath();c.arc(xc,yc,radius,0,tau);
   c.strokeStyle=col;c.lineWidth=w;c.stroke();
   for(const d of [-1,1]){
    line(xc+d*(radius-9),yc,xc+d*(radius+14),yc,col,w);
    line(xc,yc+d*(radius-9),xc,yc+d*(radius+14),col,w)
   }
  }
  c.fillStyle=navy;c.beginPath();c.arc(xc,yc,11,0,tau);c.fill();
  c.fillStyle=cream;c.fillRect(start,yc-5,end-start,10);
  c.fillStyle=reachedCol;c.fillRect(start,yc-5,peak-start,10);
  c.restore()
 }
 plate(xc,246,631,94,reachedCol);
 text(reached+' M REACHED',xc-135,248,reachedCol,48,312);
 line(xc+44,219,xc+44,274,'#84929e',2);
 text((held?180:0)+' M HELD',xc+175,248,cream,48,223);
 const scale=width<1000?Math.round(width)+' M':(width/1000).toFixed(z===1?0:1)+' KM';
 plate(1414,160,360,61,cream);text('MAP WIDTH   /   '+scale,1414,161,cream,35,332);
 if(q>.48){
  c.save();c.globalAlpha=bound((q-.48)/.24);
  plate(301,yc,308,70,blue);text('BRITISH LINES',301,yc+1,blue,38,276);
  plate(W-301,yc,308,70,red);text('GERMAN LINES',W-301,yc+1,red,38,276);
  c.restore()
 }
 const step=width<700?50:width<1800?100:width<4200?250:width<9000?500:width<18400?1000:width<42000?2000:width<80000?5000:width<160000?10000:20000;
 const bar=step*s,ax=63,ay=749;
 plate(ax+bar/2,ay-16,Math.max(bar+46,143),96,cream);
 text(step>=1000?step/1000+' KM':step+' M',ax+bar/2,ay-33,cream,32,119);
 line(ax,ay,ax+bar,ay,cream,5);for(const x of [ax,ax+bar])line(x,ay-9,x,ay+9,cream,5);
 // Display mutually exclusive roll-call categories once. The sick and
 // exhausted are off duty but have not been hit by enemy fire.
 plate(xc,622,960,95);
 for(const [x,value,col,w] of [[xc-301,(dead+wounded)+' CASUALTIES',cream,308],[xc+26,dead+' KILLED',red,245],[xc+321,wounded+' WOUNDED',gold,271]]){
  text(value,x,624,col,48,w)
 }
 // Show the relationship explicitly so the total isn't counted twice.
 for(const y of [616,628])line(xc-134,y,xc-108,y,cream,4);
 line(xc+151,622,xc+177,622,cream,4);
 line(xc+164,609,xc+164,635,cream,4);
 const final=q===1;
 const comparison=final?'180 M OBJECTIVE  ·  '+(18000/width).toFixed(1)+'% OF THE MAP WIDTH':'180 M OBJECTIVE';
 plate(xc,733,final?856:360,74,cream);
 text(comparison,xc,735,cream,40,final?815:328);
 c.restore()
}
})();
