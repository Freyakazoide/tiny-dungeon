import {resolveOption,type Look,type LookRegion} from './look';
import {hexToRgb,type Raster,type Rgb} from './render';
/** Máscara sem antialias: R identifica região, G o tom, B=0, A=255. A=0 deixa pixel intacto. */
export const MASK_REGIONS=['pele','cabelo','armadura','capa'] as const;
export const MASK_IDS=[1,2,3,4] as const;
export const MASK_TONES=[0,85,170,255] as const;
export interface ColorMask {width:number;height:number;indices:Uint32Array;codes:Uint8Array;regions:LookRegion[]}
export function validateColorMask(base:Raster,mask:Raster):ColorMask{
 if(base.width!==mask.width||base.height!==mask.height||base.data.length!==mask.data.length||base.data.length!==base.width*base.height*4)throw Error('Máscara deve ter exatamente as dimensões do atlas');
 const indices:number[]=[],codes:number[]=[],seen=new Set<LookRegion>();
 for(let i=0;i<mask.data.length;i+=4){
  const [r,g,b,a]=mask.data.subarray(i,i+4);
  if(a===0)continue;
  const region=MASK_IDS.indexOf(r as 1|2|3|4),tone=MASK_TONES.indexOf(g as 0|85|170|255);
  if(a!==255||region<0||tone<0||b!==0)throw Error('Pixel de máscara inválido em '+(i/4%base.width)+','+Math.floor(i/4/base.width));
  if(base.data[i+3]!==255)throw Error('Máscara sobre pixel não opaco do atlas');
  indices.push(i);codes.push(region*4+tone);seen.add(MASK_REGIONS[region]);
 }
 if(!indices.length)throw Error('Máscara vazia');
 return {width:base.width,height:base.height,indices:Uint32Array.from(indices),codes:Uint8Array.from(codes),regions:[...seen]};
}
/** Quatro tons ordenados; a cor escolhida é o meio-tom claro (170). Contorno/metal fora da máscara não mudam. */
export function colorRamp(hex:string):Rgb[]{
 const rgb=hexToRgb(hex);
 return [.48,.74,1,1.24].map((f,i)=>rgb.map(c=>Math.round(i===3?c+(255-c)*.24:c*f)) as Rgb);
}
export function maskLookKey(mask:ColorMask|undefined,look?:Look):string{
 return mask&&look?mask.regions.map(r=>r+':'+look[r]).join('|'):'original';
}
export function recolorRaster(base:Raster,mask:ColorMask,look:Look):Raster{
 if(base.width!==mask.width||base.height!==mask.height)throw Error('Máscara incompatível');
 const ramps=MASK_REGIONS.map(r=>r==='capa'&&look.capa==='nenhuma'?undefined:resolveOption(r,look[r])?.cor).map(hex=>hex?colorRamp(hex):undefined);
 const data=new Uint8ClampedArray(base.data);
 for(let n=0;n<mask.indices.length;n++){
  const i=mask.indices[n],code=mask.codes[n],rgb=ramps[code>>2]?.[code%4];if(!rgb)continue;
  data[i]=rgb[0];data[i+1]=rgb[1];data[i+2]=rgb[2];
 }
 return {...base,data};
}
