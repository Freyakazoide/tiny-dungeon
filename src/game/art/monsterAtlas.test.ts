import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {projectArtForMonster,projectArtForFamily,validateImportedManifest,pngDimensions,stableFrame,importedFrameBounds,importedStandingHeight} from './importedAtlas';
import {samplePose} from '../presentation/animation/AnimationController';
import {resolveClip,type Atlas} from './animationAtlas';
describe('Catacumbas PNG',()=>{
 it('seleção por monstro, não família de herói',()=>{
  expect(projectArtForMonster('skeleton')).toBe('esqueleto');expect(projectArtForMonster('ghoul')).toBe('ghoul');expect(projectArtForMonster('bone_king')).toBe('rei_dos_ossos');expect(projectArtForMonster('wolf')).toBeUndefined();expect(projectArtForFamily('creature')).toBeUndefined();
 });
 for(const [id,w,h] of [['esqueleto',64,56],['ghoul',64,56],['rei_dos_ossos',112,88]] as const){
  it(id+' tem 24 quadros, quatro direções, clips e pivots fixos',()=>{
   const dir=new URL('../../../public/arte-importada/'+id+'/',import.meta.url),a=validateImportedManifest(JSON.parse(readFileSync(new URL('atlas.json',dir),'utf8')),'creature');
   expect(a.frames).toHaveLength(24);expect(a.clips).toHaveLength(id==='rei_dos_ossos'?32:24);
   expect(pngDimensions(readFileSync(new URL('atlas.png',dir)))).toEqual({width:w*6,height:h*4});
   expect(a.frames.every(f=>f.w===w&&f.h===h&&f.anchor.x===w/2&&f.anchor.y===h-(id==='rei_dos_ossos'?4:2))).toBe(true);
   for(const d of ['down','up','left','right'] as const){
    for(const phase of ['idle','walk','windup','attack','recovery','death'] as const)expect(resolveClip(a,d,phase,'creature')).toBeDefined();
    const pose=samplePose({dead:true,walking:false,walkPose:1});expect(stableFrame(a,d,pose,'creature')?.id).toBe(d+'_death');
    expect(stableFrame(a,d,{...pose,phase:'hit'},'creature')?.id).toBe(d+'_idle');
   }
  });
 }
 it('bounds ignoram área transparente e respeitam pivot',()=>{
  const f={id:'idle',direction:'down' as const,x:0,y:0,w:4,h:4,anchor:{x:2,y:4},authored:true},data=new Uint8ClampedArray(64);
  data[(1*4+1)*4+3]=255;data[(2*4+2)*4+3]=255;
  const a:Atlas={version:1,width:4,height:4,frames:[f],clips:[{id:'idle',direction:'down',phase:'idle',loop:true,frames:[{frame:'idle',ms:100}]}],raster:{width:4,height:4,data}};
  expect(importedFrameBounds(a,f)).toEqual({left:-1,right:1,top:-3,bottom:-1});expect(importedStandingHeight(a)).toBe(3);
 });
});
