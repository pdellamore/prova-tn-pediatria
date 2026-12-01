/* Restrição de sódio na ascite (cirrose descompensada).
   Fonte: aula de Hepatopatias p. 43 — 1 a 2 mEq/kg/dia; adolescentes: 2.000 mg
   de Na/dia = 5 g de sal; 1 mEq = 23 mg de sódio. */
import { n, sorteio, confereNumero } from "./_n.js";

export const MG_POR_MEQ = 23;
export const ADOLESCENTE = { mg: 2000, sal: 5 };

export const meta = {
  id: "sodio_ascite",
  trilha: "figado",
  prioridade: "I",
  titulo: "Sódio na ascite",
  descricao: "De mEq/kg/dia a mg de sódio por dia (1 mEq = 23 mg) e a referência do adolescente: 2.000 mg = 5 g de sal.",
  fonte: { tipo: "slide", arquivo: "TNP_Hepatopatias", pagina: 43 },
};

export const campos = [
  { id: "peso", rot: "Peso (kg)", passo: "0.1" },
  { id: "dose", rot: "Sódio prescrito (mEq/kg/dia)", passo: "0.1" },
];

export const exemplo = {
  dados: { peso: 40, dose: 1.5 },
  nota: "A faixa do slide é de 1 a 2 mEq/kg/dia, para crianças mais velhas; o adolescente tem a referência em mg.",
};

export function resolver({ peso, dose }) {
  const p = Number(peso);
  const d = Number(dose);
  const mEq = p * d;
  const mg = mEq * MG_POR_MEQ;
  const naFaixa = d >= 1 && d <= 2;
  return {
    mEq,
    mg,
    naFaixa,
    esperado: Math.round(mg * 100) / 100,
    passos: [
      `Sódio em mEq: ${n(p, 1)} kg × ${n(d, 1)} mEq/kg/dia = <b>${n(mEq, 2)} mEq/dia</b>${naFaixa ? "" : " (fora da faixa de 1 a 2 mEq/kg/dia do material)"}.`,
      `Em mg, com 1 mEq = 23 mg: ${n(mEq, 2)} × 23 = <b>${n(mg, 1)} mg de sódio/dia</b>.`,
      "Para adolescentes o slide dá a referência direta: 2.000 mg de Na/dia = 5 g de sal.",
    ],
    rotulo: `${n(mg, 1)} mg de sódio/dia`,
    detalhe:
      "O slide traz a restrição de sódio para crianças mais velhas e a referência em mg e em sal só para adolescentes; não dá fator para converter outras quantidades de sódio em sal.",
  };
}

export function gerarCaso() {
  return { peso: sorteio(15, 60), dose: sorteio(1, 2, 0.5) };
}

export function conferir(caso, resposta) {
  const sol = resolver(caso);
  return { ok: confereNumero(sol.esperado, resposta, 1), esperado: `${n(sol.esperado, 1)} mg de sódio/dia`, solucao: sol };
}
