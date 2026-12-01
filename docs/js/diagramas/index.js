/* Diagramas em SVG: o mesmo conteúdo do bloco da lição, visto como caminho em vez de lista.

   Nada aqui acrescenta informação. Cada caixa e cada seta reorganiza o que a página
   citada em "fontes" diz; o que o material não diz fica de fora e, quando a falta
   importa, aparece escrito na "nota" do diagrama.

   O desenho sai de listas (DIAGRAMAS, mais abaixo), em coluna única, para caber na
   largura do celular. Cada diagrama é uma sequência de blocos:
     fluxo    caixas em coluna, ligadas por setas
     leque    caixas em duas colunas (ou uma) penduradas numa linha-tronco
     pares    linhas "causa -> efeito" cujos efeitos convergem para a caixa seguinte
     paineis  quadros lado a lado em pilha, cada um com a sua função e as suas consequências
     arvore   decisão com saídas Sim/Não
   Cada diagrama também gera a versão em texto (lida pelo leitor de tela e aberta em
   "Ver em texto"). Cores: só variáveis de tokens.css, para os dois temas. */

import { esc, fonteTxt } from "../ui.js";

const L = 300; // largura do viewBox
const M = 10; // margem
const LARG = L - M * 2;
const ESPACO = 24; // altura da seta entre blocos
const FATOR_LETRA = 0.56; // largura média de um caractere, em múltiplos do tamanho da fonte

/** Quebra o texto em linhas de no máximo `max` caracteres, sem cortar palavra. */
function linhas(txt, max) {
  const saida = [];
  let atual = "";
  for (const p of String(txt).split(" ")) {
    if (!atual) atual = p;
    else if ((atual + " " + p).length <= max) atual += " " + p;
    else {
      saida.push(atual);
      atual = p;
    }
  }
  if (atual) saida.push(atual);
  return saida;
}

/** Uma caixa com texto centrado. `txt` pode ser lista (cada item é um parágrafo). */
function caixa(x, y, w, txt, { forte, tracejada, inversa, tam = 12, titulo, aviso, altMin = 36 } = {}) {
  const max = Math.floor((w - 14) / (tam * FATOR_LETRA));
  const todas = [
    ...(titulo ? linhas(titulo, max).map((t) => ({ t, b: true })) : []),
    ...[].concat(txt).flatMap((p) => linhas(p, max).map((t) => ({ t }))),
    ...(aviso ? linhas(aviso, max).map((t) => ({ t, av: true })) : []),
  ];
  const lh = tam + 3;
  const alt = Math.max(altMin, todas.length * lh + 14);
  const y0 = y + alt / 2 - ((todas.length - 1) * lh) / 2 + tam * 0.35;
  const spans = todas
    .map((l, i) => {
      const cls = l.av ? ' class="dg-aviso"' : l.b ? ' class="dg-negrito"' : "";
      return `<tspan x="${x + w / 2}" y="${y0 + i * lh}"${cls}>${esc(l.t)}</tspan>`;
    })
    .join("");
  const cls = ["dg-caixa", forte && "dg-forte", tracejada && "dg-tracejada", inversa && "dg-inversa"].filter(Boolean).join(" ");
  return {
    alt,
    svg: `<g><rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${alt}" rx="9"></rect><text class="dg-txt" style="font-size:${tam}px" text-anchor="middle">${spans}</text></g>`,
  };
}

function seta(x, y, altura) {
  return `<g class="dg-seta"><line x1="${x}" y1="${y}" x2="${x}" y2="${y + altura - 6}"></line><path d="M ${x - 4} ${y + altura - 7} L ${x} ${y + altura} L ${x + 4} ${y + altura - 7} Z"></path></g>`;
}

function linha(x1, y1, x2, y2) {
  return `<g class="dg-seta"><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"></line></g>`;
}

