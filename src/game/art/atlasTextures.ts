import type { Scene } from 'phaser';
import { stableFrame,type PersonalizedAtlas } from './importedAtlas';
import {maskLookKey,recolorRaster} from './colorMask';
import { buildWarriorAtlas } from './warriorPrototype';
import { buildSpriteAtlas, frameAtProgress, resolveClip, type Atlas, type AtlasFrame } from './animationAtlas';
import { rasterToCanvas, type SpriteSpec, type Direction } from './render';
import { lookKey,type Look } from './look';
import type { Family } from '../presentation/animation/AnimationRegistry';
import type { Pose } from '../presentation/animation/AnimationController';

const cache=new WeakMap<Scene['textures'],Map<string,Atlas>>();
export const atlasKey=(s:SpriteSpec,prototype=false)=>'td-atlas-'+s.kind+'-'+(s.look?lookKey(s.look):s.id)+(prototype?'-warrior32':'');
export function releaseSpriteAtlas(scene:Scene,s:SpriteSpec){
 for(const prototype of [false,true]){const key=atlasKey(s,prototype);cache.get(scene.textures)?.delete(key);if(scene.textures.exists(key))scene.textures.remove(key);}
}
export function ensureSpriteAtlas(scene:Scene,s:SpriteSpec,prototype=false):Atlas|undefined{
 const key=atlasKey(s,prototype),entries=cache.get(scene.textures)??new Map<string,Atlas>();cache.set(scene.textures,entries);
 const old=entries.get(key);if(old&&scene.textures.exists(key))return old;
 try{
  const a=prototype?buildWarriorAtlas(s):buildSpriteAtlas(s),texture=scene.textures.addCanvas(key,rasterToCanvas(a.raster));
  if(!texture)return;
  texture.setFilter(1);
  for(const f of a.frames)texture.add(f.id,0,f.x,f.y,f.w,f.h);
  entries.set(key,a);return a;
 }catch(e){if(scene.textures.exists(key))scene.textures.remove(key);entries.delete(key);console.warn('Atlas indisponível; usando CSV legado',key,e);return;}
}
/** A cada quadro, aplica o pivot autoral; sem mudar a posição do container. */
export function atlasFrame(scene:Scene,s:SpriteSpec,dir:Direction,pose:Pose,prototype=false):{key:string;frame:AtlasFrame}|undefined{
 const key=atlasKey(s,prototype),a=cache.get(scene.textures)?.get(key);
 if(!a||!scene.textures.exists(key))return;
 if(prototype){const frame=stableFrame(a,dir,pose);return frame?{key,frame}:undefined;}
 const clip=resolveClip(a,dir,pose.phase,pose.family);if(!clip)return;
 const f=frameAtProgress(clip,pose.progress??(pose.pose===2?.5:0));
 const frame=a.frames.find(x=>x.id===f.frame);return frame?{key,frame}:undefined;
}

/** Um atlas importado por instância do laboratório. A textura nunca é descartada com atores em uso. */
const importedIds=new WeakMap<Atlas,number>();let nextImportedId=0;
const importedKeys=new WeakMap<Scene['textures'],Map<string,number>>();
const MAX_UNUSED_IMPORTED=4;
export function pruneImportedTextures(scene:Scene,active:ReadonlySet<string>){
 const keys=importedKeys.get(scene.textures);if(!keys)return;
 const stale=[...keys].filter(([k])=>!active.has(k)).sort((a,b)=>b[1]-a[1]);
 for(const [key] of stale.slice(MAX_UNUSED_IMPORTED)){if(scene.textures.exists(key))scene.textures.remove(key);keys.delete(key);}
}
export function importedAtlasFrame(scene:Scene,a:PersonalizedAtlas,dir:Direction,pose:Pose,look?:Look,family:Family='sword'):{key:string;frame:AtlasFrame}|undefined{
 let id=importedIds.get(a);if(id===undefined){id=++nextImportedId;importedIds.set(a,id);}
 const key='td-imported-hero-'+id+'-'+maskLookKey(a.colorMask,look);
 if(!scene.textures.exists(key)){
  try{const raster=a.colorMask&&look?recolorRaster(a.raster,a.colorMask,look):a.raster;const t=scene.textures.addCanvas(key,rasterToCanvas(raster));if(!t)return;t.setFilter(1);for(const f of a.frames)t.add(f.id,0,f.x,f.y,f.w,f.h);}
  catch(e){if(scene.textures.exists(key))scene.textures.remove(key);console.warn('PNG importado indisponível',e);return;}
 }
 const keys=importedKeys.get(scene.textures)??new Map<string,number>();importedKeys.set(scene.textures,keys);keys.set(key,scene.time.now);
 const frame=stableFrame(a,dir,pose,family);return frame?{key,frame}:undefined;
}
