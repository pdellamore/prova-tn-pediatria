#!/usr/bin/env python3
"""Testa o validador de conteúdo contra fixtures mínimas.
Roda sem pytest: python3 testes/test_validador.py"""
import importlib.util
import json
import pathlib
import sys
import tempfile

RAIZ = pathlib.Path(__file__).resolve().parent.parent

spec = importlib.util.spec_from_file_location("validate_content", RAIZ / "scripts" / "validate_content.py")
vc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(vc)

PAGINA_TEXTO = "O leite materno fortificado oferece proteína suficiente para o prematuro extremo."
COLECOES = ("modulos", "etapas", "flashcards", "questoes", "ambiguidades",
            "badges", "chefoes", "vf", "numeros", "ligar", "casos")


def fonte_ok(**mudar):
    f = {"tipo": "slide", "arquivo": "TNP_Teste", "pagina": 1}
    f.update(mudar)
    return f


def cartao(fonte, **extra):
    c = {"id": "F1", "modulo": "M1", "tipo": "conceito", "prioridade": "E",
         "frente": "Qual proteína no leite fortificado do prematuro?",
         "verso": "O leite materno fortificado oferece proteína suficiente.", "fonte": fonte}
    c.update(extra)
    return c


def rodar(flashcards, paginas=None, trilha="prematuro", extras=None):
    """Roda o validador numa pasta temporária; devolve (erros, avisos)."""
    with tempfile.TemporaryDirectory() as tmp:
        tmp = pathlib.Path(tmp)
        (tmp / "data").mkdir()
        (tmp / "material").mkdir()
        for nome in COLECOES:
            (tmp / "data" / f"{nome}.json").write_text("[]", encoding="utf-8")
        modulo = {"id": "M1", "trilha": trilha, "titulo": "T", "prioridade": "E",
                  "duracao_min": 5, "disponivel": False, "chega": "depois"}
        (tmp / "data" / "modulos.json").write_text(json.dumps([modulo]), encoding="utf-8")
        (tmp / "data" / "flashcards.json").write_text(json.dumps(flashcards), encoding="utf-8")
        for nome, valor in (extras or {}).items():
            (tmp / "data" / f"{nome}.json").write_text(json.dumps(valor), encoding="utf-8")
        if paginas is None:
            paginas = {1: PAGINA_TEXTO, 2: "", 3: "Outro assunto totalmente distinto: mitocôndria, ribossomo."}
        corpo = "".join(f"=== p{n} ===\n{t}\n" for n, t in paginas.items())
        (tmp / "material" / "TNP_Teste.txt").write_text(corpo, encoding="utf-8")
        vc.DADOS = tmp / "data"
        vc.MATERIAL = tmp / "material"
        vc.erros.clear()
        vc.avisos.clear()
        import io, contextlib
        with contextlib.redirect_stdout(io.StringIO()):
            vc.main()
        return list(vc.erros), list(vc.avisos)


def tem(lista, trecho):
    return any(trecho in x for x in lista)


falhas = []


def conferir(nome, cond):
    print(("ok   " if cond else "FALHA"), nome)
    if not cond:
        falhas.append(nome)


# Caso base: tudo certo, sem erro.
e, a = rodar([cartao(fonte_ok())])
conferir("fonte correta não gera erro", e == [])

# fonte sem tipo
f = fonte_ok(); del f["tipo"]
e, _ = rodar([cartao(f)])
conferir("erro: fonte sem tipo", tem(e, "fonte.tipo"))

# tipo fora de slide|artigo|exercicio
e, _ = rodar([cartao(fonte_ok(tipo="video"))])
conferir("erro: tipo inválido", tem(e, "fonte.tipo"))
for t in ("slide", "artigo", "exercicio"):
    e, _ = rodar([cartao(fonte_ok(tipo=t))])
    conferir(f"tipo '{t}' é aceito", not tem(e, "fonte.tipo"))

# trilha fora das quatro
conferir("trilhas aceitas são prematuro, neuro, fc, figado",
         vc.TRILHAS == ("prematuro", "neuro", "fc", "figado"))
for ruim in ("avaliar", "esporte"):
    e, _ = rodar([cartao(fonte_ok())], trilha=ruim)
    conferir(f"erro: trilha '{ruim}' no módulo", tem(e, "trilha"))
