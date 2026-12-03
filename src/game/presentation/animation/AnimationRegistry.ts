/** Perfis provisórios de apresentação. Os clips definitivos virão de atlas/spritesheets. */
export type Family='sword'|'heavy'|'bow'|'staff'|'dagger'|'fist'|'spell'|'creature';
export type ActionPhase='idle'|'walk'|'windup'|'attack'|'cast'|'recovery'|'hit'|'guard'|'evade'|'revive'|'death';
export interface Profile { releaseMs:number; recoverMs:number; reachPx:number; lean:number; lift:number }
export const PROFILES:Record<Family,Profile>={
 sword:{releaseMs:75,recoverMs:145,reachPx:5,lean:.10,lift:0},
 heavy:{releaseMs:105,recoverMs:240,reachPx:6,lean:.15,lift:0},
 bow:{releaseMs:65,recoverMs:145,reachPx:0,lean:-.035,lift:1},
 staff:{releaseMs:90,recoverMs:180,reachPx:4,lean:.09,lift:1},
 dagger:{releaseMs:55,recoverMs:105,reachPx:4,lean:.12,lift:0},
 fist:{releaseMs:50,recoverMs:100,reachPx:3,lean:.06,lift:0},
 spell:{releaseMs:110,recoverMs:220,reachPx:0,lean:0,lift:2},
 creature:{releaseMs:85,recoverMs:160,reachPx:5,lean:.08,lift:0},
};
export function familyFor(i:{animation?:string;weaponId?:string;skill?:string;shot?:boolean;fx?:string;monster?:boolean}):Family{
 if(i.animation==='spell')return i.fx==='arrow'?'bow':'spell';
 if(i.shot||i.skill==='ranged'||i.fx==='arrow')return 'bow';
 if(i.monster)return i.fx&&i.fx!=='slash'&&i.fx!=='physical'?'spell':'creature';
 const id=i.weaponId??'';
 if(/bow|crossbow/i.test(id))return 'bow';
 if(/dagger|knife|stiletto/i.test(id))return 'dagger';
 if(/knuckle|fist|gauntlet|unarmed/i.test(id))return 'fist';
 if(/staff|rod|wand/i.test(id))return 'staff';
 if(/axe|hammer|maul|greatsword|claymore|two_hand|mace/i.test(id))return 'heavy';
 if(i.fx&&i.fx!=='slash'&&i.fx!=='physical')return 'spell';
 return 'sword';
}
