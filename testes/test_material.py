#!/usr/bin/env python3
"""Confere a ingestão do material. Roda sem pytest: python3 testes/test_material.py"""
import pathlib
import re
import sys

RAIZ = pathlib.Path(__file__).resolve().parent.parent
TEXTO = RAIZ / "material-texto"

PAGINAS = {"TNP_Prematuro": 60, "TNP_Fibrose_Cistica": 69, "TNP_Paralisia_Cerebral": 65,
           "TNP_Hepatopatias": 55, "TNP_Neuropediatria": 23, "TNP_Artigo_PC": 9,
           "TNP_Exercicio_Cetogenica": 1}

# Âncoras: trecho que PRECISA estar naquela página do PDF. Pegam deslocamento de página.
ANCORAS = [
    ("TNP_Paralisia_Cerebral", 20, "Gross Motor"),        # slide impresso "19"
    ("TNP_Prematuro", 9, "Prematuridade extrema"),        # slide impresso "06"
    ("TNP_Fibrose_Cistica", 24, "60mmol/L"),
    ("TNP_Hepatopatias", 43, "Restrição de sódio"),
    ("TNP_Neuropediatria", 18, "GLUT1"),
    ("TNP_Artigo_PC", 7, "Tabela II"),
    ("TNP_Exercicio_Cetogenica", 1, "Freeman"),
]


def ler_paginas(stem):
    """{numero: texto} a partir dos marcadores === pN ==="""
    arq = TEXTO / f"{stem}.txt"
    partes = re.split(r"^=== p(\d+) ===$", arq.read_text(encoding="utf-8"), flags=re.M)
    return {int(partes[i]): partes[i + 1] for i in range(1, len(partes), 2)}


def main():
    erros = []
    paginas = {}
    for stem, esperado in PAGINAS.items():
        if not (TEXTO / f"{stem}.txt").exists():
            erros.append(f"{stem}: falta material-texto/{stem}.txt")
            continue
        paginas[stem] = ler_paginas(stem)
        if len(paginas[stem]) != esperado:
            erros.append(f"{stem}: {len(paginas[stem])} páginas, esperado {esperado}")
    for stem, pg, trecho in ANCORAS:
        if stem in paginas and trecho not in paginas[stem].get(pg, ""):
            erros.append(f"{stem}: âncora '{trecho}' não está na página {pg}")
    if erros:
        print("FALHA")
        for e in erros:
            print(" -", e)
        return 1
    print(f"OK: {len(PAGINAS)} stems, contagem de páginas certa, {len(ANCORAS)} âncoras encontradas")
    return 0


if __name__ == "__main__":
    sys.exit(main())
