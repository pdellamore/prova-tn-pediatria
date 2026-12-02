#!/usr/bin/env python3
"""Teste de navegador do site de estudo, com Playwright.

Percorre o fluxo real em viewport de celular (390x844) e de desktop (1280x800):
abrir a tela Hoje, completar uma lição inteira, responder questões com marcação
de confiança, revisar flashcards, resolver um cálculo, recarregar e conferir que
o progresso persistiu, exportar e importar o progresso, e repetir o essencial com
o localStorage bloqueado. Confere também os dois modos do site (sem data de prova
e com data), a lista de verificação da tela Hoje e a trilha, e varre todas as telas
do conteúdo (25 módulos, cada um com uma lição, 27 casos, 32 tabelas de ligar, 5 chefões,
11 calculadoras, 7 diagramas).
Falha se houver erro no console.

Uso:
    pip install playwright && python3 -m playwright install chromium
    python3 scripts/test_browser.py            # roda tudo
    python3 scripts/test_browser.py --fotos    # roda e grava as telas em capturas/
    python3 scripts/test_browser.py --so=modos_de_data,service_worker   # só esses blocos

Variáveis de ambiente:
    TNP_PUBLICO   diretório servido localmente (padrão: docs/)
    TNP_SUBPASTA  prefixo de caminho, para simular o GitHub Pages (ex.: /prova-tn-pediatria)
    TNP_BASE      endereço já publicado; quando definido, não sobe servidor local
                  (ex.: TNP_BASE=https://usuario.github.io/prova-tn-pediatria)
"""

from __future__ import annotations

import json
import os
import re
import http.server
import socketserver
import subprocess
import sys
import threading
from pathlib import Path

from playwright.sync_api import Page, sync_playwright

RAIZ = Path(__file__).resolve().parent.parent
PUBLICO = Path(os.environ.get("TNP_PUBLICO") or (RAIZ / "docs"))
# Com TNP_SUBPASTA=/prova-tn-pediatria o teste roda contra uma subpasta, como no GitHub Pages.
SUBPASTA = os.environ.get("TNP_SUBPASTA", "")
# Com TNP_BASE o teste roda contra o site já publicado, sem servidor local.
BASE_EXTERNA = os.environ.get("TNP_BASE", "").rstrip("/")

TITULOS_DAS_ETAPAS = [
    d["titulo"] for d in json.loads((RAIZ / "docs" / "data" / "etapas.json").read_text(encoding="utf-8"))
]
N_MODULOS = len(json.loads((RAIZ / "docs" / "data" / "modulos.json").read_text(encoding="utf-8")))
CAPTURAS = RAIZ / "capturas"
CELULAR = {"width": 390, "height": 844}
DESKTOP = {"width": 1280, "height": 800}

CALCULADORAS = [
    "estatura_pc", "energia_pc", "schofield", "cetogenica", "classifica_prematuro", "metas_prematuro",
    "enzimas_fc", "sal_fc", "corte_fc", "sodio_ascite", "tcm_colestase",
]
# Total de "✓" de uma rodada completa. Ao acrescentar ou tirar uma verificação, atualize aqui.
VERIFICACOES_ESPERADAS = 262
falhas: list[str] = []
passos: list[str] = []


def ok(msg: str) -> None:
    passos.append(msg)
    print(f"  ✓ {msg}")


def falhou(msg: str) -> None:
    falhas.append(msg)
    print(f"  ✗ {msg}")


def checar(condicao: bool, msg: str) -> bool:
    (ok if condicao else falhou)(msg)
    return condicao


class Silencioso(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(PUBLICO), **kw)

    def translate_path(self, path):
        # Com TNP_SUBPASTA o site fica numa subpasta, como no GitHub Pages: tira o prefixo
        # antes de procurar o arquivo em docs/.
        if SUBPASTA and (path == SUBPASTA or path.startswith(SUBPASTA + "/") or path.startswith(SUBPASTA + "?")):
            path = path[len(SUBPASTA):] or "/"
        return super().translate_path(path)

    def log_message(self, *a):
        pass


def servir() -> tuple[socketserver.TCPServer, str]:
    servidor = socketserver.TCPServer(("127.0.0.1", 0), Silencioso)
    servidor.allow_reuse_address = True
    threading.Thread(target=servidor.serve_forever, daemon=True).start()
    # SUBPASTA simula o GitHub Pages, que serve em usuario.github.io/repo/.
    return servidor, f"http://127.0.0.1:{servidor.server_address[1]}{SUBPASTA}"


def vigiar_console(page: Page, erros: list[str]) -> None:
    page.on("console", lambda m: erros.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: erros.append(str(e)))


def esperar_tela(page: Page, seletor: str, timeout: int = 8000) -> None:
    page.wait_for_selector(seletor, timeout=timeout)


def completar_licao(page: Page, base: str, modulo: str, fotos: bool = False, rotulo: str = "", diagramas: set | None = None) -> int:
    """Responde o pré-teste e todos os blocos. Devolve quantas perguntas respondeu.
    Se `diagramas` for dado, nele entram os ids dos diagramas que apareceram na tela."""
    page.goto(f"{base}/#/licao/{modulo}", wait_until="networkidle")
    # a troca de rota só muda o hash: é preciso esperar a tela ser montada
    page.wait_for_selector("#conteudo .alt, #conteudo #feyn, #conteudo #seguir", timeout=8000)
    respondidas = 0
    bloco_fotografado = False
    def anotar_diagramas() -> None:
        if diagramas is not None:
            diagramas.update(page.evaluate("[...document.querySelectorAll('.diagrama[data-diagrama]')].map(f => f.dataset.diagrama)"))

    for _ in range(60):
        anotar_diagramas()
        if page.locator("#feyn").count():
            break
        if fotos and not bloco_fotografado and page.locator(".bloco-pontos").count():
            foto(page, f"{rotulo}-03a-licao-bloco")
            bloco_fotografado = True
        alternativas = page.locator("#conteudo .alt:not([disabled])")
        if alternativas.count():
            alternativas.first.click()
            respondidas += 1
            # questão do pré-teste pede a confiança antes de revelar
            conf = page.locator("[data-c='certeza']")
            if conf.count():
                conf.click()
            page.wait_for_selector("#seguir", timeout=5000)
            page.locator("#seguir").click()
            continue
        seguir = page.locator("#seguir")
        if seguir.count():
            seguir.click()
            continue
        break
    anotar_diagramas()
    return respondidas


