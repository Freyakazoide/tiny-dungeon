import type {AtlasDefinition,FrameSource,Clip} from './animationAtlas';
import type {Family} from '../presentation/animation/AnimationRegistry';
import type {Direction} from './render';
type Grid=string[][];
const FAMILIES:Family[]=['sword','heavy','bow','staff','dagger','fist','spell'];
const DIRS:Direction[]=['down','up','right','left'];
const bodyColors=new Set('bBc');
const hairSkin=new Set('aApPk');
const legs=new Set('vVMm');
const copy=(g:Grid)=>g.map(r=>[...r]);
const rows=(g:Grid)=>g.map(r=>r.join(''));
const put=(g:Grid,x:number,y:number,c:string)=>{if(x>0&&x<23&&y>0&&y<31)g[y][x]=c;};
/** Cabeça redesenhada por direção, placas e botas detalhadas sem mudar célula, mãos, pivot ou arma. */
export function redesignFrame(f:FrameSource):FrameSource{
 if(!('grid'in f.source))return f;
 const g=f.source.grid.map(r=>[...r]),d=f.direction;
 const hair=g.findIndex(r=>r.some(c=>c==='a'||c==='A')),top=Math.max(3,hair);
 if(hair>=0){
  for(let y=top;y<=12;y++)for(let x=5;x<=18;x++)if(hairSkin.has(g[y][x]))g[y][x]='.';
  const front=['..AAAA..','.aAAAaa.','aAaaaaAa','aappppaa','apkppkpa','apppPPpa','.pPPPPp.','..PPPP..'];
  const back=['..AAAA..','.aAAAaa.','aAaaaaAa','aAaaaaAa','aAAaaaAa','aAaaaaAa','.aAAAAa.','..PPPP..'];
  const right=['..AAA...','.aAAAA..','aAaaaaa.','aAaaapp.','aAaapkp.','aAapppP.','.aPPPP..','..PPP...'];
  const pattern=d==='down'?front:d==='up'?back:right;
  const x0=d==='right'?9:d==='left'?7:8,y0=Math.min(5,Math.max(4,top));
  pattern.forEach((row,y)=>[...(d==='left'?[...row].reverse().join(''):row)].forEach((c,x)=>{
    const xx=x0+x,yy=y0+y;if(c!=='.'&&(g[yy][xx]==='.'||hairSkin.has(g[yy][xx])))put(g,xx,yy,c);
  }));
 }
 const family=f.id.split('_')[1],heavy=family==='sword'||family==='heavy',cloth=family==='staff'||family==='spell';
 for(let y=13;y<=22;y++)for(let x=6;x<=18;x++){
  const c=g[y][x];if(!bodyColors.has(c))continue;
  if(y===13||y===14){if(heavy&&(x<=9||x>=14))g[y][x]=y===13?'T':'t';else if(x===10||x===11)g[y][x]='B';}
  if(y===16&&x>=9&&x<=14)g[y][x]=heavy?(x<=11?'B':'b'):cloth?'c':'b';
  if(y===18&&x>=9&&x<=14)g[y][x]=heavy?'c':(x===9||x===14?'B':'b');
  if(y===19&&x>=10&&x<=13)g[y][x]=heavy?(x===10||x===13?'u':'t'):(x===11?'B':c);
  if(cloth&&x===11&&y>=15&&y<=20)g[y][x]=y===18?'o':'B';
 }
 for(let y=23;y<=29;y++)for(let x=8;x<=15;x++){
  if(!legs.has(g[y][x]))continue;
  if((d==='down'||d==='up')&&(x===11||x===12)&&y>=25){g[y][x]='.';continue;}
  if(y>=27)g[y][x]=heavy?(y===27?'t':y===28?'u':'M'):(y===27?'V':'M');
  else if(y===24&&heavy)g[y][x]=x<12?'t':'u';
  else if(y===23&&cloth)g[y][x]='c';
 }
 return {...f,source:{grid:rows(g)}};
}
function derived(f:FrameSource,id:string,mode:'breath'|'walk',step:number):FrameSource{
 if(!('grid'in f.source))return f;
 const src=f.source.grid.map(r=>[...r]),g=copy(src);
 if(mode==='breath'){
  for(let y=15;y<=19;y++)for(let x=9;x<=14;x++)if(bodyColors.has(src[y][x])){
   if((x+y+step)%5===0)g[y][x]=step===2?'B':'b';
  }
 }else{
  const lift=[0,1,2,0,1,2][step],which=step<3?0:1;
  // Os pixels dos acessórios de metal não são movidos; só couro das pernas/botas.
  for(let y=23;y<=29;y++)for(let x=8;x<=15;x++){
   if(!legs.has(src[y][x]))continue;
   if((x<12?0:1)===which)g[y][x]='.';
  }
  for(let y=23;y<=29;y++)for(let x=8;x<=15;x++){
   const c=src[y][x];if((x<12?0:1)!==which||!legs.has(c))continue;
   const yy=y-lift;if(g[yy][x]==='.'||legs.has(g[yy][x]))put(g,x,yy,c);
  }
 }
 return {...f,id,source:{grid:rows(g)}};
}
export function redesignHero(base:AtlasDefinition):AtlasDefinition{
 const frames=base.frames.map(redesignFrame),lookup=new Map(frames.map(f=>[f.id,f])),extra:FrameSource[]=[],clips:Clip[]=[];
 for(const d of DIRS)for(const family of FAMILIES){
  const prefix=d+'_'+family+'_',ready=lookup.get(prefix+'ready'),stride=lookup.get(prefix+'stride');
  if(!ready||!stride)continue;
  const idle=[ready.id],walk=[ready.id];
  for(let i=1;i<4;i++){const f=derived(ready,prefix+'breath_'+i,'breath',i);extra.push(f);idle.push(f.id);}
  for(let i=1;i<6;i++){
   if(i===3){walk.push(stride.id);continue;}
   const f=derived(i<3?ready:stride,prefix+'walk_'+i,'walk',i);extra.push(f);walk.push(f.id);
  }
  clips.push({id:d+':idle:'+family,direction:d,phase:'idle',family,loop:true,frames:idle.map(frame=>({frame,ms:300}))});
  clips.push({id:d+':walk:'+family,direction:d,phase:'walk',family,loop:true,frames:walk.map(frame=>({frame,ms:42}))});
 }
 const ids=new Set(clips.map(c=>c.id));
 return {...base,frames:[...frames,...extra],clips:[...base.clips.filter(c=>!ids.has(c.id)),...clips]};
}
