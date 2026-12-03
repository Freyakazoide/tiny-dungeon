import { GameObjects, Scene } from 'phaser';
import { feetDepth, intersects, outside, type Rect, type VisualSample } from '../presentation/actors/visualMotion';
import { retargetFeet, followFeet, footLag, stillGait, stepGait, type FootTrack, type Gait } from '../presentation/actors/locomotion';
import { familyFor, type Family } from '../presentation/animation/AnimationRegistry';
import { startAction, advanceAction, samplePose, directionTo, type Action, type Pose } from '../presentation/animation/AnimationController';
import { EventBus } from '../EventBus';
import type { CharacterDirection } from '../assets';
import { runtime } from '../rpg/runtime';
import type { GameEngine, GameFx } from '../core/GameEngine';
import type { Character, GameState } from '../core/types';
import { MONSTERS } from '../data/monsters';
import { HUNT_BY_ID } from '../data/hunts';
import { ART } from '../art/data';
import { ART_SCALE, CELL_PX } from '../art/geometry';
const BAR_W = 56;
import { obstacleArt } from '../data/obstacles';
import {cryptReady,cryptTexture,cryptTile,cryptObstacle,cryptBones} from '../art/catacombArt';
import {CryptLighting,type ShadowPoint} from '../presentation/lighting/CryptLighting';
import {lightForTile,type LightSource,type LightingMode} from '../presentation/lighting/lighting';
import { FALL_MS } from '../art/reactionFrames';
import { atlasFrame, ensureSpriteAtlas, importedAtlasFrame, pruneImportedTextures } from '../art/atlasTextures';
import {uiStore} from '../../ui/uiStore';
import {resolveHeroVisual} from '../art/heroVisual';
import {MONSTER_ART_REGISTRY,HERO_ART_REGISTRY,projectArtForMonster,importedFrameBounds,importedStandingHeight,type PersonalizedAtlas,type ProjectArtId} from '../art/importedAtlas';
import { lookKey, type Look } from '../art/look';
import { TOMBSTONE_TEXTURE, TRAP_TEXTURE, cellTexture, characterTexture, ensureLookTextures, monsterTexture, obstacleTexture, type CellKind } from '../art/textures';
import type { FxKind } from '../systems/spellFx';
import { CHUNK_LEN, FLOOR_CHUNKS, RunPlan } from '../run/plan';
import { relevantFoes } from '../run/camera';
import { newAdaptiveCamera, stepAdaptiveCamera, visibleRect, usableRect, normalizeInsets, hudPosition, phaserScroll, type Insets, type FrameRect } from '../run/adaptiveCamera';
import { aggroGroups, freeNear, homePoint, radiusOf, RADIUS, ringPoint } from '../run/world';
import { perp } from '../run/geom';
import { playAttackFx } from './effects';
import { FxTimeline } from '../presentation/fx/FxTimeline';
import {collectBoundFx} from '../presentation/fx/boundFx';
import {ImportedFxRenderer} from '../presentation/fx/ImportedFxRenderer';
import {spellArtPlan} from '../presentation/fx/spellArtCatalog';
import { drawCombatFx } from '../presentation/fx/drawCombatFx';
import { dominantDirection, stableDirection, type ArenaPoint } from './movement';

/**
 * Cena do corredor procedural. O mundo é uma grade de células de 64 px (x, y em células, y para baixo) e o mapa tem curvas de verdade: a
 * câmera segue o grupo livremente (um pouco à frente, na direção do caminho). Chão, parede e preenchimento de pedra cobrem a tela inteira;
 * só o que a câmera enxerga existe como objeto (reaproveitado ao andar). O tamanho do jogo acompanha a janela (modo RESIZE).
 */
type ActorMotion = { artBounds?:Rect; action?:Action; visualPose?:Pose; idleMs?:number; baseTint?:number; baseY: number; feet?: FootTrack; gait: Gait; idleFacing: CharacterDirection };
type HeroView = ActorMotion & { container: Phaser.GameObjects.Container; look: Look; key: string; weaponFamily?:Family; projectArtId?:ProjectArtId; prototypeKey?:string; body: Phaser.GameObjects.Sprite; name: Phaser.GameObjects.Text; direction: CharacterDirection; walking: boolean; dead?: boolean; fallMs?:number; last?: { x: number; y: number } };
type MonsterView = ActorMotion & { defId:string; importedAtlas?:PersonalizedAtlas; container: Phaser.GameObjects.Container; body: Phaser.GameObjects.Arc | Phaser.GameObjects.Sprite; name: Phaser.GameObjects.Text; hpBg: Phaser.GameObjects.Rectangle; hp: Phaser.GameObjects.Rectangle; art?: string; height: number; facing: CharacterDirection; barW: number; barDy: number; nameDy: number; big: boolean; last?: { x: number; y: number } };
const px = (v: number) => v * CELL_PX;

export class Game extends Scene {
  private heroes = new Map<string, HeroView>();
  private enemies = new Map<string, MonsterView>();
  private corpses:{sprite:GameObjects.Sprite;remaining:number}[]=[];
  private tiles = new Map<string, Phaser.GameObjects.Image>();
  private props = new Map<string, Phaser.GameObjects.Image>();
  private cryptLighting?:CryptLighting;
  private floatLanes = new Map<string, number>();
  private unsubscribe?: () => void;
  private unsubscribeFx?: () => void;
  private plan?: RunPlan;
  private planKey = '';
  private cam = newAdaptiveCamera();
  private frameView = {w:20,h:11};
  private frameInsets:Insets={left:.55,right:.55,top:.7,bottom:.9};
  private panelInset=0;
  private nextPanelMeasure=0;
  private dropHud!:Phaser.GameObjects.Container;
  private cameraNotice!:Phaser.GameObjects.Text;
  private camView = { w: 20, h: 11 };
  private title!: Phaser.GameObjects.Text;
  private status!: Phaser.GameObjects.Text;
  private banner!: Phaser.GameObjects.Container;
  private bannerText!: Phaser.GameObjects.Text;
  private bannerUntil = 0;
  private visualPaused = false;
  private debug?: Phaser.GameObjects.Graphics;
  private debugLabels: GameObjects.Text[] = [];
  private telegraph?: Phaser.GameObjects.Graphics;
  private shotsG?: Phaser.GameObjects.Graphics;
  private combatFxG?:Phaser.GameObjects.Graphics;
  private importedFx?:ImportedFxRenderer;
  private readonly combatFx=new FxTimeline();
  private focusG?: Phaser.GameObjects.Graphics;
  private stairsG?: Phaser.GameObjects.Graphics;
  /** a cena foi desligada/destruída: nada mais deve tocar nos objetos dela */
  private dead = false;

  private pendingFx: GameFx[] = [];
  private lastFxId=0;
  private phaseCounts:Record<string,number>={};
  private nextImportedPrune=0;
  constructor(private readonly engine: GameEngine, private readonly lab?: { advance: (delta: number) => void; speed: () => number; paused?: () => boolean; finished?:()=>boolean; reducedFx?:()=>boolean; newFx?:()=>boolean; lighting?:()=>LightingMode; warrior32?:()=>boolean; importedArt?:(family:Family)=>PersonalizedAtlas|undefined; importedMonster?:(id:ProjectArtId)=>PersonalizedAtlas|undefined; smooth?: () => boolean; adaptive?: () => boolean; sample?: (sample: VisualSample, delta: number) => void }) { super('Game'); }

