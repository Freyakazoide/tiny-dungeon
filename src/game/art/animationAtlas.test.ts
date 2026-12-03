import {describe,it,expect} from 'vitest';
import {legacyDefinition,mergeDefinition,packAtlas,validateDefinition,resolveClip,frameAt,frameAtProgress,buildSpriteAtlas,atlasMetadata,type AtlasDefinition} from './animationAtlas';
import {defaultLookFor} from './look';
import {frameRaster} from './render';
describe('Atlas de animação',()=>{
 it('empacota as oito poses CSV sem mudar pixels, com padding transparente',()=>{
  const look=defaultLookFor(0),a=buildSpriteAtlas({kind:'personagens',id:look.body,look});
  expect(a.frames.filter(f=>!f.authored)).toHaveLength(8);
  const f=a.frames.find(f=>f.id==='right_1')!,r=frameRaster('personagens',look.body,'right',1,look);
  for(let y=0;y<f.h;y++)expect(a.raster.data.slice(((f.y+y)*a.width+f.x)*4,((f.y+y)*a.width+f.x+f.w)*4)).toEqual(r.data.slice(y*r.width*4,(y+1)*r.width*4));
  expect(a.raster.data[((f.y-1)*a.width+f.x)*4+3]).toBe(0);
  expect(f.anchor).toEqual({x:f.w/2,y:f.h});
 });
 it('preserva personalização e separa metadados do raster',()=>{
  const l=defaultLookFor(0),a=buildSpriteAtlas({kind:'personagens',id:l.body,look:{...l,armadura:'#ff0000'}}),b=buildSpriteAtlas({kind:'personagens',id:l.body,look:{...l,armadura:'#0000ff'}});
  expect(a.raster.data).not.toEqual(b.raster.data);expect(atlasMetadata(a)).not.toHaveProperty('raster');
 });
 it('seleciona por duração, loop e fim não repetido',()=>{
  const c=resolveClip(legacyDefinition(24,32),'down','walk')!;
  expect(frameAt(c,0).frame).toBe('down_1');expect(frameAt(c,125).frame).toBe('down_2');expect(frameAt(c,250).frame).toBe('down_1');
  expect(frameAt({...c,loop:false},500).frame).toBe('down_2');expect(frameAtProgress(c,1).frame).toBe('down_2');
 });
 it('clip específico sobrepõe fallback sem apagar os demais',()=>{
  const base=legacyDefinition(24,32),extra:AtlasDefinition={version:1,frames:[],clips:[{id:'sword',direction:'down',phase:'attack',family:'sword',loop:false,frames:[{frame:'down_1',ms:20,event:'release'},{frame:'down_2',ms:80}]}]};
  const a=mergeDefinition(base,extra);
  expect(resolveClip(a,'down','attack','sword')?.id).toBe('sword');expect(resolveClip(a,'down','attack','bow')?.id).toBe('down:attack:*');expect(resolveClip(a,'left','walk')).toBeDefined();
 });
 it('recusa âncora, duração, direção e raster incompatíveis',()=>{
  const d=legacyDefinition(24,32);d.frames[0].anchor.y=33;expect(()=>validateDefinition(d,24,32)).toThrow();
  d.frames[0].anchor.y=32;d.clips[0].frames[0].ms=0;expect(()=>validateDefinition(d,24,32)).toThrow();
  d.clips[0].frames[0].ms=100;d.clips[0].frames[0].frame='up_1';expect(()=>validateDefinition(d,24,32)).toThrow();
  expect(()=>packAtlas(legacyDefinition(24,32),24,32,()=>({width:1,height:1,data:new Uint8ClampedArray(4)}))).toThrow();
 });
 it('quadros autorais aceitam sockets e grades e rejeitam chaves inválidas',()=>{
  const d=legacyDefinition(24,32);d.frames[0].source={grid:Array.from({length:32},()=>'.'.repeat(24))};d.frames[0].sockets={weapon:{x:12,y:18}};
  expect(()=>validateDefinition(d,24,32)).not.toThrow();d.frames[0].source={grid:Array.from({length:32},()=>'?'.repeat(24))};expect(()=>validateDefinition(d,24,32)).toThrow();
 });
});

