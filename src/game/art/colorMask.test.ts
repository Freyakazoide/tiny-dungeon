import {describe,it,expect} from 'vitest';
import {validateColorMask,recolorRaster,colorRamp,maskLookKey} from './colorMask';
import {defaultLookFor} from './look';
import type {Raster} from './render';
const raster=(values:number[]):Raster=>({width:values.length/4,height:1,data:new Uint8ClampedArray(values)});
const base=raster([20,30,40,255,40,50,60,255,80,90,100,255,100,110,120,255,9,8,7,255]);
const raw=raster([1,170,0,255,2,170,0,255,3,170,0,255,4,170,0,255,0,0,0,0]);
describe('Personalização PNG',()=>{
 it('muda regiões isoladas e preserva pixels fixos, alpha e base',()=>{
  const m=validateColorMask(base,raw),look={...defaultLookFor(0),pele:'#aa8877',cabelo:'#ffcc22',armadura:'#0044ff',capa:'#ff0000'},original=Array.from(base.data);
  const result=recolorRaster(base,m,look);
  expect(Array.from(result.data)).toEqual([170,136,119,255,255,204,34,255,0,68,255,255,255,0,0,255,9,8,7,255]);expect(Array.from(base.data)).toEqual(original);
 });
 it('rampa conserva base e ordem de luminosidade',()=>{const r=colorRamp('#805020');expect(r[2]).toEqual([128,80,32]);for(let i=1;i<4;i++)expect(r[i][0]).toBeGreaterThan(r[i-1][0]);});
 it('recusa dimensão, valores e alpha incompatíveis',()=>{
  expect(()=>validateColorMask(base,raster([1,170,0,255]))).toThrow();
  for(const pixel of [[5,170,0,255],[1,60,0,255],[1,170,1,255],[1,170,0,100]]){const m={...raw,data:new Uint8ClampedArray(raw.data)};m.data.set(pixel);expect(()=>validateColorMask(base,m)).toThrow();}
  const transparent={...base,data:new Uint8ClampedArray(base.data)};transparent.data[3]=0;expect(()=>validateColorMask(transparent,raw)).toThrow();
 });
 it('sem capa mantém pixels originais, cache varia por cor marcada',()=>{const m=validateColorMask(base,raw),look={...defaultLookFor(0),capa:'nenhuma'};expect(Array.from(recolorRaster(base,m,look).data.slice(12,16))).toEqual([100,110,120,255]);expect(maskLookKey(m,look)).not.toBe(maskLookKey(m,{...look,cabelo:'#112233'}));expect(maskLookKey(m,look)).toBe(maskLookKey(m,{...look,estilo:'longo'}));});
});
