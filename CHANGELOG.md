# Changelog — Tiny Dungeon

Registre mudanças por fase, com links de commits, validação real e limitações. Não confundir tarefa planejada com implementação.

## 2026-11-29 — Retomada / Fase 10.0

### Documentação
- Inventário do projeto e análise da arquitetura no baseline 4a55b1c.
- Roadmap oficial 10.0–10.6 e 11.0: recuperação, laboratório, movimentação/IA/câmera, animações, arte, interface, sete hunts, áudio/polimento e expansão.
- README específico do jogo e diagnóstico técnico inicial com protocolo de regressão.
- Direção aprovada: preservar engine, construir vertical slice de Catacumbas e priorizar experiência visual antes de adicionar conteúdo.

### Infraestrutura (Fase 10.0)
- Identidade npm Tiny Dungeon, versão inicial 0.10.0-alpha.0 (sem release), URLs corrigidas e lockfile alinhado sem alteração de dependências.
- Script typecheck e workflow de validação em PR; deploy condicionado a testes, typecheck e build. Resultado da execução ainda pendente.

### Laboratório de Combate (primeira implementação)
- /lab.html DEV-only com instância independente do motor, renderer Phaser real, seed, passos fixos de 50ms, modo procedural/controlado, solo/grupo de três, seleção de arma, hunt, andar, inimigo e quantidade, métricas e overlay F3.
- Adicionados testes de parâmetros, isolamento, passos e reprodução por seed. Execução e inspeção visual ainda pendentes; controles de animação quadro a quadro, camadas separadas e métricas avançadas permanecem no roadmap.

### Fase 10.1A/B — primeira separação visual
- Root do herói/monstro fixo na posição dos pés, sprite filho com offset absoluto limitado (ataque até 6 px, reação até 3 px). Impulsos direcionais sem acúmulo, reset em morte/revive/troca de mapa. Arco e magias sem avanço corporal genérico; física/dano não alterados.
- Profundidade comum por Y dos pés para heróis, monstros e pilares; nomes/barras independentes.
- Laboratório: término opcional do encontro inicial, picos/tempo de colisão lógica, caixas de sprite, tempo de herói cortado pela tela e pico de offset. Medições visuais aproximadas por quadro, não determinísticas.
- CI anterior: 661/662 testes, cinco novos aprovados, typecheck e build passaram; falha antiga de ouro/h e timeout. Capturas do proprietário: cinco cenários abertos a 60 FPS, zero colisões e centros fora da área segura no instante das imagens. Esta alteração ainda precisa de CI e teste visual.

### Fase 10.1C — colisão contínua e encerramento
- Retirada da marcha automática por HP baixo enquanto o combate está próximo; só iniciar novo encontro após limpar o anterior e pausa de 350ms simulados. Aproximação distante, levas e perseguição tática preservadas; pode afetar duração/XP/h.
- Trajeto contra corpos por segmento, parede amostrada a cada .12 célula, passo parcial, correção de sobreposição sem empurrar para terceiro; reservas de vagas entre anéis e tolerância de contato .02. Raios, alcance e dano preservados.
- Laboratório: corrigido modo corredor nos testes (setup antigo desabilitava RUN_CONFIG); configuração restaurada após cada chamada; arco solo usa ranged em vez de tank. Métrica de colisão alinhada à tolerância nova.
- Feedback do proprietário: 10.1A/B visualmente melhor em 1×1 e grupo; marcha prematura no fim e arqueiro parado observados. CI anterior 666/668, quatro testes visuais passaram, typecheck/build verdes, falha do fixture e falha antiga de ouro/h + timeout. Nova CI ainda pendente.

### Proteção da retaguarda (refinamento 10.1C)
- Laboratório ganha preset de duas espadas na frente e Kael atrás; mostra linha, papel e inimigos com vaga em cada herói. Preset original preservado.
- Arqueiro ameaçado com protetores saudáveis prefere recuos seguros perto deles e mantém destino anterior enquanto válido; sem alterações no solo, hitbox, aggro ou alcance. Testar visualmente.
- CI anterior: todos os 679 testes passaram, typecheck/build verdes; timeout RPC permanece. Feedback: 1×1 e solo ranged aprovados, grupo melhor mas Kael ainda alterna recuos.

### Fase 10.1D — fluidez da apresentação
- Filtro visual de pés entre snapshots: convergência exponencial, limite de atraso de 18px, snap para saltos/reset/morte/revive/pausa. Nomes, barras, anéis de foco e Y-sort acompanham os pés renderizados; hitboxes continuam no estado lógico.
- Duas poses existentes passam a seguir deslocamento renderizado e cadência limitada (4–10 trocas/s simulados); sem caminhada quando parado. Não são novos sprites/ataques.
- Laboratório: comparação suavização on/off e métrica de atraso dos pés. Sete testes puros adicionados. Nenhum ajuste de GameEngine, world, dano, velocidade, saves ou IA nesta etapa.
- CI anterior (6ca217b): 682/683, quatro testes de cobertura aprovados, typecheck/build verdes; Floresta Sombria XP/h 0.2833 da referência contra mínimo .4 e timeout RPC. Investigar variabilidade antes de merge; sem retocar limites. Feedback do proprietário positivo; não foram fornecidas métricas dos dois presets.

