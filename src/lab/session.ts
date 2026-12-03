import { RUN_CONFIG } from '../game/data/balance';
import { CONTACT_TOLERANCE } from '../game/run/collision';
import { GameEngine, initialState } from '../game/core/GameEngine';
import { DEFAULT_SPECS } from '../game/core/testing';
import { MONSTERS } from '../game/data/monsters';
import { HUNT_BY_ID } from '../game/data/hunts';
import { STARTER_WEAPONS } from '../game/data/starter';
import { RunPlan } from '../game/run/plan';
import { createRun, placeParty } from '../game/run/world';
import { dist, fits, RADIUS } from '../game/run/geom';
import { mulberry32 } from '../game/run/rng';
import { characterStats } from '../game/systems/progression';
import type { VisualSample } from '../game/presentation/actors/visualMotion';
import type { GameState } from '../game/core/types';

export const STEP_MS = 50;
export type LabConfig = { seed: number; hunt: string; floor: number; level: number; mode: 'natural' | 'fixture'; party: 'solo' | 'group'; frontline: 'standard' | 'double'; weapon: string; enemy: string; count: number; rear: boolean; stopAfter: boolean };
export const DEFAULT_CONFIG: LabConfig = { seed: 42, hunt: 'catacumbas', floor: 0, level: 7, mode: 'fixture', party: 'group', frontline:'standard', weapon: 'rusty_sword', enemy: 'skeleton', count: 5, rear: false, stopAfter: true };
const int = (value: string | null, fallback: number, min: number, max: number) => value === null || value.trim() === '' || !Number.isFinite(Number(value)) ? fallback : Math.max(min, Math.min(max, Math.trunc(Number(value))));
export function parseConfig(p: URLSearchParams): LabConfig {
  const hunt = p.get('hunt') ?? '', enemy = p.get('enemy') ?? '', weapon = p.get('weapon') ?? '';
  return { seed: int(p.get('seed'), 42, 0, 2147483647), hunt: Object.prototype.hasOwnProperty.call(HUNT_BY_ID, hunt) ? hunt : DEFAULT_CONFIG.hunt,
    floor: int(p.get('floor'), 0, 0, 6), level: int(p.get('level'), 7, 1, 100),
    mode: p.get('mode') === 'natural' ? 'natural' : 'fixture', party: p.get('party') === 'solo' ? 'solo' : 'group', frontline:p.get('frontline')==='double'?'double':'standard',
    weapon: STARTER_WEAPONS.some(w => w.id === weapon) ? weapon : DEFAULT_CONFIG.weapon,
    enemy: Object.prototype.hasOwnProperty.call(MONSTERS, enemy) ? enemy : DEFAULT_CONFIG.enemy, count: int(p.get('count'), 5, 1, 20), rear: p.get('rear') === 'true', stopAfter: p.get('stopAfter') !== 'false' };
}
export function configParams(c: LabConfig) { return new URLSearchParams(Object.entries(c).map(([k,v]) => [k, String(v)])); }

