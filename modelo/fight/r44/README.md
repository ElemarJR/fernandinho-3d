# R44

Revisão do GLB da R43 a partir das fichas. É o modelo que o Eximia Fight e o site do personagem usam.

- O atlas do cabelo não tem mais cor de pele na têmpora, na costeleta e atrás da orelha.
- As mangas acompanham o braço e vão até o meio dele, como na ficha.
- A sombra debaixo do braço e na dobra da manga é um tom mais escuro do tecido, em vez de preto.
- No susto, o lado de dentro das sobrancelhas sobe.
- No choque, a cavidade da boca fica dentro dos lábios.
- `TEXCOORD_0.x` da cabeça marca a matéria: 0 pele, 0,25 pelo, 0,5 dente, 0,75 olho e 1 íris. O jogo usa essa marca para o brilho.

Os 54 ossos, os morphs e a animação são os da R43.

## Gerar

Não precisa do Blender. Na raiz do eximia-fight, depois de `npm ci`:

```
node personagens/fernandinho-3d/modelo/fight/r44/gerar.mjs
```

O script lê `r43/animado.glb` e grava `r44/animado.glb`.

A escultura do Estúdio 3D usa a malha da R43 com o cabelo da R44. Rode depois do script acima, porque ela lê o atlas dele:

```
node personagens/fernandinho-3d/modelo/fight/r44/estudio/gerar.mjs
```

[poses.jpg](poses.jpg) mostra 20 poses com o material do jogo. Vem de `tools/bancada.py`, no eximia-fight.
