# Fernandinho Fight · R41

[Arquivo Blender](fernandinho-r41.blend) · [Vistas em pé](corpo.png) · [Ações](acoes.png) · [Nuca e expressão](foco.png) · [Mãos](maos.png) · [Avaliação](AVALIACAO.md)

A R41 é um estudo de corpo inteiro com oito poses. Ela reúne a cabeça da [R40](../r40/) e o esqueleto de 54 ossos da [R34](../fight/). Os arquivos de origem permanecem separados e o jogo continua usando a R34.

## Conferência visual

Abra o arquivo no Blender 5.3.1. Selecione o quadro na linha do tempo e use F12. Cada marcador seleciona sua câmera ortográfica. A vista sólida serve à inspeção da malha. Para avaliar cores, reflexos, sombras e expressão, use o Cycles.

| Quadro | Vista | Conferir |
|---:|---|---|
| 1 | Frente | Proporção da cabeça, camisa e abertura dos pés |
| 21 | Três quartos | Sobrancelhas, sorriso, queixo e sombra sob a mandíbula |
| 41 | Perfil | Costeleta, transição da orelha para a nuca e gola |
| 61 | Costas | Direção das mechas e pele entre o cabelo e a gola |
| 81 | Janelas | Mangas, flexão dos braços e palmas sobre a tampa |
| 101 | Defender | Pegada na diagonal, quadril e joelho flexionado |
| 121 | Carregar | Direção do olhar, distância da tela e apoio inferior |
| 141 | Transporte | Antebraço sobre a tampa e mão na borda inferior |

## Como foi construído

O objeto **Encaixe R40** segue o osso `mixamorig:Head`. O controle **Expressões** conserva as chaves faciais. A cena troca a gola e o pescoço provisórios da R40 pela polo do corpo Fight e uma transição cervical com pesos nos ossos Spine2, Neck e Head. O arquivo também inclui uma chave de forma para a nuca e um volume na base do crânio.

Os módulos `gestos.py`, `contornos.py` e `solados.py` definem os pontos de articulação, o caimento e os apoios. Nas quatro ações, as mangas, a calça e os braços usam volumes corretivos específicos. Em `maos.py` e `punhos.py`, a palma e os dedos são modelados para a pegada, unidos ao braço por remalhagem e vinculados ao braço, antebraço e mão. Cada ação possui um par de braços. A posição dos dedos é fixa em cada pegada. Os clipes da R34 permanecem silenciados no NLA.

As cores e as proporções usam as [vistas de referência](../fight/ficha.png) e a [prancha de ações](../fight/poses.png). O modelo tem ajustes específicos por pose. As grades de deslocamento foram calculadas com fluxo óptico entre prévias e ficha e aplicadas em deformadores volumétricos. A pintura de vértices inclui amostras do cabelo da ficha e correções de iluminação por expressão. As sombras de contato são elipses graduadas de estúdio. O notebook tem dobradiça, teclado e indicador de atividade também na face externa em Carregar. Sua escala e a altura da tela variam conforme a pose.

**Limites de uso.** A R41 serve à revisão dos oito quadros marcados. Câmeras intermediárias, transições, movimentos livres dos dedos e colisões com o notebook ainda precisam de trabalho. Para o jogo, é preciso consolidar as malhas de ação, transferir as deformações para um modelo leve com topologia estável, assar os materiais e testar os clipes na arena. O estudo não substitui o GLB.

## Reprodução

Com Python 3.13 e as pastas irmãs `fight` e `r40` disponíveis, execute nesta pasta. O arquivo Blender entregue abre sozinho.

```sh
python -m pip install -r requirements.txt
SIZE=1050 SPP=18 python montar.py trabalho salvar
python verificar.py trabalho/fernandinho-r41.blend trabalho/vistas
python medir.py trabalho/vistas
```

A verificação reabre o arquivo, confere malhas, imagens empacotadas, esqueleto, clipes silenciados, conexão da cabeça, continuidade das oito malhas de braço e mão, visibilidade das peças e marcadores. Sem o segundo argumento o verificador omite os renders.

O arquivo versionado usa recompressão Zstandard sem perda. Para reproduzir a compactação execute em um diretório de trabalho separado.

```sh
zstd -dc trabalho/fernandinho-r41.blend | zstd -T3 -15 -o trabalho/compacto.blend
python verificar.py trabalho/compacto.blend
```

As grades incluídas são insumos da montagem. A sequência de calibração usa as prévias I, K, L, N, Q e R para `corpo.npz`, `detalhe.npz`, `volume.npz`, `gestual.npz`, `linhas.npz` e `refino.npz` respectivamente. A grade `luz.npz` vem de `calibrar.luz` na prévia Q. Gerar novas grades com os renders atuais altera a calibração.
