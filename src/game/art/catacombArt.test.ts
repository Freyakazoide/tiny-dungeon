import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {CRYPT_TILES,cryptTile,cryptObstacle,cryptBones,validateCryptManifest} from './catacombArt';
import {pngDimensions,validateImportedManifest,stableFrame} from './importedAtlas';
import {samplePose,startAction} from '../presentation/animation/AnimationController';

describe('Catacumbas 10.3C',()=>{
 const dir=new URL('../../../public/arte-importada/catacumbas/',import.meta.url);
 it('PNG e manifesto têm dimensões, catálogo e margens válidas',()=>{
  const m=validateCryptManifest(JSON.parse(readFileSync(new URL('tiles.json',dir),'utf8')));
  expect(Object.keys(m.entries)).toHaveLength(22);
  expect(pngDimensions(readFileSync(new URL('tiles.png',dir)))).toEqual({width:m.width,height:m.height});
  const bad={...m,entries:{...m.entries,floor0:{...m.entries.floor0,w:31}}};
  expect(()=>validateCryptManifest(bad)).toThrow();
 });
 it('variação é determinística, piso/parede/obstáculo nunca se confundem',()=>{
  const floors=new Set<string>(),walls=new Set<string>(),props=new Set<string>();
  for(let c=-15;c<16;c++)for(let r=-15;r<16;r++){
   const f=cryptTile('floor0',c,r),w=cryptTile('wall',c,r),p=cryptObstacle(c,r);
   expect(f).toMatch(/^floor/);expect(w).toMatch(/^wall/);expect(CRYPT_TILES).toContain(p);
   expect(cryptTile('floor3',c,r)).toBe(f);expect(cryptTile('fill',c,r)).toBe('fill');
   expect(cryptBones(c,r)).toBe(cryptBones(c,r));floors.add(f);walls.add(w);props.add(p);
  }
  expect(floors.size).toBe(8);expect(walls.size).toBe(4);expect(props.size).toBe(3);
 });
 it('Rei dos Ossos mantém pivot e mostra execução em magia e golpe físico',()=>{
  const dir=new URL('../../../public/arte-importada/rei_dos_ossos/',import.meta.url);
  const a=validateImportedManifest(JSON.parse(readFileSync(new URL('atlas.json',dir),'utf8')),'creature');
  expect(a.frames).toHaveLength(24);expect(a.frames.every(f=>f.w===112&&f.h===88&&f.anchor.x===56&&f.anchor.y===84)).toBe(true);
  expect(pngDimensions(readFileSync(new URL('atlas.png',dir)))).toEqual({width:a.width,height:a.height});
  for(const d of ['down','up','right','left'] as const)for(const family of ['spell','heavy'] as const){
   const pose=samplePose({walking:false,walkPose:1,dead:false,action:startAction(undefined,'release',family,{x:1,y:0})});
   expect(stableFrame(a,d,pose,'creature')?.id).toBe(d+'_attack');
   expect(stableFrame(a,d,{...pose,phase:'windup',progress:1},'creature')?.id).toBe(d+'_windup');
   expect(stableFrame(a,d,{...pose,phase:'recovery',progress:1},'creature')?.id).toBe(d+'_idle');
  }
 });
});
