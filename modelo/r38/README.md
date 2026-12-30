# Fernandinho Fight · Cabeça R38

[Blender editável](fernandinho-r38.blend) · [Comparação com a ficha](quadro.png) · [Sorriso, perfil e choque](foco.png) · [Detalhes](recortes.png) · [Cenas do vídeo](video.png) · [Volumes](volume.png) · [Avaliação](AVALIACAO.md)

[Frontal com margens](frontal.png) · [Perfil da ficha](lateral.png)

A R38 revisa a franja, as costeletas, as arcadas, o olhar, a base da mandíbula e a transição do pescoço para a gola. A pose Janelas tem correções específicas da bochecha e da boca. O [estudo anterior](../r37/) continua disponível. A [R34](../fight/) permanece no jogo.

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
python3.13 -m venv /tmp/fernandinho-r38-env
source /tmp/fernandinho-r38-env/bin/activate
python -m pip install -r requirements.txt
python trabalho.py /tmp/fernandinho-r38 salvar
SIZE=896 SPP=12 python verificar.py /tmp/fernandinho-r38 render
```

O verificador reabre a cena, valida as malhas, confere os dentes, o cabelo, a ficha, as câmeras e os pesos das chaves de forma. Omita o argumento `render` para executar apenas os testes. Para gerar uma prévia de três poses, use `python trabalho.py /tmp/previa-r38 315 perfil choque`.

Para comparar o contorno com a ficha, rode `python medir.py /tmp/fernandinho-r38` após a renderização. A medição considera as seis poses da ficha. Veja a [avaliação](AVALIACAO.md) para o método e as limitações.

## Margens e correções locais

A frontal usa a mesma janela de 380 × 380 unidades na [prancha](frontal.png). A folha de expressões é centrada em (314, 206). O render cobre 420 unidades. O recorte central retira 20 de cada borda. O pescoço e a gola ficam ocultos somente durante a medição. Na ficha, a base é uma estimativa pela sombra do queixo. O tamanho da cabeça na ficha de corpo inteiro é outra medida.

O arquivo `correcoes.npz` guarda campos de deslocamento e resíduos de cor em uma grade com passo de três pixels. A construção aplica esses dados a vértices e chaves de forma. O render usa apenas a cena Blender. A comparação visual usa a mesma ficha que orientou a modelagem. As medidas na ficha não testam outras vistas.

Para recalcular a grade opcionalmente, rode `python registrar.py PASTA_R37 PASTA_QUADROS`. Use na primeira pasta as seis expressões e `216.png` renderizados pela R37 a 896 px, 12 amostras e fundo transparente. Na segunda, use o fotograma original `216.png` do vídeo a 848 × 480 px. As cores são comparadas em sRGB antes da conversão para o material da malha.

## Olhar frontal

Abra a [ampliação dos olhos](olhos.png) para ver a ficha e as duas etapas da R38. A íris é uma superfície curva, com pupila e reflexo na cor dos vértices. A pálpebra oculta parte do disco. O diâmetro é a extensão da malha projetada na câmera, incluindo a parte oculta, e a estimativa da ficha usa o arco visível.

Execute `python margens.py /tmp/fernandinho-r38` para reabrir o arquivo salvo, medir as íris e renderizar a cabeça isolada. A verificação admite 2 px de variação na silhueta e 0,35 px no diâmetro em relação ao alvo de 22,5 px. Os limites são tolerâncias do teste de regressão.
