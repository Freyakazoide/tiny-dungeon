import type {AtlasDefinition,FrameSource,Clip,PixelPoint} from './animationAtlas';
import type {Family} from '../presentation/animation/AnimationRegistry';
import type {Direction} from './render';
export const FALL_MS=420;
const families:readonly Family[]=['sword','heavy','bow','staff','dagger','fist','spell'];
const dirs:readonly Direction[]=['down','up','right','left'];
type Grid=string[][];
const blank=():Grid=>Array.from({length:32},()=>Array<string>(24).fill('.'));
const put=(g:Grid,x:number,y:number,c:string)=>{if(x>=1&&x<23&&y>=1&&y<31)g[y][x]=c;};
const copy=(src:Grid,fn:(x:number,y:number)=>[number,number]):Grid=>{
 const out=blank();src.forEach((r,y)=>r.forEach((c,x)=>{if(c!=='.'){const [u,v]=fn(x,y);put(out,Math.round(u),Math.round(v),c);}}));return out;
};
const strings=(g:Grid)=>g.map(r=>r.join(''));
/** Pixels transformados em quadros discretos, nunca coordenadas de atores. Mantém a cabeça e as cores do Squire. */
export function addReactionFrames(base:AtlasDefinition):AtlasDefinition {
 const frames:FrameSource[]=[],clips:Clip[]=[];
 const lookup=new Map(base.frames.map(f=>[f.id,f]));
 const read=(id:string)=>{const f=lookup.get(id);return f&&'grid'in f.source?f.source.grid.map(r=>[...r]):undefined;};
 const add=(id:string,direction:Direction,g:Grid,sockets?:Partial<Record<'weapon'|'shield'|'cast',PixelPoint>>)=>{frames.push({id,direction,anchor:{x:12,y:32},source:{grid:strings(g)},sockets});return id;};
 const clip=(direction:Direction,phase:Clip['phase'],family:Family|undefined,seq:[string,number][],loop=false)=>clips.push({id:direction+':'+phase+':'+(family??'reaction'),direction,phase,family,loop,frames:seq.map(([frame,ms])=>({frame,ms}))});
 for(const d of dirs){
  const sign=d==='left'?-1:1;
  for(const f of families){
   const ready=d+'_'+f+'_ready',stride=d+'_'+f+'_stride',src=read(ready);
   if(!src)continue;
   const id=(s:string)=>d+'_'+f+'_'+s;
   const hit1=add(id('flinch'),d,copy(src,(x,y)=>[x+(y<23?(d==='left'?2:d==='right'?-2:0):0),y+(y<23?1:0)]));
   const hit2=add(id('brace'),d,copy(src,(x,y)=>[x,y<23?y+2:y]));
   const evade1=add(id('evade_low'),d,copy(src,(x,y)=>[x+(y<22?sign:0),y<23?y+3:y]));
   const evade2=add(id('evade_step'),d,copy(read(stride)??src,(x,y)=>[x,y<23?y+2:y]));
   // Barreira mágica, não um escudo físico inventado. É desenhada somente quando há absorção efetiva.
   const guard=copy(src,(x,y)=>[x,y<23?y+1:y]);
   const gx=d==='left'?4:d==='right'?19:12,gy=d==='up'?10:19;
   for(let dy=-6;dy<=6;dy++)for(let dx=-3;dx<=3;dx++){
    const v=(dx/3)**2+(dy/6)**2;
    if(v>=.65&&v<=1.35)put(guard,gx+dx,gy+dy,dy<0?'D':'C');
   }
   const block=add(id('barrier'),d,guard);
   clip(d,'hit',f,[[hit1,45],[hit2,50],[ready,40]]);
   clip(d,'evade',f,[[evade1,75],[evade2,75]],true);
   clip(d,'guard',f,[[block,100],[hit2,65],[ready,55]]);
  }
  const neutral=read(d+'_spell_ready');
  if(!neutral)continue;
  const fall:string[]=[];
  // Quatro poses de queda discretas, comprimindo a silhueta até o chão; o pivot permanece igual.
  for(let i=0;i<4;i++){
   const lean=[.12,.24,.42,.60][i],compress=[.90,.72,.48,.24][i];
   const g=copy(neutral,(x,y)=>[12+(x-12)*(.92-i*.12)+(29-y)*lean*sign,29+(y-29)*compress]);
   fall.push(add(d+'_fall_'+i,d,g));
  }
  clip(d,'death',undefined,[[fall[0],75],[fall[1],95],[fall[2],110],[fall[3],140]]);
  clip(d,'revive',undefined,[[fall[3],80],[fall[2],90],[fall[1],100],[fall[0],130]]);
 }
 // O clip revive genérico é usado em vez dos antigos clips de uma pose por família.
 const replaced=new Set(clips.map(c=>c.direction+':'+c.phase+':'+(c.family??'*')));
 const kept=base.clips.filter(c=>!replaced.has(c.direction+':'+c.phase+':'+(c.family??'*'))&&!(c.phase==='revive'&&c.family));
 return {version:1,frames:[...base.frames,...frames],clips:[...kept,...clips]};
}
