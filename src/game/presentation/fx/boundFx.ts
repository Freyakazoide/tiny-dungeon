import type {GameState} from '../../core/types';
import type {ArtFxFamily} from './spellArtCatalog';
import type {Point} from './FxTimeline';
export const BOUND_FX_LIMIT=32;
/** Vida útil exclusivamente derivada do estado da simulação. Não cria efeitos, dano ou projéteis. */
export interface BoundFx{key:string;family:ArtFxFamily;stage:'persistent'|'projectile';at:Point;angle:number;ms:number}
export function collectBoundFx(state:GameState,focus:(id:string)=>Point|undefined,cellPx:number):BoundFx[]{
 const run=state.run;if(!run)return [];
 const ms=Math.max(0,(run.clock??0)*1000),out:BoundFx[]=[];
 for(const s of run.shots??[])out.push({key:'shot:'+s.id,family:'arrow',stage:'projectile',at:{x:s.x*cellPx,y:s.y*cellPx},angle:Math.atan2(s.vy,s.vx),ms});
 const add=(id:string,family:ArtFxFamily,at:Point)=>out.push({key:id+':'+family,family,stage:'persistent',at,angle:0,ms});
 for(const id of state.team){const c=state.characters.find(x=>x.id===id),at=focus(id);if(!c||!at||c.hp<=0)continue;
  const active=c.effects.filter(e=>e.remaining>0);
  if(active.some(e=>e.type==='shield'&&e.value>0))add(id,'barrier',at);
  if(active.some(e=>e.type==='regen'))add(id,'regeneration',at);
  if(active.some(e=>e.type==='buffAttack'||e.type==='buffDefense'))add(id,'buff',at);
 }
 for(const m of state.monsters){if(!m.alive||m.hp<=0)continue;const at=focus(m.uid),s=m.statuses;if(!at||!s)continue;
  if(s.burn&&s.burn.remaining>0&&s.burn.stacks>0)add(m.uid,'fire',at);
  if(s.poison&&s.poison.remaining>0&&s.poison.stacks>0)add(m.uid,'poison',at);
  if((s.frozen??0)>0)add(m.uid,'ice',at);
  if((s.stunned??0)>0)add(m.uid,'energy',at);
  if((s.confused?.remaining??0)>0)add(m.uid,'psychic',at);
  if((s.bleed?.remaining??0)>0)add(m.uid,'physical',at);
 }
 return out;
}