/** Ponta de seta horizontal, apontando para a direita, em (x, y). */
function pontaDireita(x, y) {
  return `<g class="dg-seta"><path d="M ${x - 7} ${y - 4} L ${x} ${y} L ${x - 7} ${y + 4} Z"></path></g>`;
}

function rotuloPequeno(x, y, txt, ancora = "middle", classe = "dg-rotulo") {
  return `<text class="${classe}" x="${x}" y="${y}" text-anchor="${ancora}">${esc(txt)}</text>`;
}

/* ───────────── blocos ───────────── */

/** Cadeia vertical de caixas. Aceita `setas: false` para uma escala (I a V, por exemplo). */
function fluxo(passos, y0, { x = M, w = LARG, setas = true, tam = 12 } = {}) {
  let y = y0;
  let svg = "";
  passos.forEach((p, i) => {
    const c = caixa(x, y, w, p.txt, { ...p, tam });
    svg += c.svg;
    y += c.alt;
    if (i < passos.length - 1) {
      if (setas) svg += seta(x + w / 2, y, ESPACO);
      y += setas ? ESPACO : 8;
    }
  });
  return { svg, y };
}

/** Leque: caixas penduradas numa linha-tronco. Em duas colunas, o tronco passa pelo meio. */
function leque({ itens, rotulo, colunas = 2 }, y0) {
  let svg = "";
  let y = y0;
  if (rotulo) {
    svg += rotuloPequeno(L / 2, y + 12, rotulo);
    y += 20;
  }
  const troncoX = colunas === 2 ? L / 2 : M + 6;
  const larg = colunas === 2 ? (LARG - 16) / 2 : LARG - 18;
  const xs = colunas === 2 ? [M, M + larg + 16] : [M + 18];
  const topo = y;
  let fim = y;
  for (let i = 0; i < itens.length; i += colunas) {
    const grupo = itens.slice(i, i + colunas).map((it) => (typeof it === "string" ? { txt: it } : it));
    const altura = Math.max(...grupo.map((o) => caixa(0, 0, larg, o.txt, { ...o, tam: 10.5, altMin: 34 }).alt));
    grupo.forEach((o, k) => {
      svg += caixa(xs[k], y, larg, o.txt, { ...o, tam: 10.5, altMin: altura }).svg;
      const meio = y + altura / 2;
      svg += linha(troncoX, meio, colunas === 2 && k === 0 ? xs[0] + larg : xs[k], meio);
    });
    fim = y + altura / 2;
    y += altura + 8;
  }
  svg += linha(troncoX, topo, troncoX, fim);
  return { svg, y: y - 8 };
}

/** Pares causa -> efeito; os efeitos convergem por um barramento à direita. */
function pares(linhasPares, y0) {
  const wCausa = 128;
  const folga = 22;
  const wEfeito = 112;
  const xEfeito = M + wCausa + folga;
  const barra = xEfeito + wEfeito + 12;
  let svg = "";
  let y = y0;
  const meios = [];
  linhasPares.forEach(([causa, efeito]) => {
    const altura = Math.max(
      caixa(0, 0, wCausa, causa, { tam: 10.5 }).alt,
      caixa(0, 0, wEfeito, efeito, { tam: 10.5, forte: true }).alt,
    );
    svg += caixa(M, y, wCausa, causa, { tam: 10.5, altMin: altura }).svg;
    svg += caixa(xEfeito, y, wEfeito, efeito, { tam: 10.5, forte: true, altMin: altura }).svg;
    const meio = y + altura / 2;
    svg += linha(M + wCausa, meio, xEfeito - 7, meio) + pontaDireita(xEfeito, meio);
    svg += linha(xEfeito + wEfeito, meio, barra, meio);
    meios.push(meio);
    y += altura + 10;
  });
  const fundo = y - 10 + 16;
  svg += linha(barra, meios[0], barra, fundo) + linha(barra, fundo, L / 2, fundo);
  return { svg, y: fundo };
}

