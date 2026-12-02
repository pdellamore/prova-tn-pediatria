# Auditoria de fidelidade (Tarefa 23)

Registro de como o conteúdo do site foi conferido contra o material e do que mudou por causa disso. A regra que mede tudo aqui: **o conteúdo vem exclusivamente de `material-texto/`**; página do PDF, capa = 1.

## Em uma frase

Quatro auditores somente-leitura, um por trilha, conferiram os itens contra o texto extraído e contra as páginas renderizadas em imagem (cerca de 70). **Em prematuro, neuro e fibrose cística, a conferência foi item a item e não houve erro de número, dose, faixa ou unidade.** No fígado a cobertura foi menor (os 9 números dos mini-jogos, as siglas expandidas, os itens que citam ambiguidades e os mnemônicos; ver a fronteira) e também não achou erro desse tipo, mas não vale como conferência da trilha inteira. Nenhum item decide uma ambiguidade; a lacuna da dieta cetogênica continua intacta. O que apareceu foi rótulo, atribuição, marca de página e o comprimento das alternativas.

## O que foi conferido

| Trilha | Questões | Flashcards | V/F | Números | Ligar | Lições | Páginas renderizadas e vistas |
|---|---|---|---|---|---|---|---|
| Prematuro (P1–P7) | 50/50 | 72/72 | 31/31 | 19/19 | 10/10 | 7/7 | 14 |
| Neuro e PC (N1–N7) | 47/47 | 82/82 | 26/26 | 11/11 | 9/9 | 7/7 | 23 |
| Fibrose cística (F1–F6) | 44/44 | 64/64 | 23/23 | 11/11 | 6/6 | 6/6 | 28 |
| Fígado (H1–H5) | ver a fronteira abaixo | | | 9/9 | | | 2 |

Nas três primeiras trilhas, cada item foi comparado com a página citada em `fonte`, incluindo justificativa e todos os `porque_erradas`; o plano pedia 35%, e se fez 100%. Também no prematuro foi conferido o diagrama `prematuro-transicao-vias`.

Páginas renderizadas e vistas:
- **Prematuro:** 5, 7, 9, 20, 28, 36, 38, 40, 42, 43, 44, 49, 50, 53.
- **Neuro e PC:** aula de PC 15, 17, 18, 20, 26, 32, 35, 36, 39, 40, 41, 42, 44, 47, 48, 49, 54, 56, 61, 62, 64; artigo de PC p. 7 (tabelas I e II); neuropediatria p. 19.
- **Fibrose cística:** 5, 7, 8, 9, 10, 11, 12, 13, 15, 17, 18, 20, 22, 27, 28, 31, 35, 37, 38, 39, 40, 46, 47, 54, 55, 56, 58, 63.
- **Fígado:** 19 e 53.

Nas imagens, o que se via bateu com a camada de texto, salvo onde está dito abaixo.

## O que foi achado e corrigido

| | Achado | O que foi feito |
|---|---|---|
| A | **A tabela II do artigo de PC pareia referência e linha.** A p. 7 tem duas colunas, "Método de cálculo" e "Referência bibliográfica": ingestão pelo gasto basal → site das DRIs; "calorimetria indireta" → Krick et al., 1992; altura (15/14/11 kcal/cm) → Culley e Middleton, 1969. A extração de texto achatou as colunas, e o site afirmava que o artigo "não liga a referência à linha". Era falso. | Cinco itens passaram a dizer que o artigo **atribui explicitamente**: `V-N-016`, `F-N5-10`, `Q-N5-07` e as lições `N5-b4` e `N5-b5` (e a frase do feynman de N5). As duas ambiguidades **continuam reais, com a descrição corrigida**: `pc-autoria-15-14-11` (a aula atribui o 15/14/11 a Barbosa et al., 2013; o artigo, na coluna pareada, a Culley e Middleton, 1969: duas autorias para o mesmo número) e `pc-artigo-tabela2-rotulo` (a linha rotulada "calorimetria indireta" traz mesmo uma fórmula preditiva, e a referência pareada é Krick). Os números 15/14/11 estão certos e não mudaram. |
| B | A p. 40 ("Como a evidência evolui?") traz as mesmas referências da colostroterapia da p. 39 (Nasuf/Cochrane 2018, Anne 2024, Parker 2026); a p. 41 abre outra seção. O rótulo "colostroterapia" na p. 40 está certo, mas os itens citavam só a p. 40. | Rótulo mantido; a p. 39 entrou na `fonte` de `Q-P6-09`, `F-P6-12`, `V-P-026` e `N-P-019` (`L-pre-colostro` já tinha `[39, 40]`). |
| C | A lição `F4-b5` expandia "AMB" como "área muscular do braço". No material a sigla aparece uma vez, crua ("Medidas complementares: CB, AMB, PCT"). | Expansão retirada. É a terceira recaída da família "sigla expandida sem lastro", depois de WFL e DHGNA. |
| D | O mnemônico de `F1-b3` dizia "V é produzida em pouca quantidade", só a leitura da figura da p. 7, enquanto a tabela e o `cuidado` do bloco mandam guardar as duas leituras da classe V (p. 6: atividade celular com função residual; p. 7: síntese reduzida). | A frase passou a carregar as duas leituras e a dizer que o slide não esclarece se é o mesmo mecanismo. |
| E | `Q-N6-03`: "a via oral é a primeira opção no slide anterior"; o slide anterior (p. 47) é a 2ª opção, a via oral como 1ª está na p. 43. E o título do algoritmo da p. 48, entre aspas, era parafraseado. | Frase corrigida; o título passou a ser "Seleção via acesso TNE", literal, em `Q-N6-03`, `F-N6-08` e na lição `N6-b3`. |
| F | `H5-b5`: `fonte.pagina` `[53, 54]`, mas `confirmado_em_imagem` só `[54]`; o conteúdo vem da figura da p. 53. | Marca passou a `[53, 54]`. |
| G | **Viés do comprimento**, ver a seção seguinte. | 40 questões reescritas só na redação (6 + 7 + 11 + 16). |
| H | Comentário de `docs/js/ui.js` dizia que `pagina` é lista de páginas "vizinhas"; `P3-b4` usa `[20, 28, 38]`. | Comentário corrigido. |

