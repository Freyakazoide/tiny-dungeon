import type {FxKind} from '../../systems/spellFx';
import type {ArtFxFamily,ArtFxStage} from './spellArtCatalog';
export type FxType='release'|'impact'|'guard'|'heal'|'death'|'revive';
export type Point={x:number;y:number};
export interface Effect{type:FxType;kind:FxKind;at:Point;from?:Point;critical?:boolean;artFamily?:ArtFxFamily;artStage?:ArtFxStage;age:number;duration:number;id:number}
export const FX_LIMIT=96;
const durations:Record<FxType,number>={release:170,impact:200,guard:240,heal:440,death:380,revive:520};
const priority=(e:Pick<Effect,'type'|'critical'>)=>e.type==='death'||e.type==='revive'?3:e.critical||e.type==='guard'?2:e.type==='impact'||e.type==='heal'?1:0;
export class FxTimeline{
 private items:Effect[]=[];private next=0;peak=0;dropped=0;
 get active():readonly Effect[]{return this.items;}
 push(i:Omit<Effect,'age'|'duration'|'id'>,visualDuration?:number){
  if(this.items.length>=FX_LIMIT){
   const least=this.items.reduce((a,e,j)=>priority(e)<priority(this.items[a])?j:a,0);
   if(priority(i)<priority(this.items[least])){this.dropped++;return;}
   this.items.splice(least,1);this.dropped++;
  }
  this.items.push({...i,at:{...i.at},from:i.from?{...i.from}:undefined,age:0,duration:visualDuration&&Number.isFinite(visualDuration)?Math.max(16,Math.min(2000,visualDuration)):durations[i.type],id:++this.next});
  this.peak=Math.max(this.peak,this.items.length);
 }
 tick(ms:number){if(ms<=0)return;for(const e of this.items)e.age+=Math.min(300,ms);this.items=this.items.filter(e=>e.age<e.duration);}
 clear(){this.items=[];}
}
export const particleCount=(e:Effect,reduced:boolean)=>reduced?2:e.critical?8:e.type==='death'?7:5;
export function particle(e:Effect,index:number,n:number):Point{
 const t=e.age/e.duration,a=index*Math.PI*2/n+(e.id%11)*.27,r=(5+((e.id+index*7)%9))*t+5;
 return {x:e.at.x+Math.cos(a)*r,y:e.at.y+Math.sin(a)*r-(e.type==='heal'||e.type==='revive'?18*t:0)};
}