for boa in ("prematuro", "neuro", "fc", "figado"):
    e, _ = rodar([cartao(fonte_ok())], trilha=boa)
    conferir(f"trilha '{boa}' é aceita", not tem(e, "trilha"))

# página maior que o arquivo
e, _ = rodar([cartao(fonte_ok(pagina=99))])
conferir("erro: página maior que o número de páginas", tem(e, "99"))

# nenhum termo na página citada: erro, não aviso
e, a = rodar([cartao(fonte_ok(pagina=3))])
conferir("erro: nenhum termo do item na página citada", tem(e, "nenhum termo"))
conferir("e não só aviso", not tem(a, "nenhum termo"))

# página de imagem sem confirmação: erro
e, a = rodar([cartao(fonte_ok(pagina=2))])
conferir("erro: página de imagem sem confirmado_em_imagem", tem(e, "confirmado_em_imagem"))

# página de imagem confirmada: só aviso
e, a = rodar([cartao(fonte_ok(pagina=2), confirmado_em_imagem=True)])
conferir("página de imagem confirmada não gera erro", e == [])
conferir("página de imagem confirmada gera aviso", tem(a, "imagem"))

# a marca vale em página com bastante texto e nenhum termo em comum (a tabela é imagem): passa, com aviso
e, a = rodar([cartao(fonte_ok(pagina=3), confirmado_em_imagem=True)])
conferir("confirmado_em_imagem em página com texto e sem o termo não gera erro", e == [])
conferir("e gera aviso de confirmação à mão", tem(a, "confirmada à mão"))

# sem a marca, a mesma página continua erro
e, _ = rodar([cartao(fonte_ok(pagina=3))])
conferir("sem a marca, página com texto sem o termo continua erro", tem(e, "nenhum termo"))

# lista mista: a marca excusa a página de imagem, mas a página com texto continua exigindo o termo
e, a = rodar([cartao(fonte_ok(pagina=[3, 2]), confirmado_em_imagem=True)])
conferir("lista [texto sem o termo, imagem] com a marca: erro pela página de texto", tem(e, "nenhum termo") and tem(e, "p. 3"))
conferir("e aviso pela página de imagem", tem(a, "p. 2") and tem(a, "confirmada à mão"))
e, a = rodar([cartao(fonte_ok(pagina=[1, 2]), confirmado_em_imagem=True)])
conferir("lista [texto com o termo, imagem] com a marca passa, com aviso", e == [] and tem(a, "p. 2"))

# marca por página: [3] excusa a p. 3 (tem texto sem o termo) e só ela
e, a = rodar([cartao(fonte_ok(pagina=[1, 3]), confirmado_em_imagem=[3])])
conferir("marca por página excusa a página listada, com aviso", e == [] and tem(a, "p. 3"))
e, _ = rodar([cartao(fonte_ok(pagina=[3, 4]), confirmado_em_imagem=[4])], paginas={1: PAGINA_TEXTO, 2: "", 3: "Outro assunto totalmente distinto: mitocôndria, ribossomo.", 4: "Imagem com título curto sobre nada."})
conferir("marca por página não excusa a outra página com texto sem o termo", tem(e, "p. 3"))

# guardas da marca: página fora da fonte, marca sem efeito e tipo inválido
e, _ = rodar([cartao(fonte_ok(pagina=[1, 2]), confirmado_em_imagem=[3])])
conferir("erro: a marca cita página que não está em fonte.pagina", tem(e, "não está em fonte.pagina") and tem(e, "p. 3"))
e, _ = rodar([cartao(fonte_ok(pagina=1), confirmado_em_imagem=[2])])
conferir("erro: marca de lista cita página fora da fonte de página única", tem(e, "não está em fonte.pagina"))
e, a = rodar([cartao(fonte_ok(pagina=[1, 3]), confirmado_em_imagem=True)])
conferir("aviso: true em lista multipágina sem página quase vazia é marca sem efeito", tem(a, "sem efeito") and tem(a, "lista de páginas"))
e, a = rodar([cartao(fonte_ok(pagina=[1, 2]), confirmado_em_imagem=True)])
conferir("sem aviso de marca sem efeito quando há página quase vazia", not tem(a, "sem efeito"))
e, a = rodar([cartao(fonte_ok(pagina=1), confirmado_em_imagem=True)])
conferir("sem aviso de marca sem efeito em página única", not tem(a, "sem efeito"))
for rotulo, valor in (("lista aninhada", [[1]]), ("string", "sim"), ("número", 1), ("lista com texto", ["1"]), ("lista com bool", [True])):
    try:
        e, _ = rodar([cartao(fonte_ok(pagina=[1, 3]), confirmado_em_imagem=valor)])
        conferir(f"tipo inválido ({rotulo}) dá erro claro, sem quebrar", tem(e, "confirmado_em_imagem"))
    except Exception as exc:
        conferir(f"tipo inválido ({rotulo}) dá erro claro, sem quebrar", False)

