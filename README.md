# Crescer

Site de estudo para a prova de **Terapia Nutricional Pediátrica** (UFCSPA), feito por um estudante para a namorada. É gamificado: lições curtas, questões, flashcards com repetição espaçada, mini-jogos, casos clínicos, chefões e conquistas. Não há data de prova fixa; o site não impõe cronograma por data.

Funciona no navegador, sem conta e sem servidor. Instala como app (PWA) e abre offline depois da primeira visita.

## O que está pronto

| | |
|---|---|
| Trilhas | 4: prematuro (P1–P7), neuro e paralisia cerebral (N1–N7), fibrose cística (F1–F6), fígado (H1–H5) |
| Módulos e lições | 25 módulos, 25 lições (uma por módulo) |
| Etapas | 4, com 29 missões (`docs/data/etapas.json`) |
| Questões | 179 |
| Flashcards | 275 |
| Verdadeiro ou falso | 104 |
| "Qual é o número?" | 50 |
| Tabelas de ligar | 32 |
| Casos clínicos | 27 (100 passos) |
| Chefões | 5 |
| Conquistas | 60 |
| Calculadoras | 11 |
| Diagramas | 7 |
| Ambiguidades registradas | 29 (`docs/data/ambiguidades.json`) |

Há uma lacuna deliberada: o material não traz Freeman, as unidades calóricas, a equação das DRIs nem a meta proteica por faixa etária da dieta cetogênica. O site sinaliza isso e não preenche.

## O material original não está aqui

Os PDFs, o `.docx` e os textos extraídos (`material/` e `material-texto/`) **não estão no repositório** (estão no `.gitignore`). São slides e artigos da disciplina, com direitos dos autores e da universidade, e o repositório é público. Quem clonar o projeto tem o site e os dados, mas **não consegue rodar o validador** de conteúdo nem `testes/test_material.py`, que dependem de `material-texto/`. Para validar, é preciso ter o material e extraí-lo com `scripts/extrair_texto.py`.

## As decisões tomadas pelo caminho

`projeto/decisoes.md` lista as **51 decisões** que foram tomadas durante a
construção sem consultar ninguém, cada uma com o motivo e com o que custa se
estiver errada — de onde cortar conteúdo quando os slides se contradizem até por
que o desfazer da importação expira. Quem quiser refazer uma escolha encontra ali
o porquê da anterior.

`projeto/auditoria.md` registra a auditoria de fidelidade do conteúdo contra os
slides, e é honesto sobre o que ela **não** cobriu.

## Publicar

O repositório é **privado**, e o GitHub Pages não serve repositório privado em
conta gratuita. A publicação é pelo **Cloudflare Pages**, que serve repositório
privado do GitHub de graça:

