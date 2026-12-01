/* TCM na colestase.
   Fonte: aula de Hepatopatias p. 40 — fórmula com 30% de TCM e 70% de TCL;
   suplementação de TCM de 1 a 2 mL/kg/dia; TCM = 8,3 kcal/g e TCL = 9 kcal/g;
   não deve ser a fonte de gordura primária da dieta.
   O slide dá a dose em mL e as calorias em g e não traz a densidade do TCM:
   por isso o suplemento em mL não é convertido em kcal. */
import { n, sorteio, confereNumero } from "./_n.js";

export const REF = {
  proporcao: { tcm: 30, tcl: 70 },
  doseMlKg: [1, 2],
  kcalPorG: { tcm: 8.3, tcl: 9 },
};

export const meta = {
  id: "tcm_colestase",
  trilha: "figado",
  prioridade: "I",
  titulo: "TCM na colestase",
  descricao: "Fórmula 30% TCM e 70% TCL, suplemento de 1 a 2 mL/kg/dia e a diferença de 8,3 contra 9 kcal/g.",
  fonte: { tipo: "slide", arquivo: "TNP_Hepatopatias", pagina: 40 },
};

export const campos = [
  { id: "peso", rot: "Peso (kg)", passo: "0.1" },
  { id: "dose", rot: "Suplemento de TCM (mL/kg/dia)", passo: "0.1" },
  { id: "gordura", rot: "Gordura da fórmula no dia (g)", passo: "1" },
  {
    id: "pedido",
    rot: "Valor pedido (só na prática)",
    tipo: "select",
    opcoes: [
      ["suplemento", "Suplemento de TCM (mL/dia)"],
      ["kcal", "Energia da gordura da fórmula 30/70 (kcal)"],
    ],
  },
];

export const exemplo = {
  dados: { peso: 5, dose: 2, gordura: 20, pedido: "kcal" },
  nota: "Os números do exemplo são ilustrativos. O slide dá os percentuais, a faixa em mL/kg/dia e as kcal por g.",
};

export function resolver({ peso, dose, gordura, pedido }) {
  const p = Number(peso);
  const d = Number(dose);
  const g = Number(gordura);
  const suplementoMl = p * d;
  const gTcm = (g * REF.proporcao.tcm) / 100;
  const gTcl = g - gTcm;
  const kcal = gTcm * REF.kcalPorG.tcm + gTcl * REF.kcalPorG.tcl;
  const kcalSoTcl = g * REF.kcalPorG.tcl;
  const diferenca = kcalSoTcl - kcal;
  const naFaixa = d >= REF.doseMlKg[0] && d <= REF.doseMlKg[1];
  const alvo = pedido === "suplemento" ? suplementoMl : kcal;
  return {
    suplementoMl,
    naFaixa,
    gTcm,
    gTcl,
    kcal,
    kcalSoTcl,
    diferenca,
    esperado: Math.round(alvo * 100) / 100,
    passos: [
      `Suplemento de TCM: ${n(p, 1)} kg × ${n(d, 1)} mL/kg/dia = <b>${n(suplementoMl, 2)} mL/dia</b>${naFaixa ? "" : " (fora da faixa de 1 a 2 mL/kg/dia do material)"}.`,
      `Gordura da fórmula 30/70: TCM = ${n(g, 1)} × 0,30 = ${n(gTcm, 2)} g; TCL = ${n(g, 1)} − ${n(gTcm, 2)} = ${n(gTcl, 2)} g.`,
      `Energia: ${n(gTcm, 2)} × 8,3 + ${n(gTcl, 2)} × 9 = <b>${n(kcal, 2)} kcal</b>.`,
      `Se toda essa gordura fosse TCL: ${n(g, 1)} × 9 = ${n(kcalSoTcl, 2)} kcal; a diferença é de ${n(diferenca, 2)} kcal.`,
    ],
    rotulo: `${n(suplementoMl, 2)} mL de TCM/dia · ${n(kcal, 2)} kcal de gordura`,
    detalhe:
      "O slide não traz a densidade do TCM, então o suplemento em mL não vira kcal aqui. O slide também diz que o TCM não deve ser a fonte de gordura primária da dieta e que se aumenta a proporção se as curvas de crescimento caírem.",
  };
}

export function gerarCaso() {
  return {
    peso: sorteio(3, 30, 0.5),
    dose: sorteio(1, 2, 0.5),
    gordura: sorteio(5, 40),
    pedido: ["suplemento", "kcal"][sorteio(0, 1)],
  };
}

export function conferir(caso, resposta) {
  const sol = resolver(caso);
  const un = caso.pedido === "suplemento" ? "mL/dia" : "kcal";
  return { ok: confereNumero(sol.esperado, resposta, 0.1), esperado: `${n(sol.esperado, 2)} ${un}`, solucao: sol };
}