### O viés do comprimento

O que se media: com que frequência a alternativa certa é a mais longa, a 2ª, a mais curta etc. (caracteres, sem os `**`). Ao acaso, com cinco alternativas, cada posição receberia 20%.

Antes, a certa era a mais longa em 38% das questões de prematuro, mas em **0 de 82** nas de fibrose cística e fígado: "a maior nunca é a certa" é uma regra absoluta que elimina uma opção de graça, pior que um viés de tendência. Ela veio de rodadas anteriores de revisão que mandaram encurtar a certa sem medir o agregado. O alvo não é "a certa não pode ser a mais longa", e sim **que o comprimento não carregue informação**.

Correção feita só na **redação**: encurtar uma certa ou um distrator longo demais, alongar um curto demais, sem trazer informação que o material não tenha. Foram mexidas 40 questões: 6 em P, 7 em N, 11 em F e 16 em H (8 para a certa deixar de ser sempre menor que alguma distratora, 8 para deixar de ser a mais curta). Posição da certa (A–E) já estava equilibrada e não mudou.

Antes e depois, com a frequência de a certa ser a mais longa, a 2ª mais longa e a mais curta (empates contam como a posição mais alta, e como a mais curta quando nenhuma é menor). A coluna "antes" vem da medição do controlador; a "depois" foi medida de novo, com a 2ª definida como "exatamente uma alternativa é mais longa", então a coluna da 2ª não é comparável ao milímetro:

| trilha | mais longa (antes → depois) | 2ª mais longa | mais curta |
|---|---|---|---|
| P (50) | 38% → **26%** | 24% → 34% | 16% → 16% |
| N (47) | 8% → **23%** | 42% → 28% | 29% → 30% |
| F (44) | 0% → **25%** | 52% → 27% | 18% → 18% |
| H (38) | 0% → **21%** | 34% → 18% | 42% → **21%** |

Ressalvas: (1) em P, quando só se contam as estritamente mais curtas, a certa fica em 8% (as demais são empates de formato paralelo, como "Menos de 1.500 g"); é a célula mais fora do alvo e não foi mexida mais porque o resto das questões de P tem alternativas de formato paralelo, onde o comprimento já não informa. (2) A 2ª mais longa em P (34%) está no limite do aceitável. (3) Foram medidas 179 questões, então cada célula oscila uns 3 a 4 pontos por questão tocada.

Nenhuma questão deixou de ser equilibrada por falta de material: todas as alterações foram de redação.

## O que foi visto e deixado, com o motivo

