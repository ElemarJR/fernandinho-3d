# Fernandinho Fight · Cabeça R37

[Blender editável](fernandinho-r37.blend) · [Comparação com a ficha](quadro.png) · [Sorriso, perfil e choque](foco.png) · [Detalhes](recortes.png) · [Cenas do vídeo](video.png) · [Volumes](volume.png) · [Avaliação](AVALIACAO.md)

[Defender em detalhe](defesa.png) · [Perfil da ficha](lateral.png)

A R37 ajusta a mandíbula junto ao lóbulo, a nuca, o nariz e as pálpebras das vistas laterais. O sorriso em três quartos ganhou um controle próprio. No choque, 35 guias geram 54 mechas e 120 fios finos. Há volumes adicionais na franja, na têmpora e na nuca. Compare as versões [R36](../r36/), [R35](../estudio/) e [R34](../fight/). A R34 continua sendo a base do jogo.

## Conferência no Blender

Abra o arquivo no Blender 5.3.1 e mude o quadro na linha do tempo. A câmera e a expressão acompanham os marcadores. Use **F12** para conferir as cores, as sombras e a expressão no Cycles. A vista sólida exibe a pintura do sorriso em todos os quadros. Para consultar a referência embutida, escolha **Ficha de expressões · Fight** no Editor de imagem.

| Quadro | Vista | Controles ativos |
| ---: | --- | --- |
| 1 | Repouso | Todos em zero |
| 21 | Sorriso frontal | Sorriso |
| 41 | Sorriso em três quartos | Sorriso e Sorriso lateral |
| 61 | Perfil | Sorriso e Sorriso amplo |
| 81 | Susto | Susto e Olhar alto |
| 101 | Choque | Choque |
| 121 | Janelas · vídeo 216 | Sorriso e Concentração |
| 141 | Defender · vídeo 315 | Sorriso e Defesa |
| 161 | Carregar · vídeo 589 | Olhar alto, Alerta, Impulso e Susto em 0,271 |

Os controles ativos valem 1, salvo indicação na tabela. Selecione **Expressões** na coleção 05 e abra as propriedades personalizadas do objeto. Grave novas chaves de animação para preservar as alterações ao mudar de quadro. Para girar o modelo, saia da câmera com o zero do teclado numérico e orbite com o botão do meio. A coleção 06 permite ocultar a gola e o pescoço.

## Como a cabeça foi construída

A calibração inicial usa 19 pontos da [ficha](../fight/expressoes.png) em três vistas. As poses de ação usam os quadros 216, 315 e 589 do [vídeo](https://elemarjr.github.io/eximia-fight/assets/video/referencia.mp4). Os enquadramentos são aproximados.

As correspondências anotadas na ficha e nas ações definem deslocamentos suaves nos vértices da cabeça. O gerador grava os deslocamentos como chaves de forma editáveis. O gerador ajusta as íris à curvatura local de cada olho. Sorriso amplo ajusta também a arcada e o olhar. Concentração, Defesa e Impulso são correções específicas para os gestos do vídeo. Uma vez geradas, as formas permanecem fixas ao mover a câmera.

As cores por vértice combinam pigmentos calculados com amostras da ficha e da [vista posterior](../fight/ficha.png). Os materiais misturam reflexão difusa e emissão. Parte do relevo aparente vem dessa pintura. A prancha de volumes exibe também a malha com material fosco. A referência embutida serve para consulta.

É um estudo de alta resolução com superfícies separadas. A boca, a língua e as orelhas têm anatomia simplificada. A conferência cobre as nove poses indicadas. Transições, outras combinações de controles e vistas livres podem apresentar interseções. Para uso no jogo ainda é preciso preparar a topologia, os materiais e a ligação ao esqueleto.

## Reconstrução

Para gerar outra cópia a partir desta pasta, use Python 3.13 e mantenha a estrutura de diretórios do repositório.

```sh
python3.13 -m venv /tmp/fernandinho-r37-env
source /tmp/fernandinho-r37-env/bin/activate
python -m pip install -r requirements.txt
python trabalho.py /tmp/fernandinho-r37 salvar
SIZE=896 SPP=12 python verificar.py /tmp/fernandinho-r37 render
```

O verificador reabre a cena, valida as malhas, confere os dentes, o cabelo, a ficha, as câmeras e os pesos das chaves de forma. Omita o argumento `render` para executar apenas os testes. Para gerar uma prévia de três poses, use `python trabalho.py /tmp/previa-r37 315 perfil choque`.

Para comparar o contorno com a ficha, rode `python medir.py /tmp/fernandinho-r37` após a renderização. A medição considera as seis poses da ficha. Veja a [avaliação](AVALIACAO.md) para o método e as limitações.

## Perfil de defesa

O quadro 141 combina Sorriso e Defesa. A malha da mandíbula sobe na transição para o lóbulo. A nuca continua atrás da orelha, e o pescoço e a gola permanecem em objetos independentes. Na [ampliação](defesa.png), a coluna central mostra a versão de trabalho P, anterior à correção da extensão sob a orelha. Os outros comparativos usam a R36 como versão anterior.