/** Math.random só é substituído durante uma chamada síncrona ao motor. FX são despachados fora deste escopo pela arena. */
export class LabSession {
  readonly engine: GameEngine;
  readonly config: LabConfig;
  private readonly rng: () => number;
  private accumulator = 0;
  steps = 0;
  speed = 1;
  paused = true;
  spawned = 0;
  fxCount = 0;
  damageEvents = 0;
  finished: 'victory' | 'defeat' | undefined;
  private fixtureIds = new Set<string>();
  overlapSteps = 0; peakOverlap = 0; overlapPairMs = 0;
  outsideHeroMs = 0; peakSpritePairs = 0; peakOffset = 0; peakFootLag=0; minZoom=Infinity; maxZoom=0; outsideSafeHeroMs=0; constrainedMs=0;
  sampleVisual(s: VisualSample, delta: number) {
    this.outsideHeroMs += s.outsideViewport * Math.min(100, Math.max(0, delta));
    this.peakSpritePairs = Math.max(this.peakSpritePairs, s.spritePairs); this.peakOffset = Math.max(this.peakOffset, s.maxOffset); this.peakFootLag=Math.max(this.peakFootLag,s.maxFootLag??0);
    if(s.zoom!==undefined){this.minZoom=Math.min(this.minZoom,s.zoom);this.maxZoom=Math.max(this.maxZoom,s.zoom);}
    const dt=Math.min(100,Math.max(0,delta));this.outsideSafeHeroMs+=(s.safeSpriteCount??0)*dt;this.constrainedMs+=s.constrained?dt:0;
  }
  constructor(config: LabConfig) {
    this.config = config;
    this.rng = mulberry32(config.seed);
    this.engine = new GameEngine(initialState(), 0);
    this.seeded(() => {
      const specs = DEFAULT_SPECS.map((s, i) => i === 0 ? { ...s, weaponId: config.weapon, row: STARTER_WEAPONS.find(w=>w.id===config.weapon)?.row ?? s.row } : i===2 && config.party==='group' && config.frontline==='double' ? { ...s, row:'front' as const, weaponId:'rusty_sword' } : { ...s });
      if (!this.engine.createParty(specs)) throw new Error('Não foi possível criar o grupo de laboratório.');
      const state = this.engine.getSnapshot();
      state.characters.forEach((c, i) => { c.id = 'lab-hero-' + i; c.profile.level = config.level; const stats = characterStats(c, state); c.hp = stats.maxHp; c.mana = stats.maxMana; });
      state.team = state.characters.slice(0, config.party === 'solo' ? 1 : 3).map(c => c.id);
      if (!this.engine.selectHunt(config.hunt)) throw new Error('Hunt inválida.');
      const selected = this.engine.getSnapshot(), run = createRun(selected, config.seed);
      run.floor = config.floor;
      if (config.mode === 'fixture') run.anchor = run.deepest = 10;
      this.engine.start();
      if (config.mode === 'fixture') this.fixture();
    });
    this.engine.onFx(fx => { this.fxCount++; if (fx.type === 'damage') this.damageEvents++; });
  }
  private seeded<T>(fn: () => T): T { const original = Math.random, enabled=RUN_CONFIG.enabled; Math.random = this.rng; RUN_CONFIG.enabled=true; try { return fn(); } finally { Math.random = original; RUN_CONFIG.enabled=enabled; } }
  private fixture() {
    const s = this.engine.getSnapshot(), run = s.run!, c = this.config, def = MONSTERS[c.enemy], plan = new RunPlan({ seed: run.seed, huntId: s.huntId, capped: true, floor: run.floor });
    plan.ensure(plan.indexAt(run.anchor)); placeParty(s, plan);
    const forward = plan.forwardAt(run.anchor), side = { x: -forward.y, y: forward.x }, center = plan.pathPoint(run.anchor), radius = def.boss ? RADIUS.boss : RADIUS.unit;
    const occupied = s.team.map(id => ({ pt: run.pos[id], r: RADIUS.unit }));
    for (let ahead = 2; ahead <= 12 && s.monsters.length < c.count; ahead += radius * 2 + .2) {
      for (const lateral of [0, -1, 1, -2, 2, -3, 3, -4, 4]) {
        if (s.monsters.length >= c.count) break;
        const direction = c.rear ? -1 : 1, offset = lateral * (radius * 2 + .2);
        const pt = { x: center.x + forward.x * ahead * direction + side.x * offset, y: center.y + forward.y * ahead * direction + side.y * offset };
        if (!fits(plan, pt.x, pt.y, radius) || occupied.some(o => dist(o.pt, pt) < o.r + radius + .05)) continue;
        occupied.push({ pt, r: radius });
        s.monsters.push({ uid: 'lab-foe-' + s.monsters.length, defId: def.id, hp: def.hp, maxHp: def.hp, cooldown: 1 / Math.max(.1, def.speed), alive: true, x: pt.x, y: pt.y, ambush: c.rear });
      }
    }
    this.spawned = s.monsters.length; this.fixtureIds = new Set(s.monsters.map(m=>m.uid)); run.open = this.spawned > 0;
    s.message = 'Fixture: ' + this.spawned + ' × ' + def.name;
  }
  step() {
    if (this.finished) return;
    this.seeded(() => this.engine.tick(STEP_MS)); this.steps++;
    const s = this.engine.getSnapshot(), n = overlapCount(s);
    if (n) this.overlapSteps++; this.peakOverlap = Math.max(this.peakOverlap,n); this.overlapPairMs += n * STEP_MS;
    if (this.config.mode === 'fixture' && this.config.stopAfter && this.fixtureIds.size) {
      if (s.status === 'recovering' || !s.characters.some(c => s.team.includes(c.id) && c.hp > 0)) this.finished = 'defeat';
      else if (!s.monsters.some(m=>m.alive && this.fixtureIds.has(m.uid))) this.finished = 'victory';
      if (this.finished) { this.paused = true; this.accumulator = 0; }
    }
  }
  advance(delta: number) {
    if (this.paused) return;
    this.accumulator += Math.min(100, Math.max(0, delta)) * this.speed;
    while (this.accumulator >= STEP_MS && !this.finished) { this.accumulator -= STEP_MS; this.step(); }
  }
  get seconds() { return this.steps * STEP_MS / 1000; }
}
export function overlapCount(s: GameState) {
  if (!s.run) return 0;
  const bodies = [...s.characters.filter(c => s.team.includes(c.id) && c.hp > 0 && s.run!.pos[c.id]).map(c => ({ pt: s.run!.pos[c.id], r: RADIUS.unit })),
    ...s.monsters.filter(m => m.alive && m.x !== undefined && m.y !== undefined).map(m => ({ pt: { x: m.x!, y: m.y! }, r: MONSTERS[m.defId].boss ? RADIUS.boss : RADIUS.unit }))];
  let n = 0;
  bodies.forEach((a, i) => bodies.slice(i + 1).forEach(b => { if (dist(a.pt, b.pt) < a.r + b.r - CONTACT_TOLERANCE) n++; }));
  return n;
}
