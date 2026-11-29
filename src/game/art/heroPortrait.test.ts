import {describe,it,expect} from 'vitest';
import {portraitArt,portraitPixels} from './heroPortrait';
import {defaultLookFor} from './look';
import {validateColorMask} from './colorMask';
import type {PersonalizedAtlas} from './importedAtlas';

describe('Retratos de herói importados',()=>{
 it('seleciona pela arma e preserva fallback quando não há atlas',()=>{
  const look=defaultLookFor(0);
  expect(portraitArt({look,equipment:{weapon:'rusty_sword'}})).toBe('guerreiro');
  expect(portraitArt({look,equipment:{weapon:'oak_bow'}})).toBe('arqueiro');
  expect(portraitArt({look,equipment:{weapon:'apprentice_staff'}})).toBe('mago');
  expect(portraitArt({look,equipment:{weapon:'knuckle_wraps'}})).toBeUndefined();
  expect(portraitArt({look})).toBeUndefined();
 });
 it('recorta margens sem distorcer e aplica máscara sem alterar raster base',()=>{
  const data=new Uint8ClampedArray(3*3*4);data.set([10,20,30,255],16);
  const raster={width:3,height:3,data},mask={...raster,data:new Uint8ClampedArray(data.length)};mask.data.set([2,170,0,255],16);
  const a:PersonalizedAtlas={version:1,width:3,height:3,raster,frames:[{id:'idle',direction:'down',x:0,y:0,w:3,h:3,anchor:{x:1,y:3},authored:true}],clips:[{id:'idle',direction:'down',phase:'idle',family:'sword',loop:true,frames:[{frame:'idle',ms:300}]}],colorMask:validateColorMask(raster,mask)};
  const p=portraitPixels(a,{...defaultLookFor(0),cabelo:'#abcdef'});expect([p.width,p.height]).toEqual([1,1]);expect([...p.data]).toEqual([171,205,239,255]);expect([...data.slice(16,20)]).toEqual([10,20,30,255]);
 });
});