def fluxo(page: Page, base: str, rotulo: str, fotos: bool) -> None:
    print(f"\n── {rotulo} ──")
    erros: list[str] = []
    vigiar_console(page, erros)

    # Hoje
    page.goto(f"{base}/#/hoje", wait_until="networkidle")
    esperar_tela(page, ".missoes")
    checar(
        any(t in page.inner_text("h1") for t in TITULOS_DAS_ETAPAS),
        f'tela Hoje abre numa etapa ({page.inner_text("h1").splitlines()[0]})',
    )
    checar(page.locator(".missao").count() >= 4, "missões da etapa listadas")
    if fotos:
        foto(page, f"{rotulo}-01-hoje")

    # Trilha
    page.click("a[data-rota='trilha']")
    esperar_tela(page, ".trilha-svg")
    checar(page.locator(".no").count() == N_MODULOS, f"trilha mostra os {N_MODULOS} módulos")
    if fotos:
        foto(page, f"{rotulo}-02-trilha")

    # Lição completa
    respondidas = completar_licao(page, base, "P1", fotos, rotulo)
    checar(respondidas >= 4, f"lição P1 percorrida até o fim ({respondidas} perguntas respondidas)")
    checar(page.locator("#feyn").count() == 1, "campo da técnica Feynman aparece no fim da lição")
    if fotos:
        foto(page, f"{rotulo}-03-licao-fim")

    page.fill("#feyn", "O critério isolado é proteinúria maior que 3,5 g em 24 horas, e a conduta é normoproteica com lipídio abaixo de 30% do VET.")
    page.locator("#checklist input").first.check()
    page.click("#salvar-feyn")
    ok("explicação da Feynman salva")

    xp_apos_licao = int(page.evaluate("JSON.parse(localStorage.getItem('tnp:estado')).xp"))
    checar(xp_apos_licao > 0, f"XP somado durante a lição ({xp_apos_licao})")

    # Questões com confiança
    page.goto(f"{base}/#/questoes/P3", wait_until="networkidle")
    esperar_tela(page, ".alt")
    if fotos:
        foto(page, f"{rotulo}-04-questao")
    resposta_fotografada = False
    for _ in range(3):
        if not page.locator("#conteudo .alt:not([disabled])").count():
            break
        page.locator("#conteudo .alt:not([disabled])").first.click()
        page.wait_for_selector("[data-c='chute']", timeout=5000)
        page.click("[data-c='chute']")
        page.wait_for_selector(".resposta", timeout=5000)
        if fotos and not resposta_fotografada:
            foto(page, f"{rotulo}-05-resposta")
            resposta_fotografada = True
        page.click("#seguir")
    respostas = page.evaluate("Object.keys(JSON.parse(localStorage.getItem('tnp:estado')).questoes).length")
    checar(respostas >= 3, f"questões registradas com a confiança marcada ({respostas})")

    # Caderno de erros
    page.goto(f"{base}/#/erros", wait_until="networkidle")
    esperar_tela(page, "#conteudo h1")
    checar(
        page.locator("a[href='#/questoes/erros']").count() == 1,
        "caderno de erros oferece refazer só os erros",
    )
    if fotos:
        foto(page, f"{rotulo}-06-erros")

    # Flashcards
    page.goto(f"{base}/#/flashcards", wait_until="networkidle")
    esperar_tela(page, ".card-frente")
    if fotos:
        foto(page, f"{rotulo}-07-card")
    for nota, resposta in (("2", "acertei"), ("0", "errei"), ("1", "acertei")):
        if not page.locator(f"[data-n='{nota}']").count():
            break
        page.click(f"[data-n='{nota}']")
        page.wait_for_selector(".card-verso", timeout=5000)
        page.click(f"[data-r='{resposta}']")
    cards = page.evaluate("Object.keys(JSON.parse(localStorage.getItem('tnp:estado')).cards).length")
    checar(cards >= 3, f"flashcards revisados e agendados pelo SRS ({cards})")

    # Cálculo guiado
    page.goto(f"{base}/#/calculos/schofield", wait_until="networkidle")
    esperar_tela(page, ".passos")
    checar(page.locator(".passos li").count() >= 3, "exemplo resolvido de Schofield, passo a passo")
    if fotos:
        foto(page, f"{rotulo}-08-calculo")
    page.click("[data-modo='pratica']")
    page.wait_for_selector("#conferir, [data-alt]", timeout=5000)
    if page.locator("[data-alt]").count():
        page.locator("[data-alt]").first.click()
    else:
        page.fill("#resp", "15")
        page.click("#conferir")
    page.wait_for_selector("#outro", timeout=5000)
    resolvidos = page.evaluate("JSON.parse(localStorage.getItem('tnp:estado')).chefoes['calc:schofield'].resolvidos")
    checar(resolvidos >= 1, "caso de Schofield sorteado e corrigido")

    # Painel
    page.goto(f"{base}/#/painel", wait_until="networkidle")
    esperar_tela(page, ".medidor")
    prontidao = page.locator(".medidor").first.inner_text()
    checar("%" in prontidao, f"painel calcula a prontidão ({prontidao.splitlines()[1]})")
    if fotos:
        foto(page, f"{rotulo}-09-painel")

    # Persistência
    xp_antes = page.evaluate("JSON.parse(localStorage.getItem('tnp:estado')).xp")
    page.reload(wait_until="networkidle")
    esperar_tela(page, ".medidor")
    xp_depois = page.evaluate("JSON.parse(localStorage.getItem('tnp:estado')).xp")
    checar(xp_antes == xp_depois and xp_depois > 0, f"progresso persistiu ao recarregar ({xp_depois} XP)")
    checar(
        "P1" in page.inner_text("#conteudo"),
        "painel continua mostrando a lição concluída depois do recarregamento",
    )

    # Tema escuro
    page.click("#btn-tema")
    tema = page.evaluate("document.documentElement.dataset.tema")
    checar(tema in ("escuro", "claro"), f"alternância de tema funciona (agora: {tema})")
    if fotos and tema == "escuro":
        foto(page, f"{rotulo}-10-painel-escuro")
    if tema == "escuro":
        page.click("#btn-tema")

    # Exportar e importar
    page.goto(f"{base}/#/config", wait_until="networkidle")
    esperar_tela(page, "#exportar")
    with page.expect_download() as dl:
        page.click("#exportar")
    arquivo = dl.value.path()
    conteudo = Path(arquivo).read_text(encoding="utf-8")
    checar('"app": "tnp"' in conteudo, "exportação gera JSON com o progresso")
    if fotos:
        foto(page, f"{rotulo}-11-config")

    # Apaga progresso e cópia: é o que "limpar dados do site" faria. Apagar só a
    # chave principal não serve mais, porque a cópia de segurança a restaura.
    page.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('tnp:estado')).forEach(k=>localStorage.removeItem(k))")
    page.reload(wait_until="networkidle")
    zerado = page.evaluate("JSON.parse(localStorage.getItem('tnp:estado') || '{\"xp\":0}').xp || 0")
    checar(zerado == 0, "progresso apagado antes de testar a importação")
    page.set_input_files("#arquivo", arquivo)
    page.wait_for_selector("#substituir", timeout=4000)
    page.click("#substituir")  # primeiro toque: pede confirmação
    page.click("#substituir")  # segundo toque: substitui
    page.wait_for_timeout(600)
    recuperado = page.evaluate("JSON.parse(localStorage.getItem('tnp:estado')).xp")
    checar(recuperado == xp_depois, f"importação devolveu o mesmo progresso ({recuperado} XP)")

    graves = [e for e in erros if "favicon" not in e.lower()]
    checar(not graves, f"sem erros no console{'' if not graves else ': ' + ' | '.join(graves[:3])}")


