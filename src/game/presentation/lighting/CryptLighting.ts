import type {Scene,GameObjects} from 'phaser';
import {advanceLightClock,lightColor,lightPulse,lightRadius,MAX_MOTES,MAX_SHADOWS,mote,selectLights,shadowSize,type LightingMode,type LightSource,type LightView} from './lighting';

const HALO='td-crypt-light-halo',SHADOW='td-crypt-contact-shadow';
function texture(scene:Scene,key:string,shadow:boolean):boolean{
 if(scene.textures.exists(key))return true;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
 const ctx=canvas.getContext('2d');if(!ctx)return false;
 const g=ctx.createRadialGradient(32,32,0,32,32,32);
 if(shadow){g.addColorStop(0,'rgba(0,0,0,0.8)');g.addColorStop(.45,'rgba(0,0,0,0.52)');g.addColorStop(1,'rgba(0,0,0,0)');}
 else{g.addColorStop(0,'rgba(255,255,255,0.80)');g.addColorStop(.25,'rgba(255,255,255,0.48)');g.addColorStop(.65,'rgba(255,255,255,0.13)');g.addColorStop(1,'rgba(255,255,255,0)');}
 ctx.fillStyle=g;ctx.fillRect(0,0,64,64);const t=scene.textures.addCanvas(key,canvas);if(!t)return false;
 return true;
}
export interface ShadowPoint{x:number;y:number;big:boolean;corpse?:boolean}
export class CryptLighting {
 private lights:GameObjects.Image[]=[];
 private shadows:GameObjects.Image[]=[];
 private dust:GameObjects.Graphics;
 private clock=0;
 private ready:boolean;
 private counts={lights:0,shadows:0,motes:0};
 constructor(private readonly scene:Scene){
  this.dust=scene.add.graphics().setDepth(2.5);
  try{this.ready=texture(scene,HALO,false)&&texture(scene,SHADOW,true);}catch{this.ready=false;}
 }
 private image(pool:GameObjects.Image[],i:number,key:string,depth:number){
  let img=pool[i];if(!img){img=this.scene.add.image(0,0,key).setOrigin(.5).setDepth(depth);pool.push(img);}
  return img;
 }
 clear(){for(const img of [...this.lights,...this.shadows])img.setVisible(false);this.dust.clear();this.counts={lights:0,shadows:0,motes:0};}
 reset(){this.clear();this.clock=0;}
 stats(){return {...this.counts};}
 draw(sources:readonly LightSource[],points:readonly ShadowPoint[],view:LightView,mode:LightingMode,delta:number,paused:boolean){
  this.clock=advanceLightClock(this.clock,delta,paused);
  if(!this.ready||mode==='off'){this.clear();return;}
  const lights=selectLights(sources,view,mode);
  for(let i=0;i<lights.length;i++){
   const s=lights[i],pulse=lightPulse(s,this.clock,mode),r=lightRadius(s);
   // Halo sobre piso e parede, sob armadilhas, telegraphs, personagens e interface.
   this.image(this.lights,i,HALO,.5).setVisible(true).setPosition(s.x,s.y+12)
    .setDisplaySize(r*2*pulse,r*1.6*pulse).setTint(lightColor(s)).setAlpha((mode==='reduced'?.25:.34)*pulse);
  }
  for(let i=lights.length;i<this.lights.length;i++)this.lights[i].setVisible(false);
  const visible=points.filter(p=>p.x>=view.left-64&&p.x<=view.right+64&&p.y>=view.top-64&&p.y<=view.bottom+64).slice(0,MAX_SHADOWS);
  for(let i=0;i<visible.length;i++){
   const p=visible[i],size=shadowSize(p.big,p.corpse);
   this.image(this.shadows,i,SHADOW,1.5).setVisible(true).setPosition(p.x,p.y-2).setDisplaySize(size.w,size.h).setAlpha(p.corpse?.48:.80);
  }
  for(let i=visible.length;i<this.shadows.length;i++)this.shadows[i].setVisible(false);
  this.dust.clear();let count=0;
  if(mode==='full')for(const s of lights)for(let i=0;i<3&&count<MAX_MOTES;i++,count++){
   const q=mote(s,this.clock,i);this.dust.fillStyle(s.kind==='torch'?0xffd09a:0xe0b1ff,q.alpha).fillRect(Math.round(q.x),Math.round(q.y),2,2);
  }
  this.counts={lights:lights.length,shadows:visible.length,motes:count};
 }
}
