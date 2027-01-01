# R46

O modelo Original (`fernandinho_jogo.glb`, o esculpido) levado às proporções e ao rosto da ficha Fight. É o modelo que o Eximia Fight usa.

As revisões até a R44 partiam de uma escultura refeita. Esta volta ao Original e o deforma, ponto a ponto, até coincidir com a [ficha](../ficha.png) de frente, três quartos, perfil e costas.

- **Rosto:** pontos marcados nos olhos, no nariz, na boca, no queixo e nas orelhas, no Original e na ficha. A pele é pintada com as cores da ficha. Dentes, sobrancelhas e íris são peças novas.
- **Cabelo:** superfície feita das silhuetas da ficha, com o relevo e a cor das mechas dela. No choque, mechas recolhidas na raiz se abrem em chama.
- **Corpo:** polo, gola, calça com barra dobrada, tênis, braços e mãos nas medidas da ficha. O tecido é o do Original.
- **Expressões:** saem dos controles faciais do Original e passam pela mesma deformação. As medidas vêm de [expressoes.png](../expressoes.png) e [poses.png](../poses.png).

O esqueleto tem os 54 ossos de sempre, nas mesmas posições. Só as juntas dos dedos se afastam, porque a mão ficou maior. A pegada do notebook na defesa é a da R44.

## Gerar

Não precisa do Blender. Na raiz do eximia-fight, depois de `npm ci`:

```
node personagens/fernandinho-3d/modelo/fight/r46/gerar.mjs
```

- `rosto.mjs`: pontos do rosto e as expressões. `deforma.mjs`: a deformação.
- `cabelo.mjs`: contorno do cabelo e as mechas do choque.
- `corpo.mjs`: pontos da roupa, tênis e braços.
- `pecas.mjs`: sobrancelhas, dentes, língua e íris. `pintura.mjs`: leitura da ficha.

[poses.jpg](poses.jpg) mostra 20 poses com o material do jogo. [comparacao.jpg](comparacao.jpg) põe a ficha e a R46 na mesma escala.

O estúdio do site ainda mostra a escultura da R44.

A escultura do Estúdio 3D sai do mesmo modelo, em repouso e com os braços abertos. Rode depois do gerador acima:

```sh
node personagens/fernandinho-3d/modelo/fight/r46/estudio/gerar.mjs
```
