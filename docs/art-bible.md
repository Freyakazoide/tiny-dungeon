# Tiny Dungeon — Art Bible V1.0

Data: 29/11/2026 · Fase 10.3 · Status: proposta de direção artística para validação do proprietário; especificação de produção, não entrega de novos assets.

## 1. Identidade: Dark Medieval / Pixel Art Semi-Realista

RPG idle tático de fantasia medieval sombria. O jogador acompanha um grupo autônomo e deve conseguir ler a ação mesmo em 3×. Proporções humanas estilizadas, materiais reconhecíveis, silhuetas distintas, atmosfera de exploração e magia seletiva. Perspectiva superior oblíqua (top-down 3/4), quatro direções, luz principal superior esquerda; profundidade pelo pé no chão. Nada de mistura arbitrária de estilos, 3D fotorealista, sprites chibi, contorno preto uniforme espesso, néon permanente ou filtros que borrem a arte. Referências de terceiros servem para estudar proporções, composição e luz, não copiar sprites.

## 2. Escala: decisão proposta e teste obrigatório

| Elemento | Atual | Alvo de protótipo |
|---|---|---|
| Herói / humanoide comum | 24×32 px | 32×48 px |
| Criatura quadrúpede ou atarracada | 24×32 | canvas 32×48, silhueta adequada à espécie |
| Chefe | 40×51 | 64×80, ajustável conforme silhueta |
| Tile | 16×16 | manter 16×16 na primeira vertical slice |
| Célula do motor | 64 px de mundo | inalterada |

Escala inicial 2× por pixel de arte (como hoje). Herói em canvas 32×48 tem envelope de 64×96 px, mas a silhueta do corpo deve ocupar aproximadamente 16–22 px de largura e 35–40 px de altura de arte, reservando o resto para armas e gestos. Altura aparente é uma escolha de perspectiva, não diâmetro físico. Âncora nominal dos pés (16,48), chefe (32,80); sockets em pixels de arte e posições por quadro. Reservar margem transparente em volta; para armas que não couberem, usar camada ou quadro maior com pivot equivalente, nunca recortar a lâmina ou aumentar hitbox. O ponto dos pés não se desloca por animação de ataque. Manter CELL_PX=64, raios e coordenadas do motor. Câmera usa bounds visuais atualizados e conserva enquadramento; testar zoom dinâmico, nearest-neighbor, arte e HUD independentes. Escalas fracionárias podem produzir shimmering mesmo com nearest: testar, não prometer pixel-perfect. Snap de apresentação opcional; nunca arredondar lógica. Se o protótipo 32×48 comprometer leitura, ajustar envelope/escala artística antes de produzir todos os assets. 32×48 é alvo, não migração já realizada.

## 3. Paleta e materiais

Base compartilhada: #10151D (escuridão), #30343D (pedra), #57636D (aço escuro), #A7B4BC (aço iluminado), #634A37 (couro), #9A7546 (bronze), #D4B77D (ouro envelhecido), #863C39 (vermelho profundo), #618D98 (magia fria), #697C51 (vegetação), #D68C48 (fogo), #DBD2B7 (ossos). Não é paleta exclusiva: preservar variações de pele, cabelo, armadura e roupas do jogador, cores semânticas e subpaletas por hunt. Em geral 3–5 tons por material; luz superior esquerda, sombra inferior direita, borda escura seletiva. Aço: borda de reflexo curta e contraste alto. Couro: contraste baixo, costura discreta. Tecido: dobras e volumes em grupos de pixels. Ossos: marfim envelhecido e cavidades profundas. Pedra: blocos irregulares, manchas e juntas. Evitar banding, pontilhado aleatório, ruído em excesso. Magia e ameaças têm prioridade sobre decoração.

## 4. Heróis e equipamento

Corpo de 5–6 cabeças de altura aparente como ponto de partida, não proporção clínica; pernas e pés separados, ombros, cotovelos e mãos reconhecíveis. Criar bases distintas de função, sem trocar a classe real, atributos ou papéis do personagem:

| Arquétipo visual | Silhueta / material | Movimento |
|---|---|---|
| Guerreiro / tanque | Ombros largos, placas, escudo quando equipado | Base firme, golpe com peso |
| Combatente ágil | Couro, ombros leves, arma curta | Passadas rápidas, estocadas |
| Arqueiro | Corpo leve, arco, aljava quando equipada | Tração da corda, disparo, recuo |
| Mago | Tecido, capa, cajado/foco quando equipado | Gestos de conjuração, energia contida |
| Curandeiro / suporte | Manto, símbolos e foco de suporte quando equipado | Gestos de proteção e cura |

