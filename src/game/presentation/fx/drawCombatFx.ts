import type {GameObjects} from 'phaser';
import {FX_PALETTE} from '../../scenes/effects';
import {particle,particleCount,type Effect} from './FxTimeline';
export function drawCombatFx(g:GameObjects.Graphics,items:readonly Effect[],reduced=false){
 g.clear();
 for(const e of items){
  const t=e.age/e.duration,a=(reduced?.55:.9)*(1-t),{x,y}=e.at,p=FX_PALETTE[e.kind];
  if(e.type==='release'){
   const angle=e.from?Math.atan2(y-e.from.y,x-e.from.x):0;
   if(e.kind==='slash'){
    const r=13+9*t;
    g.lineStyle(reduced?2:5,p.dark,a*.75);g.beginPath();g.arc(x,y,r,angle-1.15,angle+1.15);g.strokePath();
    g.lineStyle(2,p.light,a);g.beginPath();g.arc(x,y,r-1,angle-.95,angle+.95);g.strokePath();
   }else if(e.kind==='energy'){
    if(e.from){const dx=x-e.from.x,dy=y-e.from.y;g.lineStyle(2,p.core,a);g.beginPath();g.moveTo(e.from.x,e.from.y);for(let i=1;i<=5;i++){const f=i/5,off=i===5?0:(i%2?4:-4);g.lineTo(e.from.x+dx*f-Math.sin(angle)*off,e.from.y+dy*f+Math.cos(angle)*off);}g.strokePath();}
   }else{
    g.lineStyle(2,p.light,a);g.strokeCircle(x,y,5+12*t);
    if(e.kind==='fire'||e.kind==='death'||e.kind==='poison'){g.fillStyle(p.core,a*.2);g.fillCircle(x,y,7+5*t);}
    if(e.kind==='ice'||e.kind==='earth'){g.lineStyle(2,p.core,a);for(let j=0;j<4;j++){const q=j*Math.PI/2;g.lineBetween(x+Math.cos(q)*5,y+Math.sin(q)*5,x+Math.cos(q)*13,y+Math.sin(q)*13);}}
   }
  }else if(e.type==='guard'){
   g.lineStyle(2,0x91e4ef,a);g.strokeCircle(x,y,12+7*t);g.lineStyle(1,0xe6faff,a);g.strokeCircle(x,y,9+5*t);
  }else if(e.type==='heal'||e.type==='revive'){
   const col=e.type==='heal'?0x8adea0:0xf5d884;
   g.lineStyle(2,col,a);g.strokeEllipse(x,y+10,22+20*t,8+8*t);
   g.lineBetween(x-5,y-10-10*t,x+5,y-10-10*t);g.lineBetween(x,y-15-10*t,x,y-5-10*t);
  }else if(e.type==='impact'){
   g.lineStyle(e.critical?3:2,e.critical?0xffdc88:p.light,a);
   for(let j=0;j<4;j++){const q=j*Math.PI/2+Math.PI/4;g.lineBetween(x+Math.cos(q)*4,y+Math.sin(q)*4,x+Math.cos(q)*(10+6*t),y+Math.sin(q)*(10+6*t));}
  }
  if(e.type!=='release'||e.kind!=='slash'){
   const n=particleCount(e,reduced);g.fillStyle(e.critical?0xffd078:e.type==='heal'?0x8adea0:e.type==='death'?0xdcc89c:p.light,a);
   for(let i=0;i<n;i++){const q=particle(e,i,n),size=e.critical&&!reduced?3:2;g.fillRect(Math.round(q.x),Math.round(q.y),size,size);}
  }
 }
}
