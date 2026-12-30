# Fernandinho Fight · Revisão da R38

## Frontal com sorriso

A [ampliação](olhos.png) usa a mesma região da ficha e das duas etapas da R38. Na versão intermediária, a íris tinha cerca de 20 px de largura. O arco visível da ficha sugere um diâmetro de 22 a 23 px. A estimativa inclui a área coberta pela pálpebra. No arquivo salvo, a projeção horizontal da malha mede 22,59 px à esquerda e 22,64 px à direita da imagem. As pupilas e o reflexo foram ajustados na pintura da íris.

| Recorte de 380 × 380 px | Esquerda | Direita | Topo | Base | Largura × altura |
| --- | ---: | ---: | ---: | ---: | ---: |
| Ficha | 51 | 52 | 2 | ≈ 4 | 277 × ≈ 374 |
| R37 | 50 | 51 | 0 | 2 | 279 × 378 |
| R38 | 51 | 52 | 2 | 4 | 277 × 374 |

A altura da ficha depende da posição estimada do queixo na sombra. As margens medem o espaço ocupado na câmera. A proporção entre cabeça e corpo ainda precisará ser conferida ao montar a R38 no personagem.

## Desvio médio do contorno

| Vista | R37 em px | R38 em px |
| --- | ---: | ---: |
| Repouso | 1,70 | 1,26 |
| Sorriso | 1,77 | 1,42 |
| Três quartos | 1,25 | 1,19 |
| Perfil | 1,36 | 1,22 |
| Susto | 1,75 | 1,74 |
| Choque | 4,67 | 3,42 |

O script `medir.py` usa as mesmas faixas de linhas nas duas versões. Em cada linha, calcula as distâncias horizontais absolutas entre os dois limites da cabeça na ficha e no canal alfa do render. A tabela mostra a média por vista em pixels da ficha. As faixas não cobrem toda a mandíbula. Uma medida pequena pode coexistir com diferenças grandes no olhar, na boca e nas mechas.

A [prancha de volumes](volume.png) inclui material fosco e ângulos auxiliares. No perfil oposto a segunda ponta do queixo foi removida. A franja ainda se projeta na vista oposta e há uma transição visível da face para a mandíbula. A R38 permanece um estudo em Blender.

## Revisão visual independente

O avaliador comparou as seis expressões com a ficha e três ações com o vídeo. As notas são estimativas subjetivas por pose, com uma média de 94,1/100. Cinco vistas alcançaram a meta de 95. A geometria da íris foi conferida separadamente na frontal.

| Pose | Nota em 100 | Diferença visível |
| --- | ---: | --- |
| Repouso | 95 | Transição do cabelo na têmpora e sombra sob o queixo |
| Sorriso frontal | 95 | Cantos escuros e contorno da mandíbula |
| Três quartos | 95 | Dentes uniformes |
| Perfil | 94 | Pontas da costeleta e dentes posteriores claros |
| Susto | 95 | Arcada inferior fina |
| Choque | 92 | Pequenos vazios entre as mechas da nuca e sombra fraca no pescoço |
| Janelas | 92 | Canto esquerdo do sorriso, dobra na bochecha e curva da franja |
| Defender | 95 | Volume da coroa e costeleta arredondada |
| Carregar | 94 | Ponta da franja |

No quadro 216, a faixa clara da arcada agora cobre aproximadamente 68 pixels no recorte de 420. A referência dá cerca de 64 a 70, dependendo da transição entre a sombra e o esmalte. Na ampliação dos olhos da frontal, a diferença mais perceptível está na sombra do canto interno e na faixa de esclera sob a íris.
