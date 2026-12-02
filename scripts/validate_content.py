#!/usr/bin/env python3
"""Validação do conteúdo do site.

Confere, em todos os JSON de docs/data/:
  - IDs únicos em cada coleção e entre coleções;
  - toda questão com 5 alternativas e exatamente 1 correta;
  - justificativa e fonte preenchidas;
  - toda fonte com `tipo` (slide, artigo ou exercicio) e apontando para arquivo
    e página que existem em material-texto/ (a página é a do PDF, capa = 1);
  - que algum termo do item aparece na página citada — se não aparece, é ERRO,
    porque é assim que uma citação deslocada passa batida;
  - página de imagem (sem texto extraído) só passa se o item trouxer
    `confirmado_em_imagem: true`, e então sai como aviso para conferência;
  - nenhum campo obrigatório vazio;
  - referências cruzadas (módulo, ambiguidade, pré-teste, missões) resolvidas;
  - nenhuma alternativa com marcação de negrito, que entregaria o gabarito.

Uso: python3 scripts/validate_content.py
"""

import json
import re
import sys
import unicodedata
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
DADOS = RAIZ / "docs" / "data"
MATERIAL = RAIZ / "material-texto"

TRILHAS = ("prematuro", "neuro", "fc", "figado")
TIPOS_FONTE = ("slide", "artigo", "exercicio")
TRILHAS_OU_NULO = TRILHAS + (None,)

erros: list[str] = []
avisos: list[str] = []


def erro(msg: str) -> None:
    erros.append(msg)


def aviso(msg: str) -> None:
    avisos.append(msg)


def ler(nome: str):
    caminho = DADOS / nome
    if not caminho.exists():
        erro(f"{nome}: arquivo não encontrado")
        return None
    try:
        return json.loads(caminho.read_text(encoding="utf-8"))
    except json.JSONDecodeError as e:
        erro(f"{nome}: JSON inválido — {e}")
        return None


def paginas_do_material() -> dict[str, dict[int, str]]:
    """{arquivo: {pagina: texto}} a partir de material-texto/*.txt."""
    mapa: dict[str, dict[int, str]] = {}
    for arq in sorted(MATERIAL.glob("*.txt")):
        bruto = arq.read_text(encoding="utf-8", errors="replace")
        partes = re.split(r"=== p(\d+) ===", bruto)
        mapa[arq.stem] = {
            int(num): texto for num, texto in zip(partes[1::2], partes[2::2])
        }
    return mapa


def sem_acento(t: str) -> str:
    return "".join(
        c for c in unicodedata.normalize("NFD", t.lower()) if unicodedata.category(c) != "Mn"
    )


PARADAS = set(
    """a o e de da do das dos em no na nos nas um uma uns umas por para com que se ao aos
    as os mais menos como qual quais quando onde pelo pela sobre entre ser sao e ou nao
    seu sua seus suas este esta isso aquilo ja tambem apenas deve devem pode podem""".split()
)


def termos(texto: str) -> set[str]:
    bruto = sem_acento(re.sub(r"[^\wÀ-ÿ,. ]", " ", texto))
    saida = set()
    for palavra in re.split(r"[\s,]+", bruto):
        palavra = palavra.strip(".")
        if not palavra or palavra in PARADAS:
            continue
        if len(palavra) >= 5 or re.search(r"\d", palavra):
            saida.add(palavra)
    return saida


def numeros_do_texto(texto: str) -> set[str]:
    """Números com decimal ou de 3+ dígitos ('1,65', '508'), sem ponto de milhar; ponto decimal vale como vírgula.
    Inteiros curtos (4:1, 'p. 50', '3 meses') dariam ruído demais para valer a conferência."""
    saida = set()
    for tok in re.findall(r"\d+(?:[.,]\d+)*", texto):
        tok = re.sub(r"(?<=\d)\.(?=\d{3}\b)", "", tok)  # 1.840 -> 1840
        tok = re.sub(r"(?<=\d)\.(?=\d)", ",", tok)  # os slides escrevem 1.65 onde o item escreve 1,65
        if re.fullmatch(r"(19|20)\d\d", tok):
            continue  # anos citados em referências
        if "," in tok or len(tok) >= 3:
            saida.add(tok)
    return saida


MAX_PAGINAS_POR_FONTE = 3
# teto de páginas de um caso clínico (fonte + fontes_extra): acima disso o caso cobre material demais e deve ser dividido
MAX_PAGINAS_POR_CASO = 6
# Número do item ausente do texto extraído das páginas citadas, sem marca de imagem.
# Ligado como aviso: gera ruído com valores hipotéticos de caso, contas derivadas e milhares escritos
# de outro jeito no PDF. Só vira erro depois de limpar a lista.
NUMEROS_SEM_LASTRO_SAO_ERRO = False


