import {ATLAS_DIRECTIONS,resolveClip,frameAtProgress,type Atlas,type AtlasFrame,type Clip,type PixelPoint} from './animationAtlas';
import type {Direction,Raster} from './render';
import {validateColorMask,type ColorMask} from './colorMask';
import type {ActionPhase,Family} from '../presentation/animation/AnimationRegistry';
import type {Pose} from '../presentation/animation/AnimationController';

export const MAX_PNG_BYTES=8*1024*1024,MAX_JSON_BYTES=1024*1024,MAX_DIM=2048;
const PHASES:readonly ActionPhase[]=['idle','walk','windup','attack','cast','recovery','hit','guard','evade','revive','death'];
const FAMILIES:readonly Family[]=['sword','heavy','bow','staff','dagger','fist','spell','creature'];
const record=(v:unknown):v is Record<string,unknown>=>typeof v==='object'&&v!==null&&!Array.isArray(v);
const integer=(v:unknown,min:number,max:number):v is number=>typeof v==='number'&&Number.isInteger(v)&&v>=min&&v<=max;
const id=(v:unknown):v is string=>typeof v==='string'&&/^[a-zA-Z0-9_:-]{1,100}$/.test(v);
function requireThat(v:unknown,msg:string):asserts v{if(!v)throw Error(msg);}
function point(v:unknown,w:number,h:number):PixelPoint{
 requireThat(record(v)&&integer(v.x,0,w)&&integer(v.y,0,h),'Pivot/socket fora do quadro');
 return {x:v.x,y:v.y};
}
export interface ImportedManifest {version:1;width:number;height:number;frames:AtlasFrame[];clips:Clip[]}
/** PNG retangular não rotacionado, com célula e pivot constantes; aceita metadados exportados pelo estúdio. */
export function validateImportedManifest(raw:unknown,family:Family='sword'):ImportedManifest{
 requireThat(record(raw)&&raw.version===1&&integer(raw.width,1,MAX_DIM)&&integer(raw.height,1,MAX_DIM),'Manifesto v1: dimensões do PNG inválidas (máx. 2048)');
 const {width,height}=raw;
 requireThat(Array.isArray(raw.frames)&&raw.frames.length>0&&raw.frames.length<=768,'Manifesto: 1 a 768 quadros');
 requireThat(Array.isArray(raw.clips)&&raw.clips.length>0&&raw.clips.length<=512,'Manifesto: 1 a 512 clips');
 const frames:AtlasFrame[]=[],byId=new Map<string,AtlasFrame>();
 for(const f of raw.frames){
  requireThat(record(f)&&id(f.id)&&f.id!=='__BASE'&&!byId.has(f.id)&&ATLAS_DIRECTIONS.includes(f.direction as Direction),'Quadro duplicado, sem nome ou direção inválida');
  requireThat(integer(f.x,0,width-1)&&integer(f.y,0,height-1)&&integer(f.w,1,128)&&integer(f.h,1,128)&&f.x+f.w<=width&&f.y+f.h<=height,'Quadro fora do PNG: '+f.id);
  const anchor=point(f.anchor,f.w,f.h);
  const first=frames[0];
  requireThat(!first||(first.w===f.w&&first.h===f.h&&first.anchor.x===anchor.x&&first.anchor.y===anchor.y),'Todos os quadros precisam ter a mesma célula e pivot');
  const {x,y,w,h}=f;
  requireThat(!frames.some(q=>x<q.x+q.w&&x+w>q.x&&y<q.y+q.h&&y+h>q.y),'Retângulos sobrepostos: '+f.id);
  const sockets:AtlasFrame['sockets']={};
  if(f.sockets!==undefined){
   requireThat(record(f.sockets),'Sockets inválidos: '+f.id);
   for(const [name,p] of Object.entries(f.sockets)){requireThat(name==='weapon'||name==='shield'||name==='cast','Socket desconhecido');sockets[name]=point(p,f.w,f.h);}
  }
  const out:AtlasFrame={authored:true,id:f.id,direction:f.direction as Direction,x:f.x,y:f.y,w:f.w,h:f.h,anchor,sockets};
  frames.push(out);byId.set(out.id,out);
 }
 const clips:Clip[]=[],keys=new Set<string>(),names=new Set<string>();
 for(const c of raw.clips){
  requireThat(record(c)&&typeof c.id==='string'&&/^[a-zA-Z0-9_:*\-]{1,100}$/.test(c.id)&&!names.has(c.id)&&ATLAS_DIRECTIONS.includes(c.direction as Direction)&&PHASES.includes(c.phase as ActionPhase)&&typeof c.loop==='boolean','Clip inválido');
  requireThat(c.family===undefined||FAMILIES.includes(c.family as Family),'Família desconhecida: '+c.id);
  requireThat(Array.isArray(c.frames)&&c.frames.length>0&&c.frames.length<=64,'Clip sem quadros: '+c.id);
  const key=String(c.direction)+':'+String(c.phase)+':'+(c.family??'*');requireThat(!keys.has(key),'Clip duplicado: '+key);
  const sequence:Clip['frames']=[];
  for(const f of c.frames){
   requireThat(record(f)&&id(f.frame)&&byId.get(f.frame)?.direction===c.direction&&integer(f.ms,1,10000),'Referência, direção ou duração inválida: '+c.id);
   requireThat(f.event===undefined||f.event==='release'||f.event==='impact'||f.event==='footstep','Marcador inválido: '+c.id);
   sequence.push({frame:f.frame,ms:f.ms,event:f.event as Clip['frames'][number]['event']});
  }
  clips.push({id:c.id,direction:c.direction as Direction,phase:c.phase as ActionPhase,family:c.family as Family|undefined,loop:c.loop,frames:sequence});keys.add(key);names.add(c.id);
 }
 // Um conjunto completo de direções evita espelhamento acidental e troca de personagem.
 for(const d of ATLAS_DIRECTIONS)for(const p of ['idle','walk'] as const)requireThat(resolveClip({clips},d,p,family),'Falta '+d+' / '+p+' ('+family+' ou genérico)');
 return {version:1,width,height,frames,clips};
}
export function pngDimensions(bytes:Uint8Array){
 requireThat(bytes.length>=33&&[137,80,78,71,13,10,26,10].every((x,i)=>bytes[i]===x),'Arquivo não é PNG');
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 requireThat(v.getUint32(8)===13&&v.getUint32(12)===0x49484452,'Cabeçalho PNG inválido');
 const width=v.getUint32(16),height=v.getUint32(20);
 requireThat(integer(width,1,MAX_DIM)&&integer(height,1,MAX_DIM),'PNG excede 2048×2048');
 return {width,height};
}
export interface PersonalizedAtlas extends Atlas {colorMask?:ColorMask}
function declaresMask(raw:unknown):boolean{
 if(!record(raw)||raw.customization===undefined)return false;
 const c=raw.customization;
 requireThat(record(c)&&c.version===1&&c.mask==='atlas_mask.png','Personalização inválida: use version 1 e atlas_mask.png');
 return true;
}
async function decodeMask(png:Blob,width:number,height:number):Promise<Raster>{
 requireThat(png.size>0&&png.size<=MAX_PNG_BYTES,'Máscara PNG vazia ou maior que 8 MiB');
 const size=pngDimensions(new Uint8Array(await png.slice(0,33).arrayBuffer()));
 requireThat(size.width===width&&size.height===height,'Máscara deve ter as dimensões do atlas');
 const img=await createImageBitmap(png,{colorSpaceConversion:'none',premultiplyAlpha:'none'});
 try{
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});requireThat(ctx,'Canvas indisponível');
  ctx.imageSmoothingEnabled=false;ctx.drawImage(img,0,0);
  return {width,height,data:ctx.getImageData(0,0,width,height).data};
 }finally{img.close();}
}
export async function importAtlas(png:Blob,json:Blob,maskPng?:Blob,family:Family='sword'):Promise<PersonalizedAtlas>{
 requireThat(png.size>0&&png.size<=MAX_PNG_BYTES,'PNG excede 8 MiB ou está vazio');
 requireThat(json.size>0&&json.size<=MAX_JSON_BYTES,'JSON excede 1 MiB ou está vazio');
 const raw:unknown=JSON.parse(await json.text());
 const m=validateImportedManifest(raw,family);
 requireThat(!declaresMask(raw)||maskPng,'Manifesto exige a máscara atlas_mask.png');
 const size=pngDimensions(new Uint8Array(await png.slice(0,33).arrayBuffer()));
 requireThat(size.width===m.width&&size.height===m.height,'Dimensões do PNG e manifesto não coincidem');
 const img=await createImageBitmap(png);
 try{
  requireThat(img.width===m.width&&img.height===m.height,'Decodificação PNG incompatível');
  const canvas=document.createElement('canvas');canvas.width=m.width;canvas.height=m.height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});requireThat(ctx,'Canvas indisponível');
  ctx.imageSmoothingEnabled=false;ctx.drawImage(img,0,0);
  const data=ctx.getImageData(0,0,m.width,m.height).data;
  for(const f of m.frames){
   let visible=false,transparent=false;
   for(let y=f.y;y<f.y+f.h;y++)for(let x=f.x;x<f.x+f.w;x++){const a=data[(y*m.width+x)*4+3];if(a)visible=true;else transparent=true;}
   requireThat(visible&&transparent,'Quadro vazio ou sem transparência: '+f.id);
  }
  const raster={width:m.width,height:m.height,data};
  const colorMask=maskPng?validateColorMask(raster,await decodeMask(maskPng,m.width,m.height)):undefined;
  return {...m,raster,colorMask};
 }finally{img.close();}
}
/** Nunca alterna de atlas quando um estado não existe. Repouso da mesma direção é fallback visual explícito. */
export function stableFrame(a:Pick<Atlas,'frames'|'clips'>,dir:Direction,pose:Pose,family:Family='sword'):AtlasFrame|undefined{
 const clip=resolveClip(a,dir,pose.phase,pose.family??family)??resolveClip(a,dir,'idle',family);
 if(!clip)return;
 const f=frameAtProgress(clip,clip.phase===pose.phase?(pose.progress??(pose.pose===2?.5:0)):0);
 return a.frames.find(x=>x.id===f.frame);
}
export const PROJECT_ART={
 guerreiro:{label:'Guerreiro · espada',family:'sword'},
 arqueiro:{label:'Arqueiro · arco',family:'bow'},
 mago:{label:'Mago · cajado',family:'staff'},
 esqueleto:{label:'Monstro · Esqueleto',family:'creature'},
 ghoul:{label:'Monstro · Ghoul',family:'creature'},
 rei_dos_ossos:{label:'Chefe · Rei dos Ossos',family:'creature'}
} as const;
export type ProjectArtId=keyof typeof PROJECT_ART;
export const PROJECT_ART_IDS=Object.keys(PROJECT_ART) as ProjectArtId[];
export function projectArtForFamily(family:Family|undefined):ProjectArtId|undefined{
 return family==='creature'?undefined:PROJECT_ART_IDS.find(id=>PROJECT_ART[id].family===family);
}
export const MONSTER_PROJECT_ART={skeleton:'esqueleto',ghoul:'ghoul',bone_king:'rei_dos_ossos'} as const;
export const MONSTER_ART_IDS=Object.values(MONSTER_PROJECT_ART);
export const HERO_ART_IDS=['guerreiro','arqueiro','mago'] as const;
export const HERO_ART_REGISTRY='td-hero-atlases';
export const MONSTER_ART_REGISTRY='td-monster-atlases';
export function projectArtForMonster(defId:string):ProjectArtId|undefined{
 return Object.prototype.hasOwnProperty.call(MONSTER_PROJECT_ART,defId)?MONSTER_PROJECT_ART[defId as keyof typeof MONSTER_PROJECT_ART]:undefined;
}
export function projectArtId(value:string|null):ProjectArtId{
 return PROJECT_ART_IDS.find(id=>id===value)??'guerreiro';
}
export function missingProjectClips(a:Pick<Atlas,'clips'>,family:Family):string[]{
 return ATLAS_DIRECTIONS.flatMap(d=>PHASES.filter(p=>!resolveClip(a,d,p,p==='cast'?'spell':family)).map(p=>d+'/'+p));
}
export const missingSwordClips=(a:Pick<Atlas,'clips'>)=>missingProjectClips(a,'sword');
export async function loadProjectAtlas(id:ProjectArtId='guerreiro'):Promise<PersonalizedAtlas>{
 const path=import.meta.env.BASE_URL+'arte-importada/'+id+'/';
 const [p,j]=await Promise.all([fetch(path+'atlas.png'),fetch(path+'atlas.json')]);
 requireThat(p.ok&&j.ok,'Atlas do projeto ausente: '+id);
 const json=await j.blob();requireThat(json.size<=MAX_JSON_BYTES,'JSON excede 1 MiB');
 const raw:unknown=JSON.parse(await json.text());
 let mask:Blob|undefined;
 if(declaresMask(raw)){const response=await fetch(path+'atlas_mask.png');requireThat(response.ok,'atlas_mask.png não encontrado');mask=await response.blob();}
 return importAtlas(await p.blob(),json,mask,PROJECT_ART[id].family);
}

