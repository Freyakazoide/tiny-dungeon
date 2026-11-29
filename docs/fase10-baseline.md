# Fase 10 — Baseline e roteiro de regressão

Base: 4a55b1ca1de92213fd6c4fa27f3d5a97e4eb76db, 03/10/2026. Revisão estática: 29/11/2026.
Este arquivo complementa o [roadmap](../ROADMAP.md). Resultados iniciais de CI disponíveis para o PR #2 (infraestrutura sem alterações de gameplay). FPS e execução visual ainda pendentes.

## Preparação

1. Trabalhar a partir de master atualizado, com árvore limpa; criar branch por etapa.
2. Exportar backup do save pela interface e usar perfil de navegador separado ou laboratório isolado.
3. Registrar SO, browser, resolução, CPU/GPU, Node e commit.
4. Executar os comandos abaixo na baseline e salvar resumo das falhas preexistentes.

```bash
git status
git rev-parse HEAD
node -v
npm ci
npm test
npx tsc --noEmit
npm run build-nolog
npm run dev-nolog
```

## Casos mínimos reproduzíveis

| ID | Fixture | Verificar |
|---|---|---|
| M01 | 1 melee × 1 esqueleto em quatro direções | Contato, ataque, offset zero, dano e orientação |
| M02 | Grupo × 5/10/20 inimigos | Vagas, sobreposição lógica, profundidade, stuck |
| M03 | Corredor estreito e esquina/obstáculo | Caminho livre, sem atravessar paredes/atores |
| M04 | Ranged, healer e flanqueador | Faixa de conforto, linha de tiro, peel, leash |
| C01 | Grupo espalhado e viewport pequeno | Bounds completos e área segura, zoom, fallback |
| C02 | Boss grande, emboscada, resize | Culling, bounds, ausência de trancos |
| A01 | Ataques e dano concorrentes, DOT e multi-hit | Nenhum offset acumulado/duplicação de impacto |
| A02 | Arco e magia | Projéteis reais, sincronização, sem deslizamento |
| A03 | Morte/revive, troca de andar, pausa/resume | Limpeza de eventos, tweens e poses |
| S01 | 1×/2×/3× e câmera lenta | Determinismo, apresentação estável, sem tunneling |
| S02 | Aba oculta e retorno, save/import/export | Preservação de progressão e continuidade |
| U01 | HUD, modais, inventário, talentos | Ações e leitura em desktop/viewport estreito |
| P01 | Sessão prolongada com múltiplos encontros | FPS/frame time, memória, quantidade de objetos/FX |
| B01 | Harness com seeds fixas e builds de referência | XP/h, ouro/h, DPS, duração, consumo, mortes |

Capturar seed, estado inicial, configuração de grupo, inimigos, hunt, andar, velocidade, viewport e tempo simulado. Registrar vídeo/captura antes e depois para alterações de apresentação. O F3 e ferramentas existentes são ponto de partida; laboratório novo ainda pendente.

## Contrato visual

A simulação decide posição, dano e tempo. A apresentação lê snapshots e eventos, interpola e anima filhos locais. Nunca animar coordenadas lógicas; nunca aplicar dano em callback do Phaser. Profundidade deriva do mesmo ponto dos pés para todos. Câmera usa bounds dos sprites e viewport útil com margens; quando zoom não comporta tudo, aplicar fallback explícito. Spawn deliberadamente fora do quadro não é falha. Testar silhueta separadamente da colisão de pés.

## Registro de resultados (preencher com evidência real)

| Verificação | Baseline | Após mudança |
|---|---|---|
| npm ci | Sucesso no PR #2 | — |
| npm test | 656/657 passaram; 61/62 arquivos; 1 erro não tratado | — |
| npx tsc --noEmit | Pulado após falha de teste | — |
| npm run build-nolog | Pulado após falha de teste | — |
| M01–B01 | Pendente | — |
| FPS/memória | Pendente | — |

Não iniciar migração maciça de sprites ou regiões até validar movimentação, câmera e pipeline na vertical slice.

