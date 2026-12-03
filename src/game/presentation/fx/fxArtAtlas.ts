import {MAX_DIM,MAX_PNG_BYTES,MAX_JSON_BYTES,pngDimensions} from '../../art/importedAtlas';
import type {Raster} from '../../art/render';
import {ART_FX_FAMILIES,ART_FX_STAGES,type ArtFxFamily,type ArtFxStage,type ArtFxAnchor} from './spellArtCatalog';
export interface FxArtFrame {id:string;x:number;y:number;w:number;h:number;pivot:{x:number;y:number}}
export interface FxArtClip {id:string;family:ArtFxFamily;stage:ArtFxStage;anchor:ArtFxAnchor;scale:number;orient:boolean;frames:{frame:string;ms:number}[]}
export interface FxArtManifest {version:1;width:number;height:number;frames:FxArtFrame[];clips:FxArtClip[]}
export interface FxArtAtlas extends FxArtManifest {raster:Raster}
const obj=(x:unknown):x is Record<string,unknown>=>typeof x==='object'&&x!==null&&!Array.isArray(x);
const int=(x:unknown,a:number,b:number):x is number=>typeof x==='number'&&Number.isInteger(x)&&x>=a&&x<=b;
const validId=(x:unknown):x is string=>typeof x==='string'&&/^[a-z0-9_:-]{1,80}$/.test(x)&&x!=='__BASE';
function check(v:unknown,message:string):asserts v{if(!v)throw Error(message);}
export function validateFxArt(raw:unknown):FxArtManifest{
 check(obj(raw)&&raw.version===1&&int(raw.width,1,MAX_DIM)&&int(raw.height,1,MAX_DIM),'FX: manifesto ou dimensões inválidas');
 const {width,height}=raw;
 check(Array.isArray(raw.frames)&&raw.frames.length>0&&raw.frames.length<=512,'FX: 1 a 512 quadros');
 check(Array.isArray(raw.clips)&&raw.clips.length>0&&raw.clips.length<=128,'FX: 1 a 128 clips');
 const frames:FxArtFrame[]=[],byId=new Set<string>();
 for(const f of raw.frames){
  check(obj(f)&&validId(f.id)&&!byId.has(f.id)&&int(f.x,0,width-1)&&int(f.y,0,height-1)&&int(f.w,1,256)&&int(f.h,1,256)&&f.x+f.w<=width&&f.y+f.h<=height,'FX: quadro inválido ou duplicado');
  const {x,y,w,h,id}=f;
  check(obj(f.pivot)&&int(f.pivot.x,0,w)&&int(f.pivot.y,0,h),'FX: pivot inválido');
  check(!frames.some(q=>x<q.x+q.w&&x+w>q.x&&y<q.y+q.h&&y+h>q.y),'FX: retângulos sobrepostos');
  frames.push({id,x,y,w,h,pivot:{x:f.pivot.x,y:f.pivot.y}});byId.add(id);
 }
 const clips:FxArtClip[]=[],ids=new Set<string>(),keys=new Set<string>();
 for(const c of raw.clips){
  check(obj(c)&&validId(c.id)&&!ids.has(c.id)&&ART_FX_FAMILIES.includes(c.family as ArtFxFamily)&&ART_FX_STAGES.includes(c.stage as ArtFxStage),'FX: clip/família/fase inválidos');
  check(c.anchor==='source'||c.anchor==='target'||c.anchor==='ground','FX: âncora inválida');
  check(typeof c.orient==='boolean'&&typeof c.scale==='number'&&Number.isFinite(c.scale)&&c.scale>=.25&&c.scale<=4,'FX: escala/orientação inválidas');
  const key=String(c.family)+':'+String(c.stage);check(!keys.has(key),'FX: família/fase duplicada');
  check(Array.isArray(c.frames)&&c.frames.length>0&&c.frames.length<=32,'FX: sequência inválida');
  const sequence:FxArtClip['frames']=[];
  for(const f of c.frames){check(obj(f)&&validId(f.frame)&&byId.has(f.frame)&&int(f.ms,16,2000),'FX: referência/duração inválida');sequence.push({frame:f.frame,ms:f.ms});}
  check(sequence.reduce((n,f)=>n+f.ms,0)<=10000,'FX: duração excede 10 s');
  clips.push({id:c.id,family:c.family as ArtFxFamily,stage:c.stage as ArtFxStage,anchor:c.anchor,scale:c.scale,orient:c.orient,frames:sequence});ids.add(c.id);keys.add(key);
 }
 return {version:1,width,height,frames,clips};
}
export const fxClip=(a:FxArtManifest,family:ArtFxFamily,stage:ArtFxStage)=>a.clips.find(c=>c.family===family&&c.stage===stage);
export function fxFrameAt(c:FxArtClip,progress:number){
 const duration=c.frames.reduce((n,f)=>n+f.ms,0);let time=Math.max(0,Math.min(1,Number.isFinite(progress)?progress:0))*duration;
 for(const f of c.frames){if(time<f.ms)return f.frame;time-=f.ms;}return c.frames[c.frames.length-1].frame;
}
export async function importFxAtlas(png:Blob,json:Blob):Promise<FxArtAtlas>{
 check(png.size>0&&png.size<=MAX_PNG_BYTES&&json.size>0&&json.size<=MAX_JSON_BYTES,'FX: arquivo vazio ou excede limite');
 const m=validateFxArt(JSON.parse(await json.text())),d=pngDimensions(new Uint8Array(await png.slice(0,33).arrayBuffer()));
 check(d.width===m.width&&d.height===m.height,'FX: PNG e manifesto divergem');
 const img=await createImageBitmap(png);
 try{check(img.width===m.width&&img.height===m.height,'FX: decodificação divergente');
 const canvas=document.createElement('canvas');canvas.width=m.width;canvas.height=m.height;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});check(ctx,'FX: Canvas indisponível');ctx.imageSmoothingEnabled=false;ctx.drawImage(img,0,0);
 const data=ctx.getImageData(0,0,m.width,m.height).data;
 for(const f of m.frames){let visible=false,transparent=false;for(let y=f.y;y<f.y+f.h;y++)for(let x=f.x;x<f.x+f.w;x++){const a=data[(y*m.width+x)*4+3];if(a>0)visible=true;else transparent=true;}check(visible&&transparent,'FX: quadro vazio ou sem fundo transparente: '+f.id);}
 return {...m,raster:{width:m.width,height:m.height,data}};
 }finally{img.close();}
}

