// Draw at the map's design resolution. One measured outward-and-back leg cycle per stride.
function carry(ctx,t,route,blood=true){
 const c=ctx,clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x));
 const r=route===2?2:route===1?1:0,ink='#221811',gold='#e9b368',wool='#a87b43',shade='#6b4930',leather='#53301c',skin='#da9563';
 t=Math.max(0,Math.min(5.5,t));
 const u=clamp(t/5.03),q=u+.075*Math.sin(Math.PI*u)-.034*Math.sin(Math.PI*2*u);
 const pace=1-smooth((u-.9)/.1),ticks=2*Math.PI;
 const x0=[801,808,777][r],x=x0+(275-x0)*q;
 const ground=X=>[254,454,689][r]+[103,128,103][r]*smooth((X-340)/284)+Math.sin(X*.031+r)*4;
 function ellipse(x,y,a,b,color,border=0){
  c.beginPath();c.ellipse(x,y,a,b,0,0,ticks);c.fillStyle=color;c.fill();
  if(border){c.lineWidth=border;c.strokeStyle=ink;c.stroke()}
 }
 function poly(pts,fill,border=1.6){
  c.beginPath();c.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
  c.closePath();c.fillStyle=fill;c.fill();if(border){c.lineWidth=border;c.strokeStyle=ink;c.stroke()}
 }
 function l(x,y,X,Y,col,w=1){
  c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.lineWidth=w;c.strokeStyle=col;c.stroke()
 }
 function limb(x,y,X,Y,col,w){
  l(x,y,X,Y,ink,w+3.3);l(x,y,X,Y,col,w);l(x-1,y-1,X-1,Y-1,'#ffdd8e75',w*.22)
 }
 function run(X,Y,phase,bearer,scale){
  c.save();c.translate(X,Y);c.scale(scale,scale);
  const kick=Math.sin(phase)*pace,lean=bearer?0:6,step=bearer?13:18;
  ellipse(3,1,32,7,'#2216096b');ellipse(2,0,20,5,'#1b12097d');
  for(let j=0;j<10;j++){
   const f=(phase/ticks*2+j*.23)%1;
   c.globalAlpha=pace*(1-f)*.84;
   ellipse(8+f*(28+j*2),-2-Math.sin(f*3)*(4+j*1.3),2+j%3,1.5+j%3,j%2?'#c99354':'#5f3e23')
  }c.globalAlpha=1;
  const bob=pace*Math.cos(2*phase)*1.4+(1-pace)*Math.sin(t*4)*.65;
  for(const d of [1,-1]){
   let lift=Math.max(0,d*Math.cos(phase))*pace,ank=d*(step*kick+4)+lift*6,sole=-5-lift*(bearer?9:16),knee=ank*.42-5-11*lift;
   const col=d===1?shade:wool;
   limb(2+d*3,-39+bob,knee,-24-lift*4,col,11);
   limb(knee,-22-lift*4,ank,sole,shade,8.5);
   for(let k=.2;k<.92;k+=.21)l(knee+(ank-knee)*k-3,(-22-lift*4)*(1-k)+sole*k,knee+(ank-knee)*k+2,(-22-lift*4)*(1-k)+sole*k-1,'#c79659',1);
   limb(ank,sole,ank-8,sole+2,'#39291a',6)
  }
  c.translate(0,bob);c.transform(1,0,lean*.014,1,0,0);
  poly([3,-68,16,-70,22,-66,22,-47,10,-44],leather);
  poly([5,-65,14,-68,20,-63,20,-52,8,-50],wool);
  l(14,-66,15,-52,shade,2.4);l(8,-61,19,-62,leather,2);
  poly([-14,-66,-5,-72,7,-66,9,-50,15,-35,9,-32,-12,-35,-9,-48],wool,2);
  poly([-12,-64,-5,-68,-5,-43,-10,-37,-8,-48],shade,0);
  l(-12,-66,-4,-69,gold,2);
  limb(-3,-67,8,-46,'#c0985e',3);
  limb(-10,-46,9,-48,leather,4);
  poly([3,-48,13,-49,14,-41,4,-40],'#aa7140',1.4);l(6,-45,12,-46,ink,1);
  // Face and rolled rim of the steel Brodie helmet
  poly([-18,-79,-15,-84,-4,-83,-3,-74,-8,-66,-16,-67,-16,-71,-20,-72],skin);
  l(-16,-76,-14,-76,ink,1.6);l(-6,-78,-12,-68,leather,1.6);
  ellipse(-10,-82,11.6,9.4,'#796039',2);
  ellipse(-13,-85,7,3.7,'#bf9655');l(-17,-86,-13,-88,'#ffe2a2',1.5);
  limb(-25,-81,5,-78,'#b38c4f',2.8);
  if(bearer){
   limb(-3,-62,-2,-51,wool,9);limb(-2,-51,-3,-38,wool,8);
   l(-7,-56,2,-56,'#f6e9c5',5);l(-5,-56,0,-56,'#992a25',1.6);l(-2.5,-58,-2.5,-54,'#992a25',1.6);
  }else{
   const k=kick*4;
   limb(-38,-52-k,-1,-43-k,'#523721',3);l(-36,-54-k,-17,-50-k,'#887765',1.6);
   limb(-22,-47-k,6,-40-k,'#774020',5);limb(-4,-61,0,-49,wool,9);limb(0,-49,-11,-45-k,wool,8);
   ellipse(-12,-45-k,4,4,skin,1);ellipse(-23,-48-k,3,4,skin,1);
  }
  ellipse(-10,-104,7,7,'#56caff',2.1);ellipse(-12,-106,2.5,1.6,'#d5f5ff');
  c.restore()
 }
 c.save();c.lineJoin='round';c.lineCap='round';
 // Escorts travel along staggered tracks. All four figures clear the route discs.
 const lead=x-142+62*q,tail=x+148-19*q;
 run(lead,ground(lead)-[16,18,10][r],q*ticks*6+.8,false,.91);
 run(tail,ground(tail)-[13,10,5][r],q*ticks*6.5+2,false,.93);
 const y=ground(x),phase=q*5*ticks;
 c.translate(x,y);
 ellipse(0,1,80,10,'#20130950');
 run(-67,0,phase,true,1);run(67,0,phase,true,1);
 c.translate(0,-38+pace*Math.cos(2*phase)*1.4+(1-pace)*Math.sin(t*4)*.65);
 // Canvas litter, ash poles, blanket roll, boots and webbing.
 limb(-78,-6,78,-6,'#9a6332',3);
 poly([-58,-8,58,-8,55,3,-55,3],'#8d744f');
 ellipse(-42,-9,14,7,'#d4b688',1.5);
 limb(7,-11,27,-17,shade,9);limb(27,-17,44,-10,shade,8);
 limb(4,-10,27,-11,wool,10);limb(27,-11,45,-9,'#826640',8);
 limb(46,-9,48,-17,'#3d281b',6);limb(41,-10,43,-18,'#442f20',5);
 ellipse(-41,-17,9,8,skin,1.5);poly([-49,-11,-52,-19,-48,-24,-40,-26,-36,-23,-44,-20,-44,-11],leather,1);
 l(-43,-24,-40,-13,'#e6d4a8',3);l(-39,-20,-37,-20,ink,1.5);
 poly([-34,-18,-26,-22,3,-18,11,-13,10,-6,-33,-6],wool);
 l(2,-17,1,-7,leather,3);
 if(blood){
  ellipse(-19,-16,9,4.3,'#761418');
  for(let i=0;i<9;i++)ellipse(-19+11*Math.cos(i*2),-16+4*Math.sin(i*4),2,1.7,'#a6191c')
 }
 limb(-29,-14,-19,-8,shade,6);limb(-19,-8,-6,-12,wool,5);
 ellipse(-5,-12,3.5,3,skin,1);
 limb(-78,0,78,0,'#e1ae6c',4.2);
 for(const d of [-1,1])ellipse(d*67-3,0,4.8,4.6,skin,1.4);
 c.restore()
}
