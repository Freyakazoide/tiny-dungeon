import type { Point } from './visualMotion';

/** Filtro exclusivamente visual. Não modifica os snapshots, colisões, alcance ou relógio do motor. */
export interface FootTrack { position:Point; target:Point }
export const MAX_FOLLOW_LAG_PX=18;
export const SNAP_DISTANCE_PX=128;
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
export const trackFeet=(target:Point):FootTrack=>({position:{...target},target:{...target}});
/** Reaparecimento, teleporte, troca de mapa e grandes saltos não são animados. */
export function retargetFeet(track:FootTrack|undefined,target:Point,snap=false):FootTrack {
  if(!track||snap||distance(track.target,target)>SNAP_DISTANCE_PX)return trackFeet(target);
  if(track.target.x===target.x&&track.target.y===target.y)return track;
  return {...track,target:{...target}};
}
/** Aproximação exponencial sem extrapolação; erro limitado para não separar a arte da hitbox. */
export function followFeet(track:FootTrack,simMs:number,snap=false):FootTrack {
  const d=distance(track.position,track.target);
  if(snap||d<.20||d>SNAP_DISTANCE_PX)return trackFeet(track.target);
  if(simMs<=0)return track;
  const remaining=Math.min(MAX_FOLLOW_LAG_PX,d*Math.exp(-Math.min(100,simMs)/28));
  if(remaining<.20)return trackFeet(track.target);
  const k=remaining/d;
  return {...track,position:{x:track.target.x+(track.position.x-track.target.x)*k,y:track.target.y+(track.position.y-track.target.y)*k}};
}
export const footLag=(track:FootTrack)=>distance(track.position,track.target);

export interface Gait { phase:number; walking:boolean; pose:1|2 }
export const stillGait=():Gait=>({phase:0,walking:false,pose:1});
/** Cadência de passos proporcional à velocidade visual, limitada à arte atual de duas poses. */
export function stepGait(old:Gait,travelPx:number,simMs:number,settled=false):Gait {
  if(settled||simMs<=0)return stillGait();
  const speed=travelPx*1000/simMs;
  if(speed<(old.walking?5:12))return stillGait();
  const fps=Math.max(4,Math.min(10,speed/24));
  const phase=((old.walking?old.phase:0)+fps*simMs/1000)%2;
  return {phase,walking:true,pose:phase>=1?2:1};
}
