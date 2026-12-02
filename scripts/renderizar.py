#!/usr/bin/env python3
"""Renderiza páginas do material em PNG, para ler os slides que são só imagem.

Uso: renderizar.py <pdf> <destino> <faixa>
  pdf      stem (ex.: TNP_Prematuro) ou nome do arquivo em material/, ou caminho de um PDF
  destino  pasta onde os PNGs são gravados (criada se não existir)
  faixa    páginas, ex.: 5 | 3-9 | 1,4,10-12
Imprime o caminho de cada PNG gerado.
"""
import pathlib
import sys
import warnings

warnings.filterwarnings("ignore")
import pymupdf

RAIZ = pathlib.Path(__file__).resolve().parent.parent
MATERIAL = RAIZ / "material"


def faixa(spec):
    for parte in spec.split(","):
        if "-" in parte:
            a, b = parte.split("-")
            yield from range(int(a), int(b) + 1)
        else:
            yield int(parte)


def resolver_pdf(nome):
    direto = pathlib.Path(nome)
    if direto.suffix == ".pdf" and direto.exists():
        return direto
    for candidato in (MATERIAL / nome, MATERIAL / f"{nome}.pdf"):
        if candidato.is_file():
            return candidato
    sys.exit(f"PDF não encontrado: {nome} (procurei em {MATERIAL})")


def main():
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    pdf = resolver_pdf(sys.argv[1])
    destino = pathlib.Path(sys.argv[2])
    paginas = sorted(set(faixa(sys.argv[3])))
    destino.mkdir(parents=True, exist_ok=True)
    with pymupdf.open(pdf) as doc:
        for n in paginas:
            if not 1 <= n <= len(doc):
                sys.exit(f"página {n} fora do intervalo 1-{len(doc)} em {pdf.name}")
            saida = destino / f"{pdf.stem}-p{n:03d}.png"
            doc[n - 1].get_pixmap(dpi=105).save(saida)
            print(saida)


if __name__ == "__main__":
    main()
