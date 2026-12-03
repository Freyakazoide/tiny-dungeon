import type {Character} from '../core/types';
import {itemById} from '../data/items';
import {classItem} from '../data/classItems';
import {normalizeLook} from './look';
import {projectArtForFamily,type ProjectArtId} from './importedAtlas';
import type {Family} from '../presentation/animation/AnimationRegistry';
export type VisualCharacter=Pick<Character,'look'>&Partial<Pick<Character,'gear'|'equipment'>>;
export type VisualFamily=Family|'unsupported'|'unarmed';
/** IDs de catálogo: o sufixo após o ponto é o tipo de arma, não o nome da classe. */
export function visualWeaponFamily(id:string|undefined):VisualFamily{
 if(!id)return 'unarmed';
 const item=itemById(id),gear=classItem(id);
 if(item?.slot!=='weapon'&&gear?.slot!=='weapon')return 'unsupported';
 if(id==='gear_minas_esquecidas_melee')return 'heavy';
 const key=id.split('.').pop()??id;
 if(/(?:^|_)(arco|besta|bow|crossbow|ranged)(?:_|$)/.test(key))return 'bow';
 if(/(?:^|_)(cajado|varinha|bastao|staff|rod|wand)(?:_|$)/.test(key))return 'staff';
 if(/(?:^|_)(manopla|luvas|knuckles?|fist|gauntlet)(?:_|$)/.test(key))return 'fist';
 if(/(?:^|_)(adaga|punhal|dagger|knife|stiletto)(?:_|$)/.test(key))return 'dagger';
 if(/(?:^|_)(machado|martelo|montante|alabarda|lanca|maca|mangual|axe|hammer|maul|greatsword|mace)(?:_|$)/.test(key))return 'heavy';
 if(/(?:^|_)(espada|alfanje|lamina|sword|melee)(?:_|$)/.test(key))return 'sword';
 // Instrumentos, frascos e armas de fogo não são cajados ou arcos.
 return 'unsupported';
}
export function resolveHeroVisual(c:VisualCharacter,enabled=true):{weapon?:string;family:VisualFamily;id?:ProjectArtId;reason:'new'|'classic'|'no-art'|'unarmed'}{
 const weapon=c.gear?.weapon?.baseId??c.equipment?.weapon, family=visualWeaponFamily(weapon);
 const id=family==='unsupported'||family==='unarmed'||normalizeLook(c.look).body!=='squire'?undefined:projectArtForFamily(family);
 return {weapon,family,id:enabled?id:undefined,reason:!enabled?'classic':id?'new':family==='unarmed'?'unarmed':'no-art'};
}
