# Conferência visual · Fernandinho Fight R41

O avaliador independente comparou cada pose à ficha. As notas são julgamentos visuais de 0 a 100. As referências também orientaram os ajustes, portanto esta comparação mede a reprodução das vistas conhecidas. A meta de 95 por pose permanece aberta.

| Vista | H | K | R | T | V | X | Y | AB | Diferença mais visível em AB |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| Frente | 85 | 87 | 86 | 89 | 89 | 89 | 89 | 89 | Sorriso fino e vinco no cotovelo |
| Três quartos | 83 | 84 | 84 | 87 | 88 | 88 | 89 | 89 | Mandíbula angulosa e volume da franja |
| Perfil | 83 | 84 | 80 | 86 | 87 | 87 | 87 | 87 | Exposição dos dentes de trás e costeleta reta |
| Costas | 79 | 81 | 85 | 86 | 85 | 88 | 88 | 88 | Nuca assimétrica e gola irregular |
| Janelas | 81 | 83 | 80 | 80 | 81 | 82 | 82 | 84 | Ponta sob a manga e sulco no punho |
| Defender | 78 | 72 | 81 | 83 | 86 | 86 | 86 | 86 | Pegada achatada e barra deformada |
| Carregar | 70 | 65 | 77 | 73 | 81 | 83 | 84 | 86 | Detalhe da mão próxima e ponta do queixo |
| Transporte | 68 | 81 | 79 | 79 | 84 | 83 | 85 | 85 | Dedos pouco separados e espessura dos antebraços |

A rubrica reserva 30 pontos às proporções, 20 ao encaixe da cabeça, 20 à roupa e aos tênis, 15 à identidade e ao cabelo e 15 às extremidades. O mesmo avaliador acompanhou as revisões e conhecia o histórico. A coluna AB corresponde aos renders em 1050 × 1050 do arquivo entregue, reaberto depois da compactação.

[Comparação de corpo inteiro](corpo.png) · [Ações](acoes.png) · [Três quartos, perfil e costas](foco.png) · [Apoios das mãos](maos.png)

Na prancha de cabeça, O é a versão anterior ao redesenho da nuca e AB é a versão atual. Nas pranchas de corpo, a coluna intermediária mostra capturas da R34 ajustadas pela altura. Não há captura equivalente de Transporte. A prancha de mãos mostra a ficha à esquerda e AB à direita.

## Medição da silhueta

O script `medir.py` mede o contorno externo esquerdo e direito nas linhas 22 a 353 dos recortes de 390 × 390, com a ficha em largura de 1170 px. A cor separa a referência do fundo e o canal alfa separa o render. A região junto à sombra dos solados fica de fora. Os números não medem a expressão, o contorno interno das pernas ou a qualidade dos dedos.

| Vista | Erro médio K | Erro médio AB | Percentil 90 em AB |
|---|---:|---:|---:|
| Frente | 1,63 px | 0,85 px | 2 px |
| Três quartos | 2,71 px | 1,19 px | 2 px |
| Perfil | 2,37 px | 1,34 px | 3 px |
| Costas | 2,21 px | 1,09 px | 2 px |

Os recortes das ações incluem partes prateadas do notebook com cores próximas ao fundo. Para essas poses, a avaliação considera diretamente as imagens e os pontos de contato.
