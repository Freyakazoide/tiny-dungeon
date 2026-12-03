import {describe,it,expect} from 'vitest';
import {effectClip,effectVisual} from './fxArtSelection';
import type {FxArtAtlas} from './fxArtAtlas';
import {FxTimeline,FX_LIMIT} from './FxTimeline';
const a:FxArtAtlas={version:1,width:2,height:2,raster:{width:2,height:2,data:new Uint8ClampedArray(16)},frames:[{id:'f',x:0,y:0,w:2,h:2,pivot:{x:1,y:1}}],clips:[{id:'fire',family:'fire',stage:'impact',anchor:'target',scale:2,orient:true,frames:[{frame:'f',ms:100}]},{id:'guard',family:'barrier',stage:'guard',anchor:'target',scale:2,orient:false,frames:[{frame:'f',ms:100}]}]};
describe('FX importados no combate',()=>{
 it('prioriza família da magia, não o impacto físico genérico',()=>{expect(effectClip(a,{type:'impact',kind:'physical',artFamily:'fire'})?.id).toBe('fire');expect(effectClip(a,{type:'impact',kind:'physical'})).toBeUndefined();expect(effectClip(a,{type:'guard',kind:'ice'})?.id).toBe('guard');});
 it('âncora e direção seguem os pontos reais, sem mutação',()=>{const e={type:'impact' as const,kind:'fire' as const,at:{x:0,y:10},from:{x:0,y:0},id:1,age:40,duration:100};const v=effectVisual(a,e)!;expect(v.at).toEqual(e.at);expect(v.rotation).toBeCloseTo(Math.PI/2);expect(e.age).toBe(40);});
 it('duração visual não muda orçamento, expira no relógio da timeline',()=>{const t=new FxTimeline();for(let i=0;i<FX_LIMIT+5;i++)t.push({type:'impact',kind:'fire',at:{x:0,y:0}},500);expect(t.active.length).toBe(FX_LIMIT);expect(t.active[0].duration).toBe(500);t.tick(250);t.tick(250);expect(t.active.length).toBe(0);});
});
