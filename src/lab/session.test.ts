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

describe('Métricas e término de fixture', () => {
  it('termina quando o inimigo inicial é derrotado e não avança mais', () => {
    const lab = new LabSession({...DEFAULT_CONFIG,count:1,stopAfter:true});
    const m = lab.engine.getSnapshot().monsters[0]; expect(m).toBeDefined(); m.alive=false; m.hp=0;
    lab.step(); expect(lab.finished).toBe('victory'); expect(lab.paused).toBe(true);
    const steps=lab.steps; lab.step(); expect(lab.steps).toBe(steps);
  });
  it('registra picos e tempo visual separadamente de tempo simulado', () => {
    const lab = new LabSession(DEFAULT_CONFIG);
    lab.sampleVisual({outsideSafe:0,outsideViewport:2,spritePairs:3,maxOffset:5},50);
    lab.sampleVisual({outsideSafe:0,outsideViewport:0,spritePairs:1,maxOffset:2},50);
    expect(lab.outsideHeroMs).toBe(100); expect(lab.peakSpritePairs).toBe(3); expect(lab.peakOffset).toBe(5);
  });
});

import { RUN_CONFIG } from '../game/data/balance';
import { heroRole } from '../game/run/world';
describe('Fixture real de corredor e marcha', () => {
  it('restaura configuração global e não mistura ondas antigas na fixture', () => {
    const old=RUN_CONFIG.enabled; RUN_CONFIG.enabled=false;
    try {
      const lab=new LabSession({...DEFAULT_CONFIG,count:1});
      expect(lab.engine.getSnapshot().monsters.map(m=>m.uid)).toEqual(['lab-foe-0']);
      lab.step(); expect(RUN_CONFIG.enabled).toBe(false);
    } finally { RUN_CONFIG.enabled=old; }
  });
  it('arqueiro solo é ranged, não tanque', () => {
    const lab=new LabSession({...DEFAULT_CONFIG,party:'solo',weapon:'oak_bow'});
    const c=lab.engine.getSnapshot().characters[0];
    expect(c.isTank).toBe(false); expect(heroRole(c)).toBe('ranged');
  });
  it('não marcha para o próximo trecho com inimigo quase morto e próximo', () => {
    const lab=new LabSession({...DEFAULT_CONFIG,party:'solo',count:1});
    const s=lab.engine.getSnapshot(), hero=s.characters[0], m=s.monsters[0];
    expect(m).toBeDefined(); m.hp=m.maxHp*.1; m.cooldown=99;
    for(const id of hero.spellSlots) hero.cooldowns[id]=99; hero.cooldowns.basic=99;
    const anchor=s.run!.anchor;
    for(let i=0;i<10;i++) lab.step();
    expect(lab.engine.getSnapshot().run!.anchor).toBeCloseTo(anchor,8);
  });
});

it('preset duplo tem duas espadas na frente e arqueiro atrás',()=>{
  const lab=new LabSession({...DEFAULT_CONFIG,frontline:'double'}), s=lab.engine.getSnapshot();
  expect(s.characters.filter(c=>s.team.includes(c.id)&&c.row==='front').map(c=>c.name)).toEqual(['Aldric','Lyra']);
  expect(heroRole(s.characters[1])).toBe('ranged');
  expect(s.characters[2].equipment.weapon).toBe('rusty_sword');
});
