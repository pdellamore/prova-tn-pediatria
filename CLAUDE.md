# Crescer — instruções para quem mexer neste projeto

Site de estudo de Terapia Nutricional Pediátrica (UFCSPA), em português do Brasil. Responder e escrever sempre em português. Site sem build: HTML/CSS/JS (módulos ES) servidos de `docs/`, caminhos relativos, PWA. Sem data de prova: não existe `cronograma.json`, por decisão do usuário.

## Regra da fonte única
O conteúdo vem **exclusivamente** do material em `material-texto/` (texto extraído; originais em `material/`, ambos fora do git). Não acrescentar nada de fora. O que o material deixa incompleto ou contraditório **se sinaliza** (registrar em `docs/data/ambiguidades.json`), não se completa. Itens não decidem ambiguidade.

## Convenção de página
Página do PDF, **capa = 1**. Nunca o número impresso no slide.

## `confirmado_em_imagem`
- Aceita `true` ou uma **lista de páginas** (que devem estar em `fonte.pagina`).
- Só se marca depois de **renderizar a página e olhar**. Nunca por suposição.
- Renderize com `.venv/bin/python` (`scripts/renderizar.py`) e **reduza a imagem antes de ler**: `sips -Z 1100 arquivo.png`. Dois agentes travaram lendo PNG de 1,7 MB na auditoria.
- Slide com animação sai em branco ou só com rótulos no render, com o conteúdo na camada de texto. É conteúdo legítimo, não defeito (pp. 63–64 da aula de PC).

## Trilhas e módulos (25)
- **prematuro** P1–P7; **neuro** N1–N7 (paralisia cerebral, neuropediatria, dieta cetogênica); **fc** F1–F6; **figado** H1–H5.
- Uma lição por módulo em `docs/data/licoes/<ID>.json`. Quatro etapas, 29 missões, em `etapas.json`.

## Lacuna deliberada: dieta cetogênica (N7)
O material não traz Freeman, as unidades calóricas, a equação das DRIs nem a meta proteica por faixa etária. **Sinalizar, nunca preencher.** Foi pedido do usuário. Não inferir dos conhecimentos gerais.

## Não expanda sigla que o material não expande
Se o material escreve a sigla crua, o site escreve a sigla crua. Custou três rodadas de auditoria: "WFL", "DHGNA", "AMB". Antes de expandir, procure a expansão no texto extraído.

## Viés do comprimento
A alternativa correta não pode ser previsível pelo tamanho. Hoje a mais longa é a certa em 21–26% por trilha (o acaso, com 5 alternativas). **Meça o agregado depois de reescrever**: corrigir questão a questão já criou o viés inverso uma vez (F e H chegaram a 0%).

## O gate
`.venv/bin/python scripts/validate_content.py` (zero erros) é o gate de conteúdo. Cobra: IDs únicos; 5 alternativas e 1 correta; justificativa e fonte; fonte com tipo, arquivo e página existentes; termo do item presente na página citada; página de imagem só com `confirmado_em_imagem`; referências cruzadas; sem negrito nas alternativas. Os avisos de `confirmado_em_imagem` são a trilha de auditoria, não ruído.

Os quatro testes: `.venv/bin/python scripts/validate_content.py`, `node --test` (114), `python3 testes/test_validador.py` e `.venv/bin/python scripts/test_browser.py` (262 verificações, cerca de 8 min; variáveis `TNP_BASE`, `TNP_PUBLICO`, `TNP_SUBPASTA`). `testes/test_material.py` confere a extração do material.

## Ao publicar
O service worker é cache-first na casca: **suba `VERSAO` em `docs/sw.js`** a cada mudança de CSS/JS, senão quem já abriu vê o antigo. `material/` e `material-texto/` nunca vão para o repositório.

## Conflitos conhecidos
Não listar aqui. Fonte da verdade: `docs/data/ambiguidades.json` (29) e `projeto/auditoria.md` (como o conteúdo foi conferido e a fronteira da auditoria: o fígado teve cobertura menor).