def chefao_jogos_e_calculos(page: Page, base: str, rotulo: str, fotos: bool) -> None:
    """Chefão, os quatro mini-jogos, as calculadoras novas e os diagramas."""
    print(f"\n── chefão, mini-jogos e cálculos ({rotulo}) ──")
    erros: list[str] = []
    vigiar_console(page, erros)

    # ---- diagrama dentro da lição (codificação dupla) ----
    page.goto(f"{base}/#/licao/P3", wait_until="networkidle")
    page.wait_for_selector("#conteudo .alt, #conteudo #seguir", timeout=8000)
    diagrama_visto = False
    for _ in range(40):
        if page.locator(".diagrama svg").count():
            diagrama_visto = True
            break
        alternativas = page.locator("#conteudo .alt:not([disabled])")
        if alternativas.count():
            alternativas.first.click()
            conf = page.locator("[data-c='certeza']")
            if conf.count():
                conf.click()
            page.wait_for_selector("#seguir", timeout=5000)
            page.locator("#seguir").click()
            continue
        seguir = page.locator("#seguir")
        if seguir.count():
            seguir.click()
            continue
        break
    checar(diagrama_visto, "diagrama em SVG aparece no bloco da lição")
    if diagrama_visto:
        checar(
            page.locator(".diagrama svg[aria-label]").count() >= 1
            and page.locator(".dg-texto").count() >= 1,
            "diagrama tem rótulo para leitor de tela e versão em texto",
        )
        if fotos:
            foto(page, f"{rotulo}-12-diagrama")

    # ---- pontos de atenção ----
    page.goto(f"{base}/#/atencao", wait_until="networkidle")
    esperar_tela(page, ".atencao")
    caixas = page.locator(".atencao").count()
    esperadas = page.evaluate("fetch('data/ambiguidades.json').then(r => r.json()).then(a => a.length)")
    checar(caixas == esperadas, f"tela de pontos de atenção lista as {esperadas} ambiguidades dos slides ({caixas})")
    checar(page.locator(".atencao .lado").count() >= caixas * 2, "cada ponto de atenção mostra os dois lados")
    if fotos:
        foto(page, f"{rotulo}-18-atencao")

    # ---- chefão ----
    page.goto(f"{base}/#/chefao", wait_until="networkidle")
    esperar_tela(page, "#conteudo .cartao")
    n_chefoes = page.evaluate("fetch('data/chefoes.json').then(r => r.json()).then(a => a.length)")
    checar(page.locator(".cartao").count() >= n_chefoes, f"os {n_chefoes} chefões listados")
    comecar = page.locator("a[href*='/comecar']")
    if checar(comecar.count() >= 1, "pelo menos um chefão já pode ser encarado"):
        comecar.first.click()
        esperar_tela(page, ".alt")
        checar(page.locator("#relogio").count() == 1, "chefão abre com o relógio rodando")
        for _ in range(3):
            if not page.locator("#conteudo .alt").count():
                break
            page.locator("#conteudo .alt").first.click()
            page.wait_for_selector("[data-c='chute']", timeout=5000)
            page.click("[data-c='chute']")
            page.click("#pular")
            page.wait_for_timeout(150)
        page.click("#entregar")
        page.wait_for_selector(".numerao", timeout=8000)
        checar("%" in page.inner_text(".numerao"), "chefão fecha com o gabarito e o percentual")
        if fotos:
            foto(page, f"{rotulo}-13-chefao")
        tentativas = page.evaluate(
            "Object.values(JSON.parse(localStorage.getItem('tnp:estado')).chefoes)"
            ".filter(x=>Array.isArray(x.tentativas)).reduce((s,x)=>s+x.tentativas.length,0)"
        )
        checar(tentativas >= 1, f"tentativa do chefão registrada ({tentativas})")

    # ---- índice dos mini-jogos ----
    page.goto(f"{base}/#/jogos", wait_until="networkidle")
    esperar_tela(page, "#conteudo .cartao")
    for rota in ("#/jogos/vf", "#/jogos/numero", "#/jogos/ligar", "#/jogos/caso"):
        checar(page.locator(f"a[href='{rota}']").count() >= 1, f"índice dos jogos leva a {rota}")
    if fotos:
        foto(page, f"{rotulo}-14-jogos")

    # ---- Pegadinha ou não? (V/F) ----
    page.goto(f"{base}/#/jogos/vf", wait_until="networkidle")
    esperar_tela(page, "[data-vf]")
    if fotos:
        foto(page, f"{rotulo}-15-vf")
    for _ in range(30):
        if page.locator("#denovo").count():
            break
        vf = page.locator("[data-vf]:not([disabled])")
        if vf.count():
            vf.first.click()
            page.wait_for_timeout(120)
            continue
        seguir = page.locator("#seguir")
        if seguir.count():
            seguir.click()
            page.wait_for_timeout(120)
            continue
        break
    checar(page.locator("#denovo").count() == 1, "rodada de verdadeiro ou falso chega ao resultado")
    rodadas_vf = page.evaluate(
        "(JSON.parse(localStorage.getItem('tnp:estado')).chefoes['jogo:vf']||{}).rodadas||0"
    )
    checar(rodadas_vf >= 1, f"rodada de V/F registrada ({rodadas_vf})")

    # ---- Qual é o número? ----
    page.goto(f"{base}/#/jogos/numero", wait_until="networkidle")
    esperar_tela(page, "[data-opcao]")
    for _ in range(30):
        if page.locator("#denovo").count():
            break
        op = page.locator("[data-opcao]:not([disabled])")
        if op.count():
            op.first.click()
            page.wait_for_timeout(120)
            continue
        seguir = page.locator("#seguir")
        if seguir.count():
            seguir.click()
            page.wait_for_timeout(120)
            continue
        break
    checar(page.locator("#denovo").count() == 1, "rodada de números chega ao resultado")

    # ---- Ligar colunas ----
    page.goto(f"{base}/#/jogos/ligar", wait_until="networkidle")
    esperar_tela(page, "#conteudo a[href*='#/jogos/ligar/']")
    page.locator("a[href*='#/jogos/ligar/']").first.click()
    esperar_tela(page, "[data-lado='e']")
    if fotos:
        foto(page, f"{rotulo}-16-ligar")
    for _ in range(12):
        if page.locator("#denovo").count():
            break
        esquerda = page.locator("[data-lado='e']:not([disabled])")
        if not esquerda.count():
            break
        k = esquerda.first.get_attribute("data-k")
        esquerda.first.click()
        page.locator(f"[data-lado='d'][data-k='{k}']").click()
        page.wait_for_timeout(120)
    checar(page.locator("#denovo").count() == 1, "tabela de ligar colunas completada pelos pares certos")

    # ---- Monte o caso ----
    page.goto(f"{base}/#/jogos/caso", wait_until="networkidle")
    esperar_tela(page, "#conteudo a[href*='#/jogos/caso/']")
    page.locator("a[href*='#/jogos/caso/']").first.click()
    esperar_tela(page, "[data-i]")
    if fotos:
        foto(page, f"{rotulo}-17-caso")
    for _ in range(12):
        if page.locator(".resultado").count():
            break
        op = page.locator("[data-i]:not([disabled])")
        if op.count():
            op.first.click()
            page.wait_for_timeout(150)
            continue
        seguir = page.locator("#seguir")
        if seguir.count():
            seguir.click()
            page.wait_for_timeout(150)
            continue
        break
    checar(page.locator(".resultado").count() >= 1, "caso clínico percorrido até o fecho")

    # ---- as onze calculadoras: exemplo, caso sorteado e "do zero" ----
    for calc in CALCULADORAS:
        page.goto(f"{base}/#/calculos/{calc}", wait_until="networkidle")
        esperar_tela(page, ".passos")
        texto_exemplo = page.inner_text("#conteudo")
        checar("NaN" not in texto_exemplo and "undefined" not in texto_exemplo, f"{calc}: exemplo resolvido sem NaN nem undefined")
        page.click("[data-modo='pratica']")
        page.wait_for_selector("[data-alt], #conferir", timeout=5000)
        if page.locator("[data-alt]").count():
            page.locator("[data-alt]").first.click()
        else:
            page.fill("#resp", "1")
            page.click("#conferir")
        page.wait_for_selector("#outro", timeout=5000)
        resolvidos = page.evaluate(
            f"(JSON.parse(localStorage.getItem('tnp:estado')).chefoes['calc:{calc}']||{{}}).resolvidos||0"
        )
        checar(resolvidos >= 1, f"{calc}: sorteia e corrige um caso")
        page.click("[data-modo='livre']")
        page.wait_for_selector("#calc", timeout=5000)
        page.click("#calc")
        saida = page.inner_text("#saida")
        checar(bool(saida.strip()) and "NaN" not in saida, f"{calc}: 'calcular do zero' devolve um resultado")

    graves = [e for e in erros if "favicon" not in e.lower()]
    checar(not graves, f"sem erros no console{'' if not graves else ': ' + ' | '.join(graves[:3])}")


