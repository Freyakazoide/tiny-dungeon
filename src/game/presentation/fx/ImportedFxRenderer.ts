import type {Scene,GameObjects} from 'phaser';
import {rasterToCanvas} from '../../art/render';
import {FX_ART_REGISTRY,fxClip,fxFrameAt,type FxArtAtlas} from './fxArtAtlas';
import {effectClip,effectVisual} from './fxArtSelection';
import {FX_LIMIT,type Effect} from './FxTimeline';
import {BOUND_FX_LIMIT,type BoundFx} from './boundFx';
const KEY='td-fx-imported-v1';
/** Pool limitado, sem tweens próprios: o relógio da timeline continua responsável por todas as poses. */
export class ImportedFxRenderer{
 private pool:GameObjects.Image[]=[];
 private bound:GameObjects.Image[]=[];
 private visibleBound=0;
 private visibleTransient=0;
 private atlas?:FxArtAtlas;
 private ready=false;
 constructor(private readonly scene:Scene){
  this.atlas=scene.registry.get(FX_ART_REGISTRY) as FxArtAtlas|undefined;
  if(!this.atlas)return;
  try{
   if(!scene.textures.exists(KEY)){const tex=scene.textures.addCanvas(KEY,rasterToCanvas(this.atlas.raster));if(!tex)return;tex.setFilter(1);for(const f of this.atlas.frames)tex.add(f.id,0,f.x,f.y,f.w,f.h);}
   this.ready=true;
  }catch(e){if(scene.textures.exists(KEY))scene.textures.remove(KEY);console.warn('FX PNG indisponível; efeitos clássicos',e);}
 }
 duration(e:Pick<Effect,'type'|'kind'|'artFamily'|'artStage'>){return this.ready&&this.atlas?effectClip(this.atlas,e)?.frames.reduce((n,f)=>n+f.ms,0):undefined;}
 clear(){for(const img of [...this.pool,...this.bound])img.setVisible(false);this.visibleBound=0;this.visibleTransient=0;}
 stats(){return {pngTransient:this.visibleTransient,pngBound:this.visibleBound};}
 /** Projéteis primeiro; estados persistentes só enquanto presentes no snapshot. */
 drawBound(items:readonly BoundFx[],reduced=false,enabled=true):Set<string>{
  const rendered=new Set<string>();let n=0;
  if(enabled&&this.ready&&this.atlas)for(const e of items){
   if(n>=BOUND_FX_LIMIT)break;
   const clip=fxClip(this.atlas,e.family,e.stage);if(!clip)continue;
   const duration=clip.frames.reduce((a,f)=>a+f.ms,0),id=fxFrameAt(clip,(e.ms%duration)/duration),frame=this.atlas.frames.find(f=>f.id===id);if(!frame)continue;
   let img=this.bound[n];if(!img){img=this.scene.add.image(0,0,KEY,id);this.bound.push(img);}
   img.setDepth(e.stage==='projectile'?40:12).setTexture(KEY,id).setOrigin(frame.pivot.x/frame.w,frame.pivot.y/frame.h).setPosition(e.at.x,e.at.y).setScale(clip.scale).setRotation(clip.orient?e.angle:0).setAlpha(e.stage==='projectile'?1:reduced?.32:.52).setVisible(true);
   rendered.add(e.key);n++;
  }
  for(let i=n;i<this.bound.length;i++)this.bound[i].setVisible(false);this.visibleBound=n;return rendered;
 }
 draw(effects:readonly Effect[],reduced=false,enabled=true):Effect[]{
  if(!enabled||!this.ready||!this.atlas){this.clear();return [...effects];}
  let n=0;const fallback:Effect[]=[];
  for(const e of effects){
   const v=effectVisual(this.atlas,e);if(!v){fallback.push(e);continue;}
   if(n>=FX_LIMIT)continue;
   const {frame,clip,at,rotation}=v;
   let img=this.pool[n];if(!img){img=this.scene.add.image(0,0,KEY,frame.id).setDepth(13);this.pool.push(img);}
   img.setTexture(KEY,frame.id).setOrigin(frame.pivot.x/frame.w,frame.pivot.y/frame.h).setPosition(at.x,at.y)
    .setScale(clip.scale*(reduced?.85:1)).setRotation(rotation).setAlpha((reduced?.58:1)*Math.min(1,Math.max(.12,(1-e.age/e.duration)*3))).setVisible(true);
   n++;
  }
  for(let i=n;i<this.pool.length;i++)this.pool[i].setVisible(false);
  this.visibleTransient=n;return fallback;
 }
}
