[![Fernandinho Original acena ao lado do Fight com o notebook debaixo do braço](docs/home.jpg)](https://elemarjr.github.io/fernandinho-3d/)

# Fernandinho em 3D

**Saiu de um desenho. Hoje anda, fala e luta.**

O Fernandinho nasceu como uma [ficha de personagem](modelo/ficha.png), com frente, perfil e costas. A partir dessa imagem, o Claude criou um modelo 3D com esqueleto, expressões e 20 animações, 16 delas de luta.

**[Conhecer o Fernandinho ↗](https://elemarjr.github.io/fernandinho-3d/)** · [Mexer com ele](https://elemarjr.github.io/fernandinho-3d/#mexa)

Ele é o adversário do [Elemarzinho](https://elemarjr.github.io/elemarzinho-3d/) no [eximia FIGHT](https://elemarjr.github.io/eximia-fight/).

## Duas versões

A versão deste branch está em revisão na [issue #15](https://github.com/ElemarJR/fernandinho-3d/issues/15). A [página pública](https://elemarjr.github.io/fernandinho-3d/) acompanha a versão em main. A página deste branch reúne a escultura da R50, a animação da Arena e os arquivos dos dois modelos. O [laboratório](laboratorio.html) preserva os controles avançados. Os atalhos antigos para as fichas, as poses e o laboratório continuam disponíveis.

Na [comparação interativa](https://elemarjr.github.io/fernandinho-3d/#dupla), escolha Original, Lado a lado ou Fight R50. Arraste para girar. Use os botões de zoom ou Ctrl com a roda do mouse. Em tela cheia também é possível usar a pinça. O botão direito ou dois dedos deslocam a câmera. Use as setas, +, − e Home com o quadro em foco.

O [Estúdio 3D](modelo/fight/r50/) abre uma escultura em repouso, feita da mesma malha da Arena R50. Em [Arena animada](https://elemarjr.github.io/fernandinho-3d/?fonte=arena#dupla) e no laboratório Fight, as expressões usam a malha articulada da R50. A [pose Transporte](https://elemarjr.github.io/fernandinho-3d/?modelo=fight&fonte=arena&movimento=Transporte#dupla) é calculada pelo visualizador. Os 20 movimentos do catálogo Fight vêm de [um GLB separado sem malhas](modelo/fight/r43/movimentos.glb). Para regenerá-lo com o eximia-fight ao lado e suas dependências instaladas, execute `node modelo/fight/r43/movimentos.mjs`.

- **Original** segue a ficha inicial. Os caminhos dos arquivos originais continuam disponíveis.
- **[Fight](modelo/fight/)** adapta o personagem às proporções do vídeo. O [GLB da arena R50](modelo/fight/r50/animado.glb) parte do modelo Original, deformado até a ficha, e recebe as poses do jogo em tempo real. Confira [20 vistas e poses](modelo/fight/r50/poses.jpg). Para a R34 animada, veja a [ficha de estudo](modelo/fight/ficha.png), as [poses no jogo](modelo/fight/bancada.jpg) e os arquivos de [jogo](modelo/fight/fernandinho_jogo.glb), [alta resolução](modelo/fight/fernandinho_alta.glb) e [Blender](modelo/fight/fernandinho.blend).

A [galeria Fight](https://elemarjr.github.io/fernandinho-3d/#fight) reúne oito poses da R43 no Blender. O [estudo com as malhas, scripts e comparativos](https://github.com/ElemarJR/fernandinho-3d/tree/fight-blender/modelo/r43) fica na branch `fight-blender`. O GLB da arena contém 54 ossos e expressões faciais, sem clipes de animação. A propriedade `blendSha256` nos metadados da cena identifica o [Blender de origem](https://github.com/ElemarJR/fernandinho-3d/tree/6e95849f88721df4bed1992fec180dccb81d250c/modelo/r43).

## Revisão frontal da Fight

Confira a [expressão neutra](https://elemarjr.github.io/fernandinho-3d/?modelo=fight&fonte=arena&vista=rosto&expressao=neutra#dupla), o [sorriso com a cabeça inclinada](https://elemarjr.github.io/fernandinho-3d/?modelo=fight&fonte=arena&vista=rosto&expressao=sorriso#dupla) e os [comparativos da revisão](modelo/fight/r50/README.md). A atualização do jogo é independente da publicação do personagem.

## O modelo Original

| Arquivo | Para que serve | Tamanho |
| --- | --- | --- |
| [`fernandinho_leve.glb`](modelo/fernandinho_leve.glb) | O que a página carrega. Malha e texturas compactadas | 3,8 MB |
| [`fernandinho_jogo.glb`](modelo/fernandinho_jogo.glb) | Jogos e outros programas. 245 mil triângulos, sem compactação | 26 MB |
| [`fernandinho_alta.glb`](modelo/fernandinho_alta.glb) | Vídeo e imagem. 376 mil triângulos e texturas maiores | 31 MB |
| [`fernandinho.blend`](modelo/fernandinho.blend) | Abrir e editar no Blender | 24 MB |
| [`v_*.webp`](modelo/) | A pintura de cada vista, usada só pela página | 1,4 MB |
| [`laptop.glb`](modelo/laptop.glb) | O laptop da luta, com teclado e tampa que abre e fecha. Vai como filho do osso `mixamorig:LeftHand` e tem as próprias animações, com os mesmos nomes | 162 KB |

- **Esqueleto:** 54 ossos, com os nomes usados pelo Mixamo. Inclui todos os dedos e os olhos.
- **Animações do dia a dia:** `Parado`, `Acenar`, `Andar` e `Falar`.
- **Animações de luta:** `Guarda`, `Avancar`, `Recuar`, `Saltar`, `Defender`, `Tampada`, `Empurrar`, `Bicuda`, `Enviar`, `Janelas`, `Raio`, `Carregar`, `Atordoado`, `Cair`, `Joinha` e `Vencer`. O rosto acompanha cada golpe. Todas ficam no lugar: quem desloca o personagem é o jogo. As que não são ciclo começam e terminam na `Guarda`.
- **Rosto:** controles com os nomes usados pelo ARKit, como `jawOpen`, `mouthSmileLeft` e `eyeBlinkRight`.

Ainda não foi testado com animações do Mixamo nem com captura de rosto pelo iPhone.

## Por dentro

A cabeça parte do [ICT-FaceKit](https://github.com/USC-ICT/ICT-FaceKit) e as mãos partem do [MakeHuman](https://github.com/makehumancommunity/makehuman), duas bases anatômicas abertas, ajustadas às medidas da ficha. Cabelo, roupa e tênis foram modelados para este projeto. As cores do desenho são projetadas na malha.

| Pasta | O que tem |
| --- | --- |
| [`index.html`](index.html) e [`assets/`](assets/) | A página. O 3D fica em [`boneco.js`](assets/js/boneco.js) |
| [`modelo/`](modelo/) | A ficha e os arquivos do personagem |
| [`modelo/montagem/`](modelo/montagem/) | O código em Python que junta malhas, texturas, esqueleto e animações |

Para montar o `fernandinho_jogo.glb` de novo, use Python 3.13 e um compilador C.

```sh
pip install bpy==5.3.1 numpy scipy scikit-image opencv-python-headless
cd modelo/montagem
python3 montar.py
```

Use `python3 montar.py hi` para gerar a versão em alta e o arquivo do Blender.

### A pintura de cada vista

O modelo tem uma pintura só, costurada a partir das três vistas da ficha. Ela vale em qualquer ângulo e em qualquer programa.

Na página há mais um passo. Quando a câmera está de frente, de lado ou de costas, o [`boneco.js`](assets/js/boneco.js) troca essa pintura pela da própria ficha, guardada nos arquivos `v_*.webp`. Ao girar, uma passa para a outra aos poucos. Quem abre o `.glb` em outro programa vê a pintura costurada.

### Os movimentos de luta

Eles nascem no [eximia FIGHT](https://github.com/ElemarJR/eximia-fight), onde cada golpe tem seu tempo e cada passo tem peso: o pé fica cravado no chão, a bacia oscila e o corpo absorve a queda. A caminhada do dia a dia também vem de lá. A versão Original mantém a gravação histórica em [`luta.json`](modelo/montagem/luta.json), e o [`luta.py`](modelo/montagem/luta.py) põe nos arquivos do personagem, sem tocar em malha nem textura.

```sh
cd modelo/montagem
python3 luta.py ../fernandinho_jogo.glb ../fernandinho_alta.glb ../fernandinho.blend
```

### A versão leve

Ela sai do `fernandinho_jogo.glb` com o [`leve.mjs`](modelo/montagem/leve.mjs), em Node. Para abri-la em three.js, use o `MeshoptDecoder`.

A pasta traz as malhas e as texturas já prontas. As etapas de escultura e pintura, que vieram antes, não estão aqui.

## Abrir a página no seu computador

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Depois acesse [localhost na porta 8000](http://127.0.0.1:8000/).

## O que falta

A página mostra a ficha e a [lista do que ainda não bate com ela](https://elemarjr.github.io/fernandinho-3d/#problemas).

- [ ] Afinar as orelhas vistas de costas e arredondar o lóbulo
- [ ] Dar dobra e volume à pálpebra fechada
- [ ] Dar mais volume à bochecha no ângulo de três quartos
- [ ] Arredondar a boca no “ô” e na surpresa
- [ ] Acertar a barra da calça e a camisa quando ele se senta
- [ ] Reduzir o arquivo do jogo
- [x] Criar os movimentos de luta
- [x] Levar o modelo para o eximia FIGHT

[Recursos e licenças](licencas/README.md)

## Sobre o projeto

Um experimento de [Elemar Jr](https://elemarjr.com/), feito com o Claude. Para levar IA à engenharia de software da sua empresa, [conheça a eximia.co](https://eximia.co/).

## Clonar e abrir os modelos

Instale o [Git LFS](https://git-lfs.com/) e execute uma vez por computador:

```sh
git lfs install
git clone https://github.com/ElemarJR/fernandinho-3d.git
cd fernandinho-3d
git lfs fsck
```

O Git LFS baixa os arquivos `.blend`, `.glb` e `.npz` da versão aberta. Para baixar só o código e as imagens, use `GIT_LFS_SKIP_SMUDGE=1 git clone --depth 1 https://github.com/ElemarJR/fernandinho-3d.git`. Dentro do clone, execute `git lfs pull` antes de abrir os modelos ou testar o site.

O histórico foi migrado para o LFS. Se você tem um clone anterior, preserve seu trabalho local e faça um clone novo em outra pasta. Evite mesclar o histórico antigo de volta à main.