/** Quadros empilhados: cada um tem título, uma caixa de função e a cadeia de consequências. */
function paineis(lista, y0) {
  let svg = "";
  let y = y0;
  lista.forEach((p) => {
    const x = M + 8;
    const w = LARG - 16;
    let dentro = y + 26;
    let miolo = "";
    const f = caixa(x, dentro, w, p.funcao, { forte: true, inversa: p.inverso, tam: 11 });
    miolo += f.svg;
    dentro += f.alt + ESPACO;
    miolo += seta(L / 2, dentro - ESPACO, ESPACO);
    const r = fluxo(p.passos, dentro, { x, w, tam: 11 });
    miolo += r.svg;
    const fim = r.y + 10;
    svg += `<rect class="dg-painel${p.inverso ? " dg-inversa" : ""}" x="${M}" y="${y}" width="${LARG}" height="${fim - y}" rx="12"></rect>`;
    svg += rotuloPequeno(M + 10, y + 17, p.titulo, "start", `dg-titulo-painel${p.inverso ? " dg-inversa-txt" : ""}`);
    svg += miolo;
    y = fim + 12;
  });
  return { svg, y: y - 12 };
}

/** Árvore de decisão. Filhos com subárvores ficam em colunas; folhas irmãs ficam empilhadas. */
const ehFolha = (n) => !n.filhos || !n.filhos.length;
const todasFolhas = (n) => !ehFolha(n) && n.filhos.every((f) => ehFolha(f.no));
function peso(n) {
  if (ehFolha(n)) return 0.45;
  if (todasFolhas(n)) return 1;
  if (n.filhos.length === 1) return peso(n.filhos[0].no);
  return n.filhos.reduce((s, f) => s + peso(f.no), 0);
}

function desenharNo(n, x0, x1, y, tam = 10.5) {
  const larg = x1 - x0;
  const c = caixa(x0, y, larg, n.txt, { tam, forte: !!n.forte, altMin: 32 });
  let svg = c.svg;
  const base = y + c.alt;
  if (ehFolha(n)) return { svg, y: base };

  const cx = (x0 + x1) / 2;
  if (todasFolhas(n)) {
    // folhas empilhadas, penduradas num tronco à esquerda; o Sim/Não vai em negrito dentro da caixa
    const troncoX = x0 + 6;
    const xl = x0 + 16;
    let yy = base + 12;
    let ultimo = yy;
    n.filhos.forEach((f) => {
      const folha = caixa(xl, yy, x1 - xl, f.no.txt, { tam, forte: !!f.no.forte, titulo: f.rotulo, altMin: 32 });
      svg += folha.svg;
      const meio = yy + folha.alt / 2;
      svg += linha(troncoX, meio, xl - 6, meio) + pontaDireita(xl, meio);
      ultimo = meio;
      yy += folha.alt + 8;
    });
    svg += linha(troncoX, base, troncoX, ultimo);
    return { svg, y: yy - 8 };
  }

  if (n.filhos.length === 1) {
    const f = n.filhos[0];
    svg += seta(cx, base, ESPACO);
    if (f.rotulo) svg += rotuloPequeno(cx + 6, base + 15, f.rotulo, "start");
    const r = desenharNo(f.no, x0, x1, base + ESPACO, tam);
    return { svg: svg + r.svg, y: r.y };
  }

  // várias colunas, com largura proporcional ao peso de cada subárvore
  const folga = 8;
  const total = n.filhos.reduce((s, f) => s + peso(f.no), 0);
  const util = larg - folga * (n.filhos.length - 1);
  const barra = base + 14;
  let xa = x0;
  let fundo = barra + ESPACO;
  const pontas = [];
  const parts = [];
  n.filhos.forEach((f) => {
    const wc = (util * peso(f.no)) / total;
    const r = desenharNo(f.no, xa, xa + wc, barra + ESPACO, tam);
    parts.push({ f, xc: xa + wc / 2, r });
    pontas.push(xa + wc / 2);
    fundo = Math.max(fundo, r.y);
    xa += wc + folga;
  });
  svg += linha(cx, base, cx, barra) + linha(pontas[0], barra, pontas[pontas.length - 1], barra);
  parts.forEach(({ f, xc, r }) => {
    svg += seta(xc, barra, ESPACO) + r.svg;
    if (f.rotulo) svg += rotuloPequeno(xc + 5, barra + 16, f.rotulo, "start");
  });
  return { svg, y: fundo };
}

