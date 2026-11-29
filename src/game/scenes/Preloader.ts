import { Scene } from 'phaser';
import { ensureArtTextures } from '../art/textures';
import {loadCryptTextures} from '../art/catacombArt';
import {MONSTER_ART_IDS,MONSTER_ART_REGISTRY,loadProjectAtlas,type PersonalizedAtlas,type ProjectArtId} from '../art/importedAtlas';

/** Arte legada permanece fallback. O jogo normal carrega os três monstros PNG antes da arena. */
export class Preloader extends Scene {
    constructor(private readonly loadMonsters=true){ super('Preloader'); }
    init(){ this.add.rectangle(512,320,1024,640,0x14110c); }
    create(){
        ensureArtTextures(this);
        const map=new Map<ProjectArtId,PersonalizedAtlas>();
        const jobs:Promise<void>[]=[loadCryptTextures(this).catch(e=>{console.warn('Catacumbas PNG indisponível; usando legado',e);})];
        if(this.loadMonsters)jobs.push(...MONSTER_ART_IDS.map(async id=>{
            try{map.set(id,await loadProjectAtlas(id));}
            catch(e){console.warn('Atlas de monstro indisponível; usando legado',id,e);}
        }));
        void Promise.all(jobs).then(()=>{
            if(!this.sys.isActive())return;
            this.registry.set(MONSTER_ART_REGISTRY,map);
            this.scene.start('Game');
        });
    }
}
