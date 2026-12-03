import {describe,it,expect} from 'vitest';
import {findDetour,detourValid,DETOUR_SECONDS} from './detour';
import {canTravel} from './collision';
import {dist,type Body} from './geom';
import type {RunPlan} from './plan';
const open={isBlocked:()=>false} as unknown as RunPlan;
const body=(x:number,y:number,r=.36):Body=>({pt:{x,y},r});
describe('Desvio de recuperação',()=>{
 it('contorna aliado na linha reta sem atravessar o corpo',()=>{
   const a=body(0,0),b=body(.85,0),goal={x:4,y:0};
   expect(canTravel(open,a,goal,[a,b])).toBe(false);
   const p=findDetour(open,a,goal,[a,b],()=>true)!;
   expect(p).toBeDefined();expect(Math.abs(p.y)).toBeGreaterThan(.2);
   expect(canTravel(open,a,p,[a,b])).toBe(true);
   expect(a.pt).toEqual({x:0,y:0});
 });
 it('mantém escolha determinística e respeita limites e armadilhas',()=>{
   const a=body(0,0),b=body(.85,0),g={x:4,y:0},allowed=(p:{x:number;y:number})=>p.y<-.2;
   const p=findDetour(open,a,g,[a,b],allowed)!;
   expect(p.y).toBeLessThan(-.2);expect(findDetour(open,a,g,[a,b],allowed)).toEqual(p);
 });
 it('sem saída válida não força passagem',()=>expect(findDetour(open,body(0,0),{x:4,y:0},[],()=>false)).toBeUndefined());
 it('não reutiliza o ponto anterior se estiver bloqueado',()=>{
   const a=body(0,0),b=body(.85,0),g={x:4,y:0};
   const first=findDetour(open,a,g,[a,b],()=>true)!;
   const second=findDetour(open,a,g,[a,b],()=>true,first)!;
   expect(dist(first,second)).toBeGreaterThanOrEqual(.35);
 });
 it('desvio termina ao chegar, expirar, mudar alvo ou ficar inseguro',()=>{
   const d={pt:{x:0,y:1},goal:{x:4,y:0},until:DETOUR_SECONDS},at={x:0,y:0},g={x:4,y:0};
   expect(detourValid(d,at,g,.2,()=>true)).toBe(true);
   expect(detourValid(d,d.pt,g,.2,()=>true)).toBe(false);
   expect(detourValid(d,at,g,1,()=>true)).toBe(false);
   expect(detourValid(d,at,{x:8,y:0},.2,()=>true)).toBe(false);
   expect(detourValid(d,at,g,.2,()=>false)).toBe(false);
 });
});
