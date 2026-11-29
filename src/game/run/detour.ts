import {dist,type Pt,type Body} from './geom';
import {canTravel} from './collision';
import type {RunPlan} from './plan';

/** Desvio curto, temporário e determinístico. Não muda o destino tático nem aumenta velocidade. */
export interface Detour { pt:Pt; goal:Pt; until:number }
export const DETOUR_SECONDS=.9;
export function findDetour(plan:RunPlan,body:Body,goal:Pt,others:readonly Body[],allowed:(p:Pt)=>boolean,avoid?:Pt):Pt|undefined {
  const from=body.pt,d=dist(from,goal);
  if(d<.5)return;
  const angle=Math.atan2(goal.y-from.y,goal.x-from.x);
  let best:Pt|undefined,score=-Infinity;
  for(const length of [1.25,.8,.45])for(const turn of [Math.PI/4,-Math.PI/4,Math.PI/2,-Math.PI/2,Math.PI*3/4,-Math.PI*3/4,Math.PI]){
    const p={x:from.x+Math.cos(angle+turn)*length,y:from.y+Math.sin(angle+turn)*length};
    if(avoid&&dist(p,avoid)<.35||!allowed(p)||!canTravel(plan,body,p,others))continue;
    // Progresso em direção ao objetivo; quando necessário, admite sair de lado ou voltar um pouco.
    const value=(d-dist(p,goal))*1.6+length*.25-Math.abs(turn)*.12;
    if(value>score+1e-9){score=value;best=p;}
  }
  return best;
}
export function detourValid(d:Detour,at:Pt,goal:Pt,clock:number,allowed:(p:Pt)=>boolean):boolean {
  return clock<d.until&&dist(at,d.pt)>.18&&dist(d.goal,goal)<1.2&&allowed(d.pt);
}
