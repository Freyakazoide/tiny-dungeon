import {describe,it,expect} from 'vitest';
import {visualWeaponFamily,resolveHeroVisual} from './heroVisual';
import {defaultLookFor} from './look';
import {ITEMS} from '../data/items';
import {CLASS_ITEMS} from '../data/classItems';
describe('Seleção visual compartilhada',()=>{
 it('mapeia armas iniciais e portuguesas sem inventar família',()=>{
  expect(visualWeaponFamily('rusty_sword')).toBe('sword');expect(visualWeaponFamily('oak_bow')).toBe('bow');
  expect(visualWeaponFamily('apprentice_staff')).toBe('staff');expect(visualWeaponFamily('knuckle_wraps')).toBe('fist');
  expect(visualWeaponFamily('cacador.arco_de_caca')).toBe('bow');expect(visualWeaponFamily('mago.cajado_arcano')).toBe('staff');
  expect(visualWeaponFamily('ladino.adaga_de_aco')).toBe('dagger');expect(visualWeaponFamily('guerreiro.machado_de_batalha')).toBe('heavy');
  expect(visualWeaponFamily('artilheiro.rifle_de_batalha')).toBe('unsupported');expect(visualWeaponFamily(undefined)).toBe('unarmed');
 });
 it('nenhum ID desconhecido ou arma sem atlas vira espada automaticamente',()=>{
  const look=defaultLookFor(0);expect(resolveHeroVisual({look,equipment:{weapon:'knuckle_wraps'}}).reason).toBe('no-art');
  expect(resolveHeroVisual({look,equipment:{weapon:'oak_bow'}},false).reason).toBe('classic');
  expect(resolveHeroVisual({look,equipment:{weapon:'oak_bow'}}).id).toBe('arqueiro');
  expect(resolveHeroVisual({look,equipment:{weapon:'inventada'}}).id).toBeUndefined();
  for(const item of [...ITEMS,...CLASS_ITEMS].filter(i=>i.slot==='weapon'))expect(visualWeaponFamily(item.id)).not.toBe('unarmed');
 });
});
