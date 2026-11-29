import { dist, distToSegment, type Pt } from './geom';

/** Recuo da retaguarda: procura um lugar seguro perto de um protetor, sem criar barreira física fictícia. */
export interface CoverInput {
  at: Pt; escape: Pt; threats: readonly Pt[]; guards: readonly Pt[]; allies: readonly Pt[];
  dodge: number; canOccupy?: (p:Pt)=>boolean; previous?: Pt;
}
export function coveredRetreat(i: CoverInput): Pt {
  if (!i.guards.length || !i.threats.length) return i.escape;
  const safe = (p:Pt) => Math.min(...i.threats.map(t=>dist(p,t)));
  const guardDist = (p:Pt) => Math.min(...i.guards.map(g=>dist(p,g)));
  const free = (p:Pt) => (!i.canOccupy || i.canOccupy(p)) && i.allies.every(a=>dist(p,a)>=.78);
  const starts = safe(i.at);
  const valid = (p:Pt) => free(p) && safe(p) >= Math.min(i.dodge+.35,starts+.25) &&
    i.threats.every(t=>distToSegment(t,i.at,p)>=Math.min(dist(t,i.at),.70)-.001);
  // Não trocar de lado no meio de um recuo seguro; ameaça nova invalida o destino.
  if(i.previous && dist(i.at,i.previous)>.30 && valid(i.previous)) return i.previous;
  const len=Math.max(.5,dist(i.at,i.escape)), angle=Math.atan2(i.escape.y-i.at.y,i.escape.x-i.at.x);
  const candidates=[i.escape];
  for(const da of [0,.45,-.45,.9,-.9,1.35,-1.35,1.8,-1.8]) {
    candidates.push({x:i.at.x+Math.cos(angle+da)*len,y:i.at.y+Math.sin(angle+da)*len});
  }
  // Segurança primeiro; entre saídas seguras, prefere uma distância útil para a linha de frente ajudar.
  const score=(p:Pt)=>Math.min(safe(p),i.dodge+1.0)*2 - Math.max(0,guardDist(p)-2.2)*.8 - Math.abs(guardDist(p)-1.8)*.18;
  const best=candidates.filter(valid).sort((a,b)=>score(b)-score(a))[0];
  return best??i.escape;
}
