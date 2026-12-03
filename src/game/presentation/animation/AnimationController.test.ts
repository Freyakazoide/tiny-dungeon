import {describe,it,expect} from 'vitest';
import {familyFor,PROFILES} from './AnimationRegistry';
import {startAction,advanceAction,samplePose,directionTo} from './AnimationController';
const input={walking:false,walkPose:1 as const,dead:false};
describe('Animação de combate - contratos visuais',()=>{
 it('distingue armas e magia por metadados do ataque',()=>{
  expect(familyFor({weaponId:'rusty_sword'})).toBe('sword');
  expect(familyFor({weaponId:'oak_bow',shot:true})).toBe('bow');
  expect(familyFor({weaponId:'apprentice_staff'})).toBe('staff');
  expect(familyFor({weaponId:'knuckle_wraps'})).toBe('fist');
  expect(familyFor({weaponId:'war_hammer'})).toBe('heavy');
  expect(familyFor({weaponId:'dagger'})).toBe('dagger');
  expect(familyFor({animation:'spell',weaponId:'rusty_sword',fx:'fire'})).toBe('spell');
 });
 it('golpe instantâneo começa na execução e retorna à pose neutra',()=>{
  let a=startAction(undefined,'release','sword',{x:1,y:0});
  expect(samplePose({...input,action:a}).phase).toBe('attack');
  a=advanceAction(a,PROFILES.sword.releaseMs)!;
  expect(samplePose({...input,action:a}).phase).toBe('recovery');
  const end=samplePose({...input,action:advanceAction(a,1000)});
  expect(end.phase).toBe('idle');expect(end.offset).toEqual({x:0,y:0});
 });
 it('preparação existe somente com windup real e morte tem prioridade',()=>{
  const windup={progress:.9,family:'heavy' as const,direction:{x:1,y:0}};
  expect(samplePose({...input,windup}).phase).toBe('windup');
  expect(samplePose({...input,windup,dead:true}).phase).toBe('death');
 });
 it('arco e magia não deslizam na direção do alvo',()=>{
  for(const f of ['bow','spell'] as const){
   const p=samplePose({...input,action:startAction(undefined,'release',f,{x:1,y:0})});
   expect(p.offset.x).toBe(0);expect(Math.abs(p.offset.y)).toBeLessThanOrEqual(2);
  }
 });
 it('repetição imediata não empilha e dano interrompe execução',()=>{
  const a=startAction(undefined,'release','sword',{x:1,y:0});
  expect(startAction(a,'release','sword',{x:1,y:0})).toBe(a);
  const b=startAction(a,'hit','creature',{x:1,y:0});
  expect(samplePose({...input,action:b}).phase).toBe('hit');
  expect(samplePose({...input,action:b}).flash).toBe(true);
 });
 it('tempo zero congela e vetor diagonal normaliza',()=>{
  const d=directionTo({x:0,y:0},{x:1,y:1});
  expect(Math.hypot(d.x,d.y)).toBeCloseTo(1);
  const a=startAction(undefined,'release','heavy',d);
  expect(advanceAction(a,0)).toEqual(a);
  expect(Math.hypot(...Object.values(samplePose({...input,action:a}).offset))).toBeLessThanOrEqual(6.0001);
 });
});
