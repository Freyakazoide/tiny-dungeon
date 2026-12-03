import {SPELLS} from '../../data/spells';
import type {SpellDef} from '../../core/types';
import {spellFx,type FxKind} from '../../systems/spellFx';

export type ArtFxFamily=FxKind|'arcane'|'healing'|'barrier'|'regeneration'|'buff';
export type ArtFxStage='release'|'impact'|'heal'|'guard'|'apply'|'persistent'|'projectile';
export type ArtFxAnchor='source'|'target'|'ground';
export interface SpellArtPlan {id:string;name:string;kind:SpellDef['kind'];target:SpellDef['target'];element?:SpellDef['element'];current:FxKind;family:ArtFxFamily;stages:ArtFxStage[];area:boolean;needsMetadata:boolean}
/** Catálogo de produção visual. Não muda o mapeamento de dano, nem cria projétil no motor. */
export function planSpellArt(s:SpellDef):SpellArtPlan{
 const current=spellFx(s);
 const family:ArtFxFamily=s.kind==='heal'?'healing':s.kind==='shield'?'barrier':s.kind==='regen'?'regeneration':s.kind==='buff'?'buff':!s.element&&(s.classId==='mage'||s.classId==='runemaster')?'arcane':current;
 const stages:ArtFxStage[]=s.kind==='damage'?['release','impact']:s.kind==='heal'?['release','heal']:['release','apply','persistent'];
 return {id:s.id,name:s.name,kind:s.kind,target:s.target,element:s.element,current,family,stages,area:s.target==='allEnemies'||s.target==='allAllies',needsMetadata:s.kind!=='damage'||s.target==='allEnemies'};
}
export const SPELL_ART_CATALOG=SPELLS.map(planSpellArt);
const byId=new Map(SPELL_ART_CATALOG.map(x=>[x.id,x]));
export const spellArtPlan=(id:string)=>byId.get(id);
export const FIRST_FX_ART=['fire','ice','energy','healing','barrier','slash','physical'] as const;
export const ART_FX_FAMILIES:readonly ArtFxFamily[]=['slash','arrow','fire','ice','energy','earth','poison','holy','death','physical','psychic','arcane','healing','barrier','regeneration','buff'];
export const ART_FX_STAGES:readonly ArtFxStage[]=['release','impact','heal','guard','apply','persistent','projectile'];