  /** Usado pelo laboratório DEV; o F3 continua funcionando no jogo. */
  setDebug(enabled: boolean) {
    if (enabled && !this.debug) this.debug = this.add.graphics().setDepth(60);
    if (!enabled && this.debug) { this.debug.destroy(); this.debug = undefined; this.debugLabels.forEach(t => t.destroy()); this.debugLabels = []; }
  }
  labView() {
    const state = this.engine.getSnapshot(), area=usableRect(this.cam,this.frameView,this.cam.zoom,this.frameInsets);
    const toPx=(r:FrameRect):Rect=>({left:px(r.left),right:px(r.right),top:px(r.top),bottom:px(r.bottom)});
    const safe=toPx(area),viewport=toPx(visibleRect(this.cam,this.frameView,this.cam.zoom));
    const heroes = [...this.heroes.values()].filter(v => !v.dead), monsters = [...this.enemies.values()].filter(v => v.container.visible);
    const heroBounds = heroes.map(v=>this.actorBounds(v)), all = [...heroBounds, ...monsters.map(v=>this.actorBounds(v))];
    let spritePairs = 0; all.forEach((a, i) => all.slice(i+1).forEach(b => { if (intersects(a,b)) spritePairs++; }));
    const maxOffset = Math.max(0, ...[...heroes,...monsters].map(v => Math.hypot(v.body.x, v.body.y - v.baseY)));
    const maxFootLag=Math.max(0,...[...heroes,...monsters].map(v=>v.feet?footLag(v.feet):0));
    const outsideSafe = this.livingHeroPoints(state).filter(p => p.x < area.left || p.x > area.right || p.y < area.top || p.y > area.bottom).length;
    return { outsideSafe, outsideViewport: heroBounds.filter(b => outside(b,viewport)).length, spritePairs, maxOffset, maxFootLag, zoom:this.cam.zoom, constrained:this.cam.constrained, safeSpriteCount: heroBounds.filter(b => outside(b,safe)).length, viewport: { ...this.camView } };
  }

  create() {
    this.cameras.main.setBackgroundColor('#1b222b');
    this.title = this.add.text(20, 14, '', { fontFamily: 'Georgia', fontSize: '15px', color: '#f0d79a', stroke: '#0b0c0f', strokeThickness: 4 }).setScrollFactor(0).setDepth(100);
    this.status = this.add.text(0, 0, '', { fontSize: '14px', color: '#e7cf95', stroke: '#05070a', strokeThickness: 4, wordWrap: { width: 850 }, align: 'center' }).setOrigin(.5).setScrollFactor(0).setDepth(100);
    const bg = this.add.rectangle(0, 0, 470, 58, 0x0a0d12, .86).setStrokeStyle(2, 0xd1ad58, .8);
    this.bannerText = this.add.text(0, 0, '', { fontFamily: 'Georgia', fontSize: '19px', color: '#f1d796', align: 'center', stroke: '#050608', strokeThickness: 4 }).setOrigin(.5);
    this.banner = this.add.container(0, 0, [bg, this.bannerText]).setScrollFactor(0).setDepth(101).setVisible(false);
    this.dropHud=this.add.container(0,0).setScrollFactor(0).setDepth(100);
    this.cameraNotice=this.add.text(0,0,'',{fontSize:'12px',color:'#ffd48a',stroke:'#080b10',strokeThickness:4,align:'center'}).setOrigin(.5).setScrollFactor(0).setDepth(102).setVisible(false);
    this.input.keyboard?.on('keydown-F3', (e: KeyboardEvent) => { e.preventDefault(); this.setDebug(!this.debug); });
    this.telegraph = this.add.graphics().setDepth(3);
    this.shotsG = this.add.graphics().setDepth(40);
    this.combatFxG=this.add.graphics().setDepth(13);
    this.importedFx=new ImportedFxRenderer(this);
    this.stairsG = this.add.graphics().setDepth(1);   // escada do fim do andar, no chão
    this.cryptLighting=new CryptLighting(this);
    this.focusG = this.add.graphics().setDepth(4);   // abaixo dos bonecos: anéis no chão
    this.layoutHud();
    this.scale.on('resize', () => this.layoutHud());
    this.dead = false;
    this.unsubscribe = this.engine.subscribe(() => { if (!this.dead) this.renderState(); });
    this.unsubscribeFx = this.engine.onFx(fx => { if (!this.dead) this.pendingFx.push(fx) });
    if (import.meta.env.DEV) { (window as unknown as { __scene?: unknown }).__scene = this; (window as unknown as { __fx?: unknown }).__fx = (kind: FxKind, a: ArenaPoint, b: ArenaPoint) => playAttackFx(this, kind, a, b); }
    // Fechar o jogo (ex.: "apagar tudo" volta à criação e desmonta a arena) destrói a cena sem passar por 'shutdown': solta as
    // inscrições nos dois eventos, senão o estado novo mandaria escrever em textos já destruídos.
    const cleanup = () => { this.dead = true; this.unsubscribe?.(); this.unsubscribeFx?.(); this.heroes.clear(); this.enemies.clear(); this.corpses.length=0; this.tiles.clear(); this.props.clear(); this.cryptLighting=undefined; this.floatLanes.clear(); this.pendingFx.length = 0; this.combatFx.clear(); this.importedFx=undefined; this.debug = undefined; this.debugLabels = []; };
    this.events.once('shutdown', cleanup); this.events.once('destroy', cleanup);
    this.renderState();
    EventBus.emit('current-scene-ready', this);
  }
  private layoutHud() {
    const { width, height } = this.scale;
    const z=this.cam.zoom, viewport={w:width,h:height}, place=(o:Phaser.GameObjects.Text|Phaser.GameObjects.Container,x:number,y:number,scale=1)=>{const p=hudPosition({x,y},viewport,z);o.setPosition(p.x,p.y).setScale(scale/z);};
    const center=(width-Math.min(width*.45,this.panelInset))/2;
    place(this.title,20,14);place(this.status,center,height-22);
    this.status.setWordWrapWidth(Math.max(80,Math.min(850,width-this.panelInset-40)));
    place(this.banner,center,Math.max(65,height/2-120),Math.min(1,Math.max(.25,(width-this.panelInset-24)/470)));
    place(this.dropHud,0,0);place(this.cameraNotice,center,42);
  }

  update(_time: number, delta: number) {
    if (this.dead) return;
    if (this.lab) this.lab.advance(delta); else this.engine.advance(delta, runtime.huntSpeed);
    for(const fx of this.pendingFx.splice(0)) {
      if(fx.eventId!==undefined&&fx.eventId<=this.lastFxId)continue;
      if(fx.eventId!==undefined)this.lastFxId=fx.eventId;
      if(fx.mapKey&&fx.mapKey!==this.planKey)continue;
      this.animateFx(fx);
    }
    const playing = this.engine.getSnapshot().status === 'running' && !this.lab?.paused?.();
    const simMs=Math.min(100,Math.max(0,delta))*(this.lab?.speed() ?? runtime.huntSpeed);
    this.advanceFeet(simMs,!playing||this.lab?.smooth?.()===false);
    const finalVisual=!!this.lab?.finished?.();
    const deathDelta=playing||finalVisual||this.engine.getSnapshot().status==='recovering'&&!this.lab?.paused?.()?simMs:0;
    this.advanceActorMotion(playing?simMs:0,deathDelta);
    this.tickCorpses(deathDelta);
    const paused=this.engine.getSnapshot().status==='paused'||!!this.lab?.paused?.()&&!finalVisual;
    if(paused&&!this.visualPaused){this.tweens.pauseAll();this.anims.pauseAll();this.visualPaused=true;}
    else if(!paused&&this.visualPaused){this.tweens.resumeAll();this.anims.resumeAll();this.visualPaused=false;}
    this.drawWorld(this.engine.getSnapshot(), delta, paused);
    if (this.lab?.sample) this.lab.sample(this.labView(), playing ? delta : 0);
    this.drawTelegraphs(this.engine.getSnapshot());
    const reducedFx=this.lab?.reducedFx?.()??uiStore.getState().options.reduceMotion,newFx=this.lab?.newFx?.()!==false;
    const snapshot=this.engine.getSnapshot();
    if(this.combatFxG){const fallback=this.importedFx?.draw(this.combatFx.active,reducedFx,newFx)??this.combatFx.active;drawCombatFx(this.combatFxG,fallback,reducedFx);}
    const bound=collectBoundFx(snapshot,id=>this.focus(id),CELL_PX);
    const rendered=this.importedFx?.drawBound(bound,reducedFx,newFx);
    this.drawShots(snapshot,rendered);
    if(!paused)this.combatFx.tick(simMs);
    this.drawFocus(this.engine.getSnapshot());
    if (this.debug) this.drawDebug(this.engine.getSnapshot());
    if (this.bannerUntil && this.time.now > this.bannerUntil && this.engine.getSnapshot().status !== 'recovering') { this.bannerUntil = 0; this.banner.setVisible(false); }
  }

