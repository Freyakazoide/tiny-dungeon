import { Scene } from 'phaser';
import { ensureArtTextures } from '../art/textures';
import {MONSTER_ART_IDS,MONSTER_ART_REGISTRY,loadProjectAtlas,type PersonalizedAtlas,type ProjectArtId} from '../art/importedAtlas';

/** Arte legada permanece fallback. O jogo normal carrega os três monstros PNG antes da arena. */
export class Preloader extends Scene {
    constructor(private readonly loadMonsters=true){ super('Preloader'); }
    init(){ this.add.rectangle(512,320,1024,640,0x14110c); }
    create(){
        ensureArtTextures(this);
        if(!this.loadMonsters){this.scene.start('Game');return;}
        const map=new Map<ProjectArtId,PersonalizedAtlas>();
        void Promise.all(MONSTER_ART_IDS.map(async id=>{
            try{map.set(id,await loadProjectAtlas(id));}
            catch(e){console.warn('Atlas de monstro indisponível; usando legado',id,e);}
        })).then(()=>{
            if(!this.sys.isActive())return;
            this.registry.set(MONSTER_ART_REGISTRY,map);
            this.scene.start('Game');
        });
    }
}