A aparência depende de equipamentos reais e perfil, não somente da classe. Não representar escudo, aljava ou armadura inexistentes. Usar corpo base + pele/cabelo + roupa/armadura + mãos/arma/escudo + capa, com ordenação por direção e animação. Permitir combinações personalizadas, silhueta reconhecível inclusive em tons de cinza. Armas pesadas têm movimento amplo; adagas e manoplas são compactas. Capacetes/capas não devem apagar identidade; retratos da interface devem ser derivados da mesma identidade visual. Squire continua fallback. Não desenhar 105 conjuntos completos independentes: compartilhar rigs de pixels/partes por arquétipo e mapear as classes/tier por equipamento, detalhe e cor sem alterar builds.

## 5. Animações e eventos

Metas de quadros distintos por clip (podem ser ajustadas após protótipo): idle 4–6; walk 6–8; espada 6–8; pesada 8–10; arco 6–8; cajado/adaga/manoplas 6–8; cast 6–10; guarda 3–4; hit 3–4; evade 5–6; death/revive 6–8. Quatro direções; espelhar só quando não apagar assimetria de equipamento. Preparação, execução, impacto, recuperação e interrupções devem respeitar eventos do motor. Não atrasar dano nem inventar preparação anterior ao ataque instantâneo; a prévia de ciclo completo pode ser mais longa, rotulada como tal. Projétil real nasce do motor; socket de mão orienta arte, não alcance/dano. Pés e camadas estáveis, ataque de arma pesada tem antecipação apenas quando suportada pelo evento; barreira só aparece em absorção real e esquiva não implica invulnerabilidade. Death dos monstros terá animação própria, sem manter hitbox após morte. Verificar em .5×, 1× e 3×, pausa e passos.

## 6. Criaturas e chefes da vertical slice

- Esqueleto: corpo estreito, crânio e costelas legíveis, juntas escuras, osso marfim, espada/escudo quando fizer sentido para a variante; andar irregular, ataque e desmonte de ossos.
- Ghoul: postura encurvada, braços longos, mãos com garras, pele cinza-esverdeada, passos agressivos; silhueta diferente do esqueleto e ataque próprio.
- Rei dos Ossos: maior massa e altura, coroa quebrada, armadura envelhecida, arma de impacto; ataques anunciados legíveis, fases reconhecíveis sem depender exclusivamente da cor. Não criar novo ataque no desenho.
- Cada criatura: idle, locomoção (ou equivalente), preparação quando real, execução, hit, morte; sombras e anchors consistentes. Boss não pode cobrir zona de perigo a ponto de ocultar o aviso.

## 7. Catacumbas e regiões

Catacumbas é a única vertical slice a produzir antes da expansão. Pedra cinza fria, argamassa, piso com variações discretas e bordas de desgaste, muros com topo/face, pilares e arcos, sarcófagos, urnas, ossadas, grades, escadas, tochas e velas. Layout vem de RunPlan; props devem respeitar bloqueio existente. Corredores legíveis, áreas de encontro respiram, elementos de fundo não competem com heróis. A iluminação identifica pontos de interesse, não altera colisão. Perigos e passagens têm leitura independente da luz.

| Hunt | Identidade proposta |
|---|---|
| Catacumbas | pedra fria / osso / bronze e luz âmbar |
| Floresta Sombria | raízes, troncos, verdes musgo e neblina |
| Pântano Tóxico | lama, água opaca, vegetação e amarelo-esverdeado |
| Minas Esquecidas | madeira, trilhos, carvão, minério e cristais |
| Fortaleza de Gelo | gelo azul-cinza, neve, muralhas e luz fria |
| Vulcão Ardente | basalto, rachaduras, brasas e laranja localizado |
| Templo Profano | arquitetura ritual, pedra negra, ouro gasto e carmim |

Cada hunt terá arquitetura, decoração, silhueta de monstros e iluminação próprias. Não será somente recoloração da Catacumba.

## 8. Luz, FX, interface

Sombra de contato oval suave por ator, em camada de chão; oclusão ordenada por profundidade dos pés. Tochas com variação discreta, halos quentes e ambiente frio; vinheta moderada opcional. Evitar efeitos em cima de nomes, barras e áreas de risco. Usar camada compartilhada de FX existente, limite de 96 e modo reduzido; contrastar elementos por forma e cor. Crítico dourado, dano quente, cura verde, barreira fria, perigos com contorno e forma, não só cor. Sem flashes fortes repetidos, sem shake contínuo. Interface React: pedra/carvão, bronze envelhecido, tipografia legível, serifada somente em títulos e sans-serif para números e controles; retratos consistentes com heróis; HP/mana legíveis; painéis recolhíveis e foco visível. Sem transformar todos os controles em elementos ornamentados.

## 9. Pipeline híbrido, ferramentas e licença

