/* Enzimas pancreáticas na fibrose cística: o teto de 10.000 U de lipase/kg/dia.
   Fonte: aula de FC p. 51 ("Doses superiores a 10.000 U lipase/kg/dia são
   contraindicadas"). O material não traz dose por refeição, então ela não é calculada. */
import { n, sorteio, confereNumero } from "./_n.js";

export const TETO = 10000;

export const meta = {
  id: "enzimas_fc",
  trilha: "fc",
  prioridade: "E",
  titulo: "Enzimas pancreáticas: o teto de lipase",
  descricao: "Dose diária de lipase por kg comparada com o limite de 10.000 U/kg/dia.",
  fonte: { tipo: "slide", arquivo: "TNP_Fibrose_Cistica", pagina: 51 },
};

export const campos = [
  { id: "peso", rot: "Peso (kg)", passo: "0.1" },
  { id: "lipase", rot: "Lipase total prescrita no dia (U)", passo: "1" },
];

export const exemplo = {
  dados: { peso: 10, lipase: 120000 },
  nota: "Os números do exemplo são ilustrativos. O material dá o teto e não dá a dose por refeição.",
};

export function resolver({ peso, lipase }) {
  const p = Number(peso);
  const l = Number(lipase);
  const dose = l / p;
  const acima = dose > TETO;
  const alerta = acima
    ? "Dose acima de 10.000 U de lipase/kg/dia: o material diz que doses superiores a esse valor são contraindicadas."
    : "";
  return {
    dose,
    acima,
    alerta,
    teto: p * TETO,
    esperado: Math.round(dose * 100) / 100,
    passos: [
      `Dose por kg: ${n(l, 0)} U ÷ ${n(p, 1)} kg = <b>${n(dose, 0)} U lipase/kg/dia</b>.`,
      `Teto do material: 10.000 U lipase/kg/dia, ou seja, ${n(p, 1)} × 10.000 = ${n(p * TETO, 0)} U/dia para este peso.`,
      acima ? `<b>${alerta}</b>` : "Dentro do teto do material (só doses superiores a 10.000 são contraindicadas).",
    ],
    rotulo: `${n(dose, 0)} U lipase/kg/dia`,
    detalhe: acima
      ? alerta
      : "O slide não traz dose por refeição nem faixa mínima; só o teto e o modo de administrar (antes das refeições com gordura e proteína).",
  };
}

export function gerarCaso() {
  const peso = sorteio(5, 40, 0.5);
  const dose = sorteio(2000, 13000, 500);
  return { peso, lipase: peso * dose };
}

export function conferir(caso, resposta) {
  const sol = resolver(caso);
  return { ok: confereNumero(sol.esperado, resposta, 1), esperado: `${n(sol.esperado, 0)} U lipase/kg/dia`, solucao: sol };
}
