# Arte importada — PNG + manifesto JSON

O protótipo procedural foi rejeitado. Use Aseprite/LibreSprite, um artista ou um asset pack com licença adequada para criar/obter um spritesheet. PNG é a arte final; o jogo não redesenha, recolore ou deforma esses pixels. O formato não garante beleza: cada pose deve ser revisada.

## Formato v1
- PNG RGBA transparente, no máximo 2048×2048 e 8 MiB. Quadro até 128×128, recomendado iniciar em 32×48 ou canvas maior para a arma sem reduzir o corpo. Todos os frames: dimensões e pivot comuns, sem cortar margem, sem rotação ou trimming.
- JSON até 1 MiB, até 768 quadros e 512 clips, retângulos disjuntos. Quatro direções down/up/left/right; idle e walk de espada (ou genérico) obrigatórios. As demais fases são opcionais para prévia e caem no idle da mesma direção, sem mudar resolução. Para arte final produzir todos os estados, inclusive cast e reações. Marcadores não alteram gameplay.
- Use exportação do estúdio ou "Baixar modelo JSON (32×48)" como ponto de partida (3 colunas × 4 linhas, 96×192, uma pose idle e duas walk por direção). Adapte rects/durações ao PNG real. JSON não é automaticamente gerado por IA. O modelo é só coordenadas, não arte.
- Cada frame: id, direction, x,y,w,h em pixels no PNG, anchor:{x,y} local ao quadro, sockets opcionais. Ex.: pivot (16,48) para 32×48. Clips: id, direction, phase, family (sword ou genérico), loop, frames:[{frame,ms,event?}].
- A exportação padrão de Aseprite pode ter outro esquema; converter para o manifesto Tiny Dungeon. Não há conversor Aseprite automático nesta etapa.

## Testar localmente
1. npm run dev-nolog; abra /animations.html, selecione PNG e JSON e clique Validar e carregar. Inspecione direções, estados, âncora e cada frame; compare com a arte anterior. Um arquivo por sessão; recarregue para outro.
2. Abra /lab.html; selecione os mesmos dois arquivos no painel Arte PNG importada, clique Validar e carregar. A opção Usar PNG importado fica ligada. Aplica a heróis de espada, inclusive ataques mágicos via fallback de mesmo atlas. Para comparar tamanho fixe zoom 1× (desative câmera adaptativa). Outros heróis usam arte anterior. Nenhum dado persistido, nenhum upload externo.
3. Para guardar no repositório: coloque atlas.png e atlas.json em public/arte-importada/guerreiro/; use Carregar atlas do projeto nas duas páginas. Registre licença em arte/credits.md antes de commitar material de terceiros. O carregamento é manual DEV e não substitui automaticamente a arte principal.
4. Só após aprovação do desenho e das animações, implementar integração no jogo principal, equipamento modular e demais corpos.

## Por que mudou o tamanho?
A condição anterior exigia que o estado fosse suportado pelo atlas 32×48. Ao lançar magia, voltava ao 24×32 e depois ao maior. Agora a seleção depende da arma equipada e opção visual, não do estado do ataque. Sem clip específico usa idle do mesmo atlas. Zoom automático ainda varia o tamanho de toda a cena (inclusive monstros), independente do atlas.

## Personalização opcional
Consulte [máscara e contrato de cores](personalizacao-arte.md). PNG sem máscara continua intacto. PNG com máscara utiliza apenas regiões marcadas; o estúdio exporta a prévia recolorida como imagem simples, não exporta a máscara automaticamente. A aparência do jogo principal não muda nesta fase.

## Três arquétipos (10.3A.3)
Os diretórios guerreiro, arqueiro e mago contêm atlas.png, atlas_mask.png e atlas.json. O seletor do estúdio carrega o arquétipo escolhido e suas cores; `?art=arqueiro` ou `?art=mago` selecionam diretamente. O laboratório carrega os três e usa a arma equipada (sword, bow, staff) para manter o mesmo atlas durante todos os estados. `?imported=false` desativa a carga automática para importação manual. O arqueiro e mago têm 20 poses cada, com dois passos alternados, preparação, execução e recuperação reutilizando poses; mago tem conjuração spell. Faltam reações próprias (hit, guard, evade, death, revive), e a direção de algumas poses de disparo frontal é aproximada. São assets experimentais de arte gerada, sem camadas individuais de cabelo/equipamento. Outros armamentos usam arte anterior; jogo principal inalterado.

## Monstros 10.3B
Diretórios esqueleto, ghoul e rei_dos_ossos dentro de public/arte-importada. Manifestos com clips genéricos ou creature; não requerem máscara. 24 poses cada, seis por direção. O jogo principal carrega os três atlas no Preloader; erro de arquivo mantém o sprite legado. No laboratório, checkbox de arte nova ativa/desativa todos os atlas; no estúdio escolha o monstro (query art=esqueleto, ghoul, rei_dos_ossos). Queda separada de atores vivos, sem hitbox. Não confundir queda de um quadro com sequência completa; efeitos/telegraphs existentes mantidos.

## Catacumbas — tiles importados
`public/arte-importada/catacumbas/tiles.png` e `tiles.json` são atlas de células 32×32 e props 32×48; registro de texturas NEAREST no Preloader (jogo e laboratório). `catacombArt.ts` valida o manifesto e escolhe variantes determinísticas; `Corridor.drawWorld` usa somente se hunt=catacumbas. Não muda layout, obstáculos, armadilhas ou dano; ossadas em células livres são visuais. As outras regiões e miniaturas legadas não são migradas. Rei dos Ossos usa novo atlas PNG 672×352, 24 poses com pivot constante (56,84), e cast explícito.