Phaser 4, React, TypeScript, GameEngine, AnimationController, atlas, estúdio e laboratório permanecem. Aseprite ou LibreSprite podem ser usados para autoria e revisão quadro a quadro; não são dependência de runtime nem instalação obrigatória. O caminho escolhido é autoria de arte modular com ferramentas de pixel art, não geração de milhares de variações por transformações automáticas de um único corpo. Automatizar composição, recoloração, empacotamento, metadados, exportação, testes e validação; usar desenhos de referência e revisão humana para anatomia e poses-chave. Avaliar asset packs apenas se perspectiva, densidade, proporção e licença forem compatíveis. Sem introduzir dependência de shaders, Spine ou pacote comercial antes de uma necessidade medida. Nenhuma biblioteca ou asset de terceiros adotado nesta especificação.

Próximo passo técnico: suporte simultâneo aos formatos clássico e novo, dimensões por sprite/atlas, pivots por frame e escala por asset; manter fallback CSV, dados, saves e simulação. Separar dimensões visuais de físicas; evitar hardcodes 24×32 em composição de cabelo/roupas, reações e enquadramento. Adaptar importação de PNG + manifesto com suporte de camadas e validação, mantendo CSV como fonte legada; exportação existe hoje, importação PNG não. Preservar fontes editáveis no repo, gerar atlas derivados em build ou cache, evitar compor centenas de frames de cada aparência a cada frame. Medir memória, tempo de geração e FPS antes de escolher empacotamento final. Planejar orçamento de texturas e descarte de cache; não multiplicar todos os 556 quadros atuais automaticamente. Registrar licença, origem, autor, versão, permissão de modificação e redistribuição em arte/credits.md quando usar material externo; rejeitar licença desconhecida. Não presumir licença MIT do código extensiva a assets de terceiros.

## 10. Ordem de produção e aceite

1. 10.3A.0 — Art Bible V1.0 (este documento); proprietário avalia a proposta.
2. 10.3A.1 — protótipo de um guerreiro 32×48, quatro direções, idle/walk/ataque/hit, comparar com 24×32 no estúdio e laboratório; checar anchors, câmera e perf; aprovar antes de multiplicar.
3. 10.3A.2 — bases de guerreiro, ágil, arqueiro, mago e suporte; equipamento modular real e personalização.
4. 10.3A.3 — clips restantes e retratos coerentes; revisar reações e FX da 10.2.
5. 10.3B — esqueleto, ghoul, Rei dos Ossos; animações e mortes.
6. 10.3C — tileset e props das Catacumbas.
7. 10.3D — iluminação, oclusão, integração e vertical slice do início ao chefe.
8. 10.4 — UI 2.0; 10.5 — outras seis regiões somente após aceite.

Critérios: poses claras em quatro direções, equipamento correspondente, nenhuma deriva de pivot, nenhuma alteração de hitbox/velocidade/dano por arte, ausência de recortes de corpo dentro da área útil nos cenários em que o grupo cabe, avisos de perigo visíveis. Testar grupo/solo, 10 e 20 monstros, boss, troca de arma, personalização, morte/revive, pause/step, resize, 1×/3× e screenshots de jogo a 1280×720 e 1920×1080. Medir FPS e memória no mesmo computador/cenário (alvo 60 FPS em desktop de referência, ainda não verificado). Validar testes, typecheck e build; regressões de IA/balanceamento e timeout RPC já registrados continuam pendentes de investigação antes de merge. Aceite artístico pelo proprietário com capturas ou vídeo; quantidade de frames não substitui qualidade visual.

## Estado desta entrega

Somente documentação. A arte atual 24×32 e os efeitos 10.2E/10.3A anteriores continuam em validação; não há migração, novos sprites, biblioteca instalada ou alteração de gameplay neste commit. Alvo 32×48, chefes 64×80 e estilo semi-realista são propostas para protótipo e aprovação, não resultados verificados.

## Registro do protótipo A.1
Implementado atlas experimental 32×48 para espada, 148 quadros (4 direções × 37 poses), escala inicial 2×. A opção do laboratório muda apenas a apresentação; não é padrão do jogo. Atlas anterior preservado. Poses de guarda e queda são provisórias; espada representativa, sem encaixe modular individual e com comprimento ajustado nas extremidades da célula. Testar comparação à mesma escala e legibilidade em combate antes de aprovar a direção.

## Revisão de direção A.1b
O proprietário rejeitou a qualidade visual e o perfil lateral do protótipo procedural e relatou mudanças abruptas de tamanho. Congelar essa arte como experimento; não multiplicar bases procedurais. A produção deve usar PNG de pixel art autoral ou licenciado, revisado quadro a quadro, com célula/pivot estáveis. Importação de PNG + manifesto agora é o caminho de validação DEV; não promove automaticamente ao jogo principal. O primeiro PNG definitivo ainda deve ser produzido/selecionado e aprovado. Sem promessa de qualidade SNES apenas por troca de formato.

