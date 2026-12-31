# Fernandinho Fight · R42

Abra [fernandinho-r42.blend](fernandinho-r42.blend) no Blender 5.3.1. Selecione um marcador na linha do tempo e pressione F12 para renderizar com o Cycles. O quadro 141 mostra o transporte do computador.

| Quadro | Vista | O que conferir |
|---:|---|---|
| 1 | Frente | Curva do sorriso, polegar e manga |
| 21 | Três quartos | Sobrancelhas, queixo, punho e indicador |
| 41 | Perfil | Dentes, costeleta e espaço entre as falanges |
| 61 | Costas | Nuca, gola e barra da calça |
| 81 | Janelas | Palmas sobre a tampa e abertura dos dedos |
| 101 | Defender | Duas mãos envolvendo a diagonal |
| 121 | Carregar | Tela interna, polegares e apoio da base |
| 141 | Transporte | Uma mão na tampa e outra em volta da borda inferior |

## Comparações

As pranchas colocam a ficha Fight, a R41 e a R42 na mesma escala. As câmeras da ficha foram aproximadas por projeções ortográficas. As vistas adicionais mostram a geometria de outras direções.

- [Mãos em repouso](dedos.png) e [pegadas nas ações](maos.png)
- [Inspeção das mãos com outras câmeras](angulos.png)
- [Corpo inteiro](corpo.png), [expressões](foco.png) e [dobra da calça](barra.png)
- [Quatro ações](acoes.png) e [avaliação independente](AVALIACAO.md)

## Edição

A coleção **11 · Pegadas** contém cinco pares de braços. Use **Repouso** para as quatro primeiras vistas e **Apoio** para Transporte. Cada malha vai do braço às pontas dos dedos. No modo de edição, os grupos **Ponta · Polegar**, **Indicador**, **Médio**, **Anelar** e **Mínimo** permitem selecionar as polpas separadamente. Os grupos de seleção não controlam a animação. Braço, antebraço e mão seguem o esqueleto. As falanges têm postura fixa em cada par.

Os raios e as posições das falanges ficam em `maos.py`. O módulo `punhos.py` reconstrói as superfícies, separa as falanges, desconta o volume aproximado da base do computador e transfere pesos para o esqueleto. As medidas de contato usam uma caixa local. Pequenas interpenetrações ainda são possíveis nos cantos chanfrados.

O objeto **Encaixe R40** acompanha o osso `mixamorig:Head`. O controle **Expressões** e os deformadores por pose continuam editáveis. A tela e o indicador luminoso estão na face interna da tampa. As mangas das ações e a dobra da calça em repouso são malhas articuladas.

Esta é uma revisão para comparar poses. Os 20 clipes anteriores permanecem silenciados no NLA. A troca de malhas e a interpolação entre marcadores ainda precisam de trabalho para uso em jogo. A cena não substitui a R34, a R40 ou a R41.

## Reprodução local

A montagem usa a cabeça de `../r40`, o corpo e as fichas de `../fight` e as grades de calibração da R41 incluídas nesta pasta. Os arquivos de entrada são lidos sem alteração. Em Python 3.13 com as dependências de [requirements.txt](requirements.txt), execute nesta pasta.

```sh
python montar.py trabalho salvar
SIZE=1080 SPP=20 python verificar.py trabalho/fernandinho-r42.blend trabalho/vistas
python angulos.py trabalho/fernandinho-r42.blend trabalho/vistas
python medir.py trabalho/vistas
```

Sem o diretório de saída, `verificar.py` apenas reabre e valida a cena. Ele verifica os oito marcadores, a orientação da tela, os 54 ossos, os clipes, a hierarquia da cabeça, a visibilidade das peças e a integridade das malhas. Cada braço deve formar uma superfície fechada conexa com característica de Euler 2. Os cinco grupos de pontas de cada mão devem ser conexos e disjuntos, sem arestas diretas entre grupos. Essas verificações não medem semelhança visual.

Para distribuição, o arquivo foi recomprimido com Zstandard e verificado depois da descompressão.

```sh
zstd -dc trabalho/fernandinho-r42.blend | zstd -T3 -16 -o trabalho/compacto.blend
python verificar.py trabalho/compacto.blend
```
