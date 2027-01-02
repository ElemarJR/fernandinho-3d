# Fernandinho Fight R50

A [issue #15](https://github.com/ElemarJR/fernandinho-3d/issues/15) registra 260 itens de revisão da R50. A R50 está em revisão e usa a R49 como base. Os itens abertos estão pendentes de correção ou de verificação visual. As pranchas permitem conferir as diferenças artísticas que ainda existem em relação à ficha. O modelo usa a topologia articulada de `modelo/fernandinho_jogo.glb` e a [ficha Fight](../ficha.png) como referência de forma e cor. O Original permanece disponível separadamente.

## Conferir localmente

Sirva a raiz do repositório por HTTP. Os atalhos abaixo são da página pública e refletem a revisão publicada em main. Para testar o branch, use o mesmo caminho e parâmetros no servidor local. O painel 3D identifica a revisão em `data-revisao`.

- [Escultura de frente](https://elemarjr.github.io/fernandinho-3d/?modelo=fight#dupla) usa como referência o sorriso da ficha de corpo inteiro. A abertura dos braços é de 12 graus em cada lado.
- [Neutra](https://elemarjr.github.io/fernandinho-3d/?modelo=fight&fonte=arena&vista=rosto&expressao=neutra#dupla) usa a referência de boca fechada na [ficha de expressões](../expressoes.png).
- [Sorriso](https://elemarjr.github.io/fernandinho-3d/?modelo=fight&fonte=arena&vista=rosto&expressao=sorriso#dupla) em Repouso inclina a cabeça e comprime as pálpebras. Escolha “Da pose” para recuperar a expressão do movimento.
- [Transporte](https://elemarjr.github.io/fernandinho-3d/?modelo=fight&fonte=arena&movimento=Transporte#dupla) apoia o notebook fechado no flanco. É uma pose extra do visualizador Fight calculada sobre o repouso. Guarda continua disponível. Ao comparar os dois personagens, o Original permanece em pé.

A Escultura congela a malha da Arena antes de aplicar os clipes. Na Arena, Repouso com “Da pose” usa a mesma expressão que “Neutra”. O movimento começa com a mesma abertura de braços da Escultura. A câmera da vista Rosto usa 7% menos zoom na expressão neutra. A cabeça também foi alterada no modelo. A versão publicada do eximia FIGHT é definida pelo repositório do jogo.

## Comparativos

As pranchas mostram as 14 referências em três colunas. À esquerda está a ficha. O centro traz a [R49](https://github.com/ElemarJR/fernandinho-3d/tree/8695b7f345378ce4458a1ba4ee900c2a6e8e88b9/modelo/fight/r49) e a direita traz a R50. A altura do corpo e a largura da cabeça são normalizadas nos respectivos recortes. As diferenças de escala da câmera devem ser verificadas no visualizador.

| Ficha | Capturas no navegador |
| --- | --- |
| [Expressões](../expressoes.png) | [Repouso](frente.png) · [Sorriso e desafio](desafio.png) · [Três quartos e perfil](lados.png) · [Susto e choque](Reacoes.png) |
| [Corpo](../ficha.png) | [Frente e três quartos](detalhes.png) · [Perfil e costas](costas.png) |
| [Notebook](../poses.png) | [Janelas e Defender](acoes.png) · [Carregar e Transporte](notebook.png) · [Apoios das mãos](maos.png) |

### Vistas de controle

- [Projeção e enquadramento](cameras.png) · [Perfis das duas fichas](lateral.png) · [Ombros](axilas.png) · [Dedos em repouso](dedos.png) · [Giro do sorriso dos dois lados](giro.png) · [Giro em repouso](volta.png) · [Luz e material](materiais.png)
- [Escultura e Arena](comparacao.jpg) · [21 poses e movimentos](poses.jpg) · [Barra e calcanhar](pes.png)
- [Defender em seis ângulos](defesas.png) · [12 instantes de Defender](fases.png) · [Transporte e volta ao repouso](transporte.png) · [Ângulos inversos em movimento](inversos.png)

## Reproduzir os arquivos

Use Node com as dependências instaladas pelo `npm ci` na raiz de eximia-fight. A partir dessa raiz, defina o caminho do personagem e execute os dois geradores na ordem indicada.

```sh
FERNANDINHO=../fernandinho-3d
node "$FERNANDINHO/modelo/fight/r50/gerar.mjs"
node "$FERNANDINHO/modelo/fight/r50/estudio/gerar.mjs"
```

Se o personagem estiver no submódulo, use `FERNANDINHO=personagens/fernandinho-3d`.

- `proporcoes.mjs` transforma cabeça, pálpebras, sobrancelhas, olhos e cabelo em cada expressão. A cor da pele neutra é calculada por `repouso.mjs` e ocupa a segunda metade da textura do rosto. O cabelo tem também duas regiões de textura. O gerador registra a cor da ficha pela posição de cada vértice antes da articulação. As mechas da risca e da ponta da franja acompanham o volume do penteado.
- `perfil.mjs` ajusta a profundidade da face, a linha da mandíbula e as arcadas na malha base e em cada expressão antes de recalcular as normais.
- `nariz.mjs` modela as asas e a ponta em relevo. A superfície adicional recua na expressão neutra.
- `orelha.mjs` cria as duas orelhas, com a hélice arredondada e relevo da concha. `mechas.mjs` gera as ondas da franja.
- `assets/js/contato.js` e `assets/js/palmas.js` aplicam correções depois da animação e restauram a pose antes da próxima amostra. `assets/js/apoios.js` cria as palmas e os dedos nos contatos com o notebook. `notebook.js` coordena o acessório e a pegada da defesa. Esses ajustes e a seleção da pintura da expressão dependem do visualizador.
- `identidade.mjs` ajusta cada expressão no espaço da cabeça antes de calcular as diferenças de posição e normal dos alvos.
- `rosto.mjs`, `deforma.mjs` e `expressao.mjs` definem as proporções, o relevo e os deslocamentos faciais.
- `palpebras.mjs` ajusta os anéis de pele às superfícies do globo e da face em cada expressão. `pecas.mjs` gera íris, sobrancelhas, dentes e língua.
- `cabelo.mjs` define o volume, a risca e as mechas do choque. `pintura.mjs` fornece as amostras das vistas da ficha.
- `corpo.mjs` define as proporções da roupa, dos braços, das mãos e dos tênis. A barra acompanha a canela e o tornozelo. A parte interna da cava acompanha o tronco e o braço com pesos graduais. Em Defender, cada manga se orienta pelo eixo do braço que sustenta o notebook.
- `animado.glb` contém a malha, o esqueleto e as expressões. O visualizador carrega os [clipes da R43](../r43/movimentos.glb) em separado. O gerador usa a pegada da R44 para Defender. O campo blendSha256 é herdado dessa origem.
- `estudio/Livre.glb` é a versão estática para exploração livre.

## Medidas do retrato

As [capturas da câmera](cameras.png) usam o canvas inteiro de 2448 × 1120 px. [Neutra](siteneutra.png) e [sorriso inclinado](sitesorriso.png) mantêm a câmera do site. A segunda coluna fixa o centro em `(0, 1.43, 0)` e o zoom em 1 para [Neutra](fixaneutra.png) e [sorriso inclinado](fixasorriso.png). A terceira coluna usa perspectiva com a mesma altura no plano do centro e distância de 5 unidades. Na ortográfica fixa, a linha média das pupilas desce de cerca de 513 para 565 px, medidos do topo do canvas.

A [prancha de escala](escala.png) compara duas formas de enquadrar as mesmas imagens. Na primeira linha, o cabelo ocupa 276 px antes da ampliação. Na segunda, a distância entre pupilas é de 85,5 px antes da ampliação. Estimei o centro das pupilas pela média das posições dos pixels escuros em cada janela do olho, com média RGB abaixo de 31. A tabela usa o primeiro enquadramento, com alturas a partir do topo do cabelo. Os décimos de pixel representam a média após redimensionamento.

| Imagem | Entre pupilas | Altura dos olhos | Altura do centro da boca |
| --- | ---: | ---: | ---: |
| Ficha Fight | 85,5 px | 172,8 px | 274,0 px |
| R49 | 86,1 px | 175,0 px | 274,6 px |
| R50 | 84,6 px | 170,6 px | 270,2 px |
