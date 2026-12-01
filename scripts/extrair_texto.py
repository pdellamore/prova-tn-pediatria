#!/usr/bin/env python3
"""Extrai o texto de material/ (PDF e DOCX) para material-texto/, com marcadores === pN ===.

PDF: uma página por marcador. DOCX: uma página só (=== p1 ===).
"""
import html
import pathlib
import re
import sys
import zipfile

import pymupdf

RAIZ = pathlib.Path(__file__).resolve().parent.parent
ENTRADA = RAIZ / "material"
SAIDA = RAIZ / "material-texto"


def paginas_pdf(caminho):
    with pymupdf.open(caminho) as doc:
        return [pagina.get_text("text").strip() for pagina in doc]


def paginas_docx(caminho):
    with zipfile.ZipFile(caminho) as z:
        xml = z.read("word/document.xml").decode("utf-8")
    xml = xml.replace("</w:p>", "\n")
    texto = html.unescape(re.sub(r"<[^>]+>", "", xml))
    return [texto.strip()]


def main():
    SAIDA.mkdir(exist_ok=True)
    for arq in sorted(ENTRADA.iterdir()):
        if arq.suffix == ".pdf":
            paginas = paginas_pdf(arq)
        elif arq.suffix == ".docx":
            paginas = paginas_docx(arq)
        else:
            continue
        corpo = "\n".join(f"=== p{i} ===\n{t}" for i, t in enumerate(paginas, start=1))
        (SAIDA / f"{arq.stem}.txt").write_text(corpo + "\n", encoding="utf-8")
        vazias = [i for i, t in enumerate(paginas, start=1) if not t]
        print(f"{arq.name}: {len(paginas)} páginas"
              + (f"  | sem texto: {vazias}" if vazias else ""))


if __name__ == "__main__":
    sys.exit(main())
