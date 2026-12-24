// when you die: the form, the name, and the next man
import {ST,F,K,T,fx,X,RD} from './stage.js';
import {G,until,wait,tween} from './core.js';
import * as PL from './player.js';
import {P} from './player.js';
import * as S from './audio.js';
import * as VO from './vo.js';
import * as UI from './ui.js';
import * as W from './war.js';
import {I} from './input.js';
import {fade,fadeBg} from './scene.js';
import {score} from './music.js';
import {clamp,lerp,rng,ss} from './util.js';
export const MEN=[['Private','Thomas Reed',19,'a clerk','Islington'],['Private','Frederick Hayes',22,'a postman','Hackney'],['Lance Corporal','William Marsh',27,'a schoolteacher','Camden Town'],['Private','Samuel Levy',20,'a tailor','Whitechapel'],['Private','Arthur Pike',18,'a milkman','Deptford'],['Private','George Nolan',31,'a bus driver','Fulham'],['Private','Harold Finlay',24,'a goalkeeper','Leyton'],['Corporal','Robert Dunn',29,'a baker','Bow'],['Private','Stanley Webb',17,'an errand boy','Poplar'],['Private','Albert Cross',25,'a railway porter',"King's Cross"],['Private','Ernest Lowe',21,'a bank clerk','Croydon'],['Private','Joseph Hart',23,'a printer','Holborn'],['Private','Charles Bright',26,'a gardener','Kew'],['Private','Henry Doyle',20,'a student','Hammersmith']];
const FACE=['a','c','b','d','wilf','b','a','c','wilf','d','a','c','b','d'];export const kindOf=i=>'brit/'+FACE[i%14]+'/brodie';
export const cur=()=>MEN[G.me%14];
export async function intro(d=3.6){const m=cur();UI.name(`${m[0]} ${m[1]}`,`${m[2]}, ${m[3]} from ${m[4]}`);await wait(d);UI.unname()}
// the letter home. returns once it has been read
export async function death(o={}){const m=cur(),i=G.me%14;G.played.push(G.me);UI.show('men',false);UI.ask(null);UI.unhint();VO.stop();fx.dark=1;S.bus('world',.05,.5);S.bus('amb',.05,.5);await wait(.35);UI.form(m);score&&score.death(G.played.length);
 const first=G.played.length<=2;let skip=false;const id='c'+String(i+1).padStart(2,'0');try{if(first){if(VO.has('c00'))await VO.say('c00',{nosub:true,name:'',vol:.9,gap:.1});}
  if(VO.has(id))await VO.say(id,{nosub:true,name:'',vol:.9,gap:.3});const t=G.t+(first?1.0:.9);await until(()=>I.hit.use||I.hit.fire||I.hit.click||G.t>t)}finally{UI.unform()}
 G.me++;await wait(.55);if(o.stay){S.bus('world',1,1);S.bus('amb',1,1)}}
