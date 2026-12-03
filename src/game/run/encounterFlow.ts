import type { RunState } from '../core/types';

/** Pausa curta de apresentação/tática em segundos simulados, sem alterar cooldowns/dano. Não entra no save. */
export const POST_ENCOUNTER_HOLD = .35;
const holds = new WeakMap<RunState,{ seed:number; floor:number; until:number }>();
export function holdAfterEncounter(run:RunState) {
  holds.set(run,{seed:run.seed,floor:run.floor??0,until:(run.clock??0)+POST_ENCOUNTER_HOLD});
}
export function clearEncounterHold(run:RunState) { holds.delete(run); }
export function encounterSettling(run:RunState) {
  const h=holds.get(run);
  return !!h && h.seed===run.seed && h.floor===(run.floor??0) && (run.clock??0)<h.until-1e-9;
}

/** Aproximação de inimigos distantes continua permitida; limpeza próxima não autoriza marchar. */
export function marchFactor(i:{ together:boolean; settling:boolean; nearThreat:boolean; cleanupNear:boolean; pulled:boolean; windups:boolean }) {
  if(!i.together || i.settling || i.cleanupNear || i.windups) return 0;
  if(i.pulled) return .3;
  return i.nearThreat ? 0 : 1;
}
