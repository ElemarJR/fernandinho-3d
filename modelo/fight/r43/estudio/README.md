# Fernandinho em repouso · R43

[Abra o Estúdio 3D](https://elemarjr.github.io/fernandinho-3d/?modelo=fight#dupla) e gire a câmera. O arquivo [Livre.glb](Livre.glb) contém uma escultura com 822.507 triângulos. Todas as vistas, inclusive os dois perfis, compartilham essa malha. O arquivo usa as extensões EXT_meshopt_compression e KHR_materials_unlit.

A fonte é o [Blender aprovado](https://github.com/ElemarJR/fernandinho-3d/tree/6e95849f88721df4bed1992fec180dccb81d250c/modelo/r43). A pose frontal define o corpo, a expressão e o cabelo. A profundidade da cabeça e a nuca incorporam medidas das vistas de perfil e costas da mesma escultura. Os ajustes de mandíbula, gola, mangas e solas permanecem fixos quando a câmera gira. A luz do Cycles fica gravada nas cores dos vértices e acompanha a superfície. A luz não muda quando o observador se move.

O arquivo de estúdio é estático. O modo Arena animada usa o [modelo do jogo](../animado.glb) e o [catálogo de movimentos](../movimentos.glb). As oito imagens na galeria preservam as correções específicas de cada câmera no Blender.

## Gerar uma cópia

Use Python 3.13, bpy 5.3.1, NumPy 2.6, SciPy 1.18.1, Pillow 13 e as dependências Node do eximia-fight. Execute a partir desta pasta, com BLEND apontando para o arquivo de origem e JOGO para o diretório do eximia-fight, ambos em caminhos absolutos. Os intermediários ficam em um diretório temporário.

```sh
scripts="$PWD"
destino=$(mktemp -d)
cd "$destino"
python3 "$scripts/iluminar.py" "$BLEND" 1 Frontal
python3 "$scripts/iluminar.py" "$BLEND" 41 Perfil
python3 "$scripts/iluminar.py" "$BLEND" 61 Costas
python3 "$scripts/esculpir.py"
python3 "$scripts/mapear.py" "$BLEND"
python3 "$scripts/tratar.py" Livre.npz
python3 "$scripts/luz.py" "$BLEND"
python3 "$scripts/pente.py"
python3 "$scripts/tratar.py" Pente.npz
cp Pente.bin Livre.bin
node "$scripts/empacotar.mjs" Livre Livre.glb "$JOGO"
```

A iluminação é calculada antes da redução de polígonos. A suavização mistura amostras apenas entre vértices vizinhos da mesma superfície. Na redução, a posição, a normal e a variação de cor orientam a preservação dos detalhes.

## Arena animada

O penteado usa a mesma geometria de partida nas duas versões da R43. A textura acompanha as mechas por coordenadas UV. O script pente.py mede a silhueta do perfil, ajusta a curva da costeleta e transfere a cor das superfícies visíveis de Perfil e Costas por interpolação nos triângulos do Blender. O script luz.py isola as mechas nos quadros 1, 41 e 61 sem remover as sombras dos outros objetos. O script textura.py separa as variações finas do brilho e as distribui pelas coordenadas UV da coroa e de vinte mechas. O atlas fibra.png tem 1600 × 1600 pixels. O script animar.py inclui uma cópia no diretório da armadura.

As vistas têm pesos diferentes na região da coroa. A câmera gira em torno de uma única malha. As cores da pele e da roupa incluem luz e sombra do Cycles. O visualizador e a arena aplicam uma contribuição pequena da luz ambiente à versão animada.

Para gerar o [GLB animado](../animado.glb), continue no diretório temporário. Use o eximia-fight com suporte aos atributos UV da arena e as dependências instaladas com npm ci.

```sh
for nome in Susto Choque Repouso
do
    python3 "$scripts/iluminar.py" "$BLEND" 1 "$nome" "$nome"
    python3 "$scripts/tratar.py" "$nome.npz"
done
python3 "$JOGO/tools/extrair-r43.py" "$BLEND" base
python3 "$scripts/iluminar.py" "$BLEND" 101 Defender
python3 "$scripts/animar.py" base rig
python3 "$scripts/pegada.py" rig
node "$JOGO/tools/arena-r43.mjs" rig animado.glb
```

A armadura mantém os 54 ossos do jogo. A boca e os olhos abertos usam as chaves frontais. A simetria segue os anéis da topologia da R40. A redução considera o movimento das pálpebras, a abertura da boca e o arrepio do cabelo.

### Defender

A cena padrão contém as onze malhas ligadas ao esqueleto. A segunda cena, Defender, contém os braços da pose do quadro 101. O script pegada.py converte os vértices para os eixos do notebook. A curvatura e a sombra dos sulcos no dorso acompanham o eixo de cada falange. A separação entre anelar e mínimo é mais profunda que as outras duas. Na malha Pegada, TEXCOORD_0 guarda dois pesos de ligação aos ombros. Ambos são zero nos dedos, que acompanham as bordas do computador. A função defesa43 aplica esses pesos enquanto a tampa está fechada em Defender. Ao sair da defesa, o visualizador e a partida voltam a usar os braços articulados. Um leitor genérico de GLB mostra apenas a cena padrão se não selecionar a segunda cena.

O [notebook](../notebook.js) usa as medidas de notebook.py adaptadas à escala da mão. No site, os eixos recebem as animações do catálogo. Na partida, a tela também exibe os efeitos do jogo. A [primeira exportação da arena](../fernandinho.glb) permanece arquivada.