- **Nenhuma ambiguidade nova.** As quatro auditorias deram zero "Vira ambiguidade". A sugestão do auditor do prematuro, de registrar a p. 40 como ambiguidade, foi descartada: a p. 40 repete as referências da p. 39 e a decisão foi só citar as duas páginas.
- **Afirmações corrigidas por erro de conteúdo ou por não se sustentarem no material:** A (o artigo pareia, sim, referência e linha), D (mnemônico que escolhia um lado), E ("slide anterior" e título entre aspas) e a expansão "AMB" (C). Nenhuma outra foi retirada.
- Notas de baixo risco, **deixadas como estão**, todas paráfrases ou inferências razoáveis e já rotuladas como apoio, não erros: "ameaça à lactação" (slide 43, a palavra é do item); `Q-P3-04`, opção 3, mistura dois casos na explicação; `Q-P6-06` opção 0 ("em relação ao dia anterior" é do distrator); `P1-b1` ("o que dá" liga duas informações que o slide só põe lado a lado); "sem citar a fonte" vale só para o slide 53; "NP" expandida em `Q-P4-02`; grupos de Day sem o "pelo menos" em `F-N4-08` e `L-neu-day`; "PA" lido como peso atual, "NE/TNE" sem expansão no slide (`N5-b6`, `N4-b9`, `F-N6-08`, `N6-b3`); "RDA × PA não é nenhum dos métodos" (`Q-N5-08`, `N5-b6`); `N7-b3` e `N7-b4` (frase agrupada atribui "separado da dieta" também ao valproico); `F-N6-14`/`N6-b7` (15 a 50% e crianças alimentadas por sonda); `N-N-004` ("dentro dos 60%"); ids com saltos na neuro (só informativo); expansões emprestadas de outra aula em `Q-F5-07` e `F4-b5` (CB e PCT, vindas do artigo de PC); `Q-F6-06` ("só" no início da NE); `F4-b4` ("instável"); grafia "creatininúria" em `caso-fc-sal`.
  Quem for revisar de novo pode começar por elas, se quiser apertar mais.
- **Sal e enzimas na FC**: sem troca de unidade e sem dose inventada. O fator de conversão em gramas de sal (25 mmol/g para o lactente, 17 mEq/g para a criança) é escolha do site, dita no `detalhe` e na ambiguidade `fc-sal-unidades`.
- **Dieta cetogênica**: nenhum item preenche a lacuna (sem equação de Freeman, DRIs, kcal/kg ou meta proteica).
- **`N-H-004`** (JAMA 2019, p. 19) é o exemplo do que o projeto quer: a resposta e os três distratores saem todos da mesma figura.

## A fronteira: o que não foi conferido

- **O texto das 40 questões reescritas no item G não foi auditado depois da reescrita.** As quatro auditorias conferiram o conteúdo antes; a reescrita veio depois. Ela foi lida, questão a questão, por uma revisão de tarefa (a certa continua certa e única nas 40, nenhum distrator ficou defensável, nenhum conteúdo mudou), mas isso é revisão da mudança, não conferência de fidelidade contra o material. Quem auditar de novo deve partir do diff do commit `0faf2c5` em `docs/data/questoes.json` (mostra as questões tocadas), não das auditorias antigas.
- **P. 48 da aula de PC:** o título "Seleção via acesso TNE" foi conferido na imagem depois da correção (E).

- **Fígado: escopo reduzido de propósito.** Dois agentes travaram na mesma tarefa, e a auditoria da trilha foi feita pelo controlador, cobrindo só o que a revisão anterior não havia coberto: os 9 números dos mini-jogos (100%), uma varredura por script das siglas expandidas, os itens que citam as duas ambiguidades da trilha e os sete mnemônicos. **Não se reliam item a item as 38 questões, os 57 flashcards e os 24 V/F** (a revisão anterior os havia lido por inteiro, sem achado), foram renderizadas só duas páginas (19 e 53) e não se reconferiram as tabelas de `ligar.json` da trilha. As demais páginas de imagem do fígado seguem com uma só leitura.
- **Prematuro:** a p. 33 foi renderizada e não vista (nenhum item a cita); os slides só de texto (15, 17, 19, 24–27, 30, 31, 34, 35, 37, 39, 46, 47, 52, 55) foram conferidos pela camada de texto, sem ver o render de cada um. Não se conferiu a coerência de ids de `preteste`/`bloco`.
- **Neuro:** as pp. 63–64 da aula (animação: só rótulos no render) e os números do caso foram conferidos pela camada de texto; pp. 50–53, 55 e 57 da aula, neuropediatria pp. 4–18, 20 e 21, o exercício de cetogênica (`.docx`) e a p. 8 do artigo (tabela III e Figura I) não foram renderizados. A tabela III e a Figura I foram conferidas pelas pp. 62 e 44 da aula, que as reproduzem.
- **Fibrose cística:** o site no navegador não foi executado; `chefoes.json`, `etapas.json`, `badges.json`, o JS dos mini-jogos e os SVGs dos diagramas `cftr-tres-tecidos` e `fc-tres-setas` (só os textos das lições) não foram auditados.
- **Para todas as trilhas:** a auditoria é contra o material da aula. **Não se verificou** se os números dos slides coincidem com as diretrizes originais (OMS, ESPGHAN, AAP, KDIGO etc.). Também ficou de fora a parte visual dos itens no navegador.
