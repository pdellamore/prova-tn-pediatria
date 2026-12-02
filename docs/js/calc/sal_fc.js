/* Suplementação de sal na fibrose cística.
   Fonte: aula de FC p. 56 — lactentes 1 a 2 mmol/kg/dia (até 4 em clima quente,
   febre, diarreia ou ostomias); crianças de 0 a 10 anos 1 a 2,5 mEq/kg/dia;
   "1 g de sal de cozinha contém ~17 mEq ou 25 mmol de sódio".
   O slide escreve os dois números para o mesmo grama de sal e não os relaciona;
   a conta usa cada um na unidade em que a faixa foi escrita. */
import { n, sorteio, confereNumero } from "./_n.js";

const FAIXAS = {
  lactente: { nome: "Lactente (0 a 12 meses)", unidade: "mmol", limites: [1, 2], porGrama: 25 },
  crianca: { nome: "Criança de 0 a 10 anos", unidade: "mEq", limites: [1, 2.5], porGrama: 17 },
};

export const meta = {
  id: "sal_fc",
  trilha: "fc",
  prioridade: "I",
  titulo: "Suplementação de sal na FC",
  descricao: "Dose de sódio por kg e a conversão do material: 1 g de sal = ~17 mEq = 25 mmol de sódio.",
  fonte: { tipo: "slide", arquivo: "TNP_Fibrose_Cistica", pagina: 56 },
  ambiguidade: "fc-sal-unidades",
};

export const campos = [
  {
    id: "faixa",
    rot: "Faixa etária",
    tipo: "select",
    opcoes: [
      ["lactente", "Lactente, 0 a 12 meses (1 a 2 mmol/kg/dia)"],
      ["crianca", "Criança de 0 a 10 anos (1 a 2,5 mEq/kg/dia)"],
    ],
  },
  { id: "peso", rot: "Peso (kg)", passo: "0.1" },
  { id: "dose", rot: "Dose de sódio (mmol ou mEq por kg/dia, conforme a faixa)", passo: "0.25" },
];

export const exemplo = {
  dados: { faixa: "lactente", peso: 6, dose: 1.5 },
  nota: "O slide dá o lactente em mmol e a criança em mEq, e dá 17 mEq e 25 mmol para o mesmo grama de sal sem explicar a diferença.",
};

export function converterSal(g) {
  return { mEq: 17 * g, mmol: 25 * g };
}

function avisoDeFaixa(faixa, d, f) {
  const [min, max] = f.limites;
  if (d >= min && d <= max) return "";
  const faixaTxt = `${n(min, 0)} a ${n(max, 1)} ${f.unidade}/kg/dia`;
  if (d < min) return ` (abaixo de ${faixaTxt}, o piso do material)`;
  if (faixa === "lactente") {
    return d > 4
      ? ` (acima de ${faixaTxt} e também acima de 4 ${f.unidade}/kg/dia, o máximo que o slide admite em clima quente, febre, diarreia ou ostomias)`
      : ` (acima de ${faixaTxt}; o slide admite até 4 ${f.unidade}/kg/dia em clima quente, febre, diarreia ou ostomias)`;
  }
  return ` (acima de ${faixaTxt}, o teto do material)`;
}

export function resolver({ faixa, peso, dose }) {
  const f = FAIXAS[faixa];
  const p = Number(peso);
  const d = Number(dose);
  const sodio = p * d;
  const sal = sodio / f.porGrama;
  const naFaixa = d >= f.limites[0] && d <= f.limites[1];
  const aviso = avisoDeFaixa(faixa, d, f);
  const lim = `${n(f.limites[0], 0)} a ${n(f.limites[1], 1)}`;
  return {
    sodio,
    sal,
    unidade: f.unidade,
    limites: f.limites,
    naFaixa,
    esperado: Math.round(sodio * 100) / 100,
    passos: [
      `${f.nome}: faixa do material de ${lim} ${f.unidade}/kg/dia.`,
      `Sódio do dia: ${n(p, 1)} kg × ${n(d, 2)} = <b>${n(sodio, 2)} ${f.unidade}</b>${aviso}.`,
      `Em sal de cozinha, com 1 g = ${f.porGrama} ${f.unidade}: ${n(sodio, 2)} ÷ ${f.porGrama} = ${n(sal, 2)} g de sal por dia.`,
    ],
    rotulo: `${n(sodio, 2)} ${f.unidade}/dia`,
    detalhe:
      faixa === "lactente"
        ? "Para lactentes o slide admite até 4 mmol/kg/dia em clima quente, febre, diarreia ou ostomias. O slide não explica por que 1 g de sal é dado como 17 mEq e como 25 mmol."
        : "Para crianças maiores o slide fala em mais sal nas refeições, cápsulas de sal ou repositores de eletrólitos em estresse térmico, atividade física ou febre. O slide não explica por que 1 g de sal é dado como 17 mEq e como 25 mmol.",
  };
}

export function gerarCaso() {
  const faixa = ["lactente", "crianca"][sorteio(0, 1)];
  return faixa === "lactente"
    ? { faixa, peso: sorteio(3, 10, 0.5), dose: sorteio(1, 2, 0.5) }
    : { faixa, peso: sorteio(10, 35, 0.5), dose: sorteio(1, 2.5, 0.5) };
}

export function conferir(caso, resposta) {
  const sol = resolver(caso);
  return { ok: confereNumero(sol.esperado, resposta, 0.05), esperado: `${n(sol.esperado, 2)} ${sol.unidade}/dia`, solucao: sol };
}
