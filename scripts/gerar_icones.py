#!/usr/bin/env python3
"""Rasteriza docs/assets/icone.svg nos PNG que o manifesto e o iOS pedem."""
import pathlib
from playwright.sync_api import sync_playwright

RAIZ = pathlib.Path(__file__).resolve().parent.parent
SVG = RAIZ / "docs" / "assets" / "icone.svg"
TAMANHOS = [180, 192, 512]

def main():
    marcacao = SVG.read_text(encoding="utf-8")
    with sync_playwright() as p:
        nav = p.chromium.launch()
        for t in TAMANHOS:
            pag = nav.new_page(viewport={"width": t, "height": t}, device_scale_factor=1)
            pag.set_content(
                f"<style>html,body{{margin:0;padding:0}}svg{{display:block;width:{t}px;height:{t}px}}</style>{marcacao}"
            )
            destino = RAIZ / "docs" / "assets" / f"icone-{t}.png"
            pag.screenshot(path=destino, omit_background=False)
            print(destino.name, t)
            pag.close()
        nav.close()

if __name__ == "__main__":
    main()