## CI inicial — 29/11/2026

[Execução 46258704731](https://github.com/Freyakazoide/tiny-dungeon/actions/runs/46258704731), commit e1b33db (PR #2, infraestrutura sem mudanças de gameplay): npm ci passou; 656 de 657 testes passaram. Falha em src/game/core/behavior.test.ts:166: razão ouro/h da Floresta Sombria 2.1754, limite inferior a 2. Vitest também registrou timeout de RPC onTaskUpdate. Typecheck e build foram pulados após a falha. Não alterar tolerâncias, balanceamento nem excluir testes para forçar resultado verde. Reproduzir separadamente e investigar variação por seed/IDs e carga do runner. A CI de PR passa a executar typecheck e build mesmo se testes falharem, mantendo o resultado final de falha; deploy continua condicionado aos três.

## Validação visual inicial do proprietário — 29/11
Cinco cenários de laboratório abertos: solo/esqueleto, grupo/5 esqueletos, arco/ghoul, emboscada/10 e Rei dos Ossos. Capturas em 60 FPS, zero sobreposições lógicas e zero centros fora da área segura no momento fotografado; após a fixture já havia encontros naturais. Não são séries temporais nem prova de ausência de colisão. CI [46259301998](https://github.com/Freyakazoide/tiny-dungeon/actions/runs/46259301998): 661/662 testes (5 novos aprovados), typecheck/build verdes, falha anterior de ouro/h Floresta Sombria (2.029 > limite 2) e timeout RPC.

## Medições 10.1A/B
Colisão lógica acumulada por passos fixos de 50 ms; pares de caixas dos sprites e deslocamento local por quadro. Tempo fora da tela = soma de heróis com caixa parcialmente cortada × delta real durante simulação ativa (aproximação, delta limitado a 100ms). Não confundir interseção de caixas transparentes com colisão lógica. Fixture para por padrão após morte dos inimigos iniciais ou derrota; desmarcar opção para continuar. Teste visual dos novos offsets, sobreposição em Y e pausa ainda pendente.

## Feedback 10.1A/B e correção 10.1C
Proprietário observou reação mais controlada no 1×1, melhor posicionamento com vários inimigos e arqueiro isolado parado; relatou marcha antes da morte final. A causa confirmada no código era a permissão onlyMopUp (HP <= 15%). A alteração preserva aproximação distante, bloqueia limpeza próxima e novos encontros antes da conclusão, pausa .35s após vitória. Colisão contínua mantém raios, muda tolerância .08→.02 e reservas entre anéis; comparar métricas com essa diferença. Arqueiro solo antes era marcado tanque pela criação do laboratório; corrigido para ranged, ainda requer teste.
CI [46264971547](https://github.com/Freyakazoide/tiny-dungeon/actions/runs/46264971547): 666/668 testes, quatro visualMotion aprovados, typecheck/build aprovados. Falha nova de término de fixture: setup de testes roda motor antigo; LabSession passa a forçar/restaurar RUN_CONFIG.enabled de forma síncrona. Falha antiga Floresta Sombria 2.085 e timeout RPC. Não mascarados. CI e validação visual da 10.1C pendentes.

## Reteste 10.1C
CI [46268709792](https://github.com/Freyakazoide/tiny-dungeon/actions/runs/46268709792): 679/679 testes (66 arquivos), typecheck/build passaram; erro RPC onTaskUpdate permanece, CI não verde. Proprietário aprovou 1×1 e arqueiro solo; grupo melhor, mas Kael recua em zigue-zague. A fixture padrão possui apenas uma frente cadastrada; novo preset dupla frente e seleção de recuo protegido aguardam validação. Não inferir colisão física dos prints. Comparar standard e double com seed 42 e 10 esqueletos, ambos stopAfter, medir vagas, sobreposições e tempo de luta.

## Fase 10.1D
CI [46269180675](https://github.com/Freyakazoide/tiny-dungeon/actions/runs/46269180675): 682/683, testes de recuo e preset passaram, typecheck/build passaram. Falha Floresta Sombria XP/h .2832857 < .4, timeout RPC. O resultado anterior 679/679 não garante estabilidade do balanceamento. Nova etapa apenas de apresentação: filtro limitado a 18px, tempo em ms simulados, sprite/overlay acompanha pés, F3 lógico. Comparar com suavização desligada, 0.5/1/3x, pausa/step, mudança de andar, morte/revive e jogo normal. Não inferir melhora de FPS sem medição. CI/visual novos pendentes.

## Fase 10.1E
CI [46270247968](https://github.com/Freyakazoide/tiny-dungeon/actions/runs/46270247968): 689/690 testes, sete locomotion aprovados, typecheck/build aprovados. Falha em run.test.ts Catacumbas ouro 1.656 > 1.6; timeout RPC. Proprietário aprovou 10.1D, sem fornecer métricas. Câmera adaptativa adicionada com fit por bounds, zoom 0.70–1.65, insets, aviso de limite, correção de culling e compensação de HUD. Testar grupo compacto/disperso, boss, resize, zoom desligado/ligado, painel React aberto, troca de andar, x1/x3. Bounds incluem margens aproximadas, não geometria por pixel; no limite de zoom não há garantia de caber e não se altera IA nem teleporta. Novos testes/visual pendentes.

## Fase 10.1F
CI [46284814214](https://github.com/Freyakazoide/tiny-dungeon/actions/runs/46284814214): 701/701 testes, build aprovado; erro TS6133 fitZoom não utilizado no teste da câmera (removido nesta etapa) e timeout RPC. Proprietário aprovou a câmera sem métricas anexadas. Recuperação de bloqueio em grupo: desvio curto determinístico, com limites e sem interferir em esquivas/recuos; retestar corredor, grupo de 10/20, emboscada e explorar em 3x. Registrar contadores; desvio escolhido não equivale a desvio concluído. CI e visual da 10.1F pendentes. Balanceamento deve ser verificado antes de integrar master.

## Fase 10.2A
Motor emite ataques básicos depois de aplicar dano (arco real via run.shots); magias de dano aplicam após evento no mesmo tick. Não atrasar dano para encaixar animação. Preparação real apenas a partir de windup existente; cancelamento por morte/freeze/stun segue motor. Testar espada, arco, cajado, manoplas, chefe, pausa e x3, comparar números, FX e vida, verificar que arco real não duplica voo. A primeira implementação tem 2 poses com transformações locais; rotação/escala podem afetar estética pixel art e precisam de avaliação. Sem clips reais de defesa/morte, sem preparação antecipada de ataques básicos. Não declarar fase 10.2 concluída. CI anterior [46287970531](https://github.com/Freyakazoide/tiny-dungeon/actions/runs/46287970531): 704/706, cinco testes novos de desvio passaram, typecheck/build verdes. Falhas em behavior.test.ts: floresta_sombria/1 teve 16 viradas bruscas contra máximo 8; ouro/h 2.0576 contra limite <2; timeout RPC. A falha de viradas pode ser regressão da 10.1F e requer investigação antes do merge, sem ajustar limite. Nova CI pendente.

## Fase 10.2B
CI [46288540540](https://github.com/Freyakazoide/tiny-dungeon/actions/runs/46288540540): 709/712, seis testes de AnimationController passaram, typecheck/build verdes. Falhas: 16 viradas vs máximo 8 em Floresta Sombria, XP/h .2832857 vs mínimo .4, ouro/h Catacumbas 1.758 vs máximo 1.6; timeout RPC. Pipeline de atlas e estúdio DEV novos; testar customização, quatro direções, comparação de CSV, pivots, frames, export PNG/JSON e luta normal. Arte ainda legada; sockets opcionais ainda não ligados a equipamentos. CI e visual pendentes.

## 10.2C
Validar no estúdio o Squire em cada família e direção, ciclo completo e quadros individuais; testar no laboratório espada/arco/cajado/manoplas, troca de arma no jogo normal, penteado/capa/cor, offsets zero em quadros autorais, flecha lógica sem duplicação e manutenção dos pés. 196 quadros novos são uma primeira versão de pixel art baseada no corpo anterior; não são a revisão de proporções da 10.3. CI da 10.2B ainda em execução ao iniciar a etapa; pendências globais continuam abertas.

## 10.2D
Feedback positivo do proprietário sobre 10.2C, sem métricas anexadas. CI 10.2C em andamento ao iniciar. Verificar no estúdio hit/guard/evade/death/revive em quatro direções; no laboratório, esquiva real e derrota solo, fim automático sem travar a queda, pausa, recuperar e reviver no jogo normal. Barreira visual dispara apenas quando absorção observada zera dano de monstro; absorção parcial continua hit. Não confundir esquiva visual com imunidade. Monstros e outros tipos de dano ainda não têm todos os eventos de defesa. CI/visual pendentes.

## 10.2E / 10.3A
Testar espada, arco e magia, 20 monstros, crítico, barreira e morte, pausa e x3; comparar estúdio clássico/novo, idle/walk e personalização. Timeline limitada não garante FPS; medir. Arte 24×32 mantém hitbox, ainda não retratos, corpos independentes ou monstros novos. Pendências globais de IA/balanceamento continuam abertas. CI/visual novos pendentes.

## 10.3A.1b
CI anterior [46300010276](https://github.com/Freyakazoide/tiny-dungeon/actions/runs/46300010276): 729/731, três testes de protótipo aprovados; TypeScript/build verdes. Falhas: viradas Floresta Sombria 16 vs 8, XP/h Vulcão .157 vs .4, timeout RPC. Feedback artístico negativo, protótipo congelado. Verificar importação inválida/valida, quatro direções, cast e hit sem troca de resolução, 1× com zoom fixo para isolar escala, pausa e morte. Importação nova ainda sem CI ou visual verificados.

## 10.3A.2 — personalização de PNG
Validação anterior 46300876233: 734/737 testes, seis de importação passaram, build passou; TypeScript falhou por BAR_W ausente em Corridor.ts, restaurado nesta etapa. Texturas, movimentação e XP/h ainda pendentes, assim como timeout RPC. Quatro testes novos de máscaras e rampas; CI e prévia no navegador pendentes. Sem atlas artístico final ou máscara correspondente, sem mudança em saves. O conceito visual foi aprovado; não confundir a prancha conceitual com arquivo de jogo.

## 10.3A.3 — dois novos arquétipos
CI anterior 46310789615: 739/741 testes, importação e máscara aprovadas, TypeScript/build aprovados. Falha de tempo em texturas, viradas floresta_sombria (16 vs 8), timeout RPC. Novos atlas arqueiro/mago, 20 quadros cada, hashes de blobs conferidos; três novos testes de mapeamento e metadados. Validar grupo padrão, solo arco e cajado, cast e fallback sem mudança de resolução, sem tocar testes de IA. Visual no navegador/CI pendentes.

## 10.3B
CI anterior 46314522970: 743/744, importação/máscara, TypeScript/build aprovados; viradas da Floresta Sombria 16 > 8 e timeout RPC. 72 quadros em 3 PNGs, SHA de blobs verificado, transparência/células conferidas na extração; novos testes e navegador pendentes. Cenários DEV sugeridos: grupo contra 10 skeleton, ghoul e bone_king, pausa, zoom 1×, 3×, queda, alternar arte. Nenhuma modificação da simulação.

## 10.3C
Esqueleto/Ghoul aprovados pelo proprietário; boss e tileset revisados. Testar 1× contra bone_king, cast e golpes sucessivos, câmera adaptativa, 10 esqueletos e exploração em modo natural; conferir sombras/FX/avisos, obstáculos e passagem, culling e fallback das outras hunts. Sem modificação em GameEngine/RunPlan. Novos testes estruturais PNG e variantes pendentes de CI.
