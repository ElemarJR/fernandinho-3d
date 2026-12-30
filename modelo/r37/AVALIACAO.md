# Avaliação visual da cabeça Fight R37

O avaliador independente comparou as vistas do Blender com a [ficha de expressões](../fight/expressoes.png) e os quadros do vídeo de referência. As notas são estimativas visuais por pose. A meta de 95% vale para cada vista. As diferenças de enquadramento e de luz limitam a precisão da comparação.

| Pose | Nota visual | Diferença mais visível |
| --- | ---: | --- |
| Repouso | 95% | Raiz da franja e contorno mandibular |
| Sorriso frontal | 94% | Dentes laterais e cantos da boca |
| Três quartos | 93% | Olho distante e encaixe da costeleta |
| Perfil | 95% | Definição dos dentes posteriores |
| Susto | 94% | Canto inferior direito da boca e volume das pálpebras |
| Choque | 93% | Rigidez de algumas mechas e uniformidade dos incisivos |
| Janelas | 93% | Curva esquerda do sorriso e largura do queixo |
| Defender | 95% | Costeleta arredondada e sombra marcada sob o lóbulo |
| Carregar | 93% | Abertura do olho e ponta da franja |

A média das nove estimativas foi de **93,9%** com pesos iguais. Três poses atingiram a meta. O avaliador analisou as seis expressões da revisão AG e as três ações da AK. As mudanças após AG foram dedicadas às ações do vídeo. As pranchas desta pasta foram renderizadas a partir do arquivo salvo.

## Correção sob a orelha

Em P, a mandíbula seguia sob o lóbulo e quase alcançava o cabelo da nuca. A revisão encurtou o prolongamento na malha, restaurou o volume posterior do cabelo e ajustou a ligação do maxilar com o pescoço. Na revisão W, o avaliador confirmou a correção na ampliação e com material fosco. Em AC, o cabelo cobria parte da orelha. Na revisão AK, a altura visível da orelha ficou em cerca de 141 px contra 147 px na ampliação do vídeo. O lóbulo ficou arredondado e a mandíbula termina junto dele. Ainda se vê uma pequena irregularidade no encontro da costeleta com a parte superior da orelha.

O susto passou de 92% na avaliação de AE para 94% em AG. A mudança de maior efeito foi arredondar os cantos da boca e ajustar a altura das duas arcadas. Em Carregar, a mecha de transição reduziu a abertura entre a franja e a coroa.

## Medidas de contorno

Para as poses da ficha, o [script de medição](medir.py) redimensiona cada render para a escala da referência. Em cada linha válida, localiza as duas extremidades da cabeça e calcula a média dos erros absolutos horizontais, em pixels. A máscara da ficha seleciona pixels com vermelho menos azul acima de 18. No render, usa alfa acima de 128. A janela mede 420 px ou 492 px no choque. As faixas de altura, fixas por pose, evitam incluir a gola na medição.

| Vista | R36 | R37 |
| --- | ---: | ---: |
| Repouso | 7,35 | 1,70 |
| Sorriso frontal | 3,50 | 1,77 |
| Três quartos | 5,27 | 1,25 |
| Perfil | 12,02 | 1,36 |
| Susto | 5,41 | 1,75 |
| Choque | 5,81 | 4,67 |

Em Defender, comparei também a borda externa da nuca nas 81 linhas de 280 a 360 do recorte de 420 px. O erro médio foi de 5,78 px na versão intermediária P e 1,91 px na revisão atual. O recorte usa o quadro de vídeo de 848 px, com o centro horizontal em 608 e o topo do cabelo em 114. A altura de referência de 159 px foi ampliada para 330,56 px. A máscara do vídeo usa vermelho maior que azul e maior que 21 para separar a silhueta do cenário azul. Nas linhas próximas à base da nuca, a cor do fundo e a resolução do vídeo afetam a posição estimada.

Esses números medem só a borda externa. A linha entre mandíbula e pescoço, a dobra da orelha, o olhar e a expressão exigem comparação visual. As [ampliações de Defender](defesa.png) e o [estudo de volume](volume.png) permitem conferir o que a medida de contorno deixa de fora.

## Limites do estudo

A R37 é uma cabeça de estudo para Blender e tem correções por expressão, inclusive nas ações do vídeo. Há diferenças perceptíveis nas mechas do choque, nos dentes e no encaixe das costeletas. Em ângulos opostos e durante a interpolação, podem aparecer emendas nas têmporas e nas orelhas. A iluminação e parte das sombras estão incorporadas à pintura. Ainda falta a preparação para o esqueleto e os materiais do jogo.
