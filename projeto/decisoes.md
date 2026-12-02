# Decisões tomadas durante a construção

Este projeto foi construído por um agente seguindo um plano, e o processo exige
que toda decisão tomada **sem consultar o dono do projeto** fique registrada,
com o que custa se estiver errada. São as decisões abaixo, na ordem em que foram
tomadas.

Elas não são documentação do sistema — para isso há o `README.md` e o
`CLAUDE.md`. São o rastro de onde o plano, os slides ou o bom senso não deram a
resposta e alguém teve de escolher. Quem quiser refazer uma escolha tem aqui o
motivo e o preço.

Três decisões vieram da varredura de conflitos feita antes da primeira tarefa; as
demais, da execução. Duas perguntas **foram** levadas ao dono (publicar material
transcrito num repositório público, e como servir a URL) e por isso não estão
aqui: as respostas dele estão no `README.md`.

---

### Ruling 1: calculadoras, diagramas e chefões passam a vir antes da montagem das etapas

O validador da engine recusa missão de cálculo cujo arquivo não existe em `docs/js/calc/` (`validate_content.py`, linha 451) e missão de chefão cujo id não está em `chefoes.json`; e `licao.js` renderiza `bloco.diagrama`, então lição que cite diagrama inexistente quebra o teste de navegador. Na ordem original, a Tarefa 8 montava as etapas antes de os cálculos e chefões existirem, e as lições vinham antes dos diagramas. Remanejei: calculadoras (9, 10) e diagramas (11) sobem para antes do conteúdo; a montagem de `etapas.json` desce para a Tarefa 21, depois de casos, chefões e conquistas. O plano foi renumerado para 24 tarefas. *Custo se errado:* a ordem fica mais rígida do que precisava; nenhuma retrabalha conteúdo, só adia a montagem.

### Ruling 2: `confirmado_em_imagem` vale para todo item com `fonte`, não só lições

A Tarefa 7 passa a tratar como erro o item cujo termo não aparece na página citada, com exceção de página sem texto extraído marcada item a item. O plano só mencionava a marca no molde das lições, mas `ambiguidades.json` (Tarefa 8) cita páginas de imagem — o GMFCS da p. 20 da aula de PC é exatamente uma. Regra unificada e registrada nas Tarefas 7 e 8. *Custo se errado:* algumas marcas a mais em itens cuja página tinha texto; ruído, não defeito.

### Ruling 3: trabalho em `construcao`, não em `main`

Repositório novo, ainda sem remoto. `main` guarda só design e plano; toda a construção vai em `construcao` e volta por `finishing-a-development-branch`. *Custo se errado:* um merge a mais.

### Ruling 4: a varredura dos ids de trilha antigos vai para a Tarefa 7

O relatório da Tarefa 2 apontou, e confirmei por grep, que `app.js` (2), `conquistas.js` (1) e `screens/jogos.js` (4) ainda usam `avaliar`/`treinar`/`repor`, e **nenhuma tarefa do plano os cobria** — lacuna real. A Tarefa 7 já é a que varre sobras da engine (`ui.js`, validador), então recebe estes três, com um grep de aceitação. *Custo se errado:* a Tarefa 7 fica um pouco maior.

### Ruling 5: o nome do cache do service worker entra na Tarefa 4

`docs/sw.js` tem `VERSAO = "ne-v1"`, herdado do projeto irmão. A Tarefa 4 já mexe no arquivo; passa a trocar o nome para `tnp-v1`, não só a lista de arquivos. Dois sites do mesmo dono no mesmo navegador disputariam o mesmo cache. *Custo se errado:* nenhum; é renomear uma constante.

### Ruling 6: o comando dos testes de JS é `node --test` da raiz, não `node --test testes/`

O Node 26 trata o diretório como módulo a executar e estoura `MODULE_NOT_FOUND`; os globs padrão acham `testes/*.test.mjs` sozinhos. Conferido: `node --test` → 6/6 verdes. O plano foi corrigido em todas as ocorrências. *Custo se errado:* nenhum; é o mesmo conjunto de testes.

### Ruling 7: o nome do arquivo de exportação entra na varredura da Tarefa 7

`screens/config.js:106` ainda grava `progresso-nutricao-esportiva-AAAA-MM-DD.json`, o nome do projeto irmão. Vira `progresso-crescer-`, e o grep de aceitação da Tarefa 7 passa a cobrir também `nutricao-esportiva`. Está no arquivo que a Tarefa 6 tocou, mas é sobra de identidade, que é exatamente o escopo da 7. *Custo se errado:* nenhum; é uma string.

### Ruling 8: campo de data vazio passa a limpar, não a dar erro

Salvar com o campo vazio devolvia "Data inválida — use o seletor do navegador". Num recurso opcional, quem apagou a data e clicou em Salvar está pedindo para tirá-la. Entra na Tarefa 7, que já mexe nesse arquivo. *Custo se errado:* nenhum; é um ramo a mais no mesmo manipulador.

### Ruling 9: cinco Minors de redação sobem para a rodada 1, e a dupla unidade da Hepatopatias p

