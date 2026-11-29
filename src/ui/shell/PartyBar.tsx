import type { CSSProperties } from 'react';
import type { Character, GameState } from '../../game/core/types';
import { CLASSES } from '../../game/data/classes';
import { PROFICIENCIES } from '../../game/rpg/proficiencies';
import { characterStats, classLabel, elementFocus, xpForLevel } from '../../game/systems/progression';
import { Icon } from '../components/Icon';
import { Avatar } from '../components/Avatar';
import { compact } from '../format';
import { colorHex, pct } from '../format';
import { uiStore } from '../uiStore';

const focusLabel = (c: Character) => { const f = elementFocus(c) ?? c.profile.trainingFocus; return f ? PROFICIENCIES[f].name : 'sem foco'; };
const Bar = ({ value, max, tone, label }: { value: number; max: number; tone: string; label: string }) => <span className={`party-vital ${tone}`} title={`${label}: ${Math.round(value)}/${max}`}><span className="vital-label">{label}</span><span className="mini"><i style={{ width: `${pct(value, max)}%` }} /></span><span className="vital-value">{compact(Math.max(0, Math.round(value)))}/{compact(max)}</span></span>;

/** Barra da equipe (embaixo do mapa): um cartão por membro; clicar abre o Personagem já nele. */
export function PartyBar({ state }: { state: GameState }) {
  const team = state.team.map(id => state.characters.find(c => c.id === id)).filter(Boolean) as Character[];
  return <footer className="party" aria-label="Equipe">{team.map(c => {
    const stats = characterStats(c, state), needed = xpForLevel(c.profile.level), down = c.hp <= 0, low = !down && c.hp / stats.maxHp < .25;
    const buffs = c.effects.length, cooling = c.spellSlots.filter(id => (c.cooldowns[id] ?? 0) > 0).length;
    return <button key={c.id} type="button" className={`pcard ${down ? 'down' : ''} ${low ? 'low' : ''}`} style={{ '--c': colorHex(CLASSES[c.classId].color) } as CSSProperties}
      title={`HP ${Math.round(c.hp)}/${stats.maxHp} · Mana ${Math.round(c.mana)}/${stats.maxMana} · XP ${Math.round(c.profile.xp)}/${needed}`}
      aria-label={`${c.name}, ${classLabel(c)} nível ${c.profile.level}. Abrir ficha`} onClick={() => uiStore.open('personagem', { who: c.id })}>
      <span className="party-portrait"><Avatar character={c} size={64}/><span className="party-level">Nv {c.profile.level}</span></span>
      <span className="party-info"><span className="h"><strong>{c.name}</strong><small>{classLabel(c)} · {c.isTank?'Tanque':c.row === 'front'?'Frente':'Trás'}</small></span>
        <Bar value={c.hp} max={stats.maxHp} tone="hp" label="HP"/><Bar value={c.mana} max={stats.maxMana} tone="mana" label="MP"/><Bar value={c.profile.xp} max={needed} tone="xp" label="XP"/>
        <span className="foot"><span>{down?'Derrotado':low?'Vida crítica':focusLabel(c)}</span><span title={`${buffs} efeitos ativos · ${cooling} de ${c.spellSlots.length} magias em recarga`}>{c.isTank&&<Icon name="badge_tank" size={24}/>} {buffs>0&&<span className="party-effect">{buffs} efeitos</span>} {c.spellSlots.length>0&&<span className="party-cooldown">{cooling}/{c.spellSlots.length} rec.</span>}</span></span>
      </span>
    </button>;
  })}</footer>;
}