import {familyFor} from '../presentation/animation/AnimationRegistry';
describe('Quadros autorais Squire por arma',()=>{
 const look=defaultLookFor(0),spec={kind:'personagens' as const,id:look.body,look};
 it('556 quadros incluindo oito legados, quatro direções e sete famílias',()=>{
  const a=buildSpriteAtlas(spec);
  expect(a.frames).toHaveLength(556);expect(a.frames.filter(f=>f.authored)).toHaveLength(548);
  for(const f of a.frames.filter(f=>f.authored)){expect(f.anchor).toEqual({x:12,y:32});if(/_(ready|stride|prep1|prep2|release|follow|recover)$/.test(f.id))expect(f.sockets?.weapon).toBeDefined();}
  for(const d of ['down','up','left','right'] as const)for(const family of ['sword','heavy','bow','staff','dagger','fist','spell'] as const){
   for(const phase of ['windup',family==='spell'?'cast':'attack','recovery','idle','walk'] as const){
    const c=resolveClip(a,d,phase,family);expect(c?.family).toBe(family);expect(c?.frames.every(f=>a.frames.find(x=>x.id===f.frame)?.authored)).toBe(true);
   }
  }
 });
 it('poses e armas realmente mudam pixels',()=>{
  const a=buildSpriteAtlas(spec);
  const pixels=(id:string)=>{const f=a.frames.find(f=>f.id===id)!;return Array.from({length:f.h},(_,y)=>Array.from(a.raster.data.slice(((f.y+y)*a.width+f.x)*4,((f.y+y)*a.width+f.x+f.w)*4)));};
  expect(pixels('right_sword_ready')).not.toEqual(pixels('right_sword_release'));
  expect(pixels('right_bow_ready')).not.toEqual(pixels('right_sword_ready'));
  expect(pixels('right_bow_prep2')).not.toEqual(pixels('right_bow_release'));
 });
 it('arco é reconhecido também fora de um ataque',()=>expect(familyFor({weaponId:'oak_bow'})).toBe('bow'));
});

it('reação por família, queda e levantar têm quadros distintos e pivots estáveis',()=>{
 const look=defaultLookFor(0),a=buildSpriteAtlas({kind:'personagens',id:look.body,look});
 for(const phase of ['guard','hit','evade','death','revive'] as const){const c=resolveClip(a,'right',phase,'bow')!;expect(c.frames.length).toBeGreaterThan(1);expect(new Set(c.frames.map(f=>f.frame)).size).toBe(c.frames.length);expect(c.frames.every(f=>a.frames.find(x=>x.id===f.frame)?.anchor.y===32)).toBe(true);}
 expect(resolveClip(a,'right','death')!.frames.map(f=>f.frame)).toEqual(resolveClip(a,'right','revive','bow')!.frames.map(f=>f.frame).reverse());
});

it('nova arte é distinta, preserva âncoras e amplia ciclos sem remover fallback clássico',()=>{const look=defaultLookFor(0),spec={kind:'personagens' as const,id:look.body,look};const a=buildSpriteAtlas(spec),b=buildSpriteAtlas(spec,true);expect(b.frames).toHaveLength(360);expect(a.frames).toHaveLength(556);expect(a.raster.data).not.toEqual(b.raster.data);for(const d of ['down','up','left','right'] as const){expect(resolveClip(a,d,'walk','sword')?.frames).toHaveLength(6);expect(resolveClip(a,d,'idle','bow')?.frames).toHaveLength(4);}expect(a.frames.every(f=>f.anchor.x===12&&f.anchor.y===32)).toBe(true);});
