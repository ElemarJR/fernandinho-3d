# Fernandinho Fight R48

A R48 está em revisão na [issue #13](https://github.com/ElemarJR/fernandinho-3d/issues/13), com 214 verificações. Usa a topologia articulada de `modelo/fernandinho_jogo.glb` e a [ficha Fight](../ficha.png) como referência de forma e cor. O Original permanece disponível separadamente.

## Conferir localmente

Sirva a raiz do repositório por HTTP. Os atalhos abaixo são da página pública e refletem a revisão publicada em main. Para testar o branch, use o mesmo caminho e parâmetros no servidor local. O painel 3D identifica a revisão em `data-revisao`.

- [Escultura de frente](https://elemarjr.github.io/fernandinho-3d/?modelo=fight#dupla) reproduz o sorriso da ficha de corpo inteiro. A abertura dos braços é de 12 graus em cada lado.
- [Neutra](https://elemarjr.github.io/fernandinho-3d/?modelo=fight&fonte=arena&vista=rosto&expressao=neutra#dupla) usa a referência de boca fechada na [ficha de expressões](../expressoes.png).
- [Sorriso](https://elemarjr.github.io/fernandinho-3d/?modelo=fight&fonte=arena&vista=rosto&expressao=sorriso#dupla) em Repouso inclina a cabeça e comprime as pálpebras. Escolha “Da pose” para recuperar a expressão do movimento.

A Escultura congela a malha da Arena antes de aplicar os clipes. Na Arena, selecionar Parado interrompe o clipe no início, com a mesma abertura de braços da Escultura. A câmera da vista Rosto usa 7% menos zoom na expressão neutra. A cabeça também foi alterada no modelo. A distância entre as pupilas e a altura dos olhos são medidas com a largura do cabelo normalizada em 276 pixels. A versão publicada do eximia FIGHT é definida pelo repositório do jogo.

## Comparativos

[Repouso frontal](frente.png) · [Sorriso e desafio](desafio.png) · [Corpo inteiro](comparacao.jpg) · [Detalhes da roupa e mãos](detalhes.png) · [Diagnóstico do rosto](materiais.png) · [20 movimentos da Arena](poses.jpg)

A comparação de corpo inteiro iguala a altura da cabeça à sola. As capturas do rosto mantêm o tamanho da cabeça entre as colunas. O diagnóstico inclui variações de luz e de material. As imagens mostram quadros de verificação do navegador.

## Reproduzir os arquivos

Use Node com as dependências instaladas pelo `npm ci` na raiz de eximia-fight. A partir dessa raiz, defina o caminho do personagem e execute os dois geradores na ordem indicada.

```sh
FERNANDINHO=../fernandinho-3d
node "$FERNANDINHO/modelo/fight/r48/gerar.mjs"
node "$FERNANDINHO/modelo/fight/r48/estudio/gerar.mjs"
```

Se o personagem estiver no submódulo, use `FERNANDINHO=personagens/fernandinho-3d`.

- `proporcoes.mjs` transforma cabeça, pálpebras, sobrancelhas, olhos e cabelo em cada expressão. A pintura neutra é calculada por `repouso.mjs` e ocupa a segunda metade da textura do rosto.
- `orelha.mjs` cria as duas orelhas, com a hélice arredondada e relevo da concha. `mechas.mjs` gera as ondas da franja.
- `assets/js/contato.js` e `assets/js/palmas.js` aplicam correções depois da animação e restauram a pose antes da próxima amostra. Esses ajustes e a seleção da pintura da expressão dependem do visualizador.
- `rosto.mjs`, `deforma.mjs` e `expressao.mjs` definem as proporções, o relevo e os deslocamentos faciais.
- `palpebras.mjs` ajusta os anéis de pele às superfícies do globo e da face em cada expressão. `pecas.mjs` gera íris, sobrancelhas, dentes e língua.
- `cabelo.mjs` define o volume, a risca e as mechas do choque. `pintura.mjs` fornece as amostras das vistas da ficha.
- `corpo.mjs` define as proporções da roupa, dos braços, das mãos e dos tênis. A barra acompanha a canela e o tornozelo.
- `animado.glb` contém a malha, o esqueleto e as expressões. O visualizador carrega os [clipes da R43](../r43/movimentos.glb) em separado. O gerador usa a pegada da R44 para Defender. O campo blendSha256 é herdado dessa origem.
- `estudio/Livre.glb` é a versão estática para exploração livre.