# ── fonte.pagina como lista (até três páginas) ──
PAG4 = {1: PAGINA_TEXTO, 2: "Segunda página com texto qualquer sobre mitocôndria.",
        3: "Terceira página com texto qualquer sobre ribossomo.", 4: "Quarta página sobre lisossomo e núcleo."}
e, _ = rodar([cartao(fonte_ok(pagina=[3, 2, 1]))], paginas=PAG4)
conferir("lista de três páginas válida passa", e == [])
e, _ = rodar([cartao(fonte_ok(pagina=[1, 2, 3, 4]))], paginas=PAG4)
conferir("erro: lista de quatro páginas", tem(e, "máximo é 3"))
e, _ = rodar([cartao(fonte_ok(pagina=[1, 99]))], paginas=PAG4)
conferir("erro: lista com página inexistente", tem(e, "99"))
e, _ = rodar([cartao(fonte_ok(pagina=[2, 3]))], paginas=PAG4)
conferir("erro: termo em nenhuma página da lista", tem(e, "nenhum termo"))
e, _ = rodar([cartao(fonte_ok(pagina=[3, 1]))], paginas=PAG4)
conferir("termo em só uma das páginas da lista basta", e == [])
e, _ = rodar([cartao(fonte_ok(pagina=[]))], paginas=PAG4)
conferir("erro: lista vazia", tem(e, "fonte ausente"))
e, _ = rodar([cartao(fonte_ok(pagina=[1, 1]))], paginas=PAG4)
conferir("erro: página repetida na lista", tem(e, "repete"))
e, _ = rodar([cartao(fonte_ok(pagina=[1, "2"]))], paginas=PAG4)
conferir("erro: item da lista que não é inteiro", tem(e, "inteiro"))
e, _ = rodar([cartao(fonte_ok(pagina=[1, 2]))])
conferir("erro: lista com página de imagem sem confirmação", tem(e, "confirmado_em_imagem"))
e, a = rodar([cartao(fonte_ok(pagina=[1, 2]), confirmado_em_imagem=True)])
conferir("lista com imagem confirmada passa, com aviso", e == [] and tem(a, "imagem"))

# casos: ids em `ambiguidades` precisam existir em ambiguidades.json
def caso(**extra):
    c = {"id": "C1", "titulo": "T", "trilha": "prematuro", "prioridade": "E", "modulo": "M1",
         "abertura": "O leite materno fortificado do prematuro.", "fecho": "Proteína suficiente.",
         "fonte": fonte_ok(),
         "passos": [{"pergunta": "P?", "opcoes": ["a", "b", "c"], "correta": 0, "justificativa": "J"}]}
    c.update(extra)
    return c

AMB = {"id": "amb-um", "titulo": "T", "resumo": "Leite materno fortificado.", "lados": ["Proteína suficiente."], "fontes": [fonte_ok()]}
e, _ = rodar([], extras={"casos": [caso(ambiguidades=["amb-um"])], "ambiguidades": [AMB]})
conferir("caso com ambiguidade existente passa", e == [])
e, _ = rodar([], extras={"casos": [caso(ambiguidades=["amb-fantasma"])], "ambiguidades": [AMB]})
conferir("erro: caso cita ambiguidade que não existe", tem(e, "amb-fantasma"))
e, _ = rodar([], extras={"casos": [caso(ambiguidades="amb-um")], "ambiguidades": [AMB]})
conferir("erro: 'ambiguidades' do caso não é lista", tem(e, "lista de ids"))
e, _ = rodar([], extras={"casos": [caso()], "ambiguidades": [AMB]})
conferir("caso sem o campo continua válido", e == [])

