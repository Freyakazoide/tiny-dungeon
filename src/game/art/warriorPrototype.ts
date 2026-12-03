import {ART,type Grid,type Palette} from './data';
import {applyLook,outline,toPixels,rasterize,type Direction,type SpriteSpec} from './render';
import {packAtlas,type AtlasDefinition,type FrameSource,type Clip} from './animationAtlas';
import type {Look} from './look';
import type {ActionPhase} from '../presentation/animation/AnimationRegistry';

export const WARRIOR_W=32,WARRIOR_H=48;
export const WARRIOR_PIVOT={x:16,y:48};
export const WARRIOR_PHASES:readonly ActionPhase[]=['idle','walk','windup','attack','recovery','hit','guard','evade','death','revive'];
export const warriorSupports=(phase:ActionPhase,family?:string)=>family==='sword'&&WARRIOR_PHASES.includes(phase);
type P=[number,number];
type Pose={step?:number;breath?:number;hand?:P;angle?:number;lean?:number;crouch?:number;fall?:number};
const dirList:Direction[]=['down','up','right','left'];
const palette:Palette={...ART.palette,t:'#87959d',T:'#c5d0d4',u:'#44505a',k:'#10151d',m:'#795337',M:'#403229',v:'#514235',V:'#82694e',o:'#b59a63',O:'#6d5438'};
const phases:{phase:ActionPhase;ms:number[];poses:Pose[];loop?:boolean}[]=[
 {phase:'idle',ms:[300,300,300,300],poses:[{},{breath:1},{breath:2},{breath:1}],loop:true},
 {phase:'walk',ms:[42,42,42,42,42,42],poses:[{step:0},{step:1},{step:2},{step:3},{step:4},{step:5}],loop:true},
 {phase:'windup',ms:[70,65,65],poses:[{hand:[23,25],angle:-80},{hand:[20,19],angle:-125,lean:-1},{hand:[18,15],angle:-105,lean:-1}]},
 {phase:'attack',ms:[25,25,25],poses:[{hand:[26,24],angle:-12,lean:1},{hand:[26,27],angle:16,lean:1},{hand:[24,29],angle:62,lean:1}]},
 {phase:'recovery',ms:[45,50,50],poses:[{hand:[23,30],angle:82},{hand:[23,28],angle:95},{}]},
 {phase:'hit',ms:[45,45,45],poses:[{lean:-2,crouch:1},{lean:-1,crouch:2},{}]},
 {phase:'guard',ms:[70,75,75],poses:[{hand:[22,18],angle:-75,crouch:2},{hand:[22,20],angle:-70,crouch:1},{}]},
 {phase:'evade',ms:[38,38,38,38],poses:[{step:1,crouch:3},{step:2,crouch:4},{step:4,crouch:3},{step:5,crouch:2}],loop:true},
 {phase:'death',ms:[75,95,110,140],poses:[{lean:-2,crouch:3,fall:.15},{fall:.35},{fall:.6},{fall:.85}]},
 {phase:'revive',ms:[80,90,100,130],poses:[{fall:.85},{fall:.6},{fall:.35},{fall:.15}]}
];
function draw(direction:Direction,p:Pose,look?:Look):{grid:string[];weapon:{x:number;y:number}}{
 const d=direction==='left'?'right':direction,g:Grid=Array.from({length:WARRIOR_H},()=>Array<string>(WARRIOR_W).fill('.'));
 const dot=(x:number,y:number,c:string)=>{x=Math.round(x);y=Math.round(y);if(x>=2&&x<=29&&y>=2&&y<=45)g[y][x]=c;};
 const rect=(x:number,y:number,w:number,h:number,c:string)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)dot(x+i,y+j,c);};
 const poly=(pts:P[],c:string)=>{for(let y=Math.floor(Math.min(...pts.map(p=>p[1])));y<=Math.ceil(Math.max(...pts.map(p=>p[1])));y++)for(let x=Math.floor(Math.min(...pts.map(p=>p[0])));x<=Math.ceil(Math.max(...pts.map(p=>p[0])));x++){let inside=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const [a,b]=pts[i],[u,v]=pts[j];if((b>y+.5)!==(v>y+.5)&&x+.5<(u-a)*(y+.5-b)/(v-b)+a)inside=!inside;}if(inside)dot(x,y,c);}};
 const line=(a:P,b:P,c:string,width=1)=>{const n=Math.max(1,Math.ceil(Math.max(Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]))));for(let i=0;i<=n;i++)rect(Math.round(a[0]+(b[0]-a[0])*i/n)-Math.floor(width/2),Math.round(a[1]+(b[1]-a[1])*i/n)-Math.floor(width/2),width,width,c);};
 const side=d==='right',back=d==='up',cx=16+(p.lean??0),dy=p.crouch??0,b=p.breath??0;
 const point=(x:number,y:number):P=>[x+cx-16,y+dy];
 const box=(x:number,y:number,w:number,h:number,c:string)=>rect(x+cx-16,y+dy,w,h,c);
 const shape=(pts:P[],c:string)=>poly(pts.map(([x,y])=>point(x,y)),c);
 // Capa atrás do torso, apenas se presente na aparência.
 if(look&&look.capa!=='nenhuma'){
  shape(side?[[12,17],[16,18],[12,34],[6,37],[8,25]]:[[10,16],[22,16],[25,36],[7,36]],'%');
  shape(side?[[12,18],[13,20],[10,34],[8,35]]:[[11,18],[20,18],[22,34],[9,35]],'Z');
 }
 // Duas pernas articuladas e sapatos: um pé permanece plantado em cada passada.
 const shifts=[[0,0],[0,-2],[0,-3],[0,0],[-2,0],[-3,0]], [l,r]=shifts[p.step??0];
 const leg=(x:number,lift:number,far:boolean)=>{
  const y=45+lift,dx=side?(far?-2:1):0;
  poly([[x,30],[x+5,30],[x+5+dx,y-4],[x+dx,y-4]],far?'v':'V');
  rect(x+dx,y-9,5,5,far?'u':'t');rect(x+dx,y-9,1,4,'T');
  rect(x+dx-1,y-4,side?7:6,4,'M');rect(x+dx-1,y-4,side?6:5,1,'m');
 };
 leg(side?13:11,l,true);leg(side?17:17,r,false);
 // Braço distante: ombreira, manga e luva.
 const shoulder=point(side?12:9,20),off=point(side?9:7,29);
 line(shoulder,off,'u',4);line(shoulder,point(side?11:8,24),'t',3);rect(off[0]-1,off[1]-1,3,4,'v');
 // Torso: couraça com chanfrados, tecido, rebites e cinto.
 shape(side?[[12,16],[18,16],[22,20],[21,28],[19,33],[12,33],[10,25],[10,20]]:[[11,16],[21,16],[24,20],[22,28],[21,33],[11,33],[10,28],[8,20]],'u');
 shape([[12,17],[20,17],[22,20],[20,28],[12,28],[10,21]],'b');
 shape([[12,18],[19,18],[20,20],[18,25],[12,26],[11,21]],back?'b':'B');
 shape([[13,19],[17,19],[17,20+b%2],[12,22]],'t');
 shape([[12,26],[20,25],[21,27],[12,29]],'c');
 box(11,29,11,3,'M');box(11,29,10,1,'v');box(side?18:15,29,3,3,'O');box(side?18:15,29,2,1,'o');
 shape([[11,32],[15,32],[15,35],[10,34]],'u');shape([[17,32],[21,32],[22,34],[17,35]],'t');
 // Pescoço e cabeça de oito pixels, perspectiva por direção.
 box(14,13,4,4,'P');
 shape([[13,6],[19,6],[21,9],[20,14],[18,16],[14,16],[11,13],[11,9]],back?'a':'p');
 shape([[12,8],[13,6],[19,6],[21,9],[20,11],[13,10]],'A');
 shape([[12,7],[18,6],[20,8],[17,9],[12,9]],'a');
 if(back){shape([[12,10],[20,10],[19,14],[17,15],[13,14]],'a');box(13,11,1,3,'A');}
 else if(side){box(19,11,1,1,'k');box(20,12,2,2,'p');box(17,14,3,1,'P');box(12,11,2,3,'a');}
 else{box(13,11,1,1,'k');box(18,11,1,1,'k');box(15,12,2,2,'P');box(14,15,4,1,'P');}
 if(look?.estilo==='longo'){box(11,10,2,8,'a');if(!side)box(19,10,2,8,'A');}
 if(look?.estilo==='coque'){box(side?10:14,4,3,3,'a');}
 if(look?.estilo==='moicano'){box(15,3,2,5,'a');}
 if(look?.estilo==='volumoso'){box(12,4,8,3,'a');}
 if(look?.estilo==='raspado'){box(12,7,7,3,'P');}
 if(look?.topo==='elmo'){shape([[11,8],[13,5],[19,5],[21,8],[20,13],[18,11],[13,11],[11,13]],'t');box(13,6,5,1,'T');}
 if(look?.topo==='capuz'){shape([[11,8],[15,4],[20,6],[22,10],[20,15],[19,9],[13,9],[12,15],[10,11]],'c');}
 if(look?.topo==='bandana')box(12,9,8,2,'r');
 if(look?.topo==='coroa'){box(12,6,8,2,'o');box(12,4,1,2,'o');box(15,4,1,2,'o');box(19,4,1,2,'o');}
 if(look?.topo==='chapeu_mago'){shape([[15,2],[19,8],[12,8]],'c');box(9,8,14,2,'b');}
 // Braço próximo e espada: articulações e arma são desenhadas a partir de uma pose explícita.
 const raw=p.hand??[23,27],hand:P=side?point(raw[0],raw[1]):point(back?32-raw[0]:raw[0],raw[1]);
 const sh=point(side?20:22,19),el:P=[Math.round((sh[0]+hand[0])/2),Math.round((sh[1]+hand[1])/2+2)];
 line(sh,el,'u',5);line(sh,el,'t',3);line(el,hand,'v',3);
 shape([[18,17],[22,17],[24,20],[23,23],[19,22],[17,20]],'t');box(19,18,4,1,'T');box(22,21,2,1,'u');
 const angle=((p.angle??-78)+(back?180:0))*Math.PI/180;
 // Ajustar o comprimento em poses laterais extremas para não cortar o quadro; futura arma separada.
 const vx=Math.cos(angle),vy=Math.sin(angle);
 const limit=(v:number,h:number)=>v>0?(28-h)/v:v<0?(3-h)/v:Infinity;
 const len=Math.max(3,Math.min(13,limit(vx,hand[0]),limit(vy,hand[1])));
 const tip:P=[hand[0]+vx*len,hand[1]+vy*len],guard:P=[hand[0]+vx*2,hand[1]+vy*2];
 const px=-vy,py=vx;
 line([hand[0]-vx*3,hand[1]-vy*3],guard,'M',2);
 poly([[guard[0]+px,guard[1]+py],[tip[0],tip[1]],[guard[0]-px,guard[1]-py]],'u');
 line(guard,tip,'t',2);line([guard[0]-px*.6,guard[1]-py*.6],tip,'T');
 line([guard[0]-px*2,guard[1]-py*2],[guard[0]+px*2,guard[1]+py*2],'o');
 rect(hand[0]-1,hand[1]-1,3,3,'v');dot(hand[0]-1,hand[1]-1,'V');
 let weapon={x:Math.max(2,Math.min(29,hand[0])),y:Math.max(2,Math.min(45,hand[1]))};
 let final=g;
 if(p.fall){
  const f=p.fall,fallen:Grid=Array.from({length:48},()=>Array<string>(32).fill('.'));
  for(let y=0;y<48;y++)for(let x=0;x<32;x++)if(g[y][x]!=='.'){
   const xx=Math.round(16+(x-16)*(1-f*.4)+(45-y)*f*.27),yy=Math.round(45-(45-y)*(1-f*.9));
   if(xx>=2&&xx<=29&&yy>=2&&yy<=45)fallen[yy][xx]=g[y][x];
  }
  final=fallen;weapon={x:Math.round(16+(weapon.x-16)*(1-f*.4)+(45-weapon.y)*f*.27),y:Math.round(45-(45-weapon.y)*(1-f*.9))};
  weapon.x=Math.max(2,Math.min(29,weapon.x));weapon.y=Math.max(2,Math.min(45,weapon.y));
 }
 if(direction==='left'){final=final.map(row=>[...row].reverse());weapon.x=31-weapon.x;}
 return {grid:final.map(row=>row.join('')),weapon};
}
export function warriorDefinition(look?:Look):AtlasDefinition{
 const frames:FrameSource[]=[],clips:Clip[]=[];
 for(const direction of dirList)for(const c of phases){
  const seq=c.poses.map((pose,i)=>{const id='warrior_'+direction+'_'+c.phase+'_'+i,f=draw(direction,pose,look);
   frames.push({id,direction,anchor:{...WARRIOR_PIVOT},sockets:{weapon:f.weapon},source:{grid:f.grid}});
   return {frame:id,ms:c.ms[i],...(c.phase==='attack'&&i===0?{event:'release' as const}:{})};
  });
  clips.push({id:'warrior:'+direction+':'+c.phase,direction,phase:c.phase,family:'sword',loop:!!c.loop,frames:seq});
 }
 return {version:1,frames,clips};
}
export function buildWarriorAtlas(spec:SpriteSpec){
 const colors=spec.look?applyLook(palette,spec.look):palette;
 return packAtlas(warriorDefinition(spec.look),WARRIOR_W,WARRIOR_H,f=>{
  if(!('grid'in f.source))throw Error('Quadro do protótipo inválido');
  return rasterize(outline(toPixels(f.source.grid.map(row=>[...row]),colors)));
 });
}