### Fase 10.1E — câmera adaptativa
- Zoom 0.70–1.65, exploração preferida 1.12, combate 1.55; fit por bounds renderizados + destino e inimigos relevantes, afastamento prioritário para preservar heróis, aproximação gradual após histerese. Área útil assimétrica considera painel da sessão e HUD; limite mínimo mostra aviso. Culling usa viewport real em vez de scroll bruto. HUD com compensação de escala/posição; nomes/barras do mundo acompanham zoom.
- Laboratório: opção zoom automático ou fixo 1×, zoom mínimo/máximo e métricas de enquadramento. Onze testes puros novos; ainda não executados. Não modifica simulação, dano ou IA.
- Proprietário aprovou visualmente a fluidez 10.1D; CI anterior 689/690, sete testes novos passaram, typecheck/build verdes; falha Catacumbas ouro 1.656 vs limite 1.6 e timeout RPC. Não mascarados.

### Fase 10.1F — recuperação de bloqueios da IA
- Heróis em grupo com destino de marcha/aproximação/peel/recuperação bloqueado tentam um desvio local validado antes de desistir. Sem atravessar corpos, sem aumento de velocidade, com cooldown e cancelamento por perigo. Mantidos recuo e esquiva, solo e regras de aggro/dano.
- F3 mostra desvio temporário; laboratório conta desvios e bloqueios abandonados. Cinco testes puros adicionados.
- CI anterior: 701/701 testes, 11 de câmera aprovados, build passou; typecheck falhou por import não utilizado em adaptiveCamera.test.ts (corrigido nesta etapa), timeout RPC permanece. Proprietário aprovou visualmente a câmera. Nova CI pendente.

### Fase 10.2A — fundação das animações de combate
- Registro de perfis por família, controlador visual de execução, recuperação, dano, windup real e revive; usa duas poses atuais e transformações locais limitadas. Não são spritesheets definitivos.
- Eventos de apresentação com ID, tempo, mapa e coordenadas de fallback; entrega limitada de FX em aceleração, catchUp silencioso. FX tratados fora do passo lógico também no jogo normal; projétil lógico sem duplicação e efeitos de execução/impacto imediatos. Novos eventos release para windups concluídos e suporte mágico, sem alteração de dano/cooldown.
- CI 10.1F: 704/706, cinco detour aprovados, typecheck/build verdes; falha de viradas bruscas (16 vs 8) e ouro/h na Floresta Sombria, timeout RPC. Investigar possível regressão antes de merge.
- Laboratório mostra estado visual e exporta contagens de fases; pausa congela poses/tweens. Seis testes novos. CI e teste visual pendentes. Defesa explícita, death clips e arte nova continuam no roadmap.

### Fase 10.2B — pipeline de atlas
- Atlas em memória gerado a partir de CSV/manifestos opcionais, quadros nomeados, padding transparente, pivots, sockets opcionais, duração relativa e eventos de apresentação. Renderer usa quadros do atlas e fallback legado; cache por gerenciador de texturas, com descarte por aparência.
- Estúdio DEV /animations.html: seleção de sprite/direção/família/estado, inspeção dos frames e âncoras, pausa, passo, velocidade e exportação PNG/JSON. Manual docs/animacoes.md. Não contém novos desenhos nem importação de PNG externo.
- Seis testes de atlas novos. CI 10.2A: 709/712, seis testes do controlador aprovados, TypeScript/build passaram; falhas de viradas e XP/h Floresta Sombria, ouro/h Catacumbas e timeout RPC. Continuam abertas; esta entrega não altera simulação.

### Fase 10.2C — primeiros quadros por arma
- Manifesto Squire com 196 quadros desenhados por partes (7 famílias, quatro direções, 7 poses), incluindo postura e caminhada com arma correta, execução, preparação e recuperação. 204 quadros com fallback legado. Pés fixos, sockets, personalização e composição espelhada left; quadros autorais não recebem deformação corporal genérica.
- Estúdio com ciclo completo para prévia. Preparação só aparece no jogo quando há windup real. Sem alteração de regras, arte definitiva/monstros/defesa/morte e equipamento específico por item ainda pendentes.
- Três novos testes do manifesto e preservação dos oito quadros CSV. CI/visual pendentes. CI anterior ainda em andamento ao iniciar esta etapa.