def sem_armazenamento(page: Page, base: str) -> None:
    print("\n── localStorage bloqueado ──")
    erros: list[str] = []
    vigiar_console(page, erros)
    page.add_init_script(
        """
        const lancar = () => { throw new DOMException('bloqueado', 'SecurityError'); };
        Object.defineProperty(window, 'localStorage', { get: lancar, configurable: true });
        """
    )
    page.goto(f"{base}/#/hoje", wait_until="networkidle")
    esperar_tela(page, ".missoes")
    checar(
        any(t in page.inner_text("h1") for t in TITULOS_DAS_ETAPAS),
        "tela Hoje abre mesmo sem armazenamento",
    )
    checar(page.locator(".aviso-local").count() >= 1, "o site avisa que o progresso não será salvo")

    page.goto(f"{base}/#/questoes/P1", wait_until="networkidle")
    esperar_tela(page, ".alt")
    page.locator("#conteudo .alt:not([disabled])").first.click()
    page.click("[data-c='certeza']")
    page.wait_for_selector(".resposta", timeout=5000)
    checar(page.locator(".resposta").count() == 1, "ainda dá para responder questões e ver a justificativa")

    page.goto(f"{base}/#/flashcards", wait_until="networkidle")
    esperar_tela(page, ".card-frente")
    page.click("[data-n='2']")
    page.wait_for_selector(".card-verso", timeout=5000)
    checar(page.locator(".card-verso").count() == 1, "flashcards continuam virando")

    graves = [e for e in erros if "favicon" not in e.lower()]
    checar(not graves, f"sem erros no console{'' if not graves else ': ' + ' | '.join(graves[:3])}")


def resiliencia_do_progresso(page: Page, base: str) -> None:
    """O progresso dela é o ativo mais caro do app: tem que sobreviver à corrupção
    da chave principal, e ela tem que ser avisada se o navegador parar de salvar."""
    print("\n── resiliência do progresso ──")
    erros: list[str] = []
    vigiar_console(page, erros)

    # Gravação sabotável a pedido: a sonda inicial passa, e só quebra quando o
    # teste liga a chave — é assim que uma cota estoura no meio do estudo.
    page.add_init_script(
        """
        const orig = Storage.prototype.setItem;
        window.__quebrarGravacao = false;
        Storage.prototype.setItem = function (k, v) {
          if (window.__quebrarGravacao && String(k).startsWith("tnp:estado")) throw new Error("cota cheia");
          return orig.call(this, k, v);
        };
        """
    )

    completar_licao(page, base, "P1")
    page.goto(f"{base}/#/painel", wait_until="networkidle")
    page.wait_for_timeout(300)

    chaves = page.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('tnp:'))")
    checar("tnp:estado:copia" in chaves, "cópia de segurança foi gravada junto com o progresso")
    xp_antes = page.evaluate("JSON.parse(localStorage.getItem('tnp:estado')).xp")

    # A chave principal corrompe (escrita interrompida, cota estourada).
    page.evaluate("void localStorage.setItem('tnp:estado','{lixo que nao e json')")
    page.reload(wait_until="networkidle")  # trocar só o hash não reinicia o módulo do estado
    page.wait_for_timeout(600)
    xp_depois = page.evaluate(
        "(()=>{try{return JSON.parse(localStorage.getItem('tnp:estado')).xp}catch{return 'chave ainda corrompida'}})()"
    )
    checar(xp_depois == xp_antes, f"progresso recuperado da cópia depois da chave principal corromper ({xp_depois} XP)")
    checar(page.locator("#aviso-copia").count() > 0, "o site avisa que recuperou da cópia")

    # Agora o navegador para de aceitar gravações no meio de uma sessão.
    page.goto(f"{base}/#/questoes/P3", wait_until="networkidle")
    page.wait_for_timeout(300)
    page.evaluate("void (window.__quebrarGravacao = true)")
    page.locator("#conteudo .alt:not([disabled])").first.click()
    page.wait_for_selector("[data-c='chute']", timeout=5000)
    page.click("[data-c='chute']")
    page.wait_for_timeout(700)
    checar(page.locator("#aviso-gravacao").count() > 0, "o site avisa na hora em que para de conseguir salvar")
    checar(page.locator(".resposta").count() > 0, "dá para continuar respondendo mesmo sem conseguir salvar")

    # Zerar não pode ser desfeito pela cópia no carregamento seguinte.
    page.evaluate("void (window.__quebrarGravacao = false)")
    page.goto(f"{base}/#/config", wait_until="networkidle")
    page.wait_for_timeout(300)
    zerar = page.locator("#zerar")
    zerar.click()
    page.wait_for_timeout(200)
    zerar.click()
    page.wait_for_timeout(400)
    page.goto(f"{base}/#/hoje", wait_until="networkidle")
    page.wait_for_timeout(400)
    xp_final = page.evaluate("JSON.parse(localStorage.getItem('tnp:estado')).xp")
    checar(xp_final == 0, "zerar o progresso não é desfeito pela cópia de segurança")

    checar(not erros, "sem erros no console" if not erros else f"erros no console: {erros[:2]}")


def diagramas_declarados() -> dict[str, list[str]]:
    """Os diagramas que cada lição declara em data/licoes/*.json (em qualquer bloco)."""
    achados: dict[str, list[str]] = {}

    def andar(x, acum: list[str]) -> None:
        if isinstance(x, dict):
            if "diagrama" in x:
                acum.extend([x["diagrama"]] if isinstance(x["diagrama"], str) else list(x["diagrama"]))
            for v in x.values():
                andar(v, acum)
        elif isinstance(x, list):
            for v in x:
                andar(v, acum)

    for arq in sorted((RAIZ / "docs" / "data" / "licoes").glob("*.json")):
        acum: list[str] = []
        andar(json.loads(arq.read_text(encoding="utf-8")), acum)
        if acum:
            achados[arq.stem] = acum
    return achados


def hoje_iso(page: Page, deslocamento: int = 0) -> str:
    """Dia AAAA-MM-DD do relógio do navegador, deslocado em dias (o mesmo cálculo do site)."""
    return page.evaluate(
        """(d) => { const x = new Date(); x.setDate(x.getDate() + d);
        const p = (n) => String(n).padStart(2, '0');
        return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}`; }""",
        deslocamento,
    )


def recarregando(page: Page, acao) -> None:
    """Executa `acao` (que dispara location.reload) e espera a página nova de verdade."""
    page.evaluate("window.__antes = 1")
    acao()
    page.wait_for_function("window.__antes === undefined", timeout=8000)
    page.wait_for_load_state("networkidle")


def quarto_medidor(page: Page) -> str:
    # text_content: o CSS põe os rótulos em caixa alta, e inner_text devolveria "FALTA".
    return " ".join(page.locator(".medidores .medidor").nth(3).text_content().split())


