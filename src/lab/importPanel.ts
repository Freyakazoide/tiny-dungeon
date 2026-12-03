import {importAtlas,loadProjectAtlas,missingProjectClips,PROJECT_ART,PROJECT_ART_IDS,type ProjectArtId,type ImportedManifest,type PersonalizedAtlas} from '../game/art/importedAtlas';
interface Options {autoLoad?:boolean;all?:boolean;initial?:ProjectArtId}
export function mountImportPanel(root:HTMLElement,onReady:(a:PersonalizedAtlas,id:ProjectArtId)=>void,options:Options={}){
 root.innerHTML='<fieldset style="margin:12px 0;padding:10px;border:1px solid #59616e"><legend>Arte PNG importada</legend><label>Arquétipo<select data-kind></select></label><label>Spritesheet PNG<input type="file" accept="image/png,.png" data-png></label><label>Manifesto JSON<input type="file" accept="application/json,.json" data-json></label><label>Máscara de cores PNG (opcional)<input type="file" accept="image/png,.png" data-mask></label><button type="button" data-load>Validar e carregar</button><button type="button" data-project>Carregar atlas do projeto</button><p data-info role="status">Nenhum PNG carregado.</p></fieldset>';
 const kind=root.querySelector<HTMLSelectElement>('[data-kind]')!,mask=root.querySelector<HTMLInputElement>('[data-mask]')!,png=root.querySelector<HTMLInputElement>('[data-png]')!,json=root.querySelector<HTMLInputElement>('[data-json]')!,info=root.querySelector<HTMLElement>('[data-info]')!,load=root.querySelector<HTMLButtonElement>('[data-load]')!,project=root.querySelector<HTMLButtonElement>('[data-project]')!;
 for(const id of PROJECT_ART_IDS)kind.add(new Option(PROJECT_ART[id].label,id));
 kind.value=options.initial??'guerreiro';
 const loaded=new Map<ProjectArtId,PersonalizedAtlas>(),errors=new Map<ProjectArtId,string>();let busy=false;
 const selected=()=>kind.value as ProjectArtId;
 const status=()=>{
  const id=selected(),a=loaded.get(id),missing=a?missingProjectClips(a,PROJECT_ART[id].family):[];
  kind.disabled=busy;load.disabled=project.disabled=busy||!!a;
  info.textContent=busy?'Carregando atlas...':(a?a.frames.length+' quadros · '+a.frames[0].w+'×'+a.frames[0].h+' · '+(missing.length?'Estados sem clip ('+missing.length+'): usam repouso do mesmo atlas.':'Estados completos.')+' · '+(a.colorMask?'Cores: '+a.colorMask.regions.join(', '):'Sem máscara.'):'Atlas não carregado. '+(errors.get(id)??''))+' Carregados: '+([...loaded.keys()].map(k=>PROJECT_ART[k].label).join(', ')||'nenhum')+'. Para substituir arquivos, recarregue a página com imported=false.';
 };
 const run=async(id:ProjectArtId,job:()=>Promise<PersonalizedAtlas>)=>{
  if(busy||loaded.has(id))return;
  busy=true;status();
  try{const a=await job();loaded.set(id,a);errors.delete(id);onReady(a,id);}
  catch(e){errors.set(id,e instanceof Error?e.message:String(e));}
  finally{busy=false;status();}
 };
 const fromProject=(id:ProjectArtId)=>run(id,()=>loadProjectAtlas(id));
 load.onclick=()=>{const p=png.files?.[0],j=json.files?.[0],id=selected();if(!p||!j){info.textContent='Selecione o PNG e seu JSON.';return;}void run(id,()=>importAtlas(p,j,mask.files?.[0],PROJECT_ART[id].family));};
 project.onclick=()=>void fromProject(selected());
 kind.onchange=()=>{const id=selected(),a=loaded.get(id);if(a)onReady(a,id);else if(options.autoLoad)void fromProject(id);status();};
 status();
 if(options.autoLoad){if(options.all){void (async()=>{for(const id of PROJECT_ART_IDS)await fromProject(id);})();}else void fromProject(selected());}
}
export function manifestTemplate(w=32,h=48):ImportedManifest{
 const dirs=['down','up','left','right'] as const;
 const frames=dirs.flatMap((direction,y)=>Array.from({length:3},(_,x)=>({id:direction+'_'+x,direction,authored:true,x:x*w,y:y*h,w,h,anchor:{x:w/2,y:h}})));
 return {version:1,width:3*w,height:4*h,frames,clips:dirs.flatMap(direction=>[
  {id:direction+':idle:sword',direction,phase:'idle' as const,family:'sword' as const,loop:true,frames:[{frame:direction+'_0',ms:300}]},
  {id:direction+':walk:sword',direction,phase:'walk' as const,family:'sword' as const,loop:true,frames:[{frame:direction+'_1',ms:125},{frame:direction+'_2',ms:125}]}
 ])};
}