/** Limites dos pixels opacos em relação ao pivot: ignora margens transparentes do atlas. */
export interface ImportedBounds {left:number;right:number;top:number;bottom:number}
const boundsCache=new WeakMap<Atlas,Map<string,ImportedBounds>>();
export function importedFrameBounds(a:Atlas,f:AtlasFrame):ImportedBounds{
 let map=boundsCache.get(a);if(!map){map=new Map();boundsCache.set(a,map);}
 const old=map.get(f.id);if(old)return old;
 let l=f.w,t=f.h,r=0,b=0;
 for(let y=0;y<f.h;y++)for(let x=0;x<f.w;x++)if(a.raster.data[((f.y+y)*a.width+f.x+x)*4+3]){l=Math.min(l,x);r=Math.max(r,x+1);t=Math.min(t,y);b=Math.max(b,y+1);}
 const result={left:l-f.anchor.x,right:r-f.anchor.x,top:t-f.anchor.y,bottom:b-f.anchor.y};map.set(f.id,result);return result;
}
export function importedStandingHeight(a:Atlas):number{
 const idle=a.clips.filter(c=>c.phase==='idle').flatMap(c=>c.frames.map(f=>f.frame));
 return Math.max(1,...a.frames.filter(f=>idle.includes(f.id)).map(f=>-importedFrameBounds(a,f).top));
}

/** Compartilhado entre Phaser e retratos React; falhas não ficam permanentemente em cache. */
const projectAtlasCache=new Map<ProjectArtId,Promise<PersonalizedAtlas>>();
export function cachedProjectAtlas(id:ProjectArtId):Promise<PersonalizedAtlas>{
 let request=projectAtlasCache.get(id);if(!request){request=loadProjectAtlas(id).catch(e=>{projectAtlasCache.delete(id);throw e;});projectAtlasCache.set(id,request);}return request;
}
