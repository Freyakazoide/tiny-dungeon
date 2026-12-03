import {buildWarriorAtlas} from '../game/art/warriorPrototype';
import {ART} from '../game/art/data';
import {recolorRaster} from '../game/art/colorMask';
import {PROJECT_ART,projectArtId,type PersonalizedAtlas} from '../game/art/importedAtlas';
import {defaultLookFor,LOOK_REGIONS,resolveOption,type Look} from '../game/art/look';
import {buildSpriteAtlas,atlasMetadata,resolveClip,frameAt,clipDuration,ATLAS_DIRECTIONS,type Atlas} from '../game/art/animationAtlas';
import {rasterToCanvas,type SpriteSpec,type Direction} from '../game/art/render';
import type {ActionPhase,Family} from '../game/presentation/animation/AnimationRegistry';
import {mountImportPanel,manifestTemplate} from './importPanel';
import './lab.css';
const root=document.getElementById('animation-root')!;
if(!import.meta.env.DEV)root.textContent='Disponível apenas em desenvolvimento.';
else{
 root.innerHTML=`<header><div><small>TINY DUNGEON / FASE 10.3C</small><h1>Estúdio de animação</h1><p>Quadros por arma · âncora e sockets · primeira versão artística</p></div><a href="./lab.html">Laboratório de combate</a></header><main><aside><h2>Sprite</h2><label>Direção artística<select id="artStyle"><option value="new">Atual · 24×32</option><option value="warrior32">Experimento procedural · 32×48</option><option value="imported" disabled>Arte PNG importada</option><option value="classic">Anterior · 10.2D</option></select></label><div id="importPanel"></div><fieldset id="colorPanel" hidden><legend>Prévia de personalização</legend><label><input id="applyColors" type="checkbox" checked> Aplicar cores</label><label>Pele<input id="color-pele" type="color"></label><label>Cabelo<input id="color-cabelo" type="color"></label><label>Armadura / tecido<input id="color-armadura" type="color"></label><label>Capa<input id="color-capa" type="color"></label><p>Somente as regiões marcadas na máscara mudam. Penteado, elmo e presença de capa são fixos na arte importada.</p></fieldset><button id="template" type="button">Baixar modelo JSON (32×48)</button><label>Personagem ou monstro<select id="sprite"></select></label><label>Direção<select id="direction"></select></label><label>Estado<select id="phase"></select></label><label>Família<select id="family"></select></label><label>Velocidade<select id="speed"><option>.25</option><option>.5</option><option selected>1</option><option>2</option></select></label><div class="two"><button id="play">Pausar</button><button id="next">Próximo quadro</button></div><button id="png">Exportar PNG do atlas</button><button id="json">Exportar metadados JSON</button><p id="details" role="status"></p></aside><section class="workspace"><div style="background:#111821;border:1px solid #41404a;padding:16px"><canvas id="preview" width="360" height="300" style="width:100%;max-width:560px;image-rendering:pixelated"></canvas></div><h2>Quadros do clip</h2><div id="strip" style="display:flex;gap:8px;flex-wrap:wrap"></div><h2>Atlas completo</h2><div id="atlas" style="overflow:auto;background:#10151d;padding:12px"></div><p class="hint">Importe PNG + JSON com células e pivots constantes. O protótipo procedural foi rejeitado como arte final. A arte importada usa repouso próprio quando um clip não existe; confirme o estado e dimensões no painel. Comparação usa a mesma escala para os heróis. Ciclo completo é prévia artística (não antecipa ataques instantâneos no jogo). Marcadores de eventos são somente visuais.</p></section></main>`;
 const get=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
 const sel=(id:string)=>get<HTMLSelectElement>(id);
 const opts=(id:string,values:[string,string][])=>values.forEach(([value,label])=>sel(id).add(new Option(label,value)));
 opts('sprite',ART.meta.filter(m=>m.tipo==='personagem'||m.tipo==='monstro').map(m=>[m.tipo+':'+m.id,(m.tipo==='personagem'?'Herói · ':'Monstro · ')+m.id]));
 opts('direction',ATLAS_DIRECTIONS.map(d=>[d,d]));
 opts('phase',['sequence','idle','walk','windup','attack','cast','recovery','hit','guard','evade','revive','death'].map(v=>[v,({sequence:'Ciclo completo',guard:'Defesa / barreira',evade:'Esquiva',hit:'Receber dano',death:'Queda',revive:'Levantar'} as Record<string,string>)[v]??v]));
 opts('family',['','sword','heavy','bow','staff','dagger','fist','spell','creature'].map(v=>[v,v||'Genérica']));
 sel('phase').value='sequence';sel('family').value='sword';
 let imported:PersonalizedAtlas|undefined;
 const previewLook=defaultLookFor(0);
 for(const r of LOOK_REGIONS){const el=get<HTMLInputElement>('color-'+r);el.value=resolveOption(r,previewLook[r])?.cor??'#808080';if(r==='capa')el.value='#b23a3a';el.onchange=()=>rebuild();}
 get<HTMLInputElement>('applyColors').onchange=()=>rebuild();
 let atlas:Atlas,source:HTMLCanvasElement,elapsed=0,playing=true,last=performance.now(),raf=0;
 const preview=get<HTMLCanvasElement>('preview'),ctx=preview.getContext('2d')!;
 const clip=()=>{const d=sel('direction').value as Direction,f=(sel('family').value||undefined) as Family|undefined,p=sel('phase').value;
 const fallback=resolveClip(atlas,d,'idle',f)??resolveClip(atlas,d,'idle','sword')??atlas.clips.find(c=>c.direction===d&&c.phase==='idle')!;
 if(p!=='sequence')return resolveClip(atlas,d,p as ActionPhase,f)??fallback;
 const parts=(['windup',f==='spell'?'cast':'attack','recovery'] as const).map(phase=>resolveClip(atlas,d,phase,f)??fallback);
 return {...parts[0],id:d+':ciclo:'+(f??'generic'),loop:true,frames:parts.flatMap(c=>c.frames)};
 };
 function renderStrip(){
  get('strip').replaceChildren(...clip().frames.map((entry,i)=>{
   const f=atlas.frames.find(f=>f.id===entry.frame)!,wrap=document.createElement('div'),c=document.createElement('canvas');c.width=f.w*3;c.height=f.h*3;const g=c.getContext('2d')!;g.imageSmoothingEnabled=false;g.drawImage(source,f.x,f.y,f.w,f.h,0,0,c.width,c.height);
   const p=document.createElement('p');p.textContent=(i+1)+' · '+entry.ms+' ms'+(entry.event?' · '+entry.event:'');wrap.append(c,p);return wrap;
  }));
 }
 function rebuild(){
  const [kind,id]=sel('sprite').value.split(':'),spec:SpriteSpec=kind==='personagem'?{kind:'personagens',id,look:{...defaultLookFor(0),body:id}}:{kind:'monstros',id};
  const prototype=sel('artStyle').value==='warrior32'&&kind==='personagem'&&id==='squire'&&sel('family').value==='sword';
  atlas=sel('artStyle').value==='imported'&&imported?imported:prototype?buildWarriorAtlas(spec):buildSpriteAtlas(spec,sel('artStyle').value==='classic');const masked=sel('artStyle').value==='imported'&&imported?.colorMask;
  sel('sprite').disabled=sel('artStyle').value==='imported';
  get('colorPanel').hidden=!masked;
  const selected:Look={...previewLook};for(const r of LOOK_REGIONS)selected[r]=get<HTMLInputElement>('color-'+r).value;
  source=rasterToCanvas(masked&&get<HTMLInputElement>('applyColors').checked?recolorRaster(atlas.raster,masked,selected):atlas.raster);source.style.imageRendering='pixelated';source.style.width=atlas.width*2+'px';get('atlas').replaceChildren(source);elapsed=0;renderStrip();
 }
 function draw(now:number){
  const c=clip(),dt=Math.min(100,now-last);last=now;if(playing){elapsed+=dt*Number(sel('speed').value);if(!c.loop&&elapsed>=clipDuration(c)+300)elapsed=0;}
  const entry=frameAt(c,elapsed),f=atlas.frames.find(f=>f.id===entry.frame)!;
  ctx.clearRect(0,0,360,300);ctx.imageSmoothingEnabled=false;const x=180,y=232,scale=Math.min(3,Math.floor(220/Math.max(f.w,f.h)));
  ctx.strokeStyle='#64768a';ctx.beginPath();ctx.moveTo(20,y);ctx.lineTo(340,y);ctx.stroke();
  ctx.drawImage(source,f.x,f.y,f.w,f.h,x-f.anchor.x*scale,y-f.anchor.y*scale,f.w*scale,f.h*scale);
  ctx.fillStyle='#e6b977';ctx.fillRect(x-2,y-2,5,5);
  for(const p of Object.values(f.sockets??{})){if(p){ctx.fillStyle='#87d8a0';ctx.fillRect(x+(p.x-f.anchor.x)*scale-2,y+(p.y-f.anchor.y)*scale-2,5,5);}}
  get('details').textContent=c.id+' · '+entry.frame+' · '+entry.ms+' ms · '+f.w+'×'+f.h+' px · âncora '+f.anchor.x+','+f.anchor.y+' · '+atlas.frames.length+' quadros no atlas';
  raf=requestAnimationFrame(draw);
 }
 get('play').onclick=()=>{playing=!playing;get('play').textContent=playing?'Pausar':'Reproduzir';};
 get('next').onclick=()=>{playing=false;get('play').textContent='Reproduzir';const c=clip(),total=clipDuration(c),t=c.loop?elapsed%total:Math.min(elapsed,total-.001);let end=0;for(const f of c.frames){end+=f.ms;if(end>t){elapsed=end>=total?0:end;break;}}};
 sel('sprite').onchange=rebuild;sel('artStyle').onchange=rebuild;for(const id of ['direction','phase','family'])sel(id).onchange=()=>{if(sel('artStyle').value==='warrior32'&&id!=='direction')rebuild();else{elapsed=0;renderStrip();}};
 const params=new URLSearchParams(location.search);
 mountImportPanel(get('importPanel'),(a,id)=>{imported=a;const opt=Array.from(sel('artStyle').options).find(o=>o.value==='imported')!;opt.disabled=false;sel('artStyle').value='imported';sel('family').value=PROJECT_ART[id].family;sel('phase').value='idle';get<HTMLInputElement>('applyColors').checked=false;rebuild();},{autoLoad:params.get('imported')!=='false',initial:projectArtId(params.get('art'))});
 const download=(name:string,blob:Blob)=>{const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 get('template').onclick=()=>download('atlas.modelo.json',new Blob([JSON.stringify(manifestTemplate(),null,2)],{type:'application/json'}));
 get('png').onclick=()=>source.toBlob(blob=>{if(blob)download('tiny-dungeon-atlas.png',blob);});
 get('json').onclick=()=>download('tiny-dungeon-atlas.json',new Blob([JSON.stringify(atlasMetadata(atlas),null,2)],{type:'application/json'}));
 rebuild();raf=requestAnimationFrame(draw);window.addEventListener('pagehide',()=>cancelAnimationFrame(raf),{once:true});
}
