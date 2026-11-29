# Personalização de arte importada — contrato v1

## Arquivos
public/arte-importada/guerreiro/
- atlas.png: arte original transparente, sem texto ou fundo.
- atlas.json: retângulos, direções, pivots e clips (mesmo contrato v1).
- atlas_mask.png: máscara opcional, exatamente do tamanho do atlas; sem antialias, sem perfil de cor que altere os valores RGBA.

Acrescentar ao objeto existente de atlas.json:
```json
"customization": {"version": 1, "mask": "atlas_mask.png"}
```
Não é um manifesto completo. Se declarar a máscara, ela é obrigatória no carregamento. Arquivos locais permitem selecionar uma máscara mesmo com manifesto anterior sem customization.

## Valores exatos por pixel da máscara
Alpha zero: preserve o pixel do atlas original. Para um pixel recolorível use alpha 255, B=0, R conforme tabela, G = 0 (sombra), 85 (escuro), 170 (base), 255 (luz). Nenhuma interpolação, compressão com perdas ou antialias na máscara.
| R | Região | Campo existente |
|---:|---|---|
| 1 | Pele | pele |
| 2 | Cabelo (barba pode acompanhar cabelo) | cabelo |
| 3 | Tecido e região colorida da armadura | armadura |
| 4 | Capa | capa |
Metal, couro, olhos, contornos e partes fixas ficam transparentes na máscara. Não aplicar máscara a pixels sem opacidade completa na arte-base. Uma máscara contém todas as regiões e quatro tons. Para cada pixel marcado, substituir RGB pelo tom da cor selecionada: 48%, 74%, 100% da cor RGB, ou mistura 24% com branco para brilho. Não alterar alpha, dimensões, pivots ou hitboxes. Cor base é o valor de cores.csv ou o hex livre já armazenado no Look. Não é multiplicação por imagem inteira. Base permanece imutável. A máscara vazia, dimensão divergente, valores desconhecidos e pixels parcialmente transparentes são recusados.

## Integração
colorMask.ts valida e compacta índices de pixels, gera rampas e aplica em cópia do raster. importedAtlas.ts decodifica PNG e máscara. atlasTextures.ts cria textura por atlas e cores efetivamente marcadas (uma variante por combinação), não recolore a cada frame. No DEV, laboratório usa o Look de cada herói de espada; não muda saves ou jogo principal. Estúdio tem quatro seletores hex, modo original/recolorido e exportação de prévia PNG. Exportação de prévia não é arquivo-fonte modular; conservar máscara separada.

## Limites e próximos passos
A máscara muda cores, não geometria. Penteado, elmo, arma, remoção de capa, roupa secundária e acento independentes precisam de camadas autorais e sockets alinhados em cada quadro. Para capa=nenhuma, a capa desenhada no PNG fica na cor original (não apagar sem corpo sob ela); escolher um atlas sem capa ou futura camada de capa removível. Barba pode usar a região cabelo, sem controle independente. Nenhuma mudança nos saves existentes. Futuras camadas com o mesmo grid/pivot, ordenação por direção e frame; corpo sem capa/arma deve estar completo. Não declarar essas formas prontas. Não há ainda atlas PNG artístico definitivo derivado da prancha aprovada, nem máscara correspondente; este commit é infraestrutura e especificação.

## Teste
No estúdio, importar PNG+JSON+máscara, mudar quatro cores, desmarcar Aplicar cores e comparar. Verificar metal e contorno intocados. No laboratório importar os mesmos arquivos, usar grupo frente dupla para comparar as cores salvas de cada herói; manter zoom fixo para conferir tamanho. Testes puros verificam validade, alpha, regiões fixas, cores livres, rampa ordenada e não mutação do raster.

## Primeira extração da prancha aprovada
Os três arquivos agora existem em `public/arte-importada/guerreiro/`. 148 quadros e máscara preliminar, com células 48×48 e pivot (24,46) para acomodar as armas. Estúdio e laboratório carregam automaticamente em DEV; `?imported=false` permite carregar manualmente outro conjunto. O estúdio começa com as cores originais. Não confundir a segmentação estimada com máscaras revisadas manualmente: algumas regiões podem necessitar retoque. Não há ainda troca de penteado, remoção de capa, acessórios ou equipamento modular na arte importada.
