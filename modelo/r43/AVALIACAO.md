# Fernandinho Fight · Revisão da R43

## Avaliação visual independente

A nota de cada pose considera a aparência do corpo inteiro diante da ficha Fight, inclusive rosto, roupa, mãos e computador quando visível. É um julgamento visual de um segundo agente. A meta é alcançar 95 em cada linha. As medidas de largura e os testes da malha são independentes das notas.

| Quadro | Pose | Antes | Revisão | Principal diferença visível |
|---:|---|---:|---:|---|
| 1 | Frente | 94 | 94 | Os polegares ficaram mais naturais. Falta articulação nos outros dedos. |
| 21 | Três quartos | 93 | 93 | A manga assenta melhor. Ainda há uma sombra forte na axila. |
| 41 | Perfil | 93 | 94 | A mão ficou próxima da ficha, com sulcos um pouco escuros. |
| 61 | Costas | 93 | 93 | As mangas melhoraram. Falta volume na parte inferior do quadril. |
| 81 | Janelas | 93 | 93 | As mãos abertas apoiam melhor os dedos no notebook. |
| 101 | Defender | 92 | 91 | A pegada ainda é rígida e o joelho da frente está anguloso. |
| 121 | Carregar | 93 | 92 | O braço posterior melhorou. O notebook está horizontal demais. |
| 141 | Transporte | 93 | 93 | Os dedos da mão inferior ainda envolvem pouco a borda do notebook. |

[Corpo inteiro](corpo.png) · [Ações](acoes.png) · [Mão de perfil](mao.png) · [Mangas](mangas.png) · [Braços](bracos.png) · [Braços com o notebook](antebracos.png)

## Larguras do braço

A tabela traz cinco medições em pixels por vista, da manga até a mão. As colunas da direita mostram o erro médio absoluto de largura e o desvio médio do contorno externo de todo o personagem em relação à ficha. Cada par segue a ordem inicial → revisada.

| Vista | Ficha | R43 inicial | R43 revisada | Erro de largura | Desvio do contorno |
|---|---|---|---|---|---|
| Frente | 24 · 25 · 24 · 20 · 17 | 23 · 27 · 26 · 24 · 24 | 25 · 25 · 24 · 20 · 18 | 3,20 → 0,40 | 0,84 → 0,95 |
| Três quartos | 24 · 25 · 24 · 20 · 19 | 26 · 27 · 25 · 23 · 24 | 25 · 25 · 24 · 20 · 19 | 2,60 → 0,20 | 1,48 → 1,63 |
| Perfil | 25 · 25 · 25 · 22 · 21 | 26 · 27 · 26 · 25 · 24 | 26 · 25 · 24 · 22 · 21 | 2,00 → 0,40 | 1,40 → 1,40 |
| Costas | 25 · 25 · 25 · 21 · 18 | 23 · 27 · 26 · 24 · 24 | 25 · 25 · 24 · 20 · 18 | 2,80 → 0,40 | 1,03 → 1,27 |

Nas 20 seções o erro médio caiu de 2,65 para 0,35 px. Em 20 a diferença ficou em até 1 px. A largura por si só não descreve o posicionamento do braço. A tabela também mostra os casos em que o desvio do contorno externo aumentou.

O script [medir.py](medir.py) amostra cinco segmentos aproximadamente perpendiculares ao braço na escala da prancha de 1170 px. Em cada segmento conta o trecho contínuo de cor de pele que inclui o centro. A luz e a bainha podem alterar a medida. A análise exclui as ações porque os dois braços se sobrepõem ou tocam outros elementos. O contorno considera as duas extremidades de 332 linhas horizontais, sem medir detalhes internos.

## Verificações do Blender

O [verificador](verificar.py) reabriu o arquivo distribuído e validou os oito marcadores. As verificações cobrem as malhas dos braços e das calças, as duas bainhas de repouso, as chaves de forma das mãos, os grupos das cinco pontas, as câmeras e a orientação da tela. O teste de auto-interseção compara faces sem vértices em comum na mesma peça. Não garante continuidade entre peças distintas, uma pegada correta no notebook nem a interpolação entre os marcadores.
