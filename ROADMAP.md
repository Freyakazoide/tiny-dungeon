# Tiny Dungeon — Roadmap oficial de desenvolvimento

Atualizado: 2026-11-29 · Baseline: [4a55b1c](https://github.com/Freyakazoide/tiny-dungeon/commit/4a55b1ca1de92213fd6c4fa27f3d5a97e4eb76db) (03/10/2026).
Direção aprovada pelo proprietário em 29/11/2026: executar todas as propostas de recuperação, combate, apresentação, arte, interface e expansão descritas abaixo, em etapas verificáveis.

**Estágio:** alpha avançada (avaliação de arquitetura, não release publicada). **Fase ativa: 10.4C.4 — segundo lote e efeitos persistentes em validação; próximo C.5–C.6.**
Legenda: [x] entregue/verificado na fonte; [ ] pendente. Não marcar tarefas apenas por terem sido planejadas. Registrar teste e commit de aceite por etapa. Fases 10.x são marcos de trabalho, não versões semânticas.

## 1. Produto e princípios

RPG idle tático de fantasia medieval sombria em pixel art, com grupo autônomo, formação, progressão de proficiências, evolução de classes, talentos e loot. O jogador deve gostar tanto de assistir à caçada quanto de preparar sua próxima build.
- Preservar Phaser 4, React 19, TypeScript, Vite, Dexie/IndexedDB e o motor lógico existente. Não reescrever em Godot/Unity.
- Separar simulação determinística, IA/colisões e apresentação. Animação nunca determina dano por conta própria nem altera posição lógica.
- Não alterar economia, cooldowns, progressão, saves ou regras de classe incidentalmente. Mudanças de mecânica exigem motivação, métricas e testes.
- Manter personalização e arte CSV durante migração incremental para atlas/spritesheets com metadados. Usar assets próprios ou licenciados e manter atribuições.
- Priorizar uma vertical slice das Catacumbas: grupo de três (PARTY_SIZE=3; não ampliar sem decisão de gameplay), esqueleto, ghoul e Rei dos Ossos, exploração, confronto e transição de andar. Não produzir todas as regiões antes de validar esse padrão.
- Direção visual: fantasia sombria, pedra/carvão, bronze, dourado dessaturado; vermelho para perigo, azul para arcano. Referências de aspectos específicos: Tibia (perspectiva/legibilidade), Chronicon (efeitos/loot), Children of Morta (atmosfera), Darkest Dungeon II (hierarquia de UI), Loop Hero (loop automático). Não copiar assets ou interface.
- Produzir mudanças pequenas e reversíveis, branch por fase, PR com evidências, sem publicar regressões. Registrar decisões e tarefas abertas neste documento e no CHANGELOG.

## 2. Inventário de partida

| Área | Estado observado no baseline |
|---|---|
| Motor de RPG | Criação, personalização, grupo, formação, combate, consumíveis, comércio, drops, proficiências, afinidades, progressão offline e persistência presentes |
| Classes | Squire + 15 Tier 1 + 90 especializações Tier 2 (classTree.ts); docs da fase 6 registram o escopo histórico de 46 |
| Talentos/equipamentos | Catálogos JSON Tier 1 e Tier 2, talentos, receitas, oficina e arte modular presentes |
| Hunts | 7 regiões, geração procedural, andares, chefes, esquivas, ataques avisados, projéteis |
| IA | Utility AI, trava de alvo, foco coletivo, peel, posições por papel, histerese, vagas de inimigos |
| Câmera | Centro da ação e área segura, sem zoom adaptativo |
| Arte | CSV, duas poses por direção, heróis/monstros 24×32 e chefes 40×51, tiles 16×16; outros biomas reaproveitam Catacumbas |
| UI | HUD, navegação lateral, cards de grupo, modais/abas e tokens já separados |
| Ferramentas | F3, devTools, balanceHarness, estúdio /arte.html, acelerador, 62 arquivos de teste |
| Qualidade | Leitura estática; execução, FPS, comportamento real e testes no baseline ainda não verificados nesta retomada |

Últimos marcos: 03/10/2026 — câmera e Utility AI; telemetria e fluxo de ondas; ataques de assinatura; ritmo comum 5–8s e chefe 15–25s como metas históricas; andares de oito chunks e dificuldade crescente; aumento de monstros por andar. Referências: [c41ad97](https://github.com/Freyakazoide/tiny-dungeon/commit/c41ad979a454fdb0d7d574976e244edc92f01d90), [351393e](https://github.com/Freyakazoide/tiny-dungeon/commit/351393e1ab09c03e53f2a91c85fd6690da3cb988), [4a55b1c](https://github.com/Freyakazoide/tiny-dungeon/commit/4a55b1ca1de92213fd6c4fa27f3d5a97e4eb76db).

## 3. Diagnóstico técnico inicial

| Prioridade | Achado | Fonte |
|---|---|---|
| P0 | Tween de ataque apenas em X, yoyo 70ms; dano treme X e restaura coordenada anterior; ataques repetidos podem disputar o mesmo sprite | src/game/scenes/Corridor.ts:337–346 |
| P0 | Monstros recebem posição absoluta a cada renderState enquanto tweens escrevem na mesma propriedade; heróis têm corpo local, monstros não | Corridor.ts:244–280,319–346 |
| P0 | safeCenterRange centraliza quando o grupo excede a área útil; não resolve falta de espaço; considera centros e não bounds completos/overlays | src/game/run/camera.ts; Corridor.ts:124–132 |
| P0 | Heróis e monstros usam bases de depth distintas; colisão circular não corresponde necessariamente à silhueta | Corridor.ts:252,319; src/game/run/geom.ts |
| P1 | moveToward testa posição final contra outras unidades; pequena penetração tolerada e separate corrige progressivamente; verificar tunneling/ocupação em ×3 | src/game/run/world.ts:59–78,126–132 |
| P1 | Somente duas poses para caminhar; ausência de clips reais de ataque/defesa/dano | src/game/art/textures.ts; arte/LEIA-ME.md |
| P1 | Reuso de tiles de Catacumbas por paleta reduz identidade; iluminação e sombras precisam de direção artística | src/game/art/render.ts |
| P1 | GameEngine e Corridor concentram responsabilidades (~87 KB e ~31 KB no baseline) | src/game/core/GameEngine.ts; src/game/scenes/Corridor.ts |
| P2 | README, metadados e documentação histórica desatualizados; deploy originalmente sem teste/typecheck | README.md; package.json; .github/workflows/deploy.yml |

As hipóteses de runtime devem ser reproduzidas no laboratório antes de alterar regras.

## 10.0 — Recuperação, baseline e laboratório (P0)

- [x] Inventariar estado do repositório, commits, sistemas e pontos de risco.
- [x] Criar README real, ROADMAP e CHANGELOG; preservar documentação histórica e crédito do template.
- [x] Corrigir nome, descrição, URLs e versão do package.json/package-lock de forma consistente; preservar dependências e atribuições. Identidade interna inicial: 0.10.0-alpha.0 (não é release).
- [ ] Concluir baseline executável. CI inicial do PR #2: npm ci passou; 656/657 testes passaram, falha preexistente de ouro/h da Floresta Sombria e timeout RPC do Vitest. Typecheck/build ainda pendentes; detalhes em docs/fase10-baseline.md.
- [ ] Validar CI em PR/push com Node 22, testes, typecheck e build; configuração incluída nesta etapa, execução verde ainda pendente. Deploy condicionado às validações.
- [x] Laboratório V1: cinco testes novos passaram, typecheck/build passaram, proprietário abriu cinco cenários a 60 FPS nas capturas de 29/11. CI global ainda falha no balanceamento anterior. Integrar devTools/balanceHarness posteriormente.
- [ ] Presets determinísticos por seed: 1×1, grupo contra 5/10/20 monstros, corredor estreito, esquina, emboscada, arqueiro/mago, chefe, morte/revive, troca de andar; disponibilizar velocidades 0.25/0.5/1/2/3×, pause, step, reset e replay.
- [ ] Configuração de classe/arma, inimigo, quantidade, formação, hunt e andar; toggles de hitbox, alcance, área segura, bounds visuais, destinos, estados IA, alvos, vagas e trajetórias.
- [ ] Mostrar FPS/frame time, sobreposições lógicas, tempo fora da tela, trocas de alvo, deslocamento visual, número de tweens/efeitos e eventos de impacto; exportar configuração/replay.
- [ ] Documentar como contribuir, testar e fazer rollback; incluir backup/export de save antes de mudanças.
**Aceite:** baseline documentada, CI verificável, laboratório reproduz a mesma luta por seed, não escreve save/loot real, screenshots e métricas iniciais guardados; nenhuma alteração incidental na jogabilidade.

## 10.1 — Movimentação, colisões, IA e câmera (P0)

- [ ] Primeira separação visual aprovada pelo proprietário em 29/11 e quatro testes de visualMotion passaram. CI global ainda falha; extrair atores visuais de Corridor.ts: root lógico/visual interpolado, sombra, sprite filho com offset local, overlays independentes. Nenhum tween pode escrever root/world position; limitar/cancelar offsets concorrentes e zerar ao morrer, mudar de andar ou desmontar.
- [x] Filtro de snapshots no render loop aprovado visualmente pelo proprietário; sete testes passaram, typecheck/build verdes: aproximação exponencial de 28ms simulados, atraso limitado a 18px, sem extrapolação, snap em saltos >128px/reset/morte/revive/pausa. Marcha por deslocamento real renderizado, cadência limitada e idle quando para. A/B no laboratório e 7 testes puros; simulação não alterada.
- [x] Y-sort por pés na faixa comum de profundidade, nomes/barras em camada própria; proprietário observou melhora em cenários de grupo. Refinamento visual continua na 10.3.
- [ ] Auditar raios/footprints de comuns, chefes, obstáculos, distância de contato e alcance; diferenciar sobreposição de silhuetas aceitável de interpenetração lógica proibida.
- [ ] Validar primeira colisão contínua implementada: segmento contra corpos, amostragem de paredes, passo parcial, separação sem criar novas penetrações, reservas globais entre anéis; tolerância .02 célula. Testes e inspeção visual pendentes. Revisar congestionamento e recuperação de stuck com métricas.
- [ ] Refinar Utility AI sem apagar sistemas existentes: tanque segura frente/intercepta, melee ocupa vaga e flanqueia, assassino busca vulneráveis, ranged mantém faixa/linha de tiro, mago busca área, healer protege alcance dos aliados; monstros cercam e elites/chefes mantêm identidade. Histerese, leash e cooldown de decisões evitam dança/tremor.
- [x] Câmera adaptativa aprovada visualmente pelo proprietário e 11 testes de câmera aprovados; implementação: zoom 0.70–1.65, preferência exploração 1.12 e combate 1.55, bounds dos sprites + destino, HUD compensado, painel de sessão medido e culling por viewport real. Câmera exploração vs combate: bounds de heróis vivos (sprite inteiro) e inimigos prioritários, margem assimétrica para HUD/overlays, zoom adaptativo limitado com histerese e suavização; respeitar zoom/resize no cálculo e culling; evitar cortes, tremor e exposição do vazio.
- [ ] Quando enquadramento não couber no zoom mínimo, reagrupar se taticamente possível ou indicar entidade fora do quadro; não teletransportar heróis. Nascimentos distantes podem ficar fora por intenção.
- [ ] Adicionar testes unitários de câmera (grupo espalhado, boss, resize, limites, aspect ratios), regressão de colisão e testes determinísticos a 1/2/3×.
**Aceite:** nenhuma escrita visual na posição lógica; ausência de atravessamento lógico em fixtures; todo herói ativo visível quando geometria/zoom permitem, fallback explícito quando não; sem tremedeira contínua; preservar resultados lógicos de fixtures sem alterações de regras.

- [ ] Validar fluxo de fim de encontro: sem marcha de limpeza próxima nem mistura de encontros; pausa de .35s simulados após vitória (aproximação de inimigos distantes e levas preservadas). Reavaliar ritmo/harness. Arqueiro solo no laboratório agora usa o papel ranged real; retestar.

## 10.2 — Animações e peso do combate (P0/P1)

- [ ] Validar primeira máquina de estados visual (AnimationController/Registry, poses provisórias, windup real, execução, recuperação, hit, revive e death como estado; sem clips novos): idle, walk/run, engage, windup, attack, recovery, cast, block, hit, evade, death/revive; prioridade e interrupções (morte > demais), transições e fallback.
- [ ] AnimationRegistry/AnimationController implementados como primeira base; concluir AttackTimeline e clips reais; eventos com identificador/tempo de simulação, fonte/alvo, família e impacto; deduplicar, cancelar em reset e respeitar pausa/velocidade.
- [ ] Separar preparação, execução, impacto e recuperação. Sincronizar números/FX ao evento real de dano; projéteis reais usam run.shots; não duplicar projéteis nem calcular dano no render.
- [ ] Ataques por família: espada, arma pesada, arco, cajado/magia, adaga, escudo, desarmado e criaturas; compartilhar clips por corpo/arma em vez de 90 especializações.
- [ ] Validar pipeline implementado de atlas/spritesheets (quadros nomeados, duração, pivot, eventos, sockets opcionais, família/direção, fallback CSV e personalização). Estúdio DEV /animations.html, export PNG/JSON e manifestos fonte em arte/animacoes; seis testes novos, CI/visual pendentes. Clips autorais, encaixe de equipamento e importação de atlas externo continuam pendentes.
- [ ] Alvos iniciais de frames: idle 4, walk/run 6–8, espada 6–8, pesado 8–10, arco 6–8, conjuração 6–10, defesa/hit 3–4, esquiva 5–6, morte 6–8; ajustar pelo ritmo e orçamento artístico.
- [ ] Efeitos contidos de corte, projétil, conjuração, impacto, hit flash, partículas, morte/revive; reduzir movimento e intensidade visual; sem tremor permanente ou deslocamento acumulado.
- [ ] Testar ataque em quatro direções, golpes simultâneos, multialvo, DOT, crítico, escudo, cura, morte, ×3, pausa e reset.
**Aceite:** ataques distinguíveis e sincronizados; arqueiro/mago não deslizam ao atacar; offsets locais retornam a zero; animações não sobrepõem descontroladamente, não mudam DPS nem duplicam hit; 1× legível e ×3 estável.

## 10.3 — Direção artística e vertical slice Catacumbas (P1)

- [x] Art Bible e direção medieval semi-realista aprovadas. Protótipo procedural 32×48 rejeitado artisticamente e mantido somente como histórico.
- [x] Importador PNG + JSON, máscara de cores e estúdio/lab. Guerreiro, arqueiro e mago aprovados visualmente; integração inicial 10.4B.1. Não equivale a modularidade completa.
- [x] Esqueleto, Ghoul e Rei dos Ossos V2 aprovados; poses de queda/dano ainda incompletas.
- [x] Tileset exclusivo das Catacumbas e iluminação ambiente localizada aprovados; sem oclusão por geometria.
- [ ] Fechar a vertical slice somente após a consolidação de arte e efeitos da 10.4 abaixo, incluindo início, combate, chefe, escada, troca de andar e sessão longa.

## 10.4 — Consolidação visual, magias e interface 2.0 (P0 visual / P1)

Tema e arte-base já aprovados. A sequência abaixo prevalece sobre a antiga ordem dos identificadores. Não começar novas hunts ou redesenhar mais menus enquanto houver inconsistência nos heróis. Produzir os assets compatíveis em lotes pequenos, integrá-los no mesmo pipeline e publicar na branch para o proprietário testar via git pull --ff-only e npm run dev-nolog. Não entregar pranchas soltas como resultado final. Um lote de integração não significa um único PNG gigante, nem uma migração irreversível.

### 10.4A / 10.4B.1 — Estado atual (entrega parcial)
- [x] Tema compartilhado carvão/bronze/violeta, HUD, grupo, sessão recolhível e modais; tema confirmado pelo proprietário.
- [x] Atlas iniciais e retratos PNG ligados à arma equipada, com máscara de cores, no jogo principal e em parte da UI.
- [ ] Paridade visual e personalização completa. Feedback de 29/11: dois retratos novos, terceiro clássico; prévia do editor ainda clássica e cores não correspondem ao visual novo. Não considerar a migração aprovada.
- [ ] Identificar a arma real do terceiro personagem e o motivo exato do fallback (família sem atlas, sem arma, falha de carga ou mapeamento). Não assumir a causa pelo print.

### 10.4B.2 — Fonte única dos sprites e editor (próxima implementação, bloqueador)
- [ ] Centralizar em um resolvedor puro a seleção visual por personagem, arma/equipamento real, Look normalizado, atlas disponível e opção de arte. Consultar catálogo de itens/gear e classificação de famílias existentes; cobrir todos os IDs de armas, sem adivinhar por nome de exibição.
- [ ] Compartilhar seleção, cache, carregamento e estados explícitos (carregando, novo, indisponível, clássico escolhido) entre arena, ficha, cards, seletor, equipamento, grupo e editor. Não mostrar o retrato de outro personagem durante carregamento; não alternar de atlas durante cast, hit ou morte.
- [ ] Ao trocar personagem, resetar o draft de nome/aparência sem aplicar alterações a outro ID. O editor recebe personagem e arma reais; as quatro direções usam o atlas PNG e o Look em edição, inclusive antes de Aplicar. Aplicar atualiza imediatamente todas as superfícies; cancelar restaura. Criação sem arma tem base neutra explícita, sem inventar espada equipada.
- [ ] Cabelo/pele/armadura/capa: revisar as máscaras reais (metal/contorno preservados), incluindo pixels de segmentação incorreta. Formas ainda não suportadas exibidas claramente, mantendo opção clássica temporária até as camadas chegarem. Não fingir que capa removível ou penteado novo funcionam antes da arte.
- [ ] Testes de troca A/B/C, arma arco/cajado/espada/outras/sem arma, carregamento assíncrono fora de ordem, erro de PNG, mudança de cor, aplicar/cancelar, reabrir ficha, recarregar página, quatro direções e mudança de equipamento na arena.
**Aceite B.2:** os personagens suportados mostram exatamente a mesma identidade e cores em todas as telas, incluindo editor; não há troca indevida de sprite nem corrupção. Fallback justificado e rastreável, não silenciosamente misturado. Não remover arquivos ainda.

### 10.4C — Magias e habilidades FX 2.0 (prioridade artística imediatamente após B.2)
- [x] C.1 Inventário de efeitos: catalogar SPELLS/SPEC_SPELLS, spellFx, proficiências, tipo de alvo e eventos GameFx, windups, run.shots e status. Identificar ataques físicos, ranged, magias arcanas sem elemento, nove elementos e efeitos de monstros. Mapa habilidade -> clip e fallback explícito; auditar casos sem evento suficiente (buff, shield, alvo múltiplo e DoT).
- [x] C.2 Contrato único de FX importados (PNG + manifesto JSON, frames/pivot, duração, âncora fonte/alvo/chão, tamanho visual, direção, fases, alpha, limites de atlas). Compartilhar carregamento/validação/cache com a infraestrutura de arte onde fizer sentido; efeitos não precisam de máscara de cabelo. Não exigir contrato de quatro direções de ator para explosão ou aura.
- [x] C.3 Primeiro lote completo de teste: fogo (chamas, impacto), gelo (estilhaços), energia (descarga), cura sagrada, barreira e corte físico. Produzir spritesheets originais transparentes, revisar quadros e integrar diretamente ao repo/lab antes de multiplicar. Projétil real acompanha run.shots; magia instantânea não inventa voo ou atrasa dano.
- [ ] C.4 Segundo lote: terra, veneno, morte, psíquico, arcano, flechas, buffs, regen, status persistentes, golpes em área e efeitos específicos do Rei dos Ossos. Variantes por forma e tipo de alvo; reutilizar famílias de efeitos em habilidades compatíveis, produzir efeitos exclusivos para habilidades marcantes, não centenas de cópias de ícones.
- [ ] C.5 Integrar FxTimeline, ordem de camadas, pooling/culling, modo reduzido, pausa, 1×/3×, número máximo de instâncias. Distinguir preparação/telegraph real, execução, impacto, cura, absorção, buff e efeito persistente; não sobrepor indicadores de perigo. Evitar duplicar release por alvo. Adicionar metadados visuais aos eventos somente se necessários, sem alterar RNG, dano, custo, cooldown ou alcance.
- [ ] C.6 Estúdio de magias por habilidade/elemento com seleção de alvo único, múltiplo, área, repetição, pausa/step e comparação com legado; testar no jogo principal com os atlas carregados automaticamente, não somente em prancha. Ícones PNG de magia ligados ao mesmo catálogo, não confundir ícone com FX.
**Aceite C:** efeitos reconhecíveis por forma, cor e movimento, com origem/alvo corretos, sem símbolos provisórios nas habilidades cobertas e sem efeito fictício de dano. Medir estabilidade, legibilidade e desempenho em combate real. Aprovação visual do proprietário antes de generalizar.

### 10.4B.3 — Completar o pacote visual dos heróis (após primeiro lote de FX; pode produzir arte junto de C.4)
- [ ] Completar famílias heavy, dagger, fist, sem arma e suporte; conferir catálogo real de armas de classes e especializações (não mapear todas para espada). Arquétipo de curandeiro quando compatível com equipamento/papel visual; preservar escolha de classe e regras.
- [ ] Criar camadas autorais alinhadas por direção/frame: corpo sem acessórios, cabelos dos seis estilos, elmos/capuzes/adornos, capa removível, armas e escudos. Corpo subjacente completo e ordem de oclusão por pose; composição sem deslocar o pivot ou trocar escala. Manter aparência antiga nos saves e não atribuir equipamento inexistente. Começar por guerreiro, generalizar só após aceite.
- [ ] Completar reações e locomoção de arqueiro/mago e dos monstros aprovados: dano, guarda, esquiva, recuperação, morte/revive, cast/ataque quando faltantes. Corrigir mãos espelhadas e armas encurtadas quando necessário. Fallback do mesmo atlas até haver clip, sem prometer animação inexistente.
- [ ] Revisar máscaras, cores, margens e consistência artística de todas as famílias. Empacotar atlas por família, camadas e FX no catálogo comum; carregar sob demanda quando apropriado, não duplicar todas as combinações de cor em disco.
**Aceite B.3:** cores e formas escolhidas aparecem no editor e na arena, todas as famílias de armas reais têm visual compatível, mudanças de equipamento não mudam física. A troca de personagem e criação funcionam sem depender de sprite antigo para personalização.

### 10.4D — Interface e ícones finais (depois da cobertura de heróis e FX)
- [ ] Substituir ícones dos menus, atributos, proficiências, classes, talentos, magias, slots, itens, loot e raridade por arte consistente e legível. Ícones de item podem compartilhar família; não prometer um sprite único para todo item.
- [ ] Revisar ficha, inventário/equipamento, comércio, formação, classes/talentos, hunts e sistema: hierarquia, densidade, comparação, busca/filtros, tooltips, toasts, cooldowns, estados vazios, teclado e foco. Preservar controles, atalhos, saves e canvas. Resolver cortes/scroll da ficha e prévia de aparência.
- [ ] Testar 1280×720, 1920×1080, viewport estreito e escalas de UI 90/100/115%; modo reduzido; arena e HUD não podem ocultar combate crítico.
**Aceite D:** todas as telas principais coerentes com o catálogo artístico, sem regressão funcional.

### 10.4E — Fechamento da vertical slice e retirada gradual do legado
- [ ] Auditar referências a CSV, sprites procedurais, imagens/ícones antigos, efeitos de símbolos e fallbacks. Remover somente recursos comprovadamente sem consumidores, incluindo testes, criação, backup, ferramentas DEV e regiões não migradas. Preservar baseline de rollback via Git; não apagar arte necessária às seis hunts.
- [ ] Validar Catacumbas completa no jogo principal, com heróis personalizados, magia, boss, morte/revive, loot e nova escada; medir FPS, memória, carregamento inicial, cache e troca de look. Comparar cenas com mesmo seed, escala e câmera.
- [ ] Em paralelo desde B.2, resolver regressões de CI antes de promover/merge: movimento Floresta Sombria, XP/h e ouro/h, geração de texturas e RPC timeout. Reproduzir baseline determinístico, isolar causa, não alterar limites para mascarar falhas.
**Gate de expansão:** aceite visual do proprietário e testes/typecheck/build sem regressões; confirmar que os recursos legados ainda necessários estão explicitamente listados. Depois iniciar 10.5, região por região.

## 10.5 — Identidade das sete hunts (P1)

- [ ] Catacumbas: validar padrão da vertical slice.
- [ ] Floresta Sombria: árvores, raízes, neblina, vegetação e identidade dos lobos/bandidos/chefe.
- [ ] Pântano Tóxico: água, lama, esporos, criaturas e perigos de veneno.
- [ ] Minas Esquecidas: trilhos, madeira, minério, cristais e golems.
- [ ] Fortaleza de Gelo: neve, gelo quebrado, muralhas, frio e criaturas.
- [ ] Vulcão Ardente: lava, pedra vulcânica, brasas e ataques de fogo.
- [ ] Templo Profano: altares, símbolos, rituais, arquitetura corrompida.
- [ ] Tilesets e decoração exclusivos (não só paletas), iluminação/ambiente, monstros e chefes coerentes; checar geração, obstáculos, colisão, legibilidade e licenças por região.
**Aceite:** sete hunts reconhecíveis por silhueta, arquitetura e paleta, com transições e combate estáveis.

## 10.6 — Performance e polimento (P1)

- [ ] Pooling/culling de efeitos, cache/atlas de texturas, cleanup de tweens/listeners, estabilidade de memória; respeitar pausa e tab oculta.
- [ ] Medir FPS/frame times e memória em dispositivo de referência declarado, ×1/×3 e sessão longa; meta inicial de 60 FPS quando hardware permitir, sem travamentos sustentados.
- [ ] Validar saves antigos, migração/backup/import-export, progressão offline, retorno da aba, compra automática, revive, troca de hunt/andar e encerramento de sessão.
- [ ] Regressão completa, playtest visual, acessibilidade, changelog e release candidata.
**Aceite:** teste/build/typecheck verdes, nenhuma regressão de save/economia, sessão prolongada estável, aprovação do proprietário.

## 11.0 — Expansão de gameplay (P2, após aceite da Fase 10)

- [ ] Revisar economia, drops, progressão, XP/h, ouro/h, consumo, dificuldade e builds usando balanceHarness e métricas reais. Respeitar regras existentes até revisão aprovada.
- [ ] Variar encontros, elites, padrões de boss, objetivos e decisões de risco/recompensa.
- [ ] Bestiário, descobertas/codex e recompensas de exploração.
- [ ] Equipamentos e loot de longo prazo, efeitos e sinergias de builds, novos sinks e objetivos de endgame.
- [ ] Revisar onboarding, formação, autosupplies e clareza da progressão; novas classes apenas se houver lacuna mecânica demonstrada.
**Aceite:** propostas detalhadas e balanceadas individualmente, sem acumular conteúdo antes de consolidar experiência.

## 4. Arquitetura-alvo (incremental)

```text
src/game/
  core/                    # simulação, estado, eventos, persistência via adaptador
  run/                     # IA, geometria, movimento, geração, câmera pura
  data/                    # dados e balanceamento
  art/                     # CSV + atlas/metadados, composição
  presentation/
    actors/                # HeroActor, MonsterActor
    animation/             # AnimationController, AnimationRegistry
    combat/                # AttackTimeline, ImpactEffects, DamageNumbers
    camera/                # CameraController
    environment/           # WorldRenderer, Lighting
  scenes/                  # Corridor e CombatLab (ou rota DEV isolada)
  systems/                 # regras existentes
src/ui/                    # React, tokens, componentes e modais
```

Mover responsabilidades apenas quando necessário e em pequenos commits. GameEngine.ts pode ser dividido por domínio posteriormente, mantendo contratos públicos, saves e testes. Não criar arquivos vazios apenas para satisfazer a arquitetura.

## 5. Protocolo de validação

Antes de cada etapa: reproduzir o problema, definir fixture/seed, capturar métricas e baseline. Depois: npm test, npx tsc --noEmit, npm run build-nolog; testar visualmente os casos afetados. Não editar testes para esconder regressões; atualizar expectativas somente quando regras mudarem deliberadamente. Comparar resultados determinísticos, DPS, XP/h, ouro/h, consumo, mortes e duração de encontros quando lógica for alterada. Validar arte em movimento e não só screenshots.
PR: listar tarefas fechadas, arquivos alterados, comandos/resultados reais, evidências, riscos, migração e rollback. Atualizar este roadmap e CHANGELOG no mesmo PR. Se um teste não puder ser executado, declarar pendente.

## 6. Próxima ação

Executar 10.4B.2 (resolvedor visual e editor PNG), depois 10.4C.1–C.3 (catálogo, contrato e primeiro lote de magias). Completar 10.4C e 10.4B.3 em lotes compatíveis, então D e E. 10.5/10.6/11.0 ficam condicionadas ao gate de expansão. Os registros abaixo são histórico cronológico, não instruções vigentes nem declarações de aceite atual.

### Registro 10.1C — feedback do proprietário
1×1 aprovado (fim de combate) e arqueiro solo aprovado (corrida/desvio). Grupo melhor, porém Kael alternava deslocamentos sob pressão. O preset padrão é só uma frente (Aldric), Kael e Lyra atrás, apesar de Lyra usar cajado melee; novo preset dupla frente para isolar a hipótese. Recuo em grupo prefere destinos seguros perto de protetores e mantém destino válido, sem ampliar hitbox nem mudar o solo. CI 46268709792: 679/679 testes, typecheck/build verdes; timeout RPC ainda torna workflow vermelho. Refinamento novo aguardando CI e comparação visual. Fluidez/câmera permanecem pendentes.

### Registro 10.1F — recuperação de bloqueios
Após .7s de bloqueio, herói em grupo durante travel/engage/peel/recoverPosition tenta desvio curto por ângulos determinísticos. Segmento validado pela colisão, respeita zona de roam/leash/âncora, armadilhas e ameaça avisada. Desvio temporário com duração .9s, cooldown 1.2s, cancelamento quando objetivo muda ou perigo aparece. Não altera arqueiro solo, recuo, esquiva, aggro, alcance ou velocidade. F3 mostra desvio verde; laboratório conta desvios escolhidos e bloqueios abandonados. Cinco testes puros novos; validação visual e CI pendentes. O refinamento amplo de classes/papéis continua sujeito a playtest e balanceamento, não declarado concluído por esta entrega.

### Registro 10.2A
Perfis espada, pesado, arco, cajado, adaga, punho, magia e criatura; execução imediata no evento, preparação somente quando windup real existe, recuperação e reação a dano. Eventos carimbados com ID, relógio do analisador, mapa e posições; aceleração entrega até 128 FX por quadro, catchUp continua silencioso. Sprite filho recebe offset/rotação/escala temporários; posição lógica não muda. Projéteis reais continuam em run.shots; magia instantânea recebe efeito sem voo atrasado. Pausa congela poses/tweens, passo lógico atualiza evento sem garantir avanço exato de todos os FX. Morte mantém lápide/partículas existentes; defesa explícita, clips de morte, spritesheets e antecipação real dos heróis ficam pendentes. Seis testes puros novos, CI/visual pendentes.

Pendência de regressão 10.1F: CI 46287970531 (704/706) falhou no limite de viradas bruscas na Floresta Sombria (16 > 8) e ouro/h (2.0576 > 2), além de timeout RPC. Cinco testes de desvio e typecheck/build passaram. Investigar antes de integrar master; não afrouxar os limites. 10.2A não altera IA.

### Registro 10.2C
Manifesto Squire com 196 quadros novos (7 poses × 7 famílias × 4 direções), 204 com os legados. Armas: espada, pesada, arco, cajado, adaga, manoplas, magia. Cada família tem postura, caminhada, preparação, release/follow e recuperação, com arma desenhada e âncora dos pés. Armas reconhecidas também fora do ataque, pivots e sockets autorais, sem rotação/escala/deslocamento integral dos quadros novos. A prévia mostra ciclo completo; no combate a preparação só aparece quando há windup real. Cor/penteado/capa preservados, left espelhado para composição. Equipamento ainda representativo da família, não o visual de cada item; monstros, idle respiratório, caminhada 6–8 quadros, defesa, esquiva, morte e arte final pendentes. CI/visual pendentes; não altera regras de combate.

### Registro 10.2D
Proprietário aprovou visualmente os primeiros quadros por arma. Acrescentados 156 quadros derivados em pixels (140 por família/direção e 16 de queda), total 360 no atlas do Squire. Reação ao dano preserva a família; barreira visual somente quando absorção real leva dano de monstro a zero; esquiva usa estado evade durante deslocamento. Queda heroica de 420ms até lápide e levantar via evento revive; morte de monstros continua legado. Não muda invulnerabilidade, defesa, dano ou IA. Poses discretas derivadas da arte anterior, ainda não arte final; CI e playtest pendentes. Aumentado limite do atlas a 512 frames/clips e até 16 colunas. CI 10.2C em andamento ao iniciar.

### Registro 10.2E
Timeline de 96 efeitos, camada gráfica única, partículas determinísticas, corte/elementos/barreira/cura/morte/revive, crítico real e flecha lógica. Opção de intensidade reduzida e métricas no laboratório. CI e visual pendentes; dano e IA não alterados.

### Registro 10.3A
Redesenho Squire de 24×32: cabeça menor com face/perfil/nuca, armaduras segmentadas, couro/metal, pernas e botas, diferenças por família; 196 quadros adicionais para idle de 4 e caminhada de 6, total 556. Pivots, armas, look e hitbox preservados. Estúdio compara versão anterior. Primeira direção artística, ainda corpo compartilhado por famílias e sem retratos novos; monstros e cenário pendentes. CI/visual pendentes.

### Registro 10.3A.1
Protótipo de guerreiro de espada, 148 quadros nativos em 32×48 (quatro direções, 10 estados), pivot 16,48; atlas isolado e comparação à mesma escala no estúdio. Opção DEV no laboratório sem alteração de gameplay; jogo principal e famílias restantes preservados, cast usa fallback 24×32. Personalização inicial de cor/cabelo/capa/adornos, espada representativa; não há equipamentos individuais ou escudo modular. Lâmina pode encurtar em poses extremas para caber, queda usa deformação discreta em pixels; revisar arte e animar poses-chave antes de aprovar produção. Não migrar demais classes antes de feedback. CI anterior 726/728, testes de texturas e viradas da Floresta Sombria falharam, TypeScript/build passaram; timeout RPC. Novos testes/visual pendentes.

### Registro 10.3A.1b
Feedback: silhueta lateral e alternância de tamanho rejeitadas. Causa identificada: troca de atlas 32×48 para 24×32 em estados sem clip (ex.: cast). Seleção estável por arma; fallback repouso no mesmo atlas. Importação DEV de PNG + manifesto JSON, local ou em public/arte-importada/guerreiro, com validação de dimensões, retângulos, pivot constante, referências e transparência; preview e combate isolado. Sem PNG artístico definitivo nesta etapa; o protótipo procedural não será expandido. Próximo: produzir/aprovar um spritesheet de arte real e então incorporar ao jogo principal. CI anterior 729/731, testes do protótipo, TypeScript e build aprovados; falhas de IA Floresta Sombria e XP/h Vulcão, timeout RPC. Não alterar limites.

### 10.3A.2 — contrato de personalização
Proprietário aprovou a estética da imagem conceitual e exigiu preservar personalização. [Especificação de máscara](docs/personalizacao-arte.md). Máscara PNG indexada opcional, quatro regiões reais do Look, quatro tons, preserva pixels não marcados. Estúdio permite prévia e comparação; laboratório utiliza cores individuais existentes sem alterar saves. A capa ausente, penteados e acessórios exigem camadas/arte adicional. Ainda não há PNG final aprovado recortado nem máscara artística correspondente. CI e visual pendentes.

### Registro 10.3A.2b — guerreiro da prancha aprovada
148 quadros extraídos da imagem conceitual aprovada pelo proprietário, quatro direções e dez grupos de animação; atlas 384×912, células 48×48, pivot (24,46), máscara RGBA de pele/cabelo/tecido/capa. A célula de 48px é margem artística para lâminas e poses, não hitbox. Recorte, transparência, alinhamento em escala comum e segmentação cromática preliminar por código; não equivale a revisão manual quadro a quadro. PNGs e JSON armazenados em public/arte-importada/guerreiro; laboratório e estúdio carregam automaticamente, ?imported=false desativa carga inicial. PNG original visível por padrão no estúdio; laboratório usa Look. Cast ausente usa repouso do mesmo atlas. Guard da prancha inclui escudo desenhado, não equipamento modular. Não promover ao jogo principal antes do aceite. CI e visual no navegador pendentes.

### Registro 10.3A.3 — arqueiro e mago
40 poses novas (20 por arquétipo, quatro direções, repouso, duas passadas, preparação e execução), células 56×48, pivot (28,46), escala 2× igual à do guerreiro. Prancha gerada no estilo aprovado, recortada e quantizada sem redimensionamento por pose; perfil esquerdo espelhado, máscara cromática preliminar de quatro regiões. Arco e cajado selecionam atlas pela arma equipada no laboratório; mago tem cast e recuperação spell. Reações sem desenho usam repouso do mesmo atlas; projéteis, simulação, equipamentos e jogo principal inalterados. Estúdio permite trocar arquétipo, prévia original ou recolorida, escala fixa de 3×. Próximo: revisar reações, perspectiva dos disparos, queda, personalização de forma e completar combatente ágil/suporte antes de promover ao jogo principal. CI anterior 739/741, importação/máscaras, typecheck e build passaram; timeout de texturas/RPC e viradas Floresta Sombria pendentes.

### Aceite visual 10.3A.3 — 29/11/2026
Proprietário aprovou arqueiro e mago em continuidade ao guerreiro. Manter a estética, escala comum, personalização de cores e pipeline PNG + máscara + JSON. Próxima prioridade: 10.3B (esqueleto, ghoul, Rei dos Ossos), seguida de 10.3C (Catacumbas) e 10.3D (iluminação). As reações faltantes dos heróis, corpos de combatente ágil/suporte e equipamento/penteado modular continuam pendentes; aceite visual não equivale a aprovação de todas as animações ou merge. CI 46314522970: 743/744, TypeScript/build e testes de importação/máscaras aprovados. Falha Floresta Sombria 16 > 8 e timeout RPC permanecem impeditivos de merge.

### Registro 10.3B — monstros das Catacumbas
72 quadros PNG (24 por criatura), quatro direções, seis poses (repouso, duas passadas, preparação, ataque, caída). Esqueleto e Ghoul em células 64×56; Rei dos Ossos em 96×80, escala 2×, pivots fixos. Três atlas carregados no jogo principal via Preloader e no laboratório/estúdio via painel, com fallback legado se o arquivo não carregar. Heróis aprovados continuam no laboratório até completar personalização de forma; jogo principal preserva heróis anteriores. Limites opacos da imagem orientam câmera e barras, sem alterar física. Corpo derrotado separado e limitado a 32, fade após 900ms simulados, sem alvo/colisão; morte final de uma pose, não animação completa. Preparação segue windups reais, marcadores não afetam combate; sem novo ataque/phase do chefe. Prancha IA recortada por componentes, quantizada e alinhada; ainda requer revisão visual quadro a quadro. Reações de dano específicas não desenhadas; tint/FX real e repouso. Próximo: cenário Catacumbas 10.3C. CI anterior 743/744, TypeScript/build passaram; viradas Floresta Sombria e timeout RPC pendentes. CI novo pendente.

### Registro 10.3C — Catacumbas e Rei dos Ossos V2
Proprietário aprovou esqueleto e ghoul; pediu revisão do Rei dos Ossos (golpe de braço pouco legível, paleta roxa). Novo atlas com 24 poses extraídas da nova prancha, célula 112×88, pivot (56,84), escala 2× e corpo na altura anterior. Golpe com lâmina e arco violeta, preparação, cast explícito, recuperação; release físico usa perfil visual heavy e hit/guard não interrompem execução do chefe. Não altera dano, windup ou física. O terreno usa atlas PNG derivado da arte conceitual: oito pisos, seis fachadas com pedras/nicho/estandarte/tocha/santuário/estátua, três topos (dois selecionados), preenchimento escuro e quatro props (pilar, coluna quebrada, sarcófago e ossada). Seleção determinística por célula, objetos sólidos apenas em obstáculos já existentes e ossos decorativos no chão, sem mapa fixo ou alteração de RunPlan. Carregamento automático em jogo e lab, fallback legado; demais seis regiões preservadas. Escadas recoloridas; iluminação estática embutida nos tiles, luz dinâmica e sombras dedicadas ficam para 10.3D. CI/visual pendentes; não promover ao master antes de regressões resolvidas.

### Registro 10.3D — luz e atmosfera
Aceite do proprietário para Catacumbas e Rei dos Ossos V2. Halos locais âmbar/violeta ancorados nos tiles de tocha/santuário; tonalidade ambiente suave nos tiles, sombras suaves dos atores/cadáveres no chão, partículas determinísticas em luzes próximas. Camadas abaixo dos avisos de perigo e dos atores; cores dos sprites e HUD preservadas. Pool limitado a 20 luzes, 96 sombras e 60 partículas, modo reduzido até 10 luzes sem oscilação/partículas, desligado retorna ao terreno aprovado. Pausa congela relógio da atmosfera; iluminação exclusiva Catacumbas, automática no jogo principal e selecionável no laboratório. Sem oclusão física por parede, shader de sombras projetadas ou alteração da simulação; revisão visual/performance pendentes. Último CI 46318897373: 749/752, Catacumbas/TypeScript/build verdes; timeout texturas/RPC, viradas Floresta Sombria e ouro Catacumbas acima do limite pendentes. Próxima etapa 10.4 UI; resolver regressões antes de merge.

### Registro 10.4A — UI 2.0 e roadmap de magias
Proprietário aprovou atmosfera das Catacumbas e pediu evolução de efeitos de magia. Shell e kit compartilhado receberam tema medieval carvão/bronze/violeta, HUD de andar, grupo com avatar e vitais numéricos, status e contagem real de recargas (não representa prontidão completa), sessão recolhível. Mesmos menus, atalhos e ações. A arte dos retratos ainda usa Look legado do jogo normal, sem novos PNGs ou alterações de save. Revisão detalhada de cada tela/ícones em 10.4B; FX autorais 10.4C antes das demais regiões. Testes e inspeção visual pendentes; não declarar 10.4 concluída.

### Registro 10.4B.1 — retratos e heróis no jogo principal
Proprietário confirmou tema 10.4A no print e pediu substituir sprites antigos gradualmente. Atlas de espada/arco/cajado carregados no Preloader, utilizados no jogo principal e retratos React pela arma equipada; cores salvas reaproveitadas pela máscara. Opção Sistema > Opções > Nova arte dos heróis (padrão ligada, persistência de UI, não altera saves). Fallback clássico para arma sem atlas/sem arma, falha de carga, corpos não suportados ou opção desligada. Aparência de penteado, elmo, capa e equipamento individual ainda representativa; editor de aparência clássico preservado e não apagar arquivos antes de equivalência modular. Retratos recortados do idle frontal, cache 64, descarte de variantes Phaser sem referência após atualização (até quatro não usadas). Ficha compactada e prévia no equipamento. Outros ícones e revisão dos demais layouts pendentes em 10.4B; magias 10.4C permanece próxima prioridade. CI e visual pendentes.

### Registro de replanejamento 10.4B.2 — 29/11/2026
Feedback do proprietário: retratos mistos e editor de aparência ainda legado. Priorizar consistência dos sprites, e logo em seguida FX de magia; agrupar produção/importação no catálogo comum, entregar commits testáveis, não enviar imagens soltas. Não remover arte legada antes de paridade. CI 46322032271: 755/759, dois testes novos de retratos passaram, TypeScript e build passaram. Pendências: teste de texturas, viradas Floresta Sombria 16 > 8, XP/h Vulcão .157 < .4, ouro Catacumbas 1.6548 > 1.6, RPC timeout. Revisão apenas documental, nenhuma correção de runtime nesta entrega.

### 10.4B.2 — primeira implementação e decisão de escopo
Proprietário aprovou o pacote e excluiu áudio integralmente: sem música, sons, mixer, ambientação sonora ou dependências de áudio. Resolvedor visual centralizado por IDs reais do catálogo (português/inglês), família explícita sem atlas; combate principal e retratos compartilham seleção. Editor de aparência utiliza PNG nas quatro direções e cores em edição, com fallback identificado, ficha reflete draft e troca de personagem fecha editor. Penteados/elmos/capa removível e famílias sem arte continuam pendentes em B.3; não remover legado. CI/aceite visual pendentes.

### Registro 10.4C.1–C.2 — catálogo e contrato inicial
[Contrato FX 2.0](docs/fx-2.md): catálogo derivado de SPELLS, tipos/elementos/alvos reais, auditoria de eventos, importador PNG + manifesto independente de direções, validação e amostragem de quadros. Sem alterações de runtime de combate. Primeiro lote artístico, eventos específicos, renderização, estúdio e integração permanecem pendentes C.3–C.6. Testes adicionados; CI pendente. Sem áudio, conforme decisão do proprietário.

### Registro 10.4C.3 — primeiro lote FX PNG
Atlas original estático indexado (384×480, 78 quadros, 13 clips de fogo/gelo/energia/cura/barreira/corte/físico), arte criada por composição de formas e tons em pixels offline, não geração de geometria a cada frame. Carregamento Preloader, renderizador Phaser em pool limitado a 96, duração do manifesto, fallback explícito, seletor de comparação no lab e modo reduzido no jogo. spellId nos eventos reais de cast/dano/cura, alvos de barreira conforme release, sem alteração de regras; projéteis lógicos preservados. Sem persistência de aura/shield, sem beam completo entre fonte e alvo, sem segundo lote e sem estúdio dedicado nesta etapa. CI anterior 762/764; typecheck/build e cinco testes novos aprovados, textura e viradas Floresta Sombria e timeout pendentes. Nova CI e avaliação visual pendentes. Sem áudio.

### Registro 10.4C.4 — segundo lote e estados vinculados
Segundo PNG indexado estático (384×960, 156 quadros, 26 clips); terra, veneno, morte, psíquico, arcano, sagrado, flechas, aplicação de regen/buff, persistentes de barreira, regen, buff, fogo, gelo, veneno, energia, psíquico e sangramento. Dois lotes carregados independentemente e combinados sem reamostragem, 234 quadros/39 clips; falha de lote preserva outro. Projéteis seguem exclusivamente run.shots, pivot na ponta, fallback geométrico para os não renderizados. Efeitos persistentes derivados de snapshot, sem alteração de saves/combate, um por família/ator, até 32 instâncias adicionais aos 96 transitórios. Pausa segue relógio da run; desligar FX restaura legado. Ainda faltam culling específico, raios de longo alcance, áreas e FX exclusivos do Rei dos Ossos, estúdio e ícones; não marcar C.4 integralmente concluída. CI anterior 765/767, TypeScript/build e 3 testes C.3 passaram; Floresta viradas, Catacumbas ouro e RPC timeout pendentes. Novos testes e visual em validação. Sem áudio.
