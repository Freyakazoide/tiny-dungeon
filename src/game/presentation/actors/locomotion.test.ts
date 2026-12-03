import {describe,it,expect} from 'vitest';
import {trackFeet,retargetFeet,followFeet,footLag,MAX_FOLLOW_LAG_PX,stepGait,stillGait} from './locomotion';
describe('Interpolação visual dos pés',()=>{
  it('copia coordenadas, não altera o snapshot nem extrapola',()=>{
    const initial={x:0,y:0}, target={x:10,y:-10};
    let t=retargetFeet(trackFeet(initial),target);
    t=followFeet(t,16);
    expect(t.position.x).toBeGreaterThan(0);expect(t.position.x).toBeLessThan(10);
    expect(t.position.y).toBeLessThan(0);expect(t.position.y).toBeGreaterThan(-10);
    expect(initial).toEqual({x:0,y:0});expect(target).toEqual({x:10,y:-10});
    for(let i=0;i<30;i++)t=followFeet(t,16);
    expect(t.position).toEqual(target);
  });
  it('limita atraso em deslocamento rápido',()=>{
    const t=followFeet(retargetFeet(trackFeet({x:0,y:0}),{x:90,y:0}),16);
    expect(footLag(t)).toBeLessThanOrEqual(MAX_FOLLOW_LAG_PX+1e-8);
  });
  it('snap em salto, troca de mapa, pausa e passo manual',()=>{
    const a=trackFeet({x:0,y:0});
    expect(retargetFeet(a,{x:300,y:0}).position).toEqual({x:300,y:0});
    expect(retargetFeet(a,{x:10,y:0},true).position).toEqual({x:10,y:0});
    expect(followFeet(retargetFeet(a,{x:10,y:0}),0,true).position).toEqual({x:10,y:0});
  });
  it('mesmo tempo visual dividido em frames dá resultado equivalente',()=>{
    const a=retargetFeet(trackFeet({x:0,y:0}),{x:10,y:0});
    const b=followFeet(a,32), c=followFeet(followFeet(a,16),16);
    expect(b.position.x).toBeCloseTo(c.position.x,9);
  });
  it('múltiplos snapshots no quadro convergem ao último destino, sem alterar o anterior',()=>{
    const a=trackFeet({x:0,y:0}),b=retargetFeet(retargetFeet(a,{x:8,y:0}),{x:16,y:4});
    expect(b.target).toEqual({x:16,y:4});expect(a.target).toEqual({x:0,y:0});
    expect(followFeet(b,16).position.y).toBeGreaterThan(0);
  });
});
describe('Cadência visual',()=>{
  it('passos acompanham movimento e param ao chegar',()=>{
    let g=stillGait();const poses=new Set<number>();
    for(let i=0;i<30;i++){g=stepGait(g,4,16);poses.add(g.pose);}
    expect(poses.size).toBe(2);expect(stepGait(g,0,16,true)).toEqual(stillGait());
  });
  it('movimentos minúsculos não iniciam caminhada',()=>expect(stepGait(stillGait(),.1,16)).toEqual(stillGait()));
});