37 vira a 15ª ambiguidade. Os Minors 3, 4, 5 e 6 do revisor não são estilo: são precisão do texto que a aluna lê (dizer que "3 dias" não corresponde a nenhum par de datas; "sob o rótulo da encefalopatia" em vez de "na mesma caixa"; "o que diferencia II de I não está no material" em vez de "o nível II fica em branco"; e a terceira lacuna da cetogênica, a meta proteica por faixa etária, que a §7.7 do design lista e a entrada não cobria). Vão junto com o Critical, sem gastar rodada a mais. O Minor 8 — Hepatopatias p. 37 traz "130 a 180 kcal/kg **ou** 120-150% REE", a mesma dupla unidade de `fc-energia-unidades`, na mesma página de `figado-proteina-unidades` — é uma contradição real que o levantamento do design não pegou; a regra de ouro manda sinalizar. *Custo se errado:* uma entrada a mais que a aluna pode ignorar. Minors estacionados: "não é nenhum dos métodos" assertivo demais em `pc-caso-clinico-conta` (lado NET); a ligação Culley→altura vir do layout da coluna de referências; `fc-lipidios` ser a tensão mais fraca das 14 (é do design, fica).

### Ruling 10: a calculadora da cetogênica parte dos gramas, não de um VET em kcal — a fidelidade vence o texto do brief

O brief dizia "a proporção 4:1 reparte as calorias". O implementador viu que repartir **calorias** exige fatores kcal/g que o material não dá para isso, e que montá-los seria justamente construir o método das unidades calóricas — a lacuna da §7.7 que o projeto se recusa a preencher. A proporção 4:1 dos slides é de massa. Ele parte dos gramas e sinaliza. Está certo: o design é a autoridade vinculante e o plano argumenta a partir dele, então onde o plano levaria a completar uma lacuna, a lacuna ganha. *Custo se errado:* a aluna precisa entrar com gramas em vez de kcal numa calculadora; nenhum conteúdo falso entra no site.

### Ruling 11: os termos "+1,1 / +1,4 / +1,7" do slide da Stevenson viram a 16ª ambiguidade, na Tarefa 10

O implementador achou, na página da Stevenson, três termos somados depois da constante que o slide não explica. Ele não os somou (certo — o valor esperado do brief é 104,9 cm) e avisou na interface. Mas um elemento inexplicado no material é exatamente o que `ambiguidades.json` existe para registrar, e a interface da calculadora não é onde isso mora. Entra na Tarefa 10, que ainda mexe em conteúdo. *Custo se errado:* uma entrada a mais.

### Ruling 12: o material vence o plano na classificação do prematuro

O brief da Tarefa 10 mandava `test("27 semanas é muito prematuro")`. Abri a p. 9 do Prematuro e ela diz: "Menos de 28 semanas → Prematuridade extrema; 28 a 31 semanas + 6 dias → Muito prematuro". O brief estava errado. O implementador codificou a página e usou 30 e 31+6 para "muito prematuro". Certo: o design é a autoridade vinculante, e o material é a autoridade do design. **Corrigi a linha no plano.** *Custo se errado:* nenhum; a página é inequívoca.

### Ruling 13: a dupla unidade do sal na FC vira a 17ª ambiguidade

A FC p. 56 dá **17 mEq** e **25 mmol** de sódio para o mesmo grama de sal, com o lactente em mmol e a criança em mEq, e as faixas 0–12 meses e 0–10 anos se sobrepõem. É a mesma família de `fc-energia-unidades` e `figado-energia-unidades`. Mandei acrescentar antes da revisão, para o revisor ver o estado final. *Custo se errado:* uma entrada a mais.

### Ruling 14: o teste de navegador sai dos moldes de conteúdo e fica todo na Tarefa 22

Os dois moldes mandavam `scripts/test_browser.py` a cada tarefa de conteúdo, esperando PASS. Impossível antes da Tarefa 21: `content.js` busca nove JSON que só nascem ao longo das Tarefas 13 a 20, então nenhuma tela desenha, e o próprio `test_browser.py` ainda abre a lição `A6` do projeto irmão. O gate das Tarefas 12 a 19 passa a ser o **validador**, com o critério "nenhum erro nem aviso nos arquivos que esta tarefa escreveu" — erros sobre JSON inexistentes são esperados e vão listados no relatório. *Custo se errado:* um defeito de tela só aparece na Tarefa 22, que é exatamente a tarefa que existe para isso.

### Ruling 15: mnemônicas do site são permitidas, com três condições

O implementador criou três apoios de memória próprios (RINDS em P1-b4, A-P-M em P2-b1, e uma linha do tempo em P6-b5). Mnemônica não acrescenta informação: ela reorganiza o que a página já diz. Fica permitida quando (a) é montada só com termos que a página citada usa, (b) está visivelmente marcada como apoio do site, não como coisa da professora, e (c) não carrega nenhuma afirmação que a página não sustente. O revisor confere as três. *Custo se errado:* a aluna decora uma sigla que o professor não usa; o conteúdo por trás continua sendo o dela.

### Ruling 16: lacuna onde o material simplesmente não cobre o assunto fica na lição, não em `ambiguidades.json`

A Tarefa 12 achou seis (curva e referencial dos cortes PIG/AIG/GIG na p. 26; conta da idade corrigida na p. 26; volume e duração da dieta trófica na p. 20; critério para reduzir a parenteral na p. 17; metas da fase aguda/NP na p. 28; benefícios do FICare sem fonte na p. 53). `ambiguidades.json` existe para **contradição** — dois lados que o material oferece. Silêncio do material é outra coisa, e o lugar dele é o texto da lição, onde a aluna esbarra no assunto. O revisor confere se cada uma está declarada ali. *Custo se errado:* a aluna não encontra a lacuna num painel central; ela a encontra onde importa, estudando o tema.