def checar_fonte(rotulo: str, fonte, paginas, texto_do_item: str, confirmado=False) -> None:
    """`confirmado`: o item declarou `confirmado_em_imagem` (alguém abriu o PDF e viu).
    Vale `true` ou uma lista de páginas (a marca por página, para listas mistas).

    `fonte.pagina` é um inteiro ou uma lista de até três inteiros distintos. Com lista,
    toda página tem de existir e o termo do item tem de aparecer em pelo menos uma."""
    if not isinstance(fonte, dict) or not fonte.get("arquivo") or not fonte.get("pagina"):
        erro(f"{rotulo}: fonte ausente ou incompleta")
        return
    if fonte.get("tipo") not in TIPOS_FONTE:
        erro(f"{rotulo}: fonte.tipo deve ser slide, artigo ou exercicio (veio {fonte.get('tipo')!r})")
    arquivo = fonte["arquivo"]
    pagina = fonte["pagina"]
    if arquivo not in paginas:
        erro(f"{rotulo}: fonte aponta para '{arquivo}', que não existe em material-texto/")
        return
    lista = pagina if isinstance(pagina, list) else [pagina]
    if isinstance(pagina, list):
        if len(lista) > MAX_PAGINAS_POR_FONTE:
            erro(f"{rotulo}: fonte lista {len(lista)} páginas; o máximo é {MAX_PAGINAS_POR_FONTE} (divida o item)")
            return
        if len(set(map(repr, lista))) != len(lista):
            erro(f"{rotulo}: fonte repete página na lista {lista!r}")
            return
    if any(not isinstance(p, int) or isinstance(p, bool) for p in lista):
        erro(f"{rotulo}: fonte.pagina deve ser inteiro ou lista de inteiros (veio {pagina!r})")
        return
    inexistentes = [p for p in lista if p not in paginas[arquivo]]
    if inexistentes:
        erro(f"{rotulo}: {arquivo} tem {len(paginas[arquivo])} páginas e a fonte cita a página {inexistentes[0]!r}")
        return
    do_item = termos(texto_do_item)
    # A marca excusa a página que depende da imagem, nunca as páginas com texto da mesma lista.
    # `true`: com uma página só, é ela; com lista, só as quase vazias.
    # Lista de páginas (ex.: [7]): exatamente essas, qualquer que seja o tamanho do texto.
    if isinstance(confirmado, list):
        if any(not isinstance(m, int) or isinstance(m, bool) for m in confirmado):
            erro(f"{rotulo}: confirmado_em_imagem como lista deve conter só números de página (veio {confirmado!r})")
            return
        fora = [m for m in confirmado if m not in lista]
        if fora:
            erro(f"{rotulo}: confirmado_em_imagem cita a p. {fora[0]}, que não está em fonte.pagina {lista!r}")
            return
        marcadas = set(confirmado)
    elif confirmado is None or isinstance(confirmado, bool):
        marcadas = None
    else:
        erro(f"{rotulo}: confirmado_em_imagem deve ser true ou uma lista de páginas (veio {confirmado!r})")
        return
    unica = len(lista) == 1
    if confirmado is True and not unica and all(len(paginas[arquivo][q].strip()) >= 15 for q in lista):
        aviso(
            f"{rotulo}: confirmado_em_imagem sem efeito em {arquivo} pp. {', '.join(map(str, lista))}: "
            "nenhuma é página quase vazia, então a marca true não excusa nada; use a lista de páginas de imagem ou tire a marca"
        )
    exigem_termo = []
    for p in lista:
        conteudo = paginas[arquivo][p].strip()
        quase_vazia = len(conteudo) < 15
        if marcadas is not None:
            excusada = p in marcadas
        else:
            excusada = bool(confirmado) and (unica or quase_vazia)
        if excusada:
            # O aviso é a trilha de auditoria: lista toda página em que olhos substituíram o texto.
            tipo = "página de imagem" if quase_vazia else "página com figura ou tabela em imagem"
            aviso(f"{rotulo}: {arquivo} p. {p} é {tipo}, confirmada à mão (confirmado_em_imagem)")
        elif quase_vazia:
            erro(
                f"{rotulo}: {arquivo} p. {p} é página de imagem (sem texto extraído); "
                "abra o PDF e, se o item confere, marque 'confirmado_em_imagem': true"
            )
            return
        else:
            exigem_termo.append((p, conteudo))
    # Número do item que nenhuma página citada traz no texto extraído só pode vir de imagem:
    # então alguém tem de ter olhado a página (confirmado_em_imagem) — ou o número está errado.
    ausentes = sorted(numeros_do_texto(texto_do_item) - set().union(*(numeros_do_texto(paginas[arquivo][p]) for p in lista)))
    if ausentes and not any(
        (p in marcadas) if marcadas is not None else (bool(confirmado) and (unica or len(paginas[arquivo][p].strip()) < 15))
        for p in lista
    ):
        aviso_ou_erro = erro if NUMEROS_SEM_LASTRO_SAO_ERRO else aviso
        aviso_ou_erro(
            f"{rotulo}: número sem lastro no texto: {', '.join(ausentes)} ausente(s) do texto de {arquivo} "
            f"p. {', '.join(map(str, lista))} e sem confirmado_em_imagem: confira a página renderizada"
        )
    if not exigem_termo:
        return
    if confirmado:
        # a marca existe: cada página com texto que ela não excusa precisa do termo
        for p, c in exigem_termo:
            if not termos(c) & do_item:
                erro(f"{rotulo}: nenhum termo em comum com {arquivo} p. {p} — a página citada provavelmente está errada")
        return
    if any(termos(c) & do_item for _, c in exigem_termo):
        return
    onde = f"p. {lista[0]}" if len(lista) == 1 else f"pp. {', '.join(map(str, lista))}"
    erro(f"{rotulo}: nenhum termo em comum com {arquivo} {onde} — a página citada provavelmente está errada")


