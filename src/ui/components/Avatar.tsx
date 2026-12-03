import {frameDataUrl} from '../../game/art/render';
import type {PortraitCharacter} from '../../game/art/heroPortrait';
import {useHeroImages} from './useHeroImages';
export function Avatar({character,size=24}:{character:PortraitCharacter;size?:number}){
 const {look,images,status}=useHeroImages(character),p=images?.[0];
 return <img className="av-img" data-art={p?'imported':'classic'} data-art-status={status} src={p?.src??frameDataUrl({kind:'personagens',id:look.body,look},'down',1,4)} alt="" height={size} width={Math.round(size*(p?p.width/p.height:24/32))} aria-hidden="true"/>;
}
