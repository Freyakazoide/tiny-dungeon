import {describe,it,expect} from 'vitest';
import {coveredRetreat,type CoverInput} from './backlineCover';
import {dist} from './geom';
const base:CoverInput={at:{x:0,y:0},escape:{x:2,y:0},threats:[{x:-1,y:0}],guards:[{x:0,y:2}],allies:[{x:0,y:2}],dodge:1.8};
describe('Recuo protegido',()=>{
  it('solo não altera o recuo original',()=>expect(coveredRetreat({...base,guards:[]})).toEqual(base.escape));
  it('preserva destino anterior seguro para evitar troca de lado',()=>{
    const previous={x:1.8,y:.8};
    expect(coveredRetreat({...base,previous})).toEqual(previous);
  });
  it('rejeita destino anterior ameaçado, preserva distância e chão',()=>{
    const previous={x:2,y:0}, threats=[...base.threats,{x:2,y:0}];
    const p=coveredRetreat({...base,previous,threats,canOccupy:p=>p.y>=0});
    expect(p).not.toEqual(previous); expect(p.y).toBeGreaterThanOrEqual(0);
    expect(Math.min(...threats.map(t=>dist(t,p)))).toBeGreaterThan(1);
  });
});
