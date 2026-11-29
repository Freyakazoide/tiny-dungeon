import {importAtlas,loadProjectAtlas,missingSwordClips,type ImportedManifest,type PersonalizedAtlas} from '../game/art/importedAtlas';

export function mountImportPanel(root:HTMLElement,onReady:(a:PersonalizedAtlas)=>void,autoLoad=false){
 root.innerHTML='<fieldset style="margin:12px 0;padding:10px;border:1px solid #59616e"><legend>Arte PNG importada</legend><label>Spritesheet PNG<input type="file" accept="image/png,.png" data-png></label><label>Manifesto JSON<input type="file" accept="application/json,.json" data-json></label><label>Máscara de cores PNG (opcional)<input type="file" accept="image/png,.png" data-mask></label><button type="button" data-load>Validar e carregar</button><button type="button" data-project>Carregar atlas do projeto</button><p data-info role="status">Nenhum PNG autoral carregado. A arte anterior permanece disponível.</p></fieldset>';
 const mask=root.querySelector<HTMLInputElement>('[data-mask]')!,png=root.querySelector<HTMLInputElement>('[data-png]')!,json=root.querySelector<HTMLInputElement>('[data-json]')!,info=root.querySelector<HTMLElement>('[data-info]')!,load=root.querySelector<HTMLButtonElement>('[data-load]')!,project=root.querySelector<HTMLButtonElement>('[data-project]')!;
 const run=async(job:()=>Promise<PersonalizedAtlas>)=>{
  load.disabled=project.disabled=true;
  try{info.textContent='Validando PNG e manifesto...';const a=await job();onReady(a);
   const missing=missingSwordClips(a);
   info.textContent=a.frames.length+' quadros · '+a.frames[0].w+'×'+a.frames[0].h+' · '+(missing.length?'Estados sem clip ('+missing.length+'): usam repouso do mesmo atlas.':'Todos os estados de espada disponíveis.')+' · '+(a.colorMask?'Regiões de cor: '+a.colorMask.regions.join(', '):'Sem máscara de cor.')+' Para importar outro arquivo, recarregue a página.';
   // Uma única textura externa por sessão. Não deixa referências de sprite inválidas por remoção em uso.
  }catch(e){info.textContent='Importação recusada: '+(e instanceof Error?e.message:String(e));load.disabled=project.disabled=false;}
 };
 load.onclick=()=>{const p=png.files?.[0],j=json.files?.[0];if(!p||!j){info.textContent='Selecione o PNG e seu JSON.';return;}void run(()=>importAtlas(p,j,mask.files?.[0]));};
 project.onclick=()=>void run(loadProjectAtlas);
 if(autoLoad)void run(loadProjectAtlas);
}
export function manifestTemplate(w=32,h=48):ImportedManifest{
 const dirs=['down','up','left','right'] as const;
 const frames=dirs.flatMap((direction,y)=>Array.from({length:3},(_,x)=>({id:direction+'_'+x,direction,authored:true,x:x*w,y:y*h,w,h,anchor:{x:w/2,y:h}})));
 return {version:1,width:3*w,height:4*h,frames,clips:dirs.flatMap(direction=>[
  {id:direction+':idle:sword',direction,phase:'idle' as const,family:'sword' as const,loop:true,frames:[{frame:direction+'_0',ms:300}]},
  {id:direction+':walk:sword',direction,phase:'walk' as const,family:'sword' as const,loop:true,frames:[{frame:direction+'_1',ms:125},{frame:direction+'_2',ms:125}]}
 ])};
}
