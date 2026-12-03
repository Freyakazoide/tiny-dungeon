import {describe,it,expect} from 'vitest';
import {FxTimeline,FX_LIMIT,particle,particleCount} from './FxTimeline';
describe('FX visuais limitados',()=>{
 it('limita a fila e preserva eventos prioritários',()=>{const f=new FxTimeline();for(let i=0;i<FX_LIMIT+20;i++)f.push({type:'release',kind:'slash',at:{x:0,y:0}});f.push({type:'death',kind:'physical',at:{x:0,y:0}});expect(f.active.length).toBe(FX_LIMIT);expect(f.active.some(e=>e.type==='death')).toBe(true);expect(f.dropped).toBe(21);expect(f.peak).toBe(FX_LIMIT);});
 it('pausa, expira e limpa sem modificar posição recebida',()=>{const f=new FxTimeline(),p={x:2,y:3};f.push({type:'impact',kind:'fire',at:p,critical:true});p.x=99;const e=f.active[0];expect(e.at.x).toBe(2);f.tick(0);expect(e.age).toBe(0);expect(particle(e,0,8)).toEqual(particle(e,0,8));expect(particleCount(e,true)).toBeLessThan(particleCount(e,false));f.tick(100);f.tick(100);expect(f.active).toHaveLength(0);f.push({type:'heal',kind:'holy',at:p});f.clear();expect(f.active).toHaveLength(0);});
});
