import { dist, fits, type Body, type Pt } from './geom';
import type { RunPlan } from './plan';

/** Folga numérica em células: evita tremor no contato sem permitir atravessar corpos. */
export const CONTACT_TOLERANCE = .02;
export const contactDistance = (a: Body, b: Body) => a.r + b.r - CONTACT_TOLERANCE;

/** O segmento inteiro tem de caber. Se já estiver sobreposto (spawn/retorno), pode sair sem aprofundar a penetração. */
export function canTravel(plan: RunPlan, body: Body, to: Pt, others: readonly Body[]): boolean {
  const from = body.pt, dx = to.x - from.x, dy = to.y - from.y, len2 = dx*dx + dy*dy;
  if (len2 <= 1e-12) return true;
  const len = Math.sqrt(len2), samples = Math.ceil(len / .12);
  for (let i = 1; i <= samples; i++) {
    const t = i / samples;
    if (!fits(plan, from.x + dx*t, from.y + dy*t, body.r)) return false;
  }
  for (const other of others) {
    if (other === body) continue;
    const ox = other.pt.x - from.x, oy = other.pt.y - from.y, min = contactDistance(body,other);
    // Retângulo expandido rejeita corpos distantes antes do cálculo de projeção.
    if (other.pt.x < Math.min(from.x,to.x)-min || other.pt.x > Math.max(from.x,to.x)+min ||
        other.pt.y < Math.min(from.y,to.y)-min || other.pt.y > Math.max(from.y,to.y)+min) continue;
    const now2 = ox*ox+oy*oy, projection = (ox*dx+oy*dy)/len2;
    if (now2 < min*min) {
      // Para sair de uma penetração, a distância não pode diminuir em nenhum ponto.
      if (projection > 1e-8) return false;
      continue;
    }
    const t = Math.max(0, Math.min(1, projection)), nx = ox-dx*t, ny = oy-dy*t;
    if (nx*nx+ny*ny < min*min-1e-9) return false;
  }
  return true;
}

/** Tenta o passo inteiro, depois até metade/um quarto, para aproveitar o espaço até o contato. */
export function travelStep(plan: RunPlan, body: Body, dx: number, dy: number, others: readonly Body[]): boolean {
  if (Math.abs(dx)+Math.abs(dy)<1e-9) return false;
  for (const f of [1,.5,.25]) {
    const to = { x: body.pt.x + dx*f, y: body.pt.y + dy*f };
    if (canTravel(plan,body,to,others)) { body.pt.x=to.x; body.pt.y=to.y; return true; }
  }
  return false;
}

/** Recupera sobreposição já existente sem empurrar um terceiro corpo ou atravessar parede. */
export function separateBodies(plan: RunPlan, bodies: Body[], dt: number) {
  for (let i=0;i<bodies.length;i++) for(let j=i+1;j<bodies.length;j++) {
    const a=bodies[i], b=bodies[j], d=dist(a.pt,b.pt), min=contactDistance(a,b);
    if(d>=min) continue;
    const nx=d>1e-6?(a.pt.x-b.pt.x)/d:Math.cos(i), ny=d>1e-6?(a.pt.y-b.pt.y)/d:Math.sin(i);
    const push=Math.min(.12,(min-d)/2+.01)*Math.min(1,Math.max(0,dt)*12);
    travelStep(plan,a,nx*push,ny*push,bodies);
    travelStep(plan,b,-nx*push,-ny*push,bodies);
  }
}

/** Reservas de anéis de heróis diferentes também têm de respeitar o espaço físico. */
export const slotHasRoom = (p: Pt, heroPoints: readonly Pt[], claimed: readonly Pt[], radius: number) =>
  heroPoints.every(h=>dist(p,h)>=radius*2+.02-1e-8) &&
  claimed.every(q=>dist(p,q)>=radius*2+.02-1e-8);