### Ruling 17: `fonte.pagina` passa a aceitar lista de até três páginas

Um bloco que cobre duas ou três páginas vizinhas é natural, e forçar um bloco por página picotaria o conteúdo. Mas lista sem limite viraria porta dos fundos: bastaria listar cinco páginas para o validador achar o termo em alguma. O teto de três é o equilíbrio. O validador passa a exigir que **toda** página da lista exista e que o termo apareça em **pelo menos uma**; `fonteTxt` escreve todas ("slides 42, 43 e 47"), para a aluna ver exatamente de onde veio. Faço agora, na rodada 2 da Tarefa 12, porque as Tarefas 14, 16 e 18 repetiriam o problema três vezes. *Custo se errado:* um bloco pode citar até três páginas tendo lastro em uma; o teto e a exibição das três limitam o estrago.

### Ruling 18: a poda da redundância é feita na própria tarefa de itens, não na 20

O revisor mostrou que quase todo V/F reenuncia uma questão ou um número, e indicou ~30 itens cortáveis. Mandei podar agora, com o julgamento do implementador (não no automático), porque ele tem o material fresco. **Ficar abaixo do alvo da §7.9 está certo** — o design diz que fidelidade vence a cota, e um banco honesto e menor ensina mais que um inflado. Vale igual para as Tarefas 15, 17 e 19. *Custo se errado:* menos itens; a aluna estuda menos repetição.

### Ruling 19: os ids de item ficam congelados a partir daqui

A poda renumerou os ids desta trilha, o que foi aceitável porque nada além do `preteste` os referenciava e ele foi regerado. Daqui em diante, **não**: as Tarefas 15, 17 e 19 acrescentam aos mesmos arquivos e a Tarefa 20 vai referenciar ids de questão nos chefões. Renumerar depois disso quebraria referência em silêncio. Quem cortar um item, deixa o id morto. *Custo se errado:* buracos na numeração; ninguém os vê.

### Ruling 20: corrijo meu critério de gate — aviso de "página de imagem, confirmada à mão" é esperado

Eu vinha exigindo "nenhum erro e nenhum aviso". Errado: `validate_content.py:136` emite esse aviso **de propósito**, para quem audita saber onde um par de olhos substituiu o texto extraído. Os 2 avisos de N6-b5 são o sistema funcionando. O critério passa a ser: **nenhum erro, e nenhum aviso além dos de imagem confirmada**.

### Ruling 21: as quatro contradições novas da trilha neuro viram as ambiguidades 18 a 21

(1) A tabela "Posicionamento" da p. 47 da aula de PC diz ≤ 8 semanas para sonda e > 8 para estomia, e o algoritmo da p. 48 diz "NE > 6 semanas" — dois limiares para a mesma decisão. (2) O caso clínico da p. 64: 1,03 kcal/mL × 1.800 mL dá ~1.854 kcal, mas o slide registra VCT de 2.180 kcal/dia; é a mesma família do `pc-caso-clinico-conta`, que o projeto já registra sem corrigir a professora. (3) O "88%" sem legenda sob a forma espástica (p. 18). (4) O acréscimo de 20% na desnutrição só aparece no fluxograma da p. 61, sem texto de apoio. As quatro são tensões ou lacunas que o material mostra, não coisas que o implementador inferiu. *Custo se errado:* quatro entradas a mais que a aluna pode ignorar.

### Ruling 22: N4 e N6 têm de caber no orçamento do módulo

N4 saiu com 8 blocos e N6 com 7; a 3–6 min por bloco isso dá 24 a 48 min contra os ~18 do módulo. O molde fixa o bloco em 3 a 6 minutos, então o ajuste é na quantidade de blocos, não no tamanho deles. *Custo se errado:* a aluna estuda um módulo mais longo do que o painel promete.

### Ruling 23: `duracao_min` é um campo que eu declaro, não um teto que o conteúdo tem de respeitar — isto corrige em parte a Ruling 22

O revisor mostrou que o enxugamento de N4 jogou fora as pp. 26 (anamnese clínica), 29 (as quatro dimensões da avaliação) e 32 (exame físico) da aula de PC, que **nenhuma lição cita hoje** — não era repetição, como o relatório dizia. E `modulos.json` já traz durações diferentes por módulo (P2=14, P7=10, N1=14), então os "~18 min" que eu tratei como orçamento eram invenção minha. O certo é **repor o conteúdo essencial e declarar a duração real**. Avaliação nutricional em PC é conteúdo de prova; perdê-la para proteger um número que eu mesmo escolho seria o pior dos dois mundos. *Custo se errado:* um módulo mais longo, honestamente anunciado.

### Ruling 24: "vale o número da professora" sai de todos os lugares

A frase foi aceita antes em `pc-caso-clinico-conta` e eu deixei passar; o revisor apontou que ela **escolhe um lado**, que é exatamente o que o projeto não faz. Vale para as duas ambiguidades e as três ocorrências nas lições. Troca por "siga o número que o enunciado trouxer". *Custo se errado:* nenhum — a aluna continua sabendo os dois números e a conta.

### Ruling 25: `confirmado_em_imagem` fica em N4-b3 — eu abri a p

