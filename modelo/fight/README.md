# Variante Fight

A versão atual do site é a [R49](r49/README.md). Abaixo estão a documentação da primeira montagem e os arquivos de referência.

## Montagem inicial

O [vídeo do jogo](https://elemarjr.github.io/eximia-fight/assets/video/referencia.mp4) orienta as proporções. As pranchas de estúdio são reconstruções de apoio. Veja o modelo real na [bancada](bancada.jpg).

O corpo parte da versão Original e mantém seu esqueleto. A cabeça, as orelhas e o cabelo são construídos no [gerador de retrato](../montagem/retrato.mjs). A geometria do rosto reúne pálpebras, íris, sobrancelhas, bochechas, lábios e dentes. As cores por vértice e a oclusão fazem parte do modelo. O cabelo combina uma superfície contínua, mechas e uma textura orientada pelos fios.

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

## Conferência da revisão R34

A [R33](https://github.com/ElemarJR/fernandinho-3d/tree/85c81d1/modelo/fight) continua no histórico. Original e Fight podem ser comparadas lado a lado na mesma página.

O [gerador de pigmentos](../montagem/pigmento.mjs) usa regiões das fichas de [expressões](expressoes.png) e de [corpo](ficha.png) para criar texturas UV. As coordenadas de amostragem correspondem a essas pranchas. Ao substituir uma delas, confira o recorte dos olhos, da pele, das orelhas e do cabelo. A malha da cabeça tem 26 controles faciais. A do cabelo tem um controle independente chamado `arrepio`. A opção Choque do visualizador aciona esse controle. Na arena, ele acompanha o dano e o nocaute.

Nesta revisão, a curva da franja e as mechas do choque seguem trajetórias em 3D. As pálpebras acompanham a superfície dos olhos, e a arcada compartilha as bordas da abertura dos lábios. A largura do sorriso e a profundidade dos dentes variam ao longo da curva da boca.

### Comparação com as fichas

[Detalhes da franja, dos olhos e do sorriso na ficha, na R33 e na R34](detalhes.png)

[Seis vistas do rosto](conferencia-expressoes.png) · [Quatro vistas do corpo](conferencia-ficha.png) · [Três poses de combate](conferencia-poses.png)

Cada linha compara um recorte da ficha com uma captura do GLB de jogo. A escala é uniforme pela altura da cabeça nos retratos e pela altura do corpo nas demais vistas. Os ângulos da câmera ortográfica são aproximados. Na prancha de combate, a elevação é de 8° em Janelas e 5° em Carregar. Sorriso, surpresa, expressão neutra e choque usam as opções do visualizador.

Para conferir o sorriso, normalize a altura da cabeça para 378 px, do topo do cabelo ao queixo. Estas são leituras aproximadas das imagens em projeção ortográfica. A distância entre as pupilas muda nas outras expressões.

| Medida no sorriso | Ficha | R34 |
|---|---:|---:|
| Distância entre pupilas de frente | 103 px | 102 px |
| Ponta do nariz à nuca de perfil | 367 px | 369 px |
| Largura visível do olho de perfil | 36 px | 38 px |

### Comparação com o vídeo

[Rostos](comparacao.png) · [Poses](comparacao-poses.png) · [Malha reduzida](comparacao-jogo.png) · [Vistas do modelo](rosto.png)

As duas primeiras pranchas mostram o vídeo, a R33 e a R34. Em Defender e Carregar, o olhar do modelo fica mais alto que no vídeo. A terceira compara o GLB de jogo com a malha reduzida no mesmo enquadramento e iluminação. A arena tem luz e câmera próprias. Ainda há diferenças na curva da franja, no sorriso, nas pálpebras e no volume do cabelo em choque.

| Quadro | Clipe | Instante relativo | Azimute e elevação em radianos | Pontos de comparação |
|---|---|---:|---|---|
| 216 | Janelas | 37% | 0,13 e 0,065 | Olhar, franja, sorriso e apoio das mãos |
| 315 | Defender | 23% | 1,31 e 0 | Maxilar, nuca, pegada e apoio do pé |
| 589 | Carregar | 18% | 1,49 e 0,015 | Inclinação da cabeça, orelha, tela e cotovelos |

Para regravar a partir do repositório eximia-fight, execute `python3 tools/gravar-movimentos.py fernandinho ../fernandinho-3d/modelo/fight` com os dois repositórios lado a lado. Depois refaça a geração da variante Fight. O clipe Carregar mantém o deslocamento dos ossos dos braços e da perna de apoio mesmo quando esse deslocamento é constante no ciclo. O jogo usa o sistema de poses em tempo real e o modelo reduzido. A câmera da arena e a reação ao oponente podem alterar o enquadramento.
