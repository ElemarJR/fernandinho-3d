# Fernandinho Fight · Estudo de cabeça R35

[Arquivo editável do Blender](fernandinho-r35.blend) · [Comparativo com a ficha](quadro.png) · [Detalhes do rosto](recortes.png) · [Comparativo com o vídeo](video.png) · [Volumes e vistas adicionais](volume.png)

Esta cena de alta resolução reúne a cabeça, o pescoço e uma gola removível. O rosto, o penteado e os controles foram reconstruídos no Blender em uma pasta separada. A [R34](../fight/) continua disponível com o corpo e o esqueleto do jogo.

## Como conferir o modelo

Abra o arquivo no Blender 5.3.1. A cena inicia no sorriso frontal. Para ler o guia dentro da cena, abra o Editor de texto e selecione “Como explorar a cabeça”. Mude o quadro na linha do tempo para trocar a câmera e a expressão. Use F12 para conferir o render em Cycles. A visualização sólida usa as cores de vértice do sorriso em todos os quadros. No Editor de imagem, procure por **Ficha de expressões · Fight** para consultar a imagem embutida.

| Quadro | Vista | Referência |
| ---: | --- | --- |
| 1 | Repouso | Ficha |
| 21 | Sorriso frontal | Ficha |
| 41 | Sorriso em três quartos | Ficha |
| 61 | Perfil | Ficha |
| 81 | Susto | Ficha |
| 101 | Choque | Ficha |
| 121 | Janelas | Vídeo, quadro 216 |
| 141 | Defender | Vídeo, quadro 315 |
| 161 | Carregar | Vídeo, quadro 589 |

Para girar a cabeça no espaço, saia da câmera com o zero do teclado numérico e orbite com o botão do meio. Para facilitar a seleção, reative as sobreposições da vista 3D pelo ícone de dois círculos. A coleção 06 permite ocultar o pescoço e a gola.

## Ajustes faciais

Selecione **Expressões** na coleção 05 e abra as propriedades personalizadas do objeto. Os controles têm chaves de animação. Grave novas chaves para conservar ajustes ao mudar de quadro. Os marcadores são poses de conferência. As transições intermediárias podem precisar de correções antes da animação.

- **Sorriso** levanta as bochechas, inclina as pálpebras e abre as arcadas.
- **Susto** controla a boca e o deslocamento inferior da face. Use **Olhar alto** para abrir os olhos e levantar as sobrancelhas de forma independente. Na pose da ficha, ambos valem 1.
- **Choque** fecha os olhos, abaixa a mandíbula e projeta as mechas. Use com os outros controles zerados.
- **Alerta** complementa o olhar alto no quadro 161. A pose combina Alerta e Olhar alto em 1 com Susto em 0,244.

## Construção e limites

O ajuste inicial usa 19 pontos anatômicos em três vistas da [ficha de expressões](../fight/expressoes.png). As câmeras ortográficas aproximam as poses da ilustração e do [vídeo](https://elemarjr.github.io/eximia-fight/assets/video/referencia.mp4). As imagens da R34 nas pranchas são capturas anteriores. As diferenças de iluminação, proporção e ângulo permanecem visíveis na comparação.

As malhas usam chaves de forma e cores por vértice. A pintura combina amostras da ficha de expressões e da [vista de costas](../fight/ficha.png) com cores calculadas. Os materiais misturam emissão e reflexão difusa para conservar parte das sombras desenhadas. A imagem empacotada serve para consulta. Não há planos de imagem no render.

A cabeça usa superfícies separadas, inclusive para olhos, dentes e mechas. O volume das orelhas, a abertura lateral dos olhos e as pontas do cabelo dependem em parte da pintura. A arcada e a língua têm relevo simplificado. A geometria requer retopologia, adaptação das cores e integração ao esqueleto antes de uma exportação para o jogo. O arquivo não substitui os GLBs da R34.

## Como reconstruir

O arquivo salvo pode ser aberto sem instalar Python. Para gerar outra cópia a partir desta pasta, use Python 3.13 em um ambiente virtual e a estrutura de pastas do repositório. Os scripts usam o módulo bpy em um processo próprio.

```sh
python3.13 -m venv /tmp/fernandinho-blender-env
source /tmp/fernandinho-blender-env/bin/activate
python -m pip install -r requirements.txt
python trabalho.py /tmp/fernandinho-r35 salvar
SIZE=896 SPP=12 python verificar.py /tmp/fernandinho-r35 render
```

O verificador reabre a cena salva, valida as malhas, confere os grupos de dentes e de cabelo, a ficha embutida, os nove marcadores de câmera e os pesos do rosto. Sem o argumento render, apenas executa os testes. Para uma prévia direta da construção, use `python trabalho.py /tmp/previa frente tres perfil`.