### Fase 10.2D — reações e queda/levantar
- 156 quadros adicionais derivados da arte do Squire, total 360 com os legados; hit por família, esquiva durante estado evade real, defesa de barreira quando absorção zera dano de monstro, queda de 420ms e levantar por revive. Pés e hitboxes preservados; não inventa bloqueio físico. Monstros continuam com morte legada.
- Estúdio com estados em português para reações; fixture concluída permite finalizar queda/FX sem reiniciar simulação. Quatro testes adicionais, CI e validação visual pendentes. 10.2C aprovada visualmente pelo proprietário.

### Fase 10.2E — efeitos
- Fila limitada de efeitos e camada única, partículas determinísticas, crítico real, flechas baseadas em run.shots, efeito reduzido no laboratório. Sem alterações de dano/IA. Dois testes novos; CI/visual pendentes.

### Fase 10.3A — primeiro redesenho dos heróis
- Redesenho de silhueta e materiais do Squire, 4 poses idle e 6 de caminhada, 556 quadros no atlas. Mantém escala 24×32, pivot, cores e famílias. Estúdio alterna arte anterior/nova; retratos da UI e monstros permanecem antigos. Primeira iteração, não vertical slice final.

### 10.3A.0 — Art Bible V1.0
- Especificação proposta de pixel art medieval semi-realista, protótipo 32×48, paleta, arquétipos, equipamento modular, monstros, cenário, iluminação, UI, ferramentas e licenças. Roadmap reorganizado para aprovar um protótipo antes de multiplicar assets. Apenas documentação; nenhuma alteração de runtime, arte, dependência ou gameplay.

### 10.3A.1 — protótipo guerreiro 32×48
- Atlas experimental separado com 148 quadros nativos, quatro direções, idle/walk/ataque/reações e pivots próprios. Estúdio compara a mesma escala; laboratório ativa/desativa em tempo real para espada. Jogo principal e demais famílias continuam atuais. Sem alteração de física, dano, saves ou meta CSV. CI e avaliação visual pendentes.

### 10.3A.1b — Importação PNG / estabilidade visual
- Importador de atlas PNG + manifesto JSON, validação estrutural e transparência, estúdio e laboratório com carregamento local ou do projeto, modelo JSON, escala 2× fixa. Sem arte final nova nesta entrega.
- Protótipo 32×48 não alterna para 24×32 em cast/recuperação sem clip: mantém o mesmo atlas e usa repouso. Âncora e escala constantes; nenhum ajuste de gameplay. Protótipo procedural fica como comparação, não aprovado artisticamente.

### 10.3A.2 — máscara de cores do PNG
- Contrato opcional de máscara indexada RGBA, validação de dimensões, tons e pixels opacos; rampas de cor para pele, cabelo, armadura/tecido e capa, sem alteração do Look existente. Atlas por aparência no laboratório e prévia de cores no estúdio. Arte final e camadas de equipamento/penteado continuam pendentes.

### 10.3A.2b — guerreiro da prancha aprovada
- Atlas PNG de 148 quadros com transparência e máscara RGBA, extraído da arte conceitual aprovada. Quatro direções, dez grupos de animação, célula 48×48 e pivots constantes. Cores e poses precisam de revisão no jogo; sem alteração de física.
- Arquivos versionados no projeto e carregamento automático DEV no estúdio e laboratório; `?imported=false` permite começar sem importação. Original disponível no estúdio; cores do Look aplicadas no laboratório. Jogo principal e demais famílias permanecem com a arte anterior.

### Validação
- Revisão estática do repositório e histórico. Nenhuma alteração de gameplay nesta etapa.
- CI inicial PR #2: npm ci passou, 656/657 testes passaram; falha de balanceamento da Floresta Sombria (ouro/h 2.1754 versus limite <2) e timeout RPC do Vitest. Typecheck/build pulados; validação visual pendente. Detalhes em docs/fase10-baseline.md. CI de PR executa checagens independentes após instalação, preservando falha geral.

## 2026-10-03 — Baseline anterior (histórico de commits)

