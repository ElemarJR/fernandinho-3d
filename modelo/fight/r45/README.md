# R45

Revisão da R44 comparada com as fichas de frente, três quartos, perfil e costas. É o modelo que o Eximia Fight usa.

- **Cabelo:** mechas esculpidas, que nascem na risca e seguem o caminho da ficha. No choque, cada mecha se ergue pela raiz. A cor vem dos vértices. A imagem tem só os fios, em cinza.
- **Polo:** gola dobrada, abertura em V, carcela, dois botões e barras. A manga é uma peça à parte e gira presa ao ombro.
- **Braços e pescoço:** o braço volta a ter a grossura da ficha logo abaixo da manga. O colo aparece no V da gola.
- **Calça:** barra dobrada no tornozelo e cáqui da ficha.
- **Rosto:** têmporas sem o vinco e sem a sombra do cabelo antigo. De perfil, queixo e dentes avançam e a orelha recua.

Os 54 ossos, as expressões e a animação são os da R44. O GLB tem 3,5 MB, contra 5,4 MB da R44.

## Gerar

Não precisa do Blender. Na raiz do eximia-fight, depois de `npm ci`:

```
node personagens/fernandinho-3d/modelo/fight/r45/gerar.mjs
```

O script lê `r44/animado.glb` e grava `r45/animado.glb`.

- `cabelo.mjs`: caminhos das mechas, em graus de azimute e elevação, e o arrepio.
- `polo.mjs`: medidas da polo e do pescoço, em metros.
- `gerar.mjs`: pesos dos ossos, braços, calça e rosto.

[poses.jpg](poses.jpg) mostra 20 poses com o material do jogo. Vem de `tools/bancada.py`, no eximia-fight. `tools/lupa.py` fotografa o modelo de perto, em qualquer pose e ângulo.

O estúdio do site ainda mostra a escultura da R44.

[comparacao.jpg](comparacao.jpg) põe a ficha, a R44 e a R45 na mesma escala.
