# Variante Fight

O [vídeo do jogo](https://elemarjr.github.io/eximia-fight/assets/video/referencia.mp4) orienta as proporções. As pranchas de estúdio são reconstruções de apoio. Veja o modelo real na [bancada](bancada.jpg).

O corpo, as orelhas e o esqueleto vêm da versão Original. A cabeça e o cabelo são construídos no [gerador de retrato](../montagem/retrato.mjs). A geometria do rosto reúne pálpebras, íris, sobrancelhas, bochechas, lábios e dentes. As cores por vértice e a oclusão fazem parte do modelo. O cabelo combina uma superfície contínua, mechas e uma textura orientada pelos fios.

As 26 expressões da cabeça usam os nomes dos controles originais. A direção do olhar faz parte das expressões. Os dois ossos dos olhos ficam na hierarquia por compatibilidade e não controlam as íris de forma independente. Os movimentos vêm do arquivo montagem/luta.json gravado no jogo. O acessório acompanha a mão e pertence a esta variante.

Na raiz deste repositório, use Node 22 e Python 3.13 com bpy 5.3.1.

```sh
cd modelo/montagem
npm ci
npm run fight
npm test
python3 ../fight/editar.py
```

A geração substitui os GLBs Fight. O último comando recria o arquivo de edição a partir da versão alta. Guarde à parte qualquer edição manual antes de executar. A verificação compara os arquivos originais com original.sha256 e confere ossos, expressões e nomes das ações. Os recursos de origem mantêm suas licenças.

## Revisão por pose

[Comparar os rostos](comparacao.png) · [Comparar as poses](comparacao-poses.png) · [Seis vistas e expressões](rosto.png)

Em cada linha, a primeira coluna traz um recorte do vídeo. A segunda mostra a versão Fight anterior (V28, commit 4338ac9). A terceira mostra a revisão da mesma ação. A V28 é diferente da variante Original, que permanece disponível na página do personagem.

O visualizador usa o GLB de jogo e o acessório da respectiva revisão, com a expressão gravada no clipe. A câmera é ortográfica. A escala é uniforme, definida pela altura projetada entre a parte superior e a inferior da malha da cabeça com cabelo, sem o pescoço. O enquadramento do vídeo é aproximado. Em Carregar, a nuca chega abaixo do queixo.

| Quadro | Ação | Fase do clipe | Azimute e elevação em radianos | O que conferir |
| --- | --- | ---: | --- | --- |
| 216 | Janelas | 37% | 0,13 e 0,065 | Pupilas, sobrancelhas, queixo, palmas e tampa |
| 315 | Defender | 23% | 1,31 e 0 | Perfil, canto do sorriso, inclinação e pegada |
| 589 | Carregar | 18% | 1,49 e 0,015 | Olho, mandíbula, dobradiça, base e cotovelos |

### Conferência independente

Estimativas visuais da prancha de rostos com a altura da cabeça normalizada em 280 px. A incerteza é de cerca de 3 a 5 px, chegando a 7 px no último quadro.

| Quadro e marco | Vídeo | V28 | Revisão |
| --- | ---: | ---: | ---: |
| 216 · Distância entre pupilas | 77 | 65 | 76 |
| 216 · Largura do sorriso | 94 | 88 | 92 |
| 315 · Altura do olho desde o topo | 142 | 171 | 143 |
| 315 · Distância horizontal entre nariz e orelha | 194 | 144 | 204 |
| 589 · Abertura ocular, largura × altura | 36 × 51 | 39 × 43 | 35 × 51 |
| 589 · Distância horizontal entre nariz e orelha | 208 | 152 | 190 |

O vídeo tem mais irregularidade na franja e menos branco visível nos olhos. A diferença de profundidade muda de sentido nos dois perfis. No 315, o sorriso ainda tem o canto mais anguloso. No 216, os dedos ficam mais juntos. No 315, o notebook parece mais curto e a mão envolve menos a borda. Em Carregar, o teclado fica menos visível.

Para regravar a partir do repositório eximia-fight, execute `python3 tools/gravar-movimentos.py fernandinho ../fernandinho-3d/modelo/fight` com os dois repositórios lado a lado. Depois refaça a geração da variante Fight. O clipe Carregar mantém o deslocamento dos ossos do braço mesmo quando esse deslocamento é constante no ciclo. O jogo usa o sistema de poses em tempo real e o modelo reduzido. A câmera da arena e a reação ao oponente podem alterar o enquadramento.
