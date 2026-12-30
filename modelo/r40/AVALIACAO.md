# Fernandinho Fight · Revisão da cabeça R40

São seis vistas da [ficha](quadro.png) e três [ações do vídeo](acoes.png). Nas comparações com a referência, a R39 ocupa a coluna do meio e a R40 está à direita. A [prancha de giro](giro.png) conserva o sorriso do quadro 21 ao girar a câmera. As quatro vistas adicionais conferem a superfície longe das câmeras de calibração.

O teste da [frontal](frontal.png) oculta a gola e o pescoço. A [ampliação dos olhos](olhos.png) permite comparar a abertura e a direção do olhar.

## Leitura das medidas

O desvio do contorno mede em pixels a distância horizontal média entre o render e a ficha, em faixas de altura definidas em `medir.py`. O cálculo inclui os dois lados do rosto e a silhueta do cabelo. Ele é sensível a fios soltos e ignora a forma dos elementos internos.

Para as ações, `medir_acoes.py` mede a diferença absoluta média de cor em cada região na escala de 0 a 255. Um número menor indica maior proximidade de cor nessa região. O recorte de trabalho tem 420 × 420 px. O filtro suaviza o render com sigma de 2,3 px e o quadro de vídeo com sigma de 1,1 px. Uma máscara de cor reduz a influência do cenário. Ela também pode excluir pixels de dentes e reflexos. O teste de transparência procura aberturas internas a partir de quatro pixels no recorte.

A altura da cabeça no vídeo é de aproximadamente 104 px em Carregar, 159 px em Defender e 198 px em Janelas. Os mesmos fotogramas orientaram a modelagem e a calibração dos pigmentos. Ampliar o vídeo torna mais fácil comparar proporções, mas não recupera detalhes de fios ou dentes. As medidas de cor e contorno não equivalem a uma porcentagem de semelhança visual.

A [prancha de volumes](volume.png) ajuda a distinguir a escultura da pintura. A malha ainda apresenta transições duras, sobretudo em ângulos livres, entre testa e cabelo e no encontro da mandíbula com o pescoço. Os testes de câmera e malha não certificam a qualidade de uma animação contínua.

## Contorno nas seis vistas da ficha

| Pose | R39 em px | R40 em px |
|---|---:|---:|
| Sorriso | 1,36 | 1,23 |
| Repouso | 1,06 | 0,93 |
| Perfil | 0,98 | 0,70 |
| Três quartos | 0,93 | 0,78 |
| Susto | 1,10 | 0,79 |
| Choque | 3,50 | 2,96 |

## Diferença média de cor nas ações

A tabela mostra R39 → R40. As setas indicam a ordem das versões. Veja as [imagens ampliadas](acoes.png) para julgar as formas e as expressões.

| Ação | Cabelo | Orelha | Olho | Nariz | Boca |
|---|---:|---:|---:|---:|---:|
| Defender · Q315 | 10,8 → 5,3 | 10,6 → 6,4 | 8,1 → 6,1 | 7,4 → 5,5 | 11,7 → 7,9 |
| Carregar · Q589 | 9,2 → 3,6 | 8,0 → 5,6 | 6,4 → 4,6 | 7,0 → 4,0 | 9,2 → 5,0 |
| Janelas · Q216 | 9,1 → 6,5 | 7,9 → 8,7 | 3,6 → 3,1 | 2,3 → 1,6 | 6,2 → 4,9 |

O teste de transparência passou nas três ações. Ele pode deixar passar vincos, interseções e frestas abertas para o fundo.

## Conferência estrutural

A cena reaberta tem 1.120.713 polígonos no total. A pele da cabeça tem 211.513 vértices, 11 chaves de forma contando a base e nove camadas de cor. O verificador confirmou um componente conectado e três contornos abertos, com 242, 242 e 520 arestas para os olhos e a boca. O [giro](giro.png) permite inspecionar a região abaixo das orelhas de ambos os lados.

Com o pescoço e a gola ocultos, a frontal apresentou margens de 51 px à esquerda, 52 px à direita, 2 px no topo e 4 px na base. Os diâmetros projetados das íris foram de 22,59 × 22,49 px e 22,64 × 22,50 px.

A R40 reduziu o desvio médio da silhueta nas seis vistas. A diferença média de cor diminuiu em 14 das 15 regiões das ações. A exceção foi a orelha em Janelas, com aumento de 7,9 para 8,7. Na revisão local dessa orelha, a comparação dos pixels RGBA das outras oito poses antes e depois da correção não detectou alterações.

## Avaliação visual independente

Um segundo agente avaliou as imagens renderizadas em Cycles a 896 × 896 após reabrir a cena. As notas são julgamentos visuais, sujeitos à variação entre revisões. As comparações usam a ficha e os quadros do vídeo nas mesmas poses de calibração. A meta é 95 pontos em cada vista.

| Pose | Nota em 100 | Diferenças visíveis |
|---|---:|---|
| Repouso | 90 | Pequenas sombras recortadas sob as orelhas |
| Sorriso | 91 | Cantos estreitos e dentes muito regulares |
| Três quartos | 90 | Irregularidade sob o queixo |
| Perfil | 92 | Pontas da costeleta e pouco volume entre as mechas laterais |
| Susto | 90 | Reflexo amarelado no contorno da orelha e no pescoço |
| Choque | 87 | Rigidez das mechas e marca próxima ao lóbulo |
| Janelas | 88 | Orelha rosada, assimetria das íris e canto esquerdo da boca escuro |
| Defender | 90 | Separação dos dentes e contorno da costeleta marcados |
| Carregar | 89 | Altura da sobrancelha, dobra do lábio e volume da franja |

A média foi 89,7 em 100. Nenhuma das nove vistas alcançou a meta. O giro preservou a continuidade das bochechas e da mandíbula. A conferência com material fosco mostrou que o desenho interno da orelha ainda depende em parte da pintura. A avaliação cobre somente a cabeça. O corpo, a animação entre poses e o desempenho na arena continuam fora desta revisão.
