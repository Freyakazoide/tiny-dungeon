import { redesignHero } from './heroArt';
import { addReactionFrames } from './reactionFrames';
import { ART, type Grid } from './data';
import { frameRaster, outline, rasterize, toPixels, applyLook, mirror, type Raster, type Direction, type SpriteSpec } from './render';
import { styleGrid, type FrameDir } from './styles';
import { type ActionPhase, type Family } from '../presentation/animation/AnimationRegistry';

export const ATLAS_DIRECTIONS:readonly Direction[]=['down','up','left','right'];
export type SocketName='weapon'|'shield'|'cast';
export interface PixelPoint { x:number;y:number }
export interface FrameSource {
 id:string;direction:Direction;anchor:PixelPoint;sockets?:Partial<Record<SocketName,PixelPoint>>;
 source:{legacy:1|2}|{grid:string[]};
}
export interface ClipFrame { frame:string;ms:number;event?:'release'|'impact'|'footstep' }
export interface Clip { id:string;direction:Direction;phase:ActionPhase;family?:Family;loop:boolean;frames:ClipFrame[] }
export interface AtlasDefinition { version:1;frames:FrameSource[];clips:Clip[] }
export interface AtlasFrame { authored:boolean;id:string;direction:Direction;x:number;y:number;w:number;h:number;anchor:PixelPoint;sockets?:Partial<Record<SocketName,PixelPoint>> }
export interface Atlas { version:1;width:number;height:number;frames:AtlasFrame[];clips:Clip[];raster:Raster }
const phases:readonly ActionPhase[]=['idle','walk','windup','attack','cast','recovery','hit','guard','evade','revive','death'];
const families:readonly Family[]=['sword','heavy','bow','staff','dagger','fist','spell','creature'];
const validPoint=(p:PixelPoint|undefined,w:number,h:number)=>!!p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=w&&p.y>=0&&p.y<=h;
const clipKey=(d:Direction,p:ActionPhase,f?:Family)=>d+':'+p+':'+(f??'*');
/** Todos os quadros mantêm o tamanho da célula original; pivot e sockets são em pixels de arte. */
export function legacyDefinition(w:number,h:number):AtlasDefinition {
 const frames:FrameSource[]=[],clips:Clip[]=[];
 for(const direction of ATLAS_DIRECTIONS){
  for(const legacy of [1,2] as const)frames.push({id:direction+'_'+legacy,direction,anchor:{x:w/2,y:h},source:{legacy}});
  for(const phase of phases){
   const sequence: [1|2,number][] = phase==='walk'?[[1,125],[2,125]]:phase==='windup'||phase==='attack'||phase==='cast'?[[2,100]]:[[1,100]];
   clips.push({id:clipKey(direction,phase),direction,phase,loop:phase==='idle'||phase==='walk',frames:sequence.map(([p,ms])=>({frame:direction+'_'+p,ms}))});
  }
 }
 return {version:1,frames,clips};
}
/** Manifesto opcional substitui apenas clips declarados. Quadros e clips antigos continuam disponíveis. */
export function mergeDefinition(base:AtlasDefinition,extra:AtlasDefinition):AtlasDefinition{
 if(extra.version!==1||!Array.isArray(extra.frames)||!Array.isArray(extra.clips))throw Error('Manifesto de animação inválido');
 const unique=(items:string[])=>new Set(items).size===items.length;
 if(!unique(extra.frames.map(f=>f.id))||!unique(extra.clips.map(c=>clipKey(c.direction,c.phase,c.family))))throw Error('Quadro ou clip duplicado');
 const frames=new Map(base.frames.map(f=>[f.id,f])),clips=new Map(base.clips.map(c=>[clipKey(c.direction,c.phase,c.family),c]));
 for(const f of extra.frames)frames.set(f.id,f);
 for(const c of extra.clips)clips.set(clipKey(c.direction,c.phase,c.family),c);
 return {version:1,frames:[...frames.values()],clips:[...clips.values()]};
}
export function validateDefinition(d:AtlasDefinition,w:number,h:number){
 if(d.version!==1||!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>128||h>128||d.frames.length>768||d.clips.length>512)throw Error('Dimensões/versão do atlas inválidas');
 const frames=new Map<string,FrameSource>();
 for(const f of d.frames){
  if(!f.id||frames.has(f.id)||!ATLAS_DIRECTIONS.includes(f.direction)||!validPoint(f.anchor,w,h))throw Error('Quadro inválido: '+f.id);
  for(const [name,p] of Object.entries(f.sockets??{}))if(!['weapon','shield','cast'].includes(name)||!validPoint(p,w,h))throw Error('Socket inválido: '+f.id);
  if('legacy'in f.source){if(f.source.legacy!==1&&f.source.legacy!==2)throw Error('Pose CSV inválida');}
  else if(!Array.isArray(f.source.grid)||f.source.grid.length!==h||f.source.grid.some(row=>typeof row!=='string'||[...row].length!==w||[...row].some(k=>!Object.prototype.hasOwnProperty.call(ART.palette,k))))throw Error('Grade/paleta inválida: '+f.id);
  frames.set(f.id,f);
 }
 const keys=new Set<string>(),ids=new Set<string>();
 for(const c of d.clips){
  const key=clipKey(c.direction,c.phase,c.family);
  if(!c.id||ids.has(c.id)||keys.has(key)||!ATLAS_DIRECTIONS.includes(c.direction)||!phases.includes(c.phase)||c.family&&!families.includes(c.family)||typeof c.loop!=='boolean'||!c.frames.length||c.frames.length>64)throw Error('Clip inválido: '+c.id);
  ids.add(c.id);keys.add(key);
  for(const f of c.frames)if(frames.get(f.frame)?.direction!==c.direction||!Number.isFinite(f.ms)||f.ms<1||f.ms>10000||f.event&&!['release','impact','footstep'].includes(f.event))throw Error('Quadro do clip inválido: '+c.id);
 }
}
const authored=import.meta.glob('/arte/animacoes/**/*.json',{eager:true,import:'default'}) as Record<string,unknown>;
export function definitionFor(spec:SpriteSpec,w:number,h:number,classic=false):AtlasDefinition {
 const legacy=legacyDefinition(w,h),custom=authored['/arte/animacoes/'+spec.kind+'/'+spec.id+'.json'];
 if(!custom)return legacy;
 const merged=mergeDefinition(legacy,custom as AtlasDefinition);
 return spec.kind==='personagens'&&spec.id==='squire'?addReactionFrames(classic?merged:redesignHero(merged)):merged;
}
export function rasterFor(spec:SpriteSpec,f:FrameSource):Raster {
 if('legacy'in f.source)return frameRaster(spec.kind,spec.id,f.direction,f.source.legacy,spec.look);
 let grid:Grid=f.source.grid.map(row=>[...row]);
 // Mesmas regiões de cores e composição de penteado/capa da arte existente; left autoral já desenhado.
 if(spec.kind==='personagens'&&spec.look)grid=f.direction==='left'?mirror(styleGrid(mirror(grid),'right',spec.look)):styleGrid(grid,f.direction as FrameDir,spec.look);
 const palette=spec.kind==='personagens'&&spec.look?applyLook(ART.palette,spec.look):ART.palette;
 return rasterize(outline(toPixels(grid,palette)));
}
export function packAtlas(d:AtlasDefinition,w:number,h:number,read:(f:FrameSource)=>Raster):Atlas {
 validateDefinition(d,w,h);
 const columns=Math.min(16,Math.max(1,d.frames.length)),width=columns*(w+2),height=Math.max(1,Math.ceil(d.frames.length/columns))*(h+2),data=new Uint8ClampedArray(width*height*4);
 const frames=d.frames.map((f,i):AtlasFrame=>{
  const x=i%columns*(w+2)+1,y=Math.floor(i/columns)*(h+2)+1,r=read(f);
  if(r.width!==w||r.height!==h||r.data.length!==w*h*4)throw Error('Raster fora das dimensões: '+f.id);
  for(let j=0;j<h;j++)data.set(r.data.subarray(j*w*4,(j+1)*w*4),((y+j)*width+x)*4);
  return {authored:'grid'in f.source,id:f.id,direction:f.direction,x,y,w,h,anchor:{...f.anchor},sockets:f.sockets};
 });
 return {version:1,width,height,frames,clips:d.clips,raster:{width,height,data}};
}
export function buildSpriteAtlas(spec:SpriteSpec,classic=false):Atlas {
 const meta=ART.meta.find(m=>m.id===spec.id&&m.tipo===(spec.kind==='personagens'?'personagem':'monstro'));
 if(!meta)throw Error('Sprite sem metadados: '+spec.id);
 return packAtlas(definitionFor(spec,meta.largura,meta.altura,classic),meta.largura,meta.altura,f=>rasterFor(spec,f));
}
export const atlasMetadata=(a:Atlas)=>({version:a.version,width:a.width,height:a.height,frames:a.frames,clips:a.clips});
export function resolveClip(a:Pick<Atlas,'clips'>,direction:Direction,phase:ActionPhase,family?:Family):Clip|undefined {
 return a.clips.find(c=>c.direction===direction&&c.phase===phase&&c.family===family)??a.clips.find(c=>c.direction===direction&&c.phase===phase&&!c.family);
}
export const clipDuration=(c:Clip)=>c.frames.reduce((n,f)=>n+f.ms,0);
export function frameAt(c:Clip,ms:number):ClipFrame {
 const total=clipDuration(c);
 let t=c.loop?Math.max(0,ms)%total:Math.min(Math.max(0,ms),total);
 for(const f of c.frames){if(t<f.ms)return f;t-=f.ms;}
 return c.frames[c.frames.length-1];
}
/** Progresso normalizado da fase do controlador; marcadores são metadados, nunca comandos de dano. */
export function frameAtProgress(c:Clip,p:number):ClipFrame {
 const t=Math.max(0,Math.min(1,p))*clipDuration(c);
 return frameAt(c,Math.min(t,clipDuration(c)-.0001));
}