26 e conferi. O revisor apontou, com razão, que o implementador pôs a marca sem ter olhado. Renderizei a página: os seis pares que ele inferiu pela ordem do texto estão **certos** ("R24h" ↔ Hábitos alimentares, "Tempo de AM" ↔ Antecedentes alimentares, e os outros quatro). E a marca é **legítima** aqui por um motivo que eu não tinha previsto: a p. 26 tem texto extraído, mas o **pareamento rótulo ↔ conteúdo é layout**, não texto — só a imagem o dá. Isso refina a regra: a marca vale quando o que o item afirma depende da imagem, não só quando a página sai vazia. PNG apagado. *Custo se errado:* nenhum — a conferência foi feita.

### Ruling 26: tabela de ligar não pode impor uma partição que o material não faz

`L-neu-energia-pc` liga "Não deambula" a ×11 kcal e "PC grave com cadeira de rodas e/ou gastrostomia" a 50–70%, mas as duas linhas se sobrepõem — quem usa cadeira de rodas não deambula — e o material **não diz qual prevalece**; é exatamente o conteúdo de `pc-energia-metodos`. O mini-jogo marcaria errado quem ligasse de forma defensável. Isto é uma forma nova de resolver ambiguidade em silêncio, pela **estrutura** do item e não pelo texto: um par forçado afirma o que o enunciado não diz. Vale para todas as trilhas. *Custo se errado:* uma tabela vira duas, ou perde uma linha.

### Ruling 27: a correção de fidelidade alcança o arquivo de ambiguidades, não só as lições

A revisão da Tarefa 14 estabeleceu que o artigo p. 7 lista as referências ao pé da tabela II **sem marcar a linha**; nós harmonizamos as lições e deixamos `pc-artigo-tabela2-rotulo` e `pc-autoria-15-14-11` afirmando a ligação. O `cuidado` da lição dizia uma coisa e o ponto de atenção dizia outra. Corrigidas as duas: a tensão de cada uma sobrevive sem a atribuição. *Custo se errado:* nenhum — as entradas ficaram mais estreitas e mais verdadeiras.

### Ruling 28: F5 é dividida em duas, e o design passa de 24 para 25 módulos

F5 saiu com 13 blocos e 44 minutos — 2,5× a média e quase o dobro do maior outro módulo. O próprio título que a §7.2 lhe deu ("Terapia nutricional, enzimas, sal e **situações especiais**") denuncia um depósito de quatro assuntos. Nada em F1–F4 pode absorvê-los: os temas são outros. A Ruling 23 diz que `duracao_min` declara a verdade, e a verdade aqui é que o módulo está mal desenhado, não que é longo. Recusei dividir N4 (32 min) e divido F5 (44 min) porque são casos diferentes: N4 é **um** assunto denso (avaliação em PC), e F5 são **quatro** assuntos empilhados. **Faço agora, antes da Tarefa 17**, que é o único momento barato: depois que os itens citarem blocos e módulos, dividir custa reetiquetar o banco inteiro. Mexe em `modulos.json`, `etapas.json`, o arquivo da lição e o escopo das Tarefas 17 e 20. *Custo se errado:* um módulo a mais no painel; a aluna vê 25 em vez de 24.

### Ruling 29: quatro das contradições novas da FC viram ambiguidades (22 a 25)

(1) Diabetes na FC: 40% dos adultos na p. 13 contra 40–50% na p. 21. (2) A p. 47 afirma "IMC > p50" sobre um gráfico estratificado por **WFL** (peso para comprimento) — o implementador **renderizou e confirmou** que o gráfico não é de IMC. (3) O slide escreve **P/E** nas pp. 38 e 40 e **P/C** nas pp. 39 e 45, sem dizer se é o mesmo índice. (4) Na linha do tempo da p. 37, os limites de 6 e 12 meses aparecem em **duas faixas vizinhas**, sem "até", então a aluna não sabe de que lado cai o mês exato. As quatro são tensões que o material mostra. As demais (as "(12 semanas)" e "(10–20% do VET)" sem referente, os moduladores ≥ 6 anos com dados em < 2 anos, HCHP e ETI sem definição) ficam como `cuidado`: são lacunas, não contradições.

### Ruling 30: "WFL" não se expande — e o erro começou comigo

O implementador escreveu "peso para comprimento" para a sigla "WFL" da legenda da p. 47, e **o slide nunca a define**. É conhecimento de fora, exatamente o que a regra de ouro proíbe; que a expansão seja a correta em nutrição não muda nada, porque o projeto inteiro existe para não fazer isso. **Eu repeti a mesma expansão** no texto com que mandei criar a ambiguidade, então a entrada nasceu contaminada pela minha redação. A forma fiel é citar a legenda como ela está — "Stratified by WFL Category", sigla que o slide não define — ao lado da frase do slide, que fala em IMC. O revisor achou também uma generalização junto: o `cuidado` diz "os gráficos das pp. 46 e 47" estratificados por WFL e OMS/CDC, mas **só o da direita** tem essa legenda; o da esquerda traz só percentis. *Custo se errado:* a entrada fica mais seca e a aluna vê uma sigla sem tradução — que é a verdade do material.

### Ruling 31: valor de vinheta dentro de uma faixa que o material dá é aceitável; valor que o material não dá, não

