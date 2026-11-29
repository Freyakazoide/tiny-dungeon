import {PROFILES,type Family,type ActionPhase} from './AnimationRegistry';
import type {Point} from '../actors/visualMotion';
export type Action={kind:'release'|'hit'|'guard'|'revive';family:Family;direction:Point;elapsed:number;duration:number};
export interface Pose {phase:ActionPhase;family?:Family;pose:1|2;offset:Point;rotation:number;scaleX:number;scaleY:number;flash:boolean;progress?:number}
const neutral=(phase:ActionPhase='idle',pose:1|2=1):Pose=>({phase,pose,offset:{x:0,y:0},rotation:0,scaleX:1,scaleY:1,flash:false});
export function directionTo(a:Point,b?:Point):Point {
 const dx=(b?.x??a.x)-a.x,dy=(b?.y??a.y)-a.y,d=Math.hypot(dx,dy);
 return d>.001?{x:dx/d,y:dy/d}:{x:0,y:0};
}
/** O evento já aconteceu na simulação. O release começa imediatamente; não inventa preparação antes de dano instantâneo. */
export function startAction(old:Action|undefined,kind:Action['kind'],family:Family,direction:Point):Action {
 if(old&&old.elapsed<old.duration&&old.kind===kind&&old.elapsed<50)return old;
 const p=PROFILES[family];
 return {kind,family,direction,elapsed:0,duration:kind==='hit'?135:kind==='guard'?220:kind==='revive'?400:p.releaseMs+p.recoverMs};
}
export function advanceAction(a:Action|undefined,delta:number):Action|undefined{
 if(!a)return;
 const elapsed=a.elapsed+Math.max(0,delta);
 return elapsed>=a.duration?undefined:{...a,elapsed};
}
export function samplePose(i:{action?:Action;windup?:{progress:number;family:Family;direction:Point};walking:boolean;walkPose:1|2;dead:boolean;evading?:boolean;fallProgress?:number}):Pose{
 if(i.dead)return {...neutral('death'),progress:i.fallProgress??1};
 const a=i.action;
 if(i.windup&&(!a||a.kind==='hit')){
  const p=PROFILES[i.windup.family],t=Math.max(0,Math.min(1,i.windup.progress)),d=i.windup.direction;
  return {...neutral('windup',2),family:i.windup.family,progress:t,offset:{x:-d.x*Math.min(3,p.reachPx*.5)*t,y:-d.y*Math.min(3,p.reachPx*.5)*t},rotation:-d.x*p.lean*.65*t,scaleY:1-.035*t};
 }
 if(!a)return neutral(i.evading&&i.walking?'evade':i.walking?'walk':'idle',i.walkPose);
 const t=Math.max(0,Math.min(1,a.elapsed/a.duration)),d=a.direction;
 if(a.kind==='hit'){
  const k=Math.sin(Math.PI*t);
  return {...neutral('hit',1),progress:t,offset:{x:-d.x*3*k,y:-d.y*3*k},rotation:-d.x*.045*k,flash:t<.36};
 }
 if(a.kind==='guard')return {...neutral('guard'),progress:t,flash:false};
 if(a.kind==='revive')return {...neutral('revive',1),progress:t,scaleY:.92+.08*t,flash:t<.2};
 const p=PROFILES[a.family],release=a.elapsed<p.releaseMs;
 const k=release?1-.22*(a.elapsed/p.releaseMs):.78*Math.pow(1-(a.elapsed-p.releaseMs)/p.recoverMs,2);
 const phase=release?(a.family==='spell'?'cast':'attack'):'recovery';
 return {...neutral(phase,release?2:1),family:a.family,progress:release?a.elapsed/p.releaseMs:(a.elapsed-p.releaseMs)/p.recoverMs,offset:{x:d.x*p.reachPx*k,y:d.y*p.reachPx*k-p.lift*k},rotation:d.x*p.lean*k,scaleX:1+(a.family==='bow'?.035:.015)*k,scaleY:1-(a.family==='heavy'?.045:.02)*k};
}