def sem_transbordo(page: Page, onde: str) -> None:
    """Nada pode empurrar a página para os lados: é o defeito clássico no celular."""
    largura = page.evaluate("[document.documentElement.scrollWidth, window.innerWidth]")
    checar(largura[0] <= largura[1], f"{onde}: sem rolagem horizontal ({largura[0]} de {largura[1]} px)")


def modos_de_data(page: Page, base: str, rotulo: str, fotos: bool) -> None:
    """Os dois modos do site: sem data de prova (padrão) e com data escolhida em Ajustes."""
    print(f"\n── modos de data ({rotulo}) ──")
    erros: list[str] = []
    vigiar_console(page, erros)

    # (a) estado vazio de verdade: abre na primeira etapa, sem data
    page.goto(f"{base}/#/hoje", wait_until="networkidle")
    esperar_tela(page, ".missoes")
    checar(page.evaluate("localStorage.getItem('tnp:prova')") is None, "sem data guardada na primeira abertura")
    checar(
        TITULOS_DAS_ETAPAS[0] in page.inner_text("h1"),
        f"localStorage vazio abre na primeira etapa ({TITULOS_DAS_ETAPAS[0]})",
    )
    q = quarto_medidor(page)
    checar(q.startswith("Módulos") and f"0/{N_MODULOS}" in q.replace(" ", ""), f"sem data: quarto medidor mostra Módulos 0/{N_MODULOS} ({q})")
    checar("dias para a prova" not in page.inner_text("#conteudo") and "Falta" not in q, "sem data: nenhuma contagem regressiva")
    checar("uma a cada" not in page.inner_text("#conteudo"), "sem data: a linha de ritmo some")
    if fotos:
        foto(page, f"{rotulo}-19-hoje-sem-data")

    # (b) data futura escolhida em Ajustes
    futura = hoje_iso(page, 30)
    page.goto(f"{base}/#/config", wait_until="networkidle")
    esperar_tela(page, "#data-prova")
    page.fill("#data-prova", futura)
    recarregando(page, lambda: page.click("#salvar-data"))
    esperar_tela(page, ".missoes")
    checar(page.evaluate("localStorage.getItem('tnp:prova')") == futura, "a data escolhida fica guardada")
    q = quarto_medidor(page)
    checar("30" in q and "dias para a prova" in q, f"com data: quarto medidor vira contagem regressiva ({q})")
    texto = page.inner_text("#conteudo")
    ritmo = re.search(r"Faltam (\d+) etapas em 30 dias: uma a cada (\d+) dias\.", texto)
    checar(bool(ritmo), "com data: aparece 'Faltam N etapas em 30 dias: uma a cada K dias.'")
    if ritmo:
        n, k = int(ritmo.group(1)), int(ritmo.group(2))
        checar(n == len(TITULOS_DAS_ETAPAS) and k == max(1, round(30 / n)), f"o ritmo é só aritmética ({n} etapas, {k} dias)")
    if fotos:
        foto(page, f"{rotulo}-20-hoje-com-data")

    # trocar a data em Ajustes e voltar
    page.goto(f"{base}/#/config", wait_until="networkidle")
    esperar_tela(page, "#data-prova")
    checar(page.input_value("#data-prova") == futura, "Ajustes mostra a data já guardada")
    outra = hoje_iso(page, 8)
    page.fill("#data-prova", outra)
    recarregando(page, lambda: page.click("#salvar-data"))
    esperar_tela(page, ".missoes")
    q = quarto_medidor(page)
    checar(q.lower().startswith("falta") and "8dias" in q.replace(" ", ""), f"trocar a data muda a contagem ({q})")
    checar("em 8 dias: uma a cada 2 dias." in page.inner_text("#conteudo"), "trocar a data muda o ritmo")

    # data vencida: o medidor mostra "—"
    vencida = hoje_iso(page, -3)
    page.goto(f"{base}/#/config", wait_until="networkidle")
    esperar_tela(page, "#data-prova")
    page.fill("#data-prova", vencida)
    recarregando(page, lambda: page.click("#salvar-data"))
    esperar_tela(page, ".missoes")
    q = quarto_medidor(page)
    checar("—" in q and "já passou" in q, f"data vencida: o medidor mostra '—' ({q})")
    checar("já passou" in page.inner_text("#conteudo"), "data vencida: o ritmo avisa que a data passou")
    checar("NaN" not in page.inner_text("#conteudo") and "-3" not in q, "data vencida: sem NaN nem dias negativos")

    # (c) tirar a data: volta ao primeiro estado
    page.goto(f"{base}/#/config", wait_until="networkidle")
    esperar_tela(page, "#tirar-data")
    recarregando(page, lambda: page.click("#tirar-data"))
    esperar_tela(page, ".missoes")
    checar(page.evaluate("localStorage.getItem('tnp:prova')") is None, "tirar a data apaga a chave")
    q = quarto_medidor(page)
    checar(q.startswith("Módulos"), f"sem a data de novo: Módulos ({q})")
    checar("uma a cada" not in page.inner_text("#conteudo"), "sem a data de novo: a linha de ritmo some")
    # e o campo vazio + Salvar também tira a data
    page.goto(f"{base}/#/config", wait_until="networkidle")
    esperar_tela(page, "#data-prova")
    page.fill("#data-prova", futura)
    recarregando(page, lambda: page.click("#salvar-data"))
    page.goto(f"{base}/#/config", wait_until="networkidle")
    esperar_tela(page, "#data-prova")
    page.fill("#data-prova", "")
    recarregando(page, lambda: page.click("#salvar-data"))
    esperar_tela(page, ".missoes")
    checar(page.evaluate("localStorage.getItem('tnp:prova')") is None, "campo vazio + Salvar também tira a data")

    # (d) chips de etapa
    sem_transbordo(page, "Hoje")
    chips = page.locator("[data-etapa]:not([data-etapa='auto'])")
    checar(chips.count() == len(TITULOS_DAS_ETAPAS), f"um chip por etapa ({chips.count()})")
    largura_tela = page.evaluate("window.innerWidth")
    fora = page.evaluate(
        "[...document.querySelectorAll('[data-etapa]')].filter(b => b.getBoundingClientRect().right > window.innerWidth + 1 || b.getBoundingClientRect().left < -1).length"
    )
    checar(fora == 0, f"chips de etapa cabem na tela de {largura_tela} px")
    if fotos:
        foto(page, f"{rotulo}-21-hoje-chips")
    segunda = TITULOS_DAS_ETAPAS[1]
    page.locator("[data-etapa]:not([data-etapa='auto'])").nth(1).click()
    page.wait_for_function("(t) => document.querySelector('h1').innerText.includes(t)", arg=segunda)
    checar(segunda in page.inner_text("h1"), f"clicar na segunda etapa abre '{segunda}'")
    page.reload(wait_until="networkidle")
    esperar_tela(page, ".missoes")
    checar(segunda in page.inner_text("h1"), "a etapa escolhida sobrevive ao recarregamento")
    checar(page.locator("[data-etapa='auto']").count() == 1, "'Voltar à sugerida' aparece com uma escolha manual")
    page.click("[data-etapa='auto']")
    page.wait_for_function("(t) => document.querySelector('h1').innerText.includes(t)", arg=TITULOS_DAS_ETAPAS[0])
    page.reload(wait_until="networkidle")
    esperar_tela(page, ".missoes")
    checar(TITULOS_DAS_ETAPAS[0] in page.inner_text("h1"), "'Voltar à sugerida' também sobrevive ao recarregamento")
    checar(page.locator("[data-etapa='auto']").count() == 0, "'Voltar à sugerida' some depois de usado")

    graves = [e for e in erros if "favicon" not in e.lower()]
    checar(not graves, f"sem erros no console{'' if not graves else ': ' + ' | '.join(graves[:3])}")


