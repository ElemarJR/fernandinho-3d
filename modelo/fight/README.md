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

## Revisão visual da cabeça

[Quadros do vídeo e modelo](comparacao.png) · [Seis ângulos e expressões](rosto.png)

O avaliador visual independente comparou o modelo com os quadros 216, 315 e 589 e com as fichas de estudo. Na mesma escala subjetiva, a primeira cabeça Fight recebeu 51/100 e a revisão 28 recebeu 87/100. A avaliação cobre apenas a cabeça. Os ângulos e a iluminação são aproximados.

| Aspecto | Inicial | Revisão 28 |
| --- | ---: | ---: |
| Silhueta, proporções e perfil | 16/20 | 17/20 |
| Cabelo, franja e nuca | 9/15 | 14/15 |
| Olhos, pálpebras e sobrancelhas | 7/20 | 16/20 |
| Boca, dentes e bochechas | 8/15 | 14/15 |
| Desafio e susto | 6/20 | 18/20 |
| Acabamento e coerência entre vistas | 5/10 | 8/10 |

No quadro 216, o modelo mostra mais branco abaixo das íris. No perfil do 315, o lábio inferior termina em ponta. No susto do 589, a abertura do olho é mais triangular. A franja ainda tem sulcos mais regulares que os da ficha.