  /** Plano (puro) da run atual; sem run (parado), uma pré-visualização fixa da hunt. */
  private planFor(state: GameState) {
    const seed = state.run?.seed ?? 1, floor = state.run?.floor ?? 0, key = `${seed}:${state.huntId}:${floor}`;
    if (key !== this.planKey || !this.plan) { const first = !!this.plan; this.plan = new RunPlan({ seed, huntId: state.huntId, capped: true, floor }); this.planKey = key; this.clearWorld(); if (first && state.run) this.cameras.main.fadeIn(900, 0, 0, 0); }
    return this.plan;
  }
  private clearWorld() { this.cryptLighting?.reset(); this.importedFx?.clear(); this.combatFx.clear(); this.clearCorpses(); for (const t of this.tiles.values()) t.destroy(); for (const p of this.props.values()) p.destroy(); this.tiles.clear(); this.props.clear(); this.cam = newAdaptiveCamera(); for (const v of [...this.heroes.values(), ...this.enemies.values()]) { this.resetMotion(v); if('direction'in v)v.fallMs=undefined; v.feet=undefined; v.gait=stillGait(); v.last=undefined; } }
  /** Posição (x, y) de um herói: da run, ou a formação de parada na entrada. */
  private heroPos(state: GameState, c: Character, index: number) {
    const p = state.run?.pos[c.id]; if (p) return p;
    const plan = this.planFor(state); plan.ensure(0);
    const base = plan.pathPoint(c.row === 'back' ? 1 : 4), off = (index - (state.team.length - 1) / 2) * 1.25;
    return freeNear(plan, { x: base.x, y: base.y + off });
  }

