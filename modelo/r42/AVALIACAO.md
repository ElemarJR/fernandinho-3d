# Avaliação visual da R42

O avaliador independente comparou cada vista com a ficha Fight e com a R41. As notas são julgamentos visuais de corpo inteiro em uma escala de 0 a 100. A meta de 95 em cada vista continua em aberto. As fichas também orientaram a calibração do modelo. Os ângulos extras permitem inspecionar a superfície das mãos onde a ficha não mostra a geometria.

| Vista | R41 | R42 | Diferença que ainda aparece |
|---|---:|---:|---|
| Frente | 89 | 92 | Abertura do sorriso e rigidez da barra |
| Três quartos | 89 | 93 | Curva do indicador e dobra na coxa |
| Perfil | 87 | 92 | Espaço entre os dedos, costeleta e largura do pescoço |
| Costas | 88 | 90 | Assimetria da nuca e definição da gola |
| Janelas | 84 | 89 | Falanges cilíndricas e volume do joelho próximo |
| Defender | 86 | 90 | Pontas arredondadas atrás da tampa e sulcos na outra mão |
| Carregar | 86 | 90 | Transição do lábio inferior até o queixo |
| Transporte | 85 | 91 | Sombra escura entre os dedos que envolvem a borda |

## Revisões das mãos

As primeiras tentativas de separação criaram pequenas pontes intermitentes entre as falanges. Na revisão G, os ângulos adicionais revelaram uma sequência de pontos escuros. A revisão H alargou a separação durante a extração de superfície e reconstruiu a ligação entre as raízes dos dedos e a palma. O avaliador confirmou que o pontilhado desapareceu.

As revisões seguintes substituíram também o par de braços em repouso. A inspeção dos grupos de pontas revelou que o volume do notebook removia parte das pontas da mão posterior em Defender. A pegada foi reposicionada. Em Carregar, os dedos agora passam por baixo da base e o indicador luminoso fica no interior da tampa. Em Transporte, a mão superior estabiliza a tampa e a outra envolve a borda inferior.

O avaliador examinou as ações na iteração O e o repouso na R, após a revisão da dobra da calça. As imagens desta pasta foram renderizadas ao reabrir o arquivo distribuído. O avaliador confirmou as oito notas nesses renders e não encontrou novas pontes entre os dedos. Os pares de braços são específicos das poses e têm punhos vinculados ao esqueleto. O teste de continuidade dos grupos não exclui interseções em todas as posições intermediárias.

[Ver as pegadas lado a lado](maos.png) · [Ver os ângulos adicionais](angulos.png) · [Ver as mãos em repouso](dedos.png)

## Verificações da cena reaberta

O menor intervalo amostrado entre vértices dos grupos de pontas de uma mesma mão, após a deformação, foi de 3,01 mm na escala da cena. As dez malhas passaram na verificação topológica. A medida não representa a folga ao longo de todo o dedo.

O script `medir.py` calcula o desvio médio absoluto das duas bordas externas do personagem em 332 linhas de cada recorte de 390 × 390. A R42 melhorou a articulação visível das mãos, mas se afastou um pouco do contorno externo da ficha em três vistas.

| Vista | R41 em px | R42 em px |
|---|---:|---:|
| Frente | 0,85 | 0,92 |
| Três quartos | 1,19 | 1,59 |
| Perfil | 1,34 | 1,45 |
| Costas | 1,09 | 1,09 |

O desvio das bordas externas ignora dentes, olhos, dedos sobrepostos e outras diferenças internas.
