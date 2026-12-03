import { describe, expect, it } from 'vitest';
import { feetDepth, impulse, requestMotion, sampleMotion, MAX_VISUAL_OFFSET, intersects, outside } from './visualMotion';
describe('Apresentação de atores', () => {
  it('profundidade única e limitada inclusive coordenadas negativas', () => {
    const values=[-100000,-64,0,64,100000].map(feetDepth);
    expect(values.every(x=>x>5&&x<8)).toBe(true);
    expect(values.every((x,i)=>i===0||x>values[i-1])).toBe(true);
  });
  it('ataque vertical e diagonal normalizado, retorna exatamente ao zero', () => {
    const m=impulse('attack',{x:0,y:0},{x:0,y:100});
    expect(sampleMotion(m,85).offset).toEqual({x:0,y:6});
    const d=sampleMotion(impulse('attack',{x:0,y:0},{x:50,y:50}),85).offset;
    expect(Math.hypot(d.x,d.y)).toBeCloseTo(MAX_VISUAL_OFFSET);
    expect(sampleMotion(m,170)).toEqual({offset:{x:0,y:0}});
  });
  it('dano substitui ataque, não empilha, termina sem deslocamento residual', () => {
    let m=requestMotion(impulse('attack',{x:0,y:0},{x:1,y:0}),impulse('hit',{x:0,y:0},{x:1,y:0}));
    for(let i=0;i<100;i++) m=requestMotion(m,impulse('attack',{x:0,y:0},{x:1,y:0}));
    expect(m.kind).toBe('hit'); expect(sampleMotion(m,70).offset.x).toBeCloseTo(-3);
    expect(sampleMotion(m,140).offset).toEqual({x:0,y:0});
  });
  it('caixas distinguem corte de tela de sobreposição', () => {
    const a={left:0,right:10,top:0,bottom:10}, b={left:9,right:15,top:0,bottom:10};
    expect(intersects(a,b)).toBe(true); expect(outside(b,a)).toBe(true); expect(outside(a,a)).toBe(false);
  });
});
