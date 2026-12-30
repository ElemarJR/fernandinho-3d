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

## Conferência da revisão R32

A revisão anterior do modelo Fight foi a [R31](https://github.com/ElemarJR/fernandinho-3d/tree/e04cb83/modelo/fight). A variante Original permanece disponível no mesmo visualizador. As novas proporções, expressões e animações pertencem à variante Fight.

### Comparação com as fichas

[Expressões](conferencia-expressoes.png) · [Proporções e vistas](conferencia-ficha.png) · [Combate](conferencia-poses.png)

Cada linha reúne o recorte da ficha e uma captura do GLB de jogo. O enquadramento usa escala uniforme pela altura da cabeça nos retratos e pela altura total nas demais vistas. Na prancha de combate, a câmera sobe aproximadamente 8° em Janelas e 5° em Carregar para mostrar o contato com o notebook.

Na vista frontal, a altura aproximada da cabeça passou de 208 para 230 px, com 233 px na ficha, para uma altura total de 550 px. A medição é visual e depende do enquadramento.

### Comparação com o vídeo

[Rostos](comparacao.png) · [Poses](comparacao-poses.png) · [Malha reduzida](comparacao-jogo.png) · [Vistas do modelo](rosto.png)

As duas primeiras pranchas mostram o vídeo, a R31 e a R32. A terceira usa os mesmos clipes e iluminações nas duas malhas para conferir o efeito da redução aplicada ao jogo. As capturas do visualizador usam projeção ortográfica. Os ângulos aproximam os do vídeo.

| Quadro | Clipe | Instante relativo | Azimute e elevação em radianos | Pontos de comparação |
|---|---|---:|---|---|
| 216 | Janelas | 37% | 0,13 e 0,065 | Olhar, franja, sorriso e apoio das mãos |
| 315 | Defender | 23% | 1,31 e 0 | Maxilar, nuca, pegada e apoio do pé |
| 589 | Carregar | 18% | 1,49 e 0,015 | Inclinação da cabeça, orelha, tela e cotovelos |

### Revisão visual independente

Com a cabeça exibida a 280 px de altura, a distância horizontal entre a ponta do nariz e a extremidade posterior do cabelo ficou em aproximadamente 300 px no quadro 315 e 332 px no 589. No vídeo, as estimativas são 298 e 328 px. Essas medidas descrevem a silhueta e variam com a projeção. A revisão também apontou diferenças na separação das mechas da franja, no contorno dos dentes, nos olhos de susto, na altura da nuca em Carregar e na curvatura dos dedos em Janelas.

Para regravar a partir do repositório eximia-fight, execute `python3 tools/gravar-movimentos.py fernandinho ../fernandinho-3d/modelo/fight` com os dois repositórios lado a lado. Depois refaça a geração da variante Fight. O clipe Carregar mantém o deslocamento dos ossos dos braços e da perna de apoio mesmo quando esse deslocamento é constante no ciclo. O jogo usa o sistema de poses em tempo real e o modelo reduzido. A câmera da arena e a reação ao oponente podem alterar o enquadramento.
