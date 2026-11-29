import type { Scene } from 'phaser';
import { buildSpriteAtlas, frameAtProgress, resolveClip, type Atlas, type AtlasFrame } from './animationAtlas';
import { rasterToCanvas, type SpriteSpec, type Direction } from './render';
import { lookKey } from './look';
import type { Pose } from '../presentation/animation/AnimationController';

const cache=new WeakMap<Scene['textures'],Map<string,Atlas>>();
export const atlasKey=(s:SpriteSpec)=>'td-atlas-'+s.kind+'-'+(s.look?lookKey(s.look):s.id);
export function releaseSpriteAtlas(scene:Scene,s:SpriteSpec){
 const key=atlasKey(s);cache.get(scene.textures)?.delete(key);if(scene.textures.exists(key))scene.textures.remove(key);
}
export function ensureSpriteAtlas(scene:Scene,s:SpriteSpec):Atlas|undefined{
 const key=atlasKey(s),entries=cache.get(scene.textures)??new Map<string,Atlas>();cache.set(scene.textures,entries);
 const old=entries.get(key);if(old&&scene.textures.exists(key))return old;
 try{
  const a=buildSpriteAtlas(s),texture=scene.textures.addCanvas(key,rasterToCanvas(a.raster));
  if(!texture)return;
  texture.setFilter(1);
  for(const f of a.frames)texture.add(f.id,0,f.x,f.y,f.w,f.h);
  entries.set(key,a);return a;
 }catch(e){console.warn('Atlas indisponível; usando CSV legado',key,e);return;}
}
/** A cada quadro, aplica o pivot autoral; sem mudar a posição do container. */
export function atlasFrame(scene:Scene,s:SpriteSpec,dir:Direction,pose:Pose):{key:string;frame:AtlasFrame}|undefined{
 const a=cache.get(scene.textures)?.get(atlasKey(s));
 if(!a||!scene.textures.exists(atlasKey(s)))return;
 const clip=resolveClip(a,dir,pose.phase,pose.family);if(!clip)return;
 const f=frameAtProgress(clip,pose.progress??(pose.pose===2?.5:0));
 const frame=a.frames.find(x=>x.id===f.frame);return frame?{key:atlasKey(s),frame}:undefined;
}
