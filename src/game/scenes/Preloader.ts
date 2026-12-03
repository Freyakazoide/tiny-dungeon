import { Scene } from 'phaser';
import { ensureArtTextures } from '../art/textures';
import {FX_ART_REGISTRY,loadProjectFxAtlas} from '../presentation/fx/fxArtAtlas';
import {loadCryptTextures} from '../art/catacombArt';
import {MONSTER_ART_IDS,MONSTER_ART_REGISTRY,HERO_ART_IDS,HERO_ART_REGISTRY,cachedProjectAtlas,type PersonalizedAtlas,type ProjectArtId} from '../art/importedAtlas';

/** Arte legada permanece fallback. O jogo normal carrega os atlas PNG de heróis e monstros antes da arena. */
export class Preloader extends Scene {
    constructor(private readonly loadMonsters=true){ super('Preloader'); }
    init(){ this.add.rectangle(512,320,1024,640,0x14110c); }
    create(){
        ensureArtTextures(this);
        const map=new Map<ProjectArtId,PersonalizedAtlas>(),heroes=new Map<ProjectArtId,PersonalizedAtlas>();
        const jobs:Promise<void>[]=[loadCryptTextures(this).catch(e=>{console.warn('Catacumbas PNG indisponível; usando legado',e);})];
        jobs.push(loadProjectFxAtlas().then(atlas=>{this.registry.set(FX_ART_REGISTRY,atlas);}).catch(e=>{console.warn('FX PNG indisponível; usando legado',e);}));
        if(this.loadMonsters)jobs.push(...MONSTER_ART_IDS.map(async id=>{
            try{map.set(id,await cachedProjectAtlas(id));}
            catch(e){console.warn('Atlas de monstro indisponível; usando legado',id,e);}
        }));
        if(this.loadMonsters)jobs.push(...HERO_ART_IDS.map(async id=>{try{heroes.set(id,await cachedProjectAtlas(id));}catch(e){console.warn('Atlas de herói indisponível; usando clássico',id,e);}}));
        void Promise.all(jobs).then(()=>{
            if(!this.sys.isActive())return;
            this.registry.set(MONSTER_ART_REGISTRY,map);
            this.registry.set(HERO_ART_REGISTRY,heroes);
            this.scene.start('Game');
        });
    }
}