def vazio(v) -> bool:
    return v is None or (isinstance(v, str) and not v.strip()) or (isinstance(v, (list, dict)) and not v)


def main() -> int:
    paginas = paginas_do_material()
    if not paginas:
        erro("material-texto/ está vazio: sem como conferir as fontes")

    modulos = ler("modulos.json") or []
    etapas = ler("etapas.json") or []
    flashcards = ler("flashcards.json") or []
    questoes = ler("questoes.json") or []
    ambiguidades = ler("ambiguidades.json") or []
    badges = ler("badges.json") or []
    chefoes = ler("chefoes.json") or []
    vf = ler("vf.json") or []
    numeros = ler("numeros.json") or []
    ligar = ler("ligar.json") or []
    casos = ler("casos.json") or []

    ids_modulo = {m["id"] for m in modulos}
    ids_amb = {a["id"] for a in ambiguidades}
    ids_questao = {q["id"] for q in questoes}
    todos_ids: dict[str, str] = {}

    def registrar(colecao: str, item_id: str) -> None:
        if item_id in todos_ids:
            erro(f"id repetido: '{item_id}' em {colecao} e em {todos_ids[item_id]}")
        else:
            todos_ids[item_id] = colecao

    # ── módulos ──
    for m in modulos:
        rot = f"modulos.json[{m.get('id','?')}]"
        registrar("modulos.json", m["id"])
        for campo in ("trilha", "titulo", "prioridade", "duracao_min"):
            if vazio(m.get(campo)):
                erro(f"{rot}: campo '{campo}' vazio")
        if m.get("prioridade") not in ("E", "I", "C"):
            erro(f"{rot}: prioridade deve ser E, I ou C")
        if m.get("trilha") not in TRILHAS:
            erro(f"{rot}: trilha deve ser prematuro, neuro, fc ou figado")
        if not m.get("disponivel") and vazio(m.get("chega")):
            erro(f"{rot}: módulo indisponível precisa do campo 'chega'")

    # ── ambiguidades ──
    for a in ambiguidades:
        rot = f"ambiguidades.json[{a.get('id','?')}]"
        registrar("ambiguidades.json", a["id"])
        for campo in ("titulo", "resumo", "lados", "fontes"):
            if vazio(a.get(campo)):
                erro(f"{rot}: campo '{campo}' vazio")
        for f in a.get("fontes", []):
            checar_fonte(rot, f, paginas, a.get("resumo", "") + " " + " ".join(a.get("lados", [])), (f.get("confirmado_em_imagem") or a.get("confirmado_em_imagem")))

    ids_chefao = {x["id"] for x in chefoes}
    ids_badge = {b["id"] for b in badges}
    for x in chefoes:
        rot = f"chefoes.json[{x.get('id','?')}]"
        registrar("chefoes.json", x["id"])
        for campo in ("titulo", "questoes", "minutos", "aprovacao", "badge", "desc"):
            if vazio(x.get(campo)):
                erro(f"{rot}: campo '{campo}' vazio")
        if x.get("trilha") not in TRILHAS_OU_NULO:
            erro(f"{rot}: trilha deve ser prematuro, neuro, fc, figado ou null")
        if not isinstance(x.get("questoes"), int) or x["questoes"] < 1:
            erro(f"{rot}: 'questoes' deve ser um inteiro positivo")

    for b in badges:
        registrar("badges.json", b["id"])
        if vazio(b.get("titulo")) or vazio(b.get("desc")):
            erro(f"badges.json[{b['id']}]: título ou descrição vazios")

    for x in chefoes:
        if x.get("badge") and x["badge"] not in ids_badge:
            erro(f"chefoes.json[{x['id']}]: conquista '{x['badge']}' não existe em badges.json")
        disponiveis = [
            q for q in questoes
            if (mod := next((m for m in modulos if m["id"] == q["modulo"]), None))
            and mod.get("disponivel")
            and (not x.get("trilha") or mod["trilha"] == x["trilha"])
        ]
        if len(disponiveis) < x.get("questoes", 0):
            aviso(
                f"chefoes.json[{x['id']}]: só há {len(disponiveis)} questões liberadas para "
                f"{x['questoes']} pedidas — o chefão aparece bloqueado até o conteúdo chegar"
            )

    # ── flashcards ──
    for f in flashcards:
        rot = f"flashcards.json[{f.get('id','?')}]"
        registrar("flashcards.json", f["id"])
        for campo in ("modulo", "tipo", "prioridade", "frente", "verso"):
            if vazio(f.get(campo)):
                erro(f"{rot}: campo '{campo}' vazio")
        if f.get("modulo") not in ids_modulo:
            erro(f"{rot}: módulo '{f.get('modulo')}' não existe")
        if f.get("prioridade") not in ("E", "I", "C"):
            erro(f"{rot}: prioridade deve ser E, I ou C")
        if f.get("ambiguidade") and f["ambiguidade"] not in ids_amb:
            erro(f"{rot}: ambiguidade '{f['ambiguidade']}' não existe")
        checar_fonte(rot, f.get("fonte"), paginas, f"{f.get('frente','')} {f.get('verso','')}", f.get("confirmado_em_imagem"))

    # ── questões ──
    for q in questoes:
        rot = f"questoes.json[{q.get('id','?')}]"
        registrar("questoes.json", q["id"])
        for campo in ("modulo", "tema", "subtema", "prioridade", "enunciado", "justificativa"):
            if vazio(q.get(campo)):
                erro(f"{rot}: campo '{campo}' vazio")
        if q.get("modulo") not in ids_modulo:
            erro(f"{rot}: módulo '{q.get('modulo')}' não existe")
        if q.get("prioridade") not in ("E", "I", "C"):
            erro(f"{rot}: prioridade deve ser E, I ou C")
        if q.get("dificuldade") not in (1, 2, 3):
            erro(f"{rot}: dificuldade deve ser 1, 2 ou 3")

        alts = q.get("alternativas") or []
        if len(alts) != 5:
            erro(f"{rot}: tem {len(alts)} alternativas, deveriam ser 5")
        for i, a in enumerate(alts):
            if vazio(a):
                erro(f"{rot}: alternativa {'ABCDE'[i]} vazia")
            if "**" in a:
                erro(f"{rot}: alternativa {'ABCDE'[i]} tem negrito, o que entrega o gabarito")
        if len(set(alts)) != len(alts):
            erro(f"{rot}: alternativas repetidas")

        correta = q.get("correta")
        if not isinstance(correta, int) or not 0 <= correta < len(alts):
            erro(f"{rot}: campo 'correta' fora da faixa das alternativas")
        else:
            erradas = q.get("porque_erradas") or {}
            for chave, txt in erradas.items():
                if not chave.isdigit() or not 0 <= int(chave) < len(alts):
                    erro(f"{rot}: porque_erradas tem a chave '{chave}', fora da faixa")
                elif int(chave) == correta:
                    erro(f"{rot}: porque_erradas explica a alternativa correta")
                elif vazio(txt):
                    erro(f"{rot}: porque_erradas['{chave}'] vazio")

        el = q.get("elaboracao")
        if el:
            if vazio(el.get("pergunta")) or vazio(el.get("justificativa")):
                erro(f"{rot}: elaboração sem pergunta ou sem justificativa")
            ops = el.get("opcoes") or []
            if len(ops) < 2:
                erro(f"{rot}: elaboração precisa de ao menos 2 opções")
            if not isinstance(el.get("correta"), int) or not 0 <= el["correta"] < len(ops):
                erro(f"{rot}: elaboração com 'correta' fora da faixa")

        if q.get("ambiguidade") and q["ambiguidade"] not in ids_amb:
            erro(f"{rot}: ambiguidade '{q['ambiguidade']}' não existe")
        checar_fonte(rot, q.get("fonte"), paginas, f"{q.get('enunciado','')} {q.get('justificativa','')}", q.get("confirmado_em_imagem"))

    # ── lições ──
    ids_bloco: set[str] = set()
    for m in modulos:
        arquivo = DADOS / "licoes" / f"{m['id']}.json"
        if not arquivo.exists():
            if m.get("disponivel"):
                erro(f"licoes/{m['id']}.json: módulo marcado como disponível, mas sem lição")
            continue
        try:
            licao = json.loads(arquivo.read_text(encoding="utf-8"))
        except json.JSONDecodeError as e:
            erro(f"licoes/{m['id']}.json: JSON inválido — {e}")
            continue
        rot0 = f"licoes/{m['id']}.json"
        if licao.get("id") != m["id"]:
            erro(f"{rot0}: campo 'id' não bate com o nome do arquivo")
        if vazio(licao.get("blocos")):
            erro(f"{rot0}: sem blocos")
        if vazio(licao.get("feynman")):
            erro(f"{rot0}: sem checklist da técnica Feynman")
        for qid in licao.get("preteste", []):
            if qid not in ids_questao:
                erro(f"{rot0}: pré-teste aponta para a questão '{qid}', que não existe")
        for b in licao.get("blocos", []):
            rot = f"{rot0}[{b.get('id','?')}]"
            if b.get("id") in ids_bloco:
                erro(f"{rot}: id de bloco repetido")
            ids_bloco.add(b.get("id"))
            if vazio(b.get("titulo")) or vazio(b.get("pontos")):
                erro(f"{rot}: título ou pontos vazios")
            if b.get("prioridade") and b["prioridade"] not in ("E", "I", "C"):
                erro(f"{rot}: prioridade deve ser E, I ou C")
            if b.get("ambiguidade") and b["ambiguidade"] not in ids_amb:
                erro(f"{rot}: ambiguidade '{b['ambiguidade']}' não existe")
            ch = b.get("checagem")
            if ch:
                alts = ch.get("alternativas") or []
                if len(alts) < 2:
                    erro(f"{rot}: checagem com menos de 2 alternativas")
                if not isinstance(ch.get("correta"), int) or not 0 <= ch["correta"] < len(alts):
                    erro(f"{rot}: checagem com 'correta' fora da faixa")
                if vazio(ch.get("justificativa")):
                    erro(f"{rot}: checagem sem justificativa")
                for i, a in enumerate(alts):
                    if "**" in a:
                        erro(f"{rot}: alternativa {'ABCDE'[i]} da checagem tem negrito, o que entrega o gabarito")
                if ch.get("fonte"):
                    checar_fonte(f"{rot}.checagem", ch["fonte"], paginas, ch.get("justificativa", ""), ch.get("confirmado_em_imagem"))
            texto = " ".join(b.get("pontos", [])) + " " + " ".join(b.get("cuidado", []) or [])
            checar_fonte(rot, b.get("fonte"), paginas, texto, b.get("confirmado_em_imagem"))

    # ── mini-jogos ──
    for a in vf:
        rot = f"vf.json[{a.get('id','?')}]"
        registrar("vf.json", a["id"])
        for campo in ("modulo", "prioridade", "afirmacao", "explicacao"):
            if vazio(a.get(campo)):
                erro(f"{rot}: campo '{campo}' vazio")
        if a.get("modulo") not in ids_modulo:
            erro(f"{rot}: módulo '{a.get('modulo')}' não existe")
        if a.get("prioridade") not in ("E", "I", "C"):
            erro(f"{rot}: prioridade deve ser E, I ou C")
        if not isinstance(a.get("verdadeiro"), bool):
            erro(f"{rot}: campo 'verdadeiro' precisa ser true ou false")
        if "**" in (a.get("afirmacao") or ""):
            erro(f"{rot}: a afirmação tem negrito, o que destaca a parte decisiva e entrega a resposta")
        if a.get("ambiguidade") and a["ambiguidade"] not in ids_amb:
            erro(f"{rot}: ambiguidade '{a['ambiguidade']}' não existe")
        checar_fonte(rot, a.get("fonte"), paginas, f"{a.get('afirmacao','')} {a.get('explicacao','')}", a.get("confirmado_em_imagem"))
    verdadeiras = sum(1 for a in vf if a.get("verdadeiro"))
    if vf and not 0.35 <= verdadeiras / len(vf) <= 0.65:
        aviso(
            f"vf.json: {verdadeiras} de {len(vf)} afirmações são verdadeiras — "
            "um desequilíbrio grande ensina a chutar pelo padrão, não pelo conteúdo"
        )

    for n in numeros:
        rot = f"numeros.json[{n.get('id','?')}]"
        registrar("numeros.json", n["id"])
        for campo in ("modulo", "prioridade", "pergunta", "resposta", "explicacao"):
            if vazio(n.get(campo)):
                erro(f"{rot}: campo '{campo}' vazio")
        if n.get("modulo") not in ids_modulo:
            erro(f"{rot}: módulo '{n.get('modulo')}' não existe")
        if n.get("prioridade") not in ("E", "I", "C"):
            erro(f"{rot}: prioridade deve ser E, I ou C")
        dist = n.get("distratores") or []
        if len(dist) != 3:
            erro(f"{rot}: tem {len(dist)} distratores, deveriam ser 3")
        if n.get("resposta") in dist:
            erro(f"{rot}: a resposta certa aparece também entre os distratores")
        if len(set(dist)) != len(dist):
            erro(f"{rot}: distratores repetidos")
        for d in dist:
            if vazio(d):
                erro(f"{rot}: distrator vazio")
        if n.get("ambiguidade") and n["ambiguidade"] not in ids_amb:
            erro(f"{rot}: ambiguidade '{n['ambiguidade']}' não existe")
        checar_fonte(rot, n.get("fonte"), paginas, f"{n.get('pergunta','')} {n.get('explicacao','')}", n.get("confirmado_em_imagem"))

    for t in ligar:
        rot = f"ligar.json[{t.get('id','?')}]"
        registrar("ligar.json", t["id"])
        for campo in ("titulo", "trilha", "prioridade", "pares"):
            if vazio(t.get(campo)):
                erro(f"{rot}: campo '{campo}' vazio")
        if t.get("trilha") not in TRILHAS:
            erro(f"{rot}: trilha deve ser prematuro, neuro, fc ou figado")
        pares = t.get("pares") or []
        if len(pares) < 4:
            erro(f"{rot}: só {len(pares)} pares — a tabela fica fácil demais com menos de 4")
        esquerdas = [x.get("esquerda") for x in pares]
        direitas = [x.get("direita") for x in pares]
        for lado, lista in (("esquerda", esquerdas), ("direita", direitas)):
            if any(vazio(x) for x in lista):
                erro(f"{rot}: há item vazio na coluna da {lado}")
            if len(set(lista)) != len(lista):
                erro(f"{rot}: a coluna da {lado} tem itens repetidos — ficaria sem par único")
        checar_fonte(rot, t.get("fonte"), paginas, t.get("titulo", "") + " " + (t.get("nota") or ""), t.get("confirmado_em_imagem"))

    for x in casos:
        rot = f"casos.json[{x.get('id','?')}]"
        registrar("casos.json", x["id"])
        for campo in ("titulo", "trilha", "prioridade", "modulo", "abertura", "passos", "fecho"):
            if vazio(x.get(campo)):
                erro(f"{rot}: campo '{campo}' vazio")
        if x.get("trilha") not in TRILHAS:
            erro(f"{rot}: trilha deve ser prematuro, neuro, fc ou figado")
        if x.get("modulo") not in ids_modulo:
            erro(f"{rot}: módulo '{x.get('modulo')}' não existe")
        amb_caso = x.get("ambiguidades")
        if amb_caso is not None and not isinstance(amb_caso, list):
            erro(f"{rot}: 'ambiguidades' deve ser uma lista de ids")
        for aid in amb_caso if isinstance(amb_caso, list) else []:
            if aid not in ids_amb:
                erro(f"{rot}: ambiguidade '{aid}' não existe em ambiguidades.json")
        for k, passo in enumerate(x.get("passos") or []):
            rotp = f"{rot}.passo{k + 1}"
            if vazio(passo.get("pergunta")) or vazio(passo.get("justificativa")):
                erro(f"{rotp}: sem pergunta ou sem justificativa")
            ops = passo.get("opcoes") or []
            if len(ops) < 3:
                erro(f"{rotp}: tem {len(ops)} opções, deveriam ser ao menos 3")
            if len(set(ops)) != len(ops):
                erro(f"{rotp}: opções repetidas")
            for i, o in enumerate(ops):
                if vazio(o):
                    erro(f"{rotp}: opção {i + 1} vazia")
                if "**" in o:
                    erro(f"{rotp}: opção {i + 1} tem negrito, o que entrega o gabarito")
            if not isinstance(passo.get("correta"), int) or not 0 <= passo["correta"] < len(ops):
                erro(f"{rotp}: campo 'correta' fora da faixa das opções")
        checar_fonte(rot, x.get("fonte"), paginas, f"{x.get('abertura','')} {x.get('fecho','')}", x.get("confirmado_em_imagem"))
        # páginas citadas nos passos que não cabem em `fonte` (teto de 3 páginas, um só arquivo):
        # `fontes_extra` é uma lista de fontes, cada uma checada como a principal, contra o texto de todo o caso
        extras = x.get("fontes_extra")
        if extras is not None and not isinstance(extras, list):
            erro(f"{rot}: 'fontes_extra' deve ser uma lista de fontes")
        else:
            texto_caso = " ".join(
                [x.get("abertura", ""), x.get("fecho", "")]
                + [f"{p.get('pergunta','')} {p.get('justificativa','')} {' '.join(p.get('opcoes') or [])}" for p in x.get("passos") or []]
            )
            def n_pag(fx):
                pg = fx.get("pagina") if isinstance(fx, dict) else None
                return len(pg) if isinstance(pg, list) else 1
            total = n_pag(x.get("fonte")) + sum(n_pag(fx) for fx in extras or [])
            if total > MAX_PAGINAS_POR_CASO:
                erro(f"{rot}: cita {total} páginas (fonte + fontes_extra); o máximo é {MAX_PAGINAS_POR_CASO} (divida o caso)")
            for k, fx in enumerate(extras or []):
                checar_fonte(f"{rot}.fontes_extra[{k}]", fx, paginas, texto_caso, fx.get("confirmado_em_imagem") if isinstance(fx, dict) else None)

    # ── etapas (substituem o antigo cronograma por dia) ──
    ids_missao: set[str] = set()
    ids_etapa: set[str] = set()
    modulo_trilha = {m["id"]: m.get("trilha") for m in modulos}
    cobertos: dict[str, int] = {}  # módulo -> quantas etapas o listam
    tipos_missao = ("licoes", "questoes", "cards", "calculo", "feynman", "chefao", "jogo")
    for i_etapa, d in enumerate(etapas):
        rot0 = f"etapas.json[{d.get('id','?')}]"
        if d.get("id") in ids_etapa:
            erro(f"{rot0}: id de etapa repetido")
        ids_etapa.add(d.get("id"))
        for campo in ("id", "titulo", "trilha", "foco", "cortar", "modulos", "missoes"):
            if vazio(d.get(campo)):
                erro(f"{rot0}: campo '{campo}' vazio")
        for campo in ("foco", "cortar"):
            if "provisório" in (d.get(campo) or "").lower():
                erro(f"{rot0}: '{campo}' ainda é texto provisório")
        if d.get("trilha") not in TRILHAS:
            erro(f"{rot0}: trilha deve ser prematuro, neuro, fc ou figado")
        mods_etapa = d.get("modulos") or []
        for mid in mods_etapa:
            if mid not in ids_modulo:
                erro(f"{rot0}: módulo '{mid}' não existe")
                continue
            cobertos[mid] = cobertos.get(mid, 0) + 1
            if modulo_trilha.get(mid) != d.get("trilha"):
                erro(f"{rot0}: módulo '{mid}' é da trilha '{modulo_trilha.get(mid)}', não de '{d.get('trilha')}'")
        # ids de módulo citados no texto de foco/cortar precisam existir e pertencer à etapa
        for campo in ("foco", "cortar"):
            for mid in re.findall(r"\b(?:[PNFH][1-9]\d?|" + "|".join(map(re.escape, ids_modulo)) + r")\b", d.get(campo) or ""):
                if mid not in ids_modulo:
                    erro(f"{rot0}: '{campo}' cita o módulo '{mid}', que não existe")
                elif mid not in mods_etapa:
                    erro(f"{rot0}: '{campo}' cita o módulo '{mid}', que não é desta etapa")
        licoes_cobertas: set[str] = set()
        for ms in d.get("missoes") or []:
            rot = f"{rot0}[{ms.get('id','?')}]"
            if ms.get("id") in ids_missao:
                erro(f"{rot}: id de missão repetido")
            ids_missao.add(ms.get("id"))
            for campo in ("id", "titulo", "desc", "rota", "tipo"):
                if vazio(ms.get(campo)):
                    erro(f"{rot}: campo '{campo}' vazio")
            if not str(ms.get("rota") or "").startswith("#/"):
                erro(f"{rot}: 'rota' deve começar com '#/'")
            tipo = ms.get("tipo")
            if tipo not in tipos_missao:
                erro(f"{rot}: tipo de missão desconhecido: {tipo} (a tela Hoje só mede {', '.join(tipos_missao)})")
            mods_ms = ms.get("modulos") or []
            for mid in mods_ms:
                if mid not in ids_modulo:
                    erro(f"{rot}: módulo '{mid}' não existe")
                elif mid not in mods_etapa:
                    erro(f"{rot}: módulo '{mid}' não pertence a esta etapa")
            if tipo in ("licoes", "questoes", "feynman") and not mods_ms:
                erro(f"{rot}: missão de {tipo} sem 'modulos'")
            if tipo in ("questoes", "cards", "jogo") and not (isinstance(ms.get("alvo"), int) and ms["alvo"] > 0):
                erro(f"{rot}: missão de {tipo} precisa de 'alvo' inteiro positivo")
            if tipo == "cards" and not mods_ms:
                erro(f"{rot}: missão de cards sem 'modulos' (o progresso seria de todas as etapas)")
            if ms.get("preteste"):
                n_pre = sum(1 for q in questoes if q.get("modulo") in mods_ms and q.get("preteste"))
                if tipo != "questoes":
                    erro(f"{rot}: 'preteste' só vale em missão de questões")
                elif isinstance(ms.get("alvo"), int) and ms["alvo"] > n_pre:
                    erro(f"{rot}: alvo {ms['alvo']} maior que as {n_pre} questões de pré-teste dos módulos (a missão nunca fecharia)")
            if tipo == "licoes":
                licoes_cobertas |= set(mods_ms)
            if tipo == "chefao":
                if ms.get("chefao") not in ids_chefao:
                    erro(f"{rot}: missão de chefão aponta para '{ms.get('chefao')}', que não existe")
                else:
                    tr_ch = next(x.get("trilha") for x in chefoes if x["id"] == ms["chefao"])
                    if tr_ch is None and i_etapa != len(etapas) - 1:
                        erro(f"{rot}: o chefão '{ms['chefao']}' (sem trilha) só pode ficar na última etapa")
                    if tr_ch not in (None, d.get("trilha")):
                        erro(f"{rot}: chefão '{ms['chefao']}' é da trilha '{tr_ch}', não de '{d.get('trilha')}'")
            if tipo == "jogo" and ms.get("jogo") not in ("vf", "numero", "ligar", "caso"):
                erro(f"{rot}: missão de mini-jogo aponta para '{ms.get('jogo')}', que não existe")
            if tipo == "calculo":
                if vazio(ms.get("calculos")):
                    erro(f"{rot}: missão de cálculo sem 'calculos'")
                for cid in ms.get("calculos") or []:
                    arq = RAIZ / "docs" / "js" / "calc" / f"{cid}.js"
                    if not arq.exists():
                        erro(f"{rot}: missão de cálculo aponta para '{cid}', sem arquivo em docs/js/calc/")
                    elif f'id: "{cid}"' not in arq.read_text(encoding="utf-8"):
                        erro(f"{rot}: docs/js/calc/{cid}.js não declara o id '{cid}' em meta (a tela de cálculos usa esse id)")
        # toda lição da etapa tem de estar em alguma missão de lições, senão a etapa nunca "fecha"
        for mid in mods_etapa:
            if mid in ids_modulo and mid not in licoes_cobertas:
                erro(f"{rot0}: o módulo '{mid}' não está em nenhuma missão de lições")
    if etapas:
        for mid in sorted(ids_modulo):
            n = cobertos.get(mid, 0)
            if n != 1:
                erro(f"etapas.json: o módulo '{mid}' aparece em {n} etapas (deveria ser em exatamente 1)")

    # ── relatório ──
    com_licao = sum(1 for m in modulos if (DADOS / "licoes" / (m["id"] + ".json")).exists())
    disponiveis = sum(1 for m in modulos if m.get("disponivel"))
    print(f"módulos: {len(modulos)} ({disponiveis} disponíveis) · lições escritas: {com_licao}")
    print(f"questões: {len(questoes)} · flashcards: {len(flashcards)} · ambiguidades: {len(ambiguidades)}")
    print(f"etapas: {len(etapas)} ({len(ids_missao)} missões) · conquistas: {len(badges)} · chefões: {len(chefoes)}")
    print(
        f"mini-jogos: {len(vf)} afirmações V/F · {len(numeros)} números · "
        f"{len(ligar)} tabelas · {len(casos)} casos clínicos"
    )

    if avisos:
        print(f"\n{len(avisos)} aviso(s):")
        for a in avisos:
            print(f"  ~ {a}")
    if erros:
        print(f"\n{len(erros)} ERRO(S):")
        for e in erros:
            print(f"  ✗ {e}")
        return 1
    print("\n✓ conteúdo válido")
    return 0


if __name__ == "__main__":
    sys.exit(main())
