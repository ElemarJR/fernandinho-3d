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

[Conferir a malha reduzida do jogo](comparacao-jogo.png)

Nas duas primeiras pranchas, cada linha compara o vídeo, a revisão Fight anterior (d388669) e a revisão atual. A variante Original continua disponível na mesma página. Na terceira prancha, a coluna central mostra o GLB Fight e a da direita mostra a geometria reduzida para a arena. As duas usam os mesmos clipes para isolar o efeito da redução.

O visualizador usa câmera ortográfica e escala uniforme. O enquadramento do vídeo é aproximado. A régua de 280 px vai do topo do cabelo até o queixo, excluindo o pescoço. Em Carregar, o cabelo na nuca desce abaixo do queixo.

| Quadro | Ação | Fase do clipe | Azimute e elevação em radianos | O que conferir |
| --- | --- | ---: | --- | --- |
| 216 | Janelas | 37% | 0,13 e 0,065 | Pupilas, sobrancelhas, queixo, palmas e tampa |
| 315 | Defender | 23% | 1,31 e 0 | Perfil, canto do sorriso, inclinação e pegada |
| 589 | Carregar | 18% | 1,49 e 0,015 | Olho, mandíbula, dobradiça, base e cotovelos |

### Conferência independente

As medidas abaixo são estimativas sobre as imagens, em pixels na escala indicada. A margem de leitura é de 3 a 5 px e chega a 7 px no quadro 589.

| Quadro e dimensão | Vídeo | Fight R31 |
| --- | ---: | ---: |
| 216 · Largura da cabeça | 202 | 201 |
| 216 · Distância entre pupilas | 77 | 76 |
| 216 · Queda da franja | 101 | 103 |
| 216 · Deslocamento da risca | 41 | 40 |
| 216 · Largura do sorriso | 94 | 92 |
| 216 · Altura central dos dentes | 10 | 10 |
| 315 · Largura do nariz até a parte de trás do cabelo | 298 | 306 |
| 315 · Recuo da franja | 9 | 6 |
| 315 · Avanço da costeleta em relação ao centro da orelha | 50 | 53 |
| 315 · Extensão lateral do sorriso | 69 | 70 |
| 315 · Elevação do canto da boca | 24 | 25 |
| 589 · Largura do nariz até a parte de trás do cabelo | ≈ 340 | ≈ 334 |
| 589 · Avanço da costeleta em relação ao centro da orelha | 55 | 50 |
| 589 · Nuca abaixo do queixo | 25 | 20 |

Cada índice tem 60 pontos de medidas e 40 de inspeção visual. No cabelo entram a direção das mechas, a assimetria, a textura e a continuidade. No sorriso entram bochechas, lábios, material dos dentes e a expressão de susto. As notas são avaliações visuais destas poses. Não representam uma porcentagem de semelhança de toda a cabeça ou da animação.

| Componente | R31 | Malha da arena |
| --- | ---: | ---: |
| Cabelo | 87,5 | 85 |
| Sorriso | 87,5 | 87,5 |

Na têmpora ainda se percebem sulcos mais regulares que no vídeo. O canto do sorriso termina mais abruptamente no perfil e o olho distante se projeta demais no susto em três quartos. A redução da arena conserva a silhueta, mas ainda altera alguns reflexos.

As mechas são projetadas numa superfície comum. A coroa e a franja usam regiões distintas da textura. No jogo, o simplificador considera as normais e a cor do cabelo e preserva vértices da íris e da arcada. A prancha da arena usa a mesma malha reduzida do jogo com as animações do personagem para manter a pose constante.


Para regravar a partir do repositório eximia-fight, execute `python3 tools/gravar-movimentos.py fernandinho ../fernandinho-3d/modelo/fight` com os dois repositórios lado a lado. Depois refaça a geração da variante Fight. O clipe Carregar mantém o deslocamento dos ossos do braço mesmo quando esse deslocamento é constante no ciclo. O jogo usa o sistema de poses em tempo real e o modelo reduzido. A câmera da arena e a reação ao oponente podem alterar o enquadramento.