export const FX_ART_REGISTRY='td-fx-atlas-v1';
/** Combina lotes estáticos sem reamostrar pixels ou alterar pivots. */
export function mergeFxAtlases(first:FxArtAtlas,second:FxArtAtlas):FxArtAtlas{
 const width=Math.max(first.width,second.width),height=first.height+second.height;
 const manifest=validateFxArt({version:1,width,height,frames:[...first.frames,...second.frames.map(f=>({...f,y:f.y+first.height}))],clips:[...first.clips,...second.clips]});
 const data=new Uint8ClampedArray(width*height*4);
 for(const [a,offset] of [[first,0],[second,first.height]] as const)for(let y=0;y<a.height;y++)data.set(a.raster.data.subarray(y*a.width*4,(y+1)*a.width*4),(offset+y)*width*4);
 return {...manifest,raster:{width,height,data}};
}
export async function loadProjectFxAtlas():Promise<FxArtAtlas>{
 const root=import.meta.env.BASE_URL+'arte-importada/fx/';
 const load=async(name:string)=>{const [p,j]=await Promise.all([fetch(root+name+'.png'),fetch(root+name+'.json')]);check(p.ok&&j.ok,'Atlas FX indisponível: '+name);return importFxAtlas(await p.blob(),await j.blob());};
 const [first,second]=await Promise.allSettled([load('atlas'),load('atlas-2')]);
 if(first.status==='fulfilled'&&second.status==='fulfilled'){try{return mergeFxAtlases(first.value,second.value);}catch(e){console.warn('FX lote 2 incompatível; mantendo lote 1',e);return first.value;}}
 if(first.status==='fulfilled'){console.warn('FX lote 2 indisponível');return first.value;}
 if(second.status==='fulfilled'){console.warn('FX lote 1 indisponível');return second.value;}
 throw first.reason;
}