def lista_herdada(page: Page, base: str, rotulo: str, fotos: bool) -> None:
    """Itens da revisão da Tarefa 5 que só se verificam com a tela renderizada."""
    print(f"\n── lista herdada: missões, trilha e tudo concluído ({rotulo}) ──")
    erros: list[str] = []
    vigiar_console(page, erros)
    page.goto(f"{base}/#/hoje", wait_until="networkidle")
    esperar_tela(page, ".missoes")

    # Missões: progressoMissao com os tipos reais, no estado vazio e no estado cheio.
    resultado = page.evaluate(
        """async (base) => {
          const { conteudo } = await import(base + '/js/content.js');
          const { progressoMissao } = await import(base + '/js/screens/hoje.js');
          const { estadoNovo } = await import(base + '/js/store.js');
          const c = await conteudo();
          const vazio = estadoNovo();
          const cheio = estadoNovo();
          for (const m of c.modulos) { cheio.licoes[m.id] = { concluida: 1, blocosVistos: [0] }; }
          for (const q of c.questoes) cheio.questoes[q.id] = { tentativas: [{ certa: true, confianca: 'certeza' }] };
          for (const f of c.flashcards || []) cheio.cards[f.id] = { ultima: Date.now() };
          const tipos = {}; const ruins = [];
          for (const et of c.etapas) for (const m of et.missoes) {
            tipos[m.tipo] = (tipos[m.tipo] || 0) + 1;
            for (const [nome, e] of [['vazio', vazio], ['cheio', cheio]]) {
              const p = progressoMissao(c, m, e);
              if (!Number.isFinite(p.feito) || !Number.isFinite(p.alvo) || p.alvo < 1 || p.feito < 0 || p.feito > p.alvo)
                ruins.push(`${et.id}/${m.id} (${m.tipo}, ${nome}): ${JSON.stringify(p)}`);
            }
          }
          return { tipos, ruins, total: Object.values(tipos).reduce((a, b) => a + b, 0) };
        }""",
        base,
    )
    checar(not resultado["ruins"], f"progressoMissao devolve feito/alvo finitos nas {resultado['total']} missões {resultado['tipos']}" + (f": {resultado['ruins'][:3]}" if resultado["ruins"] else ""))

    # Trilha: nenhum nó "atras"; situação só devolve os quatro valores.
    page.goto(f"{base}/#/trilha", wait_until="networkidle")
    esperar_tela(page, ".trilha-svg")
    classes = page.evaluate("[...document.querySelectorAll('.no')].map(n => n.getAttribute('class'))")
    checar(not any("atras" in c for c in classes), "trilha: nenhum nó aparece como 'atras'")
    situ = page.evaluate(
        """async (base) => {
          const { conteudo } = await import(base + '/js/content.js');
          const { situacao } = await import(base + '/js/screens/trilha.js');
          const { estadoNovo } = await import(base + '/js/store.js');
          const c = await conteudo(); const out = new Set();
          for (const m of c.modulos) {
            const e0 = estadoNovo(); out.add(situacao(c, m, e0));
            const e1 = estadoNovo(); e1.licoes[m.id] = { blocosVistos: [0] }; out.add(situacao(c, m, e1));
            const e2 = estadoNovo(); e2.licoes[m.id] = { concluida: 1 }; out.add(situacao(c, m, e2));
          }
          return [...out];
        }""",
        base,
    )
    checar(set(situ) <= {"futuro", "dominado", "andamento", "novo"}, f"situacao só devolve valores válidos ({sorted(situ)})")
    sem_transbordo(page, "Trilha")
    cortados = page.evaluate(
        """[...document.querySelectorAll('.no-txt, .no-sub')].filter(t => {
          const r = t.getBoundingClientRect(); const s = t.closest('svg').getBoundingClientRect();
          return r.right > Math.min(s.right, window.innerWidth) + 1; }).map(t => t.textContent.slice(0, 30))"""
    )
    checar(not cortados, f"trilha: nenhum título de módulo passa da borda da tela" + (f" (cortados: {cortados[:3]})" if cortados else ""))

    # Tudo concluído: o aviso aparece e os links levam às rotas certas.
    page.evaluate(
        """async (base) => {
          const { conteudo } = await import(base + '/js/content.js');
          const { mudar } = await import(base + '/js/store.js');
          const c = await conteudo();
          mudar((e) => { for (const m of c.modulos) e.licoes[m.id] = { concluida: Date.now(), blocosVistos: [0] }; });
        }""",
        base,
    )
    page.goto(f"{base}/#/hoje", wait_until="networkidle")
    page.reload(wait_until="networkidle")
    esperar_tela(page, ".missoes")
    aviso = page.locator(".aviso-local:has(a[href='#/chefao'])")
    checar(aviso.count() == 1 and "terminou todas as lições" in aviso.inner_text(), "tudo concluído: o aviso aparece")
    checar(TITULOS_DAS_ETAPAS[-1] in page.inner_text("h1"), "tudo concluído: a tela Hoje fica na última etapa")
    q = quarto_medidor(page)
    checar(f"{N_MODULOS}/{N_MODULOS}" in q.replace(" ", ""), f"tudo concluído: Módulos {N_MODULOS}/{N_MODULOS} ({q})")
    if fotos:
        foto(page, f"{rotulo}-22-hoje-tudo-concluido")
    aviso.locator("a[href='#/chefao']").click()
    page.wait_for_function("document.querySelector('#conteudo h1')?.innerText.toLowerCase().includes('chef')")
    checar(page.evaluate("location.hash") == "#/chefao", "o link do aviso leva aos chefões")
    page.goto(f"{base}/#/hoje", wait_until="networkidle")
    page.locator(".aviso-local a[href='#/erros']").click()
    page.wait_for_function("document.querySelector('#conteudo h1')?.innerText.toLowerCase().includes('erro')")
    checar(page.evaluate("location.hash") == "#/erros", "o link do aviso leva ao caderno de erros")

    graves = [e for e in erros if "favicon" not in e.lower()]
    checar(not graves, f"sem erros no console{'' if not graves else ': ' + ' | '.join(graves[:3])}")