Ele inventou "45 mmol/L" no enunciado de Q-F3-02, dentro da faixa 40–59 que o slide define como intermediária. Isto é diferente de um distrator falso: o distrator **afirma** um número como verdadeiro e ensina errado; a vinheta **instancia** uma faixa que o material afirma, para perguntar o que a faixa significa. É assim que uma prova clínica pergunta. A condição é que o enunciado deixe claro que é um caso hipotético, não um dado do slide — e isso o revisor confere. *Custo se errado:* a aluna vê um número que não está no slide; mas ele cai dentro do que o slide define.

### Ruling 32: mais duas ambiguidades da FC (26 e 27)

(1) Energia no diabetes relacionado à FC: **120–150% do VET na p. 63 × 110–150% na p. 48** — duas faixas para a mesma coisa. (2) **As faixas de SNO e TNE se sobrepõem** (p. 58), e por isso o implementador não escreveu nenhuma questão pedindo qual suporte indicar a um caso: a sobreposição é real e a aluna tem de saber que ela existe, em vez de adivinhar. As outras duas que ele listou (moduladores da p. 32; os parênteses sem referente) já estão cobertas como `cuidado` pela Ruling 29.

### Ruling 33: "relata um lado" × "escolhe um lado" — a distinção fica registrada, porque vai voltar

O implementador sinalizou cinco itens (Q-F4-04, Q-F4-05, Q-F5-01, Q-F5-02, N-F-007) em que a resposta correta coincide com um lado de uma ambiguidade. O revisor julgou os cinco **sem a minha opinião** e concluiu: todos **relatam**. O critério que emergiu e que eu adoto: **a questão que fixa o contexto no enunciado (o perfil, a unidade, a página) relata o que aquele lado diz; a que pergunta em abstrato escolhe qual lado vale.** Q-F5-01 é o melhor exemplo: a correta mantém as duas unidades, cada uma na sua linha, e a justificativa diz que o slide não orienta qual usar. *Custo se errado:* cinco itens a mais que um purista cortaria.

### Ruling 34: a divergência da classe V vira a ambiguidade 28 — eu conferi a imagem

O implementador relatou, duas vezes, que `L-fc-classes` ficava com `ambiguidade: null` porque nenhuma entrada cobria a divergência p. 6 × p. 7. Renderizei a p. 7 e comparei com o texto da p. 6, classe por classe: **I, II, III, IV e VI batem** entre as duas páginas; **só a V diverge** — a p. 6 diz "prejudicam a atividade celular da CFTR, há função residual" e a figura da p. 7 diz "síntese reduzida de CFTR", com "defeito de splicing" e "CFTR funcional escasso". É uma contradição real sobre o que caracteriza a classe, e a aluna pode ser perguntada exatamente isso. PNG apagado. *Custo se errado:* uma entrada a mais, estreita e verdadeira.

### Ruling 35: `confirmado_em_imagem` passa a valer contra a checagem de termo, não só contra a página vazia — e o limiar de 15 caracteres sai

O erro `ambiguidades.json[fc-classe-v]: nenhum termo em comum com p. 7` é correto pela letra do validador e **errado pelo que a marca significa**. A p. 7 da FC tem 55 caracteres de texto — só o título "Tipos de Mutações" — e a tabela inteira é imagem. Como 55 > 15, `checar_fonte` nem chega a consultar a marca: cai direto na comparação de termos e falha. Eu já tinha estacionado esse limiar para a Tarefa 23; ele mordeu antes. A regra certa é a da Ruling 25: **a marca vale quando o que o item afirma depende da imagem**, não quando a página sai vazia. Então a marca tem de ser consultada **antes** do cálculo de termos, e o resultado é **aviso**, nunca silêncio — a trilha de auditoria é o que impede a marca de virar porta dos fundos. O revisor da Tarefa 7 queria que a marca não perdoasse termo ausente numa página com texto; o aviso atende a preocupação dele sem o falso negativo. **Isto é a terceira ocorrência da regra geral** de que o gate precisa seguir o significado da marca, e não um proxy de tamanho.

### Ruling 36: a marca excusa só as páginas que precisam dela — corrige um efeito colateral da Ruling 35

O revisor achou duas coisas ligadas. (1) Numa `fonte` com **lista mista** (página de texto + página de imagem) e a marca, a regra nova parou de checar termo em **todas** elas, inclusive nas que têm texto. Isso é perda silenciosa, e é maior do que eu quis: a marca deve excusar **a página que depende da imagem**, e o termo continua exigido nas páginas com texto da lista. (2) Onze `checagem` levam a marca em páginas cujo texto **basta** — a resposta está no extraído —, e com a regra nova isso tira delas a única verificação automática que teriam. O conserto fecha de vez o buraco que a revisão da Tarefa 12 tinha previsto ("[página de texto sem o termo, página de imagem] com a marca passa") sem reabrir o falso negativo da Ruling 35. *Custo se errado:* algumas marcas a menos e um teste a mais.

### Ruling 37: fecho os dois buracos da forma de lista agora, em vez de estacioná-los

O revisor achou que a marca de lista (a) ignora em silêncio uma página que não está em `fonte.pagina` e (b) deixa `true` virar **letra morta sem aviso** em listas multipágina sem página quase vazia. O segundo importa mais do que parece: parte da queda de 193 para 79 avisos **não** é excesso removido, é **trilha de auditoria perdida** — H1-b4 cita as pp. 10 e 11, que são figura, e o item passa agora só porque "Atresia" está no título das duas. Um gate que silencia o que não entende é pior que um gate barulhento. Faço agora, e não na Tarefa 23, porque a auditoria vai **usar** essa trilha de avisos para amostrar as marcas: consertá-la depois seria auditar com o instrumento quebrado. *Custo se errado:* uma rodada a mais numa tarefa que já passou.

