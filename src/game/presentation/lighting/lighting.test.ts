import {describe,it,expect} from 'vitest';
import {advanceLightClock,lightForTile,lightPulse,selectLights,shadowSize,mote,lightingMode,MAX_LIGHTS,REDUCED_LIGHTS,type LightSource} from './lighting';
const s:LightSource={id:'1,2',x:96,y:172.8,kind:'torch'};
const view={left:0,right:640,top:0,bottom:640};
describe('Iluminação Catacumbas 10.3D',()=>{
 it('somente tochas e santuários são fontes; coordenadas ancoradas no tile',()=>{
  expect(lightForTile('floor2',1,2,64)).toBeUndefined();expect(lightForTile('wall0',1,2,64)).toBeUndefined();
  const t=lightForTile('wall3',1,2,64)!;expect(t.kind).toBe('torch');expect(t.x).toBe(96);expect(t.y).toBeCloseTo(172.8);
  expect(lightForTile('wall4',1,2,64)?.kind).toBe('shrine');
 });
 it('culling e orçamento são estáveis, sem mutar fontes',()=>{
  const list=Array.from({length:45},(_,i)=>({...s,id:String(i),x:i*12,y:150}));list.push({...s,id:'outside',x:9999});
  const original=list.map(x=>x.id);const selected=selectLights(list,view,'full');expect(selected).toHaveLength(MAX_LIGHTS);
  expect(selected.some(x=>x.id==='outside')).toBe(false);expect(selectLights([...list].reverse(),view,'full')).toEqual(selected);
  expect(selectLights(list,view,'reduced')).toHaveLength(REDUCED_LIGHTS);expect(selectLights(list,view,'off')).toEqual([]);expect(list.map(x=>x.id)).toEqual(original);
 });
 it('pausa, reduz movimento e limita variação',()=>{
  expect(advanceLightClock(123,400,true)).toBe(123);expect(advanceLightClock(123,400,false)).toBe(223);expect(advanceLightClock(123,-1,false)).toBe(123);
  expect(lightPulse(s,1500,'reduced')).toBe(1);for(let t=0;t<5000;t+=47){const v=lightPulse(s,t,'full');expect(v).toBeGreaterThanOrEqual(.899);expect(v).toBeLessThanOrEqual(1.101);}
  expect(mote(s,123,2)).toEqual(mote(s,123,2));expect(shadowSize(true).w).toBeGreaterThan(shadowSize(false).w);expect(lightingMode('unexpected')).toBe('full');
 });
});
