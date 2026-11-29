/** Apresentação das Catacumbas: fontes e sombras em coordenadas de mundo (px). Nenhuma escrita na simulação. */
export type LightingMode='full'|'reduced'|'off';
export interface LightSource {id:string;x:number;y:number;kind:'torch'|'shrine'}
export interface LightView {left:number;right:number;top:number;bottom:number}
export const MAX_LIGHTS=20,REDUCED_LIGHTS=10,MAX_MOTES=60,MAX_SHADOWS=96;
export const lightRadius=(s:LightSource)=>s.kind==='shrine'?126:104;
export const lightColor=(s:LightSource)=>s.kind==='shrine'?0xb064ef:0xffac59;
export function lightForTile(tile:string,c:number,r:number,cellPx:number):LightSource|undefined{
 if(tile!=='wall3'&&tile!=='wall4')return;
 return {id:c+','+r,x:(c+.5)*cellPx,y:(r+.70)*cellPx,kind:tile==='wall4'?'shrine':'torch'};
}
export function selectLights(sources:readonly LightSource[],view:LightView,mode:LightingMode):LightSource[]{
 if(mode==='off')return [];
 const x=(view.left+view.right)/2,y=(view.top+view.bottom)/2;
 return sources.filter(s=>{const r=lightRadius(s);return s.x+r>=view.left&&s.x-r<=view.right&&s.y+r>=view.top&&s.y-r<=view.bottom;})
 .sort((a,b)=>{const da=(a.x-x)**2+(a.y-y)**2,db=(b.x-x)**2+(b.y-y)**2;return da-db||(a.id<b.id?-1:a.id>b.id?1:0);})
 .slice(0,mode==='reduced'?REDUCED_LIGHTS:MAX_LIGHTS);
}
export function lightSeed(id:string):number{
 let h=2166136261;for(let i=0;i<id.length;i++)h=Math.imul(h^id.charCodeAt(i),16777619);return (h>>>0)/4294967296;
}
/** Não usa relógio global/Math.random: pausa e seed mantêm estado reprodutível. */
export function lightPulse(s:LightSource,ms:number,mode:LightingMode):number{
 if(mode!=='full')return 1;
 const phase=lightSeed(s.id)*Math.PI*2,t=Math.max(0,ms)/1000;
 return 1+.065*Math.sin(t*4.1+phase)+.035*Math.sin(t*7.3+phase*2);
}
export function advanceLightClock(ms:number,delta:number,paused:boolean):number{
 return paused?ms:ms+Math.min(100,Math.max(0,Number.isFinite(delta)?delta:0));
}
export function mote(s:LightSource,ms:number,i:number){
 const seed=lightSeed(s.id+'#'+i),t=((ms/(1800+i*240)+seed)%1+1)%1;
 return {x:s.x+(seed-.5)*36+Math.sin(t*6+seed*9)*7,y:s.y-8-t*52,alpha:Math.sin(t*Math.PI)*.45};
}
export function shadowSize(big:boolean,corpse=false){return corpse?{w:54,h:18}:big?{w:104,h:35}:{w:44,h:15};}
export function lightingMode(value:string|null):LightingMode{return value==='off'||value==='reduced'?value:'full';}
