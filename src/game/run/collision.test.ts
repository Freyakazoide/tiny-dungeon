import { describe,expect,it } from 'vitest';
import { canTravel,travelStep,separateBodies,slotHasRoom,contactDistance } from './collision';
import type { RunPlan } from './plan';
import type { Body } from './geom';
const open={isBlocked:()=>false} as unknown as RunPlan;
const body=(x:number,y:number,r=.36):Body=>({pt:{x,y},r});
describe('Colisão contínua',()=>{
  it('não atravessa outro corpo mesmo quando o destino final está livre',()=>{
    const a=body(-2,0),b=body(0,0);
    expect(canTravel(open,a,{x:2,y:0},[a,b])).toBe(false);
    expect(canTravel(open,a,{x:-2,y:2},[a,b])).toBe(true);
  });
  it('detecta obstáculo no meio do trajeto',()=>{
    const wall={isBlocked:(x:number)=>x>=0&&x<1} as unknown as RunPlan;
    expect(canTravel(wall,body(-2,0),{x:2,y:0},[])).toBe(false);
  });
  it('pode sair da sobreposição, mas não atravessar o centro do outro',()=>{
    const a=body(.3,0),b=body(0,0);
    expect(canTravel(open,a,{x:1,y:0},[a,b])).toBe(true);
    expect(canTravel(open,a,{x:-1,y:0},[a,b])).toBe(false);
  });
  it('aproveita passo parcial e não entra no outro corpo',()=>{
    const a=body(-1,0),b=body(0,0); expect(travelStep(open,a,.6,0,[a,b])).toBe(true);
    expect(Math.hypot(a.pt.x-b.pt.x,a.pt.y-b.pt.y)).toBeGreaterThanOrEqual(contactDistance(a,b)-1e-8);
  });
  it('separação não cria penetração num terceiro corpo',()=>{
    const a=body(0,0),b=body(.5,0),c=body(-.71,0);
    separateBodies(open,[a,b,c],.1);
    expect(Math.hypot(a.pt.x-c.pt.x,a.pt.y-c.pt.y)).toBeGreaterThanOrEqual(contactDistance(a,c)-1e-8);
  });
  it('reservas de diferentes anéis não coincidem; oito vagas de raio 1 continuam possíveis',()=>{
    const points=Array.from({length:8},(_,i)=>({x:Math.cos(i*Math.PI/4),y:Math.sin(i*Math.PI/4)}));
    const taken:typeof points=[];
    for(const p of points){expect(slotHasRoom(p,[{x:0,y:0}],taken,.36)).toBe(true);taken.push(p);}
    expect(slotHasRoom(points[0],[],taken,.36)).toBe(false);
  });
});
