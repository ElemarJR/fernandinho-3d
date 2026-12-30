# Fernandinho Fight · Revisão da cabeça R39

O estudo cobre seis vistas da [ficha](quadro.png) e três [ações do vídeo](acoes.png). A R38 ocupa a coluna do meio. A R39 está à direita. As comparações usam o mesmo recorte para as duas versões.

## Olhos e enquadramento

A [ampliação dos olhos](olhos.png) mostra a mudança de abertura das pálpebras, reflexo e sombra da íris. A R38 já tinha o diâmetro completo próximo do arco estimado na ficha. A R39 conserva a medida e ajusta a área visível do olho. O teste de margens oculta a gola e o pescoço.

## Leitura das medidas

O desvio do contorno mede em pixels a distância horizontal média entre o render e a ficha, em faixas de altura definidas em `medir.py`. O cálculo inclui os dois lados do rosto e a silhueta do cabelo. Ele é sensível a fios soltos e ignora a forma dos elementos internos.

Para as ações, `medir_acoes.py` mede a diferença absoluta média de cor em cada região na escala de 0 a 255. Um número menor indica maior proximidade de cor nessa região. O recorte de trabalho tem 420 × 420 px. O filtro suaviza o render com sigma de 2,3 px e o quadro de vídeo com sigma de 1,1 px. Uma máscara de cor reduz a influência do cenário. Ela também pode excluir pixels de dentes e reflexos. O teste de transparência procura aberturas internas a partir de quatro pixels no recorte.

A altura da cabeça no vídeo é de aproximadamente 104 px em Carregar, 159 px em Defender e 198 px em Janelas. Os mesmos fotogramas orientaram a modelagem e a calibração dos pigmentos. Ampliar o vídeo torna mais fácil comparar proporções, mas não recupera detalhes de fios ou dentes. As medidas de cor e contorno não equivalem a uma porcentagem de semelhança visual.

A [prancha de volumes](volume.png) ajuda a distinguir a escultura da pintura. A malha ainda apresenta transições duras, sobretudo em ângulos livres, entre testa e cabelo e no encontro da mandíbula com o pescoço. Os testes de câmera e malha não certificam a qualidade de uma animação contínua.


## Contorno nas seis vistas da ficha

| Pose | R38 em px | R39 em px |
|---|---:|---:|
| Sorriso | 1,42 | 1,36 |
| Repouso | 1,26 | 1,06 |
| Perfil | 1,22 | 0,98 |
| Três quartos | 1,19 | 0,93 |
| Susto | 1,74 | 1,10 |
| Choque | 3,42 | 3,50 |

## Diferença média de cor nas ações

A tabela mostra R38 → R39. As setas indicam a ordem das versões. Veja as [imagens ampliadas](acoes.png) para julgar as formas e as expressões.

| Ação | Cabelo | Orelha | Olho | Nariz | Boca |
|---|---:|---:|---:|---:|---:|
| Defender · Q315 | 35,1 → 10,8 | 20,6 → 10,6 | 27,4 → 8,1 | 20,8 → 7,4 | 31,5 → 11,7 |
| Carregar · Q589 | 30,2 → 9,2 | 30,7 → 8,0 | 35,1 → 6,4 | 18,8 → 7,0 | 27,7 → 9,2 |
| Janelas · Q216 | 12,0 → 9,1 | 13,0 → 7,9 | 8,9 → 3,6 | 16,2 → 2,3 | 19,7 → 6,2 |

O teste de transparência passou nas três ações. Ele pode deixar passar vincos, interseções e frestas abertas para o fundo.

## Revisão visual independente

As notas são estimativas de um avaliador visual independente, com comparação lado a lado. A primeira coluna de notas corresponde à prévia E da R39. A segunda corresponde à candidata O. As seis expressões foram avaliadas nos renders da etapa N, que manteve as mesmas formas na O. As três ações foram avaliadas na prévia O. A meta de 95 em todas as vistas permanece aberta.

| Pose | Prévia E | R39 | Diferença que ainda se percebe |
|---|---:|---:|---|
| Carregar | 83 | 87 | Volume da franja, ponta do nariz e encontro dos lábios |
| Defender | 82 | 89 | Mechas compactas na lateral e vinco diante da orelha |
| Janelas | 84 | 86 | Mandíbula angular e canto esquerdo do sorriso |
| Choque | 81 | 85 | Rigidez das pontas na nuca e borda dos dentes de cima |
| Repouso | 91 | 91 | Pálpebras e implantação do cabelo |
| Sorriso | 89 | 90 | Largura da arcada e cantos mais agudos |
| Três quartos | 86 | 88 | Volume das sobrancelhas e largura da orelha |
| Perfil | 84 | 87 | Base da costeleta e espessura dos incisivos |
| Susto | 87 | 88 | Volume da franja e abertura do lábio inferior |

Na [frontal](frontal.png), a cabeça isolada mede 277 × 374 px no recorte de 380 px. As margens esquerda, direita, superior e inferior são 51, 52, 2 e 4 px. A largura projetada das íris no arquivo salvo é 22,59 e 22,64 px, incluindo a parte sob a pálpebra. A base do queixo na referência é estimada pela sombra.

O material suaviza visualmente a junção diante da orelha em Defender. Em perfil pelo lado oposto, a dobra diagonal da mandíbula continua visível. A próxima revisão geométrica precisa tratar bochecha, mandíbula e raiz da orelha como uma superfície contínua e verificar o cabelo durante a rotação. A R34 continua no jogo.
