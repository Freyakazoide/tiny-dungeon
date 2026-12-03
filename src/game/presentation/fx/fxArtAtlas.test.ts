import {describe,it,expect} from 'vitest';
import {SPELLS} from '../../data/spells';
import {spellFx} from '../../systems/spellFx';
import {SPELL_ART_CATALOG,spellArtPlan} from './spellArtCatalog';
import {validateFxArt,fxClip,fxFrameAt} from './fxArtAtlas';
const fixture=()=>({version:1,width:64,height:32,frames:[{id:'a',x:0,y:0,w:32,h:32,pivot:{x:16,y:16}},{id:'b',x:32,y:0,w:32,h:32,pivot:{x:16,y:16}}],clips:[{id:'fire_impact',family:'fire',stage:'impact',anchor:'target',scale:2,orient:false,frames:[{frame:'a',ms:100},{frame:'b',ms:200}]}]});
describe('Catálogo de produção FX 2.0',()=>{
 it('cobre todas as habilidades sem mudar o efeito atual ou inventar projétil',()=>{
  expect(SPELL_ART_CATALOG.length).toBe(SPELLS.length);
  for(const s of SPELLS){const p=spellArtPlan(s.id)!;expect(p.current).toBe(spellFx(s));expect(p.target).toBe(s.target);expect(p.stages).not.toContain('projectile');}
  expect(spellArtPlan('basic_fire')?.family).toBe('fire');expect(spellArtPlan('mage_barrier')?.family).toBe('barrier');expect(spellArtPlan('mage_arc')?.family).toBe('arcane');
 });
 it('aceita efeito sem direções, amostra clipe por duração e sinaliza ausência',()=>{
  const a=validateFxArt(fixture()),c=fxClip(a,'fire','impact')!;
  expect(fxFrameAt(c,0)).toBe('a');expect(fxFrameAt(c,.5)).toBe('b');expect(fxFrameAt(c,1)).toBe('b');expect(fxClip(a,'ice','impact')).toBeUndefined();
 });
 it('rejeita sobreposição, referências ausentes, pivot inválido e escala perigosa',()=>{
  const a=fixture();a.frames[1].x=16;expect(()=>validateFxArt(a)).toThrow();
  const b=fixture();b.clips[0].frames[0].frame='x';expect(()=>validateFxArt(b)).toThrow();
  const c=fixture();c.frames[0].pivot.x=99;expect(()=>validateFxArt(c)).toThrow();
  const d=fixture();d.clips[0].scale=99;expect(()=>validateFxArt(d)).toThrow();
 });
});