- [4a55b1c](https://github.com/Freyakazoide/tiny-dungeon/commit/4a55b1ca1de92213fd6c4fa27f3d5a97e4eb76db): aumento de monstros por andar; descarte de runs antigas; ajustes de testes.
- [351393e](https://github.com/Freyakazoide/tiny-dungeon/commit/351393e1ab09c03e53f2a91c85fd6690da3cb988): andares de oito chunks, escada após chefe, dificuldade crescente e corredor mais largo.
- [93c4c15](https://github.com/Freyakazoide/tiny-dungeon/commit/93c4c15a4f5a5aaf5aff84b96970b15d6d7311df): ritmo por hunt e limite de afastamento na esquiva.
- [256a5ce](https://github.com/Freyakazoide/tiny-dungeon/commit/256a5ce33c4e34784ab91a14f3d94dda9dc8189b): golpes de assinatura, foco e flanqueamento.
- [c41ad97](https://github.com/Freyakazoide/tiny-dungeon/commit/c41ad979a454fdb0d7d574976e244edc92f01d90): câmera, Utility AI, ondas e ritmo.
- Histórico anterior: documentação das fases 5–7 em docs/ e histórico Git. Os números históricos não representam necessariamente o estado atual.

### 10.3A.3 — Arqueiro e mago em PNG
- Novos atlas com 20 poses cada, máscaras e manifesto, quatro direções, arco e cajado; seleção automática por equipamento no DEV e prévia no estúdio. Escala 2× constante e pivot próprio; reações ainda sem desenho usam repouso. Sem migração de saves, nem alterações no jogo principal. Testes de manifestos/seleção adicionados; CI pendente.

### 10.3B — arte importada dos monstros
- 72 poses em três atlas PNG originais, quatro direções, escala constante e pivots. Carregamento no jogo e lab, preview no estúdio, queda visual e descarte de cadáveres, bounds opacos e barras acima da arte. Sem alterações de gameplay ou saves. Reações completas, cenário e luz pendentes; validação visual/CI pendentes.

### Fase 10.3C — cenário importado e revisão do Rei dos Ossos
- Novo atlas PNG do Rei dos Ossos em violeta e ouro, 24 poses, ataque de espada legível, cast explícito e recuperação; evento de dano não cancela a animação de release em andamento do chefe. Apenas apresentação.
- Tileset PNG exclusivo de Catacumbas com piso, paredes decoradas, tochas, santuário violeta, pilares, sarcófagos e ossadas; culling e mapa procedural preservados, sem alterar colisão. Carregamento no jogo e laboratório, fallback para CSV e outras regiões intactas. Luz dinâmica e revisão no navegador pendentes.

### Fase 10.3D — atmosfera nas Catacumbas
- Iluminação localizada âmbar/violeta, sombra de contato, partículas determinísticas e tonalidade ambiente suave. Pools limitados, pausa, culling, modo reduzido e comparação desligada no lab. Jogo principal carrega automaticamente em Catacumbas; demais hunts intactas. Sem mudanças no motor lógico. Três testes puros novos; CI e inspeção visual pendentes.

### Fase 10.4A — interface medieval e plano de FX 2.0
- Novo tema compartilhado de pedra/bronze/violeta, HUD com andar, cartões da equipe com avatar, vitais e recargas, sessão compacta e recolhível; layout adaptável, foco visível e preferência de movimento preservados. Menus e lógica inalterados. Revisão individual de telas/arte de retratos em 10.4B; efeitos autorais de magias em 10.4C.

### 10.4B.1 — heróis PNG no jogo e retratos
- Atlas aprovados de espada/arco/cajado no jogo principal e retratos de ficha, grupo, seletores e equipamento. Cores do Look preservadas, opção clássica em Sistema; sem mudanças em saves, atributos ou inventário. Penteado/capa/elmo modular ainda pendentes. Fallback clássico e cache limitado; ajustes de ficha e inventário. CI/inspeção visual pendentes.

### Planejamento — consolidação e FX 2.0
- Reordenado ROADMAP após feedback de retratos/editor inconsistentes: B.2 fonte única, C magias, B.3 modularidade e animações, D interface/ícones, E validação e retirada seletiva do legado, depois regiões. Apenas documentação. CI anterior 755/759, typecheck/build aprovados, regressões pendentes.

### 10.4B.2 — seleção compartilhada e preview PNG
- Classificação por IDs do catálogo, editor com quatro direções e cores em edição, ficha acompanha draft e reseta na troca de personagem. Fallback explícito, sem remoção de sprites antigos. Áudio retirado do roadmap.

### 10.4C.1–C.2 — catálogo e contrato inicial de magia
- Catálogo derivado de habilidades reais, auditoria de eventos, importador PNG de FX e testes de contrato. Nenhum novo PNG de magia ou mudança de renderização nesta entrega; integração artística permanece pendente.

### 10.4C.3 — primeiro lote de efeitos PNG
- 78 quadros estáticos em 13 clips, fogo, gelo, energia, cura, barreira, corte e impacto físico. Metadados de habilidade em eventos reais, pool limitado, comparação no lab e fallback, sem mudança de dano ou áudio. Segundo lote, efeitos persistentes e estúdio pendentes.

### 10.4C.4 — segundo lote e efeitos vinculados ao estado
- 156 quadros em 26 clips adicionais, total 234/39. Terra, veneno, morte, psíquico, arcano, sagrado, flechas e efeitos de suporte/status. PNG de projéteis acompanha posição real; auras e status desaparecem quando o estado expira; pool de 32 além dos 96 transitórios. Sem mudança de regras ou áudio. Arte e CI ainda em validação; áreas exclusivas e estúdio pendentes.
