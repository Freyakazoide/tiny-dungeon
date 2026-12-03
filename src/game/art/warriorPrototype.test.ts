import {describe,it,expect} from 'vitest';
import {buildWarriorAtlas,warriorDefinition,warriorSupports,WARRIOR_PHASES} from './warriorPrototype';
import {buildSpriteAtlas,resolveClip,validateDefinition} from './animationAtlas';
import {defaultLookFor} from './look';
describe('Guerreiro 32×48',()=>{
 const look=defaultLookFor(0),spec={kind:'personagens' as const,id:look.body,look};
 it('quadros nativos, quatro direções, pivots, sockets e margens',()=>{
  const d=warriorDefinition(look);expect(d.frames).toHaveLength(148);expect(()=>validateDefinition(d,32,48)).not.toThrow();
  for(const f of d.frames){expect(f.anchor).toEqual({x:16,y:48});expect(f.sockets?.weapon).toBeDefined();if('grid'in f.source){expect(f.source.grid[0]).toBe('.'.repeat(32));expect(f.source.grid[47]).toBe('.'.repeat(32));expect(f.source.grid.every(r=>r[0]==='.'&&r[31]==='.')).toBe(true);}}
 });
 it('clipes distintos e fallback só quando não suportado',()=>{
  const a=buildWarriorAtlas(spec);for(const d of ['down','up','left','right'] as const)for(const phase of WARRIOR_PHASES){expect(resolveClip(a,d,phase,'sword')).toBeDefined();}
  expect(resolveClip(a,'down','walk','sword')?.frames).toHaveLength(6);expect(resolveClip(a,'down','idle','sword')?.frames).toHaveLength(4);
  expect(warriorSupports('attack','bow')).toBe(false);expect(warriorSupports('cast','spell')).toBe(false);
  expect(buildSpriteAtlas(spec).frames[0].w).toBe(24);expect(a.frames[0].w).toBe(32);
 });
 it('mudança de pose, direção e cor altera arte',()=>{
  const a=warriorDefinition(look),get=(id:string)=>a.frames.find(f=>f.id===id)?.source;
  expect(get('warrior_right_attack_0')).not.toEqual(get('warrior_right_attack_2'));
  expect(get('warrior_down_idle_0')).not.toEqual(get('warrior_up_idle_0'));
  const x=buildWarriorAtlas({...spec,look:{...look,armadura:'#ff0000'}}),y=buildWarriorAtlas({...spec,look:{...look,armadura:'#0000ff'}});
  expect(x.raster.data).not.toEqual(y.raster.data);
 });
});
