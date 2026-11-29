import {useEffect,useState} from 'react';
import { frameDataUrl } from '../../game/art/render';
import { normalizeLook,lookKey } from '../../game/art/look';
import {heroPortrait,portraitArt,type Portrait,type PortraitCharacter} from '../../game/art/heroPortrait';
import {useUi} from '../uiStore';

/** Retrato acompanha o arquétipo da arma e cores salvas; fallback clássico preserva formas legadas. */
export function Avatar({ character, size = 24 }: { character: PortraitCharacter; size?: number }) {
  const look=normalizeLook(character.look),{options}=useUi(),id=options.newHeroArt?portraitArt(character):undefined;
  const key=id? id+':'+lookKey(look):'', [result,setResult]=useState<{key:string;portrait:Portrait}|undefined>();
  useEffect(()=>{
    if(!id||typeof createImageBitmap!=='function')return;
    let active=true;void heroPortrait(id,look).then(p=>{if(active)setResult({key,portrait:p});}).catch(()=>{/* clássico */});
    return()=>{active=false;};
    // A chave representa todos os campos do Look e o atlas.
  },[key]);
  const portrait=key&&result&&result.key===key?result.portrait:undefined;
  const src=portrait?.src??frameDataUrl({kind:'personagens',id:look.body,look},'down',1,4);
  return <img className="av-img" data-art={portrait?'imported':'classic'} src={src} alt="" height={size} width={Math.round(size*(portrait?portrait.width/portrait.height:24/32))} aria-hidden="true" />;
}
