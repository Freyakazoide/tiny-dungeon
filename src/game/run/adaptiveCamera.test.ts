import {describe,it,expect} from 'vitest';
import {newAdaptiveCamera,stepAdaptiveCamera,usableRect,visibleRect,contains,fitZoom,hudPosition,phaserScroll,ZOOM,type AdaptiveInput,type FrameRect} from './adaptiveCamera';
const box=(x:number,y:number,w=1,h=1.6):FrameRect=>({left:x-w/2,right:x+w/2,top:y-h,bottom:y});
const base:AdaptiveInput={anchor:{x:0,y:0},fwd:{x:1,y:0},heroes:[{x:0,y:0}],foes:[{x:1,y:0}],heroBounds:[box(0,0)],foeBounds:[box(1,0)],inCombat:true,view:{w:20,h:10},insets:{left:.6,right:.6,top:.7,bottom:.8},dt:1/60,speed:1,enabled:true};
describe('Câmera adaptativa',()=>{
 it('combate compacto aproxima mais que exploração',()=>{
  const fight=stepAdaptiveCamera(newAdaptiveCamera(),base);
  const walk=stepAdaptiveCamera(newAdaptiveCamera(),{...base,inCombat:false,foes:[],foeBounds:[]});
  expect(fight.zoom).toBeGreaterThan(walk.zoom);expect(fight.zoom).toBeCloseTo(ZOOM.combat);
 });
 it('grupo disperso afasta imediatamente para caber, inclusive bounds dos sprites',()=>{
  const cam=stepAdaptiveCamera(newAdaptiveCamera(),base),heroBounds=[box(-5,0),box(5,0)];
  const i={...base,heroBounds,view:{w:10,h:10}};
  stepAdaptiveCamera(cam,i);
  expect(cam.zoom).toBeLessThan(1);expect(heroBounds.every(b=>contains(usableRect(cam,i.view,cam.zoom,i.insets),b))).toBe(true);
 });
 it('respeita margem assimétrica do painel e HUD',()=>{
  const i={...base,view:{w:12,h:7},insets:{left:.3,right:3,top:.6,bottom:1},heroBounds:[box(0,0),box(4,2)]};
  const c=stepAdaptiveCamera(newAdaptiveCamera(),i);
  expect(i.heroBounds.every(b=>contains(usableRect(c,i.view,c.zoom,i.insets),b))).toBe(true);
 });
 it('boss grande limita zoom sem incluir inimigo distante quando não relevante',()=>{
  const c=stepAdaptiveCamera(newAdaptiveCamera(),{...base,foeBounds:[box(3,0,4,6)]});
  expect(c.zoom).toBeLessThan(ZOOM.combat);
  expect(stepAdaptiveCamera(newAdaptiveCamera(),base).zoom).toBeGreaterThan(c.zoom);
 });
 it('no limite mínimo informa enquadramento impossível',()=>{
  const i={...base,view:{w:5,h:4},heroBounds:[box(-10,0),box(10,0)]};
  const c=stepAdaptiveCamera(newAdaptiveCamera(),i);
  expect(c.zoom).toBe(ZOOM.min);expect(c.constrained).toBe(true);
 });
 it('zoom só volta a aproximar após espera e sem salto',()=>{
  const c=stepAdaptiveCamera(newAdaptiveCamera(),{...base,heroBounds:[box(-5,0),box(5,0)],view:{w:10,h:10}});
  const old=c.zoom;for(let n=0;n<10;n++)stepAdaptiveCamera(c,base);
  expect(c.zoom).toBeCloseTo(old);for(let n=0;n<150;n++)stepAdaptiveCamera(c,base);
  expect(c.zoom).toBeGreaterThan(old);expect(c.zoom).toBeLessThanOrEqual(ZOOM.max);
 });
 it('zoom fixo para comparação, resize e retorno ao adaptativo',()=>{
  const c=stepAdaptiveCamera(newAdaptiveCamera(),base);
  stepAdaptiveCamera(c,{...base,enabled:false});expect(c.zoom).toBe(1);
  stepAdaptiveCamera(c,{...base,view:{w:6,h:4}});expect(c.zoom).toBeLessThanOrEqual(1.65);
 });
 it('viewport real, scroll Phaser e HUD são coerentes com zoom',()=>{
  const center={x:100,y:200},view={w:800,h:600},z=1.5;
  const rect=visibleRect(center,view,z);expect(rect.right-rect.left).toBeCloseTo(800/z);
  expect(phaserScroll(center,view)).toEqual({x:-300,y:-100});
  const p=hudPosition({x:20,y:14},view,z);
  expect(400+(p.x-400)*z).toBeCloseTo(20);expect(300+(p.y-300)*z).toBeCloseTo(14);
 });
 for(const speed of [1,2,3])it('grupo e esquivas em movimento x'+speed,()=>{
  const c=newAdaptiveCamera();
  for(let n=0;n<240;n++){const t=n/60*speed,x=t*7,hs=[box(x,0),box(x-3,Math.sin(t*8)*2)];
   const i={...base,speed,anchor:{x,y:0},heroes:[{x,y:0},{x:x-3,y:0}],heroBounds:hs,view:{w:14,h:8}};
   stepAdaptiveCamera(c,i);expect(hs.every(b=>contains(usableRect(c,i.view,c.zoom,i.insets),b))).toBe(true);
  }
 });
});