# casos: `fontes_extra` é checada como a fonte principal
e, _ = rodar([], extras={"casos": [caso(fontes_extra=[fonte_ok(pagina=1)])]})
conferir("fontes_extra válida passa", e == [])
e, _ = rodar([], extras={"casos": [caso(fontes_extra=[fonte_ok(pagina=99)])]})
conferir("erro: fontes_extra com página inexistente", tem(e, "fontes_extra[0]") and tem(e, "99"))
e, _ = rodar([], extras={"casos": [caso(fontes_extra=[fonte_ok(pagina=3)])]}, paginas={1: PAGINA_TEXTO, 3: "mitocôndria ribossomo"})
conferir("erro: fontes_extra sem termo em comum com o caso", tem(e, "fontes_extra[0]") and tem(e, "nenhum termo"))
PAG7 = {n: PAGINA_TEXTO for n in range(1, 9)}
e, _ = rodar([], extras={"casos": [caso(fonte=fonte_ok(pagina=[1, 2, 3]), fontes_extra=[fonte_ok(pagina=[4, 5, 6])])]}, paginas=PAG7)
conferir("caso com 6 páginas no total passa", e == [])
e, _ = rodar([], extras={"casos": [caso(fonte=fonte_ok(pagina=[1, 2, 3]), fontes_extra=[fonte_ok(pagina=[4, 5, 6]), fonte_ok(pagina=7)])]}, paginas=PAG7)
conferir("erro: caso com 7 páginas no total", tem(e, "7 páginas") and tem(e, "divida o caso"))
e, _ = rodar([], extras={"casos": [caso(fontes_extra="x")]})
conferir("erro: fontes_extra que não é lista", tem(e, "fontes_extra"))

# ── etapas: o validador cobra de etapas.json o que cobrava do cronograma ──
def etapa(**extra):
    e = {"id": "etapa-t", "trilha": "prematuro", "titulo": "T", "foco": "Foco da etapa.", "cortar": "Largue o que for I.",
         "modulos": ["M1"], "missoes": [{"id": "m-lic", "tipo": "licoes", "titulo": "Lições", "desc": "d",
                                        "rota": "#/licao/M1", "modulos": ["M1"]}]}
    e.update(extra)
    return e


def com_missao(**m):
    base = {"id": "m-x", "titulo": "t", "desc": "d", "rota": "#/hoje"}
    base.update(m)
    return etapa(missoes=etapa()["missoes"] + [base])


def erros_etapas(*lista, **extras):
    e, _ = rodar([], extras={"etapas": list(lista), **extras})
    return e


CH = {"id": "chefao-prematuro", "titulo": "C", "trilha": "prematuro", "questoes": 5, "minutos": 5,
      "aprovacao": 70, "badge": "b", "desc": "d", "cor": "prematuro"}
BD = {"id": "b", "titulo": "B", "desc": "d"}
conferir("etapa válida passa", erros_etapas(etapa()) == [])
conferir("sem etapas não há erro (nem cronograma.json)", erros_etapas() == [])
conferir("erro: foco provisório", tem(erros_etapas(etapa(foco="(provisório; texto na Tarefa 21)")), "provisório"))
conferir("erro: cortar vazio", tem(erros_etapas(etapa(cortar="")), "'cortar' vazio"))
conferir("erro: sem missões", tem(erros_etapas(etapa(missoes=[])), "'missoes' vazio"))
conferir("erro: trilha inválida", tem(erros_etapas(etapa(trilha="esporte")), "trilha"))
conferir("erro: id de etapa repetido", tem(erros_etapas(etapa(), etapa()), "id de etapa repetido"))
conferir("erro: módulo da etapa que não existe", tem(erros_etapas(etapa(modulos=["M1", "Z9"])), "'Z9'"))
conferir("erro: módulo de outra trilha", tem(erros_etapas(etapa(trilha="fc")), "não de 'fc'"))
conferir("erro: cortar cita módulo que não existe", tem(erros_etapas(etapa(cortar="Largue P9 primeiro.")), "'P9'"))
conferir("erro: cortar cita módulo de outra etapa",
         tem(erros_etapas(etapa(cortar="Largue M2 primeiro."), modulos=[
             {"id": "M1", "trilha": "prematuro", "titulo": "T", "prioridade": "E", "duracao_min": 5, "disponivel": False, "chega": "d"},
             {"id": "M2", "trilha": "prematuro", "titulo": "T", "prioridade": "I", "duracao_min": 5, "disponivel": False, "chega": "d"}]),
             "não é desta etapa"))