1. [dash.cloudflare.com](https://dash.cloudflare.com) → Workers & Pages → Create
   → Pages → Connect to Git.
2. Autorizar o GitHub e escolher `pdellamore/prova-tn-pediatria`.
3. Nas configurações de build:
   - **Framework preset:** None
   - **Build command:** deixar vazio (o site não tem build)
   - **Build output directory:** `docs`
4. Save and Deploy. A URL sai em `<nome>.pages.dev`, e cada `git push` para
   `main` republica sozinho.

O Netlify funciona igual: build command vazio, publish directory `docs`.

Depois de publicar, vale rodar a suíte contra o ar:

```bash
TNP_BASE=https://<nome>.pages.dev .venv/bin/python scripts/test_browser.py
```

É o teste que mais vale: HTTPS de verdade, service worker de verdade.

**Ao mudar CSS ou JS, suba a `VERSAO` em `docs/sw.js`** (hoje `tnp-v3`). O cache
da casca é cache-first: sem subir a versão, quem já abriu o site continua com os
arquivos antigos até a versão mudar.

## Rodar local

O site não tem build: HTML, CSS e JavaScript (módulos ES) servidos de `docs/`, com caminhos relativos.

```bash
python3 -m http.server 8000 --directory docs
# abrir http://localhost:8000
```

Precisa ser servido por HTTP (não por `file://`), por causa dos módulos e do service worker. Ao mudar CSS ou JS para publicar, suba a `VERSAO` em `docs/sw.js`: o service worker é cache-first na casca e, sem isso, quem já abriu o site continua vendo a versão antiga.

## Editar o conteúdo

Tudo fica em `docs/data/`:

| Arquivo | O que tem |
|---|---|
| `modulos.json` | os 25 módulos (id, trilha, título, prioridade E/I/C, duração) |
| `licoes/<ID>.json` | a lição de cada módulo: pré-teste, blocos com pontos e checagem, Feynman |
| `questoes.json` | questões de 5 alternativas, uma correta, com justificativa e `porque_erradas` |
| `flashcards.json`, `vf.json`, `numeros.json`, `ligar.json` | flashcards e mini-jogos |
| `casos.json`, `chefoes.json` | casos clínicos e chefões |
| `etapas.json` | etapas e missões |
| `badges.json` | conquistas |
| `ambiguidades.json` | pontos em que o material é incompleto ou se contradiz |

Regra de ouro: o conteúdo vem **só** do material da disciplina. O que o material não diz não se completa, se sinaliza.

O validador (`scripts/validate_content.py`) é o portão e exige, entre outras coisas:

- IDs únicos; questão com 5 alternativas e exatamente 1 correta; justificativa e fonte preenchidas; nenhum campo obrigatório vazio;
- toda `fonte` com `tipo` (slide, artigo ou exercício), arquivo e página existentes. A página é a do PDF, **capa = 1**, nunca o número impresso no slide;
- algum termo do item presente na página citada (pega citação deslocada);
- página sem texto extraído (imagem) só passa com `confirmado_em_imagem` (`true` ou lista de páginas), marcado depois de alguém renderizar e olhar a página; sai como aviso para conferência;
- referências cruzadas (módulo, ambiguidade, pré-teste, missões) resolvidas;
- nenhuma alternativa em negrito, que entregaria o gabarito.

## Como o progresso é salvo

Só no navegador, em `localStorage`, chaves `tnp:*`:

- `tnp:estado`: o progresso; `tnp:estado:copia` e `tnp:estado:em`: cópia de segurança e carimbo de tempo;
- `tnp:estado:antes-import`: o progresso de antes da última importação, para "Desfazer a importação";
- `tnp:prova`: data da prova (opcional);
- `tnp:tema`: claro ou escuro; `tnp:sonda`: teste interno de armazenamento.

O que apaga o progresso:

- **Configurações, "Zerar progresso"**: reinicia o estado e apaga a cópia e o ponto de desfazer da importação (o tema e a data da prova, que são ajustes e não progresso, permanecem);
- limpar os dados do site no navegador, usar janela anônima ou desinstalar o app;
- navegador que bloqueia o armazenamento: o site avisa e nada é guardado entre recarregamentos.

Cada navegador e cada aparelho têm o seu progresso. Para levar de um para outro (ou guardar antes de zerar), use **Exportar progresso** e **Importar** nas Configurações.

Campos opcionais do conteúdo que as telas já mostram: `questoes[].elaboracao` e `flashcards[].apoio`.

## Testes

Da raiz do projeto, com o ambiente em `.venv/`:

```bash
.venv/bin/python scripts/validate_content.py   # conteúdo: zero erros (precisa de material-texto/)
node --test                                    # lógica do site (141 testes)
python3 testes/test_validador.py               # o próprio validador
.venv/bin/python scripts/test_browser.py       # navegador (Playwright), cerca de 8 min
```

A suíte de navegador (262 verificações) precisa de `pip install playwright && python3 -m playwright install chromium`. Por padrão sobe um servidor local sobre `docs/`; variáveis:

- `TNP_PUBLICO`: diretório servido (padrão `docs/`);
- `TNP_SUBPASTA`: prefixo de caminho, para simular o GitHub Pages (ex.: `/prova-tn-pediatria`);
- `TNP_BASE`: endereço já publicado; quando definido, não sobe servidor local.

`projeto/auditoria.md` registra a auditoria de fidelidade do conteúdo contra o material e a fronteira dela.