function arvore({ raiz }, y0) {
  const r = desenharNo(raiz, M, L - M, y0);
  return r;
}

function fluxoBloco(b, y) {
  let svg = "";
  let topo = y;
  if (b.rotulo) {
    svg += rotuloPequeno(L / 2, y + 12, b.rotulo);
    topo += 20;
  }
  const r = fluxo(b.passos, topo, { setas: b.setas !== false });
  return { svg: svg + r.svg, y: r.y };
}

const DESENHO = { fluxo: fluxoBloco, leque, pares: (b, y) => pares(b.linhas, y), paineis: (b, y) => paineis(b.paineis, y), arvore };

/* ───────────── versão em texto ───────────── */

const plano = (txt) => [].concat(txt).join(" / ");
const rotuloItem = (p) => [p.titulo, plano(p.txt), p.aviso && `(${p.aviso})`].filter(Boolean).join(": ").replace(/: \(/, " (");

function caminhos(n, prefixo = []) {
  const aqui = [...prefixo, n.txt];
  if (ehFolha(n)) return [aqui.join(" → ")];
  return n.filhos.flatMap((f) => caminhos(f.no, f.rotulo ? [...aqui, f.rotulo] : aqui));
}

function textoDoBloco(b) {
  switch (b.tipo) {
    case "fluxo":
      return [(b.rotulo ? `${b.rotulo}: ` : "") + b.passos.map(rotuloItem).join(b.setas === false ? "; " : " → ")];
    case "leque":
      return [(b.rotulo ? `${b.rotulo} ` : "") + b.itens.map((i) => rotuloItem(typeof i === "string" ? { txt: i } : i)).join("; ")];
    case "pares":
      return [b.linhas.map(([c, e]) => `${c} → ${e}`).join("; ")];
    case "paineis":
      return b.paineis.map((p) => `${p.titulo}: ${[p.funcao, ...p.passos.map((q) => q.txt)].join(" → ")}`);
    case "arvore":
      return caminhos(b.raiz);
    default:
      return [];
  }
}

/* ───────────── os sete diagramas da §7.5 do design ───────────── */

export const DIAGRAMAS = {
  "cftr-tres-tecidos": {
    titulo: "O canal CFTR em três tecidos",
    trilha: "fc",
    legenda: "Nas vias respiratórias e no pâncreas, o CFTR deixa o cloro sair da célula; na glândula sudorípara o papel é o inverso: reabsorver o cloro do suor.",
    fontes: [
      { arquivo: "TNP_Fibrose_Cistica", pagina: 15, tipo: "slide" },
      { arquivo: "TNP_Fibrose_Cistica", pagina: 16, tipo: "slide" },
      { arquivo: "TNP_Fibrose_Cistica", pagina: 20, tipo: "slide" },
      { arquivo: "TNP_Fibrose_Cistica", pagina: 22, tipo: "slide" },
    ],
    blocos: [
      {
        tipo: "paineis",
        paineis: [
          {
            titulo: "Vias respiratórias (pp. 15 e 16)",
            funcao: "CFTR: saída de íons cloro para fora da célula, para a luz do bronquíolo",
            passos: [
              { txt: "Falha do CFTR: hiperabsorção de Na e H₂O para o interior das células" },
              { txt: "Muco espesso, desidratado" },
              { txt: "Infecção broncopulmonar crônica e obstrução das vias aéreas", forte: true },
            ],
          },
          {
            titulo: "Pâncreas (pp. 20 e 22)",
            funcao: "Mesmo processo do trato respiratório",
            passos: [
              { txt: "Secreção pancreática espessa" },
              { txt: "Obstrução dos ductos pancreáticos" },
              { txt: "Insuficiência pancreática", forte: true },
            ],
          },
          {
            titulo: "Glândula sudorípara (p. 22): o inverso",
            inverso: true,
            funcao: "CFTR: reabsorver íons cloro do suor para o interior das células",
            passos: [
              { txt: "Impacto na reabsorção de sódio" },
              { txt: "Suor salgado (hiperosmolar)", forte: true },
            ],
          },
        ],
      },
    ],
    nota: "A p. 22 diz que o papel do CFTR na glândula sudorípara é o inverso do trato respiratório e do pâncreas.",
  },

  "fc-tres-setas": {
    titulo: "Da falha do CFTR ao risco nutricional",
    trilha: "fc",
    legenda: "Três mecanismos diferentes empurram o estado nutricional para o mesmo lugar: mais necessidade, mais perdas e menos ingestão.",
    fontes: [{ arquivo: "TNP_Fibrose_Cistica", pagina: 35, tipo: "slide" }],
    blocos: [
      {
        tipo: "pares",
        linhas: [
          ["Esforço ventilatório, exacerbações, inflamação", "↑ necessidade energética"],
          ["Insuficiência pancreática, alterações do TGI", "↑ perdas nutricionais (↓ absorção)"],
          ["Sintomas GI, fatores psicológicos, dispneia", "↓ ingestão alimentar"],
        ],
      },
      { tipo: "fluxo", passos: [{ txt: "Deficiências de micronutrientes, perda de peso (ganho de peso insuficiente), crescimento e desenvolvimento inadequados", forte: true }, { txt: "Susceptibilidade a infecções, piora da função pulmonar e da capacidade funcional, piores desfechos" }] },
    ],
    nota: "A seta da p. 35 sai de cada causa para o seu efeito; os três efeitos convergem para a caixa das deficiências.",
  },

  "colestase-tcm-vitaminas": {
    titulo: "Colestase, má absorção, TCM e vitaminas lipossolúveis",
    trilha: "figado",
    legenda: "O distúrbio de excreção da bile leva à má absorção; o slide lista os prejuízos e, depois, as recomendações específicas.",
    fontes: [
      { arquivo: "TNP_Hepatopatias", pagina: 38, tipo: "slide" },
      { arquivo: "TNP_Hepatopatias", pagina: 39, tipo: "slide" },
      { arquivo: "TNP_Hepatopatias", pagina: 40, tipo: "slide" },
      { arquivo: "TNP_Hepatopatias", pagina: 41, tipo: "slide" },
      { arquivo: "TNP_Hepatopatias", pagina: 42, tipo: "slide" },
    ],
    blocos: [
      { tipo: "fluxo", passos: [{ txt: "Distúrbio de excreção da bile" }, { txt: "Má absorção", forte: true }] },
      {
        tipo: "leque",
        ligar: false,
        itens: [
          "Perda de calorias (gorduras) pelas fezes",
          "Redução da absorção de vitaminas lipossolúveis",
          "Impacto no crescimento ósseo e estatura",
          "Deficiência de ácidos graxos essenciais",
        ],
      },
      {
        tipo: "leque",
        colunas: 1,
        rotulo: "Recomendações específicas",
        itens: [
          { txt: "TCM: não depende da bile; absorvido direto nos enterócitos e levado ao fígado pela circulação portal (p. 39)", forte: true },
          "Fórmula com 30% de TCM e 70% de TCL; aumentar a proporção se cair nas curvas de crescimento (p. 40)",
          "O TCM não deve ser a fonte primária de gordura da dieta (p. 40)",
          "Ácidos graxos essenciais: pelo menos 10% do VET (p. 41)",
          { txt: "Vitaminas lipossolúveis A, D, E e K, com doses próprias (p. 42)", forte: true },
        ],
      },
    ],
    nota: "O TCM tem 8,3 kcal/g e o TCL, 9 kcal/g (p. 40). A seta de \"má absorção\" para os quatro prejuízos é leitura da disposição da p. 38, que os lista como tópicos da colestase. Não há seta dos prejuízos para as recomendações: os slides 39 a 42 não as ligam a eles.",
    ressalvas: [
      "A ligação da má absorção com os quatro prejuízos é leitura da disposição da p. 38, que os lista como tópicos.",
      "Os slides 39 a 42 não ligam as recomendações específicas aos prejuízos; por isso não há seta entre eles.",
    ],
  },

  "atresia-kasai-transplante": {
    titulo: "Atresia de vias biliares, Kasai e transplante",
    trilha: "figado",
    legenda: "O Kasai tenta drenar a bile, mas metade ou mais dos casos ainda evolui para cirrose; a atresia é a causa mais comum de transplante hepático em crianças.",
    fontes: [
      { arquivo: "TNP_Hepatopatias", pagina: 8, tipo: "slide" },
      { arquivo: "TNP_Hepatopatias", pagina: 9, tipo: "slide" },
      { arquivo: "TNP_Hepatopatias", pagina: 47, tipo: "slide" },
      { arquivo: "TNP_Hepatopatias", pagina: 50, tipo: "slide" },
    ],
    blocos: [
      {
        tipo: "fluxo",
        passos: [
          { titulo: "Atresia de vias biliares", txt: "Inflamação dos ductos biliares: obstrução progressiva e retenção da bile no fígado (p. 9)" },
          { txt: "Primeiras semanas de vida: icterícia (colestase), failure to thrive, deficiência de vitaminas lipossolúveis (p. 9)" },
          { titulo: "Portoenterostomia de Kasai", txt: "60 a 90 dias de vida: anastomose entre o fígado e o intestino delgado, para drenar a bile (p. 9)" },
          { txt: "Mesmo assim, 50 a 70% progridem para fibrose, cirrose e complicações da hipertensão portal (p. 9)" },
        ],
        ligar: false,
      },
      {
        tipo: "fluxo",
        rotulo: "Outras páginas, sem seta no slide",
        passos: [{ titulo: "Transplante hepático", txt: "Indicado quando a doença progride e não há outros meios eficazes de tratamento (p. 47)", forte: true }],
      },
    ],
    nota: "A p. 9 termina na cirrose e na hipertensão portal. A passagem para o transplante vem de outras páginas: a p. 47 dá o critério de indicação, e a atresia aparece como a causa mais comum de transplante (44%, p. 8; 56,2% dos 73 transplantes da Santa Casa, p. 50). Por isso não há seta da cirrose para o transplante.",
    ressalvas: ["Nenhum slide liga a cirrose ao transplante com uma seta; o transplante vem das pp. 8, 47 e 50 e fica sem seta."],
  },

  "gmfcs-niveis": {
    titulo: "GMFCS, níveis I a V",
    trilha: "neuro",
    legenda: "A classificação da função motora grossa na paralisia cerebral, do nível I ao V, como está no slide.",
    fontes: [{ arquivo: "TNP_Paralisia_Cerebral", pagina: 20, tipo: "slide" }],
    blocos: [
      {
        tipo: "fluxo",
        setas: false,
        passos: [
          { titulo: "Nível I", txt: "Anda s/ limitações" },
          { titulo: "Nível II", txt: "Anda s/ limitações", aviso: "O slide repete aqui a frase do nível I.", tracejada: true },
          { titulo: "Nível III", txt: "Anda com dispositivo auxiliar locomoção" },
          { titulo: "Nível IV", txt: "Automobilidade com limitações (cadeira de rodas)" },
          { titulo: "Nível V", txt: ["Transportado por cadeiras de rodas c/ alimentação VO", "Transportado por cadeiras de rodas c/ sonda ou gastrostomia"] },
        ],
      },
    ],
    nota: "Lacuna do material: a p. 20 não liga nenhum nível a uma repercussão nutricional, e o artigo de PC não usa o GMFCS. As necessidades de energia por mobilidade (altura × 15, 14 ou 11 kcal, p. 41; 50 a 70% das necessidades em cadeira de rodas ou gastrostomia, p. 42) não citam os níveis. Por isso o diagrama traz só o que o slide diz.",
    ressalvas: ["O slide repete no nível II a frase do nível I.", "A p. 20 não associa nenhum nível a uma repercussão nutricional."],
  },

  "via-alimentacao-algoritmo": {
    titulo: "Algoritmo da via de alimentação: seleção da via de acesso da TNE",
    trilha: "neuro",
    legenda: "Três perguntas decidem a via: o trato gastrointestinal funciona, a nutrição enteral passa de 6 semanas e há risco de aspiração.",
    fontes: [{ arquivo: "TNP_Paralisia_Cerebral", pagina: 48, tipo: "slide" }],
    blocos: [
      {
        tipo: "arvore",
        raiz: {
          txt: "TGI funcionante?",
          forte: true,
          filhos: [
            { rotulo: "Não", no: { txt: "NPT" } },
            {
              rotulo: "Sim",
              no: {
                txt: "NE > 6 semanas?",
                filhos: [
                  {
                    rotulo: "Não",
                    no: {
                      txt: "SNE",
                      filhos: [
                        {
                          no: {
                            txt: "Risco de aspiração pulmonar?",
                            filhos: [
                              { rotulo: "Não", no: { txt: "SNG" } },
                              { rotulo: "Sim", no: { txt: "Sonda nasoduodenal ou nasojejunal" } },
                            ],
                          },
                        },
                      ],
                    },
                  },
                  {
                    rotulo: "Sim",
                    no: {
                      txt: "Ostomia",
                      filhos: [
                        {
                          no: {
                            txt: "Risco de aspiração?",
                            filhos: [
                              { rotulo: "Não", no: { txt: "Gastrostomia" } },
                              { rotulo: "Sim", no: { txt: "Jejunostomia" } },
                            ],
                          },
                        },
                      ],
                    },
                  },
                ],
              },
            },
          ],
        },
      },
    ],
    nota: "No slide, uma seta liga a caixa NPT à caixa \"Não\" que leva à SNE, sem explicar o motivo; essa ligação não foi desenhada. As siglas são as do slide, que não as desdobra.",
    ressalvas: ["O slide liga a caixa NPT à caixa Não que leva à SNE, sem explicar; essa ligação não está desenhada."],
  },

  "prematuro-transicao-vias": {
    titulo: "Transição das vias no prematuro",
    trilha: "prematuro",
    legenda: "Da nutrição parenteral à autonomia alimentar: reduzir uma via exige olhar o aporte que a outra está dando.",
    fontes: [
      { arquivo: "TNP_Prematuro", pagina: 17, tipo: "slide" },
      { arquivo: "TNP_Prematuro", pagina: 21, tipo: "slide" },
      { arquivo: "TNP_Prematuro", pagina: 38, tipo: "slide" },
      { arquivo: "TNP_Prematuro", pagina: 50, tipo: "slide" },
    ],
    blocos: [
      {
        tipo: "fluxo",
        ligar: false,
        passos: [
          { titulo: "1 · Parenteral", txt: "Suporte quando a via enteral é insuficiente; reavaliar o aporte diário" },
          { titulo: "2 · Parenteral + enteral", txt: "Durante a transição, somar os nutrientes ofertados pelas duas vias" },
          { titulo: "3 · Enteral / oral", txt: "Progredir conforme a condição clínica até a oferta plena e o preparo para mamar", forte: true },
        ],
      },
      {
        tipo: "leque",
        colunas: 1,
        rotulo: "Na via enteral",
        itens: [
          { txt: "Ponto de decisão, fortificação: a ESPGHAN sugere considerar o início com volumes enterais de cerca de 40 a 100 mL/kg/dia, adaptando à condição clínica e ao protocolo (p. 38)", forte: true },
          "Via gástrica por sonda, frequente antes da maturação; via oral quando há prontidão clínica e habilidades alimentares (p. 21)",
          "Prontidão: estabilidade cardiorrespiratória, sinais de fome e alerta, coordenação de sucção, deglutição e respiração (p. 50)",
        ],
      },
    ],
    nota: "A p. 17 avisa: a redução de uma via exige atenção ao aporte fornecido pela outra. O slide não diz em qual das três etapas a fortificação começa: dá só a faixa de volume enteral. Por isso não há seta da etapa 3 para os itens abaixo.",
    ressalvas: ["O slide não diz em qual etapa a fortificação começa; não há seta da etapa 3 para fortificação, sonda e prontidão."],
  },
};

/* ───────────── montagem ───────────── */

/** Junta as páginas do mesmo arquivo: "TNP_Fibrose_Cistica · slides 15, 16 e 22". */
function fontesTxt(fontes) {
  const grupos = new Map();
  for (const f of fontes) {
    const chave = `${f.arquivo}|${f.tipo}`;
    if (!grupos.has(chave)) grupos.set(chave, []);
    grupos.get(chave).push(f);
  }
  return [...grupos.values()]
    .map((fs) => {
      if (fs.length === 1) return fonteTxt(fs[0]);
      const pgs = fs.map((f) => f.pagina);
      const lista = `${pgs.slice(0, -1).join(", ")} e ${pgs.at(-1)}`;
      const { arquivo, tipo } = fs[0];
      return tipo === "slide" ? `${arquivo} · slides ${lista}` : tipo === "artigo" ? `${arquivo} · artigo pp. ${lista}` : `${arquivo} · pp. ${lista}`;
    })
    .join(" · ");
}


/** Devolve o HTML da figura: o SVG, a legenda, a fonte e a versão em texto. */
export function diagrama(id) {
  const d = DIAGRAMAS[id];
  if (!d) return "";
  let svg = "";
  let y = M;
  d.blocos.forEach((b, i) => {
    const r = DESENHO[b.tipo](b, y);
    svg += r.svg;
    y = r.y;
    if (i === d.blocos.length - 1) return;
    // A seta entre blocos é uma afirmação de sequência: só existe quando o slide a sustenta.
    if (b.ligar !== false && b.tipo !== "paineis") {
      svg += seta(L / 2, y, ESPACO);
      y += ESPACO;
    } else y += 14;
  });
  const alt = y + M;
  const textos = d.blocos.flatMap(textoDoBloco);
  const ressalvas = d.ressalvas || [];
  const rotulo = `${d.titulo}. ${textos.join(". ")}${ressalvas.length ? `. Ressalvas do material: ${ressalvas.join(" ")}` : ""}`;
  return `<figure class="diagrama" data-trilha="${esc(d.trilha)}" data-diagrama="${esc(id)}">
    <figcaption><span class="olho">Diagrama</span> ${esc(d.titulo)}</figcaption>
    <svg viewBox="0 0 ${L} ${Math.ceil(alt)}" role="img" aria-label="${esc(rotulo)}">${svg}</svg>
    <p class="dg-legenda">${esc(d.legenda)}</p>
    ${d.nota ? `<p class="dg-legenda">${esc(d.nota)}</p>` : ""}
    <p class="fonte">Fonte: ${esc(fontesTxt(d.fontes))}</p>
    <details class="dg-texto"><summary>Ver em texto</summary>${textos.map((t) => `<p>${esc(t)}</p>`).join("")}${ressalvas.map((r) => `<p class="dg-ressalva">${esc(r)}</p>`).join("")}${
      d.nota ? `<p>${esc(d.nota)}</p>` : ""
    }</details>
  </figure>`;
}
