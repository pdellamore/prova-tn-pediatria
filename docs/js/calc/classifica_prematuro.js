/* Classificação do prematuro: idade gestacional, peso ao nascer e percentil.
   Fontes: aula de Prematuro p. 9 (idade gestacional), p. 10 (peso ao nascer)
   e p. 26 (PIG, AIG, GIG). Ponto de atenção ligado: prematuro-moderado-tardio. */
import { n, sorteio, embaralhar } from "./_n.js";

const CATEGORIAS = {
  ig: ["Prematuridade extrema", "Muito prematuro", "Prematuro moderado", "Prematuro tardio", "Não é prematuro"],
  peso: ["Extremo baixo peso", "Muito baixo peso", "Baixo peso", "Sem categoria de baixo peso"],
  percentil: ["PIG", "AIG", "GIG"],
};

export const meta = {
  id: "classifica_prematuro",
  trilha: "prematuro",
  prioridade: "E",
  titulo: "Classificação do prematuro",
  descricao: "Idade gestacional, peso ao nascer e percentil: extrema, muito prematuro, moderado, tardio; BP, MBP, EBP; PIG, AIG, GIG.",
  fonte: { tipo: "slide", arquivo: "TNP_Prematuro", pagina: 9 },
  ambiguidade: "prematuro-moderado-tardio",
};

export const campos = [
  {
    id: "pedido",
    rot: "Classificar por",
    tipo: "select",
    opcoes: [
      ["ig", "Idade gestacional"],
      ["peso", "Peso ao nascer"],
      ["percentil", "Percentil ao nascer"],
    ],
  },
  { id: "semanas", rot: "Idade gestacional: semanas completas", passo: "1" },
  { id: "dias", rot: "Idade gestacional: dias a mais (0 a 6)", passo: "1" },
  { id: "peso", rot: "Peso ao nascer (g)", passo: "1" },
  { id: "percentil", rot: "Percentil do peso ao nascer", passo: "1" },
];

export const exemplo = {
  dados: { pedido: "ig", semanas: 31, dias: 6, peso: 1400, percentil: 8 },
  nota: "No exemplo, 31 semanas + 6 dias ainda é muito prematuro; 32 semanas já é moderado.",
};

function porIG(semanas, dias) {
  const d = Number(semanas) * 7 + Number(dias || 0);
  if (d < 28 * 7) return CATEGORIAS.ig[0];
  if (d < 32 * 7) return CATEGORIAS.ig[1];
  if (d < 34 * 7) return CATEGORIAS.ig[2];
  if (d < 37 * 7) return CATEGORIAS.ig[3];
  return CATEGORIAS.ig[4];
}

function porPeso(g) {
  const p = Number(g);
  if (p < 1000) return CATEGORIAS.peso[0];
  if (p < 1500) return CATEGORIAS.peso[1];
  if (p < 2500) return CATEGORIAS.peso[2];
  return CATEGORIAS.peso[3];
}

function porPercentil(p) {
  const x = Number(p);
  if (x < 10) return "PIG";
  if (x <= 90) return "AIG";
  return "GIG";
}

export function resolver(e) {
  let rotulo;
  let passos;
  if (e.pedido === "peso") {
    rotulo = porPeso(e.peso);
    passos = [
      `Peso ao nascer: ${n(Number(e.peso), 0)} g.`,
      "Cortes do material: baixo peso < 2.500 g; muito baixo peso < 1.500 g; extremo baixo peso < 1.000 g.",
      `Classificação mais específica: <b>${rotulo}</b>.`,
    ];
  } else if (e.pedido === "percentil") {
    rotulo = porPercentil(e.percentil);
    passos = [
      `Percentil ao nascer: ${n(Number(e.percentil), 0)}.`,
      "Cortes do material: PIG < P10; AIG de P10 a P90; GIG > P90.",
      `Classificação: <b>${rotulo}</b>.`,
    ];
  } else {
    rotulo = porIG(e.semanas, e.dias);
    passos = [
      `Idade gestacional: ${n(Number(e.semanas), 0)} semanas + ${n(Number(e.dias || 0), 0)} dias.`,
      "Faixas do material: menos de 28 semanas, extrema; 28 a 31+6, muito prematuro; 32 a 33+6, moderado; 34 a 36+6, tardio. Prematuridade é nascer antes de 37 semanas completas.",
      `Classificação: <b>${rotulo}</b>.`,
    ];
  }
  const detalhe =
    e.pedido === "peso"
      ? "Idade gestacional e peso ao nascer descrevem dimensões diferentes do risco."
      : e.pedido === "percentil"
        ? "PIG é pequeno, AIG é adequado e GIG é grande para a idade gestacional."
        : "O rodapé do slide diz que a categorização moderado/tardio vem apresentada separadamente e não explica o que isso significa; os limites usados são os escritos no slide.";
  return { esperado: rotulo, rotulo, detalhe, passos };
}

export function gerarCaso() {
  return {
    pedido: ["ig", "peso", "percentil"][sorteio(0, 2)],
    semanas: sorteio(24, 38),
    dias: sorteio(0, 6),
    peso: sorteio(600, 2800, 10),
    percentil: sorteio(1, 99),
  };
}

export function alternativas(caso) {
  return embaralhar(CATEGORIAS[caso.pedido]);
}

export function conferir(caso, resposta) {
  const sol = resolver(caso);
  return { ok: resposta === sol.esperado, esperado: sol.esperado, solucao: sol };
}
