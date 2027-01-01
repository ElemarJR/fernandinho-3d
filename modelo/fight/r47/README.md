# R47

A [R46](../r46/README.md) com cabelo, rosto, roupa e expressões refeitos sobre a [ficha](../ficha.png) e a [folha de expressões](../expressoes.png). O esqueleto e os pesos são os mesmos.

- **Cabelo:** cada mecha é uma curva traçada sobre a ficha, com largura, altura e camada. O relevo e os fios seguem essa curva; a cor vem da ficha. A têmpora acompanha o contorno dela.
- **Rosto:** mandíbula e queixo no contorno medido na ficha, lábios nas curvas dela, dentes maiores, olhos mais abertos, narina rasa e vincos de bravo entre as sobrancelhas.
- **Roupa e braços:** tecido mais liso, barra da calça limpa, manga sem serrilhado, antebraço que afina até o punho.
- **Susto:** lábios e queixo avançam, para a boca aparecer de perfil.
- **Choque:** as mechas ondulam num plano só e terminam em ponta, como na ficha.

Ainda difere da ficha: os olhos são um pouco menores, e a nuca termina numa ponta curta quando vista de perfil. A pegada do notebook na defesa continua a da R44. O site ainda mostra a R46.

## Gerar

Na raiz do eximia-fight, depois de `npm ci`:

```sh
node personagens/fernandinho-3d/modelo/fight/r47/gerar.mjs
```

- `mechas.mjs`: as curvas do cabelo. `cabelo.mjs`: o volume, a borda e as mechas do choque.
- `rosto.mjs`: pontos do rosto e as expressões. `deforma.mjs`: a deformação e o alisamento.
- `corpo.mjs`: pontos da roupa, tênis e braços.
- `pecas.mjs`: sobrancelhas, dentes, língua e íris. `pintura.mjs`: leitura da ficha.

[antes-depois.jpg](antes-depois.jpg) compara ficha, R46 e R47. [comparacao.jpg](comparacao.jpg) mostra o corpo inteiro, e [poses.jpg](poses.jpg), 20 poses com o material do jogo.
