# Fernandinho Fight · Cabeça R36

[Blender editável](fernandinho-r36.blend) · [Comparação com a ficha](quadro.png) · [Sorriso, perfil e choque](foco.png) · [Detalhes](recortes.png) · [Cenas do vídeo](video.png) · [Volumes](volume.png) · [Avaliação](AVALIACAO.md)

Esta versão refina o encontro dos lábios com os dentes, a abertura das pálpebras e a íris em perfil. No choque, 26 guias dão origem a 36 mechas e 42 fios finos. A nuca, as costeletas e as orelhas acompanham o movimento. A [R35](../estudio/) permanece disponível em sua própria pasta. O corpo e o esqueleto usados pelo jogo estão na [R34](../fight/).

## Conferência no Blender

Abra o arquivo no Blender 5.3.1 e mude o quadro na linha do tempo. A câmera e a expressão acompanham os marcadores. Use **F12** para conferir as cores, as sombras e a expressão no Cycles. A vista sólida exibe a pintura do sorriso em todos os quadros. Para consultar a referência embutida, escolha **Ficha de expressões · Fight** no Editor de imagem.

| Quadro | Vista | Controles ativos |
| ---: | --- | --- |
| 1 | Repouso | Todos em zero |
| 21 | Sorriso frontal | Sorriso |
| 41 | Sorriso em três quartos | Sorriso |
| 61 | Perfil | Sorriso e Sorriso amplo |
| 81 | Susto | Susto e Olhar alto |
| 101 | Choque | Choque |
| 121 | Janelas · vídeo 216 | Sorriso e Concentração |
| 141 | Defender · vídeo 315 | Sorriso e Defesa |
| 161 | Carregar · vídeo 589 | Olhar alto, Alerta, Impulso e Susto em 0,271 |

Os controles ativos valem 1, salvo indicação na tabela. Selecione **Expressões** na coleção 05 e abra as propriedades personalizadas do objeto. Grave novas chaves de animação para preservar as alterações ao mudar de quadro. Para girar o modelo, saia da câmera com o zero do teclado numérico e orbite com o botão do meio. A coleção 06 permite ocultar a gola e o pescoço.

## Como a cabeça foi construída

A calibração inicial usa 19 pontos da [ficha](../fight/expressoes.png) em três vistas. As poses de ação usam os quadros 216, 315 e 589 do [vídeo](https://elemarjr.github.io/eximia-fight/assets/video/referencia.mp4). Os enquadramentos são aproximados.

As correspondências anotadas na ficha e nas ações definem deslocamentos suaves nos vértices da cabeça. O gerador grava os deslocamentos como chaves de forma editáveis. Sorriso amplo ajusta também a arcada e o olhar. Concentração, Defesa e Impulso são correções específicas para os gestos do vídeo. Uma vez geradas, as formas permanecem fixas ao mover a câmera.

As cores por vértice combinam pigmentos calculados com amostras da ficha e da [vista posterior](../fight/ficha.png). Os materiais misturam reflexão difusa e emissão. Parte do relevo aparente vem dessa pintura. A prancha de volumes exibe também a malha com material fosco. A referência embutida serve para consulta.

É um estudo de alta resolução com superfícies separadas. A boca, a língua e as orelhas têm anatomia simplificada. A conferência cobre as nove poses indicadas. Transições, outras combinações de controles e vistas livres podem apresentar interseções. Para uso no jogo ainda é preciso preparar a topologia, os materiais e a ligação ao esqueleto.

## Reconstrução

Para gerar outra cópia a partir desta pasta, use Python 3.13 e mantenha a estrutura de diretórios do repositório.

```sh
python3.13 -m venv /tmp/fernandinho-r36-env
source /tmp/fernandinho-r36-env/bin/activate
python -m pip install -r requirements.txt
python trabalho.py /tmp/fernandinho-r36 salvar
SIZE=896 SPP=12 python verificar.py /tmp/fernandinho-r36 render
```

O verificador reabre a cena, valida as malhas, confere os dentes, o cabelo, a ficha, as câmeras e os pesos das chaves de forma. Omita o argumento `render` para executar apenas os testes. Para gerar uma prévia das duas expressões mais alteradas, use `python trabalho.py /tmp/previa-r36 perfil choque`.
