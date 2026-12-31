"""Gera o quadro interativo offline com três séries de renders e as fichas."""

import base64
import json
import sys
from pathlib import Path

from calibrar import recortes

raiz = Path(__file__).resolve().parent


def imagem(caminho):
    dados = caminho.read_bytes()
    tipo = "webp" if dados[:4] == b"RIFF" else "png"
    return "data:image/" + tipo + ";base64," + base64.b64encode(dados).decode("ascii")


def gerar(anterior, inicial, atual, destino):
    nomes = ["Frente", "Três quartos", "Perfil", "Costas", "Janelas", "Defender", "Carregar", "Transporte"]
    fichas = [imagem(raiz.parent / "fight" / n) for n in ("ficha.png", "poses.png")]
    vistas = []
    for nome, (n, (x, y)) in zip(nomes, recortes.items(), strict=True):
        series = [[imagem(d / (n + ".png")), 390, 195, 195] for d in (atual, anterior, inicial)]
        vistas.append([nome, [int(y != 195), 1170, x, y], *series])
    modelo = (raiz / "comparar.html.in").read_text(encoding="utf-8")
    notas = json.loads((raiz / "notas.json").read_text(encoding="utf-8"))
    assert len(notas) == len(vistas)
    dados = {
        "GIRO": imagem(raiz / "giro.png"),
        "ANGULOS": imagem(raiz / "angulos.png"),
        "SHEETS": json.dumps(fichas),
        "VIEWS": json.dumps(vistas),
        "NOTES": json.dumps(notas),
    }
    for chave, conteudo in dados.items():
        assert modelo.count(chave) == 1, chave
        modelo = modelo.replace(chave, conteudo)
    destino.write_text(modelo, encoding="utf-8")


if __name__ == "__main__":
    if len(sys.argv) != 5:
        sys.exit("python comparar.py pasta-R42 pasta-R43-inicial pasta-R43-atual saida.html")
    gerar(*(Path(a) for a in sys.argv[1:]))