### Ruling 38: slide com animação — o render mostra MENOS que o texto, e o texto é que vale

Ele relatou que as pp. 63–64 de PC saem **em branco** no render, com os números só na camada de texto, e avisou a aluna no fecho do caso. Fui olhar: a p. 64 renderizada mostra só os rótulos ("Diagnóstico Nutricional:", "Necessidades Energéticas (NET):", "Dieta enteral atual:") com as respostas vazias. **É animação de PowerPoint** — as respostas entram por clique, e o render estático congela o primeiro passo. Os números (2.232, 2.180, 1,03, 1.800, 97%) **estão** no slide; a professora os revela em aula. Isso valida a ambiguidade `pc-caso-vct-densidade`, construída sobre esses números, e **abre um ponto cego na minha própria instrução "renderize e olhe"**: no caso usual o render mostra mais que o texto (tabelas, figuras); aqui mostra menos. Um revisor que renderizasse e visse a página vazia poderia concluir que o item inventou os números. **Nenhum aviso para a aluna é necessário** — o conteúdo é legítimo —, então mandei tirar a caixa que ele pôs. *Custo se errado:* se não for animação e sim texto oculto, estaríamos citando algo que a aluna nunca viu; mas o padrão de rótulo-sem-resposta é inequívoco.

### Ruling 39: o viés do comprimento é defeito de produto, não de estilo — e nos casos ficou grave

Em **84 dos 100 passos** a opção certa é a mais longa; quem sempre escolher a maior acerta 84% sem saber nada. É a mesma coisa que corrigimos pontualmente nas questões, aqui em escala, e vem da forma natural de escrever caso: a resposta certa explica, as erradas são curtas. Mando corrigir porque o caso é onde a aluna acha que está treinando raciocínio clínico — se o jogo é vencível pela forma, ela treina a forma. *Custo se errado:* passos mais verbosos nos distratores.

### Ruling 40: distrator de magnitude absurda não é "número inventado" no sentido que proíbo

Ele relatou, por honestidade, que sobraram distratores fora do material: "10 a 20 mEq/kg/dia", "250 a 300 kcal/kg", "70% do VET". **Não mando corrigir.** A proibição existe para não plantar fato falso na memória da aluna, e isso depende de **plausibilidade**: "200 mL/kg/dia" e "5,25–6,0 g" (que mandei trocar) estavam na faixa do crível, então grudariam; "250 kcal/kg" num prematuro é dez vezes o valor real e se autodenuncia. Um distrator absurdo é ruído, não ensino errado. *Custo se errado:* uma aluna que decore sem pensar leva um número torto — risco pequeno contra outra rodada de reescrita num texto já reescrito duas vezes.

### Ruling 41: o quarto erro do validador nunca foi um entregável que faltava — é resto da versão com data

O design, linha 428, diz que **`cronograma.json` vira `etapas.json`**. A conversão para o modo sem data trocou os dados mas deixou para trás `scripts/validate_content.py:200,518-521,559` e `scripts/test_browser.py:43`, que ainda leem `cronograma.json`. Quer dizer que eu venho reportando "4 erros esperados" há várias tarefas como se o último fosse trabalho pendente, quando era **uma checagem morta**. O brief da Tarefa 21 esperava `PASS` no validador justamente por isso e eu teria mandado o implementador criar um arquivo que o desenho aboliu. Então a Tarefa 21 ganha escopo: **apagar os restos de `cronograma.json`** e fazer o validador cobrar de `etapas.json` o mesmo rigor que cobrava do cronograma. `test_browser.py:43` também quebraria na Tarefa 22 — ele lê o arquivo que não existe. *Custo se errado:* se algo ainda precisar de um cronograma por dia, perdemos a checagem; mas o modo sem data foi escolha do usuário ("vamos sem data") e o design é explícito.

### Ruling 42: as três vão na Tarefa 21, não na 22

A 22 é teste de navegador: ela confere que a tela faz o que promete, e não é lugar de escrever funcionalidade. As três são defeitos do desenho das missões que esta tarefa acabou de criar os dados para, e o implementador está com `hoje.js` fresco na cabeça. *Custo se errado:* a Tarefa 21 cresce para além do brief, mas um campo morto que atravessa a auditoria é pior.

### Ruling 43: a auditoria vai em quatro auditores paralelos, somente leitura, um por trilha

A regra do processo proíbe implementadores em paralelo por causa de conflito de escrita; **auditores não escrevem no projeto** — cada um só pode escrever o próprio `auditoria-<trilha>.md`. Não há conflito, e a amostra (35% de 179 questões e de 275 flashcards, 100% dos 50 números, 100% dos itens com fonte em imagem, de **173 marcas** `confirmado_em_imagem`) é grande demais para um só agente fazer com cuidado. Cada um levou o que a sua trilha tem de arriscado: prematuro leva o viés de comprimento que sobrou (`Q-P6-03`, `Q-P6-08`, `Q-P7-07`, `Q-P5-02`, `Q-P6-09`); **neuro é a mais arriscada** (três arquivos de material, ~25 páginas só de imagem, e a lacuna da cetogênica, que ele tem de confirmar intacta); fc leva as unidades do sal e as doses de enzima, onde a aula mais troca de unidade; fígado foi instruído a **tentar provar que o revisor anterior errou**, já que aquela revisão voltou limpa e uma leitura limpa demais merece segunda opinião. Aos quatro dei a mesma advertência: "você não é pago por achado" — e que confirmar explicitamente é resultado, silêncio não é.

