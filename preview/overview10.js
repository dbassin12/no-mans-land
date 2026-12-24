// Fictional sector, centered on the objective. The local frontage spans 250 m.
// At the final scale the 180 m advance occupies 25.08 pixels of 1672.
(function(){
'use strict';
const bound=(n,lo=0,hi=1)=>Math.max(lo,Math.min(n,hi)),tau=2*Math.PI;
let atlas;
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
function frontAt(m){return (Math.sin(m/815)*270+Math.sin(m/285)*95+Math.sin(m/95)*21)*bound((Math.abs(m)-85)/380)}
window.overview10=function overview10(ctx,t,mapElement,held,dead,wounded,furthest=180){
 if(!atlas)atlas=atlasSheet();
 const c=ctx,W=1672,H=941,xc=W/2,yc=445;
 const r=bound((t-.5)/7),q=r*r*(3-2*r);
 const width=250*Math.pow(48,q),s=W/width,start=xc-90*s,end=xc+90*s;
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
 const sx=1200-W/(10*s),sy=850-yc/(5*s);
 c.drawImage(atlas,sx,sy,W/(5*s),H/(5*s),0,0,W,H);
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
  trench(side*560,'#8b7655');trench(side*282,'#b0946b');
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
 plate(xc,246,631,94,reachedCol);
 text(reached+' M REACHED',xc-135,248,reachedCol,48,312);
 line(xc+44,219,xc+44,274,'#84929e',2);
 text((held?180:0)+' M HELD',xc+175,248,cream,48,223);
 const scale=width<1000?Math.round(width)+' M':(width/1000).toFixed(1)+' KM';
 plate(1414,160,360,61,cream);text('MAP WIDTH   /   '+scale,1414,161,cream,35,332);
 if(q>.48){
  c.save();c.globalAlpha=bound((q-.48)/.24);
  plate(301,yc,308,70,blue);text('BRITISH LINES',301,yc+1,blue,38,276);
  plate(W-301,yc,308,70,red);text('GERMAN LINES',W-301,yc+1,red,38,276);
  c.restore()
 }
 const step=width<700?50:width<1800?100:width<4200?250:width<9000?500:1000;
 const bar=step*s,ax=63,ay=749;
 plate(ax+bar/2,ay-16,Math.max(bar+46,143),96,cream);
 text(step===1000?'1 KM':step+' M',ax+bar/2,ay-33,cream,32,119);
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
 const comparison=final?'180 M OBJECTIVE  ·  1.5% OF THE MAP WIDTH':'180 M OBJECTIVE';
 plate(xc,733,final?856:360,74,cream);
 text(comparison,xc,735,cream,40,final?815:328);
 c.restore()
}
})();
