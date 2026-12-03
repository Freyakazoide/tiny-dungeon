import type {Effect} from './FxTimeline';
import {fxClip,fxFrameAt,type FxArtAtlas,type FxArtManifest} from './fxArtAtlas';
export function effectClip(a:FxArtManifest,e:Pick<Effect,'type'|'kind'|'artFamily'|'artStage'>){
 const stage=e.artStage??(e.type==='revive'?'heal':e.type==='death'?undefined:e.type);
 if(!stage)return;
 const family=e.artFamily??(e.type==='guard'?'barrier':e.type==='heal'||e.type==='revive'?'healing':e.kind);
 return fxClip(a,family,stage);
}
export function effectVisual(a:FxArtAtlas,e:Effect){
 const clip=effectClip(a,e);if(!clip)return;
 const id=fxFrameAt(clip,e.age/e.duration),frame=a.frames.find(f=>f.id===id);if(!frame)return;
 const at=clip.anchor==='source'?(e.from??e.at):e.at;
 const rotation=clip.orient&&e.from?Math.atan2(e.at.y-e.from.y,e.at.x-e.from.x):0;
 return {clip,frame,at,rotation};
}
