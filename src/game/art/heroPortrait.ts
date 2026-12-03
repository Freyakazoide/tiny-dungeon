import {cachedProjectAtlas,type PersonalizedAtlas,type ProjectArtId} from './importedAtlas';
import {resolveClip,frameAtProgress} from './animationAtlas';
import {lookKey,type Look} from './look';
import {recolorRaster} from './colorMask';
import {rasterToCanvas,type Direction} from './render';
import {resolveHeroVisual,type VisualCharacter} from './heroVisual';

export type PortraitCharacter=VisualCharacter;
export const portraitArt=(character:PortraitCharacter)=>resolveHeroVisual(character).id;
export interface Portrait {src:string;width:number;height:number}
const cache=new Map<string,Portrait>();
/** Recorte transparente do repouso frontal. O raster original nunca é modificado. */
export function portraitPixels(a:PersonalizedAtlas,look:Look,dir:Direction='down',pose:1|2=1,full=false){
 const clip=resolveClip(a,dir,'idle')??a.clips.find(c=>c.direction===dir&&c.phase==='idle');
 const frame=a.frames.find(f=>f.id===(clip?frameAtProgress(clip,pose===2?.5:0).frame:undefined));if(!frame)throw Error('Retrato sem repouso frontal');
 const raster=a.colorMask?recolorRaster(a.raster,a.colorMask,look):a.raster;
 let left=frame.w,top=frame.h,right=0,bottom=0;
 for(let y=0;y<frame.h;y++)for(let x=0;x<frame.w;x++)if(raster.data[((frame.y+y)*raster.width+frame.x+x)*4+3]){left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x+1);bottom=Math.max(bottom,y+1);}
 if(right<=left||bottom<=top)throw Error('Retrato vazio');
 if(full){left=0;top=0;right=frame.w;bottom=frame.h;}
 const width=right-left,height=bottom-top,data=new Uint8ClampedArray(width*height*4);
 for(let y=0;y<height;y++){const start=((frame.y+top+y)*raster.width+frame.x+left)*4;data.set(raster.data.subarray(start,start+width*4),y*width*4);}
 return {width,height,data};
}
export async function heroPortrait(id:ProjectArtId,look:Look,dir:Direction='down',pose:1|2=1,full=false):Promise<Portrait>{
 const key=id+':'+lookKey(look)+':'+dir+':'+pose+':'+full,old=cache.get(key);if(old){cache.delete(key);cache.set(key,old);return old;}
 const a=await cachedProjectAtlas(id),r=portraitPixels(a,look,dir,pose,full),result={src:rasterToCanvas(r).toDataURL('image/png'),width:r.width,height:r.height};
 cache.set(key,result);while(cache.size>64){const first=cache.keys().next().value;if(first===undefined)break;cache.delete(first);}
 return result;
}
