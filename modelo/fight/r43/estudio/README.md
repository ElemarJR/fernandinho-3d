# Fernandinho em repouso · R43

[Abra o Estúdio 3D](https://elemarjr.github.io/fernandinho-3d/?modelo=fight#dupla) e gire a câmera. O arquivo [Livre.glb](Livre.glb) contém uma escultura com 822.398 triângulos. Todas as vistas, inclusive os dois perfis, compartilham essa malha. O arquivo usa as extensões EXT_meshopt_compression e KHR_materials_unlit.

A fonte é o [Blender aprovado](https://github.com/ElemarJR/fernandinho-3d/tree/6e95849f88721df4bed1992fec180dccb81d250c/modelo/r43). A pose frontal define o corpo, a expressão e o cabelo. A profundidade da cabeça e a nuca incorporam medidas das vistas de perfil e costas da mesma escultura. Os ajustes de mandíbula, gola, mangas e solas permanecem fixos quando a câmera gira. A luz do Cycles fica gravada nas cores dos vértices e acompanha a superfície. A luz não muda quando o observador se move.

O arquivo de estúdio é estático. O modo Arena animada usa o [modelo do jogo](../fernandinho.glb) e o [catálogo de movimentos](../movimentos.glb). As oito imagens na galeria preservam as correções específicas de cada câmera no Blender.

## Gerar uma cópia

Use Python 3.13, bpy 5.3.1, NumPy 2.6, SciPy 1.18.1 e as dependências Node do eximia-fight. Execute a partir desta pasta, com BLEND apontando para o arquivo de origem e JOGO para o diretório do eximia-fight, ambos em caminhos absolutos. Os intermediários ficam em um diretório temporário.

```sh
scripts="$PWD"
destino=$(mktemp -d)
cd "$destino"
python3 "$scripts/iluminar.py" "$BLEND" 1 Frontal
python3 "$scripts/iluminar.py" "$BLEND" 41 Perfil
python3 "$scripts/iluminar.py" "$BLEND" 61 Costas
python3 "$scripts/esculpir.py"
python3 "$scripts/tratar.py" Livre.npz
node "$scripts/empacotar.mjs" Livre Livre.glb "$JOGO"
```

A iluminação é calculada antes da redução de polígonos. A suavização mistura amostras apenas entre vértices vizinhos da mesma superfície. Na redução, a posição, a normal e a variação de cor orientam a preservação dos detalhes.