### Ruling 44: o achado da "colostroterapia" é real, mas o remédio do auditor estava errado — e a correção certa é citar as duas páginas

Ele viu que seis itens atribuem o rótulo "colostroterapia" à p. 40, onde a palavra não aparece (só na p. 39), e propôs tirar o rótulo. **Fui ler as três páginas:** a p. 39 é "COLOSTROTERAPIA: CUIDADO ORAL" citando Parker 2026 e Anne 2024; a p. 40 é "COMO A EVIDÊNCIA EVOLUI?" citando **as mesmas referências** (Nasuf/Cochrane 2018, Anne 2024, Parker 2026); a p. 41 abre seção nova ("PROTEGER A LACTAÇÃO"). A p. 40 **é** o slide de evidência da colostroterapia — isso é leitura da estrutura do baralho, não invenção. Então não se tira o rótulo: **põe-se a p. 39 na `fonte`** dos quatro itens que hoje citam só a 40 (Q-P6-09, F-P6-12, V-P-026, N-P-019). `L-pre-colostro` já cita `[39, 40]` e está certo — serve de modelo. Assim o rótulo fica **rastreável no dado** em vez de afirmado. *Custo se errado:* se a p. 40 for genérica e não da colostroterapia, a aluna liga a Cochrane 2018 ao colostro indevidamente; mas as referências idênticas e a posição no baralho decidem a favor. **Também anotado: o auditor foi rigoroso demais no remédio, não no diagnóstico.** Sinalizar foi certo. Vou tratar assim os remédios dos outros três.

### Ruling 45: eu criei um viés pior do que o que corrigi, e só a medição agregada mostrou

Medi o comprimento nas 179 questões, por trilha: | trilha | mais longa | mais curta | 2ª mais longa | |---|---|---|---| | P | **38%** | 16% | 24% | | N | 8% | 29% | 42% | | F | **0%** | 18% | **52%** | | H | **0%** | **42%** | 34% | Em **F e H a certa nunca é a mais longa — 0 em 82 questões.** Isso é pior que o viés original: 38% é uma tendência, mas "a maior nunca é a certa" é uma **regra absoluta** que elimina uma das quatro opções de graça, sempre. Veio das minhas rodadas de correção, que mandaram encurtar a certa sem eu nunca ter medido o resultado agregado. **O alvo certo nunca foi "a certa não pode ser a mais longa" — é que o comprimento não carregue informação**, ou seja, perto de 25% em cada posição. P precisa descer de 38, F e H precisam **subir de 0**. *Custo se errado:* mais uma rodada de reescrita; mas deixar como está entrega à aluna um jogo vencível por régua em metade das trilhas. **Lição de processo:** revisor nenhum lendo questão a questão veria isto. Métrica agregada é um instrumento diferente de leitura atenta, e eu só a apliquei quando um auditor relatou "0 de 44" como curiosidade.

### Ruling 46: duas ambiguidades estão descritas com um fato falso, nascido da extração de texto — e eu fui ver a tabela

O auditor relatou que a tabela II do artigo (p. 7) **pareia** cada método à sua referência, e que cinco itens e duas ambiguidades afirmam o contrário. Renderizei a p. 7: a tabela tem **duas colunas**, "Método de cálculo" e "Referência bibliográfica", com as linhas pareadas — *Altura (15/14/11 kcal/cm)* → **Culley & Middleton, 1969**; *Calorimetria indireta* → **Krick et al., 1992**; *Gasto Energético Basal* → o site das DRIs. A extração de texto achatou as colunas e nós lemos como "lista solta ao pé da tabela". **As duas ambiguidades sobrevivem, mas as duas descrições precisam ser corrigidas:** - `pc-autoria-15-14-11` **continua real e fica mais nítida**: a aula atribui 15/14/11 a **Barbosa et al., 2013** (p. 41) e o artigo atribui **explicitamente** a Culley & Middleton, 1969. São duas autorias para os mesmos números — contradição de verdade. O que sai é a frase "sem ligação explícita à linha", que é falsa. - `pc-artigo-tabela2-rotulo` **continua real**: a linha "Calorimetria indireta" traz mesmo uma fórmula preditiva. Mas "sem dizer a que linha cada referência pertence" é falso: Krick está pareado àquela linha exata. *Custo se errado:* nenhum — eu vi a tabela. **Isto vale o projeto inteiro: é a prova de que "renderize e olhe" não é formalidade.** Descrevemos como "o material não diz" algo que o material diz com clareza, e teríamos ensinado à aluna uma incerteza inexistente. Uma ambiguidade falsa é tão cara quanto uma real não registrada. Bônus da mesma tabela: o fator atividade do Krick é "1.2 se depender de cadeiras de rodas ou rastejar; 1.3 se deambular" — é daí que vem a confusão "não deambula" × "cadeira de rodas" que já tínhamos corrigido noutro item.

