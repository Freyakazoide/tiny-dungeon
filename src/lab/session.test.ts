import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG, LabSession, parseConfig, overlapCount } from './session';

describe('Combat Lab isolado', () => {
  it('limita parâmetros e rejeita ids desconhecidos', () => {
    const c = parseConfig(new URLSearchParams('count=900&level=-5&floor=999&enemy=__proto__&hunt=invalida'));
    expect(c.count).toBe(20); expect(c.level).toBe(1); expect(c.floor).toBe(6); expect(c.enemy).toBe('skeleton'); expect(c.hunt).toBe('catacumbas');
  });
  it('cria o cenário controlado sem sobreposição inicial e com IDs estáveis', () => {
    const s = new LabSession(DEFAULT_CONFIG), state = s.engine.getSnapshot();
    expect(state.team).toEqual(['lab-hero-0','lab-hero-1','lab-hero-2']);
    expect(s.spawned).toBeGreaterThan(0); expect(s.spawned).toBeLessThanOrEqual(DEFAULT_CONFIG.count);
    expect(overlapCount(state)).toBe(0);
  });
  it('passo fixo, pausa e RNG restaurado', () => {
    const rng = Math.random, s = new LabSession(DEFAULT_CONFIG);
    s.advance(100); expect(s.steps).toBe(0); s.step(); expect(s.seconds).toBe(.05);
    s.paused=false; s.speed=.5; s.advance(100); expect(s.steps).toBe(2); expect(Math.random).toBe(rng);
  });
  it('mesma seed reproduz estado de combate em passos idênticos', () => {
    const a=new LabSession(DEFAULT_CONFIG), b=new LabSession(DEFAULT_CONFIG);
    for(let i=0;i<100;i++){a.step();b.step();}
    const snapshot=(s:LabSession)=>{const x=s.engine.getSnapshot();return {pos:x.run?.pos,monsters:x.monsters.map(m=>[m.uid,m.hp,m.x,m.y]),hp:x.characters.map(c=>c.hp),damage:x.analyzer.damage};};
    expect(snapshot(a)).toEqual(snapshot(b));
  });
  it('modo solo e sessões independentes', () => {
    const a=new LabSession({...DEFAULT_CONFIG,party:'solo'}), b=new LabSession(DEFAULT_CONFIG);
    expect(a.engine.getSnapshot().team).toHaveLength(1); a.step(); expect(b.steps).toBe(0); expect(b.engine.getSnapshot().team).toHaveLength(3);
  });
});
