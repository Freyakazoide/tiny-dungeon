import { CAMERA } from '../data/balance';
import { cameraTarget, type View } from './camera';
import type { Pt } from './geom';

export interface FrameRect { left:number; top:number; right:number; bottom:number }
export interface Insets { left:number; right:number; top:number; bottom:number }
export interface AdaptiveCamera { x:number; y:number; fx:number; fy:number; combat:number; init:boolean; zoom:number; zoomHold:number; constrained:boolean }
export const ZOOM = { min:.7, max:1.65, explore:1.12, combat:1.55, inRate:1.8, outRate:4.8, deadband:.035, hold:.45 } as const;
export const newAdaptiveCamera=():AdaptiveCamera=>({x:0,y:0,fx:0,fy:0,combat:0,init:false,zoom:1,zoomHold:0,constrained:false});
export const unionRects=(rects:readonly FrameRect[]):FrameRect|undefined=>rects.length?{
  left:Math.min(...rects.map(r=>r.left)), right:Math.max(...rects.map(r=>r.right)),
  top:Math.min(...rects.map(r=>r.top)), bottom:Math.max(...rects.map(r=>r.bottom))
}:undefined;
/** As margens são unidades de tela não ampliada (px/CELL_PX), não células do mundo. */
export function normalizeInsets(view:View,i:Insets):Insets {
  const fit=(a:number,b:number,total:number)=>{const sum=Math.max(0,a)+Math.max(0,b),k=sum>0?Math.min(1,total*.65/sum):1;return [Math.max(0,a)*k,Math.max(0,b)*k];};
  const [left,right]=fit(i.left,i.right,view.w),[top,bottom]=fit(i.top,i.bottom,view.h);
  return {left,right,top,bottom};
}
export function visibleRect(center:Pt,view:View,zoom:number):FrameRect {
  return {left:center.x-view.w/(2*zoom),right:center.x+view.w/(2*zoom),top:center.y-view.h/(2*zoom),bottom:center.y+view.h/(2*zoom)};
}
export function usableRect(center:Pt,view:View,zoom:number,insets:Insets):FrameRect {
  const r=visibleRect(center,view,zoom),i=normalizeInsets(view,insets);
  return {left:r.left+i.left/zoom,right:r.right-i.right/zoom,top:r.top+i.top/zoom,bottom:r.bottom-i.bottom/zoom};
}
export function fitZoom(rect:FrameRect|undefined,view:View,insets:Insets):number {
  if(!rect)return Infinity;
  const i=normalizeInsets(view,insets);
  return Math.min((view.w-i.left-i.right)/Math.max(.001,rect.right-rect.left),(view.h-i.top-i.bottom)/Math.max(.001,rect.bottom-rect.top));
}
export const contains=(outer:FrameRect,inner:FrameRect,eps=1e-6)=>inner.left>=outer.left-eps&&inner.right<=outer.right+eps&&inner.top>=outer.top-eps&&inner.bottom<=outer.bottom+eps;
/** Centro que mantém a caixa inteira dentro da parte útil; quando não cabe, centraliza nessa área (não na tela toda). */
export function constrainCenter(center:Pt,rect:FrameRect|undefined,view:View,zoom:number,insets:Insets):Pt {
  if(!rect)return center;
  const i=normalizeInsets(view,insets);
  const axis=(c:number,lo:number,hi:number,span:number,a:number,b:number)=>{
    const min=hi-(span/2-b)/zoom,max=lo+(span/2-a)/zoom;
    return min<=max?Math.max(min,Math.min(max,c)):(min+max)/2;
  };
  return {x:axis(center.x,rect.left,rect.right,view.w,i.left,i.right),y:axis(center.y,rect.top,rect.bottom,view.h,i.top,i.bottom)};
}
export interface AdaptiveInput {
  anchor:Pt; fwd:Pt; heroes:Pt[]; foes:Pt[]; heroBounds:FrameRect[]; foeBounds:FrameRect[];
  inCombat:boolean; view:View; insets:Insets; dt:number; speed:number; enabled:boolean;
}
/** Zoom afasta rápido para preservar heróis, aproxima lentamente após estabilizar. Nenhuma escrita no estado lógico. */
export function stepAdaptiveCamera(cam:AdaptiveCamera,i:AdaptiveInput):AdaptiveCamera {
  const dt=Math.min(.25,Math.max(0,i.dt)),speed=Math.max(1,Math.min(i.speed,CAMERA.maxSpeedFactor));
  const initial=!cam.init;
  cam.combat=initial?(i.inCombat?1:0):cam.combat+((i.inCombat?1:0)-cam.combat)*(1-Math.exp(-dt*CAMERA.combatRate*speed));
  const hard=unionRects(i.heroBounds), action=unionRects([...i.heroBounds,...i.foeBounds]);
  const hardFit=fitZoom(hard,i.view,i.insets), actionFit=fitZoom(action,i.view,i.insets);
  const clamp=(v:number)=>Math.max(ZOOM.min,Math.min(ZOOM.max,v));
  const preferred=ZOOM.explore+(ZOOM.combat-ZOOM.explore)*cam.combat;
  // Folga adicional para movimentos curtos sem a câmera respirar a cada esquiva.
  const desired=clamp(Math.min(preferred,hardFit,cam.combat>.25?actionFit*.94:Infinity));
  if(!i.enabled){cam.zoom=1;cam.zoomHold=0;}
  else if(initial){cam.zoom=desired;cam.zoomHold=ZOOM.hold;}
  else {
    cam.zoomHold=Math.max(0,cam.zoomHold-dt);
    if(desired<cam.zoom-ZOOM.deadband){
      cam.zoom+=(desired-cam.zoom)*(1-Math.exp(-dt*ZOOM.outRate*speed));
      cam.zoomHold=ZOOM.hold;
    }else if(desired>cam.zoom+ZOOM.deadband&&cam.zoomHold<=0){
      cam.zoom+=(desired-cam.zoom)*(1-Math.exp(-dt*ZOOM.inRate*speed));
    }
    // A proteção dos heróis tem prioridade sobre a suavização do afastamento.
    if(cam.zoom>hardFit){cam.zoom=clamp(hardFit);cam.zoomHold=ZOOM.hold;}
    cam.zoom=clamp(cam.zoom);
  }
  const z=cam.zoom,ins=normalizeInsets(i.view,i.insets);
  const raw=cameraTarget({anchor:i.anchor,fwd:i.fwd,heroes:i.heroes,foes:i.foes,combat:cam.combat});
  // Move o centro da ação para o centro da área útil assimétrica.
  const target={x:raw.x+(ins.right-ins.left)/(2*z),y:raw.y+(ins.bottom-ins.top)/(2*z)};
  if(initial){cam.x=cam.fx=target.x;cam.y=cam.fy=target.y;cam.init=true;}
  const kf=1-Math.exp(-dt*CAMERA.filterRate*speed),kc=1-Math.exp(-dt*CAMERA.followRate*speed);
  cam.fx+=(target.x-cam.fx)*kf;cam.fy+=(target.y-cam.fy)*kf;
  cam.x+=(cam.fx-cam.x)*kc;cam.y+=(cam.fy-cam.y)*kc;
  // Se o conjunto dos inimigos relevantes couber, enquadra também a ação; se não, prioriza heróis.
  // Inimigos entram suavemente no centro desejado: não forçam um salto de pan.
  const safe=constrainCenter(cam,hard,i.view,z,i.insets);cam.x=safe.x;cam.y=safe.y;
  cam.constrained=!!hard&&!contains(usableRect(cam,i.view,z,i.insets),hard);
  return cam;
}
/** Conversão de HUD de pixels de tela para coordenadas scrollFactor=0 com origin central do Phaser. */
export function hudPosition(screen:Pt,viewport:View,zoom:number):Pt {
  return {x:viewport.w/2+(screen.x-viewport.w/2)/zoom,y:viewport.h/2+(screen.y-viewport.h/2)/zoom};
}
/** Phaser camera.scrollX/Y usa centro menos metade do viewport NÃO ampliado. */
export const phaserScroll=(center:Pt,viewport:View)=>({x:center.x-viewport.w/2,y:center.y-viewport.h/2});