def service_worker(ctx, page: Page, base: str) -> None:
    """Tudo o que o sw.js manda guardar tem de existir: um 404 faz o addAll falhar, o install
    engole o erro e o worker fica com o pré-cache da casca vazio, sem nenhum aviso. Por isso a
    checagem estática vem primeiro; depois, com o worker no ar, confere o cache arquivo por
    arquivo e prova o offline de verdade."""
    print("\n── service worker e offline ──")
    texto = (PUBLICO / "sw.js").read_text(encoding="utf-8")
    listados = re.findall(r'"\./([^"]+\.(?:js|css|json|png|svg|woff2|webmanifest|html))"', texto)
    faltam = [f for f in listados if not (PUBLICO / f).exists()]
    checar(bool(listados) and not faltam, f"sw.js: os {len(listados)} arquivos do pré-cache existem" + (f" (faltam: {faltam})" if faltam else ""))
    js = {str(p.relative_to(PUBLICO)) for p in (PUBLICO / "js").rglob("*.js")}
    sobram = sorted(js - set(listados))
    checar(not sobram, "sw.js: todo módulo JS do site está no pré-cache" + (f" (fora da lista: {sobram})" if sobram else ""))
    versao = re.search(r'const VERSAO = "([^"]+)"', texto).group(1)

    erros: list[str] = []
    vigiar_console(page, erros)
    page.goto(f"{base}/#/hoje", wait_until="networkidle")
    # `ready` nunca rejeita: sem o limite, um registro que falhasse penduraria a suíte.
    pronto = page.evaluate(
        "Promise.race([navigator.serviceWorker.ready.then(() => true), new Promise(r => setTimeout(() => r(false), 15000))])"
    )
    if not checar(pronto, "o service worker instala e fica ativo (em até 15 s)"):
        return
    # `ready` resolve mesmo com o pré-cache vazio: o que prova é o cache conter cada arquivo da lista.
    guardados = page.evaluate(
        "caches.open(%s).then(c => c.keys()).then(ks => ks.map(r => new URL(r.url).pathname))" % json.dumps(versao)
    )
    ausentes = [f for f in listados if not any(g.endswith("/" + f) for g in guardados)]
    checar(
        not ausentes and any(g.endswith("/js/app.js") for g in guardados),
        f"o cache '{versao}' contém os {len(listados)} arquivos da lista, a começar por js/app.js"
        + (f" (ausentes: {ausentes[:4]})" if ausentes else ""),
    )

    # Offline de verdade: com o worker no controle, recarregar sem rede tem de abrir.
    page.reload(wait_until="networkidle")
    page.wait_for_function("navigator.serviceWorker.controller !== null", timeout=8000)
    ctx.set_offline(True)
    try:
        page.reload(wait_until="load")
        esperar_tela(page, ".missoes")
        checar(TITULOS_DAS_ETAPAS[0] in page.inner_text("h1"), "offline: a tela Hoje abre e mostra a etapa")
        page.goto(f"{base}/#/licao/P1", wait_until="load")
        page.wait_for_selector("#conteudo .alt, #conteudo #seguir", timeout=8000)
        checar(page.locator("#conteudo .alt, #conteudo #seguir").count() >= 1, "offline: uma lição abre")
        page.goto(f"{base}/#/calculos/schofield", wait_until="load")
        esperar_tela(page, ".passos")
        checar(page.locator(".passos li").count() >= 3, "offline: uma calculadora abre")
    finally:
        ctx.set_offline(False)
    graves = [e for e in erros if "favicon" not in e.lower() and "ERR_INTERNET_DISCONNECTED" not in e]
    checar(not graves, f"sem erros no console{'' if not graves else ': ' + ' | '.join(graves[:3])}")


def cabecalho_320(page: Page, base: str) -> None:
    """O celular mais estreito: o defeito do cabeçalho apareceu em 390 px e piora abaixo disso."""
    print("\n── 320 px ──")
    erros: list[str] = []
    vigiar_console(page, erros)
    for rota in ("hoje", "trilha", "painel", "config", "calculos", "jogos", "chefao"):
        page.goto(f"{base}/#/{rota}", wait_until="networkidle")
        page.wait_for_timeout(250)
        sem_transbordo(page, f"320 px, tela {rota}")
    page.goto(f"{base}/#/trilha", wait_until="networkidle")
    cortados = page.evaluate(
        """[...document.querySelectorAll('.no-txt, .no-sub')].filter(t => {
          const r = t.getBoundingClientRect(); return r.right > window.innerWidth + 1; }).length"""
    )
    checar(cortados == 0, "320 px: nenhum título da trilha passa da borda")
    cab = page.evaluate("(() => { const r = document.getElementById('btn-tema').getBoundingClientRect(); return r.right <= window.innerWidth; })()")
    checar(cab, "320 px: o botão de tema continua dentro da tela")
    graves = [e for e in erros if "favicon" not in e.lower()]
    checar(not graves, f"sem erros no console{'' if not graves else ': ' + ' | '.join(graves[:3])}")


def varredura_do_conteudo(page: Page, base: str, rotulo: str) -> None:
    """Abre tudo o que o conteúdo criou: as 25 lições (uma por módulo), os 27 casos, as 32 tabelas, os
    5 chefões e os 25 conjuntos de questões. Console limpo, sem NaN, sem transbordo."""
    print(f"\n── varredura do conteúdo ({rotulo}) ──")
    erros: list[str] = []
    vigiar_console(page, erros)
    page.goto(f"{base}/#/hoje", wait_until="networkidle")
    ids = page.evaluate(
        """async (base) => {
          const { conteudo } = await import(base + '/js/content.js');
          const c = await conteudo();
          return { modulos: c.modulos.map(m => m.id), disponiveis: c.modulos.filter(m => m.disponivel).map(m => m.id),
                   casos: c.casos.map(x => x.id), ligar: c.ligar.map(x => x.id), chefoes: c.chefoes.map(x => x.id) };
        }""",
        base,
    )
    problemas: list[str] = []

    def sujo(onde: str) -> None:
        t = page.inner_text("#conteudo")
        for ruim in ("NaN", "undefined", "[object", "null"):
            if ruim in t:
                problemas.append(f"{onde}: aparece '{ruim}'")
        larg = page.evaluate("[document.documentElement.scrollWidth, window.innerWidth]")
        if larg[0] > larg[1]:
            problemas.append(f"{onde}: rolagem horizontal ({larg[0]} > {larg[1]})")

    # as lições: cada uma até a Feynman, e os diagramas que ela traz
    declarados = diagramas_declarados()
    divergentes = []
    sem_fim = []
    total_vistos = 0
    for mod in ids["modulos"]:
        vistos: set = set()
        completar_licao(page, base, mod, diagramas=vistos)
        total_vistos += len(vistos)
        if vistos != set(declarados.get(mod, [])):
            divergentes.append(f"{mod}: declara {sorted(declarados.get(mod, []))}, a tela mostrou {sorted(vistos)}")
        if not page.locator("#feyn").count():
            sem_fim.append(mod)
        sujo(f"lição {mod}")
    checar(not sem_fim, f"as {len(ids['modulos'])} lições chegam ao fim" + (f" (travaram: {sem_fim})" if sem_fim else ""))
    checar(
        not divergentes and total_vistos == sum(len(v) for v in declarados.values()),
        f"cada lição mostra exatamente os diagramas que o JSON declara ({total_vistos} no total)"
        + (f": {divergentes[:3]}" if divergentes else ""),
    )

    # os conjuntos de questões
    for mod in ids["modulos"]:
        page.goto(f"{base}/#/questoes/{mod}", wait_until="networkidle")
        page.wait_for_selector("#conteudo .alt, #conteudo .vazio", timeout=8000)
        if not page.locator("#conteudo .alt").count():
            problemas.append(f"questões {mod}: vazio")
        sujo(f"questões {mod}")
    for trilha in ("prematuro", "neuro", "fc", "figado"):
        page.goto(f"{base}/#/questoes/preteste-{trilha}", wait_until="networkidle")
        page.wait_for_selector("#conteudo .alt, #conteudo .vazio", timeout=8000)
        if not page.locator("#conteudo .alt").count():
            problemas.append(f"pré-teste {trilha}: vazio")
        sujo(f"pré-teste {trilha}")

    # chefões: abrem e mostram a primeira questão
    for cid in ids["chefoes"]:
        page.goto(f"{base}/#/chefao/{cid}/comecar", wait_until="networkidle")
        page.wait_for_selector("#conteudo .alt, #conteudo .vazio", timeout=8000)
        if not page.locator("#relogio").count():
            problemas.append(f"chefão {cid}: sem relógio (rota {page.evaluate('location.hash')})")
        sujo(f"chefão {cid}")

    # casos, até o fecho
    for caso in ids["casos"]:
        page.goto(f"{base}/#/jogos/caso/{caso}", wait_until="networkidle")
        page.wait_for_selector("[data-i], .resultado", timeout=8000)
        for _ in range(14):
            if page.locator(".resultado").count():
                break
            op = page.locator("[data-i]:not([disabled])")
            if op.count():
                op.first.click()
                page.wait_for_timeout(60)
                continue
            seguir = page.locator("#seguir")
            if seguir.count():
                seguir.click()
                page.wait_for_timeout(60)
                continue
            break
        if not page.locator(".resultado").count():
            problemas.append(f"caso {caso}: não chegou ao fecho")
        sujo(f"caso {caso}")

    # tabelas de ligar, até o fim, com os pares certos
    for tab in ids["ligar"]:
        page.goto(f"{base}/#/jogos/ligar/{tab}", wait_until="networkidle")
        page.wait_for_selector("[data-lado='e']", timeout=8000)
        for _ in range(20):
            if page.locator("#denovo").count():
                break
            esquerda = page.locator("[data-lado='e']:not([disabled])")
            if not esquerda.count():
                break
            k = esquerda.first.get_attribute("data-k")
            esquerda.first.click()
            page.locator(f"[data-lado='d'][data-k='{k}']").click()
            page.wait_for_timeout(40)
        if not page.locator("#denovo").count():
            problemas.append(f"ligar {tab}: não terminou")
        sujo(f"ligar {tab}")

    # as telas do aplicativo
    for rota in ("hoje", "trilha", "flashcards", "calculos", "chefao", "jogos", "jogos/vf", "jogos/numero",
                 "jogos/ligar", "jogos/caso", "painel", "erros", "atencao", "config", "questoes/erros"):
        page.goto(f"{base}/#/{rota}", wait_until="networkidle")
        page.wait_for_timeout(250)
        sujo(f"tela {rota}")

    checar(not problemas, f"varredura: {len(ids['modulos'])} lições, {len(ids['casos'])} casos, {len(ids['ligar'])} tabelas, {len(ids['chefoes'])} chefões sem NaN, sem transbordo, sem travar" + (f": {problemas[:4]}" if problemas else ""))
    graves = [e for e in erros if "favicon" not in e.lower()]
    checar(not graves, f"sem erros no console{'' if not graves else ': ' + ' | '.join(graves[:3])}")