conferir("erro: lição da etapa sem missão de lições", tem(erros_etapas(etapa(missoes=[etapa()["missoes"][0] | {"modulos": []}])), "não está em nenhuma missão de lições"))
conferir("erro: missão com módulo fora da etapa", tem(erros_etapas(com_missao(tipo="feynman", modulos=["Z9"])), "'Z9'"))
conferir("erro: id de missão repetido", tem(erros_etapas(com_missao(id="m-lic", tipo="cards", alvo=5)), "id de missão repetido"))
conferir("erro: tipo de missão desconhecido", tem(erros_etapas(com_missao(tipo="marcar")), "tipo de missão desconhecido"))
conferir("erro: rota sem '#/'", tem(erros_etapas(com_missao(tipo="cards", alvo=5, rota="hoje")), "'#/'"))
conferir("erro: missão de questões sem alvo", tem(erros_etapas(com_missao(tipo="questoes", modulos=["M1"])), "'alvo'"))
conferir("erro: missão de cálculo que aponta para arquivo inexistente",
         tem(erros_etapas(com_missao(tipo="calculo", calculos=["fantasma"])), "'fantasma'"))
conferir("erro: missão de cálculo sem cálculos", tem(erros_etapas(com_missao(tipo="calculo")), "sem 'calculos'"))
conferir("missão de cálculo com arquivo real passa", erros_etapas(com_missao(tipo="calculo", calculos=["schofield"])) == [])
conferir("erro: missão de chefão que não existe",
         tem(erros_etapas(com_missao(tipo="chefao", chefao="chefao-fantasma"), chefoes=[CH], badges=[BD]), "'chefao-fantasma'"))
conferir("missão de chefão real passa", erros_etapas(com_missao(tipo="chefao", chefao="chefao-prematuro"), chefoes=[CH], badges=[BD]) == [])
conferir("erro: chefão de outra trilha", tem(erros_etapas(com_missao(tipo="chefao", chefao="chefao-prematuro"), chefoes=[CH | {"trilha": "fc"}], badges=[BD]), "não de 'prematuro'"))
conferir("erro: missão de cards sem módulos", tem(erros_etapas(com_missao(tipo="cards", alvo=5)), "sem 'modulos'"))
conferir("missão de cards com módulos passa", erros_etapas(com_missao(tipo="cards", alvo=5, modulos=["M1"])) == [])
conferir("erro: pré-teste com alvo maior que as questões de pré-teste",
         tem(erros_etapas(com_missao(tipo="questoes", modulos=["M1"], alvo=3, preteste=True)), "nunca fecharia"))
conferir("erro: 'preteste' fora de missão de questões", tem(erros_etapas(com_missao(tipo="cards", alvo=1, modulos=["M1"], preteste=True)), "só vale em missão de questões"))
def mod(i, p="E"):
    return {"id": i, "trilha": "prematuro", "titulo": "T", "prioridade": p, "duracao_min": 5, "disponivel": False, "chega": "d"}


def etapa2(i, mods, **extra):
    lic = {"id": f"lic-{i}", "tipo": "licoes", "titulo": "L", "desc": "d", "rota": "#/hoje", "modulos": mods}
    return etapa(id=f"etapa-{i}", modulos=mods, missoes=[lic] + extra.pop("mais", []))


# pré-teste: a regra separa alvo possível de alvo impossível
QPRE = [{"id": f"q{i}", "modulo": "M1", "preteste": True} for i in range(2)]
pre = lambda alvo: com_missao(tipo="questoes", modulos=["M1"], alvo=alvo, preteste=True)
conferir("pré-teste com alvo igual às questões de pré-teste não acusa 'nunca fecharia'",
         not tem(erros_etapas(pre(2), questoes=QPRE), "nunca fecharia"))