  private livingHeroPoints(state: GameState) {
    return state.team.map(id => state.characters.find(c => c.id === id)).filter((c): c is Character => !!c && c.hp > 0).map((c, i) => state.run?.pos[c.id] ?? this.heroPos(state, c, i));
  }
  /** Câmera e blocos do que aparece na tela: chão, parede (com tocha) e pedra de preenchimento; obstáculos por cima. */
  private drawWorld(state: GameState, delta = 16, paused = false) {
    const plan = this.planFor(state), anchor = state.run?.anchor ?? 4, cam = this.cameras.main, { width, height } = this.scale;
    plan.ensure(plan.indexAt(anchor));
    // câmera: segue a ação (heróis vivos + inimigos relevantes) misturada com a âncora, com suavização e safe screen area (ver run/camera.ts)
    const here = plan.pathPoint(anchor), fwd = plan.forwardAt(anchor), heroes = this.livingHeroPoints(state), foes = state.monsters.filter(m => m.alive && m.x !== undefined).map(m => ({ x: m.x!, y: m.y! }));
    this.measurePanel();
    this.frameView={w:Math.max(1,width)/CELL_PX,h:Math.max(1,height)/CELL_PX};
    this.frameInsets=normalizeInsets(this.frameView,{left:.55,right:.55+this.panelInset/CELL_PX,top:.8,bottom:.9});
    const nearby=relevantFoes(heroes,foes), inCombat=nearby.length>0||!!state.run?.windups?.length;
    const toCells=(r:Rect,pad=0):FrameRect=>({left:r.left/CELL_PX-pad,right:r.right/CELL_PX+pad,top:r.top/CELL_PX-pad,bottom:r.bottom/CELL_PX+pad});
    // Inclui a posição renderizada e a posição de destino, com margem para nomes e reação de golpe.
    const heroBounds=[...this.heroes.values()].filter(v=>!v.dead).map(v=>toCells(this.framingBounds(v),.16));
    const foeBounds=state.monsters.filter(m=>m.alive&&m.x!==undefined&&nearby.some(p=>p.x===m.x&&p.y===m.y)).flatMap(m=>{const v=this.enemies.get(m.uid);return v?[toCells(this.framingBounds(v),.1)]:[];});
    stepAdaptiveCamera(this.cam,{anchor:here,fwd,heroes,foes,heroBounds,foeBounds,inCombat,view:this.frameView,insets:this.frameInsets,dt:delta/1000,speed:this.lab?.speed()??runtime.huntSpeed,enabled:this.lab?.adaptive?.()!==false});
    const z=this.cam.zoom;this.camView={w:this.frameView.w/z,h:this.frameView.h/z};
    const scroll=phaserScroll({x:px(this.cam.x),y:px(this.cam.y)},{w:width,h:height});
    cam.setZoom(z).setScroll(scroll.x,scroll.y);
    this.layoutHud();
    const visible=visibleRect(this.cam,this.frameView,z),safe=usableRect(this.cam,this.frameView,z,this.frameInsets);
    const missed=[...this.heroes.values()].filter(v=>!v.dead&&outside(toCells(this.actorBounds(v)),safe));
    this.cameraNotice.setVisible(missed.length>0&&this.cam.constrained).setText(missed.length?'Limite de enquadramento: '+missed.map(v=>v.name.text).join(', '):'');
    const huntId = state.huntId, x0=Math.floor(visible.left)-1,x1=Math.ceil(visible.right)+1,y0=Math.floor(visible.top)-1,y1=Math.ceil(visible.bottom)+1;
    const keep = new Set<string>(), propKeep = new Set<string>();
    const crypt=huntId==='catacumbas'&&cryptReady(this);
    const requested=this.lab?.lighting?.()??'full';
    const lighting:LightingMode=!crypt?'off':requested==='full'&&this.lab?.reducedFx?.()?'reduced':requested;
    const sources:LightSource[]=[];
    for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) {
      const kind = plan.cellKind(cx, cy); let tex: CellKind;
      if (kind) { const h = (cx * 7 + cy * 13) & 15; tex = h === 0 ? 'floor1' : h === 1 ? 'floor2' : h === 2 ? 'floor3' : 'floor0'; }
      else if (plan.cellKind(cx, cy + 1)) tex = ((cx * 5 + cy) % 9 + 9) % 9 === 0 ? 'torch' : 'wall';
      else tex = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]].some(([dx, dy]) => plan.cellKind(cx + dx, cy + dy)) ? 'top' : 'fill';
      const key = `${cx},${cy}`; keep.add(key);
      const tile=crypt?cryptTile(tex,cx,cy):undefined;
      const texture = tile?cryptTexture(tile):cellTexture(huntId, tex), have = this.tiles.get(key);
      const img=have??this.add.image(px(cx),px(cy),texture).setOrigin(0).setScale(ART_SCALE).setDepth(0);
      if(!have)this.tiles.set(key,img);else if(have.texture.key!==texture)have.setTexture(texture);
      const tint=lighting==='off'?0xffffff:kind?0xded6e2:0xe8e0ed;
      if(img.tintTopLeft!==tint)img.setTint(tint);
      if(tile&&lighting!=='off'){const light=lightForTile(tile,cx,cy,CELL_PX);if(light)sources.push(light);}
      if (kind === 3) {
        propKeep.add(key);
        if (!this.props.has(key)) this.props.set(key, this.add.image(px(cx), px(cy), TRAP_TEXTURE).setOrigin(0).setScale(ART_SCALE).setDepth(2));
      }
      if (kind === 2) {
        propKeep.add(key);
        if (!this.props.has(key)) { const tex2 = crypt?cryptTexture(cryptObstacle(cx,cy)):obstacleTexture(obstacleArt(huntId, { c: cx, r: cy })); if (this.textures.exists(tex2)) this.props.set(key, this.add.image(px(cx + .5), px(cy + 1), tex2).setOrigin(.5, 1).setScale(ART_SCALE).setDepth(feetDepth(px(cy + 1)))); }
      }
      if(crypt&&kind===1&&cryptBones(cx,cy)){
        propKeep.add(key);
        if(!this.props.has(key))this.props.set(key,this.add.image(px(cx+.5),px(cy+.94),cryptTexture('bones')).setOrigin(.5,1).setScale(ART_SCALE).setDepth(1));
      }
    }
    for (const [key, img] of this.tiles) if (!keep.has(key)) { img.destroy(); this.tiles.delete(key); }
    for (const [key, img] of this.props) if (!propKeep.has(key)) { img.destroy(); this.props.delete(key); }
    this.drawStairs(state, plan);
    if(lighting==='off'){this.cryptLighting?.clear();}
    else {
      const shadows:ShadowPoint[]=[];
      for(const v of this.heroes.values())if(!v.dead&&v.container.visible)shadows.push({x:v.container.x,y:v.container.y,big:false});
      for(const v of this.enemies.values())if(v.container.visible)shadows.push({x:v.container.x,y:v.container.y,big:v.big});
      for(const v of this.corpses)shadows.push({x:v.sprite.x,y:v.sprite.y,big:false,corpse:true});
      this.cryptLighting?.draw(sources,shadows,{left:px(visible.left),right:px(visible.right),top:px(visible.top),bottom:px(visible.bottom)},lighting,delta,paused);
    }
  }
  lightingStats(){return this.cryptLighting?.stats()??{lights:0,shadows:0,motes:0};}

  private actorBounds(v:HeroView|MonsterView):Rect {
    const x=v.container.x+v.body.x,y=v.container.y+v.body.y,w=v.body.displayWidth,h=v.body.displayHeight;
    if(v.artBounds)return {left:x+v.artBounds.left*ART_SCALE,right:x+v.artBounds.right*ART_SCALE,top:y+v.artBounds.top*ART_SCALE,bottom:y+v.artBounds.bottom*ART_SCALE};
    const ox=v.body instanceof GameObjects.Sprite?v.body.originX:.5,oy=v.body instanceof GameObjects.Sprite?v.body.originY:.5;
    return {left:x-w*ox,right:x+w*(1-ox),top:y-h*oy,bottom:y+h*(1-oy)};
  }
  private framingBounds(v:HeroView|MonsterView):Rect {
    const r=this.actorBounds(v),t=v.feet?.target,dx=t?t.x-v.container.x:0,dy=t?t.y-v.container.y:0;
    const labelTop=v.name.y-v.name.height/2,labelBottom=v.name.y+v.name.height/2;
    const l=Math.min(r.left,v.name.x-v.name.width/2),rr=Math.max(r.right,v.name.x+v.name.width/2),top=Math.min(r.top,labelTop),bottom=Math.max(r.bottom,labelBottom);
    return {left:l+Math.min(0,dx),right:rr+Math.max(0,dx),top:top+Math.min(0,dy),bottom:bottom+Math.max(0,dy)};
  }
  private measurePanel() {
    if(this.lab||this.time.now<this.nextPanelMeasure)return;
    this.nextPanelMeasure=this.time.now+250;
    const canvas=this.game.canvas.getBoundingClientRect(),panel=this.game.canvas.closest('.arena')?.querySelector('.session');
    const p=panel?.getBoundingClientRect();
    const intersects=p&&p.width>0&&p.height>0&&p.left<canvas.right&&p.right>canvas.left&&p.top<canvas.bottom&&p.bottom>canvas.top;
    this.panelInset=intersects&&canvas.width>0?Math.min(this.scale.width*.4,Math.max(0,canvas.right-p.left+8)*this.scale.width/canvas.width):0;
  }

  /** Escada do fim do andar: degraus descendo para o escuro; apagada até o chefe cair, depois acende. */
  private drawStairs(state: GameState, plan: RunPlan) {
    const g = this.stairsG; if (!g) return; g.clear(); if (!state.run) return;
    const st = plan.stairs(), lit = state.run.lastTrigger >= FLOOR_CHUNKS - 1 && !state.run.open && !state.monsters.some(m => m.alive), pulse = lit ? .75 + .25 * Math.sin(this.time.now / 300) : .5;
    const f = st.fwd, sd = { x: -f.y, y: f.x }, quad = (c: number, w: number, d: number, col: number, a: number) => { const o = (u: number, v: number) => ({ x: px(st.x + f.x * u + sd.x * v), y: px(st.y + f.y * u + sd.y * v) }); const a1 = o(c, -w), b1 = o(c + d, -w), c1 = o(c + d, w), d1 = o(c, w); g.fillStyle(col, a).fillTriangle(a1.x, a1.y, b1.x, b1.y, c1.x, c1.y).fillTriangle(a1.x, a1.y, c1.x, c1.y, d1.x, d1.y); };
    const crypt=state.huntId==='catacumbas'&&cryptReady(this);
    quad(-.4, 2.3, 4.2, crypt?0x17111e:0x0b0d12, 1);
    for (let k = 0; k < 5; k++) quad(-.2 + k * .7, 2 - k * .12, .62, lit ? (crypt?0xc5a77b:0xd8c27a) : (crypt?0x655260:0x6b6a62), (lit ? .95 : .8) - k * .13);
    if (lit) { g.lineStyle(3, 0xffe9a0, pulse).strokeCircle(px(st.x + f.x * 1.2), px(st.y + f.y * 1.2), px(2.6)); }
  }

  /** Golpes avisados: círculo vermelho no chão que enche até o dano cair (quem sair de dentro a tempo não apanha). */
  private drawTelegraphs(state: GameState) {
    const g = this.telegraph; if (!g) return; g.clear();
    for (const w of state.run?.windups ?? []) {
      const k = 1 - Math.max(0, w.t) / w.total, r = px(w.r);
      g.fillStyle(0xd23a2a, .16 + .12 * k).fillCircle(px(w.x), px(w.y), r);
      g.fillStyle(0xe85a3a, .22 + .2 * k).fillCircle(px(w.x), px(w.y), r * k);
      g.lineStyle(3, 0xff7a5a, .55 + .4 * k).strokeCircle(px(w.x), px(w.y), r);
    }
  }

  /** Leitura do combate (fora do F3): anel avermelhado no chão sob o alvo principal do grupo e anel duplo azul sob o invasor da backline (alvo de peel). Discreto, pulsa devagar. */
  private drawFocus(state: GameState) {
    const g = this.focusG; if (!g) return; g.clear();
    const run = state.run, f = run?.focus; if (!run || !f || state.status !== 'running') return;
    const pulse = .55 + .25 * Math.sin(this.time.now / 260);
    const ring = (uid: string | undefined, color: number, rings: number) => {
      const m = uid ? state.monsters.find(x => x.alive && x.uid === uid && x.x !== undefined) : undefined; if (!m) return;
      const v=this.enemies.get(m.uid), r = px(radiusOf(m)) + 3, cx = v?.container.x??px(m.x!), cy = (v?.container.y??(px(m.y!)+CELL_PX*.36))-CELL_PX*.06;
      for (let i = 0; i < rings; i++) g.lineStyle(i ? 1.5 : 2.5, color, pulse * (i ? .7 : 1)).strokeEllipse(cx, cy, (r + i * 5) * 2, (r + i * 5) * 1.1);
    };
    if (f.primaryId !== f.peelId) ring(f.primaryId, 0xff6a4a, 1);
    ring(f.peelId, 0x4ac8ff, 2);
  }
  /** Projéteis em voo (flechas, tiros): um traço claro com a ponta na posição atual. */
  private drawShots(state: GameState, rendered?:ReadonlySet<string>) {
    const g = this.shotsG; if (!g) return; g.clear();
    for(const sh of state.run?.shots??[]){
 if(rendered?.has('shot:'+sh.id))continue;
 const x=px(sh.x),y=px(sh.y),vx=sh.vx,vy=sh.vy,nx=-vy,ny=vx;
 g.lineStyle(2,0x6b4b30,.95).lineBetween(x-vx*19,y-vy*19,x,y);
 g.lineStyle(1,0xd9b77a,.9).lineBetween(x-vx*18,y-vy*18,x,y);
 g.fillStyle(0xe8e4d5,1).fillTriangle(x+vx*3,y+vy*3,x-vx*5+nx*3,y-vy*5+ny*3,x-vx*5-nx*3,y-vy*5-ny*3);
 g.lineStyle(1,0xc9b495,.9).lineBetween(x-vx*14,y-vy*14,x-vx*20+nx*3,y-vy*20+ny*3);
}
  }

  /** F3: corpos (círculos de colisão), anel de 8 vagas, vaga de cada monstro e uma linha de cada um até o herói que ele está atacando. */
  private drawDebug(state: GameState) {
    const g = this.debug!, run = state.run; g.clear(); if (!run) return;
    const team = state.team.map(id => state.characters.find(c => c.id === id)).filter((c): c is Character => !!c && c.hp > 0), colors = [0xf0c24b, 0x5fd0ff, 0xb48cff, 0x7be08a];
    const colorOf = (id: string) => colors[Math.max(0, team.findIndex(c => c.id === id)) % colors.length];
    const rank = aggroGroups(team);
    const sa = usableRect(this.cam,this.frameView,this.cam.zoom,this.frameInsets); g.lineStyle(2, 0x6ee7a8, .55).strokeRect(px(sa.left), px(sa.top), px(sa.right - sa.left), px(sa.bottom - sa.top));   // safe screen area
    team.forEach(c => {
      const p = run.pos[c.id]; if (!p) return; const col = colorOf(c.id), tier = rank.findIndex(gr => gr.includes(c));
      g.lineStyle(2, col, .95).strokeCircle(px(p.x), px(p.y), px(RADIUS.unit));
      for (let k = 0; k < 8; k++) { const q = ringPoint(p, k); g.lineStyle(1, col, tier === 0 ? .8 : .35).strokeCircle(px(q.x), px(q.y), px(RADIUS.unit)); }
    });
    this.drawDebugAi(state, team, colorOf);
    for (const m of state.monsters) {
      if (!m.alive || m.x === undefined || m.y === undefined) continue;
      g.lineStyle(2, 0xff5a4a, .95).strokeCircle(px(m.x), px(m.y), px(radiusOf(m)));
      if (m.slot) { const col = colorOf(m.slot.hero), hp = run.pos[m.slot.hero]; g.lineStyle(2, col, .9).lineBetween(px(m.x), px(m.y), px(m.slot.x), px(m.slot.y)); if (hp) g.lineStyle(1, col, .5).lineBetween(px(m.slot.x), px(m.slot.y), px(hp.x), px(hp.y)); g.fillStyle(col, 1).fillCircle(px(m.slot.x), px(m.slot.y), 4); }
    }
  }

  /** F3 (IA): por herói o estado, o alvo (linha), o destino guardado, o ponto de descanso e a zona de roam; no grupo, o alvo principal (anel vermelho) e o de peel (anel ciano). */
  private drawDebugAi(state: GameState, team: Character[], colorOf: (id: string) => number) {
    const g = this.debug!, run = state.run!, plan = this.plan; if (!plan) return;
    const side = perp(plan.forwardAt(run.anchor)), foeOf = (uid?: string) => uid ? state.monsters.find(m => m.alive && m.uid === uid && m.x !== undefined) : undefined;
    const ring = (uid: string | undefined, color: number, extra: number) => { const m = foeOf(uid); if (m) g.lineStyle(3, color, .95).strokeCircle(px(m.x!), px(m.y!), px(radiusOf(m) + extra)); };
    ring(run.focus?.primaryId, 0xff3b30, .35); ring(run.focus?.peelId, 0x30d5ff, .6);
    team.forEach((c, i) => {
      const p = run.pos[c.id], ai = run.ai?.[c.id]; if (!p) return; const col = colorOf(c.id), home = homePoint(plan, run.anchor, team, c, side);
      g.lineStyle(1, col, .5).strokeCircle(px(home.x), px(home.y), px(.35)); g.lineStyle(1, col, .25).strokeCircle(px(home.x), px(home.y), px(c.isTank ? 5 : c.row === 'back' ? 5.5 : 6));
      if (ai?.dest) { g.lineStyle(1, col, .7).lineBetween(px(p.x), px(p.y), px(ai.dest.x), px(ai.dest.y)); g.fillStyle(col, .9).fillRect(px(ai.dest.x) - 3, px(ai.dest.y) - 3, 6, 6); }
      if(ai?.detour){const q=ai.detour.pt;g.lineStyle(2,0x78efb0,.85).lineBetween(px(p.x),px(p.y),px(q.x),px(q.y));g.lineStyle(2,0x78efb0,.9).strokeCircle(px(q.x),px(q.y),7);}
      const t = foeOf(ai?.targetId); if (t) g.lineStyle(1, 0xff5a4a, .55).lineBetween(px(p.x), px(p.y), px(t.x!), px(t.y!));
      let label = this.debugLabels[i]; if (!label) { label = this.add.text(0, 0, '', { fontSize: '10px', color: '#ffffff', backgroundColor: '#000000aa' }).setDepth(61); this.debugLabels[i] = label; }
      const lock = ai && ai.targetLockUntil > (run.clock ?? 0) ? '🔒' : '';
      label.setText(`${c.name} ${ai?.state ?? '-'}${lock}${run.focus?.primaryId && ai?.targetId === run.focus.primaryId ? ' ★' : ''}`).setPosition(px(p.x) - 24, px(p.y) - 34).setVisible(true);
    });
    for (let i = team.length; i < this.debugLabels.length; i++) this.debugLabels[i].setVisible(false);
  }

  private renderState() {
    const state = this.engine.getSnapshot(), hunt = HUNT_BY_ID[state.huntId];
    this.planFor(state);
    const team = state.team.map(id => state.characters.find(c => c.id === id)).filter(Boolean) as Character[];
    this.title.setText(`${hunt?.name ?? ''}  ·  Ciclo ${state.cycle + 1}  ·  ${state.run ? `${Math.floor(state.run.anchor)} m  ·  trecho ${Math.floor(state.run.anchor / CHUNK_LEN) + 1}` : 'parado'}`);
    this.status.setText(state.message);
    if (state.status === 'recovering') { this.bannerText.setText(`EQUIPE DERROTADA\nRecuperação: ${Math.max(0, Math.ceil(state.transitionMs / 1000))}s`); this.banner.setVisible(true); }
    else if (!this.bannerUntil) this.banner.setVisible(false);

    for (const [id, v] of this.heroes) if (!team.some(c => c.id === id)) { v.container.destroy(true); v.name.destroy(); this.heroes.delete(id); }
    team.forEach((c, i) => {
      const pos = this.heroPos(state, c, i);
      let v = this.heroes.get(c.id); if (!v) { v = this.createHero(c); this.heroes.set(c.id, v); }
      if (v.key !== lookKey(c.look)) { v.look = ensureLookTextures(this, c.look, new Set([...this.heroes.values()].map(h => h.key))); v.key = lookKey(v.look); }
      const visual=resolveHeroVisual(c,!!this.lab||uiStore.getState().options.newHeroArt);
      v.projectArtId=visual.id;
      v.weaponFamily=visual.family==='unarmed'?'fist':visual.family==='unsupported'?familyFor({weaponId:visual.weapon}):visual.family;
      v.name.setText(`${c.name}${c.hp <= 0 ? '  ☠' : ''}`);
      if (c.hp <= 0 && !v.dead) { v.fallMs=v.feet?0:undefined;v.dead = true; this.resetMotion(v); v.feet=undefined; v.gait=stillGait(); v.body.stop(); if(v.fallMs===undefined)v.body.setTexture(TOMBSTONE_TEXTURE).setOrigin(.5,1).setAlpha(1); }   // lápide no lugar onde caiu
      else if (c.hp > 0 && v.dead) { v.dead = false; v.fallMs=undefined; this.resetMotion(v); v.feet=undefined; v.gait=stillGait(); v.direction=v.idleFacing='down'; v.last = undefined; }
      const first=!v.feet;
      v.feet=retargetFeet(v.feet,{x:px(pos.x),y:px(pos.y)+CELL_PX*.36},state.status!=='running'||!!v.dead);
      if(first||v.dead||state.status!=='running') this.setHeroPos(v,v.feet.position.x,v.feet.position.y);
      // parado, olha para o alvo da IA (travado por ~1 s) e só vira de lado depois de 0,6 s olhando para o outro lado (nada de virar esquerda/direita toda hora)
      const aiTarget = state.run?.ai?.[c.id]?.targetId, locked = aiTarget ? state.monsters.find(m => m.alive && m.uid === aiTarget && m.x !== undefined) : undefined;
      const foe = locked ?? state.monsters.filter(m => m.alive && m.x !== undefined).sort((a, b) => Math.hypot(a.x! - pos.x, a.y! - pos.y) - Math.hypot(b.x! - pos.x, b.y! - pos.y))[0];
      const fwd = this.plan?.forwardAt(state.run?.anchor ?? 4) ?? { x: -1, y: 0 };
      v.idleFacing=foe ? this.holdFacing(v, stableDirection({ x: px(pos.x), y: px(pos.y) }, { x: px(foe.x!), y: px(foe.y!) }, v.direction)) : dominantDirection({ x: 0, y: 0 }, fwd, 'left');
      if(first&&!v.dead) this.setHeroPose(v,v.idleFacing,1);
      v.last = { x: pos.x, y: pos.y };
    });

    const ids = new Set(state.monsters.filter(m => m.x !== undefined).map(m => m.uid));
    for (const [id, v] of this.enemies) if (!ids.has(id)) {
      if(v.container.visible&&this.pendingFx.some(fx=>fx.type==='death'&&fx.target===id&&fx.mapKey===this.planKey))this.spawnMonsterCorpse(v);
      this.destroyMonster(v); this.enemies.delete(id);
    }
    for (const m of state.monsters) {
      if (m.x === undefined || m.y === undefined) continue;
      let v = this.enemies.get(m.uid); if (!v) { v = this.createMonster(m.defId); this.enemies.set(m.uid, v); }
      const def = MONSTERS[m.defId], x = px(m.x), y = px(m.y) + CELL_PX * .36, first=!v.feet;
      v.feet=retargetFeet(v.feet,{x,y},!m.alive||state.status!=='running');
      if(first||!m.alive||state.status!=='running') this.setMonsterPos(v,v.feet.position.x,v.feet.position.y);
      v.hp.displayWidth = v.barW * Math.max(0, m.hp / m.maxHp);
      if(!m.alive&&!first&&v.container.visible)this.spawnMonsterCorpse(v);
      for (const o of [v.container, v.name, v.hpBg, v.hp]) o.setVisible(m.alive);
      if (!m.alive) this.resetMotion(v);
      v.name.setText(`${def.name}${m.statuses?.burn ? ` 🔥×${m.statuses.burn.stacks}` : ''}${m.statuses?.frozen ? ' ❄' : ''}${m.statuses?.stunned ? ' ✦' : ''}`);
      if (v.body instanceof GameObjects.Arc) v.body.setStrokeStyle(2, m.statuses?.frozen ? 0x8fd8ff : m.statuses?.burn ? 0xff8c3a : 0xf0e3cd);
      else if (v.art) {
        v.baseTint=m.statuses?.frozen ? 0x9fdcff : m.statuses?.burn ? 0xffb070 : 0xffffff;
        const hero = state.team.map(id => state.run?.pos[id]).filter((p): p is { x: number; y: number } => !!p).sort((a, b) => Math.hypot(a.x - m.x!, a.y - m.y!) - Math.hypot(b.x - m.x!, b.y - m.y!))[0];
        v.idleFacing=hero ? stableDirection({ x: px(m.x), y: px(m.y) }, { x: px(hero.x), y: px(hero.y) }, v.facing) : v.facing;
        if(first) {v.facing=v.idleFacing;v.body.setTexture(monsterTexture(v.art,v.facing,1));}
      }
      v.last = { x: m.x, y: m.y };
    }

  }

  private createHero(c: Character): HeroView {
    const look = ensureLookTextures(this, c.look, new Set([...this.heroes.values()].map(h => h.key)));
    const body = this.add.sprite(0, 0, characterTexture(look, 'left', 1)).setOrigin(.5, 1).setScale(ART_SCALE);
    const name = this.add.text(0, 0, '', { fontSize: '11px', color: '#fff', stroke: '#090b0e', strokeThickness: 4, align: 'center' }).setOrigin(.5);
    name.setDepth(21);
    return { container: this.add.container(0, 0, [body]), baseY: 0, gait:stillGait(), idleFacing:'left', look, key: lookKey(look), body, name, direction: 'left', walking: false };
  }
  /** Quem está parado só troca a direção para onde olha depois de 0,6 s pedindo a mesma troca. */
  private holdFacing(view: HeroView, want: CharacterDirection): CharacterDirection {
    const now = this.time.now, v = view as HeroView & { faceWant?: CharacterDirection; faceSince?: number };
    if (want === view.direction) { v.faceWant = undefined; return want; }
    if (v.faceWant !== want) { v.faceWant = want; v.faceSince = now; }
    return now - (v.faceSince ?? now) >= 600 ? want : view.direction;
  }
  private setHeroPose(view:HeroView,direction:CharacterDirection,pose:1|2) {
    view.direction=direction; view.walking=view.gait.walking;
    // A pose final é escolhida uma vez por frame no AnimationController.
    if(!view.visualPose){const texture=characterTexture(view.look,direction,pose);view.body.setTexture(texture).setOrigin(.5,1);}
  }
  private setHeroPos(v:HeroView,x:number,y:number) {
    v.container.setPosition(x,y).setDepth(feetDepth(y)); v.name.setPosition(x,y+13);
  }
  private advanceFeet(simMs:number,snap:boolean) {
    const advance=(v:HeroView|MonsterView,dead:boolean) => {
      if(!v.feet)return;
      const old=v.feet.position, next=followFeet(v.feet,simMs,snap||dead);
      v.feet=next;
      const dx=next.position.x-old.x,dy=next.position.y-old.y,travel=Math.hypot(dx,dy);
      // No modo sem suavização, a marcha usa o deslocamento lógico do quadro; pausa não anima.
      v.gait=stepGait(v.gait,travel,simMs,dead||this.engine.getSnapshot().status!=='running'||!!this.lab?.paused?.()||travel<.001);
      const direction=v.gait.walking&&travel>1e-6?stableDirection({x:0,y:0},{x:dx/travel*10,y:dy/travel*10},'direction' in v?v.direction:v.facing):v.idleFacing;
      if('direction' in v){this.setHeroPos(v,next.position.x,next.position.y);if(!dead)this.setHeroPose(v,direction,v.gait.pose);}
      else {this.setMonsterPos(v,next.position.x,next.position.y);if(!dead&&v.art&&v.body instanceof GameObjects.Sprite){v.facing=direction;}}
    };
    for(const v of this.heroes.values())advance(v,!!v.dead);
    for(const v of this.enemies.values())advance(v,!v.container.visible);
  }
  private artTop(id: string) { const g = ART.sprites.monstros[id]?.down_1; if (!g) return 0; const row = g.findIndex(r => r.some(k => k !== '.')); return Math.max(0, row) * ART_SCALE; }
  private createMonster(defId: string): MonsterView {
    const def = MONSTERS[defId], art = ART.meta.find(m => m.tipo === 'monstro' && m.monstroId === defId), big = art?.celulas === '2x2' || (!!def.boss && !art);
    if (art) {
      const h = art.altura * ART_SCALE - this.artTop(art.id), barW = big ? 100 : BAR_W;
      const body = this.add.sprite(0, 0, monsterTexture(art.id, 'right', 1)).setOrigin(.5, 1).setScale(ART_SCALE);
      const hpBg = this.add.rectangle(0, 0, barW, 9, 0x35171b, .95).setOrigin(0, .5).setDepth(5), hp = this.add.rectangle(0, 0, barW, 7, 0xd45a5f).setOrigin(0, .5).setDepth(6);
      const name = this.add.text(0, 0, def.name, { fontSize: '11px', color: '#fff', stroke: '#090b0e', strokeThickness: 4 }).setOrigin(.5).setDepth(6);
      return { defId, container: this.add.container(0, 0, [body]), baseY: 0, gait:stillGait(), idleFacing:'right', body, name, hpBg, hp, art: art.id, height: h, facing: 'right', barW, barDy: -h - 8, nameDy: -h - 22, big };
    }
    const radius = big ? 38 : 24, barW = big ? 100 : BAR_W;
    const hpBg = this.add.rectangle(0, 0, barW, 9, 0x35171b, .95).setOrigin(0, .5).setDepth(5), body = this.add.circle(0, 0, radius, def.color).setStrokeStyle(2, 0xf0e3cd).setDepth(5);
    const name = this.add.text(0, 0, def.name, { fontSize: '11px', color: '#fff', stroke: '#090b0e', strokeThickness: 4 }).setOrigin(.5).setDepth(6), hp = this.add.rectangle(0, 0, barW, 7, 0xd45a5f).setOrigin(0, .5).setDepth(6);
    body.setPosition(0, -radius);
    return { defId, container: this.add.container(0, 0, [body]), baseY: -radius, gait:stillGait(), idleFacing:'right', body, name, hpBg, hp, height: radius * 2, facing: 'right', barW, barDy: -radius - 14, nameDy: radius + 10, big };
  }
  private setMonsterPos(v: MonsterView, x: number, y: number) {
    v.container.setPosition(x, y).setDepth(feetDepth(y));
    const by = v.art ? y : y - v.height / 2;
    v.hpBg.setPosition(x - v.barW / 2, by + v.barDy).setDepth(20); v.hp.setPosition(x - v.barW / 2, by + v.barDy).setDepth(21); v.name.setPosition(x, by + v.nameDy).setDepth(21);
  }
  private mainHeroAtlas(id:ProjectArtId|undefined):PersonalizedAtlas|undefined{
    if(!uiStore.getState().options.newHeroArt)return;return id?(this.registry.get(HERO_ART_REGISTRY) as Map<ProjectArtId,PersonalizedAtlas>|undefined)?.get(id):undefined;
  }
  private monsterAtlas(defId:string):PersonalizedAtlas|undefined {
    const id=projectArtForMonster(defId);if(!id)return;
    if(this.lab)return this.lab.importedMonster?.(id);
    return (this.registry.get(MONSTER_ART_REGISTRY) as Map<ProjectArtId,PersonalizedAtlas>|undefined)?.get(id);
  }
  /** Cadáver não pertence ao mapa de atores: não entra em hitbox, alvo, câmera ou telemetria lógica. */
  private spawnMonsterCorpse(v:MonsterView){
    const a=this.monsterAtlas(v.defId);if(!a)return;
    const pose=samplePose({walking:false,walkPose:1,dead:true,fallProgress:1});
    const f=importedAtlasFrame(this,a,v.facing,pose,undefined,'creature');if(!f||!f.frame.id.endsWith('_death'))return;
    if(this.corpses.length>=32)this.corpses.shift()?.sprite.destroy();
    const sprite=this.add.sprite(v.container.x,v.container.y,f.key,f.frame.id).setOrigin(f.frame.anchor.x/f.frame.w,f.frame.anchor.y/f.frame.h).setScale(ART_SCALE).setDepth(feetDepth(v.container.y)-.01);
    this.corpses.push({sprite,remaining:900});
  }
  private tickCorpses(delta:number){
    if(delta<=0)return;
    for(let i=this.corpses.length-1;i>=0;i--){const c=this.corpses[i];c.remaining-=Math.min(delta,300);
      if(c.remaining<=0){c.sprite.destroy();this.corpses.splice(i,1);}else c.sprite.setAlpha(Math.min(1,c.remaining/360));
    }
  }
  private clearCorpses(){for(const c of this.corpses)c.sprite.destroy();this.corpses.length=0;}
  private destroyMonster(v: MonsterView) { v.container.destroy(true); v.name.destroy(); v.hpBg.destroy(); v.hp.destroy(); }

  private focus(id?: string): ArenaPoint | undefined {
    if (!id) return undefined;
    const hero = this.heroes.get(id); if (hero) return { x: hero.container.x, y: hero.container.y - hero.body.displayHeight * .45 };
    const m = this.enemies.get(id); return m ? { x: m.container.x, y: m.container.y - m.height / 2 } : undefined;
  }
  private actor(id?: string) { return id ? this.heroes.get(id) ?? this.enemies.get(id) : undefined; }
  private resetMotion(v:HeroView|MonsterView) {
    v.action=undefined;v.visualPose=undefined;v.artBounds=undefined;v.body.setPosition(0,v.baseY).setRotation(0);
    if(v.body instanceof GameObjects.Sprite)v.body.setScale(ART_SCALE).setTint(v.baseTint??0xffffff);
  }
  private advanceActorMotion(delta:number,deathDelta:number){
    const state=this.engine.getSnapshot();
    const apply=(id:string,v:HeroView|MonsterView,dead:boolean)=>{
      const w=state.run?.windups?.find(w=>w.src===id),a=v.action;
      const center=this.focus(id)??{x:v.container.x,y:v.container.y};
      const windup=w?{progress:1-w.t/Math.max(.001,w.total),family:(w.role==='archer'?'bow':w.role==='caster'?'spell':'heavy') as Family,direction:directionTo(center,{x:px(w.x),y:px(w.y)})}:undefined;
      // Amostra antes de avançar para nunca perder o primeiro quadro do golpe em 3×.
      const falling=dead&&'direction'in v&&v.fallMs!==undefined;
      const pose=samplePose({action:a,windup,walking:v.gait.walking,walkPose:v.gait.pose,dead,evading:state.run?.ai?.[id]?.state==='evade',fallProgress:falling?(v.fallMs??0)/FALL_MS:undefined});
      if('direction'in v&&!pose.family)pose.family=v.weaponFamily;
      if(pose.phase==='walk'||pose.phase==='evade')pose.progress=v.gait.phase/2;
      if(pose.phase==='idle'){v.idleMs=((v.idleMs??0)+delta)%1200;pose.progress=v.idleMs/1200;}else v.idleMs=0;
      if(v.visualPose?.phase!==pose.phase)this.phaseCounts[pose.phase]=(this.phaseCounts[pose.phase]??0)+1;
      v.visualPose=pose;
      let authored=false;v.artBounds=undefined;
      v.body.setPosition(pose.offset.x,v.baseY+pose.offset.y).setRotation(pose.rotation);
      if(v.body instanceof GameObjects.Sprite){
        const facing=a&&a.kind==='release'&&(Math.abs(a.direction.x)+Math.abs(a.direction.y)>.001)?dominantDirection({x:0,y:0},a.direction,'direction'in v?v.direction:v.facing):windup?dominantDirection({x:0,y:0},windup.direction,'direction'in v?v.direction:v.facing):'direction'in v?v.direction:v.facing;
        if(!dead||falling){
          const spec='direction'in v?{kind:'personagens' as const,id:v.look.body,look:v.look}:v.art?{kind:'monstros' as const,id:v.art}:undefined;
          const swordHero='direction'in v&&v.look.body==='squire'&&v.weaponFamily==='sword';
          const equipped='direction'in v&&v.look.body==='squire'?v.weaponFamily:undefined;
          const imported='direction'in v?(equipped?(this.lab?this.lab.importedArt?.(equipped):this.mainHeroAtlas(v.projectArtId)):undefined):this.monsterAtlas(v.defId);
          const experimental=swordHero&&!!this.lab?.warrior32?.()&&!imported;
          if(experimental&&spec&&'direction'in v&&v.prototypeKey!==v.key){ensureSpriteAtlas(this,spec,true);v.prototypeKey=v.key;}
          const frame=imported?importedAtlasFrame(this,imported,facing,pose,'direction'in v?v.look:undefined,'direction'in v?equipped:'creature'):spec?(experimental?atlasFrame(this,spec,facing,pose,true):undefined)??atlasFrame(this,spec,facing,pose):undefined;
          if(frame){
            authored=frame.frame.authored;
            if(v.body.texture.key!==frame.key||v.body.frame.name!==frame.frame.id)v.body.setTexture(frame.key,frame.frame.id);
            v.body.setOrigin(frame.frame.anchor.x/frame.frame.w,frame.frame.anchor.y/frame.frame.h);
            if(imported)v.artBounds=importedFrameBounds(imported,frame.frame);
            if(!('direction'in v)&&v.art){
              if(v.importedAtlas!==imported){v.importedAtlas=imported;const meta=ART.meta.find(m=>m.tipo==='monstro'&&m.id===v.art);v.height=imported?importedStandingHeight(imported)*ART_SCALE:(meta?meta.altura*ART_SCALE-this.artTop(v.art):v.height);}
              const top=Math.min(-v.height,(v.artBounds?.top??0)*ART_SCALE);v.barDy=top-8;v.nameDy=top-22;this.setMonsterPos(v,v.container.x,v.container.y);
            }
          }else if(!dead){
            const tex='direction'in v?characterTexture(v.look,facing,pose.pose):v.art?monsterTexture(v.art,facing,pose.pose):undefined;
            if(tex&&v.body.texture.key!==tex)v.body.setTexture(tex);
            v.body.setOrigin(.5,1);
          }
        }
        if(authored)v.body.setPosition(0,v.baseY).setRotation(0);
        v.body.setScale(ART_SCALE*(authored?1:pose.scaleX),ART_SCALE*(authored?1:pose.scaleY)).setTint(pose.flash?0xffc4ad:v.baseTint??0xffffff);
      }
      if(falling&&'direction'in v){v.fallMs=(v.fallMs??0)+deathDelta;if(v.fallMs>=FALL_MS){v.fallMs=undefined;v.body.setTexture(TOMBSTONE_TEXTURE).setOrigin(.5,1).setPosition(0,v.baseY).setRotation(0).setScale(ART_SCALE);}}
      else if(dead&&'direction'in v&&v.body.texture.key!==TOMBSTONE_TEXTURE)v.body.setTexture(TOMBSTONE_TEXTURE).setOrigin(.5,1).setScale(ART_SCALE);
      v.action=dead?undefined:advanceAction(a,delta);
    };
    for(const [id,v] of this.heroes)apply(id,v,!!v.dead);
    for(const [id,v] of this.enemies)apply(id,v,!v.container.visible);
    if(this.time.now>=this.nextImportedPrune){this.nextImportedPrune=this.time.now+1000;const active=new Set<string>();for(const v of [...this.heroes.values(),...this.enemies.values()])if(v.body instanceof GameObjects.Sprite)active.add(v.body.texture.key);for(const v of this.corpses)active.add(v.sprite.texture.key);pruneImportedTextures(this,active);}
  }
  animationState(id:string){const v=this.actor(id);return (v?.visualPose?.phase??'idle')+(v?.body instanceof GameObjects.Sprite?' / '+v.body.frame.name:'');}
  animationCounts(){return {...this.phaseCounts};}
  fxStats(){return {active:this.combatFx.active.length,peak:this.combatFx.peak,dropped:this.combatFx.dropped,...this.importedFx?.stats()};}
  private react(id:string|undefined,kind:Action['kind'],family:Family,source:ArenaPoint,target?:ArenaPoint){
    const v=this.actor(id);
    if(!v||('dead'in v&&v.dead)||!v.container.visible)return;
    // Preserve the boss's committed sword sweep against repeated hit/guard events. Damage and FX still occur.
    if('defId'in v&&v.defId==='bone_king'){
      if((kind==='hit'||kind==='guard')&&v.action?.kind==='release')return;
      if(kind==='release'&&family==='creature')family='heavy';
    }
    v.action=startAction(v.action,kind,family,directionTo(source,target));
  }
  private floatText(lane: string, x: number, y: number, text: string, color: string, critical=false) {
    const offset = (this.floatLanes.get(lane) ?? 0) % 3; this.floatLanes.set(lane, offset + 1);
    const label = this.add.text(x + (offset - 1) * 16, y - offset * 13, text, { fontFamily: 'Arial Black', fontSize: critical?'17px':'14px', color, stroke: '#08090b', strokeThickness: 5 }).setOrigin(.5).setDepth(30);
    this.tweens.add({ targets: label, y: label.y - 38, alpha: 0, duration: 850, ease: 'Cubic.easeOut', onComplete: () => label.destroy() });
  }
  private pushCombatFx(e:Parameters<FxTimeline['push']>[0]){this.combatFx.push(e,this.lab?.newFx?.()===false?undefined:this.importedFx?.duration(e));}
  private animateFx(fx: GameFx) {
    const art=fx.spellId?spellArtPlan(fx.spellId):undefined;
    const fromPoint=(p?:ArenaPoint)=>p?{x:px(p.x),y:px(p.y)-10}:undefined;
    const source=this.focus(fx.source)??fromPoint(fx.sourcePoint),target=this.focus(fx.target)??fromPoint(fx.targetPoint);
    if((fx.type==='attack'||fx.type==='release')&&source){
      const family=familyFor({...fx,monster:fx.animation==='monster'||!!fx.source&&this.enemies.has(fx.source)});
      this.react(fx.source,'release',family,source,target);
      // Projétil lógico é desenhado por drawShots. Demais ataques usam efeito de execução sem voo fictício.
      if(!fx.shot){
        if(art?.kind==='shield'||art?.kind==='regen'||art?.kind==='buff'){
          for(const id of new Set(fx.targets??(fx.target?[fx.target]:[]))){const at=this.focus(id)??(id===fx.target?target:undefined);if(at)this.pushCombatFx({type:'release',kind:fx.fx??'ice',artFamily:art.family,artStage:'apply',at,from:source});}
        }else if(art?.kind!=='heal')this.pushCombatFx({type:'release',kind:fx.fx??'slash',artFamily:art?.family,at:target??source,from:source});
      }
    }
    if(fx.type==='damage'&&target){
      const amount=fx.value??0;
      const victim=this.actor(fx.target),family=victim&&'direction'in victim?victim.weaponFamily??'sword':'creature';
      if(amount>0){this.react(fx.target,'hit',family,target,source);this.pushCombatFx({type:'impact',kind:fx.fx??art?.current??'physical',artFamily:art?.family,at:target,from:source,critical:fx.critical});}
      else if(fx.barrier){this.react(fx.target,'guard',family,target,source);this.pushCombatFx({type:'guard',kind:'ice',at:target});}
      if(amount>0&&fx.barrier)this.pushCombatFx({type:'guard',kind:'ice',at:target});
      if(amount>0||fx.barrier)this.floatText(fx.target??'',target.x,target.y-42,fx.barrier&&!amount?'ABSORVIDO':fx.critical?`CRÍT. -${amount}`:`-${amount}`,fx.critical?'#ffd078':amount>0?'#ff9b8b':'#a5e7f0',!!fx.critical);
    }
    if(fx.type==='heal'&&target){this.pushCombatFx({type:'heal',kind:'holy',at:target});this.floatText(fx.target??'',target.x,target.y-42,`+${fx.value??0}`,'#82f0aa');}
    if(fx.type==='revive'&&target){const v=this.actor(fx.target);if(v){this.resetMotion(v);this.react(fx.target,'revive','direction'in v?v.weaponFamily??'sword':'creature',target);}this.pushCombatFx({type:'revive',kind:'holy',at:target});this.floatText(fx.target??'revive',target.x,target.y-30,fx.text??'Revive!','#ffe9a0');}
    if(fx.type==='death'&&target){const v=this.actor(fx.target);if(v&&!('direction'in v))this.resetMotion(v);this.combatFx.push({type:'death',kind:'physical',at:target});}
    if (fx.type === 'drop' && fx.text) { const l = this.add.text(this.scale.width / 2, this.scale.height - 60, fx.text, { fontFamily: 'Arial Black', fontSize: '15px', color: '#ffd36e', stroke: '#08090b', strokeThickness: 5 }) .setOrigin(.5); this.dropHud.add(l); this.tweens.add({ targets: l, y: l.y - 30, alpha: 0, duration: 1400, onComplete: () => l.destroy() }); }
    if ((fx.type === 'stairs' || fx.type === 'wave') && fx.text) { this.bannerText.setText(fx.text); this.banner.setVisible(true).setAlpha(1); this.bannerUntil = this.time.now + (fx.type === 'wave' ? 1600 : 2200); }
    if (fx.type === 'recovery') { this.bannerUntil = 0; }
  }
}
