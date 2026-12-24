// A five-second, seekable assault in the illustrated map's 1672 × 941 space.
function crossing(ctx,t,route,blood=true){
 const g=ctx, clamp=n=>Math.min(1,Math.max(0,n)), ease=n=>(n=clamp(n),n*n*(3-2*n));
 t=Math.max(0,Math.min(5,t));route=route===2?2:route===1?1:0;
 const ink='#1b120f',cloth='#96733b',dark='#604929',lit='#efbf69',skin='#d78b52';
 const line=(x,y,X,Y,col,w)=>{g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.lineWidth=w;g.strokeStyle=col;g.stroke()};
 const limb=(x,y,X,Y,col,w)=>{line(x,y,X,Y,ink,w+3);line(x,y,X,Y,col,w)};
 const shape=(col,points,w=1.8)=>{
  g.beginPath();g.moveTo(points[0],points[1]);for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
  g.closePath();g.fillStyle=col;g.fill();if(w){g.lineWidth=w;g.strokeStyle=ink;g.stroke()}
 };
 const oval=(x,y,a,b,col,w=0,angle=0)=>{
  g.beginPath();g.ellipse(x,y,a,b,angle,0,Math.PI*2);g.fillStyle=col;g.fill();
  if(w){g.lineWidth=w;g.strokeStyle=ink;g.stroke()}
 };
 g.save();g.lineJoin=g.lineCap='round';
 g.beginPath();g.rect(0,83,1672,730);
 for(const [x,y] of [[790,190],[792,422],[755,626]]){
  g.moveTo(x+41,y);g.arc(x,y,41,0,Math.PI*2)
 }
 g.clip('evenodd');
 const men=[];
 // Departure, depth, duration, time of hit, kneel time and individual stagger.
 const wave=[
  [0,-34,4.27,0,0, 35], [.12,20,4.6,1.72,0,30], [.29,68,4.56,0,0,-4],
  [.47,-65,4.14,0,3.04,14], [.56,-5,4.57,3.56,0,-7], [.77,44,4.15,0,0,-52],
  [.94,-41,4.34,2.06,0,-20], [1.05,75,4.24,0,4.37,-53], [1.22,8,4.03,0,0,-66]
 ];
 const lane=route===0?[224,246,239,199,190,192,217,229,220,217,207,196]:
  route===1?[446,462,453,422,417,422,438,446,443,440,438,415]:
  [679,681,651,616,614,625,639,649,650,637,630,619];
 for(let i=0;i<wave.length;i++){
  const [start,z,run,hit,kneel,extra]=wave[i];
  if(i>1&&t<start-.075)continue;
  const live=Math.max(0,t-start),death=hit&&t>=hit?t-hit:-1;
  const fall=ease(death/.49),stop=ease((live-run+.19)/.38);
  const cover=Math.max(stop,kneel?ease((t-kneel)/.26):0);
  const local=Math.max(0,Math.min(t,hit||9,kneel||9)-start);
  const f=clamp(local/run),size=.96+z*.00155+(i%3)*.025;
  // The leading man reaches 55 m of the 180 m objective at the end of this shot.
  const progress=clamp(local/(5-start));
  const x=252+extra*.9+progress*(1170*55/180-32-16*(i%3))+Math.sin(f*9+i*3)*7*Math.sin(f*Math.PI)+fall*19+cover*4;
  const u=Math.max(0,Math.min(10.99,(x-310)/100)),j=Math.floor(u);
  const y=lane[j]+(lane[j+1]-lane[j])*ease(u-j)+34+z*(.63+.37*Math.sin(f*Math.PI))
    +Math.cos(12*f+i*11)*11+Math.sin(Math.PI*f)*3;
  const speed=ease(live/.16)*(1-cover)*(1-fall);
  const cycle=local*(1.58+.046*(i%4))+i*.368;
  const p=cycle%1;
  const hip=34+speed*(3-3*Math.sin(4*Math.PI*(p-.06)))+6*Math.sin(Math.PI*clamp((live-.04)/.33))-cover*13-fall*25;
  men.push({x,y,fall,cover,hip,p,i,local,live,speed,size,death})
 }
 // Foot contact, cast shadows, dust and a muted mark at the point of impact.
 for(const m of men){
  let {x,y,size,death,fall,speed,p,i}=m;
  g.save();g.translate(x,y);g.scale(size,size);
  oval(5,1,28+fall*22,6+fall*3,'#1a0f0bb5');
  oval(19,3,27,4,'#2315085c',0,.14);
  if(speed>.15)for(let k=0;k<3;k++){
   const a=(p*2+k*.35)%1;
   g.globalAlpha=(1-a)*.5*speed;
   oval(-13-a*63,-3-a*(8+k*6),2+9*a,2+6*a,k===0?'#59391d':'#e3b36b');
   oval(-19-a*44,1-15*Math.sin(a*Math.PI),2.4,1.6,ink)
  }
  g.globalAlpha=1;
  if(blood&&death>.25){
   g.globalAlpha=ease((death-.25)/.4);
   const x0=i===4?-31:30;
   oval(x0,6,24,8,'#5c1519d9');
   for(let j=1;j<=10;j++)oval(x0+Math.cos(j*5)*j*3,7+Math.sin(j*7)*j*.95,2+j%5,1+j%3,j%2?'#73151c':'#8a2621')
  }
  g.restore()
 }
 men.sort((a,b)=>a.y-b.y);
 for(const m of men){
  const {x,y,fall,cover,hip,p,i,speed,size,live,death}=m;
  const back=i===4, lean=(back?-1:1)*fall,front=1-fall;
  const bob=Math.sin((death>=0?t-death:t)*4+i*13),step=Math.sin(2*Math.PI*p),aim=cover+(live===0 ? .45 : 0);
  const point=i===0?(1-ease((t-.47)/.28)):0;
  g.save();g.translate(x,y);g.scale(size,size);g.translate(0,-hip);
  // Two articulated legs. The planted foot moves opposite the body before toe-off.
  function leg(far){
   const q=(p+(far?.5:0))%1;
   const kick=q<.41?0:Math.sin(Math.PI*(q-.41)/.59);
   const reach=q<.41?21-q*102.44:-21*Math.cos((q-.41)*Math.PI/.59)-12*Math.sin((q-.41)*Math.PI*2/.59);
   const stance=far?-13:11;
   let a=stance*(1-speed)+reach*.51*speed,b=hip-5-24*kick*speed;
   a+=cover*(far?-10:7);
   a=a*front-lean*(far?45:36);b=b*front+(far?1:6)*fall;
   const h=far?-3:2,dy=b-2,dx=a-h,d=Math.max(.1,Math.hypot(dx,dy));
   const bend=Math.sqrt(Math.max(0,23*23-d*d*.25));
   let kx=(a+h)*.5+bend*dy/d,ky=(b+2)*.5-bend*dx/d;
   if(far&&cover){kx-=cover*10;ky+=cover*12}
   kx=kx*front-lean*(far?22:18);ky=ky*front+(far?-3:4)*fall;
   const hue=far?'#65502f':'#927140';
   limb(h,0,kx,ky,hue,11.6);line(h+3,0,kx+2,ky-2,far?'#947345':'#c19452',2.8);
   limb(kx,ky,a,b,far?'#523e26':'#776037',8);
   for(let u=.28;u<.94;u+=.22){const xx=kx+(a-kx)*u,yy=ky+(b-ky)*u;line(xx-3,yy-1,xx+2.5,yy,'#392a1f',1.2)}
   g.save();g.translate(a,b);g.rotate(speed*kick*.7+lean*1.3);
   shape('#39261d',[-5,-4,3,-4,5,0,10,1,10,5,-5,5]);line(-4,4,9,4,'#0c0b09',1.8);line(5,.7,8,1,'#a67745',1.2);g.restore()
  }
  leg(true);leg(false);
  g.rotate(lean*1.49+(speed*(.43+.055*step)+.24*(1-speed)+.03*bob)*front);
  // Tunic, field pack, leather straps, rolled blanket and ammunition pouches.
  shape(dark,[-12,-31,-3,-36,8,-33,13,-24,9,-7,13,5,-11,8,-15,4,-10,-11]);
  shape(cloth,[-11,-29,2,-34,9,-30,9,-9,-6,-6,-12,-15],.9);
  line(-5,-10,6,-13,'#4d3920',1.5);
  shape('#84602e',[-10,-31,-18,-31,-23,-23,-21,-10,-15,-6,-9,-9,-6,-24]);
  line(-21,-22,-16,-25,'#e3b55e',2.4);
  limb(-19,-30,-12,-32,'#b4843e',6);line(-20,-32,-14,-34,'#ffe59c',1.6);
  limb(-14,-28,0,-6,'#d5a358',3.2);limb(-5,-32,-13,-6,'#d9a655',3);
  limb(-13,-6,9,-7,'#604422',4);
  for(let j=0;j<2;j++){
   let o=-19+j*11;
   shape('#ac7837',[o,-9,o+9,-10,o+10,1,o+1,3],1.5);
   line(o+1,-6,o+8,-7,'#ffe394',2);line(o+5,-6,o+5,-3,'#45260e',1.4)
  }
  // The rifle and the supporting hand rise to aim as the runner kneels.
  g.save();g.translate(2,-19-aim*9-speed*step*2);g.rotate(-.24-.2*speed-.1*step*speed-.1*aim);
  if(point<.5){
   limb(5,-6,13,7,'#75512a',8);limb(13,7,28,2,'#78592e',6);
   limb(27,1,31,0,skin,5)
  }
  if(fall<.26){
   shape('#794324',[-7,-1,8,-2,13,-4,37,-4,38,-1,13,0,8,2,-7,6]);
  line(10,-3,34,-3,'#cf8f4d',1.7);
  limb(34,-3,53,-3,'#666359',2.25);
  line(45,-5,46,-1,ink,2);line(48,-4,54,-4,'#faf2ca',1.1);
  }
  if(point<.5){limb(-5,-7,-2,9,cloth,9);limb(-2,9,11,3,cloth,7);line(-7,-8,-5,4,lit,2);limb(11,3,15,1,skin,5)}
  else {limb(-6,-10,10,-14,cloth,8);limb(10,-14,26,-14,cloth,7);limb(27,-14,33,-14,skin,5);line(33,-15,40,-16,skin,3)}
  g.restore();
  // Brodie helmet, shaded face, chin strap.
  g.save();g.translate(1,-40+bob*.9);g.rotate(-.14-.16*speed);
  shape(skin,[-7,-4,9,-4,10,2,12,4,10,5,9,9,4,10,-5,7]);
  line(5,1,8,1,ink,1.9);line(0,-2,4,8,'#4b311f',2.2);oval(-1,3,2,3,'#ae6739');
  oval(0,-3,12.8,10.9,ink);oval(0,-3,10.8,9,'#a48243');oval(-3,-5,7.4,5,'#d0a756');
  line(-8,-8,-5,-10,'#fff0b1',1.8);
  oval(0,-2,17,3.8,'#a58042',2,-.05);line(-14,-3,7,-4,'#fbe19a',1.8);
  g.restore();g.restore();
  if(fall>=.26){
   g.save();g.translate(x+lean*22,y-28*(1-fall)+7);g.scale(size,size);g.rotate((1-fall)*(back?-1.9:1.2)+(back?-.13:.15));
   shape('#754120',[-33,-1,-13,-3,7,-3,8,0,-18,1,-33,5]);
   limb(7,-2,33,-2,'#67635a',2);line(-26,0,-12,-1,'#d8984f',1.6);
   g.restore()
  }
  if(blood&&death>=0&&death<.36){
   const u=death/.36;g.save();g.globalAlpha=1-u*u;
   for(let k=0;k<6;k++)oval(x-u*(20+k*8),y-54+u*(k-3)*9+15*u*u,2+k%3,1+k%2,'#8b1919',0,k*.27);
   g.restore()
  }
  if(death<0){
   const marker=y-size*(hip+65)+bob*1.5;
   oval(x+10,marker,8.8,8.8,'#51c6fd',2.2);oval(x+8,marker-3,4,2.7,'#a3e5ff')
  }
 }
 g.restore()
}
