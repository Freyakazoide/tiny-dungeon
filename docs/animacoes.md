# Pipeline de animações — Fase 10.2B

O runtime usa atlas gerado em memória a partir da arte CSV existente e dos manifestos opcionais, com filtro nearest. Cada textura tem quadros nomeados, 1 px transparente de separação, pivots e sockets em pixels de arte; o ator mantém sua posição de pés. Os clips são selecionados por direção, estado e família (fallback genérico). Os marcadores release/impact/footstep são somente dados de apresentação: não aplicam dano nem lançam projéteis.

## Estúdio DEV
Com `npm run dev-nolog`, abra http://localhost:8080/animations.html. Selecione o sprite, direção, estado, família, velocidade, pause/avance por quadros, veja os pivots e exporte PNG + JSON do atlas. A página não carrega GameStore nem salva dados do jogo.

## Como adicionar arte autoral
Criar `arte/animacoes/personagens/<id>.json` ou `arte/animacoes/monstros/<id>.json`. IDs e dimensões devem coincidir com arte/meta.csv (herói 24×32, monstros/boss conforme meta). Exemplo mínimo de substituição de clip, reutilizando as poses antigas:

```json
{
  "version": 1,
  "frames": [],
  "clips": [
    {
      "id": "right:sword:attack",
      "direction": "right",
      "phase": "attack",
      "family": "sword",
      "loop": false,
      "frames": [
        {"frame": "right_1", "ms": 40},
        {"frame": "right_2", "ms": 60, "event": "release"}
      ]
    }
  ]
}
```

Para quadro novo, adicionar em frames um objeto com id exclusivo, direction, anchor (x,y), sockets opcionais weapon/shield/cast (x,y), source: {grid:[...]}. Cada string corresponde a uma linha de caracteres da palette.csv, incluindo ponto transparente. Quantidade de linhas e largura iguais às dimensões da meta. Para reutilizar CSV, source:{legacy:1} ou 2. Direção left autoral deve vir desenhada com estilo coerente; demais direções de herói usam composição de estilos existente. Cores personalizadas continuam aplicadas. Os quadros não são automaticamente arte nova: desenhar as grades/poses e validar o resultado na prévia.

Os metadados exportados descrevem o atlas empacotado, não são um manifesto importável sem a fonte das grades. O importador é de manifestos fonte JSON no repositório, não upload arbitrário de PNG. Sockets ficam ausentes quando não definidos; equipamento separado e clips autorais definitivos são tarefas posteriores. A fase de execução usa progresso normalizado do controlador; duração relativa dos quadros é respeitada, duração total lógica não muda. O estado death permanece lápide atual e monstros ocultos nesta etapa.

## Validação
npm test; npm run typecheck; npm run build-nolog. Testar atlas/CSV, personalização, quatro direções, pausa, velocidades, troca de mapa e morte/revive. Caso manifesto inválido, runtime registra aviso e usa texturas CSV legadas. Não alterar hitbox ou escala base para acomodar animação.

## Primeira arte por arma (10.2C)
`arte/animacoes/personagens/squire.json` inclui 196 quadros novos, com 7 poses por família/direção. São desenhos em pixels por partes baseados no Squire antigo, com arma representativa, não a arte final. O clip `sequence` do estúdio concatena windup, ataque/cast e recuperação apenas para prévia. O runtime escolhe família da arma equipada quando não há ação específica. Quadros autorais mantêm pivot e não usam rotação/escala/offset de corpo inteiro; queda e revive ainda seguem controlador. A composição left usa mirror/styleGrid/mirror para conservar penteado e capa. Defesa, morte, equipamentos por item e ciclos de caminhada completos permanecem pendentes.

## Reações (10.2D)
`reactionFrames.ts` deriva 156 quadros discretos das poses por família. Atlas do Squire tem 360 quadros, incluindo 8 legados. `guard` é barreira real absorvendo todo o dano de ataque de monstro, não qualquer erro de ataque; `evade` é deslocamento com estado de IA evade. Queda de herói dura 420ms visuais e termina em lápide; `revive` usa sequência reversa no evento de levantamento. Monstros ainda usam morte legada. Os quadros de reação são provisórios; sockets dos quadros derivados não são inferidos automaticamente. Nenhuma alteração de dano, alcance ou IA.

## 10.2E / 10.3A
`heroArt.ts` redesenha cabeça, armadura e pernas em grids de 24×32 antes de gerar as reações; adiciona 196 quadros de respiração/passada. O atlas clássico permanece no estúdio para comparação. O runtime usa a versão nova; retratos da UI ainda usam CSV. `FxTimeline` mantém até 96 efeitos com prioridade de crítico/defesa/morte/revive, sem RNG ou tween por partícula; `drawCombatFx` desenha a camada. Flechas usam run.shots. A opção reduzida afeta somente a apresentação. Nenhum asset externo; arte original gerada por código e revisão visual pendente.

## Direção artística planejada
Consultar [Art Bible V1.0](art-bible.md). O formato 32×48 e os chefes 64×80 são alvos de protótipo, não dimensões atuais. Este pipeline ainda depende de dimensões legadas e requer evolução para compor e importar fontes editáveis com anchors próprios. Manter fallback 24×32 e separar escala visual de física.

## Protótipo 32×48 (10.3A.1)
`warriorPrototype.ts` constrói atlas experimental separado com pivots próprios. No estúdio, selecionar Protótipo e Squire/espada; no laboratório, ativar Guerreiro 32×48 (ou query warrior32=true). Quadros não suportados continuam no atlas anterior. A meta CSV não muda. Cache por aparência com chave distinta e descarte junto ao atlas original. Importação de PNG e equipamento modular ainda pendentes.

## Importação de PNG (10.3A.1b)
Ver [Guia de arte importada](arte-importada.md). Não é necessário converter arte PNG em CSV. Células completas, sem trimming/rotação; escala fixa, pivot comum, fallback de repouso do mesmo atlas. PNG importado mantém pixels originais, sem recoloração automática. O estúdio exporta JSON/PNG; o laboratório carrega o par local ou do diretório do projeto. Uso experimental de espada; jogo principal inalterado.
