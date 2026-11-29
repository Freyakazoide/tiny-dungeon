import type {Scene} from 'phaser';
import type {CellKind} from './textures';

export const CRYPT_TILES=['floor0','floor1','floor2','floor3','floor4','floor5','floor6','floor7','wall0','wall1','wall2','wall3','wall4','wall5','top0','top1','top2','fill','pillar','broken','sarcophagus','bones'] as const;
export type CryptTile=typeof CRYPT_TILES[number];
export const cryptTexture=(id:CryptTile)=>'td-crypt-'+id;
export const cryptReady=(scene:Scene)=>scene.textures.exists(cryptTexture('floor0'));
function hash(c:number,r:number){let n=Math.imul(c,73856093)^Math.imul(r,19349663);n=Math.imul(n^(n>>>16),0x45d9f3b);return (n^(n>>>16))>>>0;}
export function cryptTile(kind:CellKind,c:number,r:number):CryptTile{
 const h=hash(c,r);
 if(kind.startsWith('floor'))return CRYPT_TILES[h%8];
 if(kind==='torch')return h%4===0?'wall4':'wall3';
 if(kind==='wall')return h%11<6?'wall0':h%11<8?'wall1':h%11<10?'wall2':'wall5';
 if(kind==='top')return h%3===0?'top1':'top0';
 return 'fill';
}
export function cryptObstacle(c:number,r:number):CryptTile{
 return (['pillar','broken','sarcophagus'] as const)[hash(c,r)%3];
}
/** Decoration is a visual floor decal; never modifies plan.cellKind. */
export const cryptBones=(c:number,r:number)=>hash(c,r)%43===7;
interface TileRect {x:number;y:number;w:number;h:number}
interface TileManifest {width:number;height:number;entries:Record<CryptTile,TileRect>}
export function validateCryptManifest(raw:unknown):TileManifest{
 if(!raw||typeof raw!=='object')throw Error('Manifesto Catacumbas inválido');
 const m=raw as TileManifest;
 if(m.width!==256||m.height!==160||!m.entries||Object.keys(m.entries).length!==CRYPT_TILES.length)throw Error('Dimensões ou catálogo Catacumbas inválido');
 for(const id of CRYPT_TILES){
  const f=m.entries[id],prop=id==='pillar'||id==='broken'||id==='sarcophagus'||id==='bones';
  if(!f||![f.x,f.y,f.w,f.h].every(Number.isInteger)||f.x<0||f.y<0||f.w!==32||f.h!==(prop?48:32)||f.x+f.w>m.width||f.y+f.h>m.height)throw Error('Tile inválido: '+id);
 }
 for(const [i,id] of CRYPT_TILES.entries())for(const other of CRYPT_TILES.slice(i+1)){
  const a=m.entries[id],b=m.entries[other];if(a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y)throw Error('Tiles sobrepostos: '+id+' / '+other);
 }
 return m;
}
/** Load PNG once, crop native cells into NEAREST textures. Failure retains the legacy art. */
export async function loadCryptTextures(scene:Scene):Promise<void>{
 if(CRYPT_TILES.every(id=>scene.textures.exists(cryptTexture(id))))return;
 const path=import.meta.env.BASE_URL+'arte-importada/catacumbas/';
 const [p,j]=await Promise.all([fetch(path+'tiles.png'),fetch(path+'tiles.json')]);
 if(!p.ok||!j.ok)throw Error('Tiles Catacumbas indisponíveis');
 const m=validateCryptManifest(await j.json()),blob=await p.blob();
 if(blob.size>1024*1024)throw Error('Tiles Catacumbas maiores que 1 MiB');
 const img=await createImageBitmap(blob);
 const created:string[]=[];
 try{
  if(img.width!==m.width||img.height!==m.height)throw Error('PNG Catacumbas não corresponde ao manifesto');
  // Register floor0 last: the renderer will never see a partially installed set.
  for(const id of [...CRYPT_TILES.slice(1),CRYPT_TILES[0]]){
   const key=cryptTexture(id);if(scene.textures.exists(key))continue;
   const f=m.entries[id],canvas=document.createElement('canvas');canvas.width=f.w;canvas.height=f.h;
   const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas indisponível');
   ctx.imageSmoothingEnabled=false;ctx.drawImage(img,f.x,f.y,f.w,f.h,0,0,f.w,f.h);
   const t=scene.textures.addCanvas(key,canvas);if(!t)throw Error('Textura não registrada: '+id);
   created.push(key);t.setFilter(1);
  }
 }catch(e){for(const key of created)scene.textures.remove(key);throw e;}
 finally{img.close();}
}
