# FX 2.0 — catálogo e contrato PNG
Sem áudio: requisito do proprietário. O catálogo em src/game/presentation/fx/spellArtCatalog.ts deriva das habilidades reais SPELLS (kits, especializações e universais), conserva spellFx atual, elemento, tipo e alvo; serve para produção visual, não para mudar regras.
 
## Auditoria dos eventos atuais
- Dano de magia: GameEngine.cast emite attack/spell com targets, depois castDamage; efeito release imediato e damage por alvo. Não inventar voo para magia instantânea.
- Projéteis básicos ranged são run.shots; o motor define posição e colisão. Não duplicar com animação fictícia.
- Cura: release e heal por aliado; heal registra valor aplicado. Shield/buff/regen: release e ActiveEffect; atualmente faltam eventos explícitos de aplicação por aliado. Antes de FX persistente, ligar a duração real de ActiveEffect e alvos, não usar duração visual como regra.
- DoT/status: usar eventos reais e estado (burn, frozen, poison etc.), sem duplicar dano.
- Windup/telegraph de monstros já está separado; não ocultar com efeito.
- GameFx ainda não contém spellId explícito em todos os eventos; antes do lote C.3, propagar metadados de apresentação sem alterar RNG/custos/alcance. Arquétipo arcano separado apenas no catálogo de produção; não alterar spellFx.
 
## Atlas
PNG RGBA transparente até 2048×2048 / 8 MiB; JSON 1 MiB. Até 512 retângulos disjuntos, 128 clips; quadros até 256×256, pivot por quadro. Não exige quatro direções. Orientação false para explosões/auras, true se arte direcional; escala .25–4; tempo apenas de apresentação.
 
Exemplo mínimo (coordenadas ilustrativas, sem imagem fornecida):
```json
{"version":1,"width":64,"height":32,"frames":[{"id":"f0","x":0,"y":0,"w":32,"h":32,"pivot":{"x":16,"y":16}},{"id":"f1","x":32,"y":0,"w":32,"h":32,"pivot":{"x":16,"y":16}}],"clips":[{"id":"fire_impact","family":"fire","stage":"impact","anchor":"target","scale":2,"orient":false,"frames":[{"frame":"f0","ms":100},{"frame":"f1","ms":100}]}]}
```
Famílias: slash, arrow, fire, ice, energy, earth, poison, holy, death, physical, psychic, arcane, healing, barrier, regeneration, buff. Fases release, impact, heal, guard, apply, persistent, projectile. O importador valida dimensões, referências, transparência, pivot e duração; ausência de clip é explícita. Integração com FxTimeline, carregamento de atlas real, pooling, laboratório de magias e arte final serão C.3–C.6; não foram entregues neste commit. Primeiro lote: fogo, gelo, energia, cura, barreira e físico. Todos os sprites finais devem ser commitados no projeto, não entregues como imagens soltas.

## Lote inicial C.3
public/arte-importada/fx/atlas.png e atlas.json: 78 quadros 48×48, 13 clips de seis poses. Arte construída offline em pixel art, paleta indexada com transparência; PNG já armazenado no projeto. ImportedFxRenderer usa textura compartilhada, pool até FX_LIMIT, duração do clip e âncora/rotação do manifesto. `spellId` transporta identidade visual para eventos de dano/cura; aplicação de barreira ocorre nos alvos do release, absorção usa guard. O efeito de descarga é uma faísca direcional local, não um raio que percorre toda distância. Sem aura persistente ou projétil inventado. Lab permite desligar FX 2.0. Arte não conferida ainda no navegador; C.4 e C.6 pendentes.

## Segundo lote C.4
`atlas-2.png` + `atlas-2.json`: 156 quadros, 26 clips, 384×960; total combinado 234 quadros, 39 clips, 384×1440. Carregamento independente com fallback de lote. Flecha aponta +x, pivot na ponta (44,24); rotação e posição derivadas de run.shots, não de tween. `collectBoundFx` deriva auras e status de efeitos ativos e monstros vivos, usando relógio real e posição de apresentação; não altera estado. Pool separado de 32 (projéteis primeiro), além dos 96 transitórios. Projéteis sem PNG disponível usam desenho anterior. Sem tratamento dedicado de áreas, ataque específico do chefe, culling ou estúdio nesta entrega. Arte offline em pixels, não gerada durante renderização. Sem áudio.
