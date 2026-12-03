import { describe,expect,it } from 'vitest';
import { clearEncounterHold,encounterSettling,holdAfterEncounter,marchFactor,POST_ENCOUNTER_HOLD } from './encounterFlow';
import type { RunState } from '../core/types';
describe('Fluxo de fim de encontro',()=>{
  const base={together:true,settling:false,nearThreat:false,cleanupNear:false,pulled:false,windups:false};
  it('bloqueia avanço com inimigo em limpeza próximo, permite aproximação de longe',()=>{
    expect(marchFactor({...base,nearThreat:true,cleanupNear:true})).toBe(0);
    expect(marchFactor({...base,nearThreat:true,cleanupNear:true,pulled:true})).toBe(0);
    expect(marchFactor(base)).toBe(1);
    expect(marchFactor({...base,pulled:true})).toBe(.3);
  });
  it('pausa após vitória e não carrega a pausa para outro andar',()=>{
    const run={seed:1,floor:0,clock:1} as RunState;
    holdAfterEncounter(run); expect(encounterSettling(run)).toBe(true);
    expect(marchFactor({...base,settling:true})).toBe(0);
    run.clock=1+POST_ENCOUNTER_HOLD; expect(encounterSettling(run)).toBe(false);
    holdAfterEncounter(run);run.floor=1;expect(encounterSettling(run)).toBe(false);
    holdAfterEncounter(run);clearEncounterHold(run);expect(encounterSettling(run)).toBe(false);
  });
});
