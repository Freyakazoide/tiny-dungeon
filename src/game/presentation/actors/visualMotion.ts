/** Apresentação pura: offsets em pixels, nunca escrevem no centro da simulação. */
export type Point = { x: number; y: number };
export type Motion = { kind: 'attack' | 'hit'; elapsed: number; duration: number; direction: Point; amplitude: number };
export const MAX_VISUAL_OFFSET = 6;
export const zeroOffset = (): Point => ({ x: 0, y: 0 });
/** Todos os atores/obstáculos compartilham a faixa de profundidade (5, 8), inclusive Y negativo. */
export const feetDepth = (y: number) => 6.5 + Math.atan(y / 512) * 3 / Math.PI;
export function impulse(kind: Motion['kind'], from: Point, toward?: Point): Motion {
  const dx = toward ? toward.x - from.x : 0, dy = toward ? toward.y - from.y : 0;
  const distance = Math.hypot(dx, dy);
  const sign = kind === 'hit' ? -1 : 1;
  const direction = distance > .01 ? { x: sign * dx / distance, y: sign * dy / distance } : { x: 0, y: 0 };
  return { kind, elapsed: 0, duration: kind === 'attack' ? 170 : 140, direction, amplitude: kind === 'attack' ? MAX_VISUAL_OFFSET : 3 };
}
/** Um golpe não empilha offsets. Impacto interrompe ataque; ataque não interrompe impacto. */
export function requestMotion(current: Motion | undefined, next: Motion): Motion {
  return current && current.elapsed < current.duration && current.kind === 'hit' ? current :
    current && current.elapsed < current.duration && current.kind === next.kind ? current : next;
}
export function sampleMotion(m: Motion | undefined, delta: number): { motion?: Motion; offset: Point } {
  if (!m) return { offset: zeroOffset() };
  const elapsed = Math.min(m.duration, m.elapsed + Math.max(0, delta));
  if (elapsed >= m.duration) return { offset: zeroOffset() };
  const t = elapsed / m.duration, amount = m.amplitude * Math.sin(Math.PI * t);
  return { motion: { ...m, elapsed }, offset: { x: m.direction.x * amount, y: m.direction.y * amount } };
}
export type Rect = { left: number; top: number; right: number; bottom: number };
export const intersects = (a: Rect, b: Rect) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
export const outside = (a: Rect, b: Rect) => a.left < b.left || a.right > b.right || a.top < b.top || a.bottom > b.bottom;
export interface VisualSample { outsideSafe: number; outsideViewport: number; spritePairs: number; maxOffset: number; maxFootLag?:number; zoom?:number; constrained?:boolean; safeSpriteCount?:number }
