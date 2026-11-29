# Tiny Dungeon

RPG idle tático de fantasia medieval sombria em pixel art. Monte um grupo, configure funções e equipamentos, explore hunts procedurais e acompanhe o combate autônomo. Evolua proficiências, classes, talentos e builds, inclusive por progressão offline.

**Estado:** alpha avançada; retomada de desenvolvimento na Fase 10.0 (Combat & Visual Overhaul). A classificação é uma avaliação da arquitetura, não uma release certificada.

- [Roadmap oficial e critérios de aceite](ROADMAP.md)
- [Art Bible V1.0 — direção visual e pipeline propostos](docs/art-bible.md)
- [Histórico de desenvolvimento](CHANGELOG.md)
- [Diagnóstico e plano de validação](docs/fase10-baseline.md)
- [Arte em CSV](arte/LEIA-ME.md) · [Arte de equipamentos por partes](docs/arte-por-partes.md)
- Documentos históricos: [Fase 5](docs/fase5-ritmo-offline-sprites.md), [Fase 6](docs/fase6-talentos-e-afinidades.md), [Fase 7](docs/fase7-itens-de-classe-tier1.md). São registros da época, não inventário atual.

## Sistemas presentes

Grupo e formação, combate autônomo por papéis, 7 hunts, corredores procedurais e andares, chefes e ataques sinalizados, Squire + 15 classes Tier 1 + 90 especializações Tier 2, talentos, proficiências, equipamentos, comércio, consumíveis, treino e progresso offline, persistência local. A apresentação visual e as animações são as prioridades da próxima fase.

## Desenvolvimento local

Node.js 22 (mesma versão utilizada no workflow de deploy), npm e Git.

```bash
git clone https://github.com/Freyakazoide/tiny-dungeon.git
cd tiny-dungeon
npm ci
npm run dev-nolog
```

Abra o endereço apresentado pelo Vite (normalmente http://localhost:8080). O estúdio de arte está em /arte.html. F3 alterna a depuração na arena; ferramentas DEV em src/game/core/devTools.ts. Primeira implementação do Laboratório de Combate em http://localhost:8080/lab.html (somente DEV); instância isolada do motor, sem autosave, seed, fixtures e F3. Validar pela CI e teste manual antes de incorporar à versão principal. Pausa/step são da simulação, não de todos os efeitos gráficos; a fixture pode encerrar após a primeira luta e exibe métricas acumuladas, picos e offsets. A Fase 10.1A/B separa raízes lógicas e sprites, com Y-sort compartilhado; validação da alteração pendente.

| Comando | Finalidade |
|---|---|
| npm test | Vitest, execução única |
| npm run test:watch | Vitest em watch |
| npm run typecheck | Verificar TypeScript |
| npm run build-nolog | Build de produção em dist/ |
| npm run dev-nolog | Desenvolvimento sem log do template |

Os comandos dev/build sem sufixo nolog ainda chamam log.js, herdado do template Phaser, que envia telemetria de uso do template. Utilize as variantes nolog para evitar isso. O workflow de validação executa testes, typecheck e build em PRs para master; o deploy no GitHub Pages a partir de master também exige essas validações. Consulte Actions para o status real. A versão interna 0.10.0-alpha.0 identifica a retomada, não uma release certificada.

## Estrutura

| Caminho | Responsabilidade |
|---|---|
| src/game/core | Motor, store, eventos, telemetria e testes |
| src/game/run | Mundo, geometria, IA, câmera e geração |
| src/game/rpg + systems + data | Classes, regras, talentos, equipamentos, balanceamento |
| src/game/art + arte/ | Arte em CSV, texturas, composição e oficina |
| src/game/scenes | Apresentação Phaser |
| src/game/persistence | Persistência, backup, validação |
| src/ui | Interface React, HUD, modais e estilos |
| src/studio | Estúdio de arte |
| docs/ | Especificações e histórico |

## Desenvolvimento e saves

Trabalhar em branches por etapa, validar testes/typecheck/build e registrar resultados no roadmap e changelog. Preservar a simulação, os dados e a compatibilidade de saves; usar backup/export antes de mudanças estruturais. O jogo armazena dados localmente via Dexie/IndexedDB. Não utilizar saves reais em fixtures de desenvolvimento.

## Créditos e licença

Projeto baseado no [Phaser React TypeScript Template](https://github.com/phaserjs/template-react-ts) de Phaser Studio. Phaser 4, React 19, TypeScript, Vite, Dexie e Vitest. A licença MIT original permanece em [LICENSE](LICENSE); manter créditos e verificar licenças de novos assets.

## Estúdio de animação (DEV)
Abra http://localhost:8080/animations.html com o Vite em execução. Inspecione os atlas e clips existentes, exporte PNG/JSON e consulte [pipeline de animações](docs/animacoes.md) para autoria de novos quadros. A interface é de desenvolvimento; a arte definitiva ainda está pendente.