## Personalização aprovada
O proprietário aprovou o conceito visual de guerreiro com armadura metálica, capa vermelha e cabelo detalhado, e solicitou preservar a personalização atual. O contrato em [personalizacao-arte.md](personalizacao-arte.md) usa máscara indexada e rampas de tom, com futuras camadas para formas e acessórios. A prancha conceitual não é um atlas utilizável; arte final e máscara precisam ser produzidas e validadas antes de promover ao jogo principal.

## Expansão 10.3A.3
Após aprovação do estilo do guerreiro no laboratório, foram produzidos arqueiro e mago em PNG com o mesmo padrão de escala e máscaras. O corpo tem cerca de 37–42 pixels de altura artística; envelope 56×48 para armas/cajado, 2× no jogo. O perfil esquerdo espelhado troca a mão visual da arma. As reações ainda não têm desenho específico. A qualidade e a leitura em combate devem ser validadas antes da promoção; não representar as 20 poses como um conjunto completo.

### Aceite visual de arqueiro e mago (29/11/2026)
Aprovados pelo proprietário, assim como o guerreiro. Usar os três como referência de acabamento, densidade de pixels e escala corporal para monstros e cenário. Não retomar arte procedural como padrão final. Pendências de reações, modularidade e CI permanecem.

## 10.3B — monstros em produção
Esqueleto, Ghoul e Rei dos Ossos foram produzidos por prancha original gerada e recortada, com seis desenhos por direção. Células ampliadas para acomodar armas sem recorte, escala fixa por espécie, chefe maior. Não altera tamanho lógico. A queda é uma pose autoral final; reações completas ainda pendentes. Validar silhueta, poses, escala relativa, sobreposição e telegraph antes do aceite.

## Aceite parcial dos monstros e revisão 10.3C
Esqueleto e Ghoul aprovados pelo proprietário. Rei dos Ossos recebeu nova prancha com violeta/metal/dourado, coroa, golpe de espada em vez de mera elevação do braço. Catacumbas passa a usar tiles PNG recortados da proposta visual, não uma captura fixa do cenário. Pisos, faces de parede e props encaixam no corredor existente; iluminação dinâmica reservada para etapa D. Arte nova ainda requer aceite no jogo.

## Aceite e iluminação 10.3D
Proprietário aprovou cenário das Catacumbas e revisão do Rei dos Ossos. Luz dinâmica suave por halos de tocha (âmbar) e santuário (violeta), sombra de contato nos pés, partículas discretas. Preservar contraste das ameaças, sprites e interface. Modo reduzido sem partículas/oscilação, desligado para comparação. Não são sombras projetadas/oclusão por geometria; avaliar densidade e performance no navegador antes de ampliar às seis regiões.

## Interface 2.0 — 10.4A
Carvão/violeta escuro, bronze envelhecido e texto marfim; tipografia serifada em títulos e números-chave, sans-serif nos controles. Cards da equipe com avatar real do Look atual, função/nível, HP/MP/XP e recargas; sessão compacta e arena protagonista. Tema compartilhado com modais e inventário, sem alterar ações ou saves. Próxima revisão de layouts e arte própria de retratos/ícones. O proprietário solicitou FX 2.0 de magia (10.4C), usando spritesheets, efeitos por elemento/alvo e eventos reais, antes de expandir hunts.

## 10.4B.1 — migração gradual
Tema 10.4A confirmado visualmente pelo proprietário. Novos retratos são idle frontal do atlas de arma com cores do Look; o jogo principal usa os mesmos atlas aprovados no laboratório, com opção clássica. A forma de acessórios e cabelo ainda não é fiel a todas as combinações; não apagar a arte legada até produzir camadas modulares e famílias faltantes. FX 2.0 segue no roadmap.

## Replanejamento visual após 10.4B.1
O proprietário identificou inconsistência entre retratos novos e antigos e editor clássico. A sequência oficial está no ROADMAP: B.2 unifica seleção/preview e troca de personagem; C prioriza arte e importação de magias; B.3 completa famílias, reações e camadas; D ícones/menus; E validação e retirada seletiva do legado. Preservar personalização e estética aprovada. Produzir arte diretamente no repositório, não pranchas isoladas. Não declarar novos sprites ou FX completos apenas por existir importador. Nenhuma alteração de runtime neste registro.

## Escopo confirmado
Sem áudio de qualquer espécie, por decisão expressa do proprietário. Resolvedor compartilhado e preview PNG em quatro direções são a primeira implementação B.2; camadas de formas e novas famílias ainda pendentes. Não declarar cobertura integral.
