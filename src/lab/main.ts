import { AUTO, Game, Scale } from 'phaser';
import { Game as Corridor } from '../game/scenes/Corridor';
import { Preloader } from '../game/scenes/Preloader';
import { heroRole } from '../game/run/world';
import { HUNTS } from '../game/data/hunts';
import { MONSTERS } from '../game/data/monsters';
import { STARTER_WEAPONS } from '../game/data/starter';
import { LabSession, configParams, parseConfig, overlapCount, STEP_MS } from './session';
import './lab.css';

const root = document.getElementById('lab-root')!;
if (!import.meta.env.DEV) { root.textContent = 'Laboratório disponível apenas em desenvolvimento.'; }
else {
  const config = parseConfig(new URLSearchParams(location.search)), lab = new LabSession(config);
  root.innerHTML = `<header><div><small>TINY DUNGEON / FASE 10.2E</small><h1>Laboratório de combate</h1><p>Instância isolada · sem persistência · simulação em passos de 50 ms</p></div><div><a href="./animations.html">Estúdio de animação</a> · <a href="./">Voltar ao jogo</a></div></header>
  <main><aside><form id="config"><h2>Cenário</h2><label>Modo<select name="mode"><option value="fixture">Encontro controlado</option><option value="natural">Hunt procedural</option></select></label>
  <label>Semente<input name="seed" type="number" min="0" max="2147483647" required></label><label>Hunt<select name="hunt"></select></label>
  <div class="two"><label>Andar (0–6)<input name="floor" type="number" min="0" max="6" required></label><label>Nível<input name="level" type="number" min="1" max="100" required></label></div>
  <label>Formação<select name="party"><option value="group">Grupo (3)</option><option value="solo">Solo</option></select></label>
  <label>Linha de frente (grupo)<select name="frontline"><option value="standard">Padrão: Aldric / Kael e Lyra atrás</option><option value="double">Dupla: Aldric e Lyra (espada) / Kael atrás</option></select></label><label>Arma / função inicial do primeiro herói<select name="weapon"></select></label><label>Inimigo<select name="enemy"></select></label>
  <label>Quantidade<input name="count" type="number" min="1" max="20" required></label><label class="check"><input name="rear" type="checkbox"> Emboscada por trás</label><label class="check"><input name="stopAfter" type="checkbox"> Encerrar após o encontro inicial</label>
  <button type="submit">Aplicar cenário / reiniciar</button></form><h2>Controles</h2><div class="two"><button id="play">Iniciar</button><button id="step">+50 ms</button></div>
  <label>Velocidade<select id="speed"><option>0.25</option><option>0.5</option><option selected>1</option><option>2</option><option>3</option></select></label>
  <label class="check"><input id="smooth" type="checkbox" checked> Suavização de movimento</label><label class="check"><input id="adaptive" type="checkbox" checked> Câmera adaptativa (zoom automático)</label><label class="check"><input id="reducedFx" type="checkbox"> Efeitos reduzidos</label><label class="check"><input id="debug" type="checkbox"> Depuração F3 (área segura, hitboxes, IA e vagas)</label><button id="copy">Copiar configuração</button><p id="notice" role="status"></p></aside>
  <section class="workspace"><div id="lab-arena"></div><div id="metrics" aria-live="off"></div><div id="party"></div><p class="hint">O modo controlado usa HP base dos monstros e tenta posicionar a quantidade solicitada sem colisão; por padrão encerra quando os inimigos iniciais morrem ou a equipe cai. Desmarque para continuar a hunt. Pausa congela poses e tweens; +50 ms avança a simulação e atualiza a pose do evento. Os sprites ainda são provisórios de duas poses. Suavização é apenas visual; desmarque para comparar com movimento direto. Câmera adaptativa usa zoom entre 0,70× e 1,65×; a opção desligada mantém 1×. F3 mostra a área útil já ajustada ao zoom. Arco usa a função à distância real; a colisão lógica usa tolerância de 0,02 célula (antes 0,08), portanto compare os valores com essa diferença. Sobreposição de caixas de sprite é estimativa, não colisão física.</p></section></main>`;
  const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const form = get<HTMLFormElement>('config');
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement;
  const fill = (name: string, options: [string,string][]) => { const select = field(name) as HTMLSelectElement; for (const [value,label] of options) select.add(new Option(label,value)); };
  fill('hunt', HUNTS.map(h => [h.id,h.name]));
  fill('enemy', Object.values(MONSTERS).map(m => [m.id,m.name]));
  fill('weapon', STARTER_WEAPONS.map(w => [w.id, ({ rusty_sword:'Espada', oak_bow:'Arco', knuckle_wraps:'Manoplas', apprentice_staff:'Cajado' } as Record<string,string>)[w.id] ?? w.id]));
  for (const [k,v] of Object.entries(config)) { const el = field(k); if (el instanceof HTMLInputElement && el.type === 'checkbox') el.checked = Boolean(v); else el.value = String(v); }
  form.addEventListener('submit', e => { e.preventDefault(); const q = new URLSearchParams(); new FormData(form).forEach((v,k) => q.set(k,String(v))); q.set('rear',String((field('rear') as HTMLInputElement).checked)); q.set('stopAfter',String((field('stopAfter') as HTMLInputElement).checked)); location.search = configParams(parseConfig(q)).toString(); });
  const scene = new Corridor(lab.engine, { advance: d => lab.advance(d), speed: () => lab.speed, paused: () => lab.paused, finished:()=>!!lab.finished, reducedFx:()=>get<HTMLInputElement>('reducedFx').checked, smooth:()=>get<HTMLInputElement>('smooth').checked, adaptive:()=>get<HTMLInputElement>('adaptive').checked, sample: (s,d) => lab.sampleVisual(s,d) });
  const game = new Game({ type: AUTO, parent: 'lab-arena', width: 1024, height: 640, backgroundColor: '#14110c', render: { pixelArt: true, antialias: false }, scale: { mode: Scale.RESIZE, autoCenter: Scale.NO_CENTER }, scene: [Preloader, scene] });
  const observer = new ResizeObserver(() => game.scale.refresh()); observer.observe(get('lab-arena'));
  const play = get<HTMLButtonElement>('play'), step = get<HTMLButtonElement>('step');
  play.onclick = () => { if (lab.finished) return; lab.paused = !lab.paused; play.textContent = lab.paused ? 'Continuar' : 'Pausar'; step.disabled = !lab.paused; };
  step.onclick = () => { if (lab.paused) lab.step(); };
  get<HTMLSelectElement>('speed').onchange = e => { lab.speed = Number((e.target as HTMLSelectElement).value); };
  get<HTMLInputElement>('debug').onchange = e => { if (scene.sys.isActive()) scene.setDebug((e.target as HTMLInputElement).checked); };
  get('copy').onclick = async () => { const value = JSON.stringify({ ...config, speed: lab.speed, stepMs: STEP_MS, elapsedSteps: lab.steps, result: lab.finished ?? 'running', peakOverlap:lab.peakOverlap, overlapSteps:lab.overlapSteps, overlapPairMs:lab.overlapPairMs, outsideHeroMs:lab.outsideHeroMs, peakSpritePairs:lab.peakSpritePairs, peakOffset:lab.peakOffset,peakFootLag:lab.peakFootLag,smooth:get<HTMLInputElement>('smooth').checked,adaptive:get<HTMLInputElement>('adaptive').checked,minZoom:Number.isFinite(lab.minZoom)?lab.minZoom:null,maxZoom:lab.maxZoom,outsideSafeHeroMs:lab.outsideSafeHeroMs,constrainedMs:lab.constrainedMs,detours:lab.engine.telemetry.detours,blocked:lab.engine.telemetry.blocked,animationPhases:scene.sys.isActive()?scene.animationCounts():{},effects:scene.sys.isActive()?scene.fxStats():{} }, null, 2); try { await navigator.clipboard.writeText(value); get('notice').textContent = 'Configuração copiada.'; } catch { get('notice').textContent = value; } };
  const timer = window.setInterval(() => {
    const s = lab.engine.getSnapshot(), a = s.analyzer, live = s.monsters.filter(m => m.alive).length, view = scene.sys.isActive() ? scene.labView() : undefined;
    if (lab.finished) { play.textContent = lab.finished === 'victory' ? 'Encontro concluído' : 'Equipe derrotada'; play.disabled = step.disabled = true; }
    const stats = [['Tempo simulado', lab.seconds.toFixed(2)+' s'], ['Passos', lab.steps], ['FPS', Math.round(game.loop.actualFps)], ['Inimigos vivos', live], ['Fixture inicial', config.mode === 'fixture' ? lab.spawned+'/'+config.count : '—'], ['Sobreposições lógicas', overlapCount(s)], ['Pico colisões lógicas',lab.peakOverlap], ['Passos com colisão',lab.overlapSteps], ['Colisão (par·s simulados)',(lab.overlapPairMs/1000).toFixed(2)], ['Heróis fora da área segura (centros)', view?.outsideSafe ?? '—'], ['Zoom atual',view?view.zoom.toFixed(2)+'×':'—'], ['Zoom mínimo / máximo',Number.isFinite(lab.minZoom)?lab.minZoom.toFixed(2)+' / '+lab.maxZoom.toFixed(2):'—'], ['Sprites fora da área útil',view?.safeSpriteCount??'—'], ['Limite de enquadramento (s)',(lab.constrainedMs/1000).toFixed(2)], ['Sprites fora da tela', view?.outsideViewport ?? '—'], ['Fora da tela (herói·s reais)',(lab.outsideHeroMs/1000).toFixed(2)], ['Pico pares de sprites sobrepostos',lab.peakSpritePairs], ['Pico offset visual (px)',lab.peakOffset.toFixed(2)], ['Atraso visual pés (px)',view?.maxFootLag.toFixed(2)??'—'], ['Pico atraso visual (px)',lab.peakFootLag.toFixed(2)], ['Eventos de dano', lab.damageEvents], ['Eventos FX', lab.fxCount], ['Trocas de alvo', lab.engine.telemetry.switches], ['Desvios de recuperação',lab.engine.telemetry.detours], ['Bloqueios abandonados',lab.engine.telemetry.blocked], ['Dano causado', a.damage], ['Andar atual', (s.run?.floor ?? 0)+1]];
    get('metrics').replaceChildren(...stats.map(([k,v]) => { const el=document.createElement('div'); const label=document.createElement('small'), value=document.createElement('strong'); label.textContent=String(k); value.textContent=String(v); el.append(label,value); return el; }));
    get('party').replaceChildren(...s.characters.filter(c=>s.team.includes(c.id)).map(c=>{ const el=document.createElement('div'); const p=s.run?.pos[c.id]; el.textContent=c.name+' · '+(c.row==='front'?'Frente':'Retaguarda')+' / '+heroRole(c)+' · Alvos em vaga: '+s.monsters.filter(m=>m.alive&&m.slot?.hero===c.id).length+' · HP '+Math.round(c.hp)+' · MP '+Math.round(c.mana)+' · '+(p ? p.x.toFixed(2)+', '+p.y.toFixed(2) : '—')+' · '+(s.run?.ai?.[c.id]?.state??'—')+(s.run?.ai?.[c.id]?.detour?' · DESVIO':'')+' · ANIMAÇÃO: '+(scene.sys.isActive()?scene.animationState(c.id):'—'); return el; }));
  }, 200);
  window.addEventListener('pagehide', () => { clearInterval(timer); observer.disconnect(); game.destroy(true); }, { once:true });
}
