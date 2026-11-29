import { useState } from 'react';
import type { GameState } from '../../game/core/types';
import { runtime } from '../../game/rpg/runtime';
import { analyzerMetrics } from '../../game/systems/analyzer';
import { compact, duration } from '../format';
import { Icon } from '../components/Icon';

/** Widget "Sessão" no canto do mapa (recolhível): XP/h, ouro/h, DPS e tempo ativo (simulado quando acelerado). */
export function SessionWidget({ state }: { state: GameState }) {
  // recolhido por padrão em telas menores (< 1180 px), para não cobrir o mapa
  const [open, setOpen] = useState(() => typeof window === 'undefined' || window.innerWidth >= 1180);
  const m = analyzerMetrics(state.analyzer);
  return <aside className={`session ${open?'expanded':'collapsed'}`} aria-label="Sessão">
    <button type="button" className="session-toggle" aria-expanded={open} aria-controls="session-metrics" onClick={() => setOpen(v=>!v)}><span>Sessão</span><span aria-hidden="true">{open?'−':'+'}</span></button>
    {open && <div id="session-metrics" className="session-metrics"><div className="session-primary"><div><span><Icon name="stat_xp" size={24}/> XP/h</span><b>{compact(m.xpPerHour)}</b></div><div><span><Icon name="stat_gold" size={24}/> Ouro/h</span><b>{compact(m.goldPerHour)}</b></div></div>
      <div className="r"><span>DPS</span><b>{Math.round(m.dps)}</b></div><div className="r"><span>Tempo{runtime.huntSpeed > 1 ? ' (sim.)' : ''}</span><b>{duration(m.activeSeconds)}</b></div></div>}
  </aside>;
}