def foto(page: Page, nome: str) -> None:
    CAPTURAS.mkdir(exist_ok=True)
    page.wait_for_timeout(500)  # deixa as animações de entrada terminarem
    page.screenshot(path=str(CAPTURAS / f"{nome}.png"), full_page=False)


def so_blocos() -> set[str] | None:
    """--so=modos_de_data,service_worker roda só esses blocos (útil no ensaio com subpasta)."""
    for arg in sys.argv[1:]:
        if arg.startswith("--so="):
            return {x for x in arg[5:].split(",") if x}
    return None


def main() -> int:
    fotos = "--fotos" in sys.argv
    escolhidos = so_blocos()
    if BASE_EXTERNA:
        servidor, base = None, BASE_EXTERNA
        print(f"testando o site publicado em {base}")
    else:
        servidor, base = servir()
    if SUBPASTA:
        print(f"servindo na subpasta {SUBPASTA}: {base}")

    def bloco(navegador, nome: str, fn, viewport: dict, *extra, com_ctx: bool = False, **opcoes) -> None:
        """Roda um bloco isolado: se ele lançar (um seletor que não aparece, por exemplo), a falha
        vira uma linha do resumo e a rodada segue para os blocos seguintes."""
        if escolhidos is not None and nome not in escolhidos:
            return
        ctx = navegador.new_context(viewport=viewport, locale="pt-BR", **opcoes)
        try:
            pagina = ctx.new_page()
            (fn(ctx, pagina, base, *extra) if com_ctx else fn(pagina, base, *extra))
        except Exception as exc:  # noqa: BLE001 — o objetivo é justamente não perder o resumo
            primeira = str(exc).strip().splitlines()[0] if str(exc).strip() else type(exc).__name__
            falhou(f"{nome} ({viewport['width']}px) quebrou antes de terminar: {type(exc).__name__}: {primeira[:200]}")
        finally:
            ctx.close()

    try:
        with sync_playwright() as pw:
            navegador = pw.chromium.launch()
            tamanhos = (("celular", CELULAR), ("desktop", DESKTOP))
            for rotulo, vp in tamanhos:
                bloco(navegador, "fluxo", fluxo, vp, rotulo, fotos, accept_downloads=True)
            for rotulo, vp in tamanhos:
                bloco(navegador, "chefao_jogos_e_calculos", chefao_jogos_e_calculos, vp, rotulo, fotos and rotulo == "celular")
            for rotulo, vp in tamanhos:
                bloco(navegador, "modos_de_data", modos_de_data, vp, rotulo, fotos)
                bloco(navegador, "lista_herdada", lista_herdada, vp, rotulo, fotos)
                # movimento reduzido: o site respeita, e a varredura (25 lições) roda bem mais rápido
                bloco(navegador, "varredura_do_conteudo", varredura_do_conteudo, vp, rotulo, reduced_motion="reduce")
            bloco(navegador, "service_worker", service_worker, CELULAR, com_ctx=True)
            bloco(navegador, "cabecalho_320", cabecalho_320, {"width": 320, "height": 640})
            bloco(navegador, "sem_armazenamento", sem_armazenamento, CELULAR)
            bloco(navegador, "resiliencia_do_progresso", resiliencia_do_progresso, CELULAR)

            # Navegador embutido de app: o progresso pode sumir ao fechar a janela.
            ua_app = (
                "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) "
                "AppleWebKit/605.1.15 [FBAN/FBIOS;FBAV/450.0]"
            )
            ua_safari = (
                "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) "
                "AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1"
            )

            def embutido(page: Page, base_: str, ua_esperado: bool, nome_ua: str) -> None:
                page.goto(f"{base_}/#/hoje", wait_until="networkidle")
                page.wait_for_timeout(400)
                tem = page.locator("#aviso-embutido").count() > 0
                checar(
                    tem is ua_esperado,
                    f"{nome_ua}: {'avisa para abrir no navegador' if ua_esperado else 'não mostra aviso desnecessário'}",
                )

            if escolhidos is None or "navegador_embutido" in escolhidos:
                print("\n── navegador embutido de aplicativo ──")
                bloco(navegador, "navegador_embutido", embutido, CELULAR, True, "WebView do Facebook", user_agent=ua_app)
                bloco(navegador, "navegador_embutido", embutido, CELULAR, False, "Safari", user_agent=ua_safari)
            navegador.close()
    finally:
        if servidor is not None:
            servidor.shutdown()

    if escolhidos is None:
        # Um bloco que morre cedo reporta menos "✓" sem que nada falhe: o total tem de bater.
        if len(passos) != VERIFICACOES_ESPERADAS:
            falhas.append(f"esperava {VERIFICACOES_ESPERADAS} verificações e rodaram {len(passos)}")
    print(f"\n{len(passos)} verificações passaram, {len(falhas)} falharam")
    if falhas:
        for f in falhas:
            print(f"  ✗ {f}")
        return 1
    if fotos:
        print(f"capturas em {CAPTURAS}")
    print("✓ navegador ok")
    return 0


if __name__ == "__main__":
    sys.exit(main())