conferir("pré-teste com alvo uma acima das questões de pré-teste acusa", tem(erros_etapas(pre(3), questoes=QPRE), "nunca fecharia"))
conferir("pré-teste não conta questão de treino",
         tem(erros_etapas(pre(2), questoes=[QPRE[0], {"id": "qx", "modulo": "M1"}]), "nunca fecharia"))

# cobertura exata: cada módulo em exatamente uma etapa
M12 = [mod("M1"), mod("M2")]
conferir("cobertura: cada módulo em uma etapa passa",
         not tem(erros_etapas(etapa2("a", ["M1"]), etapa2("b", ["M2"]), modulos=M12), "exatamente 1"))
conferir("erro: módulo em duas etapas", tem(erros_etapas(etapa2("a", ["M1", "M2"]), etapa2("b", ["M2"]), modulos=M12), "'M2' aparece em 2 etapas"))
conferir("erro: módulo em nenhuma etapa", tem(erros_etapas(etapa2("a", ["M1"]), modulos=M12), "'M2' aparece em 0 etapas"))

# alvo inteiro positivo em cards e jogo
for tipo, extra in (("cards", {"modulos": ["M1"]}), ("jogo", {"jogo": "vf"})):
    conferir(f"alvo 5 em {tipo} passa", not tem(erros_etapas(com_missao(tipo=tipo, alvo=5, **extra)), "'alvo'"))
    for ruim in (0, -1, "5", 2.5, None):
        conferir(f"erro: alvo {ruim!r} em {tipo}", tem(erros_etapas(com_missao(tipo=tipo, alvo=ruim, **extra)), "'alvo'"))

# o chefão sem trilha (Final) só vale na última etapa
CHF = CH | {"id": "chefao-final", "trilha": None}
ef = lambda i, mods: etapa2(i, mods, mais=[{"id": f"fin-{i}", "tipo": "chefao", "titulo": "F", "desc": "d", "rota": "#/chefao", "chefao": "chefao-final"}])
conferir("chefão Final na última etapa passa",
         not tem(erros_etapas(etapa2("a", ["M1"]), ef("b", ["M2"]), modulos=M12, chefoes=[CHF], badges=[BD]), "última etapa"))
conferir("erro: chefão Final fora da última etapa",
         tem(erros_etapas(ef("a", ["M1"]), etapa2("b", ["M2"]), modulos=M12, chefoes=[CHF], badges=[BD]), "última etapa"))
conferir("erro: mini-jogo que não existe", tem(erros_etapas(com_missao(tipo="jogo", jogo="xadrez", alvo=1)), "'xadrez'"))

# número ausente do texto da página citada exige confirmado_em_imagem (aviso)
PG_NUM = {1: "A coorte teve peso/idade de menos 1,65 e N = 73 na amostra inteira.", 2: "", 3: "Outro assunto"}
def cartao_num(**mudar):
    return cartao(fonte_ok(**mudar), verso="A coorte teve peso/idade de menos 1,65 e N = 73.")
_, av = rodar([cartao_num()], paginas=PG_NUM)
conferir("número presente no texto da página não gera aviso", not tem(av, "sem lastro"))
_, av = rodar([cartao(fonte_ok(), verso="A coorte teve peso/idade de menos 1,86 e N = 73.")], paginas=PG_NUM)
conferir("número ausente do texto e sem marca gera aviso", tem(av, "sem lastro") and tem(av, "1,86"))
_, av = rodar([cartao(fonte_ok(), verso="A coorte teve peso/idade de menos 1,86 e N = 73.", confirmado_em_imagem=True)], paginas=PG_NUM)
conferir("número ausente com confirmado_em_imagem não gera o aviso", not tem(av, "sem lastro"))
_, av = rodar([cartao(fonte_ok(pagina=[1, 2]), verso="A coorte teve peso/idade de menos 1,86 e N = 73.", confirmado_em_imagem=[2])], paginas=PG_NUM)
conferir("a marca em uma das páginas da lista basta", not tem(av, "sem lastro"))
_, av = rodar([cartao(fonte_ok(), verso="A coorte de 1.840 crianças em 2019 e 4:1.")], paginas={1: PG_NUM[1] + " 1840", 2: "", 3: "x"})
conferir("milhar com ponto, ano e razão curta não geram ruído", not tem(av, "sem lastro"))

print()
if falhas:
    print(f"{len(falhas)} falha(s)")
    sys.exit(1)
print("todos passaram")
