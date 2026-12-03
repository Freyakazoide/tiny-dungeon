import {describe,it,expect} from 'vitest';
import {samplePose,startAction,advanceAction} from './AnimationController';
const base={walking:true,walkPose:1 as const,dead:false};
describe('Reações da apresentação',()=>{
 it('esquiva exige estado real e deslocamento',()=>{
  expect(samplePose({...base,evading:true}).phase).toBe('evade');
  expect(samplePose({...base,evading:true,walking:false}).phase).toBe('idle');
  expect(samplePose(base).phase).toBe('walk');
 });
 it('barreira é distinta de dano e retorna ao estado de caminhada',()=>{
  const action=startAction(undefined,'guard','bow',{x:1,y:0});
  expect(samplePose({...base,action}).phase).toBe('guard');
  expect(samplePose({...base,action:advanceAction(action,220)}).phase).toBe('walk');
 });
 it('morte tem prioridade e aceita progresso explícito',()=>{
  const action=startAction(undefined,'release','sword',{x:1,y:0});
  expect(samplePose({...base,dead:true,fallProgress:.5,action})).toMatchObject({phase:'death',progress:.5});
 });
});
