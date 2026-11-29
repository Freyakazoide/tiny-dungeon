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