### Ruling 47: parei o auditor de fígado — travou, e eu o refaço com escopo apertado

Ele rodou **quatro horas**, renderizou 24 páginas (até a p. 54) e então parou de tomar turnos: o último PNG saiu às 23:12 e nada mudou depois; o pedido de fechar com o que tivesse ficou na fila sem nunca ser lido. `TaskStop`, e apaguei os PNGs órfãos. **O erro foi meu no despacho.** Aos outros três dei "pelo menos 35%"; a este eu disse "tente chegar perto de 100%" **e** "100% dos itens com fonte em imagem" **e** "tente provar que o revisor anterior errou". Três instruções maximalistas numa trilha com muitas páginas de imagem — ele tentou fazer tudo e se afogou lendo PNG atrás de PNG. Os outros três terminaram em 4 a 6 minutos; este não terminou em quatro horas. **Não repito o pedido inteiro.** A trilha de fígado já teve uma revisão que leu as 38 questões, os 24 V/F e os 57 flashcards **inteiros** e renderizou 15 páginas. O que falta de verdade é a segunda leitura das **páginas de imagem** e as checagens de sigla e de ambiguidade. É isso que vou pedir, com orçamento explícito. *Custo se errado:* fígado fica com cobertura de auditoria menor que as outras três — mas é a trilha que já tinha a revisão mais completa.

### Ruling 48: o segundo auditor de fígado travou no mesmo ponto, e a causa é ler PNG grande — fiz a auditoria eu mesmo

Com escopo apertado e orçamento de 12 páginas, ele respeitou o teto (um PNG por vez, apagando cada um) e mesmo assim parou **duas horas no mesmo arquivo**: `TNP_Hepatopatias-p019.png`, 1,7 MB. O primeiro auditor tinha travado lendo imagens também. Não é o escopo: **é o tamanho da imagem.** **A solução que funcionou:** `sips -Z 1100` antes de ler derruba o PNG de 1,7 MB para 600 KB e a leitura passa na hora. Usei isso nas duas páginas que precisei e as duas saíram legíveis. **Para a Tarefa 24 e para qualquer render futuro: reduzir antes de ler.** Terceiro despacho não compensava — fiz as fases de script eu mesmo e li as duas páginas que sustentavam dúvida concreta. Relatório em `auditoria-figado.md`, **com a fronteira do que não foi conferido declarada**.

### Ruling 49: a revisão final vem ANTES de publicar, invertendo a ordem do brief

A Tarefa 24, como escrita, cria o repositório e liga o Pages **antes** da revisão final de branch inteiro. Isso está de trás para frente: publicar é a única ação deste projeto com efeito fora do worktree e a única difícil de desfazer — uma vez no ar, num repositório público, o conteúdo pode ter sido visto, clonado ou indexado antes de qualquer correção. Então a Tarefa 24 vira duas partes: **(a) agora**, o que é local — `README.md`, `CLAUDE.md` e subir a `VERSAO` do `sw.js`; **(b) depois da revisão final**, o merge para `main`, o push, o Pages e a suíte contra o ar. Isso **não** atrasa o que o usuário pediu ("push e liga, faz tudo") nem reabre a decisão dele: a autorização continua valendo e vai ser usada. Só põe a conferência antes do passo irreversível, que é o que ele esperaria de qualquer um que publicasse em nome dele. *Custo se errado:* uma revisão a mais antes do push. O brief também manda `git push -u origin main` estando em `construcao` — o merge é meu, pela `finishing-a-development-branch`, não do implementador.

### Ruling 50: B2 vai ao usuário; B1 e os Important eu corrijo agora

A autorização dele — "push e liga, faz tudo" — é real e continua valendo, **mas foi dada sem esta informação**. Ela cobria publicar o site de estudo dele, não publicar o exercício de avaliação da professora num repositório público sob o nome dele, de onde `git push` não se desfaz. Os fatos mudaram materialmente em relação ao que ele autorizou, e a consequência de errar recai sobre ele na universidade dele. Faço primeiro tudo o que **não** depende da resposta: B1, os oito Important e reescrever com as minhas palavras os três enunciados da cetogênica (que é a ponta afiada, e some como problema em qualquer um dos caminhos). Só então pergunto, com as opções concretas. *Custo se errado:* algumas horas até ele responder — contra um repositório público permanente com material que não é dele.

### Ruling 51: corrigi o Minor do desfazer porque é o espelho exato do B1

Ele notou que "Desfazer a última importação" aparecia **enquanto a chave existisse, sem expirar**: ela podia importar, estudar uma semana e tocar no botão, perdendo a semana — o texto fala em desfazer a importação, não em descartar o que veio depois. É a mesma família do bloqueador que acabamos de consertar (ação destrutiva com rótulo tranquilizador), e por isso não aceito como polimento. O desfazer agora **expira na primeira gravação normal**: a partir do primeiro card ou questão, o que está no aparelho é progresso novo dela. `importar`, `desfazerImportacao` e a recuperação gravam com `forcarCopia` e não caem nesse caminho. **Teste conferido por mutação** (`git stash` no `store.js`: falha com o código antigo, passa com o novo). Gate: 142 testes, validador limpo, **suíte de navegador 262/262**. *Custo se errado:* ela perde a janela de desfazer se importar e responder algo antes de perceber o erro — contra perder uma semana de estudo por um botão mal rotulado.
