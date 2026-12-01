/* Diagramas em SVG para os seis mecanismos centrais (codificação dupla:
   o mesmo conteúdo do bloco, visto como caminho em vez de lista).

   Nada aqui acrescenta informação: cada caixa é uma expressão que está no
   slide indicado em "fonte". O SVG é desenhado por código a partir das listas
   abaixo, em coluna única, para caber na largura do celular. */

import { esc } from "../ui.js";

const L = 300; // largura do viewBox
const MARGEM = 10;
const ALT_CAIXA = 46;
const ESPACO = 26; // espaço da seta entre caixas

/** Quebra o texto em linhas de no máximo `max` caracteres, sem cortar palavra. */
function linhas(txt, max) {
  const palavras = txt.split(" ");
  const saida = [];
  let atual = "";
  for (const p of palavras) {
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

function caixa(x, y, w, txt, { forte = false, pequena = false } = {}) {
  const max = pequena ? 18 : 30;
  const ls = linhas(txt, max);
  const tamanho = pequena ? 10.5 : 12;
  const alt = Math.max(pequena ? 34 : ALT_CAIXA, ls.length * (tamanho + 3) + 18);
  const y0 = y + alt / 2 - ((ls.length - 1) * (tamanho + 3)) / 2;
  const texto = ls
    .map((l, i) => `<tspan x="${x + w / 2}" y="${y0 + i * (tamanho + 3)}">${esc(l)}</tspan>`)
    .join("");
  return {
    alt,
    svg: `<g><rect class="dg-caixa${forte ? " dg-forte" : ""}" x="${x}" y="${y}" width="${w}" height="${alt}" rx="10"></rect>
      <text class="dg-txt" style="font-size:${tamanho}px" text-anchor="middle">${texto}</text></g>`,
  };
}

function seta(x, y, altura) {
  return `<g class="dg-seta"><line x1="${x}" y1="${y}" x2="${x}" y2="${y + altura - 7}"></line>
    <path d="M ${x - 4} ${y + altura - 8} L ${x} ${y + altura} L ${x + 4} ${y + altura - 8} Z"></path></g>`;
}

/** Cadeia vertical de caixas ligadas por setas. */
function fluxo(passos, y0) {
  let y = y0;
  let svg = "";
  passos.forEach((p, i) => {
    const c = caixa(MARGEM, y, L - MARGEM * 2, p.txt, { forte: !!p.forte });
    svg += c.svg;
    y += c.alt;
    if (i < passos.length - 1) {
      svg += seta(L / 2, y, ESPACO);
      y += ESPACO;
    }
  });
  return { svg, y };
}

/** Leque de consequências: duas colunas de caixas menores abaixo de um tronco. */
function ramos(itens, y0) {
  const larg = (L - MARGEM * 2 - 16) / 2;
  let svg = `<g class="dg-seta"><line x1="${L / 2}" y1="${y0}" x2="${L / 2}" y2="${y0 + 12}"></line>
    <line x1="${MARGEM + larg / 2}" y1="${y0 + 12}" x2="${L - MARGEM - larg / 2}" y2="${y0 + 12}"></line></g>`;
  let y = y0 + 12;
  const alturas = [];
  itens.forEach((it, i) => {
    const col = i % 2;
    const x = MARGEM + col * (larg + 16);
    if (col === 0) {
      svg += `<g class="dg-seta"><line x1="${MARGEM + larg / 2}" y1="${y}" x2="${MARGEM + larg / 2}" y2="${y + 14}"></line></g>`;
      if (itens[i + 1])
        svg += `<g class="dg-seta"><line x1="${L - MARGEM - larg / 2}" y1="${y}" x2="${L - MARGEM - larg / 2}" y2="${y + 14}"></line></g>`;
    }
    const c = caixa(x, y + 14, larg, it, { pequena: true });
    svg += c.svg;
    alturas.push(c.alt);
    if (col === 1 || i === itens.length - 1) {
      const passo = 14 + Math.max(...alturas.slice(-2));
      y += passo;
      if (itens[i + 1]) {
        svg += `<g class="dg-seta"><line x1="${MARGEM + larg / 2}" y1="${y}" x2="${L - MARGEM - larg / 2}" y2="${y}"></line></g>`;
      }
    }
  });
  return { svg, y };
}

export const DIAGRAMAS = {
  "substrato-intensidade": {
    titulo: "Quem fornece energia em cada intensidade",
    legenda: "Proteína / carboidrato / gordura, em %. Quanto mais intenso o esforço, mais carboidrato — no pique a gordura quase some.",
    fonte: { arquivo: "NE_Exercicio_Aerobico", pagina: 4 },
    passos: [
      { txt: "Repouso — 5 / 35 / 60" },
      { txt: "Exercício leve a moderado — 5 / 40 / 55" },
      { txt: "Resistência aeróbia de alta intensidade — 8 / 75 / 17" },
      { txt: "Pique de alta intensidade — 2 / 95 / 3", forte: true },
    ],
    nota: "A reserva de glicogênio é de ~2.000 kcal; a de gordura passa de 70.000 kcal.",
  },
  "get-componentes": {
    titulo: "Como se monta o GET",
    legenda: "Três parcelas, nesta ordem. O fator de atividade multiplica a TMB; o exercício entra somando depois.",
    fonte: { arquivo: "NE_Estimativa_VET", pagina: 5 },
    passos: [
      { txt: "TMB — equação de predição ou calorimetria indireta" },
      { txt: "× FA — fator de atividade ocupacional (RDA, 1989)" },
      { txt: "+ EF — gasto específico com o exercício físico" },
      { txt: "GET — gasto energético total", forte: true },
    ],
    ramos: [
      "MET × peso × tempo em horas",
      "kcal/kg/min × minutos × peso",
      "kcal/min × minutos",
      "Dia de treino ou média semanal",
    ],
  },
  "lea-reds": {
    titulo: "Da disponibilidade energética à RED-S",
    legenda: "O caminho que transforma uma conta em diagnóstico: o corte de 30 kcal/kg de massa magra é a porta de entrada.",
    fonte: { arquivo: "NE_Exercicio_Aerobico", pagina: 10 },
    passos: [
      { txt: "Ingestão energética diária − gasto com exercício" },
      { txt: "Dividido pela massa magra (kg)" },
      { txt: "DE abaixo de 30 kcal/kg/d = LEA" },
      { txt: "RED-S — deficiência energética relativa no esporte", forte: true },
    ],
    ramos: [
      "Função menstrual",
      "Saúde óssea",
      "Endócrino e metabólico",
      "Imunológico e hematológico",
      "Queda da resistência e da força",
      "Mais risco de lesão",
      "Menor resposta ao treino",
      "Humor e concentração",
    ],
    nota: "Efeitos na saúde e na performance, pelo consenso do COI sobre RED-S (2018).",
  },
  "nitrato-no": {
    titulo: "Do nitrato da dieta ao óxido nítrico",
    legenda: "Duas entradas levam ao mesmo NO: o nitrato da dieta, pela via NO₃⁻ → NO₂⁻, e a L-arginina, pela NOS com oxigênio.",
    fonte: { arquivo: "NE_Suplementacao", pagina: 64 },
    passos: [
      { txt: "Dieta — nitrato (NO₃⁻) e L-arginina (+ O₂)" },
      { txt: "NO₃⁻ reduzido a nitrito (NO₂⁻)" },
      { txt: "NO₂⁻ → NO · L-arginina → NO pela NOS" },
      { txt: "Óxido nítrico (NO)", forte: true },
    ],
    ramos: [
      "Vasodilatação",
      "Angiogênese",
      "Respiração mitocondrial",
      "Biogênese mitocondrial",
      "Captação de glicose",
      "Manipulação de Ca²⁺ do RS",
    ],
    nota: "No slide, os seis efeitos do NO desembocam numa última caixa: resistência à fadiga, eficiência esportiva e desempenho esportivo. Dose de 310 a 560 mg/dia; agudo 2 a 3 h antes, crônico por mais de 3 dias, sustentando até 15 dias.",
  },
  "betaalanina-carnosina": {
    titulo: "Beta-alanina, carnosina e o H⁺",
    legenda: "A beta-alanina não age sozinha: ela é o substrato limitante da carnosina, e é a carnosina que tampona o H⁺ da glicólise.",
    fonte: { arquivo: "NE_Suplementacao", pagina: 71 },
    passos: [
      { txt: "β-alanina + L-histidina" },
      { txt: "Carnosina sintetase, com ATP → ADP + Pi" },
      { txt: "Carnosina no músculo (fibras tipo II)" },
      { txt: "Capta o H⁺ liberado na glicólise" },
      { txt: "↓ [H⁺] e ↑ pH", forte: true },
    ],
    nota: "A conversão e a carnosinase estão na p. 71; o ↓[H⁺] e ↑pH, na p. 72; os percentuais, na p. 74. A carnosinase faz o caminho inverso. A suplementação eleva a carnosina em 60 a 80% em média (variação de 20 a 200%), com ganho de 3 a 5% na capacidade de tamponamento.",
  },
  "bebida-esvaziamento": {
    titulo: "O caminho da bebida até a circulação",
    legenda: "O gargalo é o estômago: o intestino absorve mais do que o estômago consegue entregar.",
    fonte: { arquivo: "NE_Hidratacao", pagina: 24 },
    passos: [
      { txt: "Bebida com 6 a 10% de CHO, 280 a 340 mOsmol/kg" },
      { txt: "Estômago — manter 400 a 600 mL" },
      { txt: "Esvaziamento gástrico: limite de ~1 L/h" },
      { txt: "Absorção intestinal: ~12 mL/kg/h" },
      { txt: "Circulação — reposição efetiva", forte: true },
    ],
    ramos: [
      "Volume no estômago",
      "Temperatura da bebida",
      "Composição da bebida",
      "Intensidade do exercício",
    ],
    nota: "Os quatro fatores do leque são os da p. 25; a faixa de 6 a 10% de CHO é da p. 26 e a osmolalidade de 280 a 340 mOsmol/kg é da p. 28.",
  },
};

/** Devolve o HTML da figura com o SVG e a versão em texto (para leitor de tela e para quem prefere ler). */
export function diagrama(id) {
  const d = DIAGRAMAS[id];
  if (!d) return "";
  const r1 = fluxo(d.passos, MARGEM);
  let svg = r1.svg;
  let y = r1.y;
  if (d.ramos) {
    const r2 = ramos(d.ramos, y);
    svg += r2.svg;
    y = r2.y;
  }
  const alt = y + MARGEM;
  const texto = d.passos.map((p) => p.txt).join(" → ") + (d.ramos ? ` → ${d.ramos.join("; ")}` : "");
  return `<figure class="diagrama">
    <figcaption><span class="olho">Diagrama</span> ${esc(d.titulo)}</figcaption>
    <svg viewBox="0 0 ${L} ${alt}" role="img" aria-label="${esc(d.titulo)}: ${esc(texto)}">${svg}</svg>
    <p class="dg-legenda">${esc(d.legenda)}</p>
    ${d.nota ? `<p class="dg-legenda">${esc(d.nota)}</p>` : ""}
    <details class="dg-texto"><summary>Ver em texto</summary><p>${esc(texto)}</p></details>
  </figure>`;
}
