import {useEffect,useState} from 'react';
import {normalizeLook,lookKey} from '../../game/art/look';
import {resolveHeroVisual,type VisualCharacter} from '../../game/art/heroVisual';
import {heroPortrait,type Portrait} from '../../game/art/heroPortrait';
import type {Direction} from '../../game/art/render';
import {useUi} from '../uiStore';
const DIRS:Direction[]=['down','up','left','right'];
export function useHeroImages(character:VisualCharacter,all=false){
 const {options}=useUi(),look=normalizeLook(character.look),visual=resolveHeroVisual(character,options.newHeroArt),id=visual.id;
 const key=id?id+':'+lookKey(look)+':'+all:'';
 const [result,setResult]=useState<{key:string;images:Portrait[]}|undefined>();
 const [failed,setFailed]=useState('');
 useEffect(()=>{
  if(!id||typeof createImageBitmap!=='function')return;
  let active=true;
  const jobs=all?DIRS.flatMap(dir=>[heroPortrait(id,look,dir,1,true),heroPortrait(id,look,dir,2,true)]):[heroPortrait(id,look)];
  void Promise.all(jobs).then(images=>{if(active)setResult({key,images});}).catch(()=>{if(active)setFailed(key);});
  return()=>{active=false;};
 },[key]);
 const images=key&&result&&result.key===key?result.images:undefined;
 const status=images?'new':!id?visual.reason:failed===key||typeof createImageBitmap!=='function'?'unavailable':'loading';
 return {look,visual,images,status};
}
