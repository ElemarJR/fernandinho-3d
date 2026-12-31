# Fernandinho Fight · R43

Abra [fernandinho-r43.blend](fernandinho-r43.blend) no Blender 5.3.1, escolha um marcador e pressione F12 para renderizar com o Cycles. Para começar pela mão de perfil, use o quadro 41.

| Quadro | Vista | Comparação com a ficha Fight e a R42 |
|---:|---|---|
| 1 | Frente | [Mãos em repouso](dedos.png) · [Calça](calcas.png) |
| 21 | Três quartos | [Cintura](cintura.png) · [Tênis](tenis.png) |
| 41 | Perfil | [Mão, quadril e barra](detalhes.png) |
| 61 | Costas | [Assento](assento.png) · [Giro do modelo](giro.png) |
| 81 | Janelas | [Quadril em flexão](flexao.png) · [Polo](roupas.png) |
| 101 | Defender | [Pegadas](maos.png) · [Outros ângulos](angulos.png) |
| 121 | Carregar | [Apoio dos pés](passos.png) |
| 141 | Transporte | [Ações com o notebook](acoes.png) |

Veja também as [vistas em pé](corpo.png), as [expressões](foco.png) e a [avaliação independente](AVALIACAO.md). O giro do quadril mantém a pose do quadro 61, com quatro posições da câmera. Os quadros de inspeção em outros ângulos não têm correspondente na ficha.

## Revisão dos braços

Compare a ficha com o [primeiro arquivo R43](https://github.com/ElemarJR/fernandinho-3d/tree/1c085e9cf791dd88ef7520125f5b94b7692775bd/modelo/r43) e com esta revisão na mesma escala.

- [Bainhas das mangas](mangas.png)
- [Mão de perfil ampliada](mao.png)
- [Braços nas quatro vistas em pé](bracos.png)
- [Antebraços nas quatro ações](antebracos.png)

## Edição

- **13 · Mangas** contém as duas bainhas de repouso. Cada peça acompanha o osso do braço e cede lugar à manga de ação no quadro 81. O perfil das seções fica em `mangas.py`.
- **11 · Pegadas** contém cinco pares de braços. Repouso atende às quatro vistas em pé. Cada ação usa o próprio par. Apoio corresponde a Transporte. Os grupos Ponta identificam as cinco polpas em cada malha. Os pontos e raios estão em `maos.py`. A construção dos braços está em `punhos.py` e o relevo das articulações em `falanges.py`. As seções transversais do antebraço são ajustadas em `antebracos.py`. Nas quatro vistas de repouso, as chaves **Abertura da mão** e **Flexão das falanges** permitem editar a abertura e a postura dos dedos em conjunto.
- **Sarja · Repouso** é uma calça única do cós às barras, com uma chave para o deslocamento de peso em três quartos. Cada ação tem uma superfície fechada própria. O quadril e as pernas usam os ossos do corpo. A forma, os vincos e as costuras ficam em `sarja.py` e `caimento.py`. Os pontos das ações ficam em `contornos.py`.
- **12 · Tênis** contém dois objetos que compartilham a mesma geometria, associados aos ossos dos pés. Em `solados.py`, o perfil define a biqueira e o peito do pé. A tabela de apoios define a orientação e a altura de cada pé nos marcadores.
- **Encaixe R40** acompanha o osso da cabeça. O controle Expressões e as correções por pose permanecem editáveis. A tela fica na face interna da tampa.

A R43 é um estudo de poses. Nas quatro ações, as falanges têm postura fixa em cada pegada. As superfícies das ações são trocadas por marcador e os 20 clipes da R34 permanecem silenciados no NLA. A interpolação contínua, o controle individual dos dedos e a integração ao jogo continuam pendentes. Os testes de contato entre calça e tênis detectam sobreposição entre peças. Eles não medem a profundidade do encaixe. O contato com o notebook usa uma caixa aproximada.

## Reprodução

A montagem lê a cabeça de `../r40`, o corpo e as fichas de `../fight` e as grades de calibração desta pasta. Em Python 3.13, com [as dependências](requirements.txt) instaladas, execute nesta pasta.

```sh
SIZE=1080 SPP=20 python montar.py trabalho salvar
SIZE=1080 SPP=20 python verificar.py trabalho/fernandinho-r43.blend trabalho/vistas
python angulos.py trabalho/fernandinho-r43.blend trabalho/vistas
python quadril.py trabalho/fernandinho-r43.blend trabalho/vistas
python medir.py trabalho/vistas
```

Para testar sem renderizar, use `python verificar.py fernandinho-r43.blend`. A verificação reabre a cena, testa câmeras, ossos, NLA, imagens incorporadas, orientação da tela e visibilidade. Ela exige que cada braço e cada calça sejam superfícies fechadas conexas, com duas faces por aresta e característica de Euler 2. Verifica também interseções entre faces sem vértices em comum nas peças visíveis e a separação dos cinco grupos de pontas de cada mão.

O arquivo de distribuição usa Zstandard com nível 18. A montagem e o arquivo recomprimido devem ter conteúdo idêntico após a descompressão.

## Comparador interativo

O [gerador](comparar.py) inclui as duas fichas, os renders de cada marcador e as notas em um HTML que abre sem conexão. Passe as pastas de renders da R42, da primeira R43 e da revisão atual, nessa ordem. Gere cada série com o `verificar.py` da revisão correspondente.

```sh
python comparar.py vistas-r42 vistas-r43-inicial trabalho/vistas comparar.html
```

Use **Braços** para comparar a saída da manga, o cotovelo e o pulso na mesma escala. Em **Sobrepor**, ajuste a opacidade para inspecionar o contorno. O arrasto e o zoom são sincronizados. As setas do teclado percorrem os oito marcadores.
