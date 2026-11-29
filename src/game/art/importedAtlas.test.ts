import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {validateImportedManifest,pngDimensions,stableFrame,missingSwordClips,projectArtForFamily,PROJECT_ART} from './importedAtlas';
import {manifestTemplate} from '../../lab/importPanel';
import {samplePose,startAction} from '../presentation/animation/AnimationController';
import {buildSpriteAtlas,atlasMetadata} from './animationAtlas';
import {buildWarriorAtlas} from './warriorPrototype';
import {defaultLookFor} from './look';

describe('Importação de atlas PNG',()=>{
 it('aceita modelo, fixa célula/pivot e marca como autoral',()=>{const m=manifestTemplate(),a=validateImportedManifest(m);expect(a.frames).toHaveLength(12);expect(a.frames.every(f=>f.authored&&f.w===32&&f.h===48&&f.anchor.y===48)).toBe(true);expect(missingSwordClips(a)).toContain('down/cast');});
 it('rejeita retângulos sobrepostos, fora do PNG e pivots inconsistentes',()=>{
  const a=manifestTemplate();a.frames[1].x=0;expect(()=>validateImportedManifest(a)).toThrow(/sobrepostos/);
  const b=manifestTemplate();b.frames[0].anchor.y=40;expect(()=>validateImportedManifest(b)).toThrow(/pivot/);
  const c=manifestTemplate();c.frames[0].x=90;expect(()=>validateImportedManifest(c)).toThrow(/fora/);
 });
 it('rejeita direção, referência, duração e falta de clip',()=>{
  const a=manifestTemplate();a.clips[0].frames[0].frame='up_0';expect(()=>validateImportedManifest(a)).toThrow();
  const b=manifestTemplate();b.clips[0].frames[0].ms=0;expect(()=>validateImportedManifest(b)).toThrow();
  const c=manifestTemplate();c.clips=c.clips.filter(x=>x.id!=='left:idle:sword');expect(()=>validateImportedManifest(c)).toThrow(/Falta/);
 });
 it('lê cabeçalho PNG e limita dimensões antes de decodificar',()=>{
  const b=new Uint8Array(33);b.set([137,80,78,71,13,10,26,10]);const v=new DataView(b.buffer);v.setUint32(8,13);v.setUint32(12,0x49484452);v.setUint32(16,96);v.setUint32(20,192);
  expect(pngDimensions(b)).toEqual({width:96,height:192});v.setUint32(16,99999);expect(()=>pngDimensions(b)).toThrow();b[0]=0;expect(()=>pngDimensions(b)).toThrow();
 });
 it('magia, dano, recuperação e queda sem clip não trocam de resolução',()=>{
  const a=validateImportedManifest(manifestTemplate()),base={walking:false,walkPose:1 as const,dead:false};
  const cast=samplePose({...base,action:startAction(undefined,'release','spell',{x:1,y:0})});
  expect(cast.phase).toBe('cast');
  for(const phase of ['idle','walk','cast','attack','hit','guard','evade','recovery','windup','death','revive'] as const){
   const f=stableFrame(a,'right',{...cast,phase});expect(f?.w).toBe(32);expect(f?.h).toBe(48);expect(f?.direction).toBe('right');
  }
  const look=defaultLookFor(0),proto=buildWarriorAtlas({kind:'personagens',id:look.body,look});
  expect(stableFrame(proto,'right',cast)?.id).toContain('warrior_right_idle');
 });
});

it('aceita metadados exportados do atlas atual, incluindo clips genéricos',()=>{const look=defaultLookFor(0),a=buildSpriteAtlas({kind:'personagens',id:look.body,look});expect(validateImportedManifest(atlasMetadata(a)).frames).toHaveLength(a.frames.length);});

describe('Atlas do projeto por equipamento',()=>{
 it('seleção estável por arma equipada',()=>{
  expect(projectArtForFamily('sword')).toBe('guerreiro');expect(projectArtForFamily('bow')).toBe('arqueiro');expect(projectArtForFamily('staff')).toBe('mago');expect(projectArtForFamily('spell')).toBeUndefined();expect(projectArtForFamily('heavy')).toBeUndefined();
 });
 for(const id of ['arqueiro','mago'] as const){
  it(id+' — 20 poses, máscaras e manifesto correspondem; fallback no mesmo atlas',()=>{
   const dir=new URL('../../../public/arte-importada/'+id+'/',import.meta.url);
   const a=validateImportedManifest(JSON.parse(readFileSync(new URL('atlas.json',dir),'utf8')),PROJECT_ART[id].family);
   expect(a.frames).toHaveLength(20);
   expect(a.frames.every(f=>f.w===56&&f.h===48&&f.anchor.x===28&&f.anchor.y===46)).toBe(true);
   for(const file of ['atlas.png','atlas_mask.png'])expect(pngDimensions(readFileSync(new URL(file,dir)))).toEqual({width:a.width,height:a.height});
   const pose=samplePose({walking:false,walkPose:1,dead:false,action:startAction(undefined,'release','spell',{x:1,y:0})});
   expect(stableFrame(a,'right',pose,PROJECT_ART[id].family)?.id).toBe(id==='mago'?'right_release':'right_idle');
   expect(stableFrame(a,'left',{...pose,phase:'hit'},PROJECT_ART[id].family)?.id).toBe('left_idle');
  });
 }
});
